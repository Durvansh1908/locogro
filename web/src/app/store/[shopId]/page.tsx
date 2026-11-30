'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import {
  Search,
  ShoppingBag,
  Plus,
  Minus,
  MessageSquare,
  Sparkles,
  Check,
  AlertCircle,
  Clock,
  MapPin,
  Phone,
  ArrowLeft,
  X,
  Store,
  ChevronRight,
  ExternalLink
} from 'lucide-react';
import { Product, OrderItem, SubstitutionProposal } from '../../../../../shared/types';
import seedData from '../../../../../shared/seed-data.json';
import { buildWhatsAppOrderMessage, findBestSubstitution } from '../../../../../shared/types';

interface CartEntry {
  product: Product;
  qty: number;
  substituted_from?: string;
  substitution_note?: string;
}

export default function StorefrontPage({ params }: { params: { shopId: string } }) {
  const [shopkeeper, setShopkeeper] = useState(seedData.shopkeeper);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [cart, setCart] = useState<Record<string, CartEntry>>({});
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Customer Checkout Details (No login needed)
  const [customerName, setCustomerName] = useState('Durva');
  const [customerPhone, setCustomerPhone] = useState('+918692939033');
  const [customerAddress, setCustomerAddress] = useState('Sector 14, Main Road');
  const [deliveryType, setDeliveryType] = useState<'DELIVERY' | 'PICKUP'>('DELIVERY');

  // AI Substitution ("Option B") Modal state
  const [substitutionModal, setSubstitutionModal] = useState<{
    original: Product;
    proposal: SubstitutionProposal;
  } | null>(null);

  // WhatsApp link output preview
  const [generatedWhatsAppUrl, setGeneratedWhatsAppUrl] = useState<string | null>(null);
  const [orderSuccess, setOrderSuccess] = useState(false);

  useEffect(() => {
    // Fetch live products and shopkeeper from API or seed data
    fetch('/api/v1/inventory')
      .then(res => res.json())
      .then(data => {
        if (data.products) setProducts(data.products);
        else setProducts(seedData.products as Product[]);
        if (data.shopkeeper) setShopkeeper(data.shopkeeper);
      })
      .catch(() => setProducts(seedData.products as Product[]));
  }, []);

  const categories = [
    'All',
    'Atta & Grains',
    'Oils & Ghee',
    'Dal & Pulses',
    'Spices & Essentials',
    'Packaged Snacks',
    'Beverages',
    'Dairy & Fresh',
    'Household & Cleaning'
  ];

  const filteredProducts = products.filter(p => {
    const matchesCategory = selectedCategory === 'All' || p.category.toLowerCase() === selectedCategory.toLowerCase();
    const matchesQuery = !searchQuery || 
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesQuery;
  });

  const handleAddToCart = (product: Product) => {
    // If stock is 0, trigger AI Substitution ("Option B") automatically!
    if (product.stock_qty <= 0) {
      const proposal = findBestSubstitution(product, products);
      if (proposal) {
        setSubstitutionModal({ original: product, proposal });
      } else {
        alert(`${product.name} is currently out of stock and no suitable alternative was found.`);
      }
      return;
    }

    setCart(prev => {
      const existing = prev[product.sku_id];
      const newQty = existing ? existing.qty + 1 : 1;
      return {
        ...prev,
        [product.sku_id]: { product, qty: newQty }
      };
    });
  };

  const handleAcceptSubstitution = () => {
    if (!substitutionModal) return;
    const { original, proposal } = substitutionModal;
    const sub = proposal.substitute_product;

    setCart(prev => ({
      ...prev,
      [sub.sku_id]: {
        product: sub,
        qty: (prev[sub.sku_id]?.qty || 0) + 1,
        substituted_from: original.sku_id,
        substitution_note: `Option B: Replaced out-of-stock ${original.name} (Saves ₹${Math.abs(proposal.price_difference)})`
      }
    }));
    setSubstitutionModal(null);
  };

  const handleRemoveFromCart = (skuId: string) => {
    setCart(prev => {
      const updated = { ...prev };
      if (updated[skuId]) {
        if (updated[skuId].qty > 1) {
          updated[skuId].qty -= 1;
        } else {
          delete updated[skuId];
        }
      }
      return updated;
    });
  };

  const cartItems = Object.values(cart);
  const totalItemCount = cartItems.reduce((sum, item) => sum + item.qty, 0);
  const cartTotal = cartItems.reduce((sum, item) => sum + item.product.selling_price * item.qty, 0);
  const totalSavings = cartItems.reduce((sum, item) => sum + (item.product.mrp - item.product.selling_price) * item.qty, 0);

  const handleSendOrderViaWhatsApp = async () => {
    if (!customerName || !customerPhone) {
      alert('Please enter your Name and Mobile Number to send your order.');
      return;
    }

    const orderItems: OrderItem[] = cartItems.map(item => ({
      sku_id: item.product.sku_id,
      name: item.product.name,
      qty: item.qty,
      unit: item.product.unit,
      price: item.product.selling_price,
      substituted_from: item.substituted_from,
      substitution_note: item.substitution_note
    }));

    // Generate formatted message
    const messageText = buildWhatsAppOrderMessage(
      shopkeeper.store_name,
      customerName,
      customerPhone,
      customerAddress,
      deliveryType,
      orderItems,
      cartTotal
    );

    // Sync to backend orders queue
    try {
      await fetch('/api/v1/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_name: customerName,
          customer_phone: customerPhone,
          customer_address: customerAddress || (deliveryType === 'PICKUP' ? 'Store Pickup' : 'Local Delivery'),
          source: 'WHATSAPP',
          delivery_type: deliveryType,
          items: orderItems,
          total: cartTotal
        })
      });
    } catch (e) {
      console.warn('Backend sync deferred or offline');
    }

    // Prepare deep links
    const cleanPhone = shopkeeper.phone.replace(/[^0-9]/g, '');
    const nativeWhatsAppUrl = `whatsapp://send?phone=${cleanPhone}&text=${encodeURIComponent(messageText)}`;
    const webWhatsAppUrl = `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(messageText)}`;

    setGeneratedWhatsAppUrl(webWhatsAppUrl);
    setOrderSuccess(true);

    // Open WhatsApp
    window.location.href = nativeWhatsAppUrl;
    setTimeout(() => {
      // If native app doesn't open in desktop browser, provide fallback
      window.open(webWhatsAppUrl, '_blank');
    }, 400);
  };

  return (
    <div className="min-h-screen bg-slate-100 pb-28">
      {/* Kirana Store Header Banner */}
      <div className="bg-emerald-700 text-white pt-6 pb-8 px-4 sm:px-6 shadow-md">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-800 text-emerald-100 text-[11px] font-semibold mb-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                Open for Delivery &amp; Pickup
              </div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight">{shopkeeper.store_name}</h1>
              <p className="text-xs sm:text-sm text-emerald-100 mt-1 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                {shopkeeper.address}
              </p>
            </div>

            <div className="bg-emerald-800/80 rounded-2xl p-3 text-center border border-emerald-600/50 flex flex-col items-center">
              <span className="text-[10px] text-emerald-200 uppercase font-bold tracking-wider">UPI Accepted</span>
              <span className="text-xs font-mono font-bold mt-0.5 text-white">{shopkeeper.vpa}</span>
            </div>
          </div>

          {/* Quick Notice */}
          <div className="mt-4 bg-emerald-800/40 rounded-xl px-3.5 py-2 text-xs flex items-center justify-between text-emerald-100 border border-emerald-600/30">
            <span className="flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-emerald-300" />
              Direct WhatsApp order — No app download required!
            </span>
            <span className="font-semibold text-emerald-200">⚡ &lt;30s Checkout</span>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 -mt-3">
        {/* Instant Search Bar */}
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-2 flex items-center gap-2">
          <Search className="w-5 h-5 text-slate-400 ml-2" />
          <input
            type="text"
            placeholder="Search atta, oil, sugar, spices, dal, maggi..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full py-1.5 text-sm outline-none text-slate-900 placeholder:text-slate-400"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="p-1 hover:bg-slate-100 rounded-full text-slate-400">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Category Filter Pills (Horizontal Scrolling on Mobile) */}
        <div className="flex gap-2 overflow-x-auto py-4 no-scrollbar">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                selectedCategory === cat
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Product Catalog Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-2">
          {filteredProducts.map(product => {
            const inCart = cart[product.sku_id]?.qty || 0;
            const isOutOfStock = product.stock_qty <= 0;

            return (
              <div
                key={product.sku_id}
                className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm hover:border-emerald-400 transition-all flex gap-3.5 items-center justify-between"
              >
                <div className="w-20 h-20 bg-slate-50 rounded-xl overflow-hidden relative flex-shrink-0 border border-slate-100">
                  {product.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-300 font-bold text-xs">
                      Kirana
                    </div>
                  )}
                  {isOutOfStock && (
                    <div className="absolute inset-0 bg-slate-950/70 text-amber-300 text-[10px] font-black flex items-center justify-center text-center p-1 uppercase">
                      Stock Out
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-semibold text-emerald-700 uppercase tracking-wide bg-emerald-50 px-1.5 py-0.5 rounded">
                      {product.category}
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium">
                      {product.pack_size}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 truncate mt-1" title={product.name}>
                    {product.name}
                  </h3>

                  <div className="flex items-baseline gap-2 mt-1.5">
                    <span className="text-base font-black text-slate-900">
                      ₹{product.selling_price}
                    </span>
                    {product.mrp > product.selling_price && (
                      <span className="text-xs text-slate-400 line-through">
                        ₹{product.mrp}
                      </span>
                    )}
                    {product.mrp > product.selling_price && (
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-100 px-1.5 py-0.5 rounded">
                        Save ₹{product.mrp - product.selling_price}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-end">
                  {isOutOfStock ? (
                    <button
                      onClick={() => handleAddToCart(product)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-sm transition active:scale-95"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Option B
                    </button>
                  ) : inCart > 0 ? (
                    <div className="inline-flex items-center bg-emerald-50 border border-emerald-600 rounded-xl overflow-hidden shadow-sm">
                      <button
                        onClick={() => handleRemoveFromCart(product.sku_id)}
                        className="p-1.5 text-emerald-700 hover:bg-emerald-100 active:scale-90 transition"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-black text-emerald-900">{inCart}</span>
                      <button
                        onClick={() => handleAddToCart(product)}
                        className="p-1.5 text-emerald-700 hover:bg-emerald-100 active:scale-90 transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleAddToCart(product)}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition active:scale-95"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Floating Sticky Bottom WhatsApp Cart Bar */}
      {totalItemCount > 0 && (
        <div className="fixed bottom-0 inset-x-0 z-30 p-4 bg-gradient-to-t from-black/20 to-transparent pointer-events-none">
          <div className="max-w-md mx-auto pointer-events-auto">
            <button
              onClick={() => setIsCartOpen(true)}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl p-4 shadow-xl flex items-center justify-between transition-all active:scale-[0.99] border border-emerald-500"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center font-bold text-sm">
                  {totalItemCount}
                </div>
                <div className="text-left">
                  <div className="text-xs text-emerald-100 font-medium">Cart Total</div>
                  <div className="text-base font-black">₹{cartTotal.toFixed(2)}</div>
                </div>
              </div>

              <div className="flex items-center gap-2 font-bold text-sm bg-white text-emerald-800 px-4 py-2 rounded-xl shadow-sm">
                <span>Review WhatsApp Order</span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </button>
          </div>
        </div>
      )}

      {/* Slide-over Checkout Drawer */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/60 backdrop-blur-sm transition-opacity">
          <div className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-300">
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-emerald-600" />
                <h2 className="font-bold text-base text-slate-900">Your Grocery Cart ({totalItemCount})</h2>
              </div>
              <button
                onClick={() => setIsCartOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Cart Items List */}
            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {cartItems.map(item => (
                <div
                  key={item.product.sku_id}
                  className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200 flex items-center justify-between gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-bold text-slate-900 truncate">{item.product.name}</h4>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      ₹{item.product.selling_price} &times; {item.qty} {item.product.unit} = <span className="font-black text-slate-900">₹{item.product.selling_price * item.qty}</span>
                    </div>
                    {item.substitution_note && (
                      <div className="text-[10px] text-emerald-700 bg-emerald-100/70 rounded px-1.5 py-0.5 mt-1 font-medium inline-block">
                        ✨ {item.substitution_note}
                      </div>
                    )}
                  </div>

                  <div className="inline-flex items-center bg-white border border-slate-300 rounded-lg overflow-hidden">
                    <button
                      onClick={() => handleRemoveFromCart(item.product.sku_id)}
                      className="px-2 py-1 text-slate-600 hover:bg-slate-100"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="px-2 text-xs font-bold text-slate-900">{item.qty}</span>
                    <button
                      onClick={() => handleAddToCart(item.product)}
                      className="px-2 py-1 text-slate-600 hover:bg-slate-100"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}

              {/* Delivery / Pickup Choice */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Order Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDeliveryType('DELIVERY')}
                    className={`p-2.5 rounded-xl text-xs font-bold border text-center transition ${
                      deliveryType === 'DELIVERY'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    🛵 Home Delivery
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryType('PICKUP')}
                    className={`p-2.5 rounded-xl text-xs font-bold border text-center transition ${
                      deliveryType === 'PICKUP'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    🏪 Counter Pickup
                  </button>
                </div>

                {/* Customer Details */}
                <div className="space-y-2 pt-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Your Full Name *</label>
                    <input
                      type="text"
                      placeholder="e.g. Ramesh Sharma"
                      value={customerName}
                      onChange={e => setCustomerName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp Mobile Number *</label>
                    <input
                      type="tel"
                      placeholder="+91 98765 43210"
                      value={customerPhone}
                      onChange={e => setCustomerPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                    />
                  </div>

                  {deliveryType === 'DELIVERY' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">House / Flat Address *</label>
                      <input
                        type="text"
                        placeholder="e.g. Flat 402, Shiv Shakti Apts, Sector 14"
                        value={customerAddress}
                        onChange={e => setCustomerAddress(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Checkout Action */}
            <div className="p-5 border-t border-slate-200 bg-slate-50 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Subtotal ({totalItemCount} items)</span>
                <span className="font-semibold text-slate-900">₹{cartTotal.toFixed(2)}</span>
              </div>
              {totalSavings > 0 && (
                <div className="flex items-center justify-between text-xs text-emerald-700 font-semibold">
                  <span>Store Discount Savings</span>
                  <span>-₹{totalSavings.toFixed(2)}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-sm font-black text-slate-900 pt-2 border-t border-slate-200">
                <span>Grand Total</span>
                <span className="text-base text-emerald-700">₹{cartTotal.toFixed(2)}</span>
              </div>

              <button
                onClick={handleSendOrderViaWhatsApp}
                className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 transition active:scale-[0.99]"
              >
                <MessageSquare className="w-4 h-4 fill-white" />
                <span>Send Order via WhatsApp</span>
              </button>

              <p className="text-[10px] text-center text-slate-500">
                Tapping opens WhatsApp with your structured list. Shopkeeper confirms and sends bill with UPI link.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* AI Substitution ("Option B") Modal */}
      {substitutionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-3">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-extrabold">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                AI Smart Substitution (&quot;Option B&quot;)
              </div>
              <button onClick={() => setSubstitutionModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs text-rose-800">
                <span className="font-bold">{substitutionModal.original.name}</span> is currently <strong>out of stock</strong>.
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
                <span className="text-[10px] uppercase font-bold text-emerald-800 tracking-wider">
                  Recommended In-Stock Alternative:
                </span>
                <h4 className="text-sm font-black text-slate-900 mt-1">
                  {substitutionModal.proposal.substitute_product.name}
                </h4>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-sm font-black text-emerald-800">
                    ₹{substitutionModal.proposal.substitute_product.selling_price}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    ({substitutionModal.proposal.substitute_product.pack_size})
                  </span>
                  {substitutionModal.proposal.price_difference < 0 && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-200 px-1.5 py-0.5 rounded">
                      Saves ₹{Math.abs(substitutionModal.proposal.price_difference)}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-emerald-800 mt-2 font-medium">
                  Rule match: {substitutionModal.proposal.reason}
                </p>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setSubstitutionModal(null)}
                  className="flex-1 py-2.5 px-3 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100"
                >
                  Decline
                </button>
                <button
                  onClick={handleAcceptSubstitution}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  Accept Option B
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Order Sent Confirmation Dialog */}
      {orderSuccess && generatedWhatsAppUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-200 text-center space-y-4">
            <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <Check className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">Order Prepared!</h3>
              <p className="text-xs text-slate-600 mt-1">
                Your order has been compiled for <strong>{shopkeeper.store_name}</strong>.
              </p>
            </div>

            <div className="bg-slate-50 rounded-xl p-3 text-left text-xs font-mono text-slate-700 max-h-32 overflow-y-auto border border-slate-200">
              {buildWhatsAppOrderMessage(
                shopkeeper.store_name,
                customerName,
                customerPhone,
                customerAddress,
                deliveryType,
                cartItems.map(it => ({
                  sku_id: it.product.sku_id,
                  name: it.product.name,
                  qty: it.qty,
                  unit: it.product.unit,
                  price: it.product.selling_price
                })),
                cartTotal
              )}
            </div>

            <div className="space-y-2">
              <a
                href={generatedWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md"
              >
                <ExternalLink className="w-4 h-4" />
                Open In WhatsApp Directly
              </a>
              <button
                onClick={() => {
                  setOrderSuccess(false);
                  setIsCartOpen(false);
                  setCart({});
                }}
                className="w-full py-2.5 text-xs font-bold text-slate-600 hover:text-slate-800"
              >
                Done / Back to Store
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

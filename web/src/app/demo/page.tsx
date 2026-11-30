'use client';

import React, { useState, useEffect } from 'react';
import {
  ShoppingBag,
  Receipt,
  ScanLine,
  CalendarClock,
  Mic,
  MessageSquare,
  Plus,
  Minus,
  Check,
  RotateCcw,
  Send,
  AlertTriangle,
  Clock,
  Sparkles,
  ArrowRight,
  TrendingUp,
  CreditCard,
  UserCheck,
  CheckCircle2,
  Share2,
  FileText,
  DollarSign,
  Smartphone,
  Database
} from 'lucide-react';
import {
  Product,
  Customer,
  UdhaarTransaction,
  Order,
  InvoiceExtractedLine,
  DEFAULT_SHELF_LIFE_MONTHS,
  calculateExpiryDate,
  buildUpiDeepLink,
  buildWhatsAppReminderMessage
} from '../../../../shared/types';
import seedData from '../../../../shared/seed-data.json';

export default function DemoPosPage() {
  const [activeTab, setActiveTab] = useState<'orders' | 'udhaar' | 'ocr' | 'expiry' | 'voice' | 'database'>('orders');

  // Database Inspector state
  const [selectedDbTable, setSelectedDbTable] = useState<'customers' | 'orders' | 'products' | 'udhaar_transactions'>('customers');
  const [dbRows, setDbRows] = useState<any[]>([]);
  const [dbStats, setDbStats] = useState<any>(null);
  const [showAddCustomerDialog, setShowAddCustomerDialog] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [newCustomerBalance, setNewCustomerBalance] = useState('');
  const [customerSuccessMsg, setCustomerSuccessMsg] = useState('');

  // Live state
  const [products, setProducts] = useState<Product[]>(seedData.products as Product[]);
  const [customers, setCustomers] = useState<Customer[]>(seedData.customers as Customer[]);
  const [transactions, setTransactions] = useState<UdhaarTransaction[]>(seedData.udhaar_transactions as UdhaarTransaction[]);
  const [orders, setOrders] = useState<Order[]>(seedData.orders as Order[]);

  // Tab 1: Orders state
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(orders[0] || null);
  const [generatedBillOrder, setGeneratedBillOrder] = useState<Order | null>(null);

  // Tab 2: Udhaar state
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(customers[0] || null);
  const [newUdhaarType, setNewUdhaarType] = useState<'DEBIT' | 'CREDIT'>('DEBIT');
  const [newUdhaarAmount, setNewUdhaarAmount] = useState('');
  const [newUdhaarDesc, setNewUdhaarDesc] = useState('');
  const [reminderModal, setReminderModal] = useState<{ customer: Customer; message: string; upiLink: string; whatsappUrl: string } | null>(null);

  // Tab 3: OCR state
  const [isScanning, setIsScanning] = useState(false);
  const [scannedLines, setScannedLines] = useState<InvoiceExtractedLine[]>([]);
  const [ocrSuccessMsg, setOcrSuccessMsg] = useState('');

  // Tab 4: Expiry Tracker state
  const [arrivalName, setArrivalName] = useState('Loose S-30 Sugar');
  const [arrivalCategory, setArrivalCategory] = useState('Spices & Essentials');
  const [arrivalQty, setArrivalQty] = useState('50');
  const [arrivalUnit, setArrivalUnit] = useState('kg');
  const [arrivalSuccess, setArrivalSuccess] = useState('');

  // Tab 5: Voice POS state
  const [voiceInput, setVoiceInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceBillItems, setVoiceBillItems] = useState<{ product: Product; qty: number }[]>([]);
  const [cashReceived, setCashReceived] = useState('');

  // Load backend data if available
  useEffect(() => {
    fetch('/api/v1/inventory')
      .then(res => res.json())
      .then(data => {
        if (data.products) setProducts(data.products);
      })
      .catch(() => {});

    fetch('/api/v1/ledger')
      .then(res => res.json())
      .then(data => {
        if (data.customers) setCustomers(data.customers);
        if (data.recent_transactions) setTransactions(data.recent_transactions);
      })
      .catch(() => {});

    fetch('/api/v1/orders')
      .then(res => res.json())
      .then(data => {
        if (data.orders) {
          setOrders(data.orders);
          if (!selectedOrder && data.orders.length > 0) setSelectedOrder(data.orders[0]);
        }
      })
      .catch(() => {});
  }, []);

  const fetchDbData = (tableName: string = selectedDbTable) => {
    fetch(`/api/v1/database?table=${tableName}`)
      .then(res => res.json())
      .then(data => {
        if (data.stats) setDbStats(data.stats);
        if (data.rows) setDbRows(data.rows);
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (activeTab === 'database') {
      fetchDbData(selectedDbTable);
    }
  }, [activeTab, selectedDbTable]);

  const handleSaveNewCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomerPhone) return;

    try {
      const res = await fetch('/api/v1/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newCustomerName || 'Customer',
          phone: newCustomerPhone,
          balance: parseFloat(newCustomerBalance) || 0
        })
      });
      const data = await res.json();
      if (data.success && data.customer) {
        setCustomers(prev => [data.customer, ...prev.filter(c => c.customer_id !== data.customer.customer_id)]);
        setSelectedCustomer(data.customer);
        setShowAddCustomerDialog(false);
        setCustomerSuccessMsg(`Customer ${data.customer.name} (${data.customer.phone}) stored in SQLite database!`);
        setNewCustomerName('');
        setNewCustomerPhone('');
        setNewCustomerBalance('');
        setTimeout(() => setCustomerSuccessMsg(''), 4000);
      }
    } catch (err) {
      alert('Failed to save customer');
    }
  };

  // --- Handlers: Orders ---
  const handleUpdateOrderStatus = (orderId: string, status: Order['status']) => {
    setOrders(prev => prev.map(o => o.order_id === orderId ? { ...o, status } : o));
    if (selectedOrder && selectedOrder.order_id === orderId) {
      setSelectedOrder(prev => prev ? { ...prev, status } : null);
    }
  };

  const handleGenerateBill = (order: Order) => {
    handleUpdateOrderStatus(order.order_id, 'BILLED');
    setGeneratedBillOrder(order);
  };

  // --- Handlers: Udhaar Khata ---
  const handleAddUdhaar = () => {
    if (!selectedCustomer || !newUdhaarAmount) return;
    const amountNum = parseFloat(newUdhaarAmount);
    if (isNaN(amountNum) || amountNum <= 0) return;

    const newTx: UdhaarTransaction = {
      transaction_id: `tx_${Date.now()}`,
      customer_id: selectedCustomer.customer_id,
      type: newUdhaarType,
      amount: amountNum,
      description: newUdhaarDesc || (newUdhaarType === 'DEBIT' ? 'Goods given on credit' : 'Cash/UPI paid'),
      status: 'COMPLETED',
      timestamp: new Date().toISOString()
    };

    setTransactions(prev => [newTx, ...prev]);

    // Recalculate balance
    const updatedBalance = newUdhaarType === 'DEBIT'
      ? selectedCustomer.current_balance + amountNum
      : Math.max(0, selectedCustomer.current_balance - amountNum);

    const updatedCustomer = { ...selectedCustomer, current_balance: updatedBalance, last_updated: newTx.timestamp };
    setCustomers(prev => prev.map(c => c.customer_id === selectedCustomer.customer_id ? updatedCustomer : c));
    setSelectedCustomer(updatedCustomer);

    setNewUdhaarAmount('');
    setNewUdhaarDesc('');
  };

  const handleAdjustmentEntry = (originalTx: UdhaarTransaction) => {
    if (originalTx.status === 'ADJUSTED') return;
    const reason = prompt('Reason for reversing adjustment:', 'Customer returned item / Billing error');
    if (!reason) return;

    const inverseType = originalTx.type === 'DEBIT' ? 'CREDIT' : 'DEBIT';
    const adjTx: UdhaarTransaction = {
      transaction_id: `tx_adj_${Date.now()}`,
      customer_id: originalTx.customer_id,
      type: inverseType,
      amount: originalTx.amount,
      description: `Adjustment for ${originalTx.transaction_id}: ${reason}`,
      status: 'COMPLETED',
      parent_transaction_id: originalTx.transaction_id,
      timestamp: new Date().toISOString()
    };

    // Mark original as adjusted
    setTransactions(prev => [
      adjTx,
      ...prev.map(t => t.transaction_id === originalTx.transaction_id ? { ...t, status: 'ADJUSTED' as const } : t)
    ]);

    if (selectedCustomer) {
      const updatedBalance = inverseType === 'DEBIT'
        ? selectedCustomer.current_balance + originalTx.amount
        : Math.max(0, selectedCustomer.current_balance - originalTx.amount);
      const updatedCustomer = { ...selectedCustomer, current_balance: updatedBalance };
      setCustomers(prev => prev.map(c => c.customer_id === selectedCustomer.customer_id ? updatedCustomer : c));
      setSelectedCustomer(updatedCustomer);
    }
  };

  const handleSendReminder = (customer: Customer) => {
    const reminder = buildWhatsAppReminderMessage(
      seedData.shopkeeper.store_name,
      seedData.shopkeeper.vpa,
      customer.name,
      customer.current_balance,
      customer.phone
    );
    setReminderModal({ customer, ...reminder });
  };

  // --- Handlers: OCR Inward ---
  const handleSimulateScan = () => {
    setIsScanning(true);
    setOcrSuccessMsg('');
    setTimeout(() => {
      setIsScanning(false);
      setScannedLines([...seedData.sample_invoices[0].lines as InvoiceExtractedLine[]]);
    }, 1200);
  };

  const handleApproveInvoice = () => {
    if (scannedLines.length === 0) return;
    let updatedCount = 0;
    let newCount = 0;

    const newProdList = [...products];

    scannedLines.forEach(line => {
      const existing = newProdList.find(p => p.sku_id === line.matched_sku_id);
      if (existing) {
        existing.stock_qty += line.quantity;
        existing.cost_price = line.cost_price;
        existing.mrp = line.mrp;
        updatedCount++;
      } else {
        const defaultShelf = DEFAULT_SHELF_LIFE_MONTHS[line.category] || 6;
        newProdList.unshift({
          sku_id: `SKU-NEW-${Date.now().toString().slice(-4)}`,
          shopkeeper_id: 'shop_12345',
          name: line.name,
          category: line.category,
          unit: line.unit,
          pack_size: line.pack_size,
          cost_price: line.cost_price,
          mrp: line.mrp,
          selling_price: line.suggested_selling_price,
          stock_qty: line.quantity,
          shelf_life_months: defaultShelf,
          batch_id: line.batch_id || 'BAT-2026',
          purchase_date: new Date().toISOString(),
          expiry_date: line.scanned_expiry || calculateExpiryDate(new Date().toISOString(), defaultShelf)
        });
        newCount++;
      }
    });

    setProducts(newProdList);
    setOcrSuccessMsg(`✅ Successfully approved! Updated ${updatedCount} existing SKUs and added ${newCount} new SKUs to live catalog.`);
    setScannedLines([]);
  };

  // --- Handlers: Expiry Tracker ---
  const handleLogArrival = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseInt(arrivalQty);
    if (isNaN(qty) || qty <= 0) return;

    const shelfLife = DEFAULT_SHELF_LIFE_MONTHS[arrivalCategory] || 6;
    const expiry = calculateExpiryDate(new Date().toISOString(), shelfLife);

    const newProd: Product = {
      sku_id: `SKU-ARR-${Date.now().toString().slice(-4)}`,
      shopkeeper_id: 'shop_12345',
      name: arrivalName,
      category: arrivalCategory,
      unit: arrivalUnit as any,
      pack_size: `${qty}${arrivalUnit}`,
      cost_price: 45,
      mrp: 60,
      selling_price: 55,
      stock_qty: qty,
      shelf_life_months: shelfLife,
      purchase_date: new Date().toISOString(),
      expiry_date: expiry,
      is_bulk_undated: true
    };

    setProducts(prev => [newProd, ...prev]);
    setArrivalSuccess(`Logged arrival of ${qty} ${arrivalUnit} ${arrivalName}. Expiry auto-calculated: ${new Date(expiry).toLocaleDateString()} (+${shelfLife} months shelf life).`);
  };

  // --- Handlers: Voice POS ---
  const handleSimulateVoice = (phrase: string) => {
    setVoiceInput(phrase);
    setIsListening(true);
    setTimeout(() => {
      setIsListening(false);
      // Simple parser: detect keywords
      const pLower = phrase.toLowerCase();
      const matched: { product: Product; qty: number }[] = [];

      if (pLower.includes('sugar') || pLower.includes('chini')) {
        const p = products.find(prod => prod.name.toLowerCase().includes('sugar'));
        if (p) matched.push({ product: p, qty: 1 });
      }
      if (pLower.includes('salt') || pLower.includes('namak')) {
        const p = products.find(prod => prod.name.toLowerCase().includes('salt'));
        if (p) matched.push({ product: p, qty: 2 });
      }
      if (pLower.includes('atta')) {
        const p = products.find(prod => prod.name.toLowerCase().includes('atta') && prod.stock_qty > 0);
        if (p) matched.push({ product: p, qty: 1 });
      }
      if (pLower.includes('butter') || pLower.includes('amul')) {
        const p = products.find(prod => prod.name.toLowerCase().includes('butter'));
        if (p) matched.push({ product: p, qty: 1 });
      }

      setVoiceBillItems(prev => {
        const combined = [...prev];
        matched.forEach(m => {
          const ex = combined.find(c => c.product.sku_id === m.product.sku_id);
          if (ex) ex.qty += m.qty;
          else combined.push(m);
        });
        return combined;
      });
    }, 600);
  };

  const voiceBillTotal = voiceBillItems.reduce((sum, it) => sum + it.product.selling_price * it.qty, 0);
  const changeToReturn = cashReceived ? Math.max(0, parseFloat(cashReceived) - voiceBillTotal) : 0;

  // KPIs
  const totalUdhaarOutstanding = customers.reduce((sum, c) => sum + Math.max(0, c.current_balance), 0);
  const pendingOrdersCount = orders.filter(o => o.status === 'RECEIVED' || o.status === 'PACKED').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Banner & Shopkeeper Identity */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl mb-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold mb-2">
            <Smartphone className="w-3.5 h-3.5" />
            Shopkeeper Android POS &amp; Operations Studio (Live Simulation)
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            {seedData.shopkeeper.store_name}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Shopkeeper: {seedData.shopkeeper.owner_name} &bull; {seedData.shopkeeper.phone} &bull; UPI: {seedData.shopkeeper.vpa}
          </p>
        </div>

        {/* Quick KPI stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full md:w-auto">
          <div className="bg-slate-800 rounded-2xl p-3 text-center border border-slate-700">
            <span className="text-[10px] text-slate-400 font-bold uppercase">Pending Orders</span>
            <div className="text-xl font-black text-amber-400 mt-0.5">{pendingOrdersCount}</div>
          </div>
          <div className="bg-slate-800 rounded-2xl p-3 text-center border border-slate-700">
            <span className="text-[10px] text-slate-400 font-bold uppercase">Total Udhaar</span>
            <div className="text-xl font-black text-rose-400 mt-0.5">₹{totalUdhaarOutstanding.toLocaleString('en-IN')}</div>
          </div>
          <div className="bg-slate-800 rounded-2xl p-3 text-center border border-slate-700 col-span-2 sm:col-span-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase">Live SKUs</span>
            <div className="text-xl font-black text-emerald-400 mt-0.5">{products.length}</div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 overflow-x-auto gap-2 mb-8 no-scrollbar">
        <button
          onClick={() => setActiveTab('orders')}
          className={`px-4 py-3 text-sm font-bold flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
            activeTab === 'orders'
              ? 'border-emerald-600 text-emerald-700 bg-emerald-50/50 rounded-t-xl'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Orders Queue ({pendingOrdersCount})</span>
        </button>

        <button
          onClick={() => setActiveTab('udhaar')}
          className={`px-4 py-3 text-sm font-bold flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
            activeTab === 'udhaar'
              ? 'border-rose-600 text-rose-700 bg-rose-50/50 rounded-t-xl'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Receipt className="w-4 h-4" />
          <span>Digital Udhaar Khata (Credit)</span>
        </button>

        <button
          onClick={() => setActiveTab('ocr')}
          className={`px-4 py-3 text-sm font-bold flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
            activeTab === 'ocr'
              ? 'border-blue-600 text-blue-700 bg-blue-50/50 rounded-t-xl'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <ScanLine className="w-4 h-4" />
          <span>OCR Wholesale Bill Scanner</span>
        </button>

        <button
          onClick={() => setActiveTab('expiry')}
          className={`px-4 py-3 text-sm font-bold flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
            activeTab === 'expiry'
              ? 'border-purple-600 text-purple-700 bg-purple-50/50 rounded-t-xl'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <CalendarClock className="w-4 h-4" />
          <span>Smart Expiry &amp; FIFO Tracker</span>
        </button>

        <button
          onClick={() => setActiveTab('voice')}
          className={`px-4 py-3 text-sm font-bold flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
            activeTab === 'voice'
              ? 'border-indigo-600 text-indigo-700 bg-indigo-50/50 rounded-t-xl'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Mic className="w-4 h-4" />
          <span>Speech-to-Billing Voice POS</span>
        </button>

        <button
          onClick={() => setActiveTab('database')}
          className={`px-4 py-3 text-sm font-bold flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
            activeTab === 'database'
              ? 'border-cyan-600 text-cyan-700 bg-cyan-50/50 rounded-t-xl'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          <Database className="w-4 h-4 text-cyan-600" />
          <span>Database Inspector (SQLite)</span>
        </button>
      </div>

      {/* ================= TAB 1: ORDERS QUEUE ================= */}
      {activeTab === 'orders' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Order list */}
          <div className="lg:col-span-1 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Incoming Orders</h3>
            {orders.map(o => (
              <div
                key={o.order_id}
                onClick={() => setSelectedOrder(o)}
                className={`p-4 rounded-2xl border cursor-pointer transition ${
                  selectedOrder?.order_id === o.order_id
                    ? 'border-emerald-500 bg-emerald-50/60 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-sm text-slate-900">{o.customer_name}</span>
                  <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                    o.status === 'RECEIVED' ? 'bg-amber-100 text-amber-800' :
                    o.status === 'PACKED' ? 'bg-blue-100 text-blue-800' :
                    o.status === 'BILLED' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                  }`}>
                    {o.status}
                  </span>
                </div>
                <div className="text-xs text-slate-500 mt-1 flex items-center justify-between">
                  <span>{o.items.length} items &bull; ₹{o.total.toFixed(2)}</span>
                  <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100/50 px-1.5 py-0.5 rounded">
                    {o.source}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Selected Order Detail & Actions */}
          <div className="lg:col-span-2">
            {selectedOrder ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                  <div>
                    <span className="text-xs font-mono text-slate-400">Order ID: {selectedOrder.order_id}</span>
                    <h2 className="text-xl font-black text-slate-900 mt-0.5">{selectedOrder.customer_name}</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Phone: {selectedOrder.customer_phone} &bull; Address: {selectedOrder.customer_address}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    {selectedOrder.status === 'RECEIVED' && (
                      <button
                        onClick={() => handleUpdateOrderStatus(selectedOrder.order_id, 'PACKED')}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm"
                      >
                        Mark Packed
                      </button>
                    )}
                    <button
                      onClick={() => handleGenerateBill(selectedOrder)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      Generate Bill &amp; Send WhatsApp
                    </button>
                  </div>
                </div>

                {/* Items Packing Checklist */}
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">Items Checklist</h4>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                    {selectedOrder.items.map((it, idx) => (
                      <div key={idx} className="p-3.5 flex items-center justify-between bg-slate-50/50">
                        <div className="flex items-center gap-3">
                          <input type="checkbox" defaultChecked={selectedOrder.status !== 'RECEIVED'} className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4" />
                          <div>
                            <div className="text-xs font-bold text-slate-900">{it.name}</div>
                            {it.substituted_from && (
                              <div className="text-[10px] text-emerald-700 font-medium">
                                ✨ Option B Substitution: {it.substitution_note}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-xs font-bold text-slate-900">{it.qty} {it.unit} &times; ₹{it.price}</div>
                          <div className="text-xs font-black text-emerald-800">₹{it.qty * it.price}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Order Summary */}
                <div className="p-4 bg-slate-50 rounded-2xl flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-600">Total Bill Payable</span>
                  <span className="text-xl font-black text-slate-950">₹{selectedOrder.total.toFixed(2)}</span>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-400">
                Select an order from the list to view packing details.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Generated Bill Dialog */}
      {generatedBillOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="text-center pb-2 border-b border-slate-200">
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-600">Tax Invoice &amp; Bill</span>
              <h3 className="text-lg font-black text-slate-900 mt-1">{seedData.shopkeeper.store_name}</h3>
              <p className="text-xs text-slate-500">{seedData.shopkeeper.address}</p>
            </div>

            <div className="text-xs space-y-1 text-slate-600">
              <div className="flex justify-between">
                <span>Customer: <strong>{generatedBillOrder.customer_name}</strong></span>
                <span>Date: {new Date().toLocaleDateString()}</span>
              </div>
              <div>Phone: {generatedBillOrder.customer_phone}</div>
            </div>

            <div className="border-t border-b border-slate-200 py-2 space-y-1.5 text-xs">
              {generatedBillOrder.items.map((it, i) => (
                <div key={i} className="flex justify-between">
                  <span>{it.qty}x {it.name}</span>
                  <span className="font-bold">₹{it.qty * it.price}</span>
                </div>
              ))}
              <div className="flex justify-between font-black text-sm pt-2 border-t border-slate-200 text-slate-900">
                <span>Total Amount Due</span>
                <span className="text-emerald-700">₹{generatedBillOrder.total.toFixed(2)}</span>
              </div>
            </div>

            <div className="bg-emerald-50 rounded-xl p-3 text-center border border-emerald-200">
              <span className="text-[10px] text-emerald-800 font-bold uppercase">Pay via UPI Deep Link</span>
              <p className="text-xs font-mono font-bold text-emerald-900 mt-0.5">
                {buildUpiDeepLink(
                  seedData.shopkeeper.vpa,
                  seedData.shopkeeper.store_name,
                  generatedBillOrder.total,
                  `Bill #${generatedBillOrder.order_id}`
                )}
              </p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setGeneratedBillOrder(null)}
                className="flex-1 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl border border-slate-300"
              >
                Close
              </button>
              <button
                onClick={() => {
                  const msg = `Namaste ${generatedBillOrder.customer_name} ji, your order from ${seedData.shopkeeper.store_name} is packed! Total: ₹${generatedBillOrder.total.toFixed(2)}. Pay via UPI: ${buildUpiDeepLink(seedData.shopkeeper.vpa, seedData.shopkeeper.store_name, generatedBillOrder.total, 'Groceries')}`;
                  window.open(`https://api.whatsapp.com/send?phone=${generatedBillOrder.customer_phone.replace(/[^0-9]/g, '')}&text=${encodeURIComponent(msg)}`, '_blank');
                }}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-md"
              >
                <Share2 className="w-3.5 h-3.5" />
                Send via WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 2: UDHAAR KHATA ================= */}
      {activeTab === 'udhaar' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Customer list with red / green badges */}
          <div className="lg:col-span-1 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Customer Ledgers</h3>
              <button
                onClick={() => setShowAddCustomerDialog(true)}
                className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Phone / Khata</span>
              </button>
            </div>
            {customerSuccessMsg && (
              <div className="p-2.5 bg-emerald-50 text-emerald-800 text-xs rounded-xl border border-emerald-200 font-semibold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>{customerSuccessMsg}</span>
              </div>
            )}
            {customers.map(c => {
              const owesMoney = c.current_balance > 0;
              return (
                <div
                  key={c.customer_id}
                  onClick={() => setSelectedCustomer(c)}
                  className={`p-4 rounded-2xl border cursor-pointer transition ${
                    selectedCustomer?.customer_id === c.customer_id
                      ? 'border-rose-500 bg-rose-50/40 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-sm text-slate-900">{c.name}</span>
                    <span
                      className={`text-xs font-black px-2.5 py-0.5 rounded-full ${
                        owesMoney
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {owesMoney ? `₹${c.current_balance} Due` : 'Settled (₹0)'}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-1 flex justify-between">
                    <span>{c.phone}</span>
                    <span className="text-[10px] text-slate-400">
                      {owesMoney ? 'Aap Diye' : 'All Clear'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Customer ledger history & 1-tap WhatsApp reminder */}
          <div className="lg:col-span-2 space-y-6">
            {selectedCustomer ? (
              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                  <div>
                    <h2 className="text-xl font-black text-slate-900">{selectedCustomer.name}</h2>
                    <p className="text-xs text-slate-500">{selectedCustomer.phone} &bull; {selectedCustomer.address}</p>
                    <div className="mt-2 text-sm font-semibold">
                      Running Balance: <span className={selectedCustomer.current_balance > 0 ? 'text-rose-600 font-black text-lg' : 'text-emerald-600 font-black text-lg'}>
                        ₹{selectedCustomer.current_balance.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {selectedCustomer.current_balance > 0 && (
                    <button
                      onClick={() => handleSendReminder(selectedCustomer)}
                      className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-2"
                    >
                      <MessageSquare className="w-4 h-4 fill-white" />
                      1-Tap WhatsApp UPI Reminder
                    </button>
                  )}
                </div>

                {/* Log Entry Form */}
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-3">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Log Immutable Ledger Entry</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div className="flex rounded-xl overflow-hidden border border-slate-300">
                      <button
                        type="button"
                        onClick={() => setNewUdhaarType('DEBIT')}
                        className={`flex-1 py-2 text-xs font-bold transition ${
                          newUdhaarType === 'DEBIT' ? 'bg-rose-600 text-white' : 'bg-white text-slate-700'
                        }`}
                      >
                        Aap Diye (-)
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewUdhaarType('CREDIT')}
                        className={`flex-1 py-2 text-xs font-bold transition ${
                          newUdhaarType === 'CREDIT' ? 'bg-emerald-600 text-white' : 'bg-white text-slate-700'
                        }`}
                      >
                        Aap Paye (+)
                      </button>
                    </div>

                    <div>
                      <input
                        type="number"
                        placeholder="Amount (₹)"
                        value={newUdhaarAmount}
                        onChange={e => setNewUdhaarAmount(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 outline-none focus:border-emerald-600"
                      />
                    </div>

                    <div>
                      <input
                        type="text"
                        placeholder="Description (e.g. 5kg atta)"
                        value={newUdhaarDesc}
                        onChange={e => setNewUdhaarDesc(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 outline-none focus:border-emerald-600"
                      />
                    </div>

                    <button
                      onClick={handleAddUdhaar}
                      className="py-2 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-sm"
                    >
                      Commit Entry
                    </button>
                  </div>
                </div>

                {/* Append-only Transactions Audit Trail */}
                <div>
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                    Transaction History (Immutable Append-Only Audit Trail)
                  </h4>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                    {transactions
                      .filter(t => t.customer_id === selectedCustomer.customer_id)
                      .map(t => {
                        const isDebit = t.type === 'DEBIT';
                        const isAdjusted = t.status === 'ADJUSTED';

                        return (
                          <div
                            key={t.transaction_id}
                            className={`p-3.5 flex items-center justify-between ${
                              isAdjusted ? 'bg-slate-100/70 opacity-60' : 'bg-white'
                            }`}
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${
                                  isDebit ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                                }`}>
                                  {isDebit ? 'Aap Diye (Debit)' : 'Aap Paye (Credit)'}
                                </span>
                                <span className="text-xs font-semibold text-slate-900">{t.description}</span>
                                {t.parent_transaction_id && (
                                  <span className="text-[10px] text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded font-mono">
                                    Reversing #{t.parent_transaction_id}
                                  </span>
                                )}
                              </div>
                              <div className="text-[10px] text-slate-400 mt-1 font-mono">
                                ID: {t.transaction_id} &bull; {new Date(t.timestamp).toLocaleString()}
                              </div>
                            </div>

                            <div className="flex items-center gap-3">
                              <span className={`text-sm font-black ${isDebit ? 'text-rose-600' : 'text-emerald-600'}`}>
                                {isDebit ? '+' : '-'}₹{t.amount.toFixed(2)}
                              </span>

                              {!isAdjusted && !t.parent_transaction_id && (
                                <button
                                  onClick={() => handleAdjustmentEntry(t)}
                                  title="Create linked reversal adjustment entry"
                                  className="text-[10px] text-slate-500 hover:text-rose-700 bg-slate-100 hover:bg-rose-50 px-2 py-1 rounded border border-slate-200 flex items-center gap-1"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  Adjust
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-400">
                Select a customer to view their ledger.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reminder Preview Modal */}
      {reminderModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <span className="text-xs font-bold text-emerald-700 uppercase">WhatsApp UPI Reminder Preview</span>
              <span className="text-xs font-bold text-slate-900">{reminderModal.customer.name}</span>
            </div>

            <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-200 text-xs font-sans text-slate-800 whitespace-pre-wrap">
              {reminderModal.message}
            </div>

            <div className="text-[11px] text-slate-500 space-y-1">
              <p>⚡ Pre-filled zero-fee UPI deep link:</p>
              <code className="block bg-slate-100 p-2 rounded text-[10px] font-mono break-all text-slate-700">
                {reminderModal.upiLink}
              </code>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setReminderModal(null)}
                className="flex-1 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl border border-slate-300"
              >
                Cancel
              </button>
              <a
                href={reminderModal.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setReminderModal(null)}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-md"
              >
                <Send className="w-3.5 h-3.5" />
                Send on WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 3: OCR INVOICE SCANNER ================= */}
      {activeTab === 'ocr' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <span className="text-xs font-bold tracking-wider uppercase text-blue-600">P0 Inward Automation</span>
              <h2 className="text-xl font-black text-slate-900 mt-1">Rapid OCR Wholesale Invoice Scanner</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Snap distributor receipt (Metro, Udaan, local mandi). AI extracts line items in &lt;10s for review.
              </p>
            </div>

            <button
              onClick={handleSimulateScan}
              disabled={isScanning}
              className="px-5 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-2xl text-xs font-bold shadow-md flex items-center gap-2"
            >
              <ScanLine className="w-4 h-4" />
              {isScanning ? 'Scanning Invoice with Vision AI...' : 'Scan Sample Distributor Invoice'}
            </button>
          </div>

          {ocrSuccessMsg && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl text-xs font-bold">
              {ocrSuccessMsg}
            </div>
          )}

          {isScanning ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
              <p className="text-sm font-bold text-slate-700">Vision LLM extracting line items, quantities, costs, and batch numbers...</p>
              <span className="text-xs text-slate-400 font-mono">Gemini 1.5 Flash Receipt Pipeline</span>
            </div>
          ) : scannedLines.length > 0 ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">
                  Extracted {scannedLines.length} Lines from: <strong>{seedData.sample_invoices[0].vendor_name}</strong>
                </span>
                <span className="text-xs font-mono text-slate-500">Invoice: #{seedData.sample_invoices[0].invoice_id}</span>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-3">Product Name</th>
                      <th className="p-3">Qty</th>
                      <th className="p-3">Cost (₹)</th>
                      <th className="p-3">MRP (₹)</th>
                      <th className="p-3">Suggested Selling (₹)</th>
                      <th className="p-3">Batch / Expiry</th>
                      <th className="p-3">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {scannedLines.map((line, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="p-3 font-semibold text-slate-900">
                          {line.name}
                          {line.is_new_sku ? (
                            <span className="ml-2 text-[10px] bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded font-bold">
                              NEW SKU
                            </span>
                          ) : (
                            <span className="ml-2 text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-bold">
                              MATCHED POS
                            </span>
                          )}
                        </td>
                        <td className="p-3 font-bold text-slate-900">{line.quantity} {line.unit}</td>
                        <td className="p-3 text-slate-600">₹{line.cost_price}</td>
                        <td className="p-3 text-slate-600">₹{line.mrp}</td>
                        <td className="p-3 font-black text-emerald-700">₹{line.suggested_selling_price}</td>
                        <td className="p-3 text-slate-500 font-mono text-[11px]">{line.batch_id || 'N/A'} {line.scanned_expiry && `(${line.scanned_expiry})`}</td>
                        <td className="p-3">
                          <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                            Verified ({(line.confidence * 100).toFixed(0)}%)
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  onClick={() => setScannedLines([])}
                  className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl border border-slate-300"
                >
                  Discard
                </button>
                <button
                  onClick={handleApproveInvoice}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl shadow-md flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  Approve &amp; Commit to Live Stock
                </button>
              </div>
            </div>
          ) : (
            <div className="border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center space-y-3">
              <ScanLine className="w-10 h-10 text-slate-400 mx-auto" />
              <h4 className="text-sm font-bold text-slate-700">No invoice scanned yet</h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Click the blue button above to simulate scanning a Metro Cash &amp; Carry wholesale receipt.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 4: SMART EXPIRY & FIFO TRACKER ================= */}
      {activeTab === 'expiry' && (
        <div className="space-y-6">
          {/* Arrival Quick Form */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
            <div>
              <span className="text-xs font-bold tracking-wider uppercase text-purple-600">Undated Bulk Sacks</span>
              <h2 className="text-xl font-black text-slate-900 mt-1">Smart Expiry &amp; FIFO Arrival Tracker</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Bulk sacks (grain, sugar, flour) don&apos;t have printed dates. Logging an arrival auto-computes shelf-life expiry!
              </p>
            </div>

            {arrivalSuccess && (
              <div className="p-3 bg-purple-50 border border-purple-200 text-purple-900 rounded-xl text-xs font-bold">
                {arrivalSuccess}
              </div>
            )}

            <form onSubmit={handleLogArrival} className="grid grid-cols-1 sm:grid-cols-5 gap-3 pt-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Product</label>
                <input
                  type="text"
                  value={arrivalName}
                  onChange={e => setArrivalName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 outline-none focus:border-purple-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Category (Shelf-life Table)</label>
                <select
                  value={arrivalCategory}
                  onChange={e => setArrivalCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 outline-none focus:border-purple-600"
                >
                  <option value="Atta & Grains">Atta &amp; Grains (+3-6 mo)</option>
                  <option value="Spices & Essentials">Sugar / Salt (+24 mo)</option>
                  <option value="Dal & Pulses">Dal &amp; Pulses (+12 mo)</option>
                  <option value="Oils & Ghee">Oils (+12 mo)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Quantity</label>
                <input
                  type="number"
                  value={arrivalQty}
                  onChange={e => setArrivalQty(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 outline-none focus:border-purple-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Unit</label>
                <select
                  value={arrivalUnit}
                  onChange={e => setArrivalUnit(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 outline-none focus:border-purple-600"
                >
                  <option value="kg">kg (sack)</option>
                  <option value="pack">packs</option>
                  <option value="l">Liters</option>
                </select>
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-black shadow-sm"
                >
                  + Log Arrival (&lt;5s)
                </button>
              </div>
            </form>
          </div>

          {/* Expiry Dashboard with Urgency Badges */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">
              Live Stock Expiry Monitor &amp; FIFO Priority
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {products.map(p => {
                const now = new Date().getTime();
                const exp = new Date(p.expiry_date).getTime();
                const daysLeft = Math.round((exp - now) / (1000 * 60 * 60 * 24));

                let badgeColor = 'bg-emerald-100 text-emerald-800 border-emerald-300';
                let label = `Fresh (${daysLeft} days)`;

                if (daysLeft < 0) {
                  badgeColor = 'bg-rose-100 text-rose-800 border-rose-300';
                  label = 'EXPIRED';
                } else if (daysLeft <= 10) {
                  badgeColor = 'bg-rose-100 text-rose-800 border-rose-300';
                  label = `URGENT: ${daysLeft} days left`;
                } else if (daysLeft <= 30) {
                  badgeColor = 'bg-amber-100 text-amber-800 border-amber-300';
                  label = `Sell First Nudge (${daysLeft}d)`;
                }

                return (
                  <div key={p.sku_id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-xs font-bold text-slate-900 truncate" title={p.name}>{p.name}</h4>
                      <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${badgeColor}`}>
                        {label}
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-500 space-y-0.5">
                      <div>Stock: <strong>{p.stock_qty} {p.unit}</strong></div>
                      <div>Expiry: {new Date(p.expiry_date).toLocaleDateString()}</div>
                      {p.is_bulk_undated && (
                        <span className="text-[9px] font-bold text-purple-700 bg-purple-100 px-1.5 py-0.5 rounded">
                          Bulk Auto-Shelf-Life ({p.shelf_life_months}m)
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 5: SPEECH-TO-BILLING VOICE POS ================= */}
      {activeTab === 'voice' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <span className="text-xs font-bold tracking-wider uppercase text-indigo-600">P1 Hands-Free Checkout</span>
              <h2 className="text-xl font-black text-slate-900 mt-1">Speech-to-Billing Voice POS</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Speak items in Hinglish. Trigger-words (&quot;add...&quot;) &amp; fuzzy matching build the bill hands-free.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleSimulateVoice("add 2 packet tata salt aur 1kg sugar")}
                className="px-3 py-2 bg-indigo-100 hover:bg-indigo-200 text-indigo-800 rounded-xl text-xs font-bold"
              >
                Sample Voice 1 (&quot;add salt &amp; sugar&quot;)
              </button>
              <button
                onClick={() => handleSimulateVoice("add 1 packet atta and 1 butter")}
                className="px-3 py-2 bg-indigo-100 hover:bg-indigo-200 text-indigo-800 rounded-xl text-xs font-bold"
              >
                Sample Voice 2 (&quot;add atta &amp; butter&quot;)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Mic interface */}
            <div className="p-6 bg-indigo-50/60 rounded-3xl border border-indigo-200 text-center space-y-4">
              <div
                className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto transition-all ${
                  isListening
                    ? 'bg-rose-500 text-white animate-pulse scale-110 shadow-lg shadow-rose-500/30'
                    : 'bg-indigo-600 text-white shadow-md'
                }`}
              >
                <Mic className="w-8 h-8" />
              </div>

              <div>
                <h4 className="text-sm font-black text-slate-900">
                  {isListening ? 'Listening to Shopkeeper mic...' : 'Push-to-Talk Bluetooth Mic'}
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  Say: <code className="bg-white px-2 py-0.5 rounded text-indigo-700 font-bold">&quot;add 2kg sugar and 1 tata salt&quot;</code>
                </p>
              </div>

              {voiceInput && (
                <div className="bg-white p-3 rounded-2xl border border-indigo-200 text-xs font-mono text-indigo-950">
                  Spoken: &quot;{voiceInput}&quot;
                </div>
              )}
            </div>

            {/* Real-time Bill & Change Calculator */}
            <div className="bg-slate-50 rounded-3xl p-6 border border-slate-200 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Voice Cart / Bill</h4>
                <button
                  onClick={() => setVoiceBillItems([])}
                  className="text-xs font-bold text-rose-600 hover:text-rose-700"
                >
                  Clear Bill
                </button>
              </div>

              {voiceBillItems.length > 0 ? (
                <div className="space-y-2">
                  <div className="divide-y divide-slate-200 bg-white rounded-2xl border border-slate-200 overflow-hidden">
                    {voiceBillItems.map((item, idx) => (
                      <div key={idx} className="p-3 flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-900">{item.qty}x {item.product.name}</span>
                        <span className="font-black text-slate-950">₹{item.product.selling_price * item.qty}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-between items-center text-sm font-black text-slate-950 pt-2">
                    <span>Total Bill:</span>
                    <span className="text-emerald-700 text-lg">₹{voiceBillTotal}</span>
                  </div>

                  {/* Change calculator */}
                  <div className="pt-2 border-t border-slate-200 space-y-2">
                    <label className="block text-xs font-bold text-slate-700">Cash Received from Customer</label>
                    <input
                      type="number"
                      placeholder="e.g. 500"
                      value={cashReceived}
                      onChange={e => setCashReceived(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 outline-none focus:border-indigo-600"
                    />

                    {cashReceived && (
                      <div className="p-3 rounded-xl bg-emerald-100 text-emerald-900 text-xs font-bold flex justify-between">
                        <span>Change to Return:</span>
                        <span className="text-base font-black">₹{changeToReturn}</span>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-center py-10 text-xs text-slate-400">
                  Speak a command or tap the sample voice buttons above to generate a bill hands-free.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 6: DATABASE INSPECTOR (SQLITE) ================= */}
      {activeTab === 'database' && (
        <div className="space-y-6">
          {/* Header & Stats Card */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-2xl bg-cyan-100 text-cyan-700 flex items-center justify-center flex-shrink-0">
                  <Database className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-black text-slate-900">SQLite Database Inspector</h2>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase tracking-wider">
                      Live Active
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Direct inspection of persistent SQLite tables on disk. Mobile phone numbers from storefront orders or Udhaar entries are stored here.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-2">
                    <span className="text-xs font-semibold text-slate-600">File:</span>
                    <code className="text-[11px] font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-800">
                      {dbStats?.db_path || 'locogro/data/locogro.db'}
                    </code>
                    {dbStats?.file_size_bytes && (
                      <span className="text-xs text-slate-500 font-mono">
                        ({(dbStats.file_size_bytes / 1024).toFixed(1)} KB)
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowAddCustomerDialog(true)}
                  className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Add Customer (Phone)
                </button>
                <button
                  onClick={() => fetchDbData(selectedDbTable)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold flex items-center gap-2"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Refresh
                </button>
              </div>
            </div>

            {/* Quick Count Cards */}
            {dbStats?.counts && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-100">
                <div
                  onClick={() => setSelectedDbTable('customers')}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition ${
                    selectedDbTable === 'customers' ? 'border-cyan-500 bg-cyan-50/50 shadow-sm' : 'border-slate-200 bg-slate-50 hover:bg-white'
                  }`}
                >
                  <span className="text-[10px] uppercase font-bold text-slate-500">Customers Table</span>
                  <div className="text-lg font-black text-slate-900 mt-0.5 flex items-center justify-between">
                    <span>{dbStats.counts.customers} records</span>
                    <UserCheck className="w-4 h-4 text-cyan-600" />
                  </div>
                  <span className="text-[10px] text-cyan-700 font-semibold">Stores phone numbers &amp; balances</span>
                </div>

                <div
                  onClick={() => setSelectedDbTable('orders')}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition ${
                    selectedDbTable === 'orders' ? 'border-cyan-500 bg-cyan-50/50 shadow-sm' : 'border-slate-200 bg-slate-50 hover:bg-white'
                  }`}
                >
                  <span className="text-[10px] uppercase font-bold text-slate-500">Orders Table</span>
                  <div className="text-lg font-black text-slate-900 mt-0.5 flex items-center justify-between">
                    <span>{dbStats.counts.orders} records</span>
                    <ShoppingBag className="w-4 h-4 text-emerald-600" />
                  </div>
                  <span className="text-[10px] text-emerald-700 font-semibold">Storefront order phone records</span>
                </div>

                <div
                  onClick={() => setSelectedDbTable('udhaar_transactions')}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition ${
                    selectedDbTable === 'udhaar_transactions' ? 'border-cyan-500 bg-cyan-50/50 shadow-sm' : 'border-slate-200 bg-slate-50 hover:bg-white'
                  }`}
                >
                  <span className="text-[10px] uppercase font-bold text-slate-500">Udhaar Ledger Table</span>
                  <div className="text-lg font-black text-slate-900 mt-0.5 flex items-center justify-between">
                    <span>{dbStats.counts.udhaar_transactions} records</span>
                    <Receipt className="w-4 h-4 text-rose-600" />
                  </div>
                  <span className="text-[10px] text-rose-700 font-semibold">Immutable credit entries</span>
                </div>

                <div
                  onClick={() => setSelectedDbTable('products')}
                  className={`p-3.5 rounded-2xl border cursor-pointer transition ${
                    selectedDbTable === 'products' ? 'border-cyan-500 bg-cyan-50/50 shadow-sm' : 'border-slate-200 bg-slate-50 hover:bg-white'
                  }`}
                >
                  <span className="text-[10px] uppercase font-bold text-slate-500">Products Table</span>
                  <div className="text-lg font-black text-slate-900 mt-0.5 flex items-center justify-between">
                    <span>{dbStats.counts.products} records</span>
                    <ScanLine className="w-4 h-4 text-blue-600" />
                  </div>
                  <span className="text-[10px] text-blue-700 font-semibold">Catalog, prices &amp; expiry</span>
                </div>
              </div>
            )}
          </div>

          {/* Table Viewer */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <span className="text-xs font-black uppercase tracking-wider text-slate-500">Active Table:</span>
                <span className="font-mono text-sm font-bold text-cyan-800 bg-cyan-50 px-2.5 py-1 rounded-lg border border-cyan-200">
                  {selectedDbTable}
                </span>
                <span className="text-xs text-slate-500">({dbRows.length} rows)</span>
              </div>
              <div className="text-xs text-slate-400 flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Live query via Node.js native SQLite
              </div>
            </div>

            {dbRows.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs">
                No records found in table {selectedDbTable}.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-black tracking-wider border-b border-slate-200">
                    <tr>
                      {Object.keys(dbRows[0]).map(col => (
                        <th key={col} className="px-4 py-3 whitespace-nowrap">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    {dbRows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/80 transition">
                        {Object.entries(row).map(([key, val]: [string, any], colIdx) => {
                          const isPhoneCol = key.toLowerCase().includes('phone');
                          const isTargetPhone = isPhoneCol && (String(val).includes('8692939033') || String(val).includes('9136473269'));
                          return (
                            <td key={colIdx} className="px-4 py-2.5 whitespace-nowrap">
                              {isTargetPhone ? (
                                <span className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md font-bold text-xs">
                                  <Check className="w-3 h-3 text-emerald-600" />
                                  {String(val)}
                                </span>
                              ) : isPhoneCol ? (
                                <span className="text-cyan-700 font-bold">
                                  {String(val)}
                                </span>
                              ) : typeof val === 'object' && val !== null ? (
                                <span className="text-slate-500 text-[11px] truncate max-w-xs block font-sans">
                                  {JSON.stringify(val)}
                                </span>
                              ) : (
                                <span className="text-slate-800">{String(val ?? '')}</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Add Customer (Phone) */}
      {showAddCustomerDialog && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base">Add New Customer</h3>
                  <p className="text-xs text-slate-500">Persists directly to SQLite database</p>
                </div>
              </div>
              <button
                onClick={() => setShowAddCustomerDialog(false)}
                className="text-slate-400 hover:text-slate-600 font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveNewCustomer} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Customer Name</label>
                <input
                  type="text"
                  placeholder="e.g. Durva"
                  value={newCustomerName}
                  onChange={e => setNewCustomerName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 outline-none focus:border-rose-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Mobile / WhatsApp Phone Number</label>
                <input
                  type="tel"
                  placeholder="e.g. 8692939033"
                  value={newCustomerPhone}
                  onChange={e => setNewCustomerPhone(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 outline-none focus:border-rose-500 font-mono"
                  required
                />
                <p className="text-[11px] text-slate-500 mt-1">Saved in SQLite for WhatsApp billing receipts and 1-tap Udhaar payment reminders.</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Initial Udhaar Due (₹, optional)</label>
                <input
                  type="number"
                  placeholder="0"
                  value={newCustomerBalance}
                  onChange={e => setNewCustomerBalance(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddCustomerDialog(false)}
                  className="flex-1 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl border border-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 shadow-md"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Save to SQLite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  PackageCheck,
  Clock,
  CheckCircle2,
  AlertCircle,
  X,
  ExternalLink,
  ShoppingBag,
  RefreshCw,
  MapPin,
  Calendar,
  Search,
  Truck,
  CreditCard,
  Phone
} from 'lucide-react';

interface MyOrdersModalProps {
  isOpen: boolean;
  onClose: () => void;
  customerPhone: string;
  customerName: string;
}

export default function MyOrdersModal({
  isOpen,
  onClose,
  customerPhone,
  customerName
}: MyOrdersModalProps) {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchPhone, setSearchPhone] = useState(customerPhone || '');

  // Initialize or update search phone from props or localStorage
  useEffect(() => {
    if (customerPhone) {
      setSearchPhone(customerPhone);
    } else if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('locogro_active_customer');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed.phone) setSearchPhone(parsed.phone);
        } else {
          const lastOrder = localStorage.getItem('locogro_last_order');
          if (lastOrder) {
            const parsed = JSON.parse(lastOrder);
            if (parsed.customer_phone) setSearchPhone(parsed.customer_phone);
          }
        }
      } catch (e) {}
    }
  }, [isOpen, customerPhone]);

  const fetchOrders = async (phoneToQuery?: string) => {
    const targetPhone = phoneToQuery || searchPhone || customerPhone;
    if (!targetPhone) {
      setError('Please enter your 10-digit mobile number to view orders.');
      return;
    }
    const cleanDigits = targetPhone.replace(/[^0-9]/g, '').slice(-10);
    if (cleanDigits.length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/v1/orders?customer_phone=${encodeURIComponent(cleanDigits)}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.orders)) {
        setOrders(data.orders);
        if (typeof window !== 'undefined') {
          localStorage.setItem('locogro_customer_phone', cleanDigits);
        }
      } else {
        setOrders([]);
      }
    } catch (err: any) {
      setError('Could not load orders. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      const target = customerPhone || searchPhone;
      if (target && target.replace(/[^0-9]/g, '').slice(-10).length === 10) {
        fetchOrders(target);
      }
    }
  }, [isOpen]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[88vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-emerald-700 via-teal-800 to-emerald-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center shadow-inner">
              <PackageCheck className="w-5 h-5 text-emerald-200" />
            </div>
            <div>
              <h3 className="text-base font-black tracking-tight flex items-center gap-2">
                <span>Live Order Tracking</span>
                {orders.length > 0 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/30 border border-emerald-300/30">
                    {orders.length} {orders.length === 1 ? 'Order' : 'Orders'}
                  </span>
                )}
              </h3>
              <p className="text-[11px] text-emerald-100 font-medium">
                {customerName && customerName !== 'Customer' ? `${customerName} • ` : ''}
                {searchPhone ? `+91 ${searchPhone.replace(/[^0-9]/g, '').slice(-10)}` : 'Hyperlocal Kirana Delivery'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => fetchOrders()}
              disabled={loading}
              title="Refresh Orders"
              className="p-2 rounded-xl hover:bg-white/10 text-white/80 hover:text-white transition active:scale-95"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-white/10 text-white/80 hover:text-white transition active:scale-95"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Phone Lookup Bar (if user wants to track by phone or change number) */}
        <div className="p-3 bg-slate-100 border-b border-slate-200">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchOrders(searchPhone);
            }}
            className="flex items-center gap-2"
          >
            <div className="relative flex-1">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                placeholder="Enter 10-digit mobile number to track orders..."
                value={searchPhone}
                onChange={(e) => setSearchPhone(e.target.value)}
                maxLength={13}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs rounded-xl transition shadow-sm flex items-center gap-1 shrink-0"
            >
              {loading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              <span>Track</span>
            </button>
          </form>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4 bg-slate-50">
          {loading && orders.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs font-semibold flex flex-col items-center gap-2">
              <RefreshCw className="w-7 h-7 animate-spin text-emerald-600" />
              <span>Fetching live status from Kirana store...</span>
            </div>
          ) : error ? (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          ) : orders.length === 0 ? (
            <div className="py-10 text-center text-slate-500 space-y-3">
              <div className="w-16 h-16 rounded-full bg-slate-200 flex items-center justify-center mx-auto text-slate-400">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <p className="text-sm font-bold text-slate-800">No Orders Found</p>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                {searchPhone
                  ? `No orders linked to +91 ${searchPhone.replace(/[^0-9]/g, '').slice(-10)} yet. Place an order on the storefront and track live delivery here!`
                  : 'Enter your 10-digit mobile number above to look up active Kirana orders.'}
              </p>
            </div>
          ) : (
            orders.map((order: any, idx: number) => {
              const status = (order.status || 'RECEIVED').toUpperCase();
              const isDelivered = status === 'DELIVERED';
              const isOutForDelivery = status === 'OUT_FOR_DELIVERY' || status === 'READY';
              const isPacked = status === 'PACKED' || status === 'BILLED' || status === 'PREPARING';
              const total = order.total || order.total_amount || 0;
              const dateStr = order.createdAt
                ? new Date(order.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit'
                  })
                : 'Just now';

              return (
                <div
                  key={order.order_id || idx}
                  className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3 hover:border-emerald-300 transition"
                >
                  {/* Order Title & Badge */}
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-slate-900">
                        #{order.order_id || `ORD-${idx + 1}`}
                      </span>
                      <span className="text-[11px] text-slate-400 flex items-center gap-1 font-medium">
                        <Calendar className="w-3 h-3" />
                        {dateStr}
                      </span>
                    </div>

                    {/* Status Pill */}
                    <div
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                        isDelivered
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : isOutForDelivery
                          ? 'bg-amber-100 text-amber-800 border border-amber-300 animate-pulse'
                          : isPacked
                          ? 'bg-blue-100 text-blue-800 border border-blue-300'
                          : 'bg-slate-100 text-slate-700 border border-slate-300'
                      }`}
                    >
                      {isDelivered ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                          <span>Delivered</span>
                        </>
                      ) : isOutForDelivery ? (
                        <>
                          <Truck className="w-3 h-3 text-amber-700" />
                          <span>Out for Delivery</span>
                        </>
                      ) : isPacked ? (
                        <>
                          <PackageCheck className="w-3 h-3 text-blue-700" />
                          <span>Packed by Store</span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-3 h-3 text-slate-700" />
                          <span>Order Confirmed</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* 4-Stage Progress Stepper */}
                  <div className="py-1">
                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 mb-1.5 px-1">
                      <span className="text-emerald-700 font-black">1. Confirmed</span>
                      <span className={isPacked || isOutForDelivery || isDelivered ? 'text-emerald-700 font-black' : 'text-slate-400'}>2. Packing</span>
                      <span className={isOutForDelivery || isDelivered ? 'text-emerald-700 font-black' : 'text-slate-400'}>3. On the Way</span>
                      <span className={isDelivered ? 'text-emerald-700 font-black' : 'text-slate-400'}>4. Delivered</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden flex">
                      <div className="bg-emerald-500 h-full w-1/4" />
                      <div className={`h-full w-1/4 transition-all duration-300 ${isPacked || isOutForDelivery || isDelivered ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                      <div className={`h-full w-1/4 transition-all duration-300 ${isOutForDelivery || isDelivered ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                      <div className={`h-full w-1/4 transition-all duration-300 ${isDelivered ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                    </div>
                  </div>

                  {/* Items list */}
                  <div className="space-y-1 text-xs bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    {Array.isArray(order.items) &&
                      order.items.map((item: any, itemIdx: number) => (
                        <div key={itemIdx} className="flex justify-between text-slate-700">
                          <span className="font-medium text-slate-800">
                            {item.qty || 1}x {item.name}{' '}
                            {item.unit ? `(${item.unit})` : ''}
                          </span>
                          <span className="font-bold text-slate-900">
                            ₹{((item.price || 0) * (item.qty || 1)).toFixed(2)}
                          </span>
                        </div>
                      ))}
                  </div>

                  {/* Delivery & Payment Info */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1 text-[11px] text-slate-500 font-medium">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                        <span className="truncate max-w-[190px]">
                          {order.delivery_address || order.customer_address || (order.delivery_type === 'PICKUP' ? 'Store Pickup' : 'Local Delivery')}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-[10px] text-emerald-700 font-bold">
                        <CreditCard className="w-3 h-3 text-emerald-600" />
                        <span>{order.payment_method === 'COD' ? 'Cash on Delivery' : 'Direct UPI (0% Fee)'}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[10px] text-slate-400 font-bold uppercase">Total Bill</div>
                      <div className="text-sm font-black text-emerald-700">₹{Number(total).toFixed(2)}</div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-white border-t border-slate-200 flex items-center justify-between">
          <div className="text-[11px] text-slate-500 font-medium">
            ⚡ Direct synchronization with Kirana Store POS
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-sm transition active:scale-95"
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
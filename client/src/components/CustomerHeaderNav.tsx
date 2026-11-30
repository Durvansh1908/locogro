'use client';

import React, { useState, useEffect } from 'react';
import { LogOut, CheckCircle2, ChevronDown, User, MapPin } from 'lucide-react';

export default function CustomerHeaderNav() {
  const [customer, setCustomer] = useState<{
    customer_id?: string;
    name?: string;
    phone?: string;
    address?: string;
  } | null>(null);
  const [open, setOpen] = useState(false);

  const syncCustomer = () => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('locogro_active_customer');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (parsed && (parsed.name || parsed.phone)) {
            setCustomer(parsed);
            return;
          }
        } catch {
          // ignore error
        }
      }
      setCustomer(null);
    }
  };

  useEffect(() => {
    syncCustomer();
    const handleStorage = () => syncCustomer();
    window.addEventListener('storage', handleStorage);
    window.addEventListener('locogro_customer_change', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('locogro_customer_change', handleStorage);
    };
  }, []);

  const handleSignOut = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('locogro_active_customer');
      setCustomer(null);
      setOpen(false);
      window.dispatchEvent(new Event('locogro_customer_change'));
    }
  };

  if (!customer || !customer.name) return null;

  const firstName = customer.name.split(' ')[0];

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200 transition text-xs shadow-sm group"
        title="Amazon-style Customer Account Menu"
      >
        <div className="w-6 h-6 rounded-full bg-emerald-600 text-white font-black flex items-center justify-center text-[10px] shadow-sm">
          {customer.name.slice(0, 2).toUpperCase()}
        </div>
        <div className="text-left leading-tight">
          <div className="text-[10px] text-emerald-800 font-medium">Hello, {firstName}</div>
          <div className="text-xs font-black text-slate-900 flex items-center gap-0.5">
            <span>Account</span>
            <ChevronDown className="w-3 h-3 text-emerald-700 transition group-hover:translate-y-0.5" />
          </div>
        </div>
      </button>

      {open && (
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-150 text-slate-800">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <div className="w-10 h-10 rounded-full bg-emerald-600 text-white font-black flex items-center justify-center text-sm shadow-sm">
                {customer.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[10px] text-emerald-700 font-extrabold uppercase tracking-wide flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  Verified Customer
                </div>
                <div className="text-xs font-black text-slate-900 truncate">{customer.name}</div>
                <div className="text-[11px] text-slate-500 font-medium">{customer.phone}</div>
              </div>
            </div>

            {customer.address && (
              <div className="my-3 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-600 flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                <span className="line-clamp-2">{customer.address}</span>
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 space-y-2">
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full py-2.5 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs flex items-center justify-center gap-2 border border-rose-200 transition active:scale-95 shadow-sm"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out of LocoGro</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

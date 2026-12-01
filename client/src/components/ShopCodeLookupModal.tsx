'use client';

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import {
  Search,
  Store,
  MapPin,
  CheckCircle2,
  AlertCircle,
  X,
  ArrowRight,
  ShieldCheck,
  Package,
} from 'lucide-react';

interface ShopCodeLookupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectShop?: (shop: any) => void;
  onSwitchToScanner?: () => void;
}

export function ShopCodeLookupModal({
  isOpen,
  onClose,
  onSelectShop,
  onSwitchToScanner,
}: ShopCodeLookupModalProps) {
  const router = useRouter();
  const [shopCodeInput, setShopCodeInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [matchedShop, setMatchedShop] = useState<any>(null);

  if (!isOpen || typeof document === 'undefined') return null;

  const handleLookup = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = shopCodeInput.trim().toUpperCase();
    if (!clean) {
      setErrorMsg('Please enter a Shop Code (e.g. LG-7F3K9P).');
      return;
    }

    setIsLoading(true);
    setErrorMsg('');
    setMatchedShop(null);

    try {
      const res = await fetch(`/api/v1/shopkeeper/lookup?code=${encodeURIComponent(clean)}`);
      const data = await res.json();

      if (res.ok && data.success && data.shop) {
        setMatchedShop(data.shop);
      } else {
        if (data.is_inactive) {
          setErrorMsg(data.error || 'This shop is currently inactive.');
        } else {
          setErrorMsg(data.error || 'Shop not found. Please check the Shop Code.');
        }
      }
    } catch (err: any) {
      setErrorMsg('Could not connect to store network. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirmShop = () => {
    if (!matchedShop) return;
    if (typeof window !== 'undefined') {
      localStorage.setItem('locogro_active_shop_id', matchedShop.shopkeeper_id);
      localStorage.setItem('locogro_active_shop_code', matchedShop.shop_code);
    }
    if (onSelectShop) {
      onSelectShop(matchedShop);
    }
    onClose();
    router.push(`/store/${matchedShop.shop_code || matchedShop.shopkeeper_id}`);
  };

  return createPortal(
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150"
    >
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden text-slate-900 animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 bg-emerald-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-700 flex items-center justify-center">
              <Store className="w-4 h-4 text-emerald-200" />
            </div>
            <div>
              <h3 className="text-base font-black leading-tight">Enter Shop Code</h3>
              <p className="text-[11px] text-emerald-200 font-medium">
                Find and shop at your local Kirana store
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-emerald-900/60 hover:bg-emerald-900 text-emerald-200 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          <form onSubmit={handleLookup} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Shop Code (Printed on the store poster)
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={shopCodeInput}
                  onChange={(e) => {
                    setShopCodeInput(e.target.value.toUpperCase());
                    setErrorMsg('');
                  }}
                  placeholder="e.g. LG-7F3K9P or LG-9M2X6R"
                  className="w-full pl-4 pr-12 py-3 rounded-2xl bg-slate-50 border-2 border-slate-200 focus:border-emerald-600 focus:bg-white text-base font-mono font-bold tracking-wider uppercase text-slate-900 outline-none transition"
                  autoFocus
                />
                <button
                  type="submit"
                  disabled={isLoading || !shopCodeInput.trim()}
                  className="absolute right-2 top-2 bottom-2 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-200 text-white font-bold transition flex items-center justify-center"
                >
                  {isLoading ? (
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  ) : (
                    <Search className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
              <span>Find code on the store poster or standee</span>
              {onSwitchToScanner && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSwitchToScanner();
                  }}
                  className="font-bold text-emerald-700 hover:text-emerald-800 flex items-center gap-1 underline underline-offset-2"
                >
                  <Store className="w-3 h-3" />
                  <span>Scan QR instead</span>
                </button>
              )}
            </div>
          </form>

          {/* Error Message */}
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">{errorMsg}</div>
                <div className="text-[10px] text-rose-600 mt-0.5">
                  Please verify the code printed on the poster or scan the QR code directly with your phone camera.
                </div>
              </div>
            </div>
          )}

          {/* Matched Store Confirmation Card */}
          {matchedShop && (
            <div className="p-4 rounded-2xl bg-emerald-50/80 border-2 border-emerald-500/50 space-y-3 animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-start justify-between">
                <div>
                  <div className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-emerald-800 tracking-wider">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Store Verified
                  </div>
                  <h4 className="text-lg font-black text-slate-950 mt-0.5">
                    {matchedShop.store_name}
                  </h4>
                  <div className="text-xs text-slate-600 flex items-center gap-1 mt-0.5 font-medium">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                    <span>{matchedShop.address || 'Local Market'}</span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="px-2.5 py-1 rounded-xl bg-white border border-emerald-300 text-xs font-mono font-black text-emerald-900 shadow-sm">
                    {matchedShop.shop_code}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-emerald-200/80 flex items-center justify-between text-xs text-slate-600">
                <span className="flex items-center gap-1.5 font-bold">
                  <Package className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{matchedShop.product_count} products live</span>
                </span>
                <span className="text-[11px] font-bold text-slate-500">
                  Owner: {matchedShop.owner_name}
                </span>
              </div>

              <button
                type="button"
                onClick={handleConfirmShop}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-black text-sm flex items-center justify-center gap-2 shadow-md transition"
              >
                <span>Confirm &amp; Shop at This Store</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

export default ShopCodeLookupModal;

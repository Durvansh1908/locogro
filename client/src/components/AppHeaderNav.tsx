'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ShoppingBag,
  Smartphone,
  Store,
  PackageCheck,
  ChevronDown,
  LogOut,
  CheckCircle2,
  MapPin,
  Lock,
  QrCode,
  Camera,
} from 'lucide-react';
import MyOrdersModal from './MyOrdersModal';
import { ShopCodeLookupModal } from './ShopCodeLookupModal';
import { ShopQrScannerModal } from './ShopQrScannerModal';
import LanguageSelector from './LanguageSelector';
import { TRANSLATIONS, getStoredLanguage, SupportedLanguage } from '../utils/translations';

export default function AppHeaderNav() {
  const pathname = usePathname();
  const [currentLang, setCurrentLang] = useState<SupportedLanguage>('en');
  const [customer, setCustomer] = useState<{
    customer_id?: string;
    name?: string;
    phone?: string;
    address?: string;
    shopkeeper_id?: string;
  } | null>(null);

  const [shopkeeper, setShopkeeper] = useState<{
    store_name?: string;
    owner_name?: string;
    shopkeeper_id?: string;
    shop_code?: string;
  } | null>(null);

  const [openDropdown, setOpenDropdown] = useState(false);
  const [isOrdersModalOpen, setIsOrdersModalOpen] = useState(false);
  const [isLookupOpen, setIsLookupOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [activeShopId, setActiveShopId] = useState<string | null>(null);
  const [activeShopCode, setActiveShopCode] = useState<string | null>(null);

  const syncAuthState = () => {
    if (typeof window !== 'undefined') {
      const storedShopId = localStorage.getItem('locogro_active_shop_id');
      const storedShopCode = localStorage.getItem('locogro_active_shop_code');
      setActiveShopId(storedShopId || null);
      setActiveShopCode(storedShopCode || null);

      const role = localStorage.getItem('locogro_user_role');
      const token = localStorage.getItem('locogro_auth_token');

      // 1. If role is explicitly shopkeeper
      if (role === 'shopkeeper') {
        const storedShop = localStorage.getItem('locogro_active_shopkeeper');
        if (storedShop && token) {
          try {
            const parsed = JSON.parse(storedShop);
            if (parsed && (parsed.store_name || parsed.owner_name) && parsed.shopkeeper_id) {
              setShopkeeper(parsed);
              setCustomer(null);
              return;
            }
          } catch {
            // ignore
          }
        }
      }

      // 2. If role is customer
      if (role === 'customer' || !role) {
        const storedCust = localStorage.getItem('locogro_active_customer');
        if (storedCust) {
          try {
            const parsed = JSON.parse(storedCust);
            if (parsed && (parsed.name || parsed.phone)) {
              setCustomer(parsed);
              setShopkeeper(null);
              return;
            }
          } catch {
            // ignore
          }
        }
      }

      // 3. Fallback check for shopkeeper if role was not set
      const storedShop = localStorage.getItem('locogro_active_shopkeeper');
      if (storedShop && token) {
        try {
          const parsed = JSON.parse(storedShop);
          if (parsed && (parsed.store_name || parsed.owner_name) && parsed.shopkeeper_id) {
            setShopkeeper(parsed);
            setCustomer(null);
            return;
          }
        } catch {
          // ignore
        }
      }

      setCustomer(null);
      setShopkeeper(null);
    }
  };

  useEffect(() => {
    syncAuthState();
    setCurrentLang(getStoredLanguage());

    const handleStorage = () => syncAuthState();
    const handleLangChange = (e: any) => {
      if (e?.detail) setCurrentLang(e.detail);
      else setCurrentLang(getStoredLanguage());
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener('locogro_customer_change', handleStorage);
    window.addEventListener('locogro_auth_change', handleStorage);
    window.addEventListener('locogro_language_changed', handleLangChange);

    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('locogro_customer_change', handleStorage);
      window.removeEventListener('locogro_auth_change', handleStorage);
      window.removeEventListener('locogro_language_changed', handleLangChange);
    };
  }, []);

  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.en;

  const handleSignOut = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('locogro_active_customer');
      localStorage.removeItem('locogro_user_role');
      localStorage.removeItem('locogro_auth_token');
      setCustomer(null);
      setOpenDropdown(false);
      window.dispatchEvent(new Event('locogro_customer_change'));
      window.dispatchEvent(new Event('locogro_auth_change'));
    }
  };

  // If Logged in as a CUSTOMER:
  // Customers only have access to Buy Products & My Orders!
  // Shopkeeper POS, Udhar Khata, and Store Registration are strictly hidden!
  if (customer && (customer.name || customer.phone)) {
    const firstName = customer.name ? customer.name.split(' ')[0] : 'Customer';

    return (
      <nav className="flex items-center gap-2 sm:gap-3 text-sm font-medium">
        <LanguageSelector />
        {/* Enter Shop Code */}
        <button
          type="button"
          onClick={() => setIsLookupOpen(true)}
          className="flex items-center gap-1.5 text-slate-700 hover:text-emerald-700 bg-white hover:bg-slate-50 border border-slate-200 transition-colors py-1.5 px-3 rounded-xl font-bold text-xs shadow-sm active:scale-95"
          title="Enter Shop Code from Poster or Standee"
        >
          <QrCode className="w-3.5 h-3.5 text-emerald-600" />
          <span>{t.enterShopCode}</span>
        </button>

        {/* Customer Catalog Buy Link */}
        <Link
          href={activeShopId ? `/store/${activeShopCode || activeShopId}` : '/#find-shop'}
          className="flex items-center gap-1.5 text-emerald-800 bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200 transition-colors py-1.5 px-3 rounded-xl font-bold text-xs shadow-sm"
        >
          <ShoppingBag className="w-3.5 h-3.5 text-emerald-600" />
          <span>{activeShopId ? t.buyProducts : t.findShop}</span>
        </Link>

        {/* My Orders Button */}
        <button
          type="button"
          onClick={() => setIsOrdersModalOpen(true)}
          className="flex items-center gap-1.5 text-slate-700 hover:text-emerald-700 bg-slate-100 hover:bg-slate-200/70 border border-slate-200 transition-colors py-1.5 px-3 rounded-xl font-bold text-xs shadow-sm"
        >
          <PackageCheck className="w-3.5 h-3.5 text-emerald-600" />
          <span>{t.myOrders}</span>
        </button>

        {/* Customer Account Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenDropdown((prev) => !prev)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 shadow-sm transition text-xs group"
          >
            <div className="w-6 h-6 rounded-full bg-emerald-600 text-white font-black flex items-center justify-center text-[10px] shadow-sm">
              {(customer.name || 'C').slice(0, 2).toUpperCase()}
            </div>
            <div className="text-left leading-tight hidden sm:block">
              <div className="text-[10px] text-emerald-800 font-medium">Hello, {firstName}</div>
              <div className="text-xs font-black text-slate-900 flex items-center gap-0.5">
                <span>Account</span>
                <ChevronDown className="w-3 h-3 text-emerald-700 transition group-hover:translate-y-0.5" />
              </div>
            </div>
          </button>

          {openDropdown && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setOpenDropdown(false)} />
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-150 text-slate-800">
                <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                  <div className="w-10 h-10 rounded-full bg-emerald-600 text-white font-black flex items-center justify-center text-sm shadow-sm">
                    {(customer.name || 'C').slice(0, 2).toUpperCase()}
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

                <div className="py-2 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenDropdown(false);
                      setIsOrdersModalOpen(true);
                    }}
                    className="w-full py-2 px-3 rounded-xl hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center gap-2 transition"
                  >
                    <PackageCheck className="w-4 h-4 text-emerald-600" />
                    <span>View My Order History</span>
                  </button>

                  <Link
                    href={activeShopId ? `/store/${activeShopCode || activeShopId}` : '/#find-shop'}
                    onClick={() => setOpenDropdown(false)}
                    className="w-full py-2 px-3 rounded-xl hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center gap-2 transition"
                  >
                    <ShoppingBag className="w-4 h-4 text-emerald-600" />
                    <span>{activeShopId ? 'Browse Store Catalog' : 'Find & Select Store'}</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setOpenDropdown(false);
                      setIsLookupOpen(true);
                    }}
                    className="w-full py-2 px-3 rounded-xl hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center gap-2 transition"
                  >
                    <QrCode className="w-4 h-4 text-emerald-600" />
                    <span>Change Shop via Code</span>
                  </button>

                  <a
                    href="/#find-shop"
                    onClick={() => setOpenDropdown(false)}
                    className="w-full py-2 px-3 rounded-xl hover:bg-slate-100 text-slate-700 font-bold text-xs flex items-center gap-2 transition"
                  >
                    <Store className="w-4 h-4 text-emerald-600" />
                    <span>Browse All Kirana Shops</span>
                  </a>
                </div>

                <div className="pt-2 border-t border-slate-100">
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

        {/* Modal for Orders */}
        <MyOrdersModal
          isOpen={isOrdersModalOpen}
          onClose={() => setIsOrdersModalOpen(false)}
          customerPhone={customer.phone || ''}
          customerName={customer.name || 'Customer'}
        />

        {/* Shop Code Lookup Modal */}
        <ShopCodeLookupModal
          isOpen={isLookupOpen}
          onClose={() => setIsLookupOpen(false)}
        />
      </nav>
    );
  }

  // If Logged in as SHOPKEEPER:
  if (shopkeeper && (shopkeeper.store_name || shopkeeper.owner_name) && shopkeeper.shopkeeper_id) {
    const isInsidePos = pathname === '/demo';

    return (
      <nav className="flex items-center gap-2 sm:gap-4 text-sm font-medium">
        <LanguageSelector />
        {!isInsidePos && (
          <>
            <Link
              href={`/store/${shopkeeper.shop_code || shopkeeper.shopkeeper_id}`}
              className="flex items-center gap-1.5 text-slate-700 hover:text-emerald-700 py-1.5 px-3 rounded-xl font-bold text-xs hover:bg-slate-100 transition"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden sm:inline">{t.storefront}</span>
            </Link>

            <Link
              href={`/demo?shop=${shopkeeper.shopkeeper_id}`}
              className="flex items-center gap-1.5 text-emerald-800 bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200 py-1.5 px-3 rounded-xl font-bold text-xs shadow-sm transition"
            >
              <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t.shopkeeperPos}</span>
            </Link>
          </>
        )}

        <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
          <span className="text-xs font-black text-slate-900 hidden sm:inline">
            {shopkeeper.store_name}
          </span>
          <button
            type="button"
            onClick={() => {
              localStorage.removeItem('locogro_active_shopkeeper');
              localStorage.removeItem('locogro_user_role');
              localStorage.removeItem('locogro_auth_token');
              localStorage.removeItem('locogro_active_shop_id');
              localStorage.removeItem('locogro_active_shop_code');
              Object.keys(localStorage).forEach((key) => {
                if (key.startsWith('locogro_active_inventory_')) {
                  localStorage.removeItem(key);
                }
              });
              setShopkeeper(null);
              window.dispatchEvent(new Event('locogro_auth_change'));
              window.location.href = '/login?mode=login&role=shopkeeper&message=You+have+been+logged+out+successfully.';
            }}
            className="flex items-center gap-1 text-slate-500 hover:text-rose-600 text-xs font-bold py-1 px-2 rounded-lg hover:bg-rose-50 transition"
            title="Sign Out of Shopkeeper Account"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="text-[11px]">{t.signOut}</span>
          </button>
        </div>
      </nav>
    );
  }

  // If Visitor (not logged in):
  return (
    <nav className="flex items-center gap-2 sm:gap-3 text-sm font-medium">
      <LanguageSelector />
      {/* Enter Shop Code */}
      <button
        type="button"
        onClick={() => setIsLookupOpen(true)}
        className="flex items-center gap-1.5 text-slate-700 hover:text-emerald-700 bg-white hover:bg-slate-50 border border-slate-200 transition-colors py-1.5 px-2.5 rounded-xl font-bold text-xs shadow-sm active:scale-95"
        title="Enter Shop Code from Poster or Standee"
      >
        <QrCode className="w-3.5 h-3.5 text-emerald-600" />
        <span>{t.shopCode}</span>
      </button>

      {/* Camera QR Scanner */}
      <button
        type="button"
        onClick={() => setIsScannerOpen(true)}
        className="hidden sm:flex items-center gap-1.5 text-slate-700 hover:text-emerald-700 bg-white hover:bg-slate-50 border border-slate-200 transition-colors py-1.5 px-2.5 rounded-xl font-bold text-xs shadow-sm active:scale-95"
        title="Scan Store Standee with Camera"
      >
        <Camera className="w-3.5 h-3.5 text-emerald-600" />
        <span>{(t as any).scanQr || t.scanQrTab || 'Scan QR'}</span>
      </button>

      {/* Dynamic Storefront Link */}
      {activeShopId ? (
        <Link
          href={`/store/${activeShopCode || activeShopId}`}
          className="flex items-center gap-1.5 text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors py-1.5 px-2.5 rounded-xl font-bold text-xs shadow-sm"
        >
          <ShoppingBag className="w-3.5 h-3.5 text-emerald-600" />
          <span>{t.myStore}</span>
        </Link>
      ) : (
        <a
          href="/#find-shop"
          className="flex items-center gap-1.5 text-slate-700 hover:text-emerald-700 transition-colors py-1 px-2.5 rounded-lg hover:bg-slate-100 text-xs font-semibold"
        >
          <ShoppingBag className="w-3.5 h-3.5 text-emerald-600" />
          <span>{t.findShop}</span>
        </a>
      )}

      <Link
        href="/login?mode=login&role=shopkeeper&returnUrl=/demo&message=Please+log+in+to+access+your+Shopkeeper+POS."
        className="flex items-center gap-1.5 text-slate-700 hover:text-emerald-700 transition-colors py-1 px-2.5 rounded-lg hover:bg-slate-100 text-xs font-semibold"
      >
        <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
        <span>{t.shopkeeperPos}</span>
      </Link>

      <Link
        href={activeShopId ? `/login?shop=${activeShopId}&returnUrl=/store/${activeShopCode || activeShopId}` : '/login'}
        className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-xl text-xs transition shadow-sm active:scale-95"
      >
        <Store className="w-3.5 h-3.5 text-white" />
        <span>{(t as any).registerLogin || 'Login / Register'}</span>
      </Link>

      {/* Shop Code Lookup Modal */}
      <ShopCodeLookupModal
        isOpen={isLookupOpen}
        onClose={() => setIsLookupOpen(false)}
        onSwitchToScanner={() => {
          setIsLookupOpen(false);
          setIsScannerOpen(true);
        }}
      />

      {/* Shop QR Scanner Modal */}
      <ShopQrScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onSwitchToManual={() => {
          setIsScannerOpen(false);
          setIsLookupOpen(true);
        }}
      />
    </nav>
  );
}

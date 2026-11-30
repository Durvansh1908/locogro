'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  ShoppingBag,
  Calculator,
  Mic,
  CalendarClock,
  ScanLine,
  Receipt,
  Store,
  QrCode,
  RotateCcw,
  Plus,
  ArrowLeft,
  LogOut,
  ChevronLeft,
  ChevronRight,
  X,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';

export interface StorefrontShopkeeperInfo {
  shopkeeper_id: string;
  shop_code?: string;
  store_name: string;
  owner_name?: string;
  phone?: string;
  address?: string;
}

interface StorefrontNavigationDrawerProps {
  shopkeeper: StorefrontShopkeeperInfo;
  isOpen: boolean; // Mobile drawer open
  onClose: () => void;
  isCollapsed: boolean; // Desktop sidebar collapsed
  onToggleCollapse: () => void;
  onSyncInventory?: () => Promise<void> | void;
  isSyncing?: boolean;
}

export default function StorefrontNavigationDrawer({
  shopkeeper,
  isOpen,
  onClose,
  isCollapsed,
  onToggleCollapse,
  onSyncInventory,
  isSyncing = false,
}: StorefrontNavigationDrawerProps) {
  const router = useRouter();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const handleSignOut = () => {
    if (typeof window !== 'undefined') {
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
      window.dispatchEvent(new Event('locogro_auth_change'));
      router.push('/login?mode=login&role=shopkeeper&message=Signed+out+successfully.');
    }
  };

  const shopId = shopkeeper.shopkeeper_id;
  const shopCode = shopkeeper.shop_code || shopId;

  // The 11 specific menu items required by TASK 3
  const navSections = [
    {
      title: 'OPERATIONS',
      items: [
        {
          id: 'overview',
          label: 'Dashboard Overview',
          href: `/demo?tab=overview&shop=${shopId}`,
          icon: LayoutDashboard,
          active: false,
        },
        {
          id: 'orders',
          label: 'Orders Queue',
          href: `/demo?tab=orders&shop=${shopId}`,
          icon: ShoppingBag,
          active: false,
        },
        {
          id: 'billing',
          label: 'POS Quick Counter',
          href: `/demo?tab=billing&shop=${shopId}`,
          icon: Calculator,
          active: false,
        },
        {
          id: 'voice',
          label: 'Speech Voice POS',
          href: `/demo?tab=voice&shop=${shopId}`,
          icon: Mic,
          active: false,
        },
      ],
    },
    {
      title: 'INVENTORY & SUPPLIES',
      items: [
        {
          id: 'expiry',
          label: 'Inventory & Expiry FIFO',
          href: `/demo?tab=expiry&shop=${shopId}`,
          icon: CalendarClock,
          active: false,
        },
        {
          id: 'ocr',
          label: 'CSV Upload & OCR',
          href: `/demo?tab=ocr&shop=${shopId}`,
          icon: ScanLine,
          active: false,
        },
      ],
    },
    {
      title: 'CUSTOMERS & STOREFRONT',
      items: [
        {
          id: 'udhaar',
          label: 'Digital Udhaar Khata',
          href: `/demo?tab=udhaar&shop=${shopId}`,
          icon: Receipt,
          active: false,
        },
        {
          id: 'storefront',
          label: 'Open Customer Storefront',
          href: `/store/${shopCode}`,
          icon: Store,
          active: true, // Currently active page!
        },
        {
          id: 'identity',
          label: 'Shop QR & Standee',
          href: `/demo?tab=identity&shop=${shopId}`,
          icon: QrCode,
          active: false,
        },
      ],
    },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-900 text-slate-200 select-none border-r border-slate-800">
      {/* Brand & Store Identity Header */}
      <div className="p-4 border-b border-slate-800">
        <div className="flex items-center justify-between gap-2">
          <Link
            href={`/demo?shop=${shopId}`}
            className="flex items-center gap-2.5 min-w-0 group"
            title="Go to POS Dashboard"
          >
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-base shadow-md shadow-emerald-900/30 flex-shrink-0 group-hover:scale-105 transition-transform">
              LG
            </div>
            {(!isCollapsed || isOpen) && (
              <div className="min-w-0">
                <div className="text-xs font-black text-white tracking-tight flex items-center gap-1.5 truncate">
                  <span>LocoGro</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30">
                    POS
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 truncate">
                  {shopkeeper.store_name}
                </div>
              </div>
            )}
          </Link>

          {/* Desktop Collapse Toggle */}
          <button
            type="button"
            onClick={onToggleCollapse}
            className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>

          {/* Mobile Close Button */}
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            title="Close menu"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Shopkeeper Mode Badge */}
        {(!isCollapsed || isOpen) && (
          <div className="mt-3 p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/60">
            <div className="flex items-center justify-between gap-1 text-[11px]">
              <span className="font-extrabold text-emerald-400 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Shopkeeper Mode
              </span>
              <span className="font-mono text-[10px] bg-slate-900 px-1.5 py-0.5 rounded text-amber-300 font-bold border border-amber-400/30">
                {shopCode}
              </span>
            </div>
            {shopkeeper.owner_name && (
              <div className="text-[10px] text-slate-400 mt-1 truncate">
                Owner: {shopkeeper.owner_name}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Primary Action: Direct Back to POS Button */}
      <div className="p-3 border-b border-slate-800">
        <Link
          href={`/demo?shop=${shopId}`}
          onClick={onClose}
          className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl font-black text-xs transition shadow-sm ${
            isCollapsed && !isOpen
              ? 'justify-center bg-emerald-600 hover:bg-emerald-500 text-white'
              : 'bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white shadow-emerald-950/40'
          }`}
          title="Back to Shopkeeper POS Dashboard"
        >
          <ArrowLeft className="w-4 h-4 flex-shrink-0" />
          {(!isCollapsed || isOpen) && (
            <div className="flex-1 truncate">
              <span>Back to POS Dashboard</span>
            </div>
          )}
        </Link>
      </div>

      {/* Navigation Menu Items */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4 scrollbar-thin scrollbar-thumb-slate-700">
        {navSections.map((section) => (
          <div key={section.title} className="space-y-1">
            {(!isCollapsed || isOpen) && (
              <div className="px-3 mb-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400">
                {section.title}
              </div>
            )}
            {section.items.map((item) => {
              const Icon = item.icon;
              const isActive = item.active;

              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={onClose}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition group relative ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30 font-black'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                  } ${isCollapsed && !isOpen ? 'justify-center' : ''}`}
                  title={isCollapsed && !isOpen ? item.label : undefined}
                >
                  <Icon
                    className={`w-4 h-4 flex-shrink-0 ${
                      isActive ? 'text-white' : 'text-slate-400 group-hover:text-emerald-400'
                    }`}
                  />
                  {(!isCollapsed || isOpen) && (
                    <div className="flex-1 flex items-center justify-between min-w-0">
                      <span className="truncate">{item.label}</span>
                      {isActive && (
                        <span className="w-1.5 h-1.5 rounded-full bg-white ml-2 flex-shrink-0" />
                      )}
                    </div>
                  )}
                </Link>
              );
            })}
          </div>
        ))}

        {/* Action 10: Sync POS Inventory */}
        <div className="space-y-1 pt-2 border-t border-slate-800">
          {(!isCollapsed || isOpen) && (
            <div className="px-3 mb-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400">
              QUICK ACTIONS
            </div>
          )}
          <button
            type="button"
            onClick={async () => {
              if (onSyncInventory) {
                await onSyncInventory();
              }
            }}
            disabled={isSyncing}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-300 hover:text-white hover:bg-slate-800/80 transition group ${
              isCollapsed && !isOpen ? 'justify-center' : ''
            }`}
            title={isCollapsed && !isOpen ? 'Sync POS Inventory' : undefined}
          >
            <RotateCcw
              className={`w-4 h-4 flex-shrink-0 text-slate-400 group-hover:text-emerald-400 ${
                isSyncing ? 'animate-spin text-emerald-400' : ''
              }`}
            />
            {(!isCollapsed || isOpen) && (
              <span className="truncate">
                {isSyncing ? 'Syncing Inventory...' : 'Sync POS Inventory'}
              </span>
            )}
          </button>

          {/* Action 11: Register Another Store */}
          <Link
            href="/register"
            onClick={onClose}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-300 hover:text-white hover:bg-slate-800/80 transition group ${
              isCollapsed && !isOpen ? 'justify-center' : ''
            }`}
            title={isCollapsed && !isOpen ? 'Register Another Store' : undefined}
          >
            <Plus className="w-4 h-4 flex-shrink-0 text-slate-400 group-hover:text-amber-400" />
            {(!isCollapsed || isOpen) && (
              <span className="truncate">Register Another Store</span>
            )}
          </Link>
        </div>
      </div>

      {/* Footer: Sign Out */}
      <div className="p-3 border-t border-slate-800 bg-slate-950/60">
        <button
          type="button"
          onClick={handleSignOut}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition ${
            isCollapsed && !isOpen ? 'justify-center' : ''
          }`}
          title="Sign Out of Shopkeeper Account"
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {(!isCollapsed || isOpen) && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky/Fixed Sidebar */}
      <aside
        className={`hidden lg:block fixed top-0 left-0 bottom-0 z-40 transition-all duration-300 shadow-2xl ${
          isCollapsed ? 'w-20' : 'w-64'
        }`}
        aria-label="Shopkeeper Storefront Navigation"
      >
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Out Drawer Overlay */}
      {isOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm transition-opacity"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Slide-out Panel */}
          <div className="relative flex-1 flex flex-col max-w-xs w-full bg-slate-900 shadow-2xl animate-in slide-in-from-left duration-200">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}

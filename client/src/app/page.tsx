'use client';

import React, { useState, useEffect, useId } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Store,
  ShoppingBag,
  Smartphone,
  QrCode,
  Search,
  Camera,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  MapPin,
  Package,
  Receipt,
  ScanLine,
  CalendarClock,
  Sparkles,
  Mic,
  Clock,
  Zap,
  AlertCircle,
  ExternalLink,
  FileSpreadsheet,
  Layers,
  Printer,
  RefreshCw,
  FileText,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Star,
  Phone,
  User,
  ShoppingBasket,
  X,
  CreditCard,
} from 'lucide-react';
import { ShopCodeLookupModal } from '../components/ShopCodeLookupModal';
import { ShopQrScannerModal } from '../components/ShopQrScannerModal';
import MyOrdersModal from '../components/MyOrdersModal';
import { TRANSLATIONS, getStoredLanguage, SupportedLanguage } from '../utils/translations';

interface ShopDirectoryItem {
  shopkeeper_id: string;
  shop_code: string;
  store_name: string;
  owner_name: string;
  address: string;
  city: string;
  category: string;
  phone: string;
  vpa: string;
  rating: number;
  total_reviews: number;
  whatsapp_enabled: boolean;
  is_active: boolean;
  product_count: number;
}

export default function HomePage() {
  const router = useRouter();
  const [currentLang, setCurrentLang] = useState<SupportedLanguage>('en');

  // Active customer & active shop state from localStorage
  const [activeCustomer, setActiveCustomer] = useState<any>(null);
  const [activeCartStore, setActiveCartStore] = useState<{ id: string; name: string } | null>(null);

  // Modals state
  const [isLookupModalOpen, setIsLookupModalOpen] = useState(false);
  const [isScannerModalOpen, setIsScannerModalOpen] = useState(false);
  const [isOrdersModalOpen, setIsOrdersModalOpen] = useState(false);

  // Footer / Dialog modals
  const [activeInfoModal, setActiveInfoModal] = useState<'faq' | 'privacy' | 'terms' | null>(null);

  // Find Your Shop section state
  const [activeFindTab, setActiveFindTab] = useState<'code' | 'qr' | 'browse'>('code');

  // Tab A: Shop Code Lookup State
  const [codeInput, setCodeInput] = useState('');
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [codeLookupError, setCodeLookupError] = useState<string | null>(null);
  const [verifiedShop, setVerifiedShop] = useState<ShopDirectoryItem | null>(null);

  // Tab C: Browse Directory State
  const [directoryShops, setDirectoryShops] = useState<ShopDirectoryItem[]>([]);
  const [directoryLoading, setDirectoryLoading] = useState(false);
  const [directoryError, setDirectoryError] = useState<string | null>(null);
  const [directoryQuery, setDirectoryQuery] = useState('');
  const [selectedCityFilter, setSelectedCityFilter] = useState('All');

  // FAQ Accordion State
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  // Load active customer, language & cart state
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setCurrentLang(getStoredLanguage());
      const handleLangChange = (e: any) => {
        if (e?.detail) setCurrentLang(e.detail);
        else setCurrentLang(getStoredLanguage());
      };
      window.addEventListener('locogro_language_changed', handleLangChange);

      const storedCust = localStorage.getItem('locogro_active_customer');
      if (storedCust) {
        try {
          const parsed = JSON.parse(storedCust);
          if (parsed && (parsed.name || parsed.phone)) setActiveCustomer(parsed);
        } catch {}
      }

      const cartStoreId = localStorage.getItem('locogro_cart_store_id');
      const cartStoreName = localStorage.getItem('locogro_cart_store_name');
      if (cartStoreId) {
        setActiveCartStore({
          id: cartStoreId,
          name: cartStoreName || 'Your Selected Store',
        });
      }

      return () => {
        window.removeEventListener('locogro_language_changed', handleLangChange);
      };
    }
  }, []);

  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.en;

  // Fetch Directory Shops from Backend API
  const fetchDirectory = async (search = '') => {
    setDirectoryLoading(true);
    setDirectoryError(null);
    try {
      const url = search.trim()
        ? `/api/v1/shopkeeper/directory?q=${encodeURIComponent(search.trim())}`
        : '/api/v1/shopkeeper/directory';
      const res = await fetch(url);
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.shops)) {
        setDirectoryShops(data.shops);
      } else {
        setDirectoryError(data.error || 'Failed to load shop directory.');
      }
    } catch (err: any) {
      setDirectoryError('Could not connect to the store network. Please verify your connection.');
    } finally {
      setDirectoryLoading(false);
    }
  };

  useEffect(() => {
    fetchDirectory(directoryQuery);
  }, []);

  // Handle Shop Code Verification
  const handleCodeSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const clean = codeInput.trim().toUpperCase();
    if (!clean) {
      setCodeLookupError('Please enter a Shop Code (e.g. LG-7F3K9P).');
      return;
    }

    setIsLookingUp(true);
    setCodeLookupError(null);
    setVerifiedShop(null);

    try {
      const res = await fetch(`/api/v1/shopkeeper/lookup?code=${encodeURIComponent(clean)}`);
      const data = await res.json();

      if (res.ok && data.success && data.shop) {
        setVerifiedShop(data.shop);
      } else {
        if (data.is_inactive) {
          setCodeLookupError(data.error || 'This store is currently inactive.');
        } else {
          setCodeLookupError(data.error || `No registered shop found for code "${clean}". Please verify the code on the poster.`);
        }
      }
    } catch (err) {
      setCodeLookupError('Network error while searching for shop. Please try again.');
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleConfirmVerifiedShop = (shop: ShopDirectoryItem) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('locogro_active_shop_id', shop.shopkeeper_id);
      localStorage.setItem('locogro_active_shop_code', shop.shop_code);
    }
    router.push(`/store/${shop.shop_code || shop.shopkeeper_id}`);
  };

  // Distinct cities from directory for quick filter tabs
  const availableCities = ['All', ...Array.from(new Set(directoryShops.map((s) => s.city).filter(Boolean)))];

  const filteredDirectory = directoryShops.filter((shop) => {
    if (selectedCityFilter !== 'All' && shop.city !== selectedCityFilter) return false;
    return true;
  });

  const faqs = [
    {
      q: 'How do I find and start shopping at my neighborhood Kirana store?',
      a: 'You can find your store in three simple ways: (1) Enter the 6-character Shop Code printed on the standee outside the store (e.g., LG-7F3K9P), (2) Tap "Scan Shop QR" to point your camera directly at the store standee, or (3) Browse all registered active stores in our directory below.'
    },
    {
      q: 'Do customers need to download a heavy mobile app to order groceries?',
      a: 'No app download is needed! LocoGro runs directly in your phone’s browser and integrates with WhatsApp. You add items to your basket and send your order straight to the shopkeeper’s WhatsApp in under 30 seconds.'
    },
    {
      q: 'How does multi-shop separation work if two stores have similar names?',
      a: 'Every registered store receives a permanent internal Shop ID and a guaranteed unique public Shop Code (like LG-7F3K9P or LG-9M2X6R). Your shopping basket, inventory, and order history are strictly isolated to the exact store you choose.'
    },
    {
      q: 'How do shopkeepers upload and manage their store inventory?',
      a: 'Shopkeepers can log into the Kirana OS POS dashboard to inward bulk wholesale stock via wholesale invoice photo OCR (Metro, Udaan, local mandi) or upload a simple CSV file. Product quantities and live catalog status update in real time.'
    },
    {
      q: 'What is the AI Substitution Engine ("Option B")?',
      a: 'When an item is temporarily out of stock, our AI engine automatically suggests a verified substitute adhering to 4 strict rules: same category, live stock > 0, price within ±15%, and matching pack size. This prevents lost grocery sales.'
    },
    {
      q: 'How does Digital Udhaar Khata work with UPI?',
      a: 'Shopkeepers maintain an immutable, running digital credit ledger per customer. When payment is due, the shopkeeper sends a 1-tap WhatsApp reminder embedded with zero-fee NPCI UPI deep links (Google Pay, PhonePe, Paytm).'
    }
  ];

  return (
    <div className="flex flex-col min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-emerald-100/60 via-emerald-50/40 to-slate-50 pt-12 pb-20 border-b border-slate-200">
        <div className="absolute inset-0 bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:24px_24px] opacity-25 pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-6">
            {/* Pill Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-bold shadow-sm">
              <Zap className="w-3.5 h-3.5 fill-emerald-600 text-emerald-600" />
              <span>{t.heroBadge}</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-950 tracking-tight leading-[1.12]">
              {t.heroTitle1}{' '}
              <span className="text-emerald-600 underline decoration-emerald-300 decoration-wavy decoration-2">
                {t.heroTitle2}
              </span>
            </h1>

            {/* Supporting Text */}
            <p className="text-base sm:text-lg text-slate-600 font-normal leading-relaxed max-w-2xl mx-auto">
              {t.heroSubtitle}
            </p>

            {/* Primary & Secondary Hero Action Buttons */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
              <a
                href="#find-shop"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-extrabold text-sm px-8 py-4 rounded-2xl shadow-lg shadow-emerald-600/25 transition"
              >
                <Search className="w-4 h-4" />
                <span>{t.findShopBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </a>

              <Link
                href="/login?mode=register&role=shopkeeper"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 bg-slate-900 hover:bg-slate-800 active:scale-[0.98] text-white font-extrabold text-sm px-7 py-4 rounded-2xl shadow-md transition"
              >
                <Store className="w-4 h-4 text-emerald-400" />
                <span>{t.registerShopBtn}</span>
              </Link>
            </div>

            {/* Return User Quick Access Chips */}
            {(activeCustomer || activeCartStore) && (
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                {activeCustomer && (
                  <button
                    type="button"
                    onClick={() => setIsOrdersModalOpen(true)}
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-emerald-300 text-xs font-bold text-slate-800 shadow-sm hover:bg-emerald-50 transition"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Welcome back, {activeCustomer.name.split(' ')[0]}</span>
                    <span className="text-[11px] text-emerald-700 font-extrabold underline">&bull; View My Orders</span>
                  </button>
                )}

                {activeCartStore && (
                  <Link
                    href={`/store/${activeCartStore.id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-300 text-xs font-bold text-emerald-900 shadow-sm hover:bg-emerald-100 transition"
                  >
                    <ShoppingBasket className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{t.activeCartAt} {activeCartStore.name} &rarr;</span>
                  </Link>
                )}
              </div>
            )}

            {/* Proof Badges */}
            <div className="pt-4 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-600 font-semibold">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                {t.badgeZeroInstall}
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                {t.badgeIsolation}
              </div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                {t.badgeNpciUpi}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Prominent "Find Your Shop" Section (Requirement 2) */}
      <section id="find-shop" className="py-16 bg-white border-b border-slate-200 scroll-mt-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
            <span className="text-xs font-extrabold uppercase tracking-widest text-emerald-600">
              {t.customerDiscovery}
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-950">
              {t.findKirana}
            </h2>
            <p className="text-sm text-slate-600">
              {t.findKiranaDesc}
            </p>
          </div>

          {/* 3 Discovery Method Tabs */}
          <div className="flex p-1.5 bg-slate-100 rounded-2xl border border-slate-200 max-w-xl mx-auto mb-8 shadow-inner">
            <button
              type="button"
              onClick={() => setActiveFindTab('code')}
              className={`flex-1 py-3 px-3 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition ${
                activeFindTab === 'code'
                  ? 'bg-white text-slate-950 shadow-sm border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <QrCode className="w-4 h-4 text-emerald-600" />
              <span>{t.enterCodeTab}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveFindTab('qr');
                setIsScannerModalOpen(true);
              }}
              className={`flex-1 py-3 px-3 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition ${
                activeFindTab === 'qr'
                  ? 'bg-white text-slate-950 shadow-sm border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Camera className="w-4 h-4 text-emerald-600" />
              <span>{t.scanQrTab}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveFindTab('browse')}
              className={`flex-1 py-3 px-3 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition ${
                activeFindTab === 'browse'
                  ? 'bg-white text-slate-950 shadow-sm border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Store className="w-4 h-4 text-emerald-600" />
              <span>{t.browseStoresTab}</span>
            </button>
          </div>

          {/* TAB A: Enter Shop Code */}
          {activeFindTab === 'code' && (
            <div className="max-w-2xl mx-auto bg-slate-50/80 rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Search by Public Shop Code
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Enter the 6-character Shop Code printed on the store poster or printed standee (e.g. <span className="font-mono font-bold text-emerald-800">LG-7F3K9P</span> or <span className="font-mono font-bold text-emerald-800">LG-9M2X6R</span>).
                </p>
              </div>

              <form onSubmit={handleCodeSearch} className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={codeInput}
                      onChange={(e) => {
                        setCodeInput(e.target.value.toUpperCase());
                        setCodeLookupError(null);
                      }}
                      placeholder="e.g. LG-7F3K9P or 7F3K9P"
                      className="w-full pl-4 pr-4 py-3.5 rounded-2xl bg-white border-2 border-slate-200 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 text-base font-mono font-bold uppercase text-slate-900 outline-none transition shadow-sm"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isLookingUp || !codeInput.trim()}
                    className="py-3.5 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-black text-sm flex items-center justify-center gap-2 shadow-md transition active:scale-95 flex-shrink-0"
                  >
                    {isLookingUp ? (
                      <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <Search className="w-4 h-4" />
                        <span>Search Store</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                  <span>Accepts formats with or without &ldquo;LG-&rdquo;</span>
                  <button
                    type="button"
                    onClick={() => setIsScannerModalOpen(true)}
                    className="text-emerald-700 hover:text-emerald-800 font-bold flex items-center gap-1 underline underline-offset-2"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Have a QR code? Scan with camera</span>
                  </button>
                </div>
              </form>

              {/* Error Message */}
              {codeLookupError && (
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-start gap-3">
                  <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold text-slate-900">{codeLookupError}</div>
                    <div className="text-[11px] text-rose-700 mt-1">
                      Double check the code printed on the poster outside the store, or tap &ldquo;Browse All Shops&rdquo; to locate your market.
                    </div>
                  </div>
                </div>
              )}

              {/* Verified Store Card */}
              {verifiedShop && (
                <div className="p-5 rounded-2xl bg-emerald-50/90 border-2 border-emerald-500/60 space-y-4 animate-in fade-in slide-in-from-bottom-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="inline-flex items-center gap-1 text-[11px] font-black uppercase text-emerald-800 tracking-wider">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Store Verified &bull; Active
                      </div>
                      <h4 className="text-xl font-black text-slate-950 mt-1">
                        {verifiedShop.store_name}
                      </h4>
                      <div className="text-xs text-slate-600 flex items-center gap-1.5 mt-1 font-medium">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                        <span>{verifiedShop.address} {verifiedShop.city ? `(${verifiedShop.city})` : ''}</span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="px-3 py-1 rounded-xl bg-white border border-emerald-300 text-xs font-mono font-black text-emerald-950 shadow-sm">
                        {verifiedShop.shop_code}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-emerald-200 flex items-center justify-between text-xs text-slate-700">
                    <span className="flex items-center gap-1.5 font-bold">
                      <Package className="w-4 h-4 text-emerald-600" />
                      <span>{verifiedShop.product_count} products live</span>
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      Owner: {verifiedShop.owner_name}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleConfirmVerifiedShop(verifiedShop)}
                    className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-98 text-white font-black text-sm flex items-center justify-center gap-2 shadow-md transition"
                  >
                    <span>Confirm &amp; Shop at This Store</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB B: Scan Shop QR */}
          {activeFindTab === 'qr' && (
            <div className="max-w-2xl mx-auto bg-slate-50/80 rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm text-center space-y-6">
              <div className="w-16 h-16 rounded-3xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto shadow-sm">
                <Camera className="w-8 h-8" />
              </div>

              <div className="space-y-1">
                <h3 className="text-xl font-black text-slate-950">
                  {t.cameraQrScanner}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                  {t.scanStandeeDesc}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsScannerModalOpen(true)}
                  className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-md transition"
                >
                  <Camera className="w-4 h-4" />
                  <span>{t.launchScanner}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveFindTab('code')}
                  className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 font-bold text-sm transition"
                >
                  <span>{t.manualCodeEntry}</span>
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-200 text-xs text-slate-600 text-left space-y-1.5 max-w-lg mx-auto">
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>{t.cameraPrivacyTitle}</span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  {t.cameraPrivacyDesc}
                </p>
              </div>
            </div>
          )}

          {/* TAB C: Browse All Shops */}
          {activeFindTab === 'browse' && (
            <div className="space-y-6">
              {/* Directory Search & City Filters */}
              <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={directoryQuery}
                    onChange={(e) => {
                      setDirectoryQuery(e.target.value);
                      fetchDirectory(e.target.value);
                    }}
                    placeholder="Search by store name, market area, owner, or city..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-300 text-xs sm:text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20"
                  />
                </div>

                {/* City Filter Chips */}
                {availableCities.length > 2 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
                    <span className="text-[11px] font-bold text-slate-500 flex-shrink-0">City:</span>
                    {availableCities.map((city) => (
                      <button
                        key={city}
                        type="button"
                        onClick={() => setSelectedCityFilter(city)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition flex-shrink-0 ${
                          selectedCityFilter === city
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {city}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Loading State */}
              {directoryLoading && (
                <div className="py-16 text-center space-y-3">
                  <div className="w-8 h-8 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-xs text-slate-500 font-semibold">Loading verified active Kirana stores...</p>
                </div>
              )}

              {/* Error State */}
              {directoryError && !directoryLoading && (
                <div className="p-6 rounded-3xl bg-rose-50 border border-rose-200 text-center space-y-3">
                  <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
                  <h4 className="font-bold text-slate-900 text-sm">{directoryError}</h4>
                  <button
                    type="button"
                    onClick={() => fetchDirectory(directoryQuery)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white font-bold text-xs shadow-sm hover:bg-rose-700"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retry Loading Stores</span>
                  </button>
                </div>
              )}

              {/* Empty State */}
              {!directoryLoading && !directoryError && filteredDirectory.length === 0 && (
                <div className="py-16 text-center bg-white rounded-3xl border border-slate-200 p-8 space-y-3">
                  <Store className="w-10 h-10 text-slate-300 mx-auto" />
                  <h4 className="text-base font-bold text-slate-900">No stores found</h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto">
                    No active stores match your search query &ldquo;{directoryQuery}&rdquo;. Try another area or clear your search filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setDirectoryQuery('');
                      setSelectedCityFilter('All');
                      fetchDirectory('');
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs"
                  >
                    Show All Stores
                  </button>
                </div>
              )}

              {/* Shop Cards Grid */}
              {!directoryLoading && !directoryError && filteredDirectory.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredDirectory.map((shop) => (
                    <div
                      key={shop.shopkeeper_id}
                      className="group bg-white rounded-2xl p-5 border border-slate-200 hover:border-emerald-500 hover:shadow-xl transition-all duration-200 flex flex-col justify-between"
                    >
                      <div>
                        {/* Header Badges */}
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono text-[11px] font-black">
                            <QrCode className="w-3 h-3 text-emerald-600" />
                            {shop.shop_code}
                          </span>

                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md">
                            <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                            <span>{shop.rating ? shop.rating.toFixed(1) : '5.0'}</span>
                          </span>
                        </div>

                        {/* Store Info */}
                        <h4 className="font-black text-slate-900 text-base group-hover:text-emerald-700 transition-colors line-clamp-1">
                          {shop.store_name}
                        </h4>

                        <p className="text-xs text-slate-600 flex items-start gap-1 mt-1.5 font-medium line-clamp-2">
                          <MapPin className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                          <span>{shop.address || 'Local Market Area'}{shop.city ? `, ${shop.city}` : ''}</span>
                        </p>

                        <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold">
                            {shop.category || 'General Kirana'}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold">
                            {shop.product_count} items live
                          </span>
                        </div>
                      </div>

                      {/* Footer Actions */}
                      <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-slate-500 truncate">
                          Owner: {shop.owner_name}
                        </span>

                        <Link
                          href={`/store/${shop.shop_code || shop.shopkeeper_id}`}
                          onClick={() => {
                            if (typeof window !== 'undefined') {
                              localStorage.setItem('locogro_active_shop_id', shop.shopkeeper_id);
                              localStorage.setItem('locogro_active_shop_code', shop.shop_code);
                            }
                          }}
                          className="py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-black text-xs inline-flex items-center gap-1.5 shadow-sm transition flex-shrink-0"
                        >
                          <span>Visit Store</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 3. Distinct Customer & Shopkeeper Journeys (Requirement 4) */}
      <section className="py-20 bg-slate-100 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-extrabold uppercase tracking-widest text-emerald-600">
              Two Tailored Experiences
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-950">
              Engineered for Both Customers &amp; Shopkeepers
            </h2>
            <p className="text-sm text-slate-600">
              Clear pathways whether you are shopping for your family or managing a neighborhood retail business.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
            {/* JOURNEY A: For Neighborhood Customers */}
            <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2.5 mb-4">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                    <ShoppingBag className="w-5 h-5 text-emerald-700" />
                  </div>
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-wide text-emerald-700">For Customers</span>
                    <h3 className="text-2xl font-black text-slate-950">Shop Your Local Kirana</h3>
                  </div>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed mb-6">
                  Experience lightning-fast grocery ordering with zero app install. Browse real-time prices, check item availability, and send your cart directly over WhatsApp.
                </p>

                {/* Customer Action Links */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                  <a
                    href="#find-shop"
                    onClick={() => setActiveFindTab('code')}
                    className="p-3.5 rounded-2xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 transition flex items-center gap-3 group text-left"
                  >
                    <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0">
                      <QrCode className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-800">Find a Shop</div>
                      <div className="text-[11px] text-slate-500">Via Code or Directory</div>
                    </div>
                  </a>

                  <button
                    type="button"
                    onClick={() => setIsScannerModalOpen(true)}
                    className="p-3.5 rounded-2xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 transition flex items-center gap-3 group text-left"
                  >
                    <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0">
                      <Camera className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-800">Scan Shop QR</div>
                      <div className="text-[11px] text-slate-500">From Store Standee</div>
                    </div>
                  </button>

                  <a
                    href="#find-shop"
                    onClick={() => setActiveFindTab('browse')}
                    className="p-3.5 rounded-2xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 transition flex items-center gap-3 group text-left"
                  >
                    <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0">
                      <Package className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-800">Browse Products</div>
                      <div className="text-[11px] text-slate-500">Live Prices &amp; Stock</div>
                    </div>
                  </a>

                  <button
                    type="button"
                    onClick={() => setIsOrdersModalOpen(true)}
                    className="p-3.5 rounded-2xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 transition flex items-center gap-3 group text-left"
                  >
                    <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-800">Track Orders</div>
                      <div className="text-[11px] text-slate-500">Status &amp; Past Receipts</div>
                    </div>
                  </button>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-500 font-medium">Customer Account Support</span>
                <Link
                  href="/login?mode=login&role=customer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:text-emerald-800"
                >
                  <span>Customer Login &rarr;</span>
                </Link>
              </div>
            </div>

            {/* JOURNEY B: For Kirana Shopkeepers */}
            <div className="bg-slate-950 text-white rounded-3xl p-8 border border-slate-800 shadow-xl flex flex-col justify-between relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

              <div className="relative z-10">
                <div className="flex items-center gap-2.5 mb-4">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md">
                    <Store className="w-5 h-5 text-emerald-200" />
                  </div>
                  <div>
                    <span className="text-[11px] font-extrabold uppercase tracking-wide text-emerald-400">For Kirana Owners</span>
                    <h3 className="text-2xl font-black text-white">Kirana OS Management Suite</h3>
                  </div>
                </div>

                <p className="text-sm text-slate-300 leading-relaxed mb-6">
                  Transform your Kirana into a digital powerhouse. Run wholesale OCR invoices, manage digital Udhaar khata with 1-tap UPI links, and print your store QR standee.
                </p>

                {/* Shopkeeper Action Links */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                  <Link
                    href="/demo?tab=ocr"
                    className="p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/50 transition flex items-center gap-3 group text-left"
                  >
                    <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center flex-shrink-0">
                      <ScanLine className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white group-hover:text-emerald-400">Invoice OCR &amp; CSV</div>
                      <div className="text-[10px] text-slate-400">Wholesale Stock Inward</div>
                    </div>
                  </Link>

                  <Link
                    href="/demo?tab=expiry"
                    className="p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/50 transition flex items-center gap-3 group text-left"
                  >
                    <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center flex-shrink-0">
                      <CalendarClock className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white group-hover:text-emerald-400">Stock &amp; Expiry FIFO</div>
                      <div className="text-[10px] text-slate-400">Prevent Spoilage Loss</div>
                    </div>
                  </Link>

                  <Link
                    href="/demo?tab=udhaar"
                    className="p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/50 transition flex items-center gap-3 group text-left"
                  >
                    <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center flex-shrink-0">
                      <Receipt className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white group-hover:text-emerald-400">Digital Udhaar Khata</div>
                      <div className="text-[10px] text-slate-400">NPCI 1-Tap UPI Links</div>
                    </div>
                  </Link>

                  <Link
                    href="/demo?tab=identity"
                    className="p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/50 transition flex items-center gap-3 group text-left"
                  >
                    <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center flex-shrink-0">
                      <Printer className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white group-hover:text-emerald-400">Print Store QR Poster</div>
                      <div className="text-[10px] text-slate-400">A4 Standee &amp; Stickers</div>
                    </div>
                  </Link>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 relative z-10">
                <Link
                  href="/login?mode=register&role=shopkeeper"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-xs transition"
                >
                  <span>Register Your Shop (Free)</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>

                <div className="flex items-center gap-4">
                  <Link
                    href="/demo?mode=demo"
                    className="text-xs font-semibold text-amber-400 hover:text-amber-300 transition"
                  >
                    <span>Demo POS (Sample) &rarr;</span>
                  </Link>

                  <Link
                    href="/login?mode=login&role=shopkeeper"
                    className="text-xs font-bold text-slate-400 hover:text-white transition"
                  >
                    <span>Shopkeeper Login &rarr;</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. "How It Works" Section (Requirement 5) */}
      <section className="py-20 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16 space-y-2">
            <span className="text-xs font-extrabold uppercase tracking-widest text-emerald-600">
              Clear &amp; Simple Workflows
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-slate-950">
              How LocoGro Works
            </h2>
            <p className="text-sm text-slate-600">
              Designed from ground up to eliminate friction for both everyday buyers and busy store owners.
            </p>
          </div>

          <div className="space-y-16">
            {/* Customer Workflow 3 Steps */}
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 font-extrabold text-xs mb-6">
                <span>For Customers &bull; 3 Quick Steps</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 space-y-3 relative">
                  <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-black text-xs flex items-center justify-center">
                    1
                  </div>
                  <h4 className="font-extrabold text-base text-slate-900">
                    Find Your Local Store
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Enter the store&apos;s unique Shop Code, point your phone camera at their counter QR standee, or search our active shop directory.
                  </p>
                </div>

                <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 space-y-3 relative">
                  <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-black text-xs flex items-center justify-center">
                    2
                  </div>
                  <h4 className="font-extrabold text-base text-slate-900">
                    Browse Verified Catalog
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    View real-time in-stock products with live local prices. If an item runs out, our AI suggests an instant matching substitute.
                  </p>
                </div>

                <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 space-y-3 relative">
                  <div className="w-8 h-8 rounded-full bg-emerald-600 text-white font-black text-xs flex items-center justify-center">
                    3
                  </div>
                  <h4 className="font-extrabold text-base text-slate-900">
                    Order via WhatsApp
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Send your cart directly to the shopkeeper&apos;s WhatsApp with zero typing. Choose home delivery or rapid counter pickup.
                  </p>
                </div>
              </div>
            </div>

            {/* Shopkeeper Workflow 4 Steps */}
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 text-emerald-400 font-extrabold text-xs mb-6">
                <span>For Shopkeepers &bull; 4 Management Steps</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 space-y-3">
                  <div className="w-8 h-8 rounded-full bg-slate-900 text-emerald-400 font-black text-xs flex items-center justify-center">
                    1
                  </div>
                  <h4 className="font-extrabold text-sm text-slate-900">
                    Register Your Store
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Sign up with your phone number and market address to receive your permanent Shop ID and unique Shop Code.
                  </p>
                </div>

                <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 space-y-3">
                  <div className="w-8 h-8 rounded-full bg-slate-900 text-emerald-400 font-black text-xs flex items-center justify-center">
                    2
                  </div>
                  <h4 className="font-extrabold text-sm text-slate-900">
                    Inward Wholesale Stock
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Snap a wholesale invoice or upload a CSV file to update POS inventory and customer catalog in under 10 seconds.
                  </p>
                </div>

                <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 space-y-3">
                  <div className="w-8 h-8 rounded-full bg-slate-900 text-emerald-400 font-black text-xs flex items-center justify-center">
                    3
                  </div>
                  <h4 className="font-extrabold text-sm text-slate-900">
                    Display QR Poster
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Print your high-res store poster with your QR code and display it on your counter or storefront window.
                  </p>
                </div>

                <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 space-y-3">
                  <div className="w-8 h-8 rounded-full bg-slate-900 text-emerald-400 font-black text-xs flex items-center justify-center">
                    4
                  </div>
                  <h4 className="font-extrabold text-sm text-slate-900">
                    Pack &amp; Collect
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Receive orders on WhatsApp, pack them in POS, and send digital bills with NPCI UPI zero-fee deep links.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Metrics & Technology Showcase */}
      <section className="bg-slate-900 text-white py-14 border-y border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div className="p-4">
              <div className="text-3xl sm:text-4xl font-black text-emerald-400">&lt; 30s</div>
              <div className="text-xs sm:text-sm text-slate-300 mt-1 font-medium">WhatsApp order checkout round-trip</div>
            </div>
            <div className="p-4">
              <div className="text-3xl sm:text-4xl font-black text-emerald-400">70%</div>
              <div className="text-xs sm:text-sm text-slate-300 mt-1 font-medium">Paper khata replaced in 30 days</div>
            </div>
            <div className="p-4">
              <div className="text-3xl sm:text-4xl font-black text-emerald-400">15%+</div>
              <div className="text-xs sm:text-sm text-slate-300 mt-1 font-medium">Reduced unsold expiry losses</div>
            </div>
            <div className="p-4">
              <div className="text-3xl sm:text-4xl font-black text-emerald-400">₹0</div>
              <div className="text-xs sm:text-sm text-slate-300 mt-1 font-medium">Customer app install cost or fee</div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Professional Footer (Requirement 6) */}
      <footer className="bg-slate-950 text-slate-400 border-t border-slate-800 pt-16 pb-12 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Col 1: About LocoGro */}
            <div className="space-y-4 md:col-span-1">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white font-black flex items-center justify-center text-sm shadow-sm">
                  LG
                </div>
                <span className="text-base font-extrabold text-white">LocoGro Kirana OS</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Hyperlocal grocery operating system connecting Indian neighborhood Kirana stores with nearby residents through WhatsApp and fast digital counters.
              </p>
              <div className="flex items-center gap-2 text-slate-300 text-[11px] font-semibold">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>NPCI UPI &bull; Cloud Verified</span>
              </div>
            </div>

            {/* Col 2: For Customers */}
            <div className="space-y-3">
              <h4 className="font-extrabold text-sm text-white uppercase tracking-wider">For Customers</h4>
              <ul className="space-y-2 text-xs">
                <li>
                  <a href="#find-shop" onClick={() => setActiveFindTab('code')} className="hover:text-emerald-400 transition">
                    Enter Shop Code
                  </a>
                </li>
                <li>
                  <button type="button" onClick={() => setIsScannerModalOpen(true)} className="hover:text-emerald-400 transition text-left">
                    Scan Shop QR Code
                  </button>
                </li>
                <li>
                  <a href="#find-shop" onClick={() => setActiveFindTab('browse')} className="hover:text-emerald-400 transition">
                    Browse Store Directory
                  </a>
                </li>
                <li>
                  <button type="button" onClick={() => setIsOrdersModalOpen(true)} className="hover:text-emerald-400 transition text-left">
                    View My Orders &amp; Receipts
                  </button>
                </li>
                <li>
                  <Link href="/login?mode=login&role=customer" className="hover:text-emerald-400 transition">
                    Customer Account Login
                  </Link>
                </li>
              </ul>
            </div>

            {/* Col 3: For Shopkeepers */}
            <div className="space-y-3">
              <h4 className="font-extrabold text-sm text-white uppercase tracking-wider">For Shopkeepers</h4>
              <ul className="space-y-2 text-xs">
                <li>
                  <Link href="/login?mode=register&role=shopkeeper" className="hover:text-emerald-400 transition">
                    Register Your Kirana Store
                  </Link>
                </li>
                <li>
                  <Link href="/login?mode=login&role=shopkeeper" className="hover:text-emerald-400 transition">
                    Shopkeeper POS Login
                  </Link>
                </li>
                <li>
                  <Link href="/demo?mode=demo" className="text-amber-400/90 hover:text-amber-300 transition flex items-center gap-1">
                    <span>Explore Demo POS (Sample Data)</span>
                  </Link>
                </li>
                <li>
                  <Link href="/demo?tab=ocr" className="hover:text-emerald-400 transition">
                    Upload Wholesale Invoice / CSV
                  </Link>
                </li>
                <li>
                  <Link href="/demo?tab=expiry" className="hover:text-emerald-400 transition">
                    FIFO &amp; Bulk Expiry Tracker
                  </Link>
                </li>
                <li>
                  <Link href="/demo?tab=udhaar" className="hover:text-emerald-400 transition">
                    Digital Udhaar Khata + 1-Tap UPI
                  </Link>
                </li>
                <li>
                  <Link href="/demo?tab=identity" className="hover:text-emerald-400 transition">
                    Download &amp; Print QR Poster
                  </Link>
                </li>
              </ul>
            </div>

            {/* Col 4: Help, Policies & Support */}
            <div className="space-y-3">
              <h4 className="font-extrabold text-sm text-white uppercase tracking-wider">Help &amp; Legal</h4>
              <ul className="space-y-2 text-xs">
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveInfoModal('faq')}
                    className="hover:text-emerald-400 transition text-left flex items-center gap-1.5"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>Frequently Asked Questions (FAQ)</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveInfoModal('privacy')}
                    className="hover:text-emerald-400 transition text-left flex items-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Privacy Policy</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveInfoModal('terms')}
                    className="hover:text-emerald-400 transition text-left flex items-center gap-1.5"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Terms &amp; Conditions</span>
                  </button>
                </li>
                <li>
                  <a
                    href="https://wa.me/918692939033?text=Hi%20LocoGro%20Support%2C%20I%20need%20help%20with%20my%20store."
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-emerald-400 transition flex items-center gap-1.5 text-emerald-400 font-semibold"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>WhatsApp Helpdesk: +91 86929 39033</span>
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-slate-900 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <p>&copy; 2026 LocoGro / Kirana OS Platform. Built for Indian neighborhood retailers and families.</p>
            <div className="flex gap-4">
              <span>NPCI UPI Zero-Fee Deep Links</span>
              <span>&bull;</span>
              <span>WhatsApp Cloud API Standard</span>
              <span>&bull;</span>
              <span>Real-Time MongoDB Cloud Storage</span>
            </div>
          </div>
        </div>
      </footer>

      {/* --- MODALS --- */}

      {/* 1. Shop Code Lookup Modal */}
      <ShopCodeLookupModal
        isOpen={isLookupModalOpen}
        onClose={() => setIsLookupModalOpen(false)}
        onSwitchToScanner={() => {
          setIsLookupModalOpen(false);
          setIsScannerModalOpen(true);
        }}
      />

      {/* 2. Camera-Based QR Scanner Modal */}
      <ShopQrScannerModal
        isOpen={isScannerModalOpen}
        onClose={() => setIsScannerModalOpen(false)}
        onSwitchToManual={() => {
          setIsScannerModalOpen(false);
          setIsLookupModalOpen(true);
        }}
      />

      {/* 3. My Orders Modal */}
      <MyOrdersModal
        isOpen={isOrdersModalOpen}
        onClose={() => setIsOrdersModalOpen(false)}
        customerPhone={activeCustomer?.phone || ''}
        customerName={activeCustomer?.name || 'Customer'}
      />

      {/* 4. Footer Info Modals (FAQ, Privacy, Terms) */}
      {activeInfoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden text-slate-900 max-h-[85vh] flex flex-col">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="text-base font-extrabold flex items-center gap-2">
                {activeInfoModal === 'faq' && <HelpCircle className="w-4 h-4 text-emerald-400" />}
                {activeInfoModal === 'privacy' && <ShieldCheck className="w-4 h-4 text-emerald-400" />}
                {activeInfoModal === 'terms' && <FileText className="w-4 h-4 text-emerald-400" />}
                <span>
                  {activeInfoModal === 'faq' && 'Frequently Asked Questions (FAQ)'}
                  {activeInfoModal === 'privacy' && 'Privacy Policy'}
                  {activeInfoModal === 'terms' && 'Terms and Conditions'}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setActiveInfoModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed flex-1">
              {activeInfoModal === 'faq' && (
                <div className="space-y-4">
                  {faqs.map((f, idx) => (
                    <div key={idx} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                      <h4 className="font-bold text-slate-900">{f.q}</h4>
                      <p className="text-slate-600 text-xs leading-relaxed">{f.a}</p>
                    </div>
                  ))}
                </div>
              )}

              {activeInfoModal === 'privacy' && (
                <div className="space-y-3">
                  <h4 className="font-bold text-slate-900 text-base">Privacy Policy for LocoGro / Kirana OS</h4>
                  <p>
                    LocoGro respects the privacy of neighborhood customers and store owners. We collect minimal customer information necessary to place grocery orders: customer name, mobile number, and delivery address.
                  </p>
                  <h5 className="font-bold text-slate-900">1. Data Storage &amp; Isolation</h5>
                  <p>
                    All store inventories, customer records, and order ledgers are stored securely on MongoDB Atlas and partitioned by verified Shopkeeper IDs. No store data is shared between competing retailers.
                  </p>
                  <h5 className="font-bold text-slate-900">2. Camera &amp; QR Scanning</h5>
                  <p>
                    Camera access is requested solely on demand when you explicitly choose to scan a storefront QR code. Video stream frames are processed locally in your browser and are never uploaded or retained on our servers.
                  </p>
                  <h5 className="font-bold text-slate-900">3. Contact &amp; Queries</h5>
                  <p>
                    For privacy inquiries or data removal requests, reach our support team on WhatsApp at +91 86929 39033.
                  </p>
                </div>
              )}

              {activeInfoModal === 'terms' && (
                <div className="space-y-3">
                  <h4 className="font-bold text-slate-900 text-base">Terms of Service</h4>
                  <p>
                    By accessing or using LocoGro, customers and shopkeepers agree to standard marketplace operating terms.
                  </p>
                  <h5 className="font-bold text-slate-900">1. Pricing &amp; Inventory Accuracy</h5>
                  <p>
                    Product prices, stock levels, and expiry dates are managed directly by individual independent shopkeepers. The platform provides real-time sync but the retailer remains responsible for fulfilling orders.
                  </p>
                  <h5 className="font-bold text-slate-900">2. Payments &amp; UPI Deep Links</h5>
                  <p>
                    Digital Udhaar settlements and bill payments use NPCI standard UPI deep links without intermediary transaction surcharges. Payments settle directly into the shopkeeper&apos;s verified VPA.
                  </p>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 text-right">
              <button
                type="button"
                onClick={() => setActiveInfoModal(null)}
                className="px-5 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

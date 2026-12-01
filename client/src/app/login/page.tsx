'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Store,
  ShoppingBag,
  User,
  Phone,
  MapPin,
  QrCode,
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Sparkles,
  Smartphone,
  Lock,
  Zap,
  Building2,
  CreditCard,
  Eye,
  EyeOff,
  PackageCheck,
  LogOut,
  HelpCircle,
  ExternalLink,
} from 'lucide-react';

export default function UnifiedAuthPage() {
  const router = useRouter();

  // Auth Mode: 'register' vs 'login'
  const [authMode, setAuthMode] = useState<'register' | 'login'>('login');

  // Account Type for Registration: 'customer' vs 'shopkeeper'
  const [accountType, setAccountType] = useState<'customer' | 'shopkeeper'>('customer');

  // Multi-step for Shopkeeper Registration: Step 1 (Store info), Step 2 (Location & UPI), Step 3 (Security PIN)
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // Active customer / shopkeeper from localStorage
  const [activeCustomer, setActiveCustomer] = useState<any>(null);
  const [activeShopkeeper, setActiveShopkeeper] = useState<any>(null);
  const [activeShopId, setActiveShopId] = useState<string | null>(null);

  // Intended shop for customers arriving via QR code or direct store link
  const [intendedShop, setIntendedShop] = useState<{
    shopId: string;
    storeName: string;
    shopCode?: string;
    address?: string;
  } | null>(null);
  const [returnUrl, setReturnUrl] = useState('');

  // Form State: Customer Registration
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerPin, setCustomerPin] = useState('1234');
  const [showCustomerPin, setShowCustomerPin] = useState(false);

  // Form State: Shopkeeper Registration (Step 1)
  const [storeName, setStoreName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');

  // Form State: Shopkeeper Registration (Step 2)
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [vpa, setVpa] = useState('');
  const [category, setCategory] = useState('General Kirana & Grocery');

  // Form State: Shopkeeper Registration (Step 3)
  const [pin, setPin] = useState('1234');
  const [showShopkeeperPin, setShowShopkeeperPin] = useState(false);

  // Form State: Unified Login
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [showLoginPin, setShowLoginPin] = useState(false);

  // Status & Feedback
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');
  const [registeredStore, setRegisteredStore] = useState<any>(null);

  // Sync session & URL parameters on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      // Check pathname: if on /register, default to 'register'
      if (window.location.pathname.includes('/register')) {
        setAuthMode('register');
      }

      // Check URL query parameters
      const urlParams = new URLSearchParams(window.location.search);
      const modeParam = urlParams.get('mode');
      const roleParam = urlParams.get('role');
      const shopParam = urlParams.get('shop') || urlParams.get('shop_id') || urlParams.get('shop_code');
      const returnParam = urlParams.get('returnUrl') || urlParams.get('redirect');
      const msgParam = urlParams.get('message') || urlParams.get('notice');

      if (returnParam) setReturnUrl(returnParam);
      if (msgParam) setNoticeMsg(msgParam);
      if (modeParam === 'login') setAuthMode('login');
      if (modeParam === 'register') setAuthMode('register');
      if (roleParam === 'shopkeeper') setAccountType('shopkeeper');
      if (roleParam === 'customer') setAccountType('customer');

      // Check if an explicit shop was requested via QR code, direct URL, or parameter
      const targetIdentifier = shopParam || (returnParam && returnParam.includes('/store/') ? returnParam.split('/store/')[1]?.split('?')[0]?.split('#')[0] : null);
      if (targetIdentifier && targetIdentifier !== 'me' && targetIdentifier !== 'default') {
        fetch(`/api/v1/shopkeeper/${encodeURIComponent(targetIdentifier)}`)
          .then((res) => res.json())
          .then((data) => {
            if (data.success && data.shopkeeper && data.shopkeeper.is_active !== false) {
              setIntendedShop({
                shopId: data.shopkeeper.shopkeeper_id,
                storeName: data.shopkeeper.store_name,
                shopCode: data.shopkeeper.shop_code,
                address: data.shopkeeper.address,
              });
              setActiveShopId(data.shopkeeper.shopkeeper_id);
            }
          })
          .catch(() => {});
      }

      // Sync active stored sessions
      const storedCust = localStorage.getItem('locogro_active_customer');
      if (storedCust) {
        try {
          const parsed = JSON.parse(storedCust);
          if (parsed && (parsed.name || parsed.phone)) setActiveCustomer(parsed);
        } catch {}
      }

      const storedShop = localStorage.getItem('locogro_active_shopkeeper');
      if (storedShop) {
        try {
          const parsed = JSON.parse(storedShop);
          if (parsed && parsed.store_name) setActiveShopkeeper(parsed);
        } catch {}
      }

      const storedId = localStorage.getItem('locogro_active_shop_id');
      if (storedId) setActiveShopId(storedId);
    }
  }, []);

  // Validations
  const isCustomerValid = customerName.trim().length > 0 && customerPhone.replace(/[^0-9]/g, '').length === 10;
  const isStep1Valid = storeName.trim().length > 0 && ownerName.trim().length > 0 && phone.replace(/[^0-9]/g, '').length === 10;
  const isStep2Valid = address.trim().length > 0 || city.trim().length > 0;

  // Step Navigation for Shopkeeper Onboarding
  const handleNextStep = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (currentStep === 1) {
      if (!isStep1Valid) {
        setErrorMsg('Please enter a Store Name, Owner Name, and a valid 10-digit Mobile Number.');
        return;
      }
      if (!vpa) {
        const slug = storeName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10);
        setVpa(`${slug || 'kirana'}@okaxis`);
      }
      setCurrentStep(2);
      return;
    }

    if (currentStep === 2) {
      setCurrentStep(3);
      return;
    }

    if (currentStep === 3) {
      handleShopkeeperRegister();
    }
  };

  const handlePrevStep = () => {
    setErrorMsg('');
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as 1 | 2 | 3);
    }
  };

  // Submit Customer Registration
  const handleCustomerRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerPhone) return;

    setIsLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const cleanDigits = customerPhone.replace(/[^0-9]/g, '').slice(-10);
      const cleanPhone = `+91${cleanDigits}`;
      const targetShopParam = intendedShop?.shopCode || intendedShop?.shopId || '';

      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'customer',
          name: customerName.trim() || `Customer ${cleanDigits.slice(-4)}`,
          phone: cleanPhone,
          address: customerAddress.trim(),
          pin: customerPin.trim() || '1234',
          shop_id: targetShopParam,
          returnUrl: returnUrl || (targetShopParam ? `/store/${targetShopParam}` : ''),
        }),
      });

      const data = await res.json();
      if (data.success && data.user) {
        const custData = data.customer || data.user;
        if (typeof window !== 'undefined') {
          localStorage.setItem('locogro_user_role', 'customer');
          localStorage.setItem('locogro_active_customer', JSON.stringify(custData));
          if (data.token) localStorage.setItem('locogro_auth_token', data.token);

          if (intendedShop) {
            localStorage.setItem('locogro_active_shop_id', intendedShop.shopId);
            if (intendedShop.shopCode) localStorage.setItem('locogro_active_shop_code', intendedShop.shopCode);
          }
          window.dispatchEvent(new Event('locogro_customer_change'));
        }

        const destination = data.redirectUrl || (intendedShop ? `/store/${intendedShop.shopCode || intendedShop.shopId}` : '/#find-shop');
        if (intendedShop) {
          setSuccessMsg(`Account created successfully! Opening ${intendedShop.storeName}...`);
        } else {
          setSuccessMsg('Account created successfully! Please choose your local store to begin shopping.');
        }

        setTimeout(() => {
          router.push(destination);
        }, 600);
      } else {
        setErrorMsg(data.error || 'Failed to create customer account.');
      }
    } catch (err: any) {
      // Offline fallback
      const mockCust = {
        customer_id: `cust_${Date.now().toString().slice(-6)}`,
        name: customerName.trim() || 'Customer',
        phone: `+91${customerPhone.replace(/[^0-9]/g, '').slice(-10)}`,
        address: customerAddress.trim(),
        role: 'customer',
        current_balance: 0,
      };
      if (typeof window !== 'undefined') {
        localStorage.setItem('locogro_user_role', 'customer');
        localStorage.setItem('locogro_active_customer', JSON.stringify(mockCust));
        if (intendedShop) {
          localStorage.setItem('locogro_active_shop_id', intendedShop.shopId);
          if (intendedShop.shopCode) localStorage.setItem('locogro_active_shop_code', intendedShop.shopCode);
        }
        window.dispatchEvent(new Event('locogro_customer_change'));
      }
      const destination = intendedShop ? `/store/${intendedShop.shopCode || intendedShop.shopId}` : '/#find-shop';
      router.push(destination);
    } finally {
      setIsLoading(false);
    }
  };

  // Submit Shopkeeper Registration
  const handleShopkeeperRegister = async () => {
    setIsLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const cleanDigits = phone.replace(/[^0-9]/g, '').slice(-10);
      const cleanPhone = `+91${cleanDigits}`;
      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'shopkeeper',
          store_name: storeName.trim(),
          owner_name: ownerName.trim(),
          phone: cleanPhone,
          address: address.trim() || 'Main Market, Local Area',
          city: city.trim() || 'Local City',
          vpa: vpa.trim() || `${storeName.toLowerCase().replace(/[^a-z0-9]/g, '')}@okaxis`,
          category: category.trim(),
          pin: pin.trim() || '1234',
        }),
      });

      const data = await res.json();
      if (data.success && data.user) {
        const shopData = data.shopkeeper || data.user;
        setRegisteredStore(shopData);
        if (typeof window !== 'undefined') {
          localStorage.setItem('locogro_user_role', 'shopkeeper');
          localStorage.setItem('locogro_active_shopkeeper', JSON.stringify(shopData));
          localStorage.setItem('locogro_active_shop_id', shopData.shopkeeper_id);
          if (shopData.shop_code) localStorage.setItem('locogro_active_shop_code', shopData.shop_code);
          localStorage.removeItem('locogro_active_customer');
          if (data.token) localStorage.setItem('locogro_auth_token', data.token);
          window.dispatchEvent(new Event('locogro_auth_change'));
        }
      } else {
        setErrorMsg(data.error || 'Failed to register shop. Please try again.');
      }
    } catch (err: any) {
      // Offline fallback
      const mockShop = {
        shopkeeper_id: `shop_${Date.now().toString().slice(-5)}`,
        shop_code: `LG-${Date.now().toString(36).slice(-6).toUpperCase()}`,
        store_name: storeName.trim(),
        owner_name: ownerName.trim(),
        phone: `+91${phone.replace(/[^0-9]/g, '').slice(-10)}`,
        address: address.trim() || 'Main Market Area',
        city: city.trim() || 'Local City',
        vpa: vpa.trim() || 'kirana@okaxis',
        category,
        pin: pin.trim() || '1234',
        role: 'shopkeeper',
        rating: 5.0,
        total_reviews: 1,
        whatsapp_enabled: true,
      };
      setRegisteredStore(mockShop);
      if (typeof window !== 'undefined') {
        localStorage.setItem('locogro_user_role', 'shopkeeper');
        localStorage.setItem('locogro_active_shopkeeper', JSON.stringify(mockShop));
        localStorage.setItem('locogro_active_shop_id', mockShop.shopkeeper_id);
        localStorage.setItem('locogro_active_shop_code', mockShop.shop_code);
        localStorage.removeItem('locogro_active_customer');
        window.dispatchEvent(new Event('locogro_auth_change'));
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Submit Unified Login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginIdentifier) return;

    setIsLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const targetShopParam = intendedShop?.shopCode || intendedShop?.shopId || '';
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: loginIdentifier,
          email: loginIdentifier,
          pin: loginPin,
          password: loginPin,
          shop_id: targetShopParam,
          returnUrl: returnUrl || (targetShopParam ? `/store/${targetShopParam}` : ''),
        }),
      });

      const data = await res.json();
      if (data.success && data.role) {
        if (typeof window !== 'undefined') {
          localStorage.setItem('locogro_user_role', data.role);
          if (data.token) localStorage.setItem('locogro_auth_token', data.token);

          // Dynamic Routing based on Database User Role
          if (data.role === 'shopkeeper') {
            const shopData = data.shopkeeper || data.user;
            const targetShopId = shopData?.shopkeeper_id;
            localStorage.setItem('locogro_active_shopkeeper', JSON.stringify(shopData));
            if (targetShopId) {
              localStorage.setItem('locogro_active_shop_id', targetShopId);
            }
            if (shopData?.shop_code) localStorage.setItem('locogro_active_shop_code', shopData.shop_code);
            localStorage.removeItem('locogro_active_customer');
            window.dispatchEvent(new Event('locogro_auth_change'));
            setSuccessMsg(`Welcome, ${shopData?.owner_name || 'Shopkeeper'}! Redirecting to POS Dashboard...`);
            const targetDestination = returnUrl || (targetShopId ? `/demo?shop=${targetShopId}` : '/demo');
            setTimeout(() => router.push(targetDestination), 600);
          } else {
            const custData = data.customer || data.user;
            localStorage.setItem('locogro_active_customer', JSON.stringify(custData));

            if (intendedShop) {
              localStorage.setItem('locogro_active_shop_id', intendedShop.shopId);
              if (intendedShop.shopCode) localStorage.setItem('locogro_active_shop_code', intendedShop.shopCode);
            }
            window.dispatchEvent(new Event('locogro_customer_change'));

            const destination = data.redirectUrl || (intendedShop ? `/store/${intendedShop.shopCode || intendedShop.shopId}` : '/#find-shop');
            if (intendedShop) {
              setSuccessMsg(`Welcome back, ${custData.name || 'Customer'}! Returning to ${intendedShop.storeName}...`);
            } else {
              setSuccessMsg(`Welcome back, ${custData.name || 'Customer'}! Please select your local Kirana store.`);
            }
            setTimeout(() => router.push(destination), 600);
          }
        }
      } else {
        setErrorMsg(data.error || 'Login failed. Please verify your mobile number and 4-digit PIN.');
      }
    } catch (err: any) {
      if (intendedShop) {
        router.push(`/store/${intendedShop.shopCode || intendedShop.shopId}`);
      } else {
        router.push('/#find-shop');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8 flex flex-col justify-center items-center">
      {/* Top Back-to-Home Link */}
      <div className="w-full max-w-xl mb-6 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-emerald-700 transition group"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition group-hover:-translate-x-0.5" />
          <span>Back to LocoGro Home</span>
        </Link>

        <div className="flex items-center gap-2">
          <img
            src="/locogro-logo.jpg"
            alt="LocoGro Logo"
            className="w-7 h-7 rounded-lg object-cover shadow-sm ring-1 ring-emerald-500/30"
          />
          <span className="text-xs font-black text-slate-900 tracking-tight">LocoGro Kirana OS</span>
        </div>
      </div>

      {/* Active Session Notice Banner (if already logged in) */}
      {(activeCustomer || activeShopkeeper) && (
        <div className="w-full max-w-xl mb-5 p-4 rounded-2xl bg-white border border-emerald-300 shadow-sm text-xs text-slate-800 flex items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center flex-shrink-0 font-bold">
              {activeCustomer ? <ShoppingBag className="w-4 h-4 text-emerald-600" /> : <Store className="w-4 h-4 text-emerald-600" />}
            </div>
            <div className="min-w-0">
              <div className="font-extrabold text-slate-900 truncate">
                Logged in as {activeCustomer ? activeCustomer.name : activeShopkeeper.store_name}
              </div>
              <div className="text-[11px] text-slate-500">
                {activeCustomer ? 'Customer Account' : 'Shopkeeper Counter'} &bull; +91 {(activeCustomer?.phone || activeShopkeeper?.phone || '').replace(/[^0-9]/g, '').slice(-10)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <Link
              href={activeCustomer ? (activeShopId ? `/store/${activeShopId}` : '/#find-shop') : '/demo'}
              className="py-1.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm transition"
            >
              {activeCustomer ? (activeShopId ? 'Go to Store' : 'Find Your Shop') : 'Open POS'}
            </Link>
            <button
              onClick={() => {
                localStorage.removeItem('locogro_active_customer');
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
                window.dispatchEvent(new Event('locogro_customer_change'));
                setActiveCustomer(null);
                setActiveShopkeeper(null);
              }}
              className="p-1.5 rounded-xl border border-slate-200 text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Intended Shop Selection Banner (Preserved through QR or direct link) */}
      {intendedShop && (
        <div className="w-full max-w-xl mb-5 p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-500/50 shadow-sm text-xs text-slate-800 flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-1">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
              <Store className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-black uppercase text-emerald-800 tracking-wider flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Selected Store for this Session
              </div>
              <div className="font-black text-slate-950 text-sm truncate">
                {intendedShop.storeName}
              </div>
              <div className="text-[11px] text-slate-600 truncate flex items-center gap-1.5">
                {intendedShop.shopCode && (
                  <span className="font-mono font-bold text-emerald-900 bg-white px-1.5 py-0.2 rounded border border-emerald-200">
                    {intendedShop.shopCode}
                  </span>
                )}
                {intendedShop.address && <span>{intendedShop.address}</span>}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setIntendedShop(null);
              setActiveShopId(null);
              if (typeof window !== 'undefined') {
                localStorage.removeItem('locogro_active_shop_id');
                localStorage.removeItem('locogro_active_shop_code');
              }
            }}
            className="text-[11px] font-bold text-emerald-700 hover:text-emerald-900 underline whitespace-nowrap px-2 py-1 rounded-lg hover:bg-emerald-100 transition"
          >
            Change Shop
          </button>
        </div>
      )}

      {/* Main Authentication Container Card */}
      <div className="w-full max-w-xl bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Top Header Card Banner */}
        <div className="bg-slate-950 text-white p-6 sm:p-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

          <div className="relative z-10 space-y-3">
            {/* Mode Switcher Pill */}
            <div className="inline-flex p-1 bg-slate-900/90 rounded-2xl border border-slate-800 shadow-inner">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
                className={`py-2 px-4 rounded-xl text-xs font-black transition-all ${
                  authMode === 'login'
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setErrorMsg('');
                  setSuccessMsg('');
                }}
                className={`py-2 px-4 rounded-xl text-xs font-black transition-all ${
                  authMode === 'register'
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                {authMode === 'login'
                  ? 'Welcome Back to LocoGro'
                  : accountType === 'customer'
                  ? 'Create Customer Account'
                  : 'Register Your Kirana Store'}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">
                {authMode === 'login'
                  ? 'Sign in with your mobile number to access your store catalog or POS dashboard.'
                  : accountType === 'customer'
                  ? 'Sign up to browse nearby Kirana stores and send structured WhatsApp orders.'
                  : 'Digitize your Kirana store with wholesale invoice OCR, UPI QR standees, and POS billing.'}
              </p>
            </div>

            {/* Shopkeeper Step Indicator (during multi-step store registration) */}
            {authMode === 'register' && accountType === 'shopkeeper' && !registeredStore && (
              <div className="pt-2">
                <div className="flex items-center gap-2 mb-1.5 text-[11px] font-bold text-emerald-400">
                  <span>Step {currentStep} of 3:</span>
                  <span className="text-white">
                    {currentStep === 1 && 'Basic Store & Owner Details'}
                    {currentStep === 2 && 'Location & Zero-Fee UPI VPA'}
                    {currentStep === 3 && 'Security PIN & Storefront Launch'}
                  </span>
                </div>
                <div className="flex gap-1.5 h-1.5">
                  <div className={`flex-1 rounded-full transition-all ${currentStep >= 1 ? 'bg-emerald-500 shadow-sm' : 'bg-slate-800'}`} />
                  <div className={`flex-1 rounded-full transition-all ${currentStep >= 2 ? 'bg-emerald-500 shadow-sm' : 'bg-slate-800'}`} />
                  <div className={`flex-1 rounded-full transition-all ${currentStep >= 3 ? 'bg-emerald-500 shadow-sm' : 'bg-slate-800'}`} />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Card Body */}
        <div className="p-6 sm:p-8 space-y-6 flex-1">
          {/* Notice Message (e.g. Please log in to access Shopkeeper POS) */}
          {noticeMsg && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-bold flex items-center gap-2.5 animate-in fade-in shadow-sm">
              <ShieldCheck className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <span>{noticeMsg}</span>
            </div>
          )}

          {/* Error Message */}
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center justify-between gap-2.5 animate-in fade-in">
              <div className="flex items-start gap-2.5 flex-1">
                <span className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5">⚠️</span>
                <div className="flex-1">{errorMsg}</div>
              </div>
              {authMode === 'register' && errorMsg.toLowerCase().includes('already registered') && (
                <button
                  type="button"
                  onClick={() => {
                    setLoginIdentifier(accountType === 'customer' ? customerPhone : phone);
                    setAuthMode('login');
                    setErrorMsg('');
                  }}
                  className="underline text-xs font-black text-rose-950 whitespace-nowrap flex-shrink-0"
                >
                  Sign In &rarr;
                </button>
              )}
            </div>
          )}

          {/* Success Message */}
          {successMsg && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold flex items-center gap-2.5 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* ========================================================= */}
          {/* 1. REGISTRATION MODE */}
          {/* ========================================================= */}
          {authMode === 'register' && !registeredStore && (
            <div className="space-y-6">
              {/* Account Type Selection Toggle */}
              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                  Select Who You Are
                </label>
                <div className="grid grid-cols-2 gap-3 p-1.5 bg-slate-100 rounded-2xl border border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      setAccountType('customer');
                      setErrorMsg('');
                    }}
                    className={`py-3 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all ${
                      accountType === 'customer'
                        ? 'bg-white text-emerald-900 shadow-sm border border-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ShoppingBag className="w-4 h-4 text-emerald-600" />
                    <span>I&apos;m a Customer</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAccountType('shopkeeper');
                      setErrorMsg('');
                    }}
                    className={`py-3 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all ${
                      accountType === 'shopkeeper'
                        ? 'bg-white text-slate-950 shadow-sm border border-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Store className="w-4 h-4 text-emerald-600" />
                    <span>I&apos;m a Shopkeeper</span>
                  </button>
                </div>
              </div>

              {/* ----------------- SUB-FLOW A: CUSTOMER REGISTRATION ----------------- */}
              {accountType === 'customer' && (
                <form onSubmit={handleCustomerRegister} className="space-y-4 animate-in fade-in duration-150">
                  <div className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Full Name *
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          required
                          placeholder="e.g. Ramesh Kumar"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm font-semibold placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        WhatsApp Mobile Number *
                      </label>
                      <div className="relative flex items-center">
                        <div className="absolute left-3.5 flex items-center gap-1 text-xs font-bold text-slate-600 border-r border-slate-300 pr-2">
                          <Phone className="w-3.5 h-3.5 text-emerald-600" />
                          <span>+91</span>
                        </div>
                        <input
                          type="tel"
                          required
                          placeholder="9876543210"
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value.replace(/[^0-9]/g, '').slice(0, 10))}
                          className="w-full pl-20 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm font-mono font-bold tracking-wider placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Delivery Address / Area (Optional)
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          placeholder="e.g. Flat 302, Green Valley Apartments"
                          value={customerAddress}
                          onChange={(e) => setCustomerAddress(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm font-semibold placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 transition"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        4-Digit Security PIN *
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type={showCustomerPin ? 'text' : 'password'}
                          maxLength={4}
                          required
                          placeholder="1234"
                          value={customerPin}
                          onChange={(e) => setCustomerPin(e.target.value.replace(/[^0-9]/g, ''))}
                          className="w-full pl-10 pr-10 py-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm font-mono text-center font-bold tracking-widest placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 transition"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCustomerPin((prev) => !prev)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                          {showCustomerPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <span className="text-[11px] text-slate-500 mt-1 block">
                        Used to verify your WhatsApp grocery orders and view your purchase receipts.
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 space-y-3">
                    <button
                      type="submit"
                      disabled={isLoading || !isCustomerValid}
                      className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-md transition active:scale-98"
                    >
                      {isLoading ? (
                        <span>Creating Customer Account...</span>
                      ) : (
                        <>
                          <ShoppingBag className="w-4 h-4" />
                          <span>Register &amp; Start Shopping</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setAuthMode('login')}
                      className="w-full text-center text-xs font-semibold text-slate-600 hover:text-slate-900"
                    >
                      Already have an account? <span className="text-emerald-700 font-extrabold underline">Sign In</span>
                    </button>
                  </div>
                </form>
              )}

              {/* ----------------- SUB-FLOW B: SHOPKEEPER MULTI-STEP REGISTRATION ----------------- */}
              {accountType === 'shopkeeper' && (
                <form onSubmit={handleNextStep} className="space-y-4 animate-in fade-in duration-150">
                  {/* Step 1: Store & Owner Basic Info */}
                  {currentStep === 1 && (
                    <div className="space-y-3.5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Kirana / Store Name *
                        </label>
                        <div className="relative">
                          <Store className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            required
                            placeholder="e.g. Radheshyam General &amp; Kirana Store"
                            value={storeName}
                            onChange={(e) => setStoreName(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm font-semibold placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 transition"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Store Owner Full Name *
                        </label>
                        <div className="relative">
                          <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            required
                            placeholder="e.g. Radheshyam Gupta"
                            value={ownerName}
                            onChange={(e) => setOwnerName(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm font-semibold placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 transition"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          WhatsApp Mobile Number *
                        </label>
                        <div className="relative flex items-center">
                          <div className="absolute left-3.5 flex items-center gap-1 text-xs font-bold text-slate-600 border-r border-slate-300 pr-2">
                            <Phone className="w-3.5 h-3.5 text-emerald-600" />
                            <span>+91</span>
                          </div>
                          <input
                            type="tel"
                            required
                            placeholder="9876543210"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, '').slice(0, 10))}
                            className="w-full pl-20 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm font-mono font-bold tracking-wider placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 transition"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Step 2: Address, City & UPI VPA */}
                  {currentStep === 2 && (
                    <div className="space-y-3.5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Market Address / Shop Number *
                        </label>
                        <div className="relative">
                          <MapPin className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            required
                            placeholder="e.g. Shop 4, Main Market, Sector 14"
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm font-semibold placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 transition"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            City / Town
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Gurugram"
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm font-semibold placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 transition"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">
                            Store Category
                          </label>
                          <input
                            type="text"
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm font-semibold focus:outline-none focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 transition"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Shop UPI VPA ID (Zero Gateway Fee Settlement) *
                        </label>
                        <div className="relative">
                          <CreditCard className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="text"
                            placeholder="e.g. guptakirana@okaxis"
                            value={vpa}
                            onChange={(e) => setVpa(e.target.value)}
                            className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm font-mono font-bold placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 transition"
                          />
                        </div>
                        <span className="text-[11px] text-slate-500 mt-1 block">
                          Customers pay directly into this VPA via Google Pay, PhonePe, and Paytm with zero commissions.
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Step 3: Security PIN & Live Confirmation Preview */}
                  {currentStep === 3 && (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Create 4-Digit Security PIN *
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type={showShopkeeperPin ? 'text' : 'password'}
                            maxLength={4}
                            required
                            placeholder="1234"
                            value={pin}
                            onChange={(e) => setPin(e.target.value.replace(/[^0-9]/g, ''))}
                            className="w-full pl-10 pr-10 py-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm font-mono text-center font-bold tracking-widest placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 transition"
                          />
                          <button
                            type="button"
                            onClick={() => setShowShopkeeperPin((prev) => !prev)}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                          >
                            {showShopkeeperPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      {/* Live Store Standee Card Preview */}
                      <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold uppercase text-[10px] tracking-wider text-emerald-800 flex items-center gap-1">
                            <Store className="w-3.5 h-3.5 text-emerald-600" /> Live Standee Preview
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900 font-bold text-[10px]">
                            Shopkeeper
                          </span>
                        </div>
                        <div className="font-black text-slate-900 text-sm">{storeName || 'Your Store Name'}</div>
                        <div className="text-slate-600">Owner: {ownerName} &bull; +91 {phone}</div>
                        <div className="text-slate-600">Location: {address}{city ? `, ${city}` : ''}</div>
                        <div className="text-emerald-800 font-mono text-[11px] font-bold">UPI: {vpa}</div>
                      </div>
                    </div>
                  )}

                  {/* Navigation Buttons for Shopkeeper Multi-Step */}
                  <div className="pt-2 space-y-2.5">
                    <button
                      type="submit"
                      disabled={currentStep === 1 && !isStep1Valid}
                      className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-md transition active:scale-98"
                    >
                      {isLoading ? (
                        <span>Registering Kirana Store...</span>
                      ) : currentStep < 3 ? (
                        <>
                          <span>Continue to Next Step</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          <span>Complete Registration &amp; Go Live 🚀</span>
                        </>
                      )}
                    </button>

                    {currentStep > 1 && (
                      <button
                        type="button"
                        onClick={handlePrevStep}
                        className="w-full text-center text-xs font-bold text-slate-500 hover:text-slate-800 py-1"
                      >
                        &larr; Go back to previous step
                      </button>
                    )}

                    {currentStep === 1 && (
                      <button
                        type="button"
                        onClick={() => setAuthMode('login')}
                        className="w-full text-center text-xs font-semibold text-slate-600 hover:text-slate-900"
                      >
                        Already registered as a shopkeeper? <span className="text-emerald-700 font-extrabold underline">Sign In</span>
                      </button>
                    )}
                  </div>
                </form>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* 2. REGISTRATION SUCCESS SCREEN */}
          {/* ========================================================= */}
          {registeredStore && (
            <div className="text-center space-y-5 py-4 animate-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-3xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div>
                <span className="text-[11px] font-black uppercase tracking-widest text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full border border-emerald-300">
                  🎉 Store Is Live on LocoGro!
                </span>
                <h3 className="text-2xl font-black text-slate-950 mt-2">{registeredStore.store_name}</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Owner: {registeredStore.owner_name} &bull; +91 {registeredStore.phone?.replace(/[^0-9]/g, '').slice(-10)}
                </p>
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 text-left text-xs space-y-2">
                <div className="font-bold text-slate-800">Your Unique Public Shop Code:</div>
                <div className="bg-white p-3 rounded-xl border border-emerald-300 text-emerald-950 font-mono font-black text-sm flex items-center justify-between shadow-sm">
                  <span>{registeredStore.shop_code || 'LG-STORE'}</span>
                  <span className="text-[10px] text-emerald-700 font-sans font-bold">Printed on poster</span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Customers can enter this 6-character code or scan your counter QR poster to visit your storefront with zero app download.
                </p>
              </div>

              <div className="space-y-2.5 pt-2">
                <Link
                  href={registeredStore.shopkeeper_id ? `/demo?shop=${registeredStore.shopkeeper_id}` : '/demo'}
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-md transition active:scale-98"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>Open Shopkeeper POS Counter</span>
                </Link>

                <Link
                  href={`/store/${registeredStore.shop_code || registeredStore.shopkeeper_id}`}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-slate-700 hover:text-slate-900 border border-slate-200 hover:bg-slate-50 font-bold text-xs transition"
                >
                  <ShoppingBag className="w-4 h-4 text-emerald-600" />
                  <span>Preview Customer Storefront</span>
                </Link>
              </div>
            </div>
          )}

          {/* ========================================================= */}
          {/* 3. UNIFIED LOGIN MODE */}
          {/* ========================================================= */}
          {authMode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4 animate-in fade-in duration-150">
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-600 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  <span className="font-bold text-slate-900">Unified Role Routing: </span>
                  Enter your mobile number. LocoGro automatically routes Customers to the grocery storefront and Shopkeepers to the POS Counter.
                </div>
              </div>

              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Registered Mobile Number *
                  </label>
                  <div className="relative flex items-center">
                    <div className="absolute left-3.5 flex items-center gap-1 text-xs font-bold text-slate-600 border-r border-slate-300 pr-2">
                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                      <span>+91</span>
                    </div>
                    <input
                      type="tel"
                      required
                      placeholder="9876543210"
                      value={loginIdentifier}
                      onChange={(e) => setLoginIdentifier(e.target.value.replace(/[^0-9]/g, ''))}
                      className="w-full pl-20 pr-4 py-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm font-mono font-bold tracking-wider placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    4-Digit Security PIN *
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showLoginPin ? 'text' : 'password'}
                      maxLength={4}
                      placeholder="1234"
                      value={loginPin}
                      onChange={(e) => setLoginPin(e.target.value.replace(/[^0-9]/g, ''))}
                      className="w-full pl-10 pr-10 py-3 rounded-xl bg-slate-50 border border-slate-300 text-slate-900 text-sm font-mono text-center font-bold tracking-widest placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPin((prev) => !prev)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showLoginPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                    <span>Default Demo PIN: 1234</span>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('register');
                        setErrorMsg('');
                      }}
                      className="text-emerald-700 font-bold hover:underline"
                    >
                      Forgot PIN? Register
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-2 space-y-3">
                <button
                  type="submit"
                  disabled={isLoading || !loginIdentifier}
                  className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-md transition active:scale-98"
                >
                  <Lock className="w-4 h-4" />
                  <span>{isLoading ? 'Signing In...' : 'Sign In to LocoGro'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setErrorMsg('');
                  }}
                  className="w-full text-center text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  Don&apos;t have an account yet? <span className="text-emerald-700 font-extrabold underline">Create Account</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

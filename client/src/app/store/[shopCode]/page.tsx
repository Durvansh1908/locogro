'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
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
  ExternalLink,
  Lock,
  User,
  CheckCircle2,
  LogIn,
  UserPlus,
  LogOut,
  ChevronDown,
  PackageCheck,
  KeyRound,
  Smartphone,
  QrCode,
  ShieldCheck,
  Menu,
  RotateCcw,
  RefreshCw,
  Loader2,
  Mic,
  Volume2,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import MyOrdersModal from '../../../components/MyOrdersModal';
import { ShopCodeLookupModal } from '../../../components/ShopCodeLookupModal';
import StorefrontNavigationDrawer from '../../../components/StorefrontNavigationDrawer';
import { safeFetchJson } from '../../../utils/safeApi';
import { Product, OrderItem, SubstitutionProposal } from '../../../../../shared/types';
import { buildWhatsAppOrderMessage, findBestSubstitution } from '../../../../../shared/types';
import { parseVoiceCommand, VoiceParseResult, ParsedVoiceItem } from '../../../utils/voiceCommandParser';
import { SpeechRecognitionSession, isSpeechRecognitionSupported, requestMicrophonePermission, SpeechLanguage } from '../../../utils/speechRecognition';
import { resolveProductImage } from '../../../utils/productImages';
import { TRANSLATIONS, SupportedLanguage, getStoredLanguage, translateCategory } from '../../../utils/translations';
import LanguageSelector from '../../../components/LanguageSelector';

interface CartEntry {
  product: Product;
  qty: number;
  substituted_from?: string;
  substitution_note?: string;
}

export default function StorefrontPage({ params }: { params: { shopCode?: string; shopId?: string } }) {
  const rawParam = params.shopCode || params.shopId;
  const rawShopId = rawParam ? decodeURIComponent(rawParam).trim() : '';
  const activeStoredShopId = typeof window !== 'undefined' ? localStorage.getItem('locogro_active_shop_id') : null;
  const activeStoredShopCode = typeof window !== 'undefined' ? localStorage.getItem('locogro_active_shop_code') : null;
  const activeStoredShopkeeper = typeof window !== 'undefined' ? localStorage.getItem('locogro_active_shopkeeper') : null;
  let activeShopkeeperId: string | null = null;
  let activeShopkeeperCode: string | null = null;
  if (activeStoredShopkeeper) {
    try {
      const parsed = JSON.parse(activeStoredShopkeeper);
      if (parsed) {
        if (parsed.shopkeeper_id) activeShopkeeperId = parsed.shopkeeper_id;
        if (parsed.shop_code) activeShopkeeperCode = parsed.shop_code;
      }
    } catch {}
  }

  // Never fall back to 'shop_12345' or any demo store!
  const resolvedShopId = rawShopId && rawShopId !== 'me' && rawShopId !== 'undefined'
    ? rawShopId
    : (activeShopkeeperCode || activeShopkeeperId || activeStoredShopCode || activeStoredShopId || '');

  // Navigation Drawer state for Store Owner
  const [isMounted, setIsMounted] = useState(false);
  const [isNavDrawerOpen, setIsNavDrawerOpen] = useState(false);
  const [isNavSidebarCollapsed, setIsNavSidebarCollapsed] = useState(false);
  const [isSyncingInventory, setIsSyncingInventory] = useState(false);

  // Authenticated Shopkeeper State (Preserved across POS & Storefront)
  const [authenticatedShopkeeper, setAuthenticatedShopkeeper] = useState<{
    shopkeeper_id: string;
    shop_code?: string;
    store_name: string;
    owner_name?: string;
    phone?: string;
    address?: string;
  } | null>(() => {
    if (typeof window !== 'undefined') {
      const role = localStorage.getItem('locogro_user_role');
      const token = localStorage.getItem('locogro_auth_token');
      const stored = localStorage.getItem('locogro_active_shopkeeper');
      if (role === 'shopkeeper' && token && stored) {
        try {
          const parsed = JSON.parse(stored);
          if (parsed && (parsed.shopkeeper_id || parsed.store_name)) {
            return parsed;
          }
        } catch (e) {}
      }
    }
    return null;
  });

  const [userRole, setUserRole] = useState<'shopkeeper' | 'customer' | null>(() => {
    if (typeof window !== 'undefined') {
      const role = localStorage.getItem('locogro_user_role');
      if (role === 'shopkeeper' || role === 'customer') return role;
    }
    return null;
  });

  const [shopkeeper, setShopkeeper] = useState<{
    shopkeeper_id: string;
    shop_code?: string;
    store_name: string;
    owner_name?: string;
    phone: string;
    vpa?: string;
    address?: string;
    city?: string;
    category?: string;
    pin?: string;
    rating?: number;
    total_reviews?: number;
    whatsapp_enabled?: boolean;
    is_active?: boolean;
  }>(() => {
    if (typeof window !== 'undefined' && resolvedShopId) {
      const stored = localStorage.getItem('locogro_active_shopkeeper');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (
            parsed &&
            (parsed.shopkeeper_id === resolvedShopId ||
              (parsed.shop_code && parsed.shop_code.toUpperCase() === resolvedShopId.toUpperCase()) ||
              rawShopId === 'me' ||
              !rawShopId)
          ) {
            return parsed;
          }
        } catch (e) {}
      }
    }
    return {
      shopkeeper_id: resolvedShopId,
      store_name: 'Kirana Store',
      owner_name: 'Store Owner',
      phone: '',
      vpa: '',
      address: 'Neighborhood Kirana Store',
      city: 'Local City',
      category: 'General Kirana & Grocery',
      pin: '1234',
      rating: 5.0,
      total_reviews: 1,
      whatsapp_enabled: true,
      is_active: true,
    };
  });

  const [currentLang, setCurrentLang] = useState<SupportedLanguage>('en');
  useEffect(() => {
    setCurrentLang(getStoredLanguage());
    const onLangChange = (e: any) => {
      if (e.detail) setCurrentLang(e.detail);
    };
    window.addEventListener('locogro_language_changed', onLangChange);
    return () => window.removeEventListener('locogro_language_changed', onLangChange);
  }, []);

  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.en;

  const [products, setProducts] = useState<Product[]>(() => {
    if (typeof window !== 'undefined' && resolvedShopId) {
      const keysToCheck = [
        `locogro_active_inventory_${resolvedShopId}`,
        activeShopkeeperId ? `locogro_active_inventory_${activeShopkeeperId}` : null,
        activeStoredShopId ? `locogro_active_inventory_${activeStoredShopId}` : null,
      ].filter(Boolean) as string[];

      for (const key of keysToCheck) {
        const cached = localStorage.getItem(key);
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed) && parsed.length > 0) return parsed;
          } catch (e) {}
        }
      }
    }
    return [];
  });

  const [isLoadingStore, setIsLoadingStore] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && resolvedShopId) {
      const keysToCheck = [
        `locogro_active_inventory_${resolvedShopId}`,
        activeShopkeeperId ? `locogro_active_inventory_${activeShopkeeperId}` : null,
        activeStoredShopId ? `locogro_active_inventory_${activeStoredShopId}` : null,
      ].filter(Boolean) as string[];

      for (const key of keysToCheck) {
        const cached = localStorage.getItem(key);
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed) && parsed.length > 0) return false;
          } catch (e) {}
        }
      }
    }
    return true;
  });

  const [storeError, setStoreError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Customer Voice-based Shopping State
  const [isCustomerVoiceModalOpen, setIsCustomerVoiceModalOpen] = useState(false);
  const [customerVoiceStatus, setCustomerVoiceStatus] = useState<'idle' | 'listening' | 'processing' | 'error'>('idle');
  const [customerVoiceError, setCustomerVoiceError] = useState<string | null>(null);
  const [customerVoiceInterim, setCustomerVoiceInterim] = useState('');
  const [customerVoiceTranscript, setCustomerVoiceTranscript] = useState('');
  const [customerVoiceLang, setCustomerVoiceLang] = useState<SpeechLanguage>('en-IN');
  const [customerVoiceFeedback, setCustomerVoiceFeedback] = useState('');
  const [customerVoiceResult, setCustomerVoiceResult] = useState<VoiceParseResult | null>(null);
  const [customerAutoConfirm, setCustomerAutoConfirm] = useState(false);
  const customerVoiceSessionRef = React.useRef<SpeechRecognitionSession | null>(null);

  const [cartStoreId, setCartStoreId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('locogro_cart_store_id');
    }
    return null;
  });

  const [cartStoreName, setCartStoreName] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('locogro_cart_store_name') || '';
    }
    return '';
  });

  const [switchStoreConflict, setSwitchStoreConflict] = useState<{
    pendingProduct: Product;
    currentStoreName: string;
    newStoreName: string;
  } | null>(null);

  const [cart, setCart] = useState<Record<string, CartEntry>>(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('locogro_active_cart');
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (parsed && typeof parsed === 'object') return parsed;
        } catch (e) {}
      }
    }
    return {};
  });
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Mandatory Customer Account State
  const [activeCustomer, setActiveCustomer] = useState<{
    customer_id: string;
    name: string;
    phone: string;
    address?: string;
    current_balance?: number;
  } | null>(null);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [deliveryType, setDeliveryType] = useState<'DELIVERY' | 'PICKUP'>('DELIVERY');

  // Customer Authentication Modal & Drawer State
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authTab, setAuthTab] = useState<'login' | 'register' | 'forgot_pin'>('login');
  const [authPhone, setAuthPhone] = useState('');
  const [authPin, setAuthPin] = useState('1234');
  const [authName, setAuthName] = useState('');
  const [authAddress, setAuthAddress] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [isMyOrdersOpen, setIsMyOrdersOpen] = useState(false);
  const [isChangeShopModalOpen, setIsChangeShopModalOpen] = useState(false);

  // AI Substitution ("Option B") Modal state
  const [substitutionModal, setSubstitutionModal] = useState<{
    original: Product;
    proposal: SubstitutionProposal;
  } | null>(null);

  // WhatsApp link output preview
  const [generatedWhatsAppUrl, setGeneratedWhatsAppUrl] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<any>(null);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'COD' | 'UDHAAR'>('UPI');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [showAccountDropdown, setShowAccountDropdown] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Determine if the authenticated shopkeeper owns the currently viewed store
  const isOwnStore = Boolean(
    isMounted &&
    authenticatedShopkeeper &&
    shopkeeper &&
    (
      authenticatedShopkeeper.shopkeeper_id === shopkeeper.shopkeeper_id ||
      (authenticatedShopkeeper.shop_code && shopkeeper.shop_code && authenticatedShopkeeper.shop_code.toUpperCase() === shopkeeper.shop_code.toUpperCase()) ||
      resolvedShopId === 'me' ||
      resolvedShopId === authenticatedShopkeeper.shopkeeper_id ||
      (authenticatedShopkeeper.shop_code && resolvedShopId.toUpperCase() === authenticatedShopkeeper.shop_code.toUpperCase())
    )
  );

  const isVisitingOtherStore = Boolean(authenticatedShopkeeper && !isOwnStore);

  const handleLogoutShopkeeper = () => {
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
      setAuthenticatedShopkeeper(null);
      setUserRole(null);
      window.dispatchEvent(new Event('locogro_auth_change'));
      showToast('Signed out of shopkeeper account.');
    }
  };

  // Synchronize POS inventory on demand
  const handleSyncInventory = async () => {
    if (!resolvedShopId) return;
    setIsSyncingInventory(true);
    try {
      const result = await safeFetchJson<any>(`/api/v1/inventory?shopkeeper_id=${encodeURIComponent(resolvedShopId)}&for_storefront=true`);
      if (result.ok && result.data?.success && Array.isArray(result.data.products)) {
        setProducts(result.data.products);
        if (result.data.shopkeeper) setShopkeeper(result.data.shopkeeper);
        if (typeof window !== 'undefined') {
          localStorage.setItem(`locogro_active_inventory_${resolvedShopId}`, JSON.stringify(result.data.products));
          if (result.data.shopkeeper?.shopkeeper_id) {
            localStorage.setItem(`locogro_active_inventory_${result.data.shopkeeper.shopkeeper_id}`, JSON.stringify(result.data.products));
          }
        }
        showToast('✅ Inventory synchronized with live store database!');
      } else {
        showToast(`⚠️ ${result.error || result.message || 'Could not refresh inventory from server.'}`);
      }
    } catch (e: any) {
      showToast('⚠️ Network error while syncing inventory.');
    } finally {
      setIsSyncingInventory(false);
    }
  };

  const handleRetryStoreLoad = async () => {
    setStoreError(null);
    setIsLoadingStore(true);
    try {
      const result = await safeFetchJson<any>(`/api/v1/inventory?shopkeeper_id=${encodeURIComponent(resolvedShopId)}&for_storefront=true`);
      setIsLoadingStore(false);
      if (result.ok && result.data?.success) {
        setStoreError(null);
        setProducts(Array.isArray(result.data.products) ? result.data.products : []);
        if (result.data.shopkeeper) setShopkeeper(result.data.shopkeeper);
      } else {
        setStoreError(result.error || result.message || `Store "${resolvedShopId}" not found.`);
      }
    } catch (err: any) {
      setIsLoadingStore(false);
      setStoreError('Failed to load store catalog. Please check your network connection.');
    }
  };

  useEffect(() => {
    setIsMounted(true);
    let isCancelled = false;
    const abortController = new AbortController();
    const timeoutId = setTimeout(() => {
      abortController.abort();
    }, 10000); // 10-second request timeout

    // 1. Sync session state from localStorage for both Shopkeeper and Customer
    const syncAllAuth = () => {
      if (typeof window === 'undefined') return;
      const role = localStorage.getItem('locogro_user_role') as 'shopkeeper' | 'customer' | null;
      const token = localStorage.getItem('locogro_auth_token');
      setUserRole(role);

      // Check shopkeeper session
      const storedShop = localStorage.getItem('locogro_active_shopkeeper');
      if (storedShop && role === 'shopkeeper' && token) {
        try {
          const parsed = JSON.parse(storedShop);
          if (parsed && (parsed.shopkeeper_id || parsed.store_name)) {
            setAuthenticatedShopkeeper(parsed);
          } else {
            setAuthenticatedShopkeeper(null);
          }
        } catch {
          setAuthenticatedShopkeeper(null);
        }
      } else {
        setAuthenticatedShopkeeper(null);
      }

      // Check customer session
      const storedCust = localStorage.getItem('locogro_active_customer');
      if (storedCust && (role === 'customer' || !role)) {
        try {
          const parsed = JSON.parse(storedCust);
          if (parsed && (parsed.customer_id || parsed.name || parsed.phone)) {
            setActiveCustomer(parsed);
            setCustomerName(parsed.name || '');
            setCustomerPhone(parsed.phone || '');
            setCustomerAddress(parsed.address || '');
          } else {
            setActiveCustomer(null);
          }
        } catch {
          setActiveCustomer(null);
        }
      } else {
        setActiveCustomer(null);
      }
    };

    syncAllAuth();
    window.addEventListener('storage', syncAllAuth);
    window.addEventListener('locogro_customer_change', syncAllAuth);
    window.addEventListener('locogro_auth_change', syncAllAuth);

    // 2. Verify token with backend /api/v1/auth/me to confirm live server authentication
    const verifyBackendSession = async () => {
      if (typeof window === 'undefined') return;
      const token = localStorage.getItem('locogro_auth_token');
      const role = localStorage.getItem('locogro_user_role');
      if (!token) return;

      try {
        const res = await fetch('/api/v1/auth/me', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: abortController.signal,
        });
        const data = await res.json();
        if (isCancelled) return;
        if (data.success && data.user) {
          if (data.role === 'shopkeeper') {
            setAuthenticatedShopkeeper(data.user);
            setUserRole('shopkeeper');
            localStorage.setItem('locogro_active_shopkeeper', JSON.stringify(data.user));
            localStorage.setItem('locogro_user_role', 'shopkeeper');
          } else if (data.role === 'customer') {
            setActiveCustomer(data.user);
            setUserRole('customer');
            localStorage.setItem('locogro_active_customer', JSON.stringify(data.user));
            localStorage.setItem('locogro_user_role', 'customer');
          }
        } else if (res.status === 401) {
          if (role === 'shopkeeper') {
            localStorage.removeItem('locogro_auth_token');
            localStorage.removeItem('locogro_active_shopkeeper');
            localStorage.removeItem('locogro_user_role');
            setAuthenticatedShopkeeper(null);
            setUserRole(null);
          } else if (role === 'customer') {
            localStorage.removeItem('locogro_auth_token');
            localStorage.removeItem('locogro_active_customer');
            localStorage.removeItem('locogro_user_role');
            setActiveCustomer(null);
            setUserRole(null);
          }
        }
      } catch (e) {
        // Retain offline cached session
      }
    };
    verifyBackendSession();

    // 3. Load Storefront Data (Shopkeeper details + Inventory products in a single coordinated query)
    const loadStoreData = async () => {
      if (!resolvedShopId) {
        setStoreError('No store specified. Please select a valid Kirana store.');
        setIsLoadingStore(false);
        return;
      }

      // Check cache first for immediate zero-delay display
      if (typeof window !== 'undefined') {
        const keysToCheck = [
          `locogro_active_inventory_${resolvedShopId}`,
          activeShopkeeperId ? `locogro_active_inventory_${activeShopkeeperId}` : null,
          activeStoredShopId ? `locogro_active_inventory_${activeStoredShopId}` : null,
        ].filter(Boolean) as string[];

        for (const key of keysToCheck) {
          const cached = localStorage.getItem(key);
          if (cached) {
            try {
              const parsed = JSON.parse(cached);
              if (Array.isArray(parsed) && parsed.length > 0) {
                setProducts(parsed);
                setIsLoadingStore(false);
                break;
              }
            } catch (e) {}
          }
        }
      }

      try {
        const invResult = await safeFetchJson<any>(`/api/v1/inventory?shopkeeper_id=${encodeURIComponent(resolvedShopId)}&for_storefront=true`, {
          signal: abortController.signal,
        });
        if (isCancelled) return;

        setIsLoadingStore(false);

        if (!invResult.ok || !invResult.data?.success) {
          setStoreError(invResult.error || invResult.message || `Store "${resolvedShopId}" not found.`);
          setProducts([]);
          return;
        }

        const invData = invResult.data;
        if (invData.is_inactive || (invData.shopkeeper && invData.shopkeeper.is_active === false)) {
          setStoreError(`Store "${invData.shopkeeper?.store_name || resolvedShopId}" is currently inactive and not accepting orders.`);
          setProducts([]);
          if (invData.shopkeeper) setShopkeeper(invData.shopkeeper);
          return;
        }

        // Store found successfully!
        setStoreError(null);
        const liveProducts = Array.isArray(invData.products) ? invData.products : [];
        setProducts(liveProducts);

        if (invData.shopkeeper) {
          setShopkeeper(invData.shopkeeper);

          if (typeof window !== 'undefined') {
            localStorage.setItem(`locogro_active_inventory_${resolvedShopId}`, JSON.stringify(liveProducts));
            localStorage.setItem(`locogro_active_inventory_${invData.shopkeeper.shopkeeper_id}`, JSON.stringify(liveProducts));

            const currentRole = localStorage.getItem('locogro_user_role');
            const storedShop = localStorage.getItem('locogro_active_shopkeeper');
            let isCurrentShopkeeper = false;
            if (storedShop) {
              try {
                const parsed = JSON.parse(storedShop);
                if (
                  parsed &&
                  (parsed.shopkeeper_id === invData.shopkeeper.shopkeeper_id ||
                    (parsed.shop_code && parsed.shop_code.toUpperCase() === invData.shopkeeper.shop_code?.toUpperCase()))
                ) {
                  isCurrentShopkeeper = true;
                }
              } catch {}
            }

            if (currentRole !== 'shopkeeper' || isCurrentShopkeeper) {
              localStorage.setItem('locogro_active_shop_id', invData.shopkeeper.shopkeeper_id);
              if (invData.shopkeeper.shop_code) {
                localStorage.setItem('locogro_active_shop_code', invData.shopkeeper.shop_code);
              }
            }
          }
        }
      } catch (err: any) {
        if (isCancelled) return;
        setIsLoadingStore(false);
        if (err.name === 'AbortError') {
          setStoreError('Store request timed out. Please check your connection and retry.');
        } else {
          setStoreError('Failed to load store catalog. Please check your network connection.');
        }
      }
    };

    loadStoreData();

    const handleExternalInventoryUpdate = () => {
      loadStoreData();
    };

    window.addEventListener('locogro_inventory_updated', handleExternalInventoryUpdate);

    return () => {
      isCancelled = true;
      clearTimeout(timeoutId);
      abortController.abort();
      window.removeEventListener('storage', syncAllAuth);
      window.removeEventListener('locogro_customer_change', syncAllAuth);
      window.removeEventListener('locogro_auth_change', syncAllAuth);
      window.removeEventListener('locogro_inventory_updated', handleExternalInventoryUpdate);
    };
  }, [params.shopCode, params.shopId, resolvedShopId]);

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
    // Exclude expired products and disposed products from customer storefront catalog
    if (p.is_disposed) return false;
    if (p.expiry_status === 'EXPIRED') return false;
    if (p.expiry_date) {
      try {
        const cleanExp = String(p.expiry_date).trim().split('T')[0];
        const [y, m, d] = cleanExp.split('-').map(Number);
        if (y && m && d) {
          const expUtc = Date.UTC(y, m - 1, d);
          const now = new Date();
          const nowUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
          if (expUtc < nowUtc) return false;
        }
      } catch (e) {}
    }

    const matchesCategory = selectedCategory === 'All' || p.category.toLowerCase() === selectedCategory.toLowerCase();
    const matchesQuery = !searchQuery || 
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesQuery;
  });

  const updateCartWithStore = (newCart: Record<string, CartEntry>, storeId?: string, storeName?: string) => {
    setCart(newCart);
    if (typeof window !== 'undefined') {
      const hasItems = Object.keys(newCart).length > 0;
      if (hasItems) {
        const sid = storeId || cartStoreId || shopkeeper.shopkeeper_id || resolvedShopId;
        const sname = storeName || cartStoreName || shopkeeper.store_name;
        localStorage.setItem('locogro_active_cart', JSON.stringify(newCart));
        localStorage.setItem('locogro_cart_store_id', sid);
        localStorage.setItem('locogro_cart_store_name', sname);
        setCartStoreId(sid);
        setCartStoreName(sname);
      } else {
        localStorage.removeItem('locogro_active_cart');
        localStorage.removeItem('locogro_cart_store_id');
        localStorage.removeItem('locogro_cart_store_name');
        setCartStoreId(null);
        setCartStoreName('');
      }
    }
  };

  const handleConfirmStoreSwitch = () => {
    if (!switchStoreConflict) return;
    const prod = switchStoreConflict.pendingProduct;
    const currentStoreId = shopkeeper.shopkeeper_id || resolvedShopId;
    const newCart = {
      [prod.sku_id]: { product: prod, qty: 1 }
    };
    updateCartWithStore(newCart, currentStoreId, shopkeeper.store_name);
    setSwitchStoreConflict(null);
    showToast(`Switched cart to ${shopkeeper.store_name}!`);
  };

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

    const currentStoreId = shopkeeper.shopkeeper_id || resolvedShopId;
    const hasItems = Object.keys(cart).length > 0;
    if (hasItems && cartStoreId && cartStoreId !== currentStoreId && cartStoreId !== shopkeeper.shop_code) {
      setSwitchStoreConflict({
        pendingProduct: product,
        currentStoreName: cartStoreName || 'Previous Kirana Store',
        newStoreName: shopkeeper.store_name,
      });
      return;
    }

    const existing = cart[product.sku_id];
    const newQty = existing ? existing.qty + 1 : 1;
    const newCart = {
      ...cart,
      [product.sku_id]: { product, qty: newQty }
    };
    updateCartWithStore(newCart, currentStoreId, shopkeeper.store_name);
  };

  const handleAcceptSubstitution = () => {
    if (!substitutionModal) return;
    const { original, proposal } = substitutionModal;
    const sub = proposal.substitute_product;
    const currentStoreId = shopkeeper.shopkeeper_id || resolvedShopId;

    const newCart = {
      ...cart,
      [sub.sku_id]: {
        product: sub,
        qty: (cart[sub.sku_id]?.qty || 0) + 1,
        substituted_from: original.sku_id,
        substitution_note: `Option B: Replaced out-of-stock ${original.name} (Saves ₹${Math.abs(proposal.price_difference)})`
      }
    };
    updateCartWithStore(newCart, currentStoreId, shopkeeper.store_name);
    setSubstitutionModal(null);
  };

  const handleRemoveFromCart = (skuId: string) => {
    const updated = { ...cart };
    if (updated[skuId]) {
      if (updated[skuId].qty > 1) {
        updated[skuId].qty -= 1;
      } else {
        delete updated[skuId];
      }
    }
    updateCartWithStore(updated);
  };

  const cartItems = Object.values(cart);
  const totalItemCount = cartItems.reduce((sum, item) => sum + item.qty, 0);
  const cartTotal = cartItems.reduce((sum, item) => sum + item.product.selling_price * item.qty, 0);
  const totalSavings = cartItems.reduce((sum, item) => sum + (item.product.mrp - item.product.selling_price) * item.qty, 0);

  // --- Customer Voice-based Shopping Handlers ---
  const handleAddToCartWithQty = (product: Product, qtyToAdd: number = 1) => {
    if (product.stock_qty <= 0) {
      const proposal = findBestSubstitution(product, products);
      if (proposal) {
        setSubstitutionModal({ original: product, proposal });
      } else {
        showToast(`${product.name} is currently out of stock at ${shopkeeper.store_name}.`);
      }
      return;
    }

    const currentStoreId = shopkeeper.shopkeeper_id || resolvedShopId;
    const hasItems = Object.keys(cart).length > 0;
    if (hasItems && cartStoreId && cartStoreId !== currentStoreId && cartStoreId !== shopkeeper.shop_code) {
      setSwitchStoreConflict({
        pendingProduct: product,
        currentStoreName: cartStoreName || 'Previous Kirana Store',
        newStoreName: shopkeeper.store_name,
      });
      return;
    }

    const existing = cart[product.sku_id];
    const newQty = existing ? existing.qty + qtyToAdd : qtyToAdd;
    const newCart = {
      ...cart,
      [product.sku_id]: { product, qty: newQty }
    };
    updateCartWithStore(newCart, currentStoreId, shopkeeper.store_name);
    showToast(`Added ${qtyToAdd}x ${product.name} to cart!`);
  };

  const handleProcessCustomerVoice = (rawTranscript: string) => {
    setCustomerVoiceTranscript(rawTranscript);
    setCustomerVoiceError(null);
    setCustomerVoiceFeedback('');

    // Strict multi-store dynamic product matching against this shop's database products only!
    const parsed = parseVoiceCommand(rawTranscript, products);
    setCustomerVoiceResult(parsed);

    if (parsed.action === 'show_total') {
      setCustomerVoiceFeedback(`Your cart currently has ${totalItemCount} item(s) totaling ₹${cartTotal.toFixed(2)}.`);
      return;
    }

    if (parsed.action === 'clear') {
      const currentStoreId = shopkeeper.shopkeeper_id || resolvedShopId;
      updateCartWithStore({}, currentStoreId, shopkeeper.store_name);
      setCustomerVoiceFeedback('🗑️ Cleared your cart.');
      showToast('Cleared your cart.');
      return;
    }

    if (parsed.action === 'remove') {
      const removedNames: string[] = [];
      const updated = { ...cart };
      parsed.items.forEach(it => {
        if (it.matchedProduct && updated[it.matchedProduct.sku_id]) {
          delete updated[it.matchedProduct.sku_id];
          removedNames.push(it.matchedProduct.name);
        }
      });
      if (removedNames.length > 0) {
        updateCartWithStore(updated);
        setCustomerVoiceFeedback(`Removed ${removedNames.join(', ')} from cart.`);
        showToast(`Removed from cart.`);
      } else {
        setCustomerVoiceFeedback(`Could not find specified product in your cart.`);
      }
      return;
    }

    // Process addition of recognized items
    const validAdditions = parsed.items.filter(
      it => it.matchedProduct && !it.isAmbiguous && !it.isNotFound && !it.isOutOfStock
    );

    if (customerAutoConfirm && validAdditions.length > 0) {
      validAdditions.forEach(it => {
        handleAddToCartWithQty(it.matchedProduct!, it.quantity);
      });
      setCustomerVoiceFeedback(`✅ Added ${validAdditions.length} item(s) to your cart!`);
    } else {
      setCustomerVoiceFeedback(parsed.feedbackMessage);
    }
  };

  const handleToggleCustomerVoiceListening = async () => {
    if (customerVoiceStatus === 'listening') {
      if (customerVoiceSessionRef.current) {
        customerVoiceSessionRef.current.stop();
      }
      setCustomerVoiceStatus('idle');
      return;
    }

    setCustomerVoiceError(null);
    setCustomerVoiceInterim('');
    setCustomerVoiceFeedback('');
    setCustomerVoiceStatus('listening');

    const session = new SpeechRecognitionSession({
      lang: customerVoiceLang,
      continuous: false,
      interimResults: true,
      onInterimTranscript: (interim) => {
        setCustomerVoiceInterim(interim);
      },
      onFinalTranscript: (final) => {
        setCustomerVoiceInterim('');
        setCustomerVoiceStatus('processing');
        handleProcessCustomerVoice(final);
        setTimeout(() => setCustomerVoiceStatus('idle'), 1000);
      },
      onError: (errMsg) => {
        setCustomerVoiceStatus('error');
        setCustomerVoiceError(errMsg);
      },
      onStateChange: (st) => {
        setCustomerVoiceStatus(st);
      }
    });

    customerVoiceSessionRef.current = session;
    const ok = await session.start();
    if (!ok) {
      setCustomerVoiceStatus('idle');
    }
  };

  const handleCloseCustomerVoiceModal = () => {
    if (customerVoiceSessionRef.current) {
      customerVoiceSessionRef.current.abort();
    }
    setCustomerVoiceStatus('idle');
    setIsCustomerVoiceModalOpen(false);
  };

  const handleConfirmSingleVoiceItem = (item: ParsedVoiceItem) => {
    if (!item.matchedProduct) return;
    handleAddToCartWithQty(item.matchedProduct, item.quantity);
    setCustomerVoiceFeedback(`Added ${item.quantity}x ${item.matchedProduct.name} to cart!`);
  };

  const handleResolveCustomerVoiceCandidate = (item: ParsedVoiceItem, chosenProduct: Product) => {
    handleAddToCartWithQty(chosenProduct, item.quantity);
    // Mark as resolved in local result state
    setCustomerVoiceResult(prev => {
      if (!prev) return null;
      return {
        ...prev,
        items: prev.items.map(it =>
          it.rawClause === item.rawClause
            ? { ...it, matchedProduct: chosenProduct, isAmbiguous: false }
            : it
        )
      };
    });
    setCustomerVoiceFeedback(`Added ${item.quantity}x ${chosenProduct.name} to cart!`);
  };

  useEffect(() => {
    return () => {
      if (customerVoiceSessionRef.current) {
        customerVoiceSessionRef.current.abort();
      }
    };
  }, []);

  const handleCustomerLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    if (!authPhone.trim()) {
      setAuthError('Please enter your 10-digit mobile number.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await fetch('/api/v1/customers/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: authPhone, pin: authPin || '1234' })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setAuthError(data.error || 'Login failed. Please check credentials.');
        setAuthLoading(false);
        return;
      }
      setActiveCustomer(data.customer);
      setCustomerName(data.customer.name);
      setCustomerPhone(data.customer.phone);
      setCustomerAddress(data.customer.address || '');
      localStorage.setItem('locogro_active_customer', JSON.stringify(data.customer));
      localStorage.setItem('locogro_user_role', 'customer');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('locogro_customer_change'));
      }
      showToast(`Welcome back, ${data.customer.name}!`);
      setAuthSuccess(`Welcome back, ${data.customer.name}!`);
      setTimeout(() => {
        setShowAuthModal(false);
        setAuthSuccess('');
      }, 600);
    } catch (err: any) {
      setAuthError('Authentication server connection error.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResetCustomerPin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    if (!authPhone.trim()) {
      setAuthError('Please enter your 10-digit mobile number.');
      return;
    }
    if (!authPin.trim() || authPin.length < 4) {
      setAuthError('Please set a 4-digit security PIN.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await fetch('/api/v1/customers/reset-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: authPhone, pin: authPin, name: authName })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setAuthError(data.error || 'PIN reset failed.');
        setAuthLoading(false);
        return;
      }
      setActiveCustomer(data.customer);
      setCustomerName(data.customer.name);
      setCustomerPhone(data.customer.phone);
      setCustomerAddress(data.customer.address || '');
      localStorage.setItem('locogro_active_customer', JSON.stringify(data.customer));
      localStorage.setItem('locogro_user_role', 'customer');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('locogro_customer_change'));
      }
      const welcomeMsg = data.message || `PIN updated! Logged in as ${data.customer.name}.`;
      showToast(welcomeMsg);
      setAuthSuccess(welcomeMsg);
      setTimeout(() => {
        setShowAuthModal(false);
        setAuthSuccess('');
        setAuthTab('login');
      }, 600);
    } catch (err: any) {
      setAuthError('Authentication server connection error.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCustomerRegister = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    if (!authName.trim()) {
      setAuthError('Please enter your Full Name.');
      return;
    }
    if (!authPhone.trim()) {
      setAuthError('Please enter your WhatsApp Mobile Number.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = await fetch('/api/v1/customers/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: authName,
          phone: authPhone,
          pin: authPin || '1234',
          address: authAddress,
          shopkeeper_id: shopkeeper.shopkeeper_id || resolvedShopId
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setAuthError(data.error || 'Registration failed.');
        setAuthLoading(false);
        return;
      }
      setActiveCustomer(data.customer);
      setCustomerName(data.customer.name);
      setCustomerPhone(data.customer.phone);
      setCustomerAddress(data.customer.address || '');
      localStorage.setItem('locogro_active_customer', JSON.stringify(data.customer));
      localStorage.setItem('locogro_user_role', 'customer');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('locogro_customer_change'));
      }
      const welcomeMsg = data.message || `Welcome back, ${data.customer.name}!`;
      showToast(welcomeMsg);
      setAuthSuccess(welcomeMsg);
      setTimeout(() => {
        setShowAuthModal(false);
        setAuthSuccess('');
      }, 600);
    } catch (err: any) {
      setAuthError('Authentication server connection error.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogoutCustomer = () => {
    const prevName = activeCustomer?.name || 'Customer';
    localStorage.removeItem('locogro_active_customer');
    localStorage.removeItem('locogro_user_role');
    setActiveCustomer(null);
    setCustomerName('');
    setCustomerPhone('');
    setCustomerAddress('');
    setShowAccountDropdown(false);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('locogro_customer_change'));
    }
    showToast(`Signed out of ${prevName}'s account.`);
  };

  const handleSendOrderViaWhatsApp = async () => {
    const rawPhone = (activeCustomer?.phone || customerPhone || authPhone || '').trim();
    const rawName = (activeCustomer?.name || customerName || authName || '').trim();
    const rawAddress = (customerAddress || activeCustomer?.address || authAddress || '').trim();

    if (!isOwnStore) {
      const cleanDigits = rawPhone.replace(/[^0-9]/g, '').slice(-10);
      if (!cleanDigits || cleanDigits.length < 10) {
        setIsCartOpen(true);
        setAuthError('Please enter a valid 10-digit WhatsApp Mobile Number to place your order.');
        showToast('Please enter your 10-digit WhatsApp Mobile Number.');
        return;
      }
      if (deliveryType === 'DELIVERY' && !rawAddress) {
        setIsCartOpen(true);
        setAuthError('Please enter your delivery address.');
        showToast('Please enter your delivery address.');
        return;
      }
    }

    const orderCustomerName = rawName || (isOwnStore ? `${authenticatedShopkeeper?.store_name || 'Store Owner'} (Owner Preview)` : 'Store Customer');
    const orderCustomerPhone = rawPhone || (isOwnStore ? (authenticatedShopkeeper?.phone || '+910000000000') : '+910000000000');
    const orderCustomerAddress = rawAddress || (isOwnStore ? 'Store Owner Self-Test' : deliveryType === 'PICKUP' ? 'Store Pickup' : 'Local Delivery');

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
    const shopVpa = shopkeeper.vpa || 'kirana.store@okaxis';
    const messageText = buildWhatsAppOrderMessage(
      shopkeeper.store_name,
      orderCustomerName,
      orderCustomerPhone,
      orderCustomerAddress,
      deliveryType,
      orderItems,
      cartTotal,
      paymentMethod,
      shopVpa
    );

    setIsSubmittingOrder(true);
    setAuthError('');

    // Persist to backend orders queue
    try {
      const token = typeof window !== 'undefined'
        ? (localStorage.getItem('locogro_auth_token') || localStorage.getItem('locogro_shop_token') || localStorage.getItem('locogro_cust_token'))
        : null;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch('/api/v1/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          shopkeeper_id: shopkeeper.shopkeeper_id || resolvedShopId,
          shop_code: shopkeeper.shop_code || (params as any)?.shopCode,
          customer_id: activeCustomer?.customer_id || (isOwnStore ? `owner_${authenticatedShopkeeper?.shopkeeper_id || shopkeeper.shopkeeper_id}` : undefined),
          customer_name: orderCustomerName,
          customer_phone: orderCustomerPhone,
          customer_address: orderCustomerAddress,
          source: 'WHATSAPP',
          delivery_type: deliveryType,
          payment_method: paymentMethod,
          items: orderItems,
          total: cartTotal
        })
      });

      let data: any = {};
      try {
        data = await res.json();
      } catch {
        data = { success: false, error: 'Server temporarily busy or reconnecting. Please retry.' };
      }

      if (!res.ok || !data.success) {
        setIsSubmittingOrder(false);
        const errMsg = data.error || 'Failed to place order with store queue. Please try again.';
        setAuthError(errMsg);
        showToast(errMsg);
        alert(errMsg);
        return;
      }

      setIsSubmittingOrder(false);
      if (data.order) {
        setPlacedOrder(data.order);
        if (!activeCustomer && data.order.customer_id) {
          const custObj = {
            customer_id: data.order.customer_id,
            name: orderCustomerName,
            phone: orderCustomerPhone,
            address: orderCustomerAddress,
            role: 'customer'
          };
          localStorage.setItem('locogro_active_customer', JSON.stringify(custObj));
          localStorage.setItem('locogro_user_role', 'customer');
          setActiveCustomer(custObj as any);
        }
      }
    } catch (e: any) {
      setIsSubmittingOrder(false);
      const errMsg = `Network error saving order: ${e.message || 'Please check connection'}. Order could not be placed.`;
      setAuthError(errMsg);
      showToast(errMsg);
      alert(errMsg);
      return;
    }

    // Prepare deep links
    const cleanPhone = shopkeeper.phone.replace(/[^0-9]/g, '');
    const nativeWhatsAppUrl = `whatsapp://send?phone=${cleanPhone}&text=${encodeURIComponent(messageText)}`;
    const webWhatsAppUrl = `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(messageText)}`;

    setGeneratedWhatsAppUrl(webWhatsAppUrl);
    updateCartWithStore({});
    setCart({});
    setIsCartOpen(false);
    showToast('Order saved! Opening WhatsApp to send to store...');

    // Direct WhatsApp Redirection without asking
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('locogro_last_order', JSON.stringify({
          order_id: placedOrder?.order_id || 'LG-' + Date.now().toString().slice(-6),
          shopkeeper_name: shopkeeper.store_name,
          shopkeeper_phone: shopkeeper.phone,
          customer_name: orderCustomerName,
          customer_phone: orderCustomerPhone,
          customer_address: orderCustomerAddress,
          total: cartTotal,
          delivery_type: deliveryType,
          payment_method: paymentMethod,
          timestamp: Date.now()
        }));
      } catch (e) {}

      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      if (isMobile) {
        window.location.href = nativeWhatsAppUrl;
      } else {
        window.open(webWhatsAppUrl, '_blank');
      }
    }
  };

  if (storeError && !isLoadingStore) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200 shadow-xl text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-black text-slate-900">Store Unavailable</h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {storeError}
          </p>
          <div className="pt-2 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleRetryStoreLoad}
              className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md transition flex items-center justify-center gap-2 active:scale-95"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retry Loading Store</span>
            </button>
            <Link
              href="/#find-shop"
              className="w-full py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition"
            >
              Browse All Active Kirana Stores
            </Link>
            {authenticatedShopkeeper && (
              <Link
                href={`/demo?shop=${authenticatedShopkeeper.shopkeeper_id}`}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition flex items-center justify-center gap-2"
              >
                <ArrowLeft className="w-4 h-4 text-emerald-400" />
                <span>Back to POS Dashboard ({authenticatedShopkeeper.store_name})</span>
              </Link>
            )}
            <Link
              href="/"
              className="text-slate-500 hover:text-slate-700 text-xs font-semibold py-1"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-slate-100 pb-28 transition-all duration-300 ${
      isOwnStore ? (isNavSidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64') : ''
    }`}>
      {/* Storefront Navigation Drawer for Authenticated Shopkeeper */}
      {isOwnStore && (
        <StorefrontNavigationDrawer
          shopkeeper={{
            shopkeeper_id: authenticatedShopkeeper?.shopkeeper_id || shopkeeper.shopkeeper_id,
            shop_code: authenticatedShopkeeper?.shop_code || shopkeeper.shop_code,
            store_name: authenticatedShopkeeper?.store_name || shopkeeper.store_name,
            owner_name: authenticatedShopkeeper?.owner_name || shopkeeper.owner_name,
            phone: authenticatedShopkeeper?.phone || shopkeeper.phone,
            address: authenticatedShopkeeper?.address || shopkeeper.address,
          }}
          isOpen={isNavDrawerOpen}
          onClose={() => setIsNavDrawerOpen(false)}
          isCollapsed={isNavSidebarCollapsed}
          onToggleCollapse={() => setIsNavSidebarCollapsed(prev => !prev)}
          onSyncInventory={handleSyncInventory}
          isSyncing={isSyncingInventory}
        />
      )}

      {/* Inactive Store Warning Banner (Requirement 8) */}
      {shopkeeper && shopkeeper.is_active === false && (
        <div className="bg-amber-400 text-slate-950 font-black px-4 py-3 text-center text-xs flex items-center justify-center gap-2 border-b border-amber-500 shadow-sm">
          <AlertCircle className="w-4 h-4 text-slate-950 flex-shrink-0" />
          <span>Notice: This store is currently inactive and not accepting new customer orders.</span>
        </div>
      )}

      {/* Kirana Store Header Banner */}
      <div className="bg-emerald-700 text-white pt-6 pb-8 px-4 sm:px-6 shadow-md">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                {/* Mobile Menu Trigger for Store Owner */}
                {isOwnStore && (
                  <button
                    type="button"
                    onClick={() => setIsNavDrawerOpen(true)}
                    className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/80 hover:bg-emerald-900 text-emerald-200 text-xs font-black border border-emerald-500/50 shadow-sm transition active:scale-95"
                    title="Open Store Navigation Menu"
                  >
                    <Menu className="w-3.5 h-3.5 text-emerald-400" />
                    <span>POS Menu</span>
                  </button>
                )}

                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-800 text-emerald-100 text-[11px] font-semibold">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  Open for Delivery &amp; Pickup
                </div>
                {shopkeeper.shop_code && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-950 text-amber-300 border border-amber-400/50 font-mono text-[11px] font-black shadow-inner">
                    <QrCode className="w-3 h-3 text-amber-400" />
                    <span>{shopkeeper.shop_code}</span>
                  </div>
                )}

                {isOwnStore ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsNavDrawerOpen(true)}
                      className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/80 hover:bg-emerald-900 text-emerald-200 text-xs font-bold border border-emerald-500/50 transition shadow-sm"
                      title="Open Navigation Menu"
                    >
                      <Menu className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Menu</span>
                    </button>
                    <Link
                      href={`/demo?shop=${authenticatedShopkeeper?.shopkeeper_id || shopkeeper.shopkeeper_id}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white hover:bg-emerald-50 text-emerald-950 text-xs font-black shadow-sm transition active:scale-95"
                      title="Return to Your Shopkeeper POS Dashboard"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Back to POS Dashboard</span>
                    </Link>
                  </div>
                ) : isVisitingOtherStore ? (
                  <Link
                    href={`/demo?shop=${authenticatedShopkeeper?.shopkeeper_id}`}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-950/80 hover:bg-emerald-900 text-emerald-200 hover:text-white text-[11px] font-bold border border-emerald-600/50 transition shadow-sm"
                    title={`Return to your own POS counter (${authenticatedShopkeeper?.store_name || ''})`}
                  >
                    <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                    <span>My POS Counter</span>
                  </Link>
                ) : !activeCustomer ? (
                  <Link
                    href={`/login?mode=login&role=shopkeeper&returnUrl=${encodeURIComponent(`/store/${shopkeeper.shop_code || shopkeeper.shopkeeper_id}`)}`}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-900/70 hover:bg-emerald-900 text-emerald-200 hover:text-white text-[11px] font-bold border border-emerald-600/40 transition shadow-sm"
                    title="Shopkeeper Login"
                  >
                    <Store className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Shopkeeper Login</span>
                  </Link>
                ) : null}

                <button
                  type="button"
                  onClick={() => setIsChangeShopModalOpen(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 hover:bg-white/30 text-white text-[11px] font-bold border border-white/30 transition shadow-sm"
                  title="Switch or browse another Kirana store"
                >
                  <Store className="w-3.5 h-3.5 text-emerald-200" />
                  <span>Change Shop</span>
                </button>
              </div>
              {isLoadingStore && !shopkeeper.phone ? (
                <div className="space-y-2 py-1 animate-pulse">
                  <div className="h-7 w-48 sm:w-64 bg-emerald-600/70 rounded-xl" />
                  <div className="h-4 w-36 sm:w-48 bg-emerald-600/50 rounded-lg" />
                </div>
              ) : (
                <>
                  <h1 className="text-xl sm:text-2xl font-black tracking-tight">{shopkeeper.store_name}</h1>
                  <p className="text-xs sm:text-sm text-emerald-100 mt-1 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                    {shopkeeper.address || 'Local Area Market'}
                  </p>
                </>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2">
              {isOwnStore && authenticatedShopkeeper ? (
                // Case A: Authenticated Shopkeeper viewing their OWN store
                <div className="flex items-center gap-2">
                  <Link
                    href={`/demo?shop=${authenticatedShopkeeper.shopkeeper_id}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-black bg-white text-emerald-950 hover:bg-emerald-50 transition shadow-sm border border-emerald-300 active:scale-95"
                    title="Open Shopkeeper POS Counter"
                  >
                    <Smartphone className="w-4 h-4 text-emerald-600" />
                    <span>Open POS</span>
                  </Link>

                  <div className="relative">
                    <div className="bg-emerald-900/90 rounded-2xl p-2 px-3 border border-emerald-500/40 flex items-center gap-2.5 text-left shadow-sm">
                      <div className="w-8 h-8 rounded-full bg-amber-400 text-slate-950 font-black flex items-center justify-center text-xs flex-shrink-0 shadow-sm">
                        <Store className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] text-amber-300 font-extrabold uppercase tracking-wider flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3 text-amber-400" />
                          Shopkeeper Account
                        </div>
                        <div className="text-xs font-black text-white leading-tight truncate max-w-[150px]">
                          {authenticatedShopkeeper.store_name}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleLogoutShopkeeper}
                        className="ml-1 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-rose-600/90 hover:bg-rose-600 text-white transition active:scale-95 border border-rose-400 shadow-sm"
                        title="Sign Out of Shopkeeper Account"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Sign Out</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : isVisitingOtherStore && authenticatedShopkeeper ? (
                // Case D: Authenticated Shopkeeper visiting ANOTHER store
                <div className="flex items-center gap-2">
                  <Link
                    href={`/demo?shop=${authenticatedShopkeeper.shopkeeper_id}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-2xl text-xs font-bold bg-emerald-900 hover:bg-emerald-800 text-white transition shadow-sm border border-emerald-600 active:scale-95"
                    title={`Open your own store POS (${authenticatedShopkeeper.store_name})`}
                  >
                    <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="hidden sm:inline">My POS</span>
                  </Link>

                  <div className="bg-emerald-950/80 rounded-2xl p-2 px-2.5 border border-emerald-700/60 flex items-center gap-2">
                    <div className="text-left text-[11px] text-emerald-200">
                      <div className="text-[9px] uppercase font-bold text-amber-300">Shopkeeper</div>
                      <div className="font-bold text-white truncate max-w-[110px]">{authenticatedShopkeeper.store_name}</div>
                    </div>
                    <button
                      type="button"
                      onClick={handleLogoutShopkeeper}
                      className="text-slate-300 hover:text-rose-400 text-xs font-bold p-1 rounded-lg"
                      title="Sign Out of Shopkeeper Account"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsMyOrdersOpen(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-2xl text-xs font-bold bg-white text-slate-800 hover:bg-emerald-50 hover:text-emerald-900 transition shadow-sm border border-slate-200 active:scale-95"
                    title="Track active and past orders by phone number"
                  >
                    <PackageCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Track Order</span>
                  </button>

                  <button
                    onClick={() => setShowAuthModal(true)}
                    className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-2.5 py-2 rounded-2xl shadow-md flex items-center gap-1.5 transition active:scale-95 border border-amber-300"
                    title="Sign In as Customer to place orders at this store"
                  >
                    <Lock className="w-3.5 h-3.5 text-slate-950" />
                    <span className="text-[11px] font-bold">Customer Sign In</span>
                  </button>
                </div>
              ) : activeCustomer ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsMyOrdersOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-black bg-white text-emerald-950 hover:bg-emerald-50 transition shadow-sm border border-emerald-300 active:scale-95"
                    title="Track Your Placed Orders"
                  >
                    <PackageCheck className="w-4 h-4 text-emerald-600" />
                    <span>My Orders</span>
                  </button>

                  <div className="relative">
                    <div className="bg-emerald-900/90 rounded-2xl p-2 px-3 border border-emerald-500/40 flex items-center gap-2.5 text-left shadow-sm">
                      <div className="w-8 h-8 rounded-full bg-amber-400 text-slate-950 font-black flex items-center justify-center text-xs flex-shrink-0 shadow-sm">
                        {activeCustomer.name.slice(0, 2).toUpperCase()}
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowAccountDropdown(prev => !prev)}
                        className="text-left select-none group"
                      >
                        <div className="text-[10px] text-amber-300 font-extrabold uppercase tracking-wider flex items-center gap-1">
                          <CheckCircle2 className="w-2.5 h-2.5 text-amber-400" />
                          Hello, {activeCustomer.name.split(' ')[0]}
                        </div>
                        <div className="text-xs font-black text-white leading-tight flex items-center gap-1">
                          <span>Account &amp; Details</span>
                          <ChevronDown className="w-3 h-3 text-emerald-300 group-hover:translate-y-0.5 transition" />
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={handleLogoutCustomer}
                        className="ml-1 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-rose-600/90 hover:bg-rose-600 text-white transition active:scale-95 border border-rose-400 shadow-sm"
                        title="Sign Out of Customer Account (Amazon style)"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Sign Out</span>
                      </button>
                    </div>

                  {/* Amazon-style Account Dropdown Flyout */}
                  {showAccountDropdown && (
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setShowAccountDropdown(false)}
                      />
                      <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 text-slate-800 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-10 h-10 rounded-full bg-emerald-600 text-white font-black flex items-center justify-center text-xs shadow-sm flex-shrink-0">
                              {activeCustomer.name.slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="text-[10px] text-emerald-700 font-extrabold uppercase flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Verified Customer
                              </div>
                              <div className="text-xs font-black text-slate-900 truncate">{activeCustomer.name}</div>
                              <div className="text-[11px] text-slate-500 font-medium">{activeCustomer.phone}</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowAccountDropdown(false)}
                            className="text-slate-400 hover:text-slate-600 p-1"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>

                        {activeCustomer.address && (
                          <div className="my-3 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-600 flex items-start gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                            <span className="line-clamp-2">{activeCustomer.address}</span>
                          </div>
                        )}

                        <div className="pt-2 border-t border-slate-100 space-y-2">
                          <button
                            type="button"
                            onClick={() => {
                              setShowAccountDropdown(false);
                              setIsMyOrdersOpen(true);
                            }}
                            className="w-full py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100/80 text-emerald-800 font-bold text-xs flex items-center justify-center gap-1.5 transition border border-emerald-200"
                          >
                            <PackageCheck className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Track My Orders</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleLogoutCustomer}
                            className="w-full py-2.5 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs flex items-center justify-center gap-2 border border-rose-200 transition active:scale-95 shadow-sm"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            <span>Sign Out of {activeCustomer.name.split(' ')[0]}&apos;s Account</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowAccountDropdown(false);
                              setShowAuthModal(true);
                            }}
                            className="w-full py-1.5 text-center text-[11px] font-semibold text-slate-500 hover:text-slate-800"
                          >
                            Switch to another account
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setShowAuthModal(true)}
                  className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs px-3 py-2 rounded-2xl shadow-md flex items-center gap-2 transition active:scale-95 border border-amber-300"
                >
                  <Lock className="w-4 h-4 text-slate-950" />
                  <div className="text-left leading-tight">
                    <div>Sign In / Register</div>
                    <div className="text-[9px] font-extrabold text-amber-900 uppercase tracking-tighter">Required to Buy</div>
                  </div>
                </button>
              )}

              <div className="flex items-center">
                <LanguageSelector />
              </div>

              <div className="hidden sm:flex bg-emerald-800/80 rounded-2xl p-2 px-3 text-center border border-emerald-600/50 flex-col items-center">
                <span className="text-[9px] text-emerald-200 uppercase font-bold tracking-wider">UPI Accepted</span>
                <span className="text-xs font-mono font-bold text-white">{shopkeeper.vpa}</span>
              </div>
            </div>
          </div>

          {/* Role-Aware Storefront Banner */}
          {isOwnStore ? (
            <div className="mt-3 bg-emerald-800/80 border border-emerald-500/60 rounded-xl px-3.5 py-2.5 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-emerald-100 shadow-inner">
              <span className="flex items-center gap-2 font-medium">
                <Store className="w-4 h-4 text-emerald-300 flex-shrink-0" />
                <span>
                  <strong>Store Owner Mode:</strong> You are viewing your live Customer Storefront for <strong>{shopkeeper.store_name}</strong> (Shop Code: <span className="font-mono text-amber-300 font-bold">{shopkeeper.shop_code || shopkeeper.shopkeeper_id}</span>).
                </span>
              </span>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setIsNavDrawerOpen(true)}
                  className="lg:hidden bg-emerald-900/90 hover:bg-emerald-900 text-emerald-200 text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 border border-emerald-600/50 transition"
                >
                  <Menu className="w-3.5 h-3.5" />
                  <span>POS Drawer</span>
                </button>
                <Link
                  href={`/demo?shop=${authenticatedShopkeeper?.shopkeeper_id || shopkeeper.shopkeeper_id}`}
                  className="bg-white hover:bg-emerald-50 text-emerald-950 text-xs font-black px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-sm transition active:scale-95"
                >
                  <ArrowLeft className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Back to POS Dashboard</span>
                </Link>
              </div>
            </div>
          ) : isVisitingOtherStore ? (
            <div className="mt-3 bg-amber-500/20 border border-amber-400/40 rounded-xl px-3.5 py-2 text-xs flex items-center justify-between text-amber-100">
              <span className="flex items-center gap-2 font-medium">
                <Store className="w-4 h-4 text-amber-300 flex-shrink-0" />
                <span>
                  Signed in as <strong>{authenticatedShopkeeper?.store_name}</strong> shopkeeper. You are browsing another store ({shopkeeper.store_name}). Customer account required to order here.
                </span>
              </span>
              <button
                onClick={() => setShowAuthModal(true)}
                className="bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black px-2.5 py-1 rounded-lg ml-2 flex-shrink-0"
              >
                Customer Sign In
              </button>
            </div>
          ) : !activeCustomer ? (
            <div className="mt-3 bg-amber-500/20 border border-amber-400/40 rounded-xl px-3.5 py-2 text-xs flex items-center justify-between text-amber-100">
              <span className="flex items-center gap-2 font-medium">
                <Lock className="w-3.5 h-3.5 text-amber-300 flex-shrink-0" />
                <span><strong>Policy:</strong> A LocoGro account is required to place orders at this Kirana store.</span>
              </span>
              <button
                onClick={() => setShowAuthModal(true)}
                className="bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black px-2.5 py-1 rounded-lg ml-2 flex-shrink-0"
              >
                Sign In Now
              </button>
            </div>
          ) : null}

          {/* Quick Notice */}
          <div className="mt-2.5 bg-emerald-800/40 rounded-xl px-3.5 py-2 text-xs flex items-center justify-between text-emerald-100 border border-emerald-600/30">
            <span className="flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-emerald-300" />
              {t.verifiedWhatsAppOrder} {shopkeeper.store_name}
            </span>
            <span className="font-semibold text-emerald-200">{t.fastDelivery}</span>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 -mt-3">
        {/* Instant Search Bar with Voice Ordering */}
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-2 flex items-center gap-2">
          <Search className="w-5 h-5 text-slate-400 ml-2 shrink-0" />
          <input
            type="text"
            placeholder={t.searchPlaceholder}
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full py-1.5 text-sm outline-none text-slate-900 placeholder:text-slate-400"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="p-1 hover:bg-slate-100 rounded-full text-slate-400">
              <X className="w-4 h-4" />
            </button>
          )}

          {/* Prominent Microphone Voice Shopping Button */}
          <button
            type="button"
            onClick={() => {
              setIsCustomerVoiceModalOpen(true);
              setCustomerVoiceError(null);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs shadow-sm transition shrink-0 cursor-pointer"
            title={t.voiceOrderDesc}
          >
            <Mic className="w-4 h-4" />
            <span className="hidden sm:inline">{t.voiceOrder}</span>
          </button>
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
              {translateCategory(cat, currentLang)}
            </button>
          ))}
        </div>

        {/* Product Catalog Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-2">
          {/* Skeleton Loaders */}
          {isLoadingStore && products.length === 0 && (
            <div className="col-span-full my-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm animate-pulse flex gap-3.5 items-center justify-between"
                >
                  <div className="w-20 h-20 bg-slate-200 rounded-xl flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-slate-200 rounded-md w-3/4" />
                    <div className="h-3 bg-slate-100 rounded-md w-1/2" />
                    <div className="h-5 bg-slate-200 rounded-md w-1/3 mt-1" />
                  </div>
                  <div className="w-20 h-9 bg-slate-100 rounded-xl" />
                </div>
              ))}
            </div>
          )}

          {storeError && (
            <div className="bg-rose-50 rounded-3xl border border-rose-200 p-8 sm:p-12 text-center space-y-3 col-span-full my-4 shadow-sm">
              <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center font-bold text-lg mx-auto">⚠️</div>
              <h3 className="text-base font-bold text-rose-900">
                {storeError}
              </h3>
              <p className="text-xs text-rose-700 max-w-sm mx-auto">
                Please check the store code or retry loading the catalog.
              </p>
              <div className="pt-2 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={handleRetryStoreLoad}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition shadow-sm flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Retry Loading</span>
                </button>
                <Link
                  href="/#find-shop"
                  className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-100 transition shadow-sm"
                >
                  Browse All Kirana Stores
                </Link>
                {authenticatedShopkeeper && (
                  <Link
                    href={`/demo?shop=${authenticatedShopkeeper.shopkeeper_id}`}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition shadow-sm flex items-center gap-1.5"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Back to POS Dashboard</span>
                  </Link>
                )}
              </div>
            </div>
          )}

          {!isLoadingStore && !storeError && filteredProducts.length === 0 && (
            <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-8 sm:p-12 text-center space-y-3 col-span-full my-4">
              <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-slate-800">
                {products.length === 0 ? 'Catalog is currently empty' : 'No items match your search'}
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {products.length === 0
                  ? isOwnStore
                    ? 'Your store catalog is currently empty. Upload a CSV spreadsheet or scan wholesale invoices in your POS to make products live.'
                    : `${shopkeeper.store_name} has not uploaded any products to their customer catalog yet.`
                  : 'Try selecting "All" or searching for a different item name.'}
              </p>
              {products.length === 0 && isOwnStore && (
                <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
                  <Link
                    href={`/demo?tab=ocr&shop=${authenticatedShopkeeper?.shopkeeper_id || shopkeeper.shopkeeper_id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Upload CSV Inventory in POS</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleSyncInventory}
                    disabled={isSyncingInventory}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition"
                  >
                    <RotateCcw className={`w-3.5 h-3.5 ${isSyncingInventory ? 'animate-spin' : ''}`} />
                    <span>Sync POS Inventory</span>
                  </button>
                </div>
              )}
              {products.length === 0 && !isOwnStore && (
                <div className="pt-2">
                  <Link
                    href="/#find-shop"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition"
                  >
                    <Store className="w-3.5 h-3.5" />
                    <span>Browse All Active Kirana Stores</span>
                  </Link>
                </div>
              )}
            </div>
          )}
          {filteredProducts.map(product => {
            const inCart = cart[product.sku_id]?.qty || 0;
            const isOutOfStock = product.stock_qty <= 0;

            return (
              <div
                key={product.sku_id}
                className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm hover:border-emerald-400 transition-all flex gap-3.5 items-center justify-between"
              >
                <div className="w-20 h-20 bg-slate-50 rounded-xl overflow-hidden relative flex-shrink-0 border border-slate-100 shadow-sm">
                  <img
                    src={resolveProductImage(product)}
                    alt={product.name}
                    className="w-full h-full object-cover transition-transform hover:scale-105 duration-200"
                    loading="lazy"
                  />
                  {isOutOfStock && (
                    <div className="absolute inset-0 bg-slate-950/70 text-amber-300 text-[10px] font-black flex items-center justify-center text-center p-1 uppercase">
                      Stock Out
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-semibold text-emerald-700 uppercase tracking-wide bg-emerald-50 px-1.5 py-0.5 rounded">
                      {translateCategory(product.category, currentLang)}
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
                        {t.save} ₹{product.mrp - product.selling_price}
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
                      {t.optionB}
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
                      {t.addToCart}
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
                <h2 className="font-bold text-base text-slate-900">{t.yourCart} ({totalItemCount})</h2>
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
                  <img
                    src={resolveProductImage(item.product)}
                    alt={item.product.name}
                    className="w-12 h-12 object-cover rounded-xl border border-slate-200 flex-shrink-0 shadow-sm"
                  />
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
                  {t.orderType}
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
                    {t.homeDelivery}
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
                    {t.counterPickup}
                  </button>
                </div>

                {/* Customer Account & Details Section */}
                {isOwnStore ? (
                  <div className="mt-4 p-4 rounded-2xl bg-emerald-50 border border-emerald-300 space-y-3">
                    <div className="flex items-start gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0">
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] font-black uppercase tracking-wider text-emerald-800">
                          Store Owner Mode
                        </div>
                        <h4 className="text-xs font-black text-emerald-950 mt-0.5 truncate">
                          {authenticatedShopkeeper?.store_name}
                        </h4>
                        <p className="text-[11px] text-emerald-800 mt-1 leading-relaxed">
                          You are viewing your own storefront in preview mode. You can test your WhatsApp order formatting or return to the POS terminal.
                        </p>
                      </div>
                    </div>
                    {deliveryType === 'DELIVERY' && (
                      <div className="pt-1">
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          Test Delivery Address
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Owner Test Address"
                          value={customerAddress}
                          onChange={e => setCustomerAddress(e.target.value)}
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600 bg-white"
                        />
                      </div>
                    )}
                    <div className="flex items-center gap-2 pt-1">
                      <Link
                        href="/demo"
                        className="flex-1 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs text-center shadow-sm transition"
                      >
                        Open POS Terminal &rarr;
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogoutShopkeeper}
                        className="py-2 px-3 rounded-xl bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 font-bold text-xs transition"
                      >
                        Sign Out
                      </button>
                    </div>
                  </div>
                ) : !activeCustomer ? (
                  <div className="mt-4 p-4 rounded-2xl bg-amber-50 border border-amber-300 space-y-3">
                    <div className="flex items-start gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center flex-shrink-0">
                        <Lock className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-black text-amber-950 uppercase tracking-wide">
                          {isVisitingOtherStore ? 'Customer Account Required to Buy' : 'LocoGro Account Mandatory'}
                        </h4>
                        <p className="text-[11px] text-amber-900 mt-0.5 leading-relaxed">
                          {isVisitingOtherStore
                            ? `You are signed in as shopkeeper for ${authenticatedShopkeeper?.store_name}. To purchase from ${shopkeeper.store_name}, please sign in with or create a customer account.`
                            : 'You must be signed in to your LocoGro customer account to purchase from this Kirana store.'}
                        </p>
                      </div>
                    </div>

                    {authError && (
                      <div className="p-2.5 rounded-xl bg-rose-100 border border-rose-300 text-rose-800 text-[11px] font-bold flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                          <span className="truncate">{authError}</span>
                        </div>
                        {authTab === 'register' && authError.includes('already exists') && (
                          <button
                            type="button"
                            onClick={() => { setAuthTab('login'); setAuthError(''); }}
                            className="underline text-[11px] font-black text-rose-950 whitespace-nowrap ml-2 flex-shrink-0"
                          >
                            Sign In Now &rarr;
                          </button>
                        )}
                        {(authError.toLowerCase().includes('pin') || authError.toLowerCase().includes('not found')) && authTab !== 'forgot_pin' && (
                          <button
                            type="button"
                            onClick={() => { setAuthTab('forgot_pin'); setAuthError(''); }}
                            className="underline text-[11px] font-black text-rose-950 whitespace-nowrap ml-2 flex-shrink-0"
                          >
                            Set PIN &rarr;
                          </button>
                        )}
                      </div>
                    )}

                    {authSuccess && (
                      <div className="p-2.5 rounded-xl bg-emerald-100 border border-emerald-300 text-emerald-800 text-[11px] font-bold flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>{authSuccess}</span>
                      </div>
                    )}

                    {/* Auth Mode Toggle */}
                    <div className="grid grid-cols-2 p-1 bg-amber-200/60 rounded-xl text-xs font-black">
                      <button
                        type="button"
                        onClick={() => { setAuthTab('login'); setAuthError(''); }}
                        className={`py-1.5 rounded-lg transition ${
                          authTab === 'login' || authTab === 'forgot_pin' ? 'bg-white text-slate-950 shadow-sm' : 'text-amber-900 hover:text-slate-900'
                        }`}
                      >
                        {authTab === 'forgot_pin' ? 'Set PIN & Sign In' : 'Sign In'}
                      </button>
                      <button
                        type="button"
                        onClick={() => { setAuthTab('register'); setAuthError(''); }}
                        className={`py-1.5 rounded-lg transition ${
                          authTab === 'register' ? 'bg-white text-slate-950 shadow-sm' : 'text-amber-900 hover:text-slate-900'
                        }`}
                      >
                        Create Account
                      </button>
                    </div>

                    {authTab === 'forgot_pin' ? (
                      <form onSubmit={handleResetCustomerPin} className="space-y-2 pt-1">
                        <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-[11px] font-medium leading-relaxed">
                          🔑 <strong>1-Tap PIN Sign In:</strong> Enter your mobile number and any 4-digit PIN. If it&apos;s your first time, your account is activated immediately!
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            WhatsApp Mobile Number *
                          </label>
                          <input
                            type="tel"
                            placeholder="10-digit number"
                            value={authPhone}
                            onChange={e => setAuthPhone(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600 bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Your Name (Optional)
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Pooja Sharma"
                            value={authName}
                            onChange={e => setAuthName(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600 bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            4-Digit Security PIN *
                          </label>
                          <input
                            type="password"
                            maxLength={6}
                            placeholder="e.g. 1234"
                            value={authPin}
                            onChange={e => setAuthPin(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600 bg-white"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={authLoading}
                          className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md transition flex items-center justify-center gap-1.5"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          {authLoading ? 'Signing In...' : 'Set PIN & Sign In'}
                        </button>
                        <div className="text-center pt-0.5">
                          <button
                            type="button"
                            onClick={() => { setAuthTab('login'); setAuthError(''); }}
                            className="text-[11px] font-bold text-slate-500 hover:text-slate-800"
                          >
                            &larr; Standard Sign In
                          </button>
                        </div>
                      </form>
                    ) : authTab === 'login' ? (
                      <form onSubmit={handleCustomerLogin} className="space-y-2 pt-1">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Mobile Number *
                          </label>
                          <input
                            type="tel"
                            placeholder="e.g. 9810556677 or 8692939033"
                            value={authPhone}
                            onChange={e => setAuthPhone(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600 bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            4-Digit Security PIN (Default: 1234)
                          </label>
                          <input
                            type="password"
                            maxLength={6}
                            placeholder="1234"
                            value={authPin}
                            onChange={e => setAuthPin(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600 bg-white"
                          />
                        </div>
                        <div className="flex justify-between items-center text-[10px] text-amber-900 pt-0.5">
                          <span>Demo PIN: 1234</span>
                          <button
                            type="button"
                            onClick={() => { setAuthTab('forgot_pin'); setAuthError(''); }}
                            className="font-bold underline text-amber-950"
                          >
                            Forgot PIN?
                          </button>
                        </div>
                        <button
                          type="submit"
                          disabled={authLoading}
                          className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md transition flex items-center justify-center gap-1.5"
                        >
                          {authLoading ? 'Verifying...' : 'Sign In to LocoGro'}
                        </button>
                      </form>
                    ) : (
                      <form onSubmit={handleCustomerRegister} className="space-y-2 pt-1">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Your Full Name *
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Pooja Sharma"
                            value={authName}
                            onChange={e => setAuthName(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600 bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            WhatsApp Mobile Number *
                          </label>
                          <input
                            type="tel"
                            placeholder="10-digit number"
                            value={authPhone}
                            onChange={e => setAuthPhone(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600 bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Delivery Address (House/Sector)
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Flat 204, Sector 14, Main Market"
                            value={authAddress}
                            onChange={e => setAuthAddress(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600 bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Choose 4-Digit Security PIN
                          </label>
                          <input
                            type="password"
                            maxLength={6}
                            placeholder="e.g. 1234"
                            value={authPin}
                            onChange={e => setAuthPin(e.target.value)}
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600 bg-white"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={authLoading}
                          className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md transition flex items-center justify-center gap-1.5"
                        >
                          {authLoading ? 'Creating Account...' : 'Create Account & Continue'}
                        </button>
                      </form>
                    )}
                  </div>
                ) : (
                  <div className="pt-2 space-y-3">
                    {/* Logged in customer badge */}
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between shadow-sm">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-emerald-600 text-white font-black flex items-center justify-center text-xs shadow-sm flex-shrink-0">
                          {activeCustomer.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[10px] text-emerald-800 font-extrabold uppercase tracking-wider flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            Verified Customer Account
                          </div>
                          <div className="text-xs font-black text-slate-900 truncate">
                            {activeCustomer.name} • {activeCustomer.phone}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button
                          type="button"
                          onClick={handleLogoutCustomer}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-rose-700 bg-white hover:bg-rose-50 border border-rose-200 shadow-sm transition active:scale-95"
                          title="Sign Out of Customer Account (Amazon style)"
                        >
                          <LogOut className="w-3.5 h-3.5 text-rose-600" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>

                    {/* Delivery / Pickup Choice */}
                    <div className="pt-1 space-y-2">
                      <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider">
                        Delivery Method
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

                      {deliveryType === 'DELIVERY' && (
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Delivery Address *
                          </label>
                          <input
                            type="text"
                            placeholder="Flat/House No., Street, Sector..."
                            value={customerAddress}
                            onChange={e => setCustomerAddress(e.target.value)}
                            className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                          />
                        </div>
                      )}
                    </div>

                    {/* Payment Mode Selector (0% Direct NPCI UPI & Cash) */}
                    <div className="pt-2 space-y-2 border-t border-slate-200">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-bold text-slate-900 uppercase tracking-wider">
                          Payment Mode
                        </label>
                        <span className="text-[10px] font-black text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">
                          ⚡ 0% Fee Direct UPI
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setPaymentMethod('UPI')}
                          className={`p-2.5 rounded-xl text-xs font-bold border text-left transition flex items-center gap-2 ${
                            paymentMethod === 'UPI'
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          <span className="text-base">📱</span>
                          <div className="min-w-0">
                            <div className="font-extrabold truncate">Direct UPI</div>
                            <div className={`text-[10px] truncate ${paymentMethod === 'UPI' ? 'text-emerald-100' : 'text-slate-500'}`}>
                              GPay / PhonePe
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => setPaymentMethod('COD')}
                          className={`p-2.5 rounded-xl text-xs font-bold border text-left transition flex items-center gap-2 ${
                            paymentMethod === 'COD'
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          <span className="text-base">💵</span>
                          <div className="min-w-0">
                            <div className="font-extrabold truncate">Cash / Counter</div>
                            <div className={`text-[10px] truncate ${paymentMethod === 'COD' ? 'text-emerald-100' : 'text-slate-500'}`}>
                              Pay at Door / Shop
                            </div>
                          </div>
                        </button>
                      </div>

                      {/* Direct UPI Box if UPI selected */}
                      {paymentMethod === 'UPI' && (
                        <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs text-slate-800 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-extrabold text-emerald-950 flex items-center gap-1.5">
                              <span>🏦</span> Shopkeeper UPI ID:
                            </span>
                            <span className="text-[10px] font-bold text-emerald-700 bg-white px-2 py-0.5 rounded-md border border-emerald-200 shadow-xs">
                              0% Fee • Instant Bank Pay
                            </span>
                          </div>

                          <div className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-slate-200 font-mono text-xs">
                            <span className="font-bold text-slate-900 truncate">
                              {shopkeeper.vpa || 'kirana.store@okaxis'}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(shopkeeper.vpa || 'kirana.store@okaxis');
                                setCopiedUpi(true);
                                showToast('Shopkeeper UPI ID copied to clipboard!');
                                setTimeout(() => setCopiedUpi(false), 2000);
                              }}
                              className="px-2 py-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition active:scale-95 shrink-0 ml-2"
                            >
                              {copiedUpi ? 'Copied! ✓' : 'Copy UPI'}
                            </button>
                          </div>

                          <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
                            <span>No payment gateway markup</span>
                            <a
                              href={`upi://pay?pa=${encodeURIComponent(shopkeeper.vpa || 'kirana.store@okaxis')}&pn=${encodeURIComponent(shopkeeper.store_name)}&am=${cartTotal.toFixed(2)}&cu=INR`}
                              className="font-bold text-emerald-700 hover:underline flex items-center gap-1"
                            >
                              <span>⚡ 1-Tap Pay via App</span>
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Checkout Action */}
            <div className="p-5 border-t border-slate-200 bg-slate-50 space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>{t.subtotal} ({totalItemCount})</span>
                <span className="font-semibold text-slate-900">₹{cartTotal.toFixed(2)}</span>
              </div>
              {totalSavings > 0 && (
                <div className="flex items-center justify-between text-xs text-emerald-700 font-semibold">
                  <span>Store Discount Savings</span>
                  <span>-₹{totalSavings.toFixed(2)}</span>
                </div>
              )}
              <div className="flex items-center justify-between text-sm font-black text-slate-900 pt-2 border-t border-slate-200">
                <span>{t.totalPayable}</span>
                <span className="text-base text-emerald-700">₹{cartTotal.toFixed(2)}</span>
              </div>

              <button
                type="button"
                onClick={handleSendOrderViaWhatsApp}
                disabled={isSubmittingOrder || cartItems.length === 0}
                className="w-full py-3.5 px-4 rounded-xl font-black text-sm flex items-center justify-center gap-2 shadow-lg transition bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/25 active:scale-[0.99] disabled:opacity-50 cursor-pointer"
              >
                {isSubmittingOrder ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>Saving Order to Store Queue...</span>
                  </>
                ) : (
                  <>
                    <MessageSquare className="w-4 h-4 fill-white" />
                    <span>
                      {isOwnStore
                        ? 'Test WhatsApp Order (Store Owner Preview)'
                        : `${t.orderViaWhatsApp} • ₹${cartTotal.toFixed(2)}`}
                    </span>
                  </>
                )}
              </button>

              <p className="text-[10px] text-center text-slate-500">
                {isOwnStore
                  ? 'Store Owner Preview: Tapping opens WhatsApp to preview order formatting for your store.'
                  : activeCustomer
                  ? `Ordering as ${activeCustomer.name} (${activeCustomer.phone}). Saves instantly to shop queue.`
                  : 'Your order is saved directly to the store queue and opens in WhatsApp.'}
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



      {/* Mandatory Customer Account Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-black">
                <Lock className="w-3.5 h-3.5 text-amber-700" />
                LocoGro Customer Account
              </div>
              <button
                onClick={() => { setShowAuthModal(false); setAuthError(''); setAuthSuccess(''); }}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mb-4">
              <h3 className="text-base font-black text-slate-900">
                {activeCustomer ? 'Your LocoGro Customer Account' : authTab === 'login' ? 'Sign In to Your Account' : 'Create Free LocoGro Account'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {activeCustomer
                  ? `Signed in as ${activeCustomer.name}. You can sign out or switch accounts below.`
                  : `A verified account is mandatory to purchase products from ${shopkeeper.store_name}.`}
              </p>
            </div>

            {activeCustomer && (
              <div className="mb-4 p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-emerald-600 text-white font-black flex items-center justify-center text-xs shadow-sm flex-shrink-0">
                    {activeCustomer.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] text-emerald-800 font-extrabold uppercase flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Active Session
                    </div>
                    <div className="text-xs font-black text-slate-900 truncate">{activeCustomer.name}</div>
                    <div className="text-[11px] text-slate-500 font-medium">{activeCustomer.phone}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogoutCustomer}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-rose-700 bg-white hover:bg-rose-50 border border-rose-200 shadow-sm transition active:scale-95 flex-shrink-0"
                  title="Sign Out of this Account (Amazon style)"
                >
                  <LogOut className="w-3.5 h-3.5 text-rose-600" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}

            {authError && (
              <div className="mb-3 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate">{authError}</span>
                </div>
                {authTab === 'register' && authError.includes('already exists') && (
                  <button
                    type="button"
                    onClick={() => { setAuthTab('login'); setAuthError(''); }}
                    className="underline text-xs font-black text-rose-950 whitespace-nowrap ml-2 flex-shrink-0"
                  >
                    Sign In Now &rarr;
                  </button>
                )}
              </div>
            )}

            {authSuccess && (
              <div className="mb-3 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{authSuccess}</span>
              </div>
            )}

            {/* Toggle Tabs */}
            <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-2xl mb-4 text-xs font-bold">
              <button
                type="button"
                onClick={() => { setAuthTab('login'); setAuthError(''); }}
                className={`py-2 rounded-xl transition ${authTab === 'login' || authTab === 'forgot_pin' ? 'bg-white text-slate-900 shadow-sm font-black' : 'text-slate-500 hover:text-slate-900'}`}
              >
                {authTab === 'forgot_pin' ? 'Set PIN & Sign In' : 'Sign In'}
              </button>
              <button
                type="button"
                onClick={() => { setAuthTab('register'); setAuthError(''); }}
                className={`py-2 rounded-xl transition ${authTab === 'register' ? 'bg-white text-slate-900 shadow-sm font-black' : 'text-slate-500 hover:text-slate-900'}`}
              >
                Register
              </button>
            </div>

            {authTab === 'forgot_pin' ? (
              <form onSubmit={handleResetCustomerPin} className="space-y-3">
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-900 text-xs font-medium">
                  🔑 <strong>1-Tap PIN Sign In:</strong> Enter your mobile number and any 4-digit PIN. If it&apos;s your first time, your account is activated immediately!
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    WhatsApp Mobile Number *
                  </label>
                  <input
                    type="tel"
                    placeholder="10-digit number (e.g. 9769621953)"
                    value={authPhone}
                    onChange={e => setAuthPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Your Name (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Pooja Sharma"
                    value={authName}
                    onChange={e => setAuthName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    4-Digit Security PIN *
                  </label>
                  <input
                    type="password"
                    maxLength={6}
                    placeholder="e.g. 1234"
                    value={authPin}
                    onChange={e => setAuthPin(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md transition flex items-center justify-center gap-1.5"
                >
                  <KeyRound className="w-4 h-4" />
                  {authLoading ? 'Signing In...' : 'Set PIN & Sign In'}
                </button>
                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => { setAuthTab('login'); setAuthError(''); }}
                    className="text-xs font-bold text-slate-500 hover:text-slate-800"
                  >
                    &larr; Standard Sign In
                  </button>
                </div>
              </form>
            ) : authTab === 'login' ? (
              <form onSubmit={handleCustomerLogin} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    WhatsApp Mobile Number *
                  </label>
                  <input
                    type="tel"
                    placeholder="10-digit number (e.g. 9810556677)"
                    value={authPhone}
                    onChange={e => setAuthPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    4-Digit Security PIN (Default: 1234)
                  </label>
                  <input
                    type="password"
                    maxLength={6}
                    placeholder="1234"
                    value={authPin}
                    onChange={e => setAuthPin(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                  />
                  <div className="flex justify-between items-center text-[11px] pt-1">
                    <span className="text-slate-400">Default PIN: 1234</span>
                    <button
                      type="button"
                      onClick={() => { setAuthTab('forgot_pin'); setAuthError(''); }}
                      className="font-bold text-emerald-700 hover:underline"
                    >
                      Forgot PIN? Reset PIN &rarr;
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md transition flex items-center justify-center gap-1.5"
                >
                  <LogIn className="w-4 h-4" />
                  {authLoading ? 'Verifying Account...' : 'Sign In & Continue Shopping'}
                </button>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-[11px] text-slate-600 space-y-0.5">
                  <div className="font-bold text-slate-700">Quick Demo Accounts:</div>
                  <div>• Durva: <code className="text-emerald-700 font-bold">8692939033</code> (PIN: 1234)</div>
                  <div>• Amit: <code className="text-emerald-700 font-bold">9810556677</code> (PIN: 1234)</div>
                </div>
              </form>
            ) : (
              <form onSubmit={handleCustomerRegister} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Ramesh Kumar"
                    value={authName}
                    onChange={e => setAuthName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    WhatsApp Mobile Number *
                  </label>
                  <input
                    type="tel"
                    placeholder="10-digit number"
                    value={authPhone}
                    onChange={e => setAuthPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Delivery Address
                  </label>
                  <input
                    type="text"
                    placeholder="Flat / House No., Sector, Market"
                    value={authAddress}
                    onChange={e => setAuthAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Set 4-Digit Security PIN *
                  </label>
                  <input
                    type="password"
                    maxLength={6}
                    placeholder="1234"
                    value={authPin}
                    onChange={e => setAuthPin(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md transition flex items-center justify-center gap-1.5"
                >
                  <UserPlus className="w-4 h-4" />
                  {authLoading ? 'Creating Account...' : 'Create Account & Continue'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Multi-store Cart Conflict Modal (Requirement 7) */}
      {switchStoreConflict && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
              <Store className="w-6 h-6" />
            </div>
            <div className="text-center">
              <h3 className="text-lg font-black text-slate-900">Switch Store &amp; Clear Cart?</h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                Your cart currently contains items from <strong>{switchStoreConflict.currentStoreName}</strong>.
                Each order can only be placed with one store at a time.
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Would you like to clear your current cart and start shopping from <strong>{switchStoreConflict.newStoreName}</strong>?
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSwitchStoreConflict(null)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100 transition"
              >
                Keep Current Cart
              </button>
              <button
                type="button"
                onClick={handleConfirmStoreSwitch}
                className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md transition active:scale-95"
              >
                Clear &amp; Add Item
              </button>
            </div>
          </div>
        </div>
      )}

      {/* My Orders Tracking Modal for Customers */}
      <MyOrdersModal
        isOpen={isMyOrdersOpen}
        onClose={() => setIsMyOrdersOpen(false)}
        customerPhone={activeCustomer?.phone || ''}
        customerName={activeCustomer?.name || 'Customer'}
      />

      {/* Change Shop Modal */}
      <ShopCodeLookupModal
        isOpen={isChangeShopModalOpen}
        onClose={() => setIsChangeShopModalOpen(false)}
      />

      {/* Customer Voice Assistant Modal */}
      {isCustomerVoiceModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[92vh] animate-scaleUp">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-gradient-to-r from-emerald-50 via-teal-50 to-white">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-600 text-white shadow-xs">
                    <Mic className="w-3 h-3" /> Voice Shopping
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-slate-100 text-slate-700 border border-slate-200">
                    {shopkeeper.store_name}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 mt-1">Speak Your Kirana Order</h3>
                <p className="text-[11px] text-slate-500">
                  Products &amp; prices are matched exclusively from <strong>{shopkeeper.store_name}</strong> inventory.
                </p>
              </div>

              <button
                type="button"
                onClick={handleCloseCustomerVoiceModal}
                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition"
                title="Close Voice Assistant"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
              {/* Mic Controls & Language Selector */}
              <div className="p-5 bg-gradient-to-br from-slate-50 to-emerald-50/50 rounded-2xl border border-slate-200 text-center space-y-4">
                {/* Language Switcher */}
                <div className="flex items-center justify-center gap-2">
                  <span className="text-[11px] font-bold text-slate-500">Language:</span>
                  <div className="inline-flex bg-white p-0.5 rounded-xl border border-slate-200 text-xs font-bold shadow-2xs">
                    <button
                      type="button"
                      onClick={() => setCustomerVoiceLang('en-IN')}
                      className={`px-2.5 py-1 rounded-lg transition ${
                        customerVoiceLang === 'en-IN' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      English
                    </button>
                    <button
                      type="button"
                      onClick={() => setCustomerVoiceLang('hi-IN')}
                      className={`px-2.5 py-1 rounded-lg transition ${
                        customerVoiceLang === 'hi-IN' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      हिंदी / Hinglish
                    </button>
                  </div>
                </div>

                {/* Big Animated Mic Button */}
                <div className="relative flex justify-center py-2">
                  {customerVoiceStatus === 'listening' && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="w-28 h-28 rounded-full bg-rose-500/20 animate-ping" />
                      <div className="w-36 h-36 rounded-full bg-rose-500/10 animate-pulse" />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleToggleCustomerVoiceListening}
                    className={`w-20 h-20 rounded-full flex flex-col items-center justify-center mx-auto transition-all cursor-pointer relative z-10 shadow-lg ${
                      customerVoiceStatus === 'listening'
                        ? 'bg-rose-600 hover:bg-rose-700 text-white scale-105 animate-pulse shadow-rose-500/40 ring-4 ring-rose-200'
                        : customerVoiceStatus === 'processing'
                        ? 'bg-amber-500 text-white shadow-amber-500/30'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white hover:scale-105 active:scale-95 shadow-emerald-600/30 ring-4 ring-emerald-100'
                    }`}
                    title={customerVoiceStatus === 'listening' ? 'Tap to Stop Listening' : 'Tap to Start Speaking'}
                  >
                    {customerVoiceStatus === 'listening' ? (
                      <>
                        <Mic className="w-8 h-8 animate-bounce" />
                        <span className="text-[9px] font-black uppercase mt-0.5 tracking-wider">Listening</span>
                      </>
                    ) : customerVoiceStatus === 'processing' ? (
                      <>
                        <Loader2 className="w-8 h-8 animate-spin" />
                        <span className="text-[9px] font-black uppercase mt-0.5 tracking-wider">Matching</span>
                      </>
                    ) : (
                      <>
                        <Mic className="w-8 h-8" />
                        <span className="text-[9px] font-black uppercase mt-0.5 tracking-wider">Tap Mic</span>
                      </>
                    )}
                  </button>
                </div>

                <div>
                  <h4 className="text-sm font-black text-slate-900">
                    {customerVoiceStatus === 'listening' ? (
                      <span className="text-rose-600 flex items-center justify-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
                        Listening to your microphone... Speak clearly!
                      </span>
                    ) : customerVoiceStatus === 'processing' ? (
                      <span className="text-amber-600">Matching product with {shopkeeper.store_name}...</span>
                    ) : (
                      'Tap the microphone to speak'
                    )}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Say: &quot;Add 2 kg sugar&quot; • &quot;Ek kilo atta add karo&quot; • &quot;Mujhe do packet Maggi chahiye&quot;
                  </p>
                </div>

                {/* Auto confirm toggle */}
                <div className="flex items-center justify-center gap-2 pt-1 border-t border-slate-200/60">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-600">
                    <input
                      type="checkbox"
                      checked={customerAutoConfirm}
                      onChange={e => setCustomerAutoConfirm(e.target.checked)}
                      className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 border-slate-300"
                    />
                    <span>Auto-add unambiguous products immediately</span>
                  </label>
                </div>
              </div>

              {/* Error / Notice Helper */}
              {customerVoiceError && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2">
                    <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <p className="font-bold">Voice Assistant Helper</p>
                      <p>{customerVoiceError}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomerVoiceError(null);
                      handleProcessCustomerVoice("Add 2 kg sugar to my cart");
                    }}
                    className="px-2.5 py-1 rounded-xl bg-amber-200 hover:bg-amber-300 text-amber-950 font-bold text-[11px] shrink-0 transition"
                  >
                    Try Sample
                  </button>
                </div>
              )}

              {/* Spoken Transcript Area */}
              {(customerVoiceInterim || customerVoiceTranscript) && (
                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-left space-y-1.5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Recognized Audio Speech
                  </span>
                  {customerVoiceInterim && (
                    <p className="text-xs text-slate-500 italic">&quot;{customerVoiceInterim}...&quot;</p>
                  )}
                  {customerVoiceTranscript && (
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="flex-1">&quot;{customerVoiceTranscript}&quot;</span>
                    </div>
                  )}
                </div>
              )}

              {/* Extracted Product Match Results */}
              {customerVoiceResult && customerVoiceResult.items.length > 0 && (
                <div className="space-y-3 pt-1">
                  <h5 className="text-xs font-black text-slate-700 uppercase tracking-wider">
                    Matched Items ({customerVoiceResult.items.length})
                  </h5>

                  <div className="space-y-2">
                    {customerVoiceResult.items.map((item, idx) => {
                      if (item.isNotFound || !item.matchedProduct) {
                        return (
                          <div key={idx} className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-start gap-2">
                            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                            <div>
                              <p className="font-bold text-slate-800">&quot;{item.productQuery}&quot; not found</p>
                              <p className="text-[11px] text-slate-500">
                                This item is currently unavailable at {shopkeeper.store_name}. We do not substitute from other shops.
                              </p>
                            </div>
                          </div>
                        );
                      }

                      if (item.isAmbiguous && item.candidates.length > 1) {
                        return (
                          <div key={idx} className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 space-y-2.5">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                              <span>Multiple items match &quot;{item.productQuery}&quot;. Tap your choice:</span>
                            </div>
                            <div className="grid grid-cols-1 gap-1.5">
                              {item.candidates.map(cand => (
                                <button
                                  key={cand.sku_id}
                                  type="button"
                                  onClick={() => handleResolveCustomerVoiceCandidate(item, cand)}
                                  className="p-2.5 bg-white hover:bg-emerald-50 border border-amber-200 hover:border-emerald-300 rounded-xl text-left flex items-center justify-between text-xs transition group shadow-2xs"
                                >
                                  <div>
                                    <span className="font-bold text-slate-900 group-hover:text-emerald-800 block truncate">
                                      {cand.name}
                                    </span>
                                    <span className="text-[11px] text-slate-400">
                                      {cand.pack_size} • ₹{cand.selling_price}
                                    </span>
                                  </div>
                                  <span className="text-xs font-black text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg group-hover:bg-emerald-600 group-hover:text-white transition">
                                    + Add {item.quantity}
                                  </span>
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      }

                      // Unambiguous item match
                      const prod = item.matchedProduct;
                      const lineTotal = (prod.selling_price * item.quantity).toFixed(2);
                      const inCartQty = cart[prod.sku_id]?.qty || 0;

                      return (
                        <div key={idx} className="p-3 rounded-2xl bg-white border border-slate-200 shadow-2xs flex items-center justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-black text-slate-900 truncate">{prod.name}</p>
                            <p className="text-[11px] text-slate-500">
                              ₹{prod.selling_price} each • {prod.pack_size} • Qty requested: <strong>{item.quantity}</strong>
                            </p>
                            {inCartQty > 0 && (
                              <span className="inline-block text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded mt-0.5">
                                Already in cart: {inCartQty}
                              </span>
                            )}
                          </div>

                          <div className="text-right shrink-0 space-y-1">
                            <p className="text-xs font-black text-slate-900">₹{lineTotal}</p>
                            <button
                              type="button"
                              onClick={() => handleConfirmSingleVoiceItem(item)}
                              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold text-xs shadow-xs transition flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add to Cart</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Sample Voice Quick Test Chips */}
              <div className="space-y-1.5 pt-2 border-t border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Quick Voice Test Examples
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleProcessCustomerVoice("Add 2 kg sugar to my cart")}
                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 text-[11px] font-medium border border-slate-200 transition"
                  >
                    &quot;Add 2 kg sugar&quot;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleProcessCustomerVoice("Ek kilo atta add karo")}
                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 text-[11px] font-medium border border-slate-200 transition"
                  >
                    &quot;Ek kilo atta add karo&quot;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleProcessCustomerVoice("Mujhe do packet Maggi chahiye")}
                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 text-[11px] font-medium border border-slate-200 transition"
                  >
                    &quot;Mujhe 2 Maggi chahiye&quot;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleProcessCustomerVoice("Add one litre oil and one packet biscuits")}
                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 text-[11px] font-medium border border-slate-200 transition"
                  >
                    &quot;Add 1L oil and 1 biscuits&quot;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleProcessCustomerVoice("Remove sugar from my cart")}
                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 text-[11px] font-medium border border-slate-200 transition"
                  >
                    &quot;Remove sugar&quot;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleProcessCustomerVoice("Show my cart total")}
                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-medium border border-slate-200 transition"
                  >
                    &quot;Show cart total&quot;
                  </button>
                </div>
              </div>
            </div>

            {/* Modal Footer with Live Cart Summary */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-500 block">Current Cart Total</span>
                <span className="text-sm font-black text-slate-900">
                  {totalItemCount} item(s) • <span className="text-emerald-700 font-black">₹{cartTotal.toFixed(2)}</span>
                </span>
              </div>

              <button
                type="button"
                onClick={handleCloseCustomerVoiceModal}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs transition"
              >
                Close &amp; View Store
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Sign-in / Sign-out Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 max-w-sm bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-2.5 animate-in slide-in-from-bottom-3 duration-200">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse flex-shrink-0" />
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

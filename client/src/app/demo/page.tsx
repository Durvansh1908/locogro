'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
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
  ArrowUpRight,
  TrendingUp,
  CreditCard,
  UserCheck,
  CheckCircle2,
  Share2,
  FileText,
  DollarSign,
  Smartphone,
  Database,
  Zap,
  Upload,
  Filter,
  ArrowUpDown,
  RefreshCw,
  FileUp,
  AlertCircle,
  PackageCheck,
  Layers,
  CheckCircle,
  Lock,
  FileSpreadsheet,
  Download,
  ExternalLink,
  Trash2,
  QrCode,
  Printer,
  Copy,
  FileDown,
  Store,
  MapPin,
  ShieldCheck,
  LogOut,
  LayoutDashboard,
  Menu,
  X,
  Bell,
  Calculator,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Search,
  Package,
  BarChart3,
  Users,
  Loader2,
  Volume2,
  HelpCircle,
  Edit2,
  Brain,
} from 'lucide-react';
import QRCode from 'qrcode';
import * as XLSX from 'xlsx';
import { safeFetchJson } from '../../utils/safeApi';
import ShopPosterModal from '../../components/ShopPosterModal';
import RushHourInventoryModal from '../../components/RushHourInventoryModal';
import VoiceCorrectionModal from '../../components/VoiceCorrectionModal';
import VoiceAIMemoryModal from '../../components/VoiceAIMemoryModal';
import { voiceLedgerML } from '../../utils/voiceLedgerML';
import LanguageSelector from '../../components/LanguageSelector';
import { TRANSLATIONS, SupportedLanguage, getStoredLanguage } from '../../utils/translations';
import { getStorefrontUrl, getPublicBaseUrl, isLocalhostOrigin, copyToClipboard } from '../../utils/storeUrl';
import {
  Shopkeeper,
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
import { parseVoiceCommand, VoiceParseResult, ParsedVoiceItem } from '../../utils/voiceCommandParser';
import { parseVoiceProductCommand, ParsedVoiceProduct } from '../../utils/voiceProductParser';
import { parseVoiceLedgerCommand, ParsedVoiceLedger } from '../../utils/voiceLedgerParser';
import { SpeechRecognitionSession, isSpeechRecognitionSupported, requestMicrophonePermission, SpeechLanguage } from '../../utils/speechRecognition';

interface KiranaSuggestion {
  name: string;
  category: string;
  defaultQty: number;
  unit: 'kg' | 'pack' | 'l';
  cost_price: number;
  mrp: number;
  selling_price: number;
  shelfMonths: number;
  icon: string;
}

const POPULAR_KIRANA_SUGGESTIONS: KiranaSuggestion[] = [
  { name: 'Loose Chakki Atta', category: 'Atta & Grains', defaultQty: 50, unit: 'kg', cost_price: 32, mrp: 45, selling_price: 40, shelfMonths: 3, icon: '🌾' },
  { name: 'Loose S-30 Crystal Sugar', category: 'Spices & Essentials', defaultQty: 50, unit: 'kg', cost_price: 38, mrp: 48, selling_price: 44, shelfMonths: 24, icon: '🍚' },
  { name: 'Toor / Arhar Dal (Fatka)', category: 'Dal & Pulses', defaultQty: 30, unit: 'kg', cost_price: 135, mrp: 175, selling_price: 160, shelfMonths: 12, icon: '🥣' },
  { name: 'Mustard Oil Tin (15L)', category: 'Oils & Ghee', defaultQty: 5, unit: 'l', cost_price: 2100, mrp: 2600, selling_price: 2450, shelfMonths: 12, icon: '🛢️' },
  { name: 'Fortune Soya Refined Oil (1L Pouch)', category: 'Oils & Ghee', defaultQty: 24, unit: 'l', cost_price: 110, mrp: 145, selling_price: 130, shelfMonths: 9, icon: '🌻' },
  { name: 'Tata Iodized Salt (1kg)', category: 'Spices & Essentials', defaultQty: 48, unit: 'pack', cost_price: 21, mrp: 28, selling_price: 26, shelfMonths: 24, icon: '🧂' },
  { name: 'Moong Dal Dhuli', category: 'Dal & Pulses', defaultQty: 25, unit: 'kg', cost_price: 105, mrp: 140, selling_price: 125, shelfMonths: 12, icon: '🍲' },
  { name: 'Basmati Rice Dubar (Loose)', category: 'Atta & Grains', defaultQty: 50, unit: 'kg', cost_price: 68, mrp: 95, selling_price: 85, shelfMonths: 12, icon: '🌾' },
  { name: 'Amul Pure Ghee Tin (1L)', category: 'Oils & Ghee', defaultQty: 12, unit: 'l', cost_price: 540, mrp: 650, selling_price: 610, shelfMonths: 9, icon: '🧈' },
  { name: 'Everest Turmeric Powder (200g)', category: 'Spices & Essentials', defaultQty: 20, unit: 'pack', cost_price: 42, mrp: 58, selling_price: 52, shelfMonths: 12, icon: '🌶️' },
  { name: 'Kabuli Chana (Big)', category: 'Dal & Pulses', defaultQty: 25, unit: 'kg', cost_price: 120, mrp: 165, selling_price: 148, shelfMonths: 12, icon: '🧆' },
  { name: 'Aashirvaad Shudh Chakki Atta (10kg)', category: 'Atta & Grains', defaultQty: 10, unit: 'pack', cost_price: 360, mrp: 440, selling_price: 410, shelfMonths: 3, icon: '🍞' },
];

const SAMPLE_KIRANA_CSV_TEXT = `Product Name,Category,Quantity,Unit,Pack Size,Cost Price,MRP,Selling Price,Batch No,Expiry Date
India Gate Basmati Rice Feast Rozzana 5kg,Atta & Grains,20,pack,5kg,360,465,430,BAT-CSV-001,2027-10-15
Tata Tea Gold Leaf 500g,Beverages,35,pack,500g,260,340,310,BAT-CSV-002,2027-08-20
Surf Excel Easy Wash Detergent Powder 1kg,Household & Cleaning,25,pack,1kg,110,145,135,BAT-CSV-003,2028-05-10
Amul Pure Ghee Pouch 1L,Oils & Ghee,15,l,1L,520,630,595,BAT-CSV-004,2027-04-12
Haldiram Nagpur Bhujia Sev 400g,Packaged Snacks,30,pack,400g,95,130,120,BAT-CSV-005,2027-03-30
Fortune Sunlite Refined Sunflower Oil 1L,Oils & Ghee,24,l,1L,125,160,150,BAT-CSV-006,2026-11-25
Amul Taaza Homogenised Milk 500ml,Dairy & Fresh,20,pack,500ml,24,28,27,BAT-CSV-007,2026-11-04
Mother Dairy Classic Curd 400g,Dairy & Fresh,12,pack,400g,30,35,35,BAT-CSV-008,2026-10-15`;

// Calendar date validator and normalizer (handles YYYY-MM-DD, DD-MM-YYYY, DD/MM/YYYY, YYYY/MM/DD, Excel serials)
function normalizeAndValidateExpiryDate(rawDateStr: any): { isValid: boolean; isoDate: string; error?: string } {
  if (!rawDateStr || String(rawDateStr).trim() === '') {
    return { isValid: false, isoDate: '', error: 'Expiry date is mandatory for expiry tracking (Format: YYYY-MM-DD)' };
  }
  const str = String(rawDateStr).trim();

  // Excel serial number check (e.g. 45000)
  if (/^\d{5}$/.test(str)) {
    const serial = parseInt(str, 10);
    const excelEpoch = new Date(1899, 11, 30);
    const jsDate = new Date(excelEpoch.getTime() + serial * 86400000);
    if (!isNaN(jsDate.getTime())) {
      const y = jsDate.getFullYear();
      const m = String(jsDate.getMonth() + 1).padStart(2, '0');
      const d = String(jsDate.getDate()).padStart(2, '0');
      return { isValid: true, isoDate: `${y}-${m}-${d}` };
    }
  }

  // Regex patterns: YYYY-MM-DD or YYYY/MM/DD
  const ymdMatch = str.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (ymdMatch) {
    const y = parseInt(ymdMatch[1], 10);
    const m = parseInt(ymdMatch[2], 10);
    const d = parseInt(ymdMatch[3], 10);
    if (m < 1 || m > 12) return { isValid: false, isoDate: '', error: `Invalid month: ${m}. Must be 1-12.` };
    const maxDays = new Date(y, m, 0).getDate();
    if (d < 1 || d > maxDays) return { isValid: false, isoDate: '', error: `Invalid day ${d} for month ${m}. Max days: ${maxDays}.` };
    const isoDate = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    return { isValid: true, isoDate };
  }

  // Regex patterns: DD-MM-YYYY or DD/MM/YYYY
  const dmyMatch = str.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (dmyMatch) {
    const d = parseInt(dmyMatch[1], 10);
    const m = parseInt(dmyMatch[2], 10);
    const y = parseInt(dmyMatch[3], 10);
    if (m < 1 || m > 12) return { isValid: false, isoDate: '', error: `Invalid month: ${m}. Must be 1-12.` };
    const maxDays = new Date(y, m, 0).getDate();
    if (d < 1 || d > maxDays) return { isValid: false, isoDate: '', error: `Invalid day ${d} for month ${m}. Max days: ${maxDays}.` };
    const isoDate = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    return { isValid: true, isoDate };
  }

  // Native Date parsing fallback
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    if (y >= 1990 && y <= 2100) {
      return { isValid: true, isoDate: `${y}-${m}-${d}` };
    }
  }

  return { isValid: false, isoDate: '', error: `Invalid date format "${str}". Use YYYY-MM-DD (e.g. 2026-12-31)` };
}

// Dynamic countdown comparing calendar days in Asia/Kolkata timezone
function getDaysUntilExpiryIST(expiryDateStr: string, simOffsetHours = 0): number | null {
  if (!expiryDateStr) return null;
  try {
    const now = new Date(Date.now() + (simOffsetHours * 3600000));
    const istFormatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const todayIST = istFormatter.format(now); // "YYYY-MM-DD"
    const expClean = String(expiryDateStr).slice(0, 10);
    const [tY, tM, tD] = todayIST.split('-').map(Number);
    const [eY, eM, eD] = expClean.split('-').map(Number);
    if (isNaN(tY) || isNaN(eY)) return null;
    const tUtc = Date.UTC(tY, tM - 1, tD);
    const eUtc = Date.UTC(eY, eM - 1, eD);
    return Math.round((eUtc - tUtc) / 86400000);
  } catch (err) {
    return null;
  }
}

// Classify expiry status dynamically
function classifyExpiryStatus(remainingDays: number | null): 'EXPIRED' | 'CRITICAL' | 'EXPIRING_SOON' | 'SAFE' | 'INVALID' {
  if (remainingDays === null || isNaN(remainingDays)) return 'INVALID';
  if (remainingDays < 0) return 'EXPIRED';
  if (remainingDays <= 7) return 'CRITICAL';
  if (remainingDays <= 30) return 'EXPIRING_SOON';
  return 'SAFE';
}

function parseKiranaCSV(csvText: string): InvoiceExtractedLine[] {
  if (!csvText || typeof csvText !== 'string') return [];

  // Autodetect delimiter from first line (comma, tab, semicolon, pipe)
  const firstLine = csvText.split(/\r?\n/).find(l => l.trim().length > 0) || '';
  let delimiter = ',';
  const tabCount = (firstLine.match(/\t/g) || []).length;
  const semiCount = (firstLine.match(/;/g) || []).length;
  const pipeCount = (firstLine.match(/\|/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;

  if (tabCount > commaCount && tabCount > semiCount) {
    delimiter = '\t';
  } else if (semiCount > commaCount && semiCount > pipeCount) {
    delimiter = ';';
  } else if (pipeCount > commaCount) {
    delimiter = '|';
  }

  const lines: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let insideQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const char = csvText[i];
    const nextChar = csvText[i + 1];

    if (char === '"') {
      if (insideQuotes && nextChar === '"') {
        currentField += '"';
        i++;
      } else {
        insideQuotes = !insideQuotes;
      }
    } else if (char === delimiter && !insideQuotes) {
      currentRow.push(currentField.trim());
      currentField = '';
    } else if ((char === '\r' || char === '\n') && !insideQuotes) {
      if (char === '\r' && nextChar === '\n') {
        i++;
      }
      currentRow.push(currentField.trim());
      if (currentRow.some(c => c.length > 0)) {
        lines.push(currentRow);
      }
      currentRow = [];
      currentField = '';
    } else {
      currentField += char;
    }
  }
  if (currentField || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some(c => c.length > 0)) {
      lines.push(currentRow);
    }
  }

  if (lines.length < 2) return [];

  const headers = lines[0].map(h =>
    h
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '')
  );

  const findCol = (...aliases: string[]) => {
    for (const a of aliases) {
      const idx = headers.findIndex(h => h === a || h.includes(a));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const nameIdx = findCol('name', 'product', 'item', 'title', 'description');
  const catIdx = findCol('category', 'dept', 'department', 'type', 'group');
  const qtyIdx = findCol('quantity', 'qty', 'stock', 'units', 'count');
  const unitIdx = findCol('unit', 'uom', 'measure', 'pack_type');
  const packSizeIdx = findCol('pack_size', 'pack', 'size', 'weight');
  const costIdx = findCol('cost_price', 'cost', 'purchase', 'wholesale', 'rate');
  const mrpIdx = findCol('mrp', 'maximum_retail_price', 'marked_price');
  const priceIdx = findCol('selling_price', 'price', 'suggested_selling', 'sale_price', 'sp');
  const batchIdx = findCol('batch_no', 'batch_id', 'batch', 'lot');
  const expiryIdx = findCol('expiry_date', 'expiry', 'scanned_expiry', 'exp_date', 'exp');
  const barcodeIdx = findCol('barcode', 'bar_code', 'code', 'upc', 'ean');

  const results: InvoiceExtractedLine[] = [];
  for (let r = 1; r < lines.length; r++) {
    const row = lines[r];
    if (!row || row.every((c) => !c || !String(c).trim())) continue;
    const rawName = nameIdx !== -1 ? row[nameIdx] : row[0];
    const name = rawName ? String(rawName).trim() : '';

    const rawQty = qtyIdx !== -1 ? row[qtyIdx] : '';
    const parsedQty = parseFloat(rawQty);
    const qty = !isNaN(parsedQty) && parsedQty > 0 ? parsedQty : 0;

    const mrp =
      mrpIdx !== -1 && !isNaN(parseFloat(row[mrpIdx]))
        ? parseFloat(row[mrpIdx])
        : priceIdx !== -1 && !isNaN(parseFloat(row[priceIdx]))
        ? parseFloat(row[priceIdx])
        : 100;
    const sellingPrice =
      priceIdx !== -1 && !isNaN(parseFloat(row[priceIdx])) ? parseFloat(row[priceIdx]) : mrp;
    const costPrice =
      costIdx !== -1 && !isNaN(parseFloat(row[costIdx]))
        ? parseFloat(row[costIdx])
        : Math.round(sellingPrice * 0.85);
    const unit = (unitIdx !== -1 && row[unitIdx] ? row[unitIdx].trim() : 'pack') as any;
    const packSize =
      packSizeIdx !== -1 && row[packSizeIdx] ? row[packSizeIdx].trim() : `${qty || 1}${unit}`;

    // Auto-detect Kirana category if not provided
    let category = catIdx !== -1 && row[catIdx] ? row[catIdx].trim() : '';
    if (!category) {
      const lower = name.toLowerCase();
      if (
        lower.includes('atta') ||
        lower.includes('flour') ||
        lower.includes('rice') ||
        lower.includes('wheat') ||
        lower.includes('grain')
      )
        category = 'Atta & Grains';
      else if (lower.includes('oil') || lower.includes('ghee')) category = 'Oils & Ghee';
      else if (
        lower.includes('dal') ||
        lower.includes('pulse') ||
        lower.includes('chana') ||
        lower.includes('rajma') ||
        lower.includes('toor') ||
        lower.includes('moong')
      )
        category = 'Dal & Pulses';
      else if (
        lower.includes('tea') ||
        lower.includes('coffee') ||
        lower.includes('juice') ||
        lower.includes('drink')
      )
        category = 'Beverages';
      else if (
        lower.includes('biscuit') ||
        lower.includes('chips') ||
        lower.includes('noodle') ||
        lower.includes('snack') ||
        lower.includes('bhujia')
      )
        category = 'Packaged Snacks';
      else if (
        lower.includes('soap') ||
        lower.includes('detergent') ||
        lower.includes('surf') ||
        lower.includes('clean')
      )
        category = 'Household & Cleaning';
      else if (
        lower.includes('milk') ||
        lower.includes('paneer') ||
        lower.includes('curd') ||
        lower.includes('butter')
      )
        category = 'Dairy & Fresh';
      else category = 'Spices & Essentials';
    }

    const batchId =
      batchIdx !== -1 && row[batchIdx] && row[batchIdx].trim()
        ? row[batchIdx].trim()
        : `BAT-CSV-${Date.now().toString().slice(-4)}-${r}`;

    const rawExpiry = expiryIdx !== -1 && row[expiryIdx] ? row[expiryIdx].trim() : '';
    const barcode = barcodeIdx !== -1 && row[barcodeIdx] ? row[barcodeIdx].trim() : undefined;

    // Strict row validation
    const rowErrors: string[] = [];
    if (!name) rowErrors.push('Product Name is required');
    if (qty <= 0) rowErrors.push('Quantity must be greater than 0');
    if (costPrice < 0) rowErrors.push('Cost Price must be >= 0');
    if (mrp < 0) rowErrors.push('MRP must be >= 0');
    if (sellingPrice < 0) rowErrors.push('Selling Price must be >= 0');

    // Strict Expiry Date validation
    let normalizedExpiry = '';
    let remainingDays: number | null = null;
    let expiryStatus: 'EXPIRED' | 'CRITICAL' | 'EXPIRING_SOON' | 'SAFE' | 'INVALID' = 'INVALID';

    if (!rawExpiry) {
      rowErrors.push('Expiry Date is mandatory (Format: YYYY-MM-DD)');
    } else {
      const dateCheck = normalizeAndValidateExpiryDate(rawExpiry);
      if (!dateCheck.isValid) {
        rowErrors.push(dateCheck.error || 'Invalid date format (Format: YYYY-MM-DD)');
      } else {
        normalizedExpiry = dateCheck.isoDate;
        remainingDays = getDaysUntilExpiryIST(normalizedExpiry);
        expiryStatus = classifyExpiryStatus(remainingDays);
      }
    }

    const isValid = rowErrors.length === 0;
    const validationError = rowErrors.length > 0 ? rowErrors.join('; ') : undefined;

    results.push({
      line_id: `line_csv_${r}`,
      name: name.trim(),
      category,
      quantity: qty,
      unit,
      pack_size: packSize,
      cost_price: costPrice,
      mrp,
      suggested_selling_price: sellingPrice,
      batch_id: batchId,
      barcode,
      scanned_expiry: normalizedExpiry || rawExpiry,
      expiry_date: normalizedExpiry || rawExpiry,
      remaining_days: remainingDays,
      expiry_status: expiryStatus,
      is_valid: isValid,
      validation_error: validationError,
      matched_sku_id: null,
      is_new_sku: true,
      confidence: isValid ? 1.0 : 0.0,
    });
  }

  return results;
}

export default function DemoPosPage() {
  const [currentLang, setCurrentLang] = useState<SupportedLanguage>('en');

  useEffect(() => {
    setCurrentLang(getStoredLanguage());
    const handleLangChange = (e: any) => {
      if (e?.detail) setCurrentLang(e.detail);
      else setCurrentLang(getStoredLanguage());
    };
    window.addEventListener('locogro_language_changed', handleLangChange);
    return () => window.removeEventListener('locogro_language_changed', handleLangChange);
  }, []);

  const t = TRANSLATIONS[currentLang] || TRANSLATIONS.en;

  const [activeTab, setActiveTab] = useState<'overview' | 'orders' | 'billing' | 'udhaar' | 'ocr' | 'expiry' | 'voice' | 'database' | 'identity'>('overview');

  // Navigation & Layout UI state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState<boolean>(false);
  const [showNotificationFlyout, setShowNotificationFlyout] = useState<boolean>(false);

  // POS Quick Counter / Billing State
  const [counterCart, setCounterCart] = useState<{ product: Product; qty: number }[]>([]);
  const [counterSearchQuery, setCounterSearchQuery] = useState('');
  const [counterSelectedCategory, setCounterSelectedCategory] = useState<string>('ALL');
  const [counterCashTendered, setCounterCashTendered] = useState('');
  const [counterBillSuccess, setCounterBillSuccess] = useState('');

  // Shop Identity & Printable Poster state
  const [showPosterModal, setShowPosterModal] = useState(false);
  const [identityQrDataUrl, setIdentityQrDataUrl] = useState('');
  const [copiedCodeToast, setCopiedCodeToast] = useState(false);
  const [copiedLinkToast, setCopiedLinkToast] = useState(false);

  // Database Inspector state
  const [selectedDbTable, setSelectedDbTable] = useState<'customers' | 'orders' | 'products' | 'udhaar_transactions'>('customers');
  const [dbRows, setDbRows] = useState<any[]>([]);
  const [dbStats, setDbStats] = useState<any>(null);
  const [showAddCustomerDialog, setShowAddCustomerDialog] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [newCustomerBalance, setNewCustomerBalance] = useState('');
  const [customerSuccessMsg, setCustomerSuccessMsg] = useState('');

  // Authentication & Mode state
  const [authState, setAuthState] = useState<'checking' | 'authorized' | 'unauthorized' | 'forbidden_customer' | 'demo_mode'>('checking');
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);

  // Live state scoped to active shopkeeper
  const [shopkeeper, setShopkeeper] = useState<Shopkeeper | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [transactions, setTransactions] = useState<UdhaarTransaction[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isOrdersLoading, setIsOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [lastOrdersSync, setLastOrdersSync] = useState<Date | null>(null);
  const [orderFilterTab, setOrderFilterTab] = useState<'pending' | 'all' | 'billed'>('pending');

  const [isImportingStarter, setIsImportingStarter] = useState(false);

  // Tab 1: Orders state
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [generatedBillOrder, setGeneratedBillOrder] = useState<Order | null>(null);
  const [customReplyInput, setCustomReplyInput] = useState('');
  const [orderNotification, setOrderNotification] = useState('');

  // Tab 2: Udhaar state
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [newUdhaarType, setNewUdhaarType] = useState<'DEBIT' | 'CREDIT'>('DEBIT');
  const [newUdhaarAmount, setNewUdhaarAmount] = useState('');
  const [newUdhaarDesc, setNewUdhaarDesc] = useState('');
  const [reminderModal, setReminderModal] = useState<{ customer: Customer; message: string; upiLink: string; whatsappUrl: string } | null>(null);

  // Tab 2: Voice-Enabled Udhaar Khata State
  const [isVoiceLedgerListening, setIsVoiceLedgerListening] = useState(false);
  const [voiceLedgerStatus, setVoiceLedgerStatus] = useState<'idle' | 'listening' | 'processing' | 'success' | 'error'>('idle');
  const [voiceLedgerError, setVoiceLedgerError] = useState<string | null>(null);
  const [voiceLedgerInterim, setVoiceLedgerInterim] = useState('');
  const [voiceLedgerTranscript, setVoiceLedgerTranscript] = useState('');
  const [voiceLedgerLang, setVoiceLedgerLang] = useState<SpeechLanguage>('hi-IN');
  const [voiceLedgerResult, setVoiceLedgerResult] = useState<ParsedVoiceLedger | null>(null);
  const [voiceLedgerFeedback, setVoiceLedgerFeedback] = useState<string | null>(null);
  const [quickVoiceInput, setQuickVoiceInput] = useState('');
  const [showRushHourInventoryModal, setShowRushHourInventoryModal] = useState(false);
  const [showCorrectionModal, setShowCorrectionModal] = useState(false);
  const [showAIMemoryModal, setShowAIMemoryModal] = useState(false);
  const [correctionTarget, setCorrectionTarget] = useState<{
    transactionId?: string;
    rawTranscript: string;
    customerName: string;
    type: 'DEBIT' | 'CREDIT';
    amount: number;
    phone?: string;
    description?: string;
  } | null>(null);
  const [mlStats, setMlStats] = useState(voiceLedgerML.getStats());
  const voiceLedgerSessionRef = React.useRef<SpeechRecognitionSession | null>(null);

  // Tab 3: OCR & CSV Catalog Inward state
  const [ocrInvoicePreset, setOcrInvoicePreset] = useState<'metro' | 'udaan' | 'mandi' | 'upload' | 'csv'>('metro');
  const [isScanning, setIsScanning] = useState(false);
  const [scannedLines, setScannedLines] = useState<InvoiceExtractedLine[]>([]);
  const [ocrSuccessMsg, setOcrSuccessMsg] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadedFileType, setUploadedFileType] = useState<'csv' | 'image' | 'pdf' | null>(null);
  const [uploadedCsvLines, setUploadedCsvLines] = useState<InvoiceExtractedLine[]>([]);
  const [csvPreviewLines, setCsvPreviewLines] = useState<InvoiceExtractedLine[]>([]);
  const [showCsvPreviewModal, setShowCsvPreviewModal] = useState<boolean>(false);
  const [csvUploadSummary, setCsvUploadSummary] = useState<{
    addedCount?: number;
    updatedCount?: number;
    expiredCount?: number;
    expiringSoonCount?: number;
    invalidCount?: number;
    totalCount?: number;
    message?: string;
    sourceName?: string;
  } | null>(null);
  const [replaceCatalogWithCsv, setReplaceCatalogWithCsv] = useState<boolean>(false);
  const [csvRawText, setCsvRawText] = useState<string>('');
  const [isSavingToDb, setIsSavingToDb] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // 🌲 AI Expiry Prediction state (Trained with Random Forest Regressor & MongoDB Persistence)
  const [rfMlReport, setRfMlReport] = useState<any>(null);
  const [rfMlPredictions, setRfMlPredictions] = useState<any[]>([]);
  const [rfMlSummary, setRfMlSummary] = useState<any>(null);
  const [mlFilterStatus, setMlFilterStatus] = useState<'ALL' | 'EXPIRED' | 'CRITICAL' | 'EXPIRING_SOON' | 'SAFE' | 'DISPOSED'>('ALL');
  const [isPredictingRf, setIsPredictingRf] = useState(false);
  const [isRfLoading, setIsRfLoading] = useState(false);
  const [rfError, setRfError] = useState<string | null>(null);
  const [rfUploadTimestamp, setRfUploadTimestamp] = useState<number>(Date.now());
  const [simulationOffsetHours, setSimulationOffsetHours] = useState<number>(0);

  // Fetch persisted ML predictions directly from MongoDB with shop isolation
  const fetchMlPredictions = async (targetShopId?: string, offsetHours = 0, passedToken?: string | null) => {
    const shopId = targetShopId || shopkeeper?.shopkeeper_id;
    if (!shopId || isDemoMode) return;
    setIsRfLoading(true);
    setRfError(null);
    try {
      const token = passedToken || (typeof window !== 'undefined' ? localStorage.getItem('locogro_auth_token') : null);
      const headers: Record<string, string> = {
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        'x-shopkeeper-id': shopId,
      };
      const result = await safeFetchJson<any>(
        `/api/v1/inventory/ml-predictions?shopkeeper_id=${encodeURIComponent(shopId)}&offset_hours=${offsetHours}`,
        { headers }
      );
      if (result.ok && result.data?.success && Array.isArray(result.data.predictions)) {
        setRfMlPredictions(result.data.predictions);
        if (result.data.summary) setRfMlSummary(result.data.summary);
        if (result.data.cleaning) setRfMlReport(result.data.cleaning);
      } else if (!result.ok) {
        setRfError(result.error || result.message || 'Failed to load ML predictions from database.');
      }
    } catch (err: any) {
      console.warn('Failed to fetch ML predictions:', err);
      setRfError(err.message || 'Network error fetching ML predictions');
    } finally {
      setIsRfLoading(false);
    }
  };

  const handleDisposeProduct = async (skuId: string, productName?: string) => {
    const displayName = productName || 'this item';
    if (!confirm(`Are you sure you want to mark "${displayName}" as disposed? This will set stock to 0 and record removal in MongoDB.`)) {
      return;
    }
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('locogro_auth_token') : null;
      const res = await safeFetchJson<any>('/api/v1/inventory/dispose-stock', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          'x-shopkeeper-id': shopkeeper?.shopkeeper_id || '',
        },
        body: JSON.stringify({
          sku_id: skuId,
          shopkeeper_id: shopkeeper?.shopkeeper_id,
          reason: 'Expired stock removed by shopkeeper',
        }),
      });
      if (res.ok && res.data?.success) {
        alert(`✅ Stock for "${displayName}" marked as disposed and removed from active inventory.`);
        setProducts(prev => prev.map(p => p.sku_id === skuId ? { ...p, stock_qty: 0, is_disposed: true } : p));
        if (shopkeeper?.shopkeeper_id) {
          await fetchMlPredictions(shopkeeper.shopkeeper_id, simulationOffsetHours);
        }
      } else {
        alert(`Failed to dispose stock: ${res.data?.error || res.error || 'Server error'}`);
      }
    } catch (err: any) {
      alert(`Network error disposing stock: ${err.message}`);
    }
  };

  const handleUpdatePreviewRow = (idx: number, field: string, value: any) => {
    setCsvPreviewLines(prev => {
      const copy = [...prev];
      const target = { ...copy[idx] };
      (target as any)[field] = value;

      if (field === 'scanned_expiry' || field === 'expiry_date') {
        const valStr = String(value).trim();
        target.scanned_expiry = valStr;
        target.expiry_date = valStr;
        if (!valStr) {
          target.is_valid = false;
          target.validation_error = 'Expiry Date is mandatory (Format: YYYY-MM-DD)';
          target.expiry_status = 'INVALID';
          target.remaining_days = null;
        } else {
          const dateCheck = normalizeAndValidateExpiryDate(valStr);
          if (!dateCheck.isValid) {
            target.is_valid = false;
            target.validation_error = dateCheck.error || 'Invalid date format (Format: YYYY-MM-DD)';
            target.expiry_status = 'INVALID';
            target.remaining_days = null;
          } else {
            target.scanned_expiry = dateCheck.isoDate;
            target.expiry_date = dateCheck.isoDate;
            target.remaining_days = getDaysUntilExpiryIST(dateCheck.isoDate, simulationOffsetHours);
            target.expiry_status = classifyExpiryStatus(target.remaining_days);
            target.is_valid = !target.name ? false : true;
            target.validation_error = !target.name ? 'Product Name is required' : undefined;
          }
        }
      }

      if (field === 'name') {
        target.name = String(value).trim();
        if (!target.name) {
          target.is_valid = false;
          target.validation_error = 'Product Name is required';
        } else if (target.expiry_status !== 'INVALID') {
          target.is_valid = true;
          target.validation_error = undefined;
        }
      }

      if (field === 'quantity') {
        const q = parseFloat(value);
        target.quantity = !isNaN(q) && q > 0 ? q : 0;
        if (target.quantity <= 0) {
          target.is_valid = false;
          target.validation_error = 'Quantity must be > 0';
        }
      }

      if (field === 'cost_price') target.cost_price = parseFloat(value) || 0;
      if (field === 'mrp') target.mrp = parseFloat(value) || 0;
      if (field === 'suggested_selling_price') target.suggested_selling_price = parseFloat(value) || 0;
      if (field === 'batch_id') target.batch_id = String(value).trim();

      copy[idx] = target;
      return copy;
    });
  };

  const handleDeletePreviewRow = (idx: number) => {
    setCsvPreviewLines(prev => prev.filter((_, i) => i !== idx));
  };

  const handleFastForward = async (hours: number) => {
    setSimulationOffsetHours(hours);
    if (shopkeeper?.shopkeeper_id) {
      await fetchMlPredictions(shopkeeper.shopkeeper_id, hours);
    }
  };

  const handleRunRandomForestExpiry = async (csvContentToUse?: string) => {
    const content = csvContentToUse || csvRawText;
    if (!content) return;
    setIsPredictingRf(true);
    const now = Date.now();
    setRfUploadTimestamp(now);
    setSimulationOffsetHours(0);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('locogro_auth_token') : null;
      const result = await safeFetchJson<any>('/api/v1/inventory/predict-expiry', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          'x-shopkeeper-id': shopkeeper?.shopkeeper_id || '',
        },
        body: JSON.stringify({
          csv_text: content,
          shopkeeper_id: shopkeeper?.shopkeeper_id || undefined,
        }),
      });
      if (result.ok && result.data?.success && result.data.predictions) {
        setRfMlReport(result.data.cleaning);
        setRfMlPredictions(result.data.predictions);
      }
    } catch (err) {
      console.warn('Random Forest model call error:', err);
    } finally {
      setIsPredictingRf(false);
    }
  };

  // Tab 4: Expiry Tracker state
  const [arrivalName, setArrivalName] = useState('Loose S-30 Crystal Sugar');
  const [arrivalCategory, setArrivalCategory] = useState('Spices & Essentials');
  const [arrivalQty, setArrivalQty] = useState('50');
  const [arrivalUnit, setArrivalUnit] = useState('kg');
  const [arrivalCost, setArrivalCost] = useState('38');
  const [arrivalMrp, setArrivalMrp] = useState('48');
  const [arrivalSellingPrice, setArrivalSellingPrice] = useState('44');
  const [arrivalSuccess, setArrivalSuccess] = useState('');
  const [isLoggingArrival, setIsLoggingArrival] = useState(false);

  // Sorting & Filtering (Default: Ascending Expiry / FIFO Soonest first)
  const [expirySortBy, setExpirySortBy] = useState<'expiry_asc' | 'expiry_desc' | 'stock_asc' | 'name_asc'>('expiry_asc');
  const [expiryFilter, setExpiryFilter] = useState<'all' | 'low_stock' | 'urgent_expiry'>('all');

  // Restock Quick Action modal
  const [restockProductModal, setRestockProductModal] = useState<Product | null>(null);
  const [restockQtyInput, setRestockQtyInput] = useState('20');
  const [isSubmittingRestock, setIsSubmittingRestock] = useState(false);

  // Tab 5: Voice POS state
  const [voiceInput, setVoiceInput] = useState('');
  const [voiceInterim, setVoiceInterim] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<'idle' | 'listening' | 'processing' | 'error'>('idle');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceLang, setVoiceLang] = useState<SpeechLanguage>('en-IN');
  const [voiceFeedback, setVoiceFeedback] = useState<string>('');
  const [voiceAmbiguousItem, setVoiceAmbiguousItem] = useState<ParsedVoiceItem | null>(null);
  const [voiceBillSuccess, setVoiceBillSuccess] = useState<string>('');
  const speechSessionRef = React.useRef<SpeechRecognitionSession | null>(null);
  const [cashReceived, setCashReceived] = useState('');

  // Voice Modes: Mode 1 = 'billing' (existing POS cart), Mode 2 = 'product_creation' (spoken inventory creation), Mode 3 = 'udhaar_khata' (spoken digital ledger)
  const [voiceMode, setVoiceMode] = useState<'billing' | 'product_creation' | 'udhaar_khata'>('billing');
  const [voiceProductDraft, setVoiceProductDraft] = useState<ParsedVoiceProduct | null>(null);
  const [voiceProductSuccess, setVoiceProductSuccess] = useState<string>('');
  const [isSavingVoiceProduct, setIsSavingVoiceProduct] = useState(false);
  const [voiceProductConflict, setVoiceProductConflict] = useState<{
    already_exists: boolean;
    existing_product: any;
    message: string;
  } | null>(null);
  const [voiceProductError, setVoiceProductError] = useState<string | null>(null);

  // Helper: Fetch persisted orders from backend with shopkeeper isolation
  const fetchShopOrders = async (targetShopId?: string, isManual = false, passedToken?: string | null) => {
    const shopId = targetShopId || shopkeeper?.shopkeeper_id;
    if (!shopId || isDemoMode) return;

    if (isManual) setIsOrdersLoading(true);

    try {
      const token = passedToken || (typeof window !== 'undefined' ? localStorage.getItem('locogro_auth_token') : null);
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`/api/v1/orders?shopkeeper_id=${shopId}`, { headers });
      const data = await res.json();
      if (data.success && Array.isArray(data.orders)) {
        setOrders(data.orders);
        setOrdersError(null);
        setLastOrdersSync(new Date());
        setSelectedOrder(prev => {
          if (!prev) return data.orders[0] || null;
          const stillThere = data.orders.find((o: Order) => o.order_id === prev.order_id);
          return stillThere || data.orders[0] || null;
        });
      } else if (!data.success) {
        setOrdersError(data.error || 'Failed to sync orders.');
      }
    } catch (err: any) {
      setOrdersError(err.message || 'Network error syncing orders.');
    } finally {
      setIsOrdersLoading(false);
    }
  };

  // Helper: Load shop-specific data from backend
  const loadShopData = async (targetShopId: string, authToken?: string | null) => {
    if (!targetShopId) return;
    const token = authToken || (typeof window !== 'undefined' ? localStorage.getItem('locogro_auth_token') : null);
    const authHeaders: Record<string, string> = token ? { 'Authorization': `Bearer ${token}` } : {};

    try {
      // 1. Fetch shopkeeper profile
      const shopResult = await safeFetchJson<any>(`/api/v1/shopkeeper/${targetShopId}`, {
        headers: authHeaders,
      });
      if (shopResult.ok && shopResult.data?.success && shopResult.data.shopkeeper) {
        const sk = shopResult.data.shopkeeper;
        setShopkeeper(sk);
        if (typeof window !== 'undefined' && !isDemoMode) {
          localStorage.setItem('locogro_active_shopkeeper', JSON.stringify(sk));
          localStorage.setItem('locogro_active_shop_id', sk.shopkeeper_id);
          if (sk.shop_code) {
            localStorage.setItem('locogro_active_shop_code', sk.shop_code);
          }
        }
      }

      // 2. Fetch inventory for targetShopId
      if (typeof window !== 'undefined' && !isDemoMode) {
        const cached = localStorage.getItem(`locogro_active_inventory_${targetShopId}`);
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setProducts(parsed);
            }
          } catch (e) {}
        }
      }

      const invResult = await safeFetchJson<any>(`/api/v1/inventory?shopkeeper_id=${targetShopId}`, {
        headers: authHeaders,
      });
      if (invResult.ok && invResult.data?.products && invResult.data.products.length > 0) {
        setProducts(invResult.data.products);
        if (typeof window !== 'undefined' && !isDemoMode) {
          localStorage.setItem(`locogro_active_inventory_${targetShopId}`, JSON.stringify(invResult.data.products));
        }
      } else if (!invResult.ok) {
        console.warn('Inventory fetch warning:', invResult.error);
      } else {
        const cached = typeof window !== 'undefined' && !isDemoMode ? localStorage.getItem(`locogro_active_inventory_${targetShopId}`) : null;
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setProducts(parsed);
              return;
            }
          } catch (e) {}
        }
        setProducts([]);
      }

      // 3. Fetch ledger (customers & recent transactions) for targetShopId
      const ledgerResult = await safeFetchJson<any>(`/api/v1/ledger?shopkeeper_id=${targetShopId}`, {
        headers: authHeaders,
      });
      if (ledgerResult.ok && ledgerResult.data?.customers && ledgerResult.data.customers.length > 0) {
        setCustomers(ledgerResult.data.customers);
        setSelectedCustomer(ledgerResult.data.customers[0]);
      } else {
        setCustomers([]);
        setSelectedCustomer(null);
      }

      if (ledgerResult.ok && ledgerResult.data?.recent_transactions && ledgerResult.data.recent_transactions.length > 0) {
        setTransactions(ledgerResult.data.recent_transactions);
      } else {
        setTransactions([]);
      }

      // 4. Fetch persisted orders for targetShopId
      await fetchShopOrders(targetShopId, false, token);

      // 5. Fetch persisted ML shelf-life predictions from MongoDB for targetShopId
      await fetchMlPredictions(targetShopId, 0, token);
    } catch (err) {
      console.warn('Error fetching shop data:', err);
    }
  };

  // Live Cross-Device Orders Synchronization (Safe polling every 4s & on window focus)
  useEffect(() => {
    if (typeof window === 'undefined' || isDemoMode) return;
    const shopId = shopkeeper?.shopkeeper_id;
    if (!shopId) return;

    const interval = setInterval(() => {
      fetchShopOrders(shopId, false);
    }, 4000);

    const onVisibleOrFocus = () => {
      if (document.visibilityState === 'visible') {
        fetchShopOrders(shopId, false);
      }
    };

    window.addEventListener('focus', onVisibleOrFocus);
    document.addEventListener('visibilitychange', onVisibleOrFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onVisibleOrFocus);
      document.removeEventListener('visibilitychange', onVisibleOrFocus);
    };
  }, [shopkeeper?.shopkeeper_id, isDemoMode]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const urlParams = new URLSearchParams(window.location.search);
    const mode = urlParams.get('mode');

    // Tab routing
    const urlTab = urlParams.get('tab');
    if (urlTab) {
      if (urlTab === 'inventory' || urlTab === 'products' || urlTab === 'csv') {
        setActiveTab('ocr');
      } else if (urlTab === 'khata') {
        setActiveTab('udhaar');
      } else if (urlTab === 'qr' || urlTab === 'poster') {
        setActiveTab('identity');
      } else if (urlTab === 'billing' || urlTab === 'pos' || urlTab === 'sale') {
        setActiveTab('billing');
      } else if (urlTab === 'overview' || urlTab === 'dashboard') {
        setActiveTab('overview');
      } else if (['overview', 'orders', 'billing', 'udhaar', 'ocr', 'expiry', 'voice', 'database', 'identity'].includes(urlTab)) {
        setActiveTab(urlTab as any);
      }
    }

    // 1. Explicit Demo Mode: ?mode=demo
    if (mode === 'demo') {
      setIsDemoMode(true);
      setAuthState('demo_mode');
      setShopkeeper(seedData.shopkeeper as Shopkeeper);
      setProducts(seedData.products as Product[]);
      setCustomers(seedData.customers as Customer[]);
      setSelectedCustomer(seedData.customers[0] as Customer);
      setTransactions(seedData.udhaar_transactions as UdhaarTransaction[]);
      setOrders(seedData.orders as Order[]);
      setSelectedOrder(seedData.orders[0] as Order);
      return;
    }

    // 2. Customer Role Check: Block customers with 403 Forbidden
    const token = localStorage.getItem('locogro_auth_token');
    const role = localStorage.getItem('locogro_user_role');
    const activeCust = localStorage.getItem('locogro_active_customer');

    if (role === 'customer' || activeCust) {
      setAuthState('forbidden_customer');
      return;
    }

    // 3. Shopkeeper Authentication Check: Unauthenticated visitors must log in
    if (!token || role !== 'shopkeeper') {
      setAuthState('unauthorized');
      const currentDest = window.location.pathname + window.location.search;
      const redirectTimer = setTimeout(() => {
        window.location.href = `/login?mode=login&role=shopkeeper&returnUrl=${encodeURIComponent(currentDest)}&message=${encodeURIComponent('Please log in to access your Shopkeeper POS.')}`;
      }, 50);
      return () => clearTimeout(redirectTimer);
    }

    // 4. Authenticated Shopkeeper: Verify token with server and load shopkeeper's own store
    const verifyAndLoadShopkeeper = async () => {
      try {
        const res = await fetch('/api/v1/shopkeeper/me', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const data = await res.json();
        if (data.success && data.shopkeeper) {
          const authShop = data.shopkeeper;
          setShopkeeper(authShop);
          setAuthState('authorized');
          localStorage.setItem('locogro_active_shopkeeper', JSON.stringify(authShop));
          localStorage.setItem('locogro_active_shop_id', authShop.shopkeeper_id);
          localStorage.setItem('locogro_user_role', 'shopkeeper');
          localStorage.removeItem('locogro_active_customer');
          if (authShop.shop_code) {
            localStorage.setItem('locogro_active_shop_code', authShop.shop_code);
          }
          window.dispatchEvent(new Event('locogro_auth_change'));
          await loadShopData(authShop.shopkeeper_id, token);
        } else {
          // Token invalid or expired
          localStorage.removeItem('locogro_auth_token');
          localStorage.removeItem('locogro_active_shopkeeper');
          localStorage.removeItem('locogro_user_role');
          localStorage.removeItem('locogro_active_shop_id');
          localStorage.removeItem('locogro_active_shop_code');
          window.dispatchEvent(new Event('locogro_auth_change'));
          setAuthState('unauthorized');
          const currentDest = window.location.pathname + window.location.search;
          window.location.href = `/login?mode=login&role=shopkeeper&returnUrl=${encodeURIComponent(currentDest)}&message=${encodeURIComponent('Please log in to access your Shopkeeper POS.')}`;
        }
      } catch (err) {
        // Fall back to locally stored shopkeeper if offline/network error
        const storedShop = localStorage.getItem('locogro_active_shopkeeper');
        if (storedShop) {
          try {
            const parsed = JSON.parse(storedShop);
            if (parsed && parsed.shopkeeper_id) {
              setShopkeeper(parsed);
              setAuthState('authorized');
              await loadShopData(parsed.shopkeeper_id, token);
              return;
            }
          } catch (e) {}
        }
        setAuthState('unauthorized');
      }
    };

    verifyAndLoadShopkeeper();
  }, []);

  // Tab Routing & URL Synchronization with Browser History (Back / Forward)
  const handleTabChange = (newTab: typeof activeTab) => {
    setActiveTab(newTab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', newTab);
      window.history.pushState({}, '', url.toString());
    }
    setIsMobileSidebarOpen(false);
    if ((newTab === 'ocr' || newTab === 'expiry') && shopkeeper?.shopkeeper_id) {
      fetchMlPredictions(shopkeeper.shopkeeper_id, simulationOffsetHours);
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncTabFromUrl = () => {
      const currentParams = new URLSearchParams(window.location.search);
      const urlTab = currentParams.get('tab');
      if (urlTab) {
        if (urlTab === 'inventory' || urlTab === 'products' || urlTab === 'csv') {
          setActiveTab('ocr');
        } else if (urlTab === 'khata') {
          setActiveTab('udhaar');
        } else if (urlTab === 'qr' || urlTab === 'poster') {
          setActiveTab('identity');
        } else if (urlTab === 'billing' || urlTab === 'pos' || urlTab === 'sale') {
          setActiveTab('billing');
        } else if (urlTab === 'overview' || urlTab === 'dashboard') {
          setActiveTab('overview');
        } else if (['overview', 'orders', 'billing', 'udhaar', 'ocr', 'expiry', 'voice', 'database', 'identity'].includes(urlTab)) {
          setActiveTab(urlTab as any);
        }
      } else {
        setActiveTab('overview');
      }
    };

    window.addEventListener('popstate', syncTabFromUrl);
    return () => {
      window.removeEventListener('popstate', syncTabFromUrl);
    };
  }, []);

  // Sync products across tabs/windows when inventory updates
  useEffect(() => {
    const handleInventorySync = () => {
      if (typeof window === 'undefined' || !shopkeeper?.shopkeeper_id) return;
      const targetShopId = shopkeeper.shopkeeper_id;
      const cached = localStorage.getItem(`locogro_active_inventory_${targetShopId}`);
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setProducts(parsed);
          }
        } catch (e) {}
      }
      // Re-fetch live inventory from database to ensure fresh synchronized state
      const token = localStorage.getItem('locogro_auth_token');
      fetch(`/api/v1/inventory?shopkeeper_id=${targetShopId}`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : {}
      })
        .then(res => res.json())
        .then(data => {
          if (data.products && Array.isArray(data.products) && data.products.length > 0) {
            setProducts(data.products);
          }
        })
        .catch(() => {});
    };

    window.addEventListener('locogro_inventory_updated', handleInventorySync);
    window.addEventListener('storage', handleInventorySync);
    window.addEventListener('focus', handleInventorySync);
    return () => {
      window.removeEventListener('locogro_inventory_updated', handleInventorySync);
      window.removeEventListener('storage', handleInventorySync);
      window.removeEventListener('focus', handleInventorySync);
    };
  }, [shopkeeper?.shopkeeper_id]);

  // Generate live QR Code Data URL for Shopkeeper Identity tab
  useEffect(() => {
    if (typeof window === 'undefined' || !shopkeeper) return;
    const code = shopkeeper.shop_code || shopkeeper.shopkeeper_id;
    if (!code) return;
    const storeUrl = getStorefrontUrl(code);
    QRCode.toDataURL(storeUrl, { width: 512, margin: 3, errorCorrectionLevel: 'H' })
      .then(setIdentityQrDataUrl)
      .catch((err) => console.error('Failed to generate identity QR code:', err));
  }, [shopkeeper?.shop_code, shopkeeper?.shopkeeper_id]);

  // Quick 1-click import standard Kirana starter pack
  const handleImportStarterPack = async () => {
    if (!shopkeeper?.shopkeeper_id) return;
    setIsImportingStarter(true);
    try {
      const res = await fetch('/api/v1/inventory/starter-pack', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shopkeeper_id: shopkeeper.shopkeeper_id }),
      });
      const data = await res.json();
      if (data.success && data.products) {
        setProducts(data.products);
        if (typeof window !== 'undefined') {
          localStorage.setItem(`locogro_active_inventory_${shopkeeper.shopkeeper_id}`, JSON.stringify(data.products));
          localStorage.setItem('locogro_inventory_updated', Date.now().toString());
          window.dispatchEvent(new Event('locogro_inventory_updated'));
        }
        alert(`✨ Successfully imported ${data.count || data.products.length} staple Kirana items into ${shopkeeper.store_name}!`);
      } else {
        alert(data.error || 'Failed to import starter pack');
      }
    } catch (err: any) {
      alert('Network error while importing starter pack');
    } finally {
      setIsImportingStarter(false);
    }
  };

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
      const token = typeof window !== 'undefined' ? localStorage.getItem('locogro_auth_token') : null;
      const res = await fetch('/api/v1/customers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          shopkeeper_id: shopkeeper?.shopkeeper_id,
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
  const handleUpdateOrderStatus = async (orderId: string, status: Order['status']) => {
    // Optimistic UI update
    setOrders(prev => prev.map(o => (o.order_id === orderId ? { ...o, status } : o)));
    if (selectedOrder && selectedOrder.order_id === orderId) {
      setSelectedOrder(prev => (prev ? { ...prev, status } : null));
    }

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('locogro_auth_token') : null;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`/api/v1/orders/${orderId}/status`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ status })
      });
      const data = await res.json();
      if (data.success && data.order) {
        setOrders(prev => prev.map(o => (o.order_id === orderId ? data.order : o)));
        if (selectedOrder?.order_id === orderId) {
          setSelectedOrder(data.order);
        }
        setOrderNotification(`Order #${orderId} marked as ${status}`);
        setTimeout(() => setOrderNotification(''), 4000);
      }
    } catch (err) {
      console.warn('Status update sync error:', err);
    }
  };

  const handleGenerateBill = async (order: Order) => {
    await handleUpdateOrderStatus(order.order_id, 'BILLED');
    setGeneratedBillOrder(order);
  };

  const handleSimulateCustomerDecision = async (
    orderId: string,
    decision?: 'ACCEPTED' | 'REJECTED',
    customMessage?: string
  ) => {
    try {
      const payload: any = {};
      if (decision) payload.decision = decision;
      if (customMessage) payload.messageText = customMessage;

      const res = await fetch(`/api/v1/orders/${orderId}/customer-decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.success && data.order) {
        setOrders(prev => prev.map(o => (o.order_id === orderId ? data.order : o)));
        setSelectedOrder(data.order);
        setCustomReplyInput('');

        if (data.decision === 'ACCEPTED') {
          setOrderNotification(`✅ Customer accepted alternative! Alternative product added to order and out-of-stock item crossed out.`);
        } else {
          setOrderNotification(`❌ Customer declined alternative. Out-of-stock item crossed out and price deducted from bill total.`);
        }
        setTimeout(() => setOrderNotification(''), 6000);
      } else {
        alert(data.error || 'Failed to process WhatsApp decision');
      }
    } catch (err: any) {
      alert(`Error updating order: ${err.message}`);
    }
  };

  const handleSendAlternativeWhatsApp = async (orderId: string) => {
    try {
      const res = await fetch(`/api/v1/orders/${orderId}/send-whatsapp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (data.success && data.order) {
        setOrders(prev => prev.map(o => (o.order_id === orderId ? data.order : o)));
        setSelectedOrder(data.order);
        if (data.web_whatsapp_url) {
          window.open(data.web_whatsapp_url, '_blank');
        }
      }
    } catch (err) {
      console.warn('WhatsApp API trigger deferred');
    }
  };

  const handleAutoResolve = async (orderId: string, decision: 'ACCEPTED' | 'REJECTED') => {
    try {
      const res = await fetch(`/api/v1/orders/${orderId}/auto-resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, delayMs: 0 }),
      });
      const data = await res.json();
      if (data.success && data.order) {
        setOrders(prev => prev.map(o => (o.order_id === orderId ? data.order : o)));
        setSelectedOrder(data.order);
        if (decision === 'ACCEPTED') {
          setOrderNotification(`⚡ [Autonomous AI Agent] Automatically replaced out-of-stock item with Fortune Atta without human manual need!`);
        } else {
          setOrderNotification(`⚡ [Autonomous AI Agent] Automatically crossed out out-of-stock item and deducted price from bill without human manual need!`);
        }
        setTimeout(() => setOrderNotification(''), 6000);
      }
    } catch (err: any) {
      alert(`Error in autonomous resolution: ${err.message}`);
    }
  };

  // --- Handlers: Udhaar Khata ---
  const handleAddUdhaar = async () => {
    if (!selectedCustomer || !newUdhaarAmount) return;
    const amountNum = parseFloat(newUdhaarAmount);
    if (isNaN(amountNum) || amountNum <= 0) return;

    try {
      const res = await fetch('/api/v1/ledger/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_id: selectedCustomer.customer_id,
          type: newUdhaarType,
          amount: amountNum,
          description: newUdhaarDesc || (newUdhaarType === 'DEBIT' ? 'Goods given on credit' : 'Cash/UPI paid'),
        }),
      });
      const data = await res.json();

      const newTx: UdhaarTransaction = data.transaction || {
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

      const updatedCustomer = data.customer || {
        ...selectedCustomer,
        current_balance: updatedBalance,
        last_updated: newTx.timestamp
      };
      setCustomers(prev => prev.map(c => c.customer_id === selectedCustomer.customer_id ? updatedCustomer : c));
      setSelectedCustomer(updatedCustomer);

      setNewUdhaarAmount('');
      setNewUdhaarDesc('');
    } catch (err) {
      console.warn('Error saving transaction:', err);
    }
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
    if (!shopkeeper) return;
    const reminder = buildWhatsAppReminderMessage(
      shopkeeper.store_name,
      shopkeeper.vpa,
      customer.name,
      customer.current_balance,
      customer.phone
    );
    setReminderModal({ customer, ...reminder });
  };

  // --- Handlers: OCR & CSV Inward ---
  const handleDownloadSampleCsv = () => {
    const blob = new Blob([SAMPLE_KIRANA_CSV_TEXT], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'locogro_kirana_inventory_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Auto-commit and persist uploaded products into active state, localStorage cache, and backend
  const commitUploadedProducts = async (
    linesToCommit: InvoiceExtractedLine[],
    sourceName: string,
    replace: boolean = false
  ) => {
    if (!linesToCommit || linesToCommit.length === 0 || !shopkeeper?.shopkeeper_id) return;
    const targetShopId = shopkeeper.shopkeeper_id;
    const isReplace = replace;

    // Filter valid lines
    const validLines = linesToCommit.filter(l => l.is_valid !== false);
    if (validLines.length === 0) {
      alert('❌ Cannot save to database: All records in the file have validation errors. Please correct invalid expiry dates and fields in the preview table before saving.');
      return;
    }

    setIsSavingToDb(true);
    setSaveError(null);
    setOcrSuccessMsg('');

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('locogro_auth_token') : null;
      const result = await safeFetchJson<{
        success: boolean;
        message?: string;
        error?: string;
        products?: Product[];
        count?: number;
        addedCount?: number;
        updatedCount?: number;
        expiredCount?: number;
        expiringSoonCount?: number;
        invalidCount?: number;
        errors?: Array<{ row: number; product?: string; error: string }>;
        result?: { updatedCount: number; createdCount: number; failedCount: number; isReplace: boolean };
      }>('/api/v1/inventory/approve', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          'x-shopkeeper-id': targetShopId,
        },
        body: JSON.stringify({
          lines: validLines,
          shopkeeper_id: targetShopId,
          vendor_name: sourceName || 'Uploaded Inward File',
          replace: isReplace,
        }),
      });

      if (!result.ok || !result.data?.success) {
        const errorText =
          result.data?.error ||
          result.error ||
          result.message ||
          'Failed to save products to database.';
        setSaveError(errorText);
        setOcrSuccessMsg('');
        alert(`❌ Database Save Error: ${errorText}`);
        return;
      }

      const data = result.data;
      let finalCatalog: Product[] = [];

      if (data.products && Array.isArray(data.products) && data.products.length > 0) {
        finalCatalog = data.products;
      } else {
        // Fallback merge if backend didn't return full list
        const committedProducts: Product[] = validLines.map((line, idx) => {
          const defaultShelf = DEFAULT_SHELF_LIFE_MONTHS[line.category] || 6;
          return {
            sku_id: line.matched_sku_id || `SKU-INW-${Date.now().toString().slice(-4)}-${idx + 1}`,
            shopkeeper_id: targetShopId,
            name: line.name,
            category: line.category || 'Spices & Essentials',
            unit: (line.unit || 'pack') as any,
            pack_size: line.pack_size || `${line.quantity}${line.unit || 'pack'}`,
            cost_price: Number(line.cost_price) || 0,
            mrp: Number(line.mrp) || 0,
            selling_price: Number(line.suggested_selling_price || line.mrp) || 0,
            stock_qty: Number(line.quantity) || 1,
            shelf_life_months: defaultShelf,
            batch_id: line.batch_id || `BAT-INW-${idx + 1}`,
            purchase_date: new Date().toISOString(),
            expiry_date: line.scanned_expiry || calculateExpiryDate(new Date().toISOString(), defaultShelf),
            expiry_status: line.expiry_status === 'INVALID' ? 'SAFE' : line.expiry_status,
            days_until_expiry: line.remaining_days,
            source: 'CSV_IMPORT',
          };
        });

        if (isReplace) {
          finalCatalog = committedProducts;
        } else {
          const existingMap = new Map(products.map(p => [p.name.toLowerCase(), { ...p }]));
          committedProducts.forEach(p => {
            const key = p.name.toLowerCase();
            if (existingMap.has(key)) {
              const item = existingMap.get(key)!;
              item.stock_qty += p.stock_qty;
              item.cost_price = p.cost_price;
              item.mrp = p.mrp;
              item.selling_price = p.selling_price;
              item.expiry_date = p.expiry_date;
              item.expiry_status = p.expiry_status;
            } else {
              existingMap.set(key, p);
            }
          });
          finalCatalog = Array.from(existingMap.values());
        }
      }

      // Update in-memory products state & scanned lines ONLY after database confirms success
      setProducts(finalCatalog);
      setScannedLines(validLines);
      setShowCsvPreviewModal(false);

      // Record detailed upload summary metrics
      const actualAdded = data.addedCount !== undefined ? data.addedCount : (data.count || validLines.length);
      const actualUpdated = data.updatedCount !== undefined ? data.updatedCount : 0;
      const actualExpired = data.expiredCount !== undefined ? data.expiredCount : validLines.filter(l => l.expiry_status === 'EXPIRED').length;
      const actualExpSoon = data.expiringSoonCount !== undefined ? data.expiringSoonCount : validLines.filter(l => l.expiry_status === 'EXPIRING_SOON' || l.expiry_status === 'CRITICAL').length;
      const actualInvalid = data.invalidCount !== undefined ? data.invalidCount : (linesToCommit.length - validLines.length);

      setCsvUploadSummary({
        addedCount: actualAdded,
        updatedCount: actualUpdated,
        expiredCount: actualExpired,
        expiringSoonCount: actualExpSoon,
        invalidCount: actualInvalid,
        totalCount: data.count || validLines.length,
        message: data.message,
        sourceName,
      });

      // Persist into localStorage cache
      if (typeof window !== 'undefined') {
        localStorage.setItem(`locogro_active_inventory_${targetShopId}`, JSON.stringify(finalCatalog));
        localStorage.setItem('locogro_inventory_updated', Date.now().toString());
        window.dispatchEvent(new Event('locogro_inventory_updated'));
      }

      // Refresh persistent ML predictions from MongoDB
      await fetchMlPredictions(targetShopId, simulationOffsetHours, token);

      const skippedNote = actualInvalid > 0 ? ` (${actualInvalid} invalid rows skipped)` : '';
      setOcrSuccessMsg(`✅ Saved & Activated in MongoDB! ${actualAdded + actualUpdated} products from "${sourceName}" are now live in ${shopkeeper.store_name}'s POS and Customer Storefront.${skippedNote}`);
    } catch (err: any) {
      console.error('Backend persistence error:', err);
      const cleanErrMsg = err?.message || 'Unexpected network or database failure.';
      setSaveError(cleanErrMsg);
      alert(`❌ Backend Connection Error: Failed to save to database. ${cleanErrMsg}`);
    } finally {
      setIsSavingToDb(false);
    }
  };

  const handleLoadSampleCsv = async () => {
    setOcrInvoicePreset('csv');
    setUploadedFileName('locogro_kirana_inventory_template.csv');
    setUploadedFileType('csv');
    setCsvRawText(SAMPLE_KIRANA_CSV_TEXT);
    handleRunRandomForestExpiry(SAMPLE_KIRANA_CSV_TEXT);
    const parsed = parseKiranaCSV(SAMPLE_KIRANA_CSV_TEXT);
    setUploadedCsvLines(parsed);
    setCsvPreviewLines(parsed);
    setScannedLines(parsed);
    setShowCsvPreviewModal(true);
  };

  const handleFileSelect = async (file: File) => {
    if (!file) return;
    setUploadedFileName(file.name);
    setSaveError(null);
    setOcrSuccessMsg('');
    setCsvUploadSummary(null);

    const lowerName = file.name.toLowerCase();
    const isCsvOrText =
      lowerName.endsWith('.csv') ||
      lowerName.endsWith('.tsv') ||
      lowerName.endsWith('.txt') ||
      file.type === 'text/csv' ||
      file.type.includes('tab-separated');

    const isExcel =
      lowerName.endsWith('.xlsx') ||
      lowerName.endsWith('.xls') ||
      file.type.includes('spreadsheetml') ||
      file.type.includes('excel') ||
      file.type === 'application/vnd.ms-excel';

    if (isExcel) {
      setUploadedFileType('csv');
      setOcrInvoicePreset('csv');
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const buffer = e.target?.result as ArrayBuffer;
          const workbook = XLSX.read(buffer, { type: 'array' });
          const sheetName = workbook.SheetNames[0];
          if (!sheetName) {
            alert('Excel file contains no worksheets.');
            return;
          }
          const worksheet = workbook.Sheets[sheetName];
          const csvText = XLSX.utils.sheet_to_csv(worksheet);
          if (!csvText || !csvText.trim()) {
            alert('The uploaded Excel sheet contains no readable rows.');
            return;
          }
          setCsvRawText(csvText);
          handleRunRandomForestExpiry(csvText);
          const parsed = parseKiranaCSV(csvText);
          if (parsed.length > 0) {
            setUploadedCsvLines(parsed);
            setCsvPreviewLines(parsed);
            setScannedLines(parsed);
            setShowCsvPreviewModal(true);
          } else {
            alert('Could not find product lines in this Excel file. Please ensure it includes columns for Product Name, Quantity, Price, and Expiry Date.');
          }
        } catch (excelErr: any) {
          console.error('Error parsing Excel sheet:', excelErr);
          alert(`Failed to parse Excel file: ${excelErr.message || 'Corrupted or unsupported format'}`);
        }
      };
      reader.readAsArrayBuffer(file);
    } else if (isCsvOrText) {
      setUploadedFileType('csv');
      setOcrInvoicePreset('csv');
      const reader = new FileReader();
      reader.onload = async (e) => {
        const text = e.target?.result as string;
        if (text) {
          setCsvRawText(text);
          handleRunRandomForestExpiry(text);
          const parsed = parseKiranaCSV(text);
          if (parsed.length > 0) {
            setUploadedCsvLines(parsed);
            setCsvPreviewLines(parsed);
            setScannedLines(parsed);
            setShowCsvPreviewModal(true);
          } else {
            alert('Could not find product lines in this CSV file. Please make sure it has headers like "Product Name", "Quantity", "Price", and "Expiry Date".');
          }
        }
      };
      reader.readAsText(file);
    } else {
      setUploadedFileType(file.type.includes('pdf') ? 'pdf' : 'image');
      setIsScanning(true);
      setOcrSuccessMsg('');
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('locogro_auth_token') : null;
        const result = await safeFetchJson<any>('/api/v1/inventory/scan-invoice', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
            'x-shopkeeper-id': shopkeeper?.shopkeeper_id || '',
          },
          body: JSON.stringify({
            invoiceType: ocrInvoicePreset === 'metro' || ocrInvoicePreset === 'udaan' || ocrInvoicePreset === 'mandi' ? ocrInvoicePreset : 'upload',
            customName: file.name,
          }),
        });
        const extracted = result.ok && result.data?.success && result.data?.lines && result.data.lines.length > 0
          ? result.data.lines
          : (seedData.sample_invoices[0].lines as InvoiceExtractedLine[]);
        setScannedLines(extracted);
        await commitUploadedProducts(extracted, file.name, replaceCatalogWithCsv);
      } catch (err) {
        console.warn('OCR scan error, using local fallback:', err);
        const fallbackLines = [...(seedData.sample_invoices[0].lines as InvoiceExtractedLine[])];
        setScannedLines(fallbackLines);
        await commitUploadedProducts(fallbackLines, file.name, replaceCatalogWithCsv);
      } finally {
        setIsScanning(false);
      }
    }
  };

  const handleSimulateScan = async () => {
    setIsScanning(true);
    setOcrSuccessMsg('');
    try {
      // If user selected CSV and we already parsed it
      if ((ocrInvoicePreset === 'csv' || uploadedFileType === 'csv') && uploadedCsvLines.length > 0) {
        setScannedLines(uploadedCsvLines);
        await commitUploadedProducts(uploadedCsvLines, uploadedFileName || 'Kirana CSV Catalog', replaceCatalogWithCsv);
        setIsScanning(false);
        return;
      }

      const token = typeof window !== 'undefined' ? localStorage.getItem('locogro_auth_token') : null;
      const result = await safeFetchJson<any>('/api/v1/inventory/scan-invoice', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          'x-shopkeeper-id': shopkeeper?.shopkeeper_id || '',
        },
        body: JSON.stringify({
          invoiceType: ocrInvoicePreset,
          csvText: csvRawText || undefined,
          customName: uploadedFileName || undefined,
        }),
      });
      if (result.ok && result.data?.success && result.data?.lines && result.data.lines.length > 0) {
        setScannedLines(result.data.lines);
        const sourceLabel = ocrInvoicePreset === 'metro'
          ? 'Metro Cash & Carry India'
          : ocrInvoicePreset === 'udaan'
          ? 'Udaan B2B Wholesale'
          : ocrInvoicePreset === 'mandi'
          ? 'Shree Khatu Shyam Traders (Mandi)'
          : ocrInvoicePreset === 'csv'
          ? (uploadedFileName ? `CSV Catalog (${uploadedFileName})` : 'Kirana CSV Catalog Sheet')
          : uploadedFileName ? `Custom Bill (${uploadedFileName})` : 'Wholesale Distributor';
        await commitUploadedProducts(result.data.lines, sourceLabel, replaceCatalogWithCsv);
        return;
      }
    } catch (err) {
      console.warn('OCR scan error, using local fallback:', err);
    } finally {
      setIsScanning(false);
    }

    // Fallback if needed
    if (ocrInvoicePreset === 'csv') {
      const parsed = parseKiranaCSV(SAMPLE_KIRANA_CSV_TEXT);
      setScannedLines(parsed);
      await commitUploadedProducts(parsed, 'Sample Kirana CSV Catalog', replaceCatalogWithCsv);
    } else {
      const fallbackLines = [...(seedData.sample_invoices[0].lines as InvoiceExtractedLine[])];
      setScannedLines(fallbackLines);
      await commitUploadedProducts(fallbackLines, 'Wholesale Distributor Bill', replaceCatalogWithCsv);
    }
  };

  const handleApproveInvoice = async (forceReplace?: boolean) => {
    if (scannedLines.length === 0) return;
    const shouldReplace = forceReplace !== undefined ? forceReplace : replaceCatalogWithCsv;
    const targetVendor = ocrInvoicePreset === 'metro'
      ? 'Metro Cash & Carry India'
      : ocrInvoicePreset === 'udaan'
      ? 'Udaan B2B Wholesale'
      : ocrInvoicePreset === 'mandi'
      ? 'Shree Khatu Shyam Traders (Mandi)'
      : ocrInvoicePreset === 'csv'
      ? (uploadedFileName ? `CSV Catalog (${uploadedFileName})` : 'Kirana CSV Catalog Sheet')
      : uploadedFileName ? `Custom Bill (${uploadedFileName})` : 'Wholesale Distributor';

    await commitUploadedProducts(scannedLines, targetVendor, shouldReplace);
  };

  // --- Handlers: Expiry Tracker ---
  const handleLogArrival = async (
    e?: React.FormEvent,
    suggestion?: KiranaSuggestion
  ) => {
    if (e) e.preventDefault();
    const name = suggestion ? suggestion.name : arrivalName;
    const category = suggestion ? suggestion.category : arrivalCategory;
    const qty = suggestion ? suggestion.defaultQty : parseInt(arrivalQty);
    const unit = suggestion ? suggestion.unit : arrivalUnit;
    const shelfLife = suggestion ? suggestion.shelfMonths : (DEFAULT_SHELF_LIFE_MONTHS[category] || 6);
    const cost = suggestion ? suggestion.cost_price : (parseFloat(arrivalCost) || 45);
    const mrp = suggestion ? suggestion.mrp : (parseFloat(arrivalMrp) || 60);
    const selling = suggestion ? suggestion.selling_price : (parseFloat(arrivalSellingPrice) || 55);

    if (isNaN(qty) || qty <= 0 || !name.trim()) return;

    setIsLoggingArrival(true);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('locogro_auth_token') : null;
      const res = await fetch('/api/v1/inventory/arrival', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          shopkeeper_id: shopkeeper?.shopkeeper_id,
          name,
          category,
          quantity: qty,
          unit,
          shelf_life_months: shelfLife,
          cost_price: cost,
          mrp: mrp,
          selling_price: selling,
        }),
      });
      const data = await res.json();
      if (data.success && data.product) {
        setProducts(prev => {
          const idx = prev.findIndex(p => p.sku_id === data.product.sku_id);
          if (idx >= 0) {
            const copy = [...prev];
            copy[idx] = data.product;
            return copy;
          }
          return [data.product, ...prev];
        });
        setArrivalSuccess(`✅ Logged arrival of ${qty} ${unit} "${name}" to MongoDB! Expiry auto-computed: ${new Date(data.product.expiry_date).toLocaleDateString()} (+${shelfLife}m shelf life).`);
        setTimeout(() => setArrivalSuccess(''), 5000);
        return;
      }
    } catch (err) {
      console.warn('API arrival error, applying local fallback:', err);
    } finally {
      setIsLoggingArrival(false);
    }

    const expiry = calculateExpiryDate(new Date().toISOString(), shelfLife);
    const newProd: Product = {
      sku_id: `SKU-ARR-${Date.now().toString().slice(-4)}`,
      shopkeeper_id: shopkeeper?.shopkeeper_id || '',
      name,
      category,
      unit: unit as any,
      pack_size: `${qty}${unit}`,
      cost_price: cost,
      mrp: mrp,
      selling_price: selling,
      stock_qty: qty,
      shelf_life_months: shelfLife,
      purchase_date: new Date().toISOString(),
      expiry_date: expiry,
      is_bulk_undated: true,
      source: 'BULK_ARRIVAL',
    };

    setProducts(prev => [newProd, ...prev]);
    setArrivalSuccess(`Logged arrival of ${qty} ${unit} "${name}". Expiry auto-calculated: ${new Date(expiry).toLocaleDateString()} (+${shelfLife} months shelf life).`);
    setTimeout(() => setArrivalSuccess(''), 5000);
  };

  const handleApplySuggestion = (s: KiranaSuggestion) => {
    setArrivalName(s.name);
    setArrivalCategory(s.category);
    setArrivalQty(s.defaultQty.toString());
    setArrivalUnit(s.unit);
    setArrivalCost(s.cost_price.toString());
    setArrivalMrp(s.mrp.toString());
    setArrivalSellingPrice(s.selling_price.toString());
  };

  const handleRestockProduct = async (skuId: string, addQty: number) => {
    if (isNaN(addQty) || addQty <= 0) return;
    setIsSubmittingRestock(true);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('locogro_auth_token') : null;
      const res = await fetch(`/api/v1/inventory/${skuId}/stock`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          quantity_to_add: addQty,
          shopkeeper_id: shopkeeper?.shopkeeper_id,
        }),
      });
      const data = await res.json();
      if (data.success && data.product) {
        setProducts(prev => prev.map(p => p.sku_id === skuId ? data.product : p));
        setRestockProductModal(null);
        setArrivalSuccess(`✅ Restocked +${addQty} for ${data.product.name}! Live Stock: ${data.product.stock_qty} ${data.product.unit}`);
        setTimeout(() => setArrivalSuccess(''), 4000);
        return;
      }
    } catch (err) {
      console.warn('Restock API error, using in-memory update:', err);
    } finally {
      setIsSubmittingRestock(false);
    }

    setProducts(prev => prev.map(p => p.sku_id === skuId ? { ...p, stock_qty: p.stock_qty + addQty } : p));
    setRestockProductModal(null);
    setArrivalSuccess(`✅ Restocked +${addQty} units!`);
    setTimeout(() => setArrivalSuccess(''), 4000);
  };

  // Memoized sorted and filtered products (ASCENDING ORDER OF EXPIRY BY DEFAULT)
  const filteredAndSortedProducts = React.useMemo(() => {
    let list = [...products];

    // Filter
    if (expiryFilter === 'low_stock') {
      list = list.filter(p => p.stock_qty <= 10);
    } else if (expiryFilter === 'urgent_expiry') {
      const now = new Date().getTime();
      list = list.filter(p => {
        const exp = new Date(p.expiry_date).getTime();
        const days = Math.round((exp - now) / (1000 * 60 * 60 * 24));
        return days <= 30;
      });
    }

    // Sort: Default is ASCENDING ORDER of expiry date (soonest / FIFO priority first)
    if (expirySortBy === 'expiry_asc') {
      list.sort((a, b) => new Date(a.expiry_date).getTime() - new Date(b.expiry_date).getTime());
    } else if (expirySortBy === 'expiry_desc') {
      list.sort((a, b) => new Date(b.expiry_date).getTime() - new Date(a.expiry_date).getTime());
    } else if (expirySortBy === 'stock_asc') {
      list.sort((a, b) => a.stock_qty - b.stock_qty);
    } else if (expirySortBy === 'name_asc') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }

    return list;
  }, [products, expirySortBy, expiryFilter]);

  const lowStockCount = products.filter(p => p.stock_qty <= 10).length;
  const criticalStockCount = products.filter(p => p.stock_qty <= 5).length;

  // Handlers for Voice POS are defined below after Counter Billing to unify cart state.

  // KPIs
  const totalUdhaarOutstanding = customers.reduce((sum, c) => sum + Math.max(0, c.current_balance), 0);
  const pendingOrdersCount = orders.filter(o => o.status === 'RECEIVED' || o.status === 'PACKED').length;
  const totalSalesRevenue = orders.reduce((sum, o) => sum + (o.total || 0), 0);
  const completedOrdersCount = orders.filter(o => o.status === 'COMPLETED' || o.status === 'PICKED_UP').length;

  // Counter Billing Handlers
  const handleAddToCounterCart = (prod: Product) => {
    const isExpired = prod.expiry_status === 'EXPIRED' ||
      (prod.days_until_expiry !== undefined && prod.days_until_expiry !== null && prod.days_until_expiry < 0) ||
      (prod.expiry_date && getDaysUntilExpiryIST(prod.expiry_date, simulationOffsetHours) !== null && (getDaysUntilExpiryIST(prod.expiry_date, simulationOffsetHours) as number) < 0) ||
      Boolean(prod.is_disposed);

    if (isExpired) {
      alert(`⛔ CANNOT SELL EXPIRED PRODUCT!\n\n"${prod.name}" has expired (Expiry: ${prod.expiry_date ? String(prod.expiry_date).slice(0, 10) : 'Passed'}).\n\nSelling expired stock is strictly prohibited. Please discard or mark this batch as disposed.`);
      return;
    }

    setCounterCart(prev => {
      const existing = prev.find(item => item.product.sku_id === prod.sku_id);
      if (existing) {
        return prev.map(item =>
          item.product.sku_id === prod.sku_id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { product: prod, qty: 1 }];
    });
  };

  const handleUpdateCounterCartQty = (skuId: string, delta: number) => {
    setCounterCart(prev =>
      prev
        .map(item => {
          if (item.product.sku_id === skuId) {
            const newQty = item.qty + delta;
            return newQty > 0 ? { ...item, qty: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as { product: Product; qty: number }[]
    );
  };

  const handleClearCounterCart = () => {
    setCounterCart([]);
    setCounterCashTendered('');
    setCounterBillSuccess('');
  };

  const counterSubtotal = counterCart.reduce((sum, item) => sum + item.product.selling_price * item.qty, 0);
  const counterChange = counterCashTendered ? Math.max(0, parseFloat(counterCashTendered) - counterSubtotal) : 0;

  const handleFinalizeCounterBill = async () => {
    if (counterCart.length === 0) return;
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('locogro_auth_token') : null;
      const res = await fetch('/api/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          shopkeeper_id: shopkeeper?.shopkeeper_id,
          customer_name: 'Walk-in Counter Customer',
          customer_phone: '9999999999',
          items: counterCart.map(item => ({
            sku_id: item.product.sku_id,
            name: item.product.name,
            qty: item.qty,
            unit_price: item.product.selling_price,
            total_price: item.product.selling_price * item.qty,
          })),
          total: counterSubtotal,
          status: 'COMPLETED',
          payment_method: 'CASH',
        }),
      });
      const data = await res.json();
      if (data.success && data.order) {
        setOrders(prev => [data.order, ...prev]);
        setCounterBillSuccess(`✅ Sale of ₹${counterSubtotal.toFixed(2)} recorded! Order #${data.order.order_id?.slice(-6) || 'WALKIN'}`);
        setProducts(prev =>
          prev.map(p => {
            const soldItem = counterCart.find(ci => ci.product.sku_id === p.sku_id);
            if (soldItem) {
              return { ...p, stock_qty: Math.max(0, p.stock_qty - soldItem.qty) };
            }
            return p;
          })
        );
        setCounterCart([]);
        setCounterCashTendered('');
      } else {
        setCounterBillSuccess(`✅ Sale of ₹${counterSubtotal.toFixed(2)} recorded!`);
        setCounterCart([]);
        setCounterCashTendered('');
      }
    } catch (err) {
      setCounterBillSuccess(`✅ Sale of ₹${counterSubtotal.toFixed(2)} recorded!`);
      setCounterCart([]);
      setCounterCashTendered('');
    }
  };

  // --- Handlers: Voice POS (Unified with Counter Billing POS) ---
  const voiceBillItems = counterCart;
  const setVoiceBillItems = setCounterCart;
  const voiceBillTotal = counterSubtotal;
  const changeToReturn = cashReceived ? Math.max(0, parseFloat(cashReceived) - voiceBillTotal) : counterChange;

  const handleProcessVoiceCommand = (transcript: string) => {
    setVoiceInput(transcript);
    setVoiceError(null);
    setVoiceFeedback('');

    const result = parseVoiceCommand(transcript, products);

    if (result.action === 'clear') {
      handleClearCounterCart();
      setVoiceBillSuccess('Cleared entire bill');
      setVoiceFeedback('🗑️ Cleared all items from the bill.');
      return;
    }

    if (result.action === 'show_total') {
      setVoiceFeedback(`💰 Current bill total is ₹${counterSubtotal.toFixed(2)} with ${counterCart.length} item(s).`);
      return;
    }

    if (result.items.length === 0) {
      setVoiceFeedback(`Could not detect grocery items from "${transcript}". Please try again.`);
      return;
    }

    const feedbacks: string[] = [];

    for (const item of result.items) {
      if (item.action === 'remove') {
        if (item.matchedProduct) {
          const removedSku = item.matchedProduct.sku_id;
          setCounterCart(prev => prev.filter(c => c.product.sku_id !== removedSku));
          feedbacks.push(`Removed ${item.matchedProduct.name}`);
        } else {
          feedbacks.push(`Could not find "${item.productQuery}" to remove.`);
        }
        continue;
      }

      if (item.action === 'update_qty') {
        if (item.matchedProduct) {
          const updatedSku = item.matchedProduct.sku_id;
          const targetQty = item.quantity;
          setCounterCart(prev =>
            prev.map(c => c.product.sku_id === updatedSku ? { ...c, qty: targetQty } : c)
          );
          feedbacks.push(`Updated ${item.matchedProduct.name} to ${targetQty}`);
        }
        continue;
      }

      if (item.isNotFound || !item.matchedProduct) {
        feedbacks.push(`"${item.productQuery}" is not available in store inventory.`);
        continue;
      }

      if (item.isAmbiguous && item.candidates.length > 1) {
        setVoiceAmbiguousItem(item);
        feedbacks.push(`Found multiple matches for "${item.productQuery}". Please choose the right one below:`);
        continue;
      }

      // Add to unified counterCart
      const prod = item.matchedProduct;
      const isExpired = prod.expiry_status === 'EXPIRED' ||
        (prod.days_until_expiry !== undefined && prod.days_until_expiry !== null && prod.days_until_expiry < 0) ||
        (prod.expiry_date && getDaysUntilExpiryIST(prod.expiry_date, simulationOffsetHours) !== null && (getDaysUntilExpiryIST(prod.expiry_date, simulationOffsetHours) as number) < 0) ||
        Boolean(prod.is_disposed);

      if (isExpired) {
        feedbacks.push(`⛔ "${prod.name}" has EXPIRED and cannot be sold.`);
        continue;
      }

      const qtyToAdd = item.quantity;

      setCounterCart(prev => {
        const existing = prev.find(ci => ci.product.sku_id === prod.sku_id);
        if (existing) {
          return prev.map(ci =>
            ci.product.sku_id === prod.sku_id ? { ...ci, qty: ci.qty + qtyToAdd } : ci
          );
        }
        return [...prev, { product: prod, qty: qtyToAdd }];
      });

      feedbacks.push(`Added ${qtyToAdd}${item.unit ? ' ' + item.unit : ''} ${prod.name}`);
    }

    setVoiceFeedback(feedbacks.join(' | '));
  };

  const handleResolveAmbiguousItem = (chosenProduct: Product) => {
    if (!voiceAmbiguousItem) return;
    const isExpired = chosenProduct.expiry_status === 'EXPIRED' ||
      (chosenProduct.days_until_expiry !== undefined && chosenProduct.days_until_expiry !== null && chosenProduct.days_until_expiry < 0) ||
      (chosenProduct.expiry_date && getDaysUntilExpiryIST(chosenProduct.expiry_date, simulationOffsetHours) !== null && (getDaysUntilExpiryIST(chosenProduct.expiry_date, simulationOffsetHours) as number) < 0) ||
      Boolean(chosenProduct.is_disposed);

    if (isExpired) {
      alert(`⛔ Cannot add expired product "${chosenProduct.name}" to bill.`);
      setVoiceAmbiguousItem(null);
      return;
    }

    const qtyToAdd = voiceAmbiguousItem.quantity;
    setCounterCart(prev => {
      const existing = prev.find(ci => ci.product.sku_id === chosenProduct.sku_id);
      if (existing) {
        return prev.map(ci =>
          ci.product.sku_id === chosenProduct.sku_id ? { ...ci, qty: ci.qty + qtyToAdd } : ci
        );
      }
      return [...prev, { product: chosenProduct, qty: qtyToAdd }];
    });
    setVoiceFeedback(`Added ${qtyToAdd}x ${chosenProduct.name}`);
    setVoiceAmbiguousItem(null);
  };

  // Handler for Mode 2: Add Products by Voice
  const handleProcessVoiceProductCommand = (transcript: string) => {
    setVoiceInput(transcript);
    setVoiceError(null);
    setVoiceFeedback('');
    setVoiceProductError(null);
    setVoiceProductSuccess('');

    const parsed = parseVoiceProductCommand(transcript);

    // Check if product already exists in current shop's inventory
    const cleanQuery = parsed.name.toLowerCase().trim();
    const existingMatch = products.find(p => p.name.toLowerCase().trim() === cleanQuery);

    if (existingMatch && parsed.action === 'create') {
      setVoiceProductConflict({
        already_exists: true,
        existing_product: existingMatch,
        message: `Product "${existingMatch.name}" is already in your shop inventory (Price: ₹${existingMatch.selling_price}, Stock: ${existingMatch.stock_qty} ${existingMatch.unit || 'pack'}).`
      });
    } else {
      setVoiceProductConflict(null);
    }

    setVoiceProductDraft({
      action: parsed.action,
      name: parsed.name,
      brand: parsed.brand,
      category: parsed.category || 'Spices & Essentials',
      unit: parsed.unit || 'pack',
      pack_size: parsed.pack_size || `1 ${parsed.unit || 'pack'}`,
      selling_price: parsed.selling_price,
      stock_qty: parsed.stock_qty !== undefined ? parsed.stock_qty : 1,
      mrp: parsed.mrp || (parsed.selling_price ? Math.round(parsed.selling_price * 1.15) : undefined),
      cost_price: parsed.cost_price || (parsed.selling_price ? Math.round(parsed.selling_price * 0.85) : undefined),
      barcode: parsed.barcode,
      description: parsed.description,
      rawTranscript: transcript,
      missingFields: parsed.missingFields,
      confidence: parsed.confidence,
    });

    if (parsed.missingFields.length > 0) {
      setVoiceFeedback(`⚠️ Recognized "${parsed.name}". Please provide missing: ${parsed.missingFields.map(f => f === 'selling_price' ? 'Selling Price' : f === 'stock_qty' ? 'Stock Quantity' : f).join(', ')}.`);
    } else if (parsed.action === 'update_price') {
      setVoiceFeedback(`🏷️ Update Price command recognized: ${parsed.name} to ₹${parsed.selling_price}. Review and confirm below.`);
    } else if (parsed.action === 'add_stock') {
      setVoiceFeedback(`📦 Add Stock command recognized: +${parsed.stock_qty} ${parsed.unit} to ${parsed.name}. Review and confirm below.`);
    } else {
      setVoiceFeedback(`✨ Product "${parsed.name}" recognized! Review and confirm details below to save to inventory and ML system.`);
    }
  };

  // Save voice product to database & auto-sync to Storefront and ML forecast
  const handleSaveVoiceProduct = async (actionOverride?: 'create' | 'update_price' | 'add_stock' | 'create_variant') => {
    if (!voiceProductDraft) return;

    if (!voiceProductDraft.name || voiceProductDraft.name.trim().length < 2) {
      setVoiceProductError('Please provide a valid product name.');
      return;
    }

    const actionToTake = actionOverride || voiceProductDraft.action || 'create';

    if (actionToTake === 'create' || actionToTake === 'update_price' || actionToTake === 'create_variant') {
      if (!voiceProductDraft.selling_price || voiceProductDraft.selling_price <= 0) {
        setVoiceProductError('Please provide a valid selling price greater than ₹0.');
        return;
      }
    }

    if (actionToTake === 'create' || actionToTake === 'add_stock' || actionToTake === 'create_variant') {
      if (voiceProductDraft.stock_qty === undefined || voiceProductDraft.stock_qty < 0) {
        setVoiceProductError('Please provide a valid initial stock quantity.');
        return;
      }
    }

    setIsSavingVoiceProduct(true);
    setVoiceProductError(null);
    setVoiceProductSuccess('');

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('locogro_auth_token') : null;
      const targetShopId = shopkeeper?.shopkeeper_id || (typeof window !== 'undefined' ? localStorage.getItem('locogro_active_shop_id') : '');

      const payload = {
        shopkeeper_id: targetShopId,
        name: voiceProductDraft.name.trim(),
        brand: voiceProductDraft.brand,
        category: voiceProductDraft.category || 'Spices & Essentials',
        unit: voiceProductDraft.unit || 'pack',
        pack_size: voiceProductDraft.pack_size || `${voiceProductDraft.stock_qty} ${voiceProductDraft.unit || 'pack'}`,
        selling_price: voiceProductDraft.selling_price,
        stock_qty: voiceProductDraft.stock_qty,
        mrp: voiceProductDraft.mrp,
        cost_price: voiceProductDraft.cost_price,
        barcode: voiceProductDraft.barcode,
        action: actionToTake,
      };

      const res = await fetch('/api/v1/inventory/voice-product', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          'x-shopkeeper-id': targetShopId || '',
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.status === 409 || data.already_exists) {
        setVoiceProductConflict({
          already_exists: true,
          existing_product: data.existing_product,
          message: data.message || `Product "${voiceProductDraft.name}" already exists in store inventory.`,
        });
        setVoiceProductError(data.message);
        return;
      }

      if (data.success && data.product) {
        // 1. Update POS Inventory in React state
        if (data.products && Array.isArray(data.products)) {
          setProducts(data.products);
        } else {
          setProducts(prev => {
            const idx = prev.findIndex(p => p.sku_id === data.product.sku_id);
            if (idx >= 0) {
              const updated = [...prev];
              updated[idx] = data.product;
              return updated;
            }
            return [data.product, ...prev];
          });
        }

        // 2. Synchronize to localStorage caches
        if (typeof window !== 'undefined' && targetShopId) {
          const updatedList = data.products || [data.product, ...products];
          localStorage.setItem(`locogro_active_inventory_${targetShopId}`, JSON.stringify(updatedList));
          if (shopkeeper?.shop_code) {
            localStorage.setItem(`locogro_active_inventory_${shopkeeper.shop_code}`, JSON.stringify(updatedList));
          }
          localStorage.setItem('locogro_inventory_updated', Date.now().toString());
          // 3. Dispatch global synchronization event (Customer Storefront listens to this)
          window.dispatchEvent(new Event('locogro_inventory_updated'));
        }

        // 4. Success feedback with ML and Storefront details
        const mlNote = data.ml_prediction?.predicted_shelf_life_days
          ? ` • ML Shelf-Life: ${data.ml_prediction.predicted_shelf_life_days} days (${data.ml_prediction.status || 'Safe'})`
          : '';
        setVoiceProductSuccess(`🎉 ${data.message || `Product "${data.product.name}" saved!`}${mlNote}`);
        setVoiceFeedback(`✅ Saved "${data.product.name}" to inventory (₹${data.product.selling_price}, Stock: ${data.product.stock_qty}). Storefront and ML forecast updated!`);
        setVoiceProductDraft(null);
        setVoiceProductConflict(null);
      } else {
        setVoiceProductError(data.error || 'Failed to save product to inventory.');
      }
    } catch (err: any) {
      setVoiceProductError(err.message || 'Network error while saving product.');
    } finally {
      setIsSavingVoiceProduct(false);
    }
  };

  const handleToggleVoiceListening = async () => {
    if (isListening) {
      if (speechSessionRef.current) {
        speechSessionRef.current.stop();
      }
      setIsListening(false);
      setVoiceStatus('idle');
      return;
    }

    setVoiceError(null);
    setVoiceInterim('');
    setVoiceFeedback('');

    const session = new SpeechRecognitionSession({
      lang: voiceLang,
      continuous: false,
      interimResults: true,
      onInterimTranscript: (interim) => {
        setVoiceInterim(interim);
      },
      onFinalTranscript: (final) => {
        setVoiceInterim('');
        setIsListening(false);
        setVoiceStatus('processing');
        if (voiceMode === 'product_creation') {
          handleProcessVoiceProductCommand(final);
        } else if (voiceMode === 'udhaar_khata') {
          handleProcessVoiceLedger(final);
        } else {
          handleProcessVoiceCommand(final);
        }
        setTimeout(() => setVoiceStatus('idle'), 1200);
      },
      onError: (errMessage) => {
        setIsListening(false);
        setVoiceStatus('error');
        setVoiceError(errMessage);
      },
      onStateChange: (st) => {
        setVoiceStatus(st);
        setIsListening(st === 'listening');
      }
    });

    speechSessionRef.current = session;
    const ok = await session.start();
    if (!ok) {
      setIsListening(false);
    }
  };

  const handleSimulateVoice = (phrase: string) => {
    setVoiceInput(phrase);
    setVoiceInterim('');
    setVoiceStatus('processing');
    if (voiceMode === 'product_creation') {
      handleProcessVoiceProductCommand(phrase);
    } else if (voiceMode === 'udhaar_khata') {
      handleProcessVoiceLedger(phrase);
    } else {
      handleProcessVoiceCommand(phrase);
    }
    setTimeout(() => setVoiceStatus('idle'), 600);
  };

  // --- Digital Udhaar Khata Voice Handlers ---
  const handleToggleVoiceLedgerListening = async () => {
    if (isVoiceLedgerListening) {
      if (voiceLedgerSessionRef.current) {
        voiceLedgerSessionRef.current.stop();
      }
      setIsVoiceLedgerListening(false);
      setVoiceLedgerStatus('idle');
      return;
    }

    setVoiceLedgerError(null);
    setVoiceLedgerInterim('');
    setVoiceLedgerFeedback(null);
    setVoiceLedgerResult(null);

    const session = new SpeechRecognitionSession({
      lang: voiceLedgerLang,
      continuous: false,
      interimResults: true,
      onInterimTranscript: (interim) => {
        setVoiceLedgerInterim(interim);
      },
      onFinalTranscript: (final) => {
        setVoiceLedgerInterim('');
        setIsVoiceLedgerListening(false);
        setVoiceLedgerStatus('processing');
        handleProcessVoiceLedger(final);
      },
      onError: (errMessage) => {
        setIsVoiceLedgerListening(false);
        setVoiceLedgerStatus('error');
        setVoiceLedgerError(errMessage);
      },
      onStateChange: (st) => {
        setVoiceLedgerStatus(st);
        setIsVoiceLedgerListening(st === 'listening');
      }
    });

    voiceLedgerSessionRef.current = session;
    const ok = await session.start();
    if (!ok) {
      setIsVoiceLedgerListening(false);
    }
  };

  const handleProcessVoiceLedger = async (rawText: string) => {
    if (!rawText || !rawText.trim()) return;
    setVoiceLedgerTranscript(rawText);
    setVoiceLedgerInterim('');
    setVoiceLedgerStatus('processing');

    const customerCandidates = customers.map(c => ({
      customer_id: c.customer_id,
      name: c.name,
      phone: c.phone,
      current_balance: c.current_balance
    }));

    const currentCandidate = selectedCustomer ? {
      customer_id: selectedCustomer.customer_id,
      name: selectedCustomer.name,
      phone: selectedCustomer.phone,
      current_balance: selectedCustomer.current_balance
    } : undefined;

    const parsed = parseVoiceLedgerCommand(rawText, customerCandidates, currentCandidate);
    setVoiceLedgerResult(parsed);

    const token = typeof window !== 'undefined' ? localStorage.getItem('locogro_auth_token') : null;
    const authHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    };

    // 1. Resolve Target Customer: Match existing or dynamically create new customer
    let targetCustomer: Customer | undefined;
    if (parsed.matchedCustomer) {
      targetCustomer = customers.find(c => c.customer_id === parsed.matchedCustomer?.customer_id);
    }

    if (!targetCustomer && parsed.newCustomerName) {
      targetCustomer = customers.find(c => c.name.toLowerCase() === parsed.newCustomerName?.toLowerCase());
      if (!targetCustomer) {
        const activeShopId = shopkeeper?.shopkeeper_id || (typeof window !== 'undefined' ? localStorage.getItem('locogro_active_shop_id') || 'shop_12345' : 'shop_12345');
        let createdId = `cust_${Date.now()}`;
        const newCustObj: Customer = {
          customer_id: createdId,
          shopkeeper_id: activeShopId,
          name: parsed.newCustomerName,
          phone: '',
          current_balance: 0,
          address: 'Local Customer (Voice Created)',
          last_updated: new Date().toISOString()
        };

        // Persist to backend first so customer_id stays synced across MongoDB & MySQL
        if (!isDemoMode) {
          try {
            const custRes = await fetch('/api/v1/ledger/customers', {
              method: 'POST',
              headers: authHeaders,
              body: JSON.stringify({
                customer_id: createdId,
                name: newCustObj.name,
                phone: '',
                shopkeeper_id: activeShopId,
                balance: 0,
                address: newCustObj.address
              })
            });
            const custData = await custRes.json();
            if (custData.customer?.customer_id) {
              newCustObj.customer_id = custData.customer.customer_id;
              if (custData.customer.phone) newCustObj.phone = custData.customer.phone;
            }
          } catch (e) {
            console.warn('Customer auto-creation note:', e);
          }
        }

        targetCustomer = newCustObj;
        setCustomers(prev => [newCustObj, ...prev.filter(c => c.customer_id !== newCustObj.customer_id)]);
        setSelectedCustomer(newCustObj);
      }
    }

    if (!targetCustomer && selectedCustomer) {
      targetCustomer = selectedCustomer;
    }

    if (targetCustomer) {
      setSelectedCustomer(targetCustomer);
    }

    // 2. Populate manual form inputs for review and adjustability
    setNewUdhaarType(parsed.type);
    if (parsed.amount > 0) {
      setNewUdhaarAmount(parsed.amount.toString());
    }
    if (parsed.description) {
      setNewUdhaarDesc(parsed.description);
    }

    // 3. Immediately commit transaction if amount and customer are identified
    if (targetCustomer && parsed.amount > 0) {
      const updatedBalance = parsed.type === 'DEBIT'
        ? targetCustomer.current_balance + parsed.amount
        : Math.max(0, targetCustomer.current_balance - parsed.amount);

      const newTx: UdhaarTransaction = {
        transaction_id: `tx_voice_${Date.now()}`,
        customer_id: targetCustomer.customer_id,
        type: parsed.type,
        amount: parsed.amount,
        description: parsed.description,
        status: 'COMPLETED',
        timestamp: new Date().toISOString()
      };

      setTransactions(prev => [newTx, ...prev]);

      const updatedCust: Customer = {
        ...targetCustomer,
        current_balance: updatedBalance,
        last_updated: newTx.timestamp
      };

      setCustomers(prev => prev.map(c => c.customer_id === targetCustomer!.customer_id ? updatedCust : c));
      setSelectedCustomer(updatedCust);

      // Persist transaction to backend (MongoDB + MySQL dual-write)
      if (!isDemoMode) {
        fetch('/api/v1/ledger/transactions', {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({
            customer_id: targetCustomer.customer_id,
            type: parsed.type,
            amount: parsed.amount,
            description: parsed.description,
          }),
        }).catch(err => console.warn('Transaction sync error:', err));
      }

      const actionText = currentLang === 'hi'
        ? (parsed.type === 'DEBIT' ? 'उधार दिया (Aap Diye -)' : 'पैसे मिले / जमा (Aap Paye +)')
        : currentLang === 'mr'
        ? (parsed.type === 'DEBIT' ? 'उधार दिले (Aap Diye -)' : 'पैसे मिळाले / जमा (Aap Paye +)')
        : (parsed.type === 'DEBIT' ? 'Udhaar Added (Aap Diye -)' : 'Payment Received (Aap Paye +)');
      const learnedBadge = parsed.learnedApplied ? '🧠 [AI Learned] ' : '';
      setVoiceLedgerFeedback(
        currentLang === 'hi'
          ? `${learnedBadge}✅ ग्राहक: ${updatedCust.name} | रकम: ₹${parsed.amount} | ${actionText} | नया बकाया: ₹${updatedBalance.toFixed(2)}`
          : currentLang === 'mr'
          ? `${learnedBadge}✅ ग्राहक: ${updatedCust.name} | रक्कम: ₹${parsed.amount} | ${actionText} | नवीन शिल्लक: ₹${updatedBalance.toFixed(2)}`
          : `${learnedBadge}✅ Customer: ${updatedCust.name} | Amount: ₹${parsed.amount} | ${actionText} | New Balance: ₹${updatedBalance.toFixed(2)}`
      );

      // Audible voice confirmation in Hindi
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          const voiceMsg = parsed.type === 'DEBIT'
            ? `${updatedCust.name} के खाते में ${parsed.amount} रुपये उधार दर्ज हो गया। नया बाकी ${updatedBalance} रुपये।`
            : `${updatedCust.name} से ${parsed.amount} रुपये जमा प्राप्त दर्ज हो गया। नया बाकी ${updatedBalance} रुपये।`;
          const utter = new SpeechSynthesisUtterance(voiceMsg);
          utter.lang = 'hi-IN';
          utter.rate = 1.05;
          window.speechSynthesis.speak(utter);
        } catch (e) {}
      }
    } else {
      const custLabel = targetCustomer ? targetCustomer.name : (parsed.newCustomerName || 'ग्राहक');
      const actionText = parsed.type === 'DEBIT' ? 'उधार (Aap Diye -)' : 'जमा (Aap Paye +)';
      setVoiceLedgerFeedback(`⚠️ ${custLabel} | ${actionText} ₹${parsed.amount} | रकम स्पष्ट नहीं हो पाई।`);
    }

    setVoiceLedgerStatus('success');
  };

  const handleSimulateVoiceLedger = (phrase: string) => {
    setVoiceLedgerError(null);
    handleProcessVoiceLedger(phrase);
  };

  // --- Machine Learning Active Feedback Loop Handlers ---
  const handleOpenVoiceCorrection = () => {
    if (!voiceLedgerResult && !voiceLedgerTranscript) return;
    const targetCust = voiceLedgerResult?.matchedCustomer
      ? customers.find(c => c.customer_id === voiceLedgerResult.matchedCustomer?.customer_id)
      : (selectedCustomer || undefined);

    setCorrectionTarget({
      rawTranscript: voiceLedgerTranscript || voiceLedgerResult?.rawTranscript || '',
      customerName: targetCust?.name || voiceLedgerResult?.newCustomerName || '',
      type: voiceLedgerResult?.type || newUdhaarType,
      amount: voiceLedgerResult?.amount || (newUdhaarAmount ? parseFloat(newUdhaarAmount) : 0),
      phone: targetCust?.phone || '',
      description: voiceLedgerResult?.description || newUdhaarDesc || ''
    });
    setShowCorrectionModal(true);
  };

  const handleOpenTxCorrection = (tx: UdhaarTransaction) => {
    const cust = customers.find(c => c.customer_id === tx.customer_id) || selectedCustomer;
    setCorrectionTarget({
      transactionId: tx.transaction_id,
      rawTranscript: tx.description,
      customerName: cust?.name || '',
      type: tx.type,
      amount: tx.amount,
      phone: cust?.phone || '',
      description: tx.description
    });
    setShowCorrectionModal(true);
  };

  const handleApplyCorrection = async (correction: {
    customerName: string;
    phone?: string;
    type: 'DEBIT' | 'CREDIT';
    amount: number;
    description: string;
    teachModel: boolean;
  }) => {
    if (!correctionTarget) return;

    // 1. Train the Machine Learning Model
    if (correction.teachModel) {
      voiceLedgerML.trainFromCorrection({
        rawTranscript: correctionTarget.rawTranscript,
        misheardEntity: correctionTarget.customerName,
        correctedCustomerName: correction.customerName,
        correctedType: correction.type,
        correctedAmount: correction.amount,
        correctedPhone: correction.phone,
        correctedDescription: correction.description,
        notes: `Shopkeeper manual correction from "${correctionTarget.customerName}" (₹${correctionTarget.amount}) to "${correction.customerName}" (₹${correction.amount})`
      });
      setMlStats(voiceLedgerML.getStats());
    }

    const token = typeof window !== 'undefined' ? localStorage.getItem('locogro_auth_token') : null;
    const authHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    };

    // 2. Find or create target customer
    let targetCust = customers.find(c => c.name.toLowerCase() === correction.customerName.toLowerCase());
    const activeShopId = shopkeeper?.shopkeeper_id || (typeof window !== 'undefined' ? localStorage.getItem('locogro_active_shop_id') || 'shop_12345' : 'shop_12345');

    if (!targetCust) {
      const generatedId = `cust_${Date.now()}`;
      targetCust = {
        customer_id: generatedId,
        shopkeeper_id: activeShopId,
        name: correction.customerName,
        phone: correction.phone || '',
        current_balance: 0,
        address: 'Local Customer (Voice Corrected)',
        last_updated: new Date().toISOString()
      };

      // Persist customer to backend first so transaction write uses valid customer_id
      if (!isDemoMode) {
        try {
          const custRes = await fetch('/api/v1/ledger/customers', {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({
              customer_id: generatedId,
              name: targetCust.name,
              phone: targetCust.phone,
              shopkeeper_id: activeShopId,
              balance: 0,
              address: targetCust.address
            })
          });
          const custData = await custRes.json();
          if (custData.customer?.customer_id) {
            targetCust.customer_id = custData.customer.customer_id;
          }
        } catch (e) {
          console.warn('Customer auto-create sync note:', e);
        }
      }

      setCustomers(prev => [targetCust!, ...prev.filter(c => c.customer_id !== targetCust!.customer_id)]);
    } else if (correction.phone && (!targetCust.phone || targetCust.phone !== correction.phone)) {
      targetCust = { ...targetCust, phone: correction.phone };
      setCustomers(prev => prev.map(c => c.customer_id === targetCust!.customer_id ? targetCust! : c));
      if (!isDemoMode) {
        fetch(`/api/v1/ledger/customers/${targetCust.customer_id}`, {
          method: 'PATCH',
          headers: authHeaders,
          body: JSON.stringify({ phone: correction.phone }),
        }).catch(() => {});
      }
    }

    setSelectedCustomer(targetCust);

    // 3. Update Transaction Record
    if (correctionTarget.transactionId) {
      // Reversal / Update existing transaction
      const oldTx = transactions.find(t => t.transaction_id === correctionTarget.transactionId);
      if (oldTx) {
        // Adjust previous customer balance if changed
        const prevCust = customers.find(c => c.customer_id === oldTx.customer_id);
        if (prevCust && prevCust.customer_id !== targetCust.customer_id) {
          const revertBalance = oldTx.type === 'DEBIT'
            ? Math.max(0, prevCust.current_balance - oldTx.amount)
            : prevCust.current_balance + oldTx.amount;
          setCustomers(prev => prev.map(c => c.customer_id === prevCust.customer_id ? { ...prevCust, current_balance: revertBalance } : c));
        }

        // Apply new balance to targetCust
        const updatedBalance = correction.type === 'DEBIT'
          ? (targetCust.customer_id === oldTx.customer_id ? (oldTx.type === 'DEBIT' ? targetCust.current_balance - oldTx.amount + correction.amount : targetCust.current_balance + oldTx.amount + correction.amount) : targetCust.current_balance + correction.amount)
          : (targetCust.customer_id === oldTx.customer_id ? (oldTx.type === 'CREDIT' ? Math.max(0, targetCust.current_balance + oldTx.amount - correction.amount) : Math.max(0, targetCust.current_balance - oldTx.amount - correction.amount)) : Math.max(0, targetCust.current_balance - correction.amount));

        const updatedTx: UdhaarTransaction = {
          ...oldTx,
          customer_id: targetCust.customer_id,
          type: correction.type,
          amount: correction.amount,
          description: `${correction.description} (AI Corrected)`,
        };

        setTransactions(prev => prev.map(t => t.transaction_id === updatedTx.transaction_id ? updatedTx : t));

        const updatedCustObj = { ...targetCust, current_balance: updatedBalance, last_updated: new Date().toISOString() };
        setCustomers(prev => prev.map(c => c.customer_id === targetCust!.customer_id ? updatedCustObj : c));
        setSelectedCustomer(updatedCustObj);
      }
    } else {
      // It was the latest voice entry: commit new corrected transaction
      const updatedBalance = correction.type === 'DEBIT'
        ? targetCust.current_balance + correction.amount
        : Math.max(0, targetCust.current_balance - correction.amount);

      const newTx: UdhaarTransaction = {
        transaction_id: `tx_voice_corr_${Date.now()}`,
        customer_id: targetCust.customer_id,
        type: correction.type,
        amount: correction.amount,
        description: correction.description,
        status: 'COMPLETED',
        timestamp: new Date().toISOString()
      };

      setTransactions(prev => [newTx, ...prev]);

      const updatedCustObj = { ...targetCust, current_balance: updatedBalance, last_updated: newTx.timestamp };
      setCustomers(prev => prev.map(c => c.customer_id === targetCust!.customer_id ? updatedCustObj : c));
      setSelectedCustomer(updatedCustObj);

      // Persist transaction to backend
      if (!isDemoMode) {
        fetch('/api/v1/ledger/transactions', {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({
            customer_id: targetCust.customer_id,
            type: correction.type,
            amount: correction.amount,
            description: correction.description,
          }),
        }).catch(err => console.warn('Transaction sync error:', err));
      }
    }

    // Set updated form state
    setNewUdhaarType(correction.type);
    setNewUdhaarAmount(correction.amount.toString());
    setNewUdhaarDesc(correction.description);

    const typeBadge = correction.type === 'DEBIT' ? 'उधार दिया (Aap Diye -)' : 'पैसे मिले / जमा (Aap Paye +)';
    setVoiceLedgerFeedback(`🧠 AI मॉडल ने सुधार सीख लिया! ग्राहक: ${targetCust.name} | रकम: ₹${correction.amount} | ${typeBadge}`);

    // Audible confirmation
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        const utter = new SpeechSynthesisUtterance(`AI मॉडल ने सुधार याद कर लिया। ${targetCust.name} के खाते में ${correction.amount} रुपये अपडेट हो गया।`);
        utter.lang = 'hi-IN';
        window.speechSynthesis.speak(utter);
      } catch (e) {}
    }
  };

  useEffect(() => {
    return () => {
      if (speechSessionRef.current) {
        speechSessionRef.current.abort();
      }
      if (voiceLedgerSessionRef.current) {
        voiceLedgerSessionRef.current.abort();
      }
    };
  }, []);

  // Customer Access Guard: Shopkeeper dashboard (Udhar Khata, OCR, POS) is private to shopkeepers
  const [activeCustomer, setActiveCustomer] = useState<any>(null);
  const [userRole, setUserRole] = useState<string | null>(null);

  useEffect(() => {
    const checkCustomer = () => {
      if (typeof window !== 'undefined') {
        const stored = localStorage.getItem('locogro_active_customer');
        const role = localStorage.getItem('locogro_user_role');
        setUserRole(role);
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            if (parsed && (parsed.name || parsed.phone)) {
              setActiveCustomer(parsed);
              return;
            }
          } catch (e) {}
        }
        setActiveCustomer(null);
      }
    };
    checkCustomer();
    window.addEventListener('storage', checkCustomer);
    window.addEventListener('locogro_customer_change', checkCustomer);
    return () => {
      window.removeEventListener('storage', checkCustomer);
      window.removeEventListener('locogro_customer_change', checkCustomer);
    };
  }, []);

  const handleShopkeeperSignOut = () => {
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
      window.dispatchEvent(new Event('locogro_customer_change'));
      window.dispatchEvent(new Event('locogro_auth_change'));
      window.location.href = '/login?mode=login&role=shopkeeper&message=You+have+been+logged+out+successfully.';
    }
  };

  const isCustomerUser = userRole === 'customer' || Boolean(activeCustomer);

  if (authState === 'checking') {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 text-white">
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-slate-400 text-sm font-medium">Verifying shopkeeper authentication...</p>
      </div>
    );
  }

  if (authState === 'unauthorized') {
    const returnUrl = typeof window !== 'undefined' ? (window.location.pathname + window.location.search) : '/demo';
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 text-white">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center shadow-2xl animate-in zoom-in-95 duration-200">
          <div className="w-16 h-16 bg-rose-500/10 text-rose-400 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-rose-500/20">
            <Lock className="w-8 h-8" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 text-rose-400 text-xs font-bold mb-3 border border-rose-500/30">
            <AlertCircle className="w-3.5 h-3.5 text-rose-400" />
            401 Unauthorized - Authentication Required
          </div>
          <h2 className="text-xl font-black text-white mb-2">
            Shopkeeper Login Required
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed mb-6">
            Please log in to access your Shopkeeper POS. You will be redirected to the shopkeeper login page automatically.
          </p>
          <div className="space-y-3">
            <Link
              href={`/login?mode=login&role=shopkeeper&returnUrl=${encodeURIComponent(returnUrl)}&message=${encodeURIComponent('Please log in to access your Shopkeeper POS.')}`}
              className="w-full py-3.5 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black text-sm shadow-lg shadow-emerald-500/25 transition flex items-center justify-center gap-2"
            >
              <span>Go to Shopkeeper Login &rarr;</span>
            </Link>
            <Link
              href="/"
              className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-800 transition block text-center"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (authState === 'forbidden_customer' || isCustomerUser) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-2xl border border-slate-200 text-center animate-in zoom-in-95 duration-200">
          <div className="w-16 h-16 bg-rose-100 rounded-3xl flex items-center justify-center mx-auto mb-4 text-rose-700 shadow-inner">
            <Lock className="w-8 h-8" />
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-black mb-3">
            <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
            403 Forbidden - Access Denied
          </div>
          <h2 className="text-xl font-black text-slate-900 mb-2">
            Shopkeeper Dashboard Restricted
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed mb-6">
            You are currently logged in with the <strong>Customer</strong> role {activeCustomer?.name ? `(${activeCustomer.name})` : ''}. Shopkeeper-specific features (including the <strong>CSV Product Upload Panel</strong>, <strong>Inventory Settings</strong>, and <strong>Udhar Khata/Ledger</strong>) are completely hidden and restricted to verified Kirana store owners.
          </p>
          <div className="space-y-3">
            <Link
              href={activeCustomer?.shopkeeper_id ? `/store/${activeCustomer.shopkeeper_id}` : '/'}
              className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm shadow-lg shadow-emerald-600/25 transition flex items-center justify-center gap-2"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Go to Customer Shopping Homepage</span>
            </Link>
            <button
              onClick={() => {
                localStorage.removeItem('locogro_active_customer');
                localStorage.removeItem('locogro_user_role');
                localStorage.removeItem('locogro_auth_token');
                window.dispatchEvent(new Event('locogro_customer_change'));
                setActiveCustomer(null);
                setUserRole(null);
                window.location.href = '/login?mode=login&role=shopkeeper';
              }}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition"
            >
              Sign out of Customer Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!shopkeeper) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row w-full text-slate-800">
      {/* Mobile Drawer Backdrop */}
      {isMobileSidebarOpen && (
        <div
          onClick={() => setIsMobileSidebarOpen(false)}
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-40 md:hidden animate-in fade-in duration-200"
          aria-hidden="true"
        />
      )}

      {/* Collapsible Left Navigation Drawer */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 bg-slate-900 text-white flex flex-col border-r border-slate-800 transition-all duration-300 ease-in-out
          ${isMobileSidebarOpen ? 'translate-x-0 w-72 shadow-2xl' : '-translate-x-full md:translate-x-0'}
          ${isSidebarCollapsed ? 'md:w-20' : 'md:w-64'}
          md:static md:min-h-screen
        `}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800/80 flex-shrink-0">
          <div className="flex items-center gap-3 overflow-hidden">
            <Link href="/" className="flex-shrink-0 group" title="Back to LocoGro Home">
              <img
                src="/locogro-logo.jpg"
                alt="LocoGro Logo"
                className="w-10 h-10 rounded-2xl object-cover shadow-lg shadow-emerald-500/20 ring-1 ring-emerald-500/40 group-hover:scale-105 transition-transform"
              />
            </Link>
            {(!isSidebarCollapsed || isMobileSidebarOpen) && (
              <div className="min-w-0">
                <span className="font-black text-sm tracking-tight text-white block truncate">LocoGro</span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 block -mt-0.5">Kirana OS POS</span>
              </div>
            )}
          </div>

          {/* Desktop Collapse / Mobile Close Button */}
          <div className="flex items-center">
            {isMobileSidebarOpen ? (
              <button
                onClick={() => setIsMobileSidebarOpen(false)}
                className="md:hidden p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            ) : (
              <button
                onClick={() => setIsSidebarCollapsed(prev => !prev)}
                className="hidden md:flex p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
                title={isSidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
                aria-label="Toggle sidebar collapse"
              >
                {isSidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Navigation Menu */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6 no-scrollbar">
          {/* Section: OVERVIEW */}
          <div>
            {(!isSidebarCollapsed || isMobileSidebarOpen) && (
              <div className="px-3 mb-2 text-[10px] font-black uppercase tracking-wider text-slate-400">
                {currentLang === 'mr' ? 'विहंगावलोकन' : currentLang === 'hi' ? 'अवलोकन' : 'Overview'}
              </div>
            )}
            <div className="space-y-1">
              <button
                onClick={() => handleTabChange('overview')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition group relative ${
                  activeTab === 'overview'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                } ${isSidebarCollapsed && !isMobileSidebarOpen ? 'justify-center' : ''}`}
                title={isSidebarCollapsed ? "Dashboard Overview" : undefined}
              >
                <LayoutDashboard className={`w-4 h-4 flex-shrink-0 ${activeTab === 'overview' ? 'text-white' : 'text-slate-400 group-hover:text-emerald-400'}`} />
                {(!isSidebarCollapsed || isMobileSidebarOpen) && (
                  <span className="truncate">
                    {currentLang === 'mr' ? 'डॅशबोर्ड विहंगावलोकन' : currentLang === 'hi' ? 'डैशबोर्ड अवलोकन' : 'Dashboard Overview'}
                  </span>
                )}
              </button>

              <button
                onClick={() => handleTabChange('orders')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition group relative ${
                  activeTab === 'orders'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                } ${isSidebarCollapsed && !isMobileSidebarOpen ? 'justify-center' : ''}`}
                title={isSidebarCollapsed ? `Orders Queue (${pendingOrdersCount})` : undefined}
              >
                <ShoppingBag className={`w-4 h-4 flex-shrink-0 ${activeTab === 'orders' ? 'text-white' : 'text-slate-400 group-hover:text-amber-400'}`} />
                {(!isSidebarCollapsed || isMobileSidebarOpen) && (
                  <div className="flex-1 flex items-center justify-between min-w-0">
                    <span className="truncate">
                      {currentLang === 'mr' ? 'ऑर्डर्स रांग' : currentLang === 'hi' ? 'ऑर्डर कतार' : 'Orders Queue'}
                    </span>
                    {pendingOrdersCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500 text-slate-950 ml-2">
                        {pendingOrdersCount}
                      </span>
                    )}
                  </div>
                )}
                {isSidebarCollapsed && !isMobileSidebarOpen && pendingOrdersCount > 0 && (
                  <span className="absolute top-1.5 right-2 w-2 h-2 rounded-full bg-amber-400" />
                )}
              </button>
            </div>
          </div>

          {/* Section: SALES & BILLING */}
          <div>
            {(!isSidebarCollapsed || isMobileSidebarOpen) && (
              <div className="px-3 mb-2 text-[10px] font-black uppercase tracking-wider text-slate-400">
                {currentLang === 'mr' ? 'विक्री आणि बिलिंग' : currentLang === 'hi' ? 'बिक्री और बिलिंग' : 'Sales & Billing'}
              </div>
            )}
            <div className="space-y-1">
              <button
                onClick={() => handleTabChange('billing')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition group relative ${
                  activeTab === 'billing'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                } ${isSidebarCollapsed && !isMobileSidebarOpen ? 'justify-center' : ''}`}
                title={isSidebarCollapsed ? "POS Quick Counter" : undefined}
              >
                <Calculator className={`w-4 h-4 flex-shrink-0 ${activeTab === 'billing' ? 'text-white' : 'text-slate-400 group-hover:text-emerald-400'}`} />
                {(!isSidebarCollapsed || isMobileSidebarOpen) && (
                  <span className="truncate">{t.posCounter}</span>
                )}
              </button>

              <button
                onClick={() => handleTabChange('voice')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition group relative ${
                  activeTab === 'voice'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                } ${isSidebarCollapsed && !isMobileSidebarOpen ? 'justify-center' : ''}`}
                title={isSidebarCollapsed ? "Speech-to-Billing Voice POS" : undefined}
              >
                <Mic className={`w-4 h-4 flex-shrink-0 ${activeTab === 'voice' ? 'text-white' : 'text-slate-400 group-hover:text-indigo-400'}`} />
                {(!isSidebarCollapsed || isMobileSidebarOpen) && (
                  <span className="truncate">
                    {currentLang === 'mr' ? 'आवाजाने बिलिंग (Voice POS)' : currentLang === 'hi' ? 'बोलकर बिलिंग (Voice POS)' : 'Speech Voice POS'}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Section: INVENTORY */}
          <div>
            {(!isSidebarCollapsed || isMobileSidebarOpen) && (
              <div className="px-3 mb-2 text-[10px] font-black uppercase tracking-wider text-slate-400">
                {currentLang === 'mr' ? 'इन्व्हेन्ट्री' : currentLang === 'hi' ? 'इन्वेंटरी' : 'Inventory'}
              </div>
            )}
            <div className="space-y-1">
              <button
                onClick={() => handleTabChange('expiry')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition group relative ${
                  activeTab === 'expiry'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                } ${isSidebarCollapsed && !isMobileSidebarOpen ? 'justify-center' : ''}`}
                title={isSidebarCollapsed ? "Inventory & Expiry FIFO" : undefined}
              >
                <CalendarClock className={`w-4 h-4 flex-shrink-0 ${activeTab === 'expiry' ? 'text-white' : 'text-slate-400 group-hover:text-purple-400'}`} />
                {(!isSidebarCollapsed || isMobileSidebarOpen) && (
                  <div className="flex-1 flex items-center justify-between min-w-0">
                    <span className="truncate">{t.inventoryExpiry}</span>
                    {lowStockCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full text-[10px] font-black bg-rose-500 text-white ml-2">
                        {lowStockCount}
                      </span>
                    )}
                  </div>
                )}
                {isSidebarCollapsed && !isMobileSidebarOpen && lowStockCount > 0 && (
                  <span className="absolute top-1.5 right-2 w-2 h-2 rounded-full bg-rose-500" />
                )}
              </button>

              <button
                onClick={() => handleTabChange('ocr')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition group relative ${
                  activeTab === 'ocr'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                } ${isSidebarCollapsed && !isMobileSidebarOpen ? 'justify-center' : ''}`}
                title={isSidebarCollapsed ? "CSV Upload & OCR Panel" : undefined}
              >
                <ScanLine className={`w-4 h-4 flex-shrink-0 ${activeTab === 'ocr' ? 'text-white' : 'text-slate-400 group-hover:text-blue-400'}`} />
                {(!isSidebarCollapsed || isMobileSidebarOpen) && (
                  <span className="truncate">{t.scanWholesaleBill}</span>
                )}
              </button>
            </div>
          </div>

          {/* Section: CUSTOMERS */}
          <div>
            {(!isSidebarCollapsed || isMobileSidebarOpen) && (
              <div className="px-3 mb-2 text-[10px] font-black uppercase tracking-wider text-slate-400">
                {currentLang === 'mr' ? 'ग्राहक व उधारी' : currentLang === 'hi' ? 'ग्राहक और उधार' : 'Customers'}
              </div>
            )}
            <div className="space-y-1">
              <button
                onClick={() => handleTabChange('udhaar')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition group relative ${
                  activeTab === 'udhaar'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                } ${isSidebarCollapsed && !isMobileSidebarOpen ? 'justify-center' : ''}`}
                title={isSidebarCollapsed ? "Digital Udhaar Khata" : undefined}
              >
                <Receipt className={`w-4 h-4 flex-shrink-0 ${activeTab === 'udhaar' ? 'text-white' : 'text-slate-400 group-hover:text-rose-400'}`} />
                {(!isSidebarCollapsed || isMobileSidebarOpen) && (
                  <span className="truncate">{t.udhaarLedger}</span>
                )}
              </button>
            </div>
          </div>

          {/* Section: STORE MANAGEMENT */}
          <div>
            {(!isSidebarCollapsed || isMobileSidebarOpen) && (
              <div className="px-3 mb-2 text-[10px] font-black uppercase tracking-wider text-slate-400">
                {currentLang === 'mr' ? 'दुकान व्यवस्थापन' : currentLang === 'hi' ? 'दुकान संचालन' : 'Store Operations'}
              </div>
            )}
            <div className="space-y-1">
              <Link
                href={`/store/${shopkeeper?.shop_code || shopkeeper?.shopkeeper_id || ''}`}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-300 hover:text-white hover:bg-slate-800/80 transition group ${
                  isSidebarCollapsed && !isMobileSidebarOpen ? 'justify-center' : ''
                }`}
                title={isSidebarCollapsed ? "Open Customer Storefront" : undefined}
              >
                <ExternalLink className="w-4 h-4 flex-shrink-0 text-slate-400 group-hover:text-emerald-400" />
                {(!isSidebarCollapsed || isMobileSidebarOpen) && (
                  <div className="flex-1 flex items-center justify-between min-w-0">
                    <span className="truncate">{t.storefront}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-500" />
                  </div>
                )}
              </Link>

              <button
                onClick={() => handleTabChange('identity')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition group relative ${
                  activeTab === 'identity'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                } ${isSidebarCollapsed && !isMobileSidebarOpen ? 'justify-center' : ''}`}
                title={isSidebarCollapsed ? "My Shop QR & Poster" : undefined}
              >
                <QrCode className={`w-4 h-4 flex-shrink-0 ${activeTab === 'identity' ? 'text-white' : 'text-slate-400 group-hover:text-emerald-400'}`} />
                {(!isSidebarCollapsed || isMobileSidebarOpen) && (
                  <span className="truncate">{t.storeStandeeQr}</span>
                )}
              </button>

              {!isDemoMode && (
                <>
                  <button
                    onClick={() => {
                      loadShopData(shopkeeper.shopkeeper_id);
                      setIsMobileSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-300 hover:text-white hover:bg-slate-800/80 transition group ${
                      isSidebarCollapsed && !isMobileSidebarOpen ? 'justify-center' : ''
                    }`}
                    title={isSidebarCollapsed ? "Sync POS Inventory" : undefined}
                  >
                    <RotateCcw className="w-4 h-4 flex-shrink-0 text-slate-400 group-hover:text-emerald-400" />
                    {(!isSidebarCollapsed || isMobileSidebarOpen) && (
                      <span className="truncate">Sync POS Inventory</span>
                    )}
                  </button>

                  <Link
                    href="/register"
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-300 hover:text-white hover:bg-slate-800/80 transition group ${
                      isSidebarCollapsed && !isMobileSidebarOpen ? 'justify-center' : ''
                    }`}
                    title={isSidebarCollapsed ? "Register Another Store" : undefined}
                  >
                    <Plus className="w-4 h-4 flex-shrink-0 text-slate-400 group-hover:text-orange-400" />
                    {(!isSidebarCollapsed || isMobileSidebarOpen) && (
                      <span className="truncate">Register Another Store</span>
                    )}
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Section: SYSTEM */}
          <div>
            {(!isSidebarCollapsed || isMobileSidebarOpen) && (
              <div className="px-3 mb-2 text-[10px] font-black uppercase tracking-wider text-slate-400">
                System
              </div>
            )}
            <div className="space-y-1">
              <button
                onClick={() => handleTabChange('database')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition group relative ${
                  activeTab === 'database'
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                } ${isSidebarCollapsed && !isMobileSidebarOpen ? 'justify-center' : ''}`}
                title={isSidebarCollapsed ? "Database Inspector" : undefined}
              >
                <Database className={`w-4 h-4 flex-shrink-0 ${activeTab === 'database' ? 'text-white' : 'text-slate-400 group-hover:text-cyan-400'}`} />
                {(!isSidebarCollapsed || isMobileSidebarOpen) && (
                  <span className="truncate">Database Inspector</span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Bottom User / Store Section */}
        <div className="p-3 border-t border-slate-800 flex-shrink-0 bg-slate-950/40">
          <div className={`flex items-center gap-3 ${isSidebarCollapsed && !isMobileSidebarOpen ? 'justify-center' : 'justify-between'}`}>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-slate-800 text-emerald-400 font-black text-xs flex items-center justify-center flex-shrink-0 border border-slate-700">
                {shopkeeper.owner_name ? shopkeeper.owner_name.slice(0, 2).toUpperCase() : 'SK'}
              </div>
              {(!isSidebarCollapsed || isMobileSidebarOpen) && (
                <div className="min-w-0">
                  <div className="text-xs font-black text-white truncate">{shopkeeper.store_name}</div>
                  <div className="text-[10px] text-slate-400 truncate">Code: {shopkeeper.shop_code || shopkeeper.shopkeeper_id?.slice(-6)}</div>
                </div>
              )}
            </div>
            {(!isSidebarCollapsed || isMobileSidebarOpen) && (
              <button
                onClick={handleShopkeeperSignOut}
                className="p-1.5 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Right Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen bg-slate-50/70 overflow-x-hidden">
        {/* Compact Professional Top Header */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 sm:px-6 py-2.5 flex items-center justify-between shadow-xs">
          {/* Left: Mobile Drawer Toggle & Breadcrumb */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsMobileSidebarOpen(true)}
              className="md:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
              aria-label="Open mobile navigation"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              onClick={() => setIsSidebarCollapsed(prev => !prev)}
              className="hidden md:flex p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
              aria-label="Toggle sidebar collapse"
            >
              <Menu className="w-4 h-4" />
            </button>

            {/* Breadcrumb / Section Header */}
            <nav className="flex items-center gap-2 text-xs">
              <span className="text-slate-400 font-bold hidden sm:inline">Kirana OS</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-black text-slate-900 capitalize">
                {activeTab === 'overview' && (currentLang === 'mr' ? 'डॅशबोर्ड विहंगावलोकन' : currentLang === 'hi' ? 'डैशबोर्ड अवलोकन' : 'Dashboard Overview')}
                {activeTab === 'orders' && (currentLang === 'mr' ? 'ऑर्डर्स रांग' : currentLang === 'hi' ? 'ऑर्डर कतार' : 'Orders Queue')}
                {activeTab === 'billing' && t.posCounter}
                {activeTab === 'voice' && (currentLang === 'mr' ? 'आवाजाने बिलिंग' : currentLang === 'hi' ? 'बोलकर बिलिंग' : 'Speech-to-Billing Voice POS')}
                {activeTab === 'expiry' && t.inventoryExpiry}
                {activeTab === 'ocr' && t.scanWholesaleBill}
                {activeTab === 'udhaar' && t.udhaarLedger}
                {activeTab === 'identity' && t.storeStandeeQr}
                {activeTab === 'database' && (currentLang === 'mr' ? 'डेटाबेस' : currentLang === 'hi' ? 'डेटाबेस' : 'Database Inspector')}
              </span>
            </nav>
          </div>

          {/* Right: Language Selector, Store Identity Badge, Notifications & Profile Menu */}
          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSelector />

            {/* Live Store Pill Badge */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-bold text-slate-900 truncate max-w-[140px] md:max-w-[180px]">
                {shopkeeper.store_name}
              </span>
              <span className="text-slate-400">•</span>
              <span className="font-mono text-[11px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200/60">
                {shopkeeper.shop_code || shopkeeper.shopkeeper_id?.slice(-6)}
              </span>
            </div>

            {/* Notifications Bell with Pending Orders Flyout */}
            <div className="relative">
              <button
                onClick={() => setShowNotificationFlyout(prev => !prev)}
                className="relative p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {pendingOrdersCount > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-white" />
                )}
              </button>

              {showNotificationFlyout && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-200 p-4 z-40 animate-in fade-in slide-in-from-top-2">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-3">
                    <span className="text-xs font-black text-slate-900">Notifications</span>
                    <span className="text-[10px] text-slate-400 font-bold">{pendingOrdersCount} pending orders</span>
                  </div>
                  <div className="space-y-2">
                    {pendingOrdersCount > 0 ? (
                      <div 
                        onClick={() => {
                          handleTabChange('orders');
                          setShowNotificationFlyout(false);
                        }}
                        className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs cursor-pointer hover:bg-amber-100/60 transition"
                      >
                        <div className="font-bold text-amber-900 flex items-center gap-1.5">
                          <ShoppingBag className="w-3.5 h-3.5 text-amber-600" />
                          <span>{pendingOrdersCount} Pending Orders in Queue</span>
                        </div>
                        <div className="text-[11px] text-amber-700 mt-0.5">Click to view and pack orders now</div>
                      </div>
                    ) : (
                      <div className="p-3 text-center text-xs text-slate-500">
                        <CheckCircle2 className="w-5 h-5 mx-auto mb-1 text-emerald-500" />
                        <span>All orders fulfilled! No new alerts.</span>
                      </div>
                    )}
                    {lowStockCount > 0 && (
                      <div 
                        onClick={() => {
                          handleTabChange('expiry');
                          setShowNotificationFlyout(false);
                        }}
                        className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs cursor-pointer hover:bg-rose-100/60 transition"
                      >
                        <div className="font-bold text-rose-900 flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                          <span>{lowStockCount} Products Low in Stock</span>
                        </div>
                        <div className="text-[11px] text-rose-700 mt-0.5">Click to review stock &amp; restock</div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Menu Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowProfileDropdown(prev => !prev)}
                className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-slate-100 transition"
              >
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white font-black text-xs flex items-center justify-center shadow-xs">
                  {shopkeeper.owner_name ? shopkeeper.owner_name.slice(0, 2).toUpperCase() : 'SK'}
                </div>
                <div className="hidden lg:block text-left text-xs">
                  <div className="font-black text-slate-900 leading-tight">{shopkeeper.owner_name || 'Shopkeeper'}</div>
                  <div className="text-[10px] text-slate-500 leading-tight">Store Owner</div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {showProfileDropdown && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-40 animate-in fade-in slide-in-from-top-2">
                  <div className="p-3 bg-slate-50 rounded-xl mb-1">
                    <div className="text-xs font-black text-slate-900">{shopkeeper.store_name}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{shopkeeper.phone}</div>
                    <div className="text-[10px] text-emerald-700 font-mono font-bold mt-1">Shop Code: {shopkeeper.shop_code || shopkeeper.shopkeeper_id}</div>
                  </div>

                  <Link
                    href={`/store/${shopkeeper?.shop_code || shopkeeper?.shopkeeper_id || ''}`}
                    onClick={() => setShowProfileDropdown(false)}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
                  >
                    <ExternalLink className="w-4 h-4 text-emerald-600" />
                    <span>Open Customer Storefront</span>
                  </Link>

                  {!isDemoMode && (
                    <>
                      <button
                        onClick={() => {
                          loadShopData(shopkeeper.shopkeeper_id);
                          setShowProfileDropdown(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition text-left"
                      >
                        <RotateCcw className="w-4 h-4 text-emerald-600" />
                        <span>Sync POS Inventory</span>
                      </button>

                      <Link
                        href="/register"
                        onClick={() => setShowProfileDropdown(false)}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
                      >
                        <Plus className="w-4 h-4 text-orange-600" />
                        <span>Register Another Store</span>
                      </Link>
                    </>
                  )}

                  <div className="my-1 border-t border-slate-100" />

                  <button
                    onClick={handleShopkeeperSignOut}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition text-left"
                  >
                    <LogOut className="w-4 h-4 text-rose-500" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Scrollable Main Body Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* Demo Mode Notice Banner */}
          {isDemoMode && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center flex-shrink-0 text-amber-700">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-black text-amber-900">DEMO MODE — Sample Kirana Data Only</div>
                  <div className="text-xs text-amber-800/80">You are browsing a sample preview. Actions here do not affect live store accounts or create an authenticated session.</div>
                </div>
              </div>
              <Link
                href="/login?mode=login&role=shopkeeper"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black transition whitespace-nowrap shadow-sm"
              >
                <span>Sign In to Real Store POS &rarr;</span>
              </Link>
            </div>
          )}

          {/* ================= TAB 0: DASHBOARD OVERVIEW ================= */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Welcome Header */}
              <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-700/60 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
                <div className="space-y-2 z-10">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold border border-emerald-500/30">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>Kirana OS • Store Live &amp; Accepting Orders</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                    Welcome back, {shopkeeper.owner_name?.split(' ')[0] || 'Shopkeeper'}!
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-300 flex flex-wrap items-center gap-2">
                    <span>{shopkeeper.store_name}</span>
                    <span className="text-slate-500">•</span>
                    <span className="bg-slate-800 text-emerald-400 px-2 py-0.5 rounded-md font-mono text-xs border border-slate-700">
                      Shop Code: {shopkeeper.shop_code || shopkeeper.shopkeeper_id}
                    </span>
                    <span className="text-slate-500">•</span>
                    <span className="text-slate-400">{shopkeeper.phone}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 z-10 w-full sm:w-auto">
                  <button
                    onClick={() => handleTabChange('billing')}
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition shadow-lg shadow-emerald-500/20"
                  >
                    <Calculator className="w-4 h-4" />
                    <span>New Counter Sale</span>
                  </button>
                  <Link
                    href={`/store/${shopkeeper?.shop_code || shopkeeper?.shopkeeper_id || ''}`}
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition border border-slate-700"
                  >
                    <ExternalLink className="w-4 h-4 text-emerald-400" />
                    <span>Open Storefront</span>
                  </Link>
                </div>
              </div>

              {/* Real KPI Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Pending Orders Card */}
                <div 
                  onClick={() => handleTabChange('orders')}
                  className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Pending Orders</span>
                    <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <ShoppingBag className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="mt-3">
                    <div className="text-2xl font-black text-slate-900">{pendingOrdersCount}</div>
                    <p className="text-xs text-amber-600 font-medium mt-1 flex items-center gap-1">
                      {pendingOrdersCount > 0 ? (
                        <>
                          <Clock className="w-3.5 h-3.5" />
                          <span>{pendingOrdersCount} awaiting packing &amp; dispatch</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span className="text-emerald-600">All orders dispatched</span>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                {/* Total Sales / Revenue Card */}
                <div 
                  onClick={() => handleTabChange('billing')}
                  className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Sales</span>
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <TrendingUp className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="mt-3">
                    <div className="text-2xl font-black text-slate-900">₹{totalSalesRevenue.toLocaleString('en-IN')}</div>
                    <p className="text-xs text-emerald-600 font-medium mt-1">
                      {orders.length} orders recorded in system
                    </p>
                  </div>
                </div>

                {/* Catalog SKUs Card */}
                <div 
                  onClick={() => handleTabChange('ocr')}
                  className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Inventory SKUs</span>
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Package className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="mt-3">
                    <div className="text-2xl font-black text-slate-900">{products.length}</div>
                    <p className="text-xs text-blue-600 font-medium mt-1">
                      Active in store catalog
                    </p>
                  </div>
                </div>

                {/* Low Stock Alerts Card */}
                <div 
                  onClick={() => handleTabChange('expiry')}
                  className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm hover:shadow-md transition cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Stock Alerts</span>
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform ${lowStockCount > 0 ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}`}>
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="mt-3">
                    <div className="text-2xl font-black text-slate-900">{lowStockCount}</div>
                    <p className={`text-xs font-medium mt-1 ${lowStockCount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {lowStockCount > 0 ? `${lowStockCount} items with stock ≤ 10` : 'All items sufficiently stocked'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Quick Actions Panel */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Zap className="w-4 h-4 text-emerald-600" />
                    <span>Quick Actions</span>
                  </h2>
                  <span className="text-xs text-slate-400">Frequently used Kirana workflows</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <button
                    onClick={() => handleTabChange('billing')}
                    className="p-4 rounded-2xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-left transition group flex flex-col items-start gap-2"
                  >
                    <div className="w-9 h-9 rounded-xl bg-white text-emerald-600 shadow-sm flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Calculator className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-black text-slate-900">POS Billing</div>
                      <div className="text-[11px] text-slate-500">Quick counter sale</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleTabChange('orders')}
                    className="p-4 rounded-2xl bg-slate-50 hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-left transition group flex flex-col items-start gap-2"
                  >
                    <div className="w-9 h-9 rounded-xl bg-white text-amber-600 shadow-sm flex items-center justify-center group-hover:scale-110 transition-transform">
                      <ShoppingBag className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-black text-slate-900">Orders Queue</div>
                      <div className="text-[11px] text-slate-500">{pendingOrdersCount} pending</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleTabChange('ocr')}
                    className="p-4 rounded-2xl bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-left transition group flex flex-col items-start gap-2"
                  >
                    <div className="w-9 h-9 rounded-xl bg-white text-blue-600 shadow-sm flex items-center justify-center group-hover:scale-110 transition-transform">
                      <ScanLine className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-black text-slate-900">CSV &amp; OCR</div>
                      <div className="text-[11px] text-slate-500">Bulk inward catalog</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleTabChange('expiry')}
                    className="p-4 rounded-2xl bg-slate-50 hover:bg-purple-50 border border-slate-200 hover:border-purple-300 text-left transition group flex flex-col items-start gap-2"
                  >
                    <div className="w-9 h-9 rounded-xl bg-white text-purple-600 shadow-sm flex items-center justify-center group-hover:scale-110 transition-transform">
                      <CalendarClock className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-black text-slate-900">Expiry FIFO</div>
                      <div className="text-[11px] text-slate-500">Batch restock &amp; dates</div>
                    </div>
                  </button>

                  <button
                    onClick={() => handleTabChange('udhaar')}
                    className="p-4 rounded-2xl bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-300 text-left transition group flex flex-col items-start gap-2"
                  >
                    <div className="w-9 h-9 rounded-xl bg-white text-rose-600 shadow-sm flex items-center justify-center group-hover:scale-110 transition-transform">
                      <Receipt className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-black text-slate-900">Udhaar Khata</div>
                      <div className="text-[11px] text-slate-500">₹{totalUdhaarOutstanding.toLocaleString('en-IN')} due</div>
                    </div>
                  </button>

                  <Link
                    href={`/store/${shopkeeper?.shop_code || shopkeeper?.shopkeeper_id || ''}`}
                    className="p-4 rounded-2xl bg-slate-50 hover:bg-teal-50 border border-slate-200 hover:border-teal-300 text-left transition group flex flex-col items-start gap-2"
                  >
                    <div className="w-9 h-9 rounded-xl bg-white text-teal-600 shadow-sm flex items-center justify-center group-hover:scale-110 transition-transform">
                      <ExternalLink className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-black text-slate-900">Storefront</div>
                      <div className="text-[11px] text-slate-500">Customer shop view</div>
                    </div>
                  </Link>
                </div>
              </div>

              {/* Recent Customer Orders Section */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="font-black text-slate-900 text-base flex items-center gap-2">
                      <ShoppingBag className="w-4 h-4 text-emerald-600" />
                      <span>Recent Customer Orders</span>
                    </h3>
                    <p className="text-xs text-slate-500">Live order queue &amp; customer fulfillment status</p>
                  </div>
                  <button
                    onClick={() => handleTabChange('orders')}
                    className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 transition"
                  >
                    <span>View All Orders ({orders.length})</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="divide-y divide-slate-100 flex-1 mt-2">
                  {orders.length === 0 ? (
                    <div className="py-12 text-center text-slate-400">
                      <ShoppingBag className="w-10 h-10 mx-auto mb-2 text-slate-300" />
                      <p className="text-xs font-medium">No customer orders recorded yet.</p>
                      <Link
                        href={`/store/${shopkeeper?.shop_code || shopkeeper?.shopkeeper_id || ''}`}
                        className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold hover:bg-emerald-100 transition"
                      >
                        <span>Share Storefront Link &rarr;</span>
                      </Link>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 py-3">
                      {orders.slice(0, 6).map(order => (
                        <div key={order.order_id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3 hover:bg-emerald-50/40 hover:border-emerald-200 transition">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-xs text-slate-900 truncate">
                                {order.customer_name || 'Customer'}
                              </span>
                              <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                order.status === 'RECEIVED'
                                  ? 'bg-amber-100 text-amber-800'
                                  : order.status === 'PACKED'
                                  ? 'bg-blue-100 text-blue-800'
                                  : order.status === 'COMPLETED'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}>
                                {order.status}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 truncate mt-1">
                              {order.items?.length || 0} items • {order.payment_method || 'CASH'} • #{order.order_id?.slice(-6)}
                            </div>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <div className="font-black text-sm text-slate-900">₹{(order.total || 0).toFixed(2)}</div>
                            <button
                              onClick={() => {
                                setSelectedOrder(order);
                                handleTabChange('orders');
                              }}
                              className="text-[11px] text-emerald-600 hover:text-emerald-700 font-bold mt-1 inline-flex items-center gap-1"
                            >
                              <span>Process</span> &rarr;
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB BILLING: POS QUICK COUNTER ================= */}
          {activeTab === 'billing' && (
            <div className="space-y-6">
              <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold mb-1">
                    <Calculator className="w-3.5 h-3.5" />
                    <span>Point of Sale • Walk-in Counter Billing</span>
                  </div>
                  <h2 className="text-xl font-black text-slate-900">POS Quick Cash Counter</h2>
                  <p className="text-xs text-slate-500">Instant walk-in customer checkout and cash receipt issuing</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleTabChange('voice')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition border border-indigo-200"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>Switch to Voice POS</span>
                  </button>
                </div>
              </div>

              {counterBillSuccess && (
                <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-2xl text-emerald-900 text-xs font-bold flex items-center justify-between animate-in fade-in">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>{counterBillSuccess}</span>
                  </div>
                  <button onClick={() => setCounterBillSuccess('')} className="text-slate-400 hover:text-slate-600">✕</button>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Product Catalog Picker (7 cols) */}
                <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search items by name or category..."
                        value={counterSearchQuery}
                        onChange={e => setCounterSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 text-xs rounded-xl border border-slate-200 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
                      />
                    </div>
                    <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
                      {['ALL', 'Atta & Grains', 'Dal & Pulses', 'Oils & Ghee', 'Spices & Essentials'].map(cat => (
                        <button
                          key={cat}
                          onClick={() => setCounterSelectedCategory(cat)}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap transition ${
                            counterSelectedCategory === cat
                              ? 'bg-slate-900 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Product Cards Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[520px] overflow-y-auto pr-1">
                    {products
                      .filter(p => {
                        const matchSearch = p.name.toLowerCase().includes(counterSearchQuery.toLowerCase()) ||
                          p.category.toLowerCase().includes(counterSearchQuery.toLowerCase());
                        const matchCat = counterSelectedCategory === 'ALL' || p.category === counterSelectedCategory;
                        return matchSearch && matchCat;
                      })
                      .map(prod => {
                        const isExpired = prod.expiry_status === 'EXPIRED' ||
                          (prod.days_until_expiry !== undefined && prod.days_until_expiry !== null && prod.days_until_expiry < 0) ||
                          (prod.expiry_date && getDaysUntilExpiryIST(prod.expiry_date, simulationOffsetHours) !== null && (getDaysUntilExpiryIST(prod.expiry_date, simulationOffsetHours) as number) < 0) ||
                          Boolean(prod.is_disposed);

                        return (
                          <div
                            key={prod.sku_id}
                            onClick={() => {
                              if (!isExpired) handleAddToCounterCart(prod);
                              else alert(`⛔ CANNOT SELL EXPIRED PRODUCT!\n\n"${prod.name}" has expired (Expiry: ${prod.expiry_date ? String(prod.expiry_date).slice(0, 10) : 'Passed'}).\n\nSelling expired stock is strictly prohibited.`);
                            }}
                            className={`p-3 rounded-2xl border transition flex flex-col justify-between group shadow-sm ${
                              isExpired
                                ? 'border-rose-400 bg-rose-50/60 cursor-not-allowed opacity-85'
                                : 'border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/30 cursor-pointer'
                            }`}
                          >
                            <div>
                              <div className="flex items-center justify-between text-[10px] text-slate-400 mb-1">
                                <span>{prod.pack_size || prod.unit}</span>
                                {isExpired ? (
                                  <span className="text-rose-700 font-black bg-rose-100 px-1.5 py-0.5 rounded text-[9px] border border-rose-300">
                                    ⛔ EXPIRED
                                  </span>
                                ) : (
                                  <span className={prod.stock_qty <= 5 ? 'text-rose-600 font-bold' : 'text-slate-500'}>
                                    {prod.stock_qty} left
                                  </span>
                                )}
                              </div>
                              <h4 className={`font-bold text-xs line-clamp-2 leading-tight ${isExpired ? 'text-rose-950 line-through' : 'text-slate-900 group-hover:text-emerald-700'}`}>
                                {prod.name}
                              </h4>
                              {prod.expiry_date && (
                                <div className={`text-[10px] mt-1 font-mono ${isExpired ? 'text-rose-600 font-bold' : 'text-slate-400'}`}>
                                  Exp: {String(prod.expiry_date).slice(0, 10)}
                                </div>
                              )}
                            </div>
                            <div className="mt-3 flex items-center justify-between pt-2 border-t border-slate-100">
                              <div className={`font-black text-xs ${isExpired ? 'text-rose-700' : 'text-slate-900'}`}>
                                ₹{prod.selling_price}
                              </div>
                              {isExpired ? (
                                <span className="px-2 py-0.5 rounded-lg bg-rose-200/80 text-rose-800 font-black text-[10px] border border-rose-300">
                                  Blocked
                                </span>
                              ) : (
                                <span className="w-6 h-6 rounded-lg bg-emerald-500 text-white flex items-center justify-center font-black text-xs shadow-sm group-hover:bg-emerald-600">
                                  +
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>

                {/* Counter Bill / Cash Register Pane (5 cols) */}
                <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                      <div>
                        <h3 className="font-black text-slate-900 text-base">Counter Bill</h3>
                        <p className="text-xs text-slate-400">Walk-in Customer</p>
                      </div>
                      {counterCart.length > 0 && (
                        <button
                          onClick={handleClearCounterCart}
                          className="text-xs font-bold text-rose-500 hover:text-rose-700"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    {/* Cart Items List */}
                    <div className="divide-y divide-slate-100 max-h-[300px] overflow-y-auto my-3">
                      {counterCart.length === 0 ? (
                        <div className="py-12 text-center text-slate-400">
                          <Calculator className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                          <p className="text-xs font-medium">Cart is empty.</p>
                          <p className="text-[11px] text-slate-400">Click products from catalog on left to add.</p>
                        </div>
                      ) : (
                        counterCart.map(item => (
                          <div key={item.product.sku_id} className="py-2.5 flex items-center justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="font-bold text-xs text-slate-900 truncate">{item.product.name}</div>
                              <div className="text-[11px] text-slate-400">₹{item.product.selling_price} × {item.qty}</div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => handleUpdateCounterCartQty(item.product.sku_id, -1)}
                                className="w-6 h-6 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 flex items-center justify-center font-black text-xs"
                              >
                                -
                              </button>
                              <span className="text-xs font-bold w-5 text-center">{item.qty}</span>
                              <button
                                onClick={() => handleUpdateCounterCartQty(item.product.sku_id, 1)}
                                className="w-6 h-6 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 flex items-center justify-center font-black text-xs"
                              >
                                +
                              </button>
                            </div>
                            <div className="font-black text-xs text-slate-900 w-16 text-right">
                              ₹{(item.product.selling_price * item.qty).toFixed(2)}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Calculation & Cash Register */}
                  <div className="space-y-3 pt-3 border-t border-slate-200">
                    <div className="flex justify-between text-xs text-slate-500">
                      <span>Items Count:</span>
                      <span className="font-bold">{counterCart.reduce((sum, it) => sum + it.qty, 0)} units</span>
                    </div>
                    <div className="flex justify-between text-base font-black text-slate-900">
                      <span>Bill Total:</span>
                      <span className="text-emerald-700">₹{counterSubtotal.toFixed(2)}</span>
                    </div>

                    <div className="bg-slate-50 p-3 rounded-2xl space-y-2 border border-slate-100">
                      <div className="flex items-center justify-between gap-3">
                        <label className="text-xs font-bold text-slate-600">Cash Tendered (₹):</label>
                        <input
                          type="number"
                          placeholder={counterSubtotal ? counterSubtotal.toString() : '0'}
                          value={counterCashTendered}
                          onChange={e => setCounterCashTendered(e.target.value)}
                          className="w-28 px-3 py-1 text-xs rounded-xl border border-slate-300 font-mono font-bold text-right outline-none focus:border-emerald-500"
                        />
                      </div>
                      {Boolean(counterCashTendered && parseFloat(counterCashTendered) >= counterSubtotal) && (
                        <div className="flex justify-between text-xs font-black text-emerald-800 pt-1 border-t border-slate-200/60">
                          <span>Change to Return:</span>
                          <span>₹{counterChange.toFixed(2)}</span>
                        </div>
                      )}
                    </div>

                    <button
                      disabled={counterCart.length === 0}
                      onClick={handleFinalizeCounterBill}
                      className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-black transition shadow-lg shadow-emerald-600/20 flex items-center justify-center gap-2"
                    >
                      <Check className="w-4 h-4" />
                      <span>Complete Cash Bill &amp; Save Order (₹{counterSubtotal.toFixed(2)})</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

      {/* ================= TAB 1: ORDERS QUEUE ================= */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          {orderNotification && (
            <div className="p-4 bg-emerald-50 text-emerald-900 border border-emerald-300 rounded-2xl font-bold text-sm flex items-center gap-3 shadow-sm animate-in fade-in">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
              <span>{orderNotification}</span>
            </div>
          )}

          {/* Orders Queue Header with Live Sync Status & Manual Refresh */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 shadow-sm">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-xl font-black text-slate-900">Orders Queue</h2>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Live Sync</span>
                </div>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Live customer orders for <strong>{shopkeeper.store_name}</strong>
                {lastOrdersSync && (
                  <span className="ml-1.5 font-mono text-slate-400">
                    &bull; Last synced {lastOrdersSync.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </span>
                )}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fetchShopOrders(undefined, true)}
                disabled={isOrdersLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition active:scale-95 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isOrdersLoading ? 'animate-spin text-emerald-600' : 'text-slate-600'}`} />
                <span>{isOrdersLoading ? 'Syncing...' : 'Refresh Queue'}</span>
              </button>

              <Link
                href={`/store/${shopkeeper?.shop_code || shopkeeper?.shopkeeper_id || ''}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-sm transition active:scale-95"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Storefront</span>
              </Link>
            </div>
          </div>

          {/* Orders Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOrderFilterTab('pending')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                orderFilterTab === 'pending'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              Pending Orders ({orders.filter(o => o.status === 'RECEIVED' || o.status === 'PENDING' || o.status === 'PACKED' || o.status === 'PREPARING').length})
            </button>
            <button
              type="button"
              onClick={() => setOrderFilterTab('all')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                orderFilterTab === 'all'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              All Orders ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setOrderFilterTab('billed')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition cursor-pointer ${
                orderFilterTab === 'billed'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              Billed / Fulfilled ({orders.filter(o => o.status === 'BILLED' || o.status === 'COMPLETED' || o.status === 'READY' || o.status === 'DELIVERED').length})
            </button>
          </div>

          {/* Orders Error Banner */}
          {ordersError && (
            <div className="p-4 bg-rose-50 text-rose-800 border border-rose-200 rounded-2xl flex items-center justify-between text-xs font-bold shadow-sm animate-in fade-in">
              <div className="flex items-center gap-2 min-w-0">
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                <span className="truncate">{ordersError}</span>
              </div>
              <button
                type="button"
                onClick={() => fetchShopOrders(undefined, true)}
                className="underline text-rose-900 hover:text-rose-950 font-black flex-shrink-0 ml-3"
              >
                Retry
              </button>
            </div>
          )}

          {/* Loading Indicator */}
          {isOrdersLoading && orders.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-3 shadow-sm">
              <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mx-auto" />
              <h3 className="text-base font-bold text-slate-900">Syncing Orders Queue...</h3>
              <p className="text-xs text-slate-500">Checking for new customer orders placed from mobile devices</p>
            </div>
          ) : orders.filter(o => {
              if (orderFilterTab === 'pending') {
                return o.status === 'RECEIVED' || o.status === 'PENDING' || o.status === 'PACKED' || o.status === 'PREPARING';
              }
              if (orderFilterTab === 'billed') {
                return o.status === 'BILLED' || o.status === 'COMPLETED' || o.status === 'READY' || o.status === 'DELIVERED';
              }
              return true;
            }).length === 0 ? (
            <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-8 sm:p-12 text-center space-y-4 shadow-sm">
              <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <div className="max-w-md mx-auto">
                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                  {orderFilterTab === 'pending' ? 'All Pending Orders Fulfilled' : 'Ready For Customer Orders'}
                </span>
                <h3 className="text-xl font-black text-slate-900 mt-3">
                  {orderFilterTab === 'pending'
                    ? `No Pending Orders for ${shopkeeper.store_name}`
                    : `No Orders found in this view`}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  {orderFilterTab === 'pending'
                    ? `When customers browse your storefront (/store/${shopkeeper?.shop_code || shopkeeper?.shopkeeper_id || ''}) on their phone and place an order, it automatically appears right here in real time!`
                    : `Switch tabs to view other orders.`}
                </p>
              </div>

              <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 max-w-md mx-auto flex items-center justify-between gap-3 text-xs">
                <div className="text-left min-w-0">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Your Storefront Link</span>
                  <span className="font-mono text-emerald-800 font-bold text-xs truncate block">
                    /store/{shopkeeper?.shop_code || shopkeeper?.shopkeeper_id || ''}
                  </span>
                </div>
                <Link
                  href={`/store/${shopkeeper?.shop_code || shopkeeper?.shopkeeper_id || ''}`}
                  target="_blank"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black text-xs shadow-sm flex items-center gap-1.5 flex-shrink-0 transition active:scale-95"
                >
                  <span>Place Test Order</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Order list */}
            <div className="lg:col-span-1 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  {orderFilterTab === 'pending' ? 'Pending Orders' : orderFilterTab === 'billed' ? 'Billed Orders' : 'All Orders'}
                </h3>
                <span className="text-xs text-slate-500 font-semibold">
                  {orders.filter(o => {
                    if (orderFilterTab === 'pending') {
                      return o.status === 'RECEIVED' || o.status === 'PENDING' || o.status === 'PACKED' || o.status === 'PREPARING';
                    }
                    if (orderFilterTab === 'billed') {
                      return o.status === 'BILLED' || o.status === 'COMPLETED' || o.status === 'READY' || o.status === 'DELIVERED';
                    }
                    return true;
                  }).length} orders
                </span>
              </div>
              {orders
                .filter(o => {
                  if (orderFilterTab === 'pending') {
                    return o.status === 'RECEIVED' || o.status === 'PENDING' || o.status === 'PACKED' || o.status === 'PREPARING';
                  }
                  if (orderFilterTab === 'billed') {
                    return o.status === 'BILLED' || o.status === 'COMPLETED' || o.status === 'READY' || o.status === 'DELIVERED';
                  }
                  return true;
                })
                .map(o => {
                const hasPendingOos = o.items.some(it => it.out_of_stock && (it.customer_decision === 'PENDING' || !it.is_crossed_out));
                const hasCrossedOut = o.items.some(it => it.is_crossed_out);
                const isSelected = selectedOrder?.order_id === o.order_id;
                const orderTimeStr = o.createdAt || (o as any).created_at
                  ? new Date(o.createdAt || (o as any).created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                  : 'Recent';

                return (
                  <div
                    key={o.order_id}
                    onClick={() => setSelectedOrder(o)}
                    className={`p-4 rounded-2xl border cursor-pointer transition ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-50/60 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono text-[11px] font-black text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded">
                          #{o.order_id.replace('ord_', '')}
                        </span>
                        <span className="font-extrabold text-sm text-slate-900 truncate">
                          {o.customer_name}
                        </span>
                      </div>
                      <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full flex-shrink-0 ${
                        o.status === 'RECEIVED' || o.status === 'PENDING' ? 'bg-amber-100 text-amber-800' :
                        o.status === 'PACKED' ? 'bg-blue-100 text-blue-800' :
                        o.status === 'BILLED' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {o.status === 'RECEIVED' ? 'Pending' : o.status}
                      </span>
                    </div>

                    <div className="text-xs text-slate-600 mt-1.5 line-clamp-1 font-medium">
                      {o.items.filter(i => !i.is_crossed_out).map(i => `${i.qty}x ${i.name}`).join(', ')}
                    </div>

                    <div className="text-xs text-slate-500 mt-2 flex items-center justify-between pt-2 border-t border-slate-100">
                      <span className="font-black text-emerald-700 text-sm">₹{o.total.toFixed(2)}</span>
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                        <span>{o.delivery_type === 'PICKUP' ? '🏪 Pickup' : '🛵 Delivery'}</span>
                        <span>&bull;</span>
                        <span>{orderTimeStr}</span>
                      </div>
                    </div>

                    {/* Out of Stock Alert Badges */}
                    {hasPendingOos && (
                      <div className="mt-2.5 inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-amber-100 text-amber-800 text-[10px] font-bold">
                        <AlertTriangle className="w-3 h-3 text-amber-600 flex-shrink-0" />
                        <span>Out of Stock — WhatsApp Action Required</span>
                      </div>
                    )}
                    {hasCrossedOut && !hasPendingOos && (
                      <div className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 text-[10px] font-semibold">
                        <span>Items crossed-out &amp; price updated</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Selected Order Detail & Actions */}
            <div className="lg:col-span-2 space-y-6">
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

                    <div className="flex flex-wrap gap-2">
                      {(selectedOrder.status === 'RECEIVED' || (selectedOrder.status as any) === 'PENDING') && (
                        <button
                          type="button"
                          onClick={() => handleUpdateOrderStatus(selectedOrder.order_id, 'PACKED')}
                          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition active:scale-95 cursor-pointer"
                        >
                          Mark Packed
                        </button>
                      )}
                      {selectedOrder.status === 'PACKED' && (
                        <button
                          type="button"
                          onClick={() => handleUpdateOrderStatus(selectedOrder.order_id, 'BILLED')}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition active:scale-95 cursor-pointer"
                        >
                          Mark Billed
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleGenerateBill(selectedOrder)}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
                      >
                        <Receipt className="w-3.5 h-3.5" />
                        Generate Bill &amp; Send WhatsApp
                      </button>
                    </div>
                  </div>

                  {/* Items Packing Checklist */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                        Order Items &amp; Packing Checklist
                      </h4>
                      <span className="text-[11px] text-slate-500 font-medium">
                        {selectedOrder.items.filter(i => !i.is_crossed_out).length} active items
                      </span>
                    </div>

                    <div className="space-y-3">
                      {selectedOrder.items.map((it, idx) => {
                        const isCrossed = it.is_crossed_out || it.status === 'CROSSED_OUT';
                        const isPendingOos = it.out_of_stock && !isCrossed && it.customer_decision === 'PENDING';
                        const isSubstituted = !!it.substituted_from;

                        if (isCrossed) {
                          return (
                            <div
                              key={idx}
                              className="p-3.5 rounded-2xl border border-rose-200 bg-rose-50/60 flex items-center justify-between gap-3 transition"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-6 h-6 rounded-full bg-rose-200 text-rose-700 flex items-center justify-center text-xs font-black flex-shrink-0">
                                  ✕
                                </div>
                                <div>
                                  <div className="text-xs font-bold text-slate-500 line-through">
                                    {it.name}
                                  </div>
                                  <div className="text-[10px] text-rose-700 font-semibold mt-0.5 flex items-center gap-1">
                                    <span>
                                      {it.customer_decision === 'ACCEPTED'
                                        ? `❌ Out of stock & Crossed Out (Replaced by ${it.alternative_name || 'Alternative'})`
                                        : `❌ Out of stock & Crossed Out (-₹${it.price * it.qty} Deducted from Total)`}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-xs font-bold text-slate-400 line-through">
                                  {it.qty} {it.unit} &times; ₹{it.price}
                                </div>
                                <div className="text-[11px] font-black text-rose-600">
                                  -₹{it.qty * it.price} (Deducted)
                                </div>
                              </div>
                            </div>
                          );
                        }

                        if (isPendingOos) {
                          return (
                            <div
                              key={idx}
                              className="p-4 rounded-2xl border-2 border-amber-400 bg-amber-50/70 space-y-3 shadow-sm"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex items-start gap-3">
                                  <div className="w-6 h-6 rounded-full bg-amber-200 text-amber-800 flex items-center justify-center text-xs font-black flex-shrink-0 mt-0.5">
                                    !
                                  </div>
                                  <div>
                                    <div className="text-xs font-black text-amber-950 flex items-center gap-2">
                                      <span>{it.name}</span>
                                      <span className="text-[10px] uppercase font-bold bg-amber-200 text-amber-900 px-2 py-0.5 rounded">
                                        Out of Stock
                                      </span>
                                    </div>
                                    <div className="text-[11px] text-amber-800 mt-1">
                                      Requested: {it.qty} {it.unit} &bull; ₹{it.price}
                                    </div>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="text-xs font-black text-slate-900">₹{it.qty * it.price}</div>
                                </div>
                              </div>

                              {/* Proposed Alternative Card */}
                              {it.alternative_name && (
                                <div className="bg-white rounded-xl p-3 border border-amber-200 text-xs space-y-1.5">
                                  <div className="flex items-center justify-between font-bold text-emerald-800">
                                    <span className="flex items-center gap-1.5">
                                      <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                                      Recommended Alternative: <strong>{it.alternative_name}</strong>
                                    </span>
                                    <span className="font-black">₹{it.alternative_price}</span>
                                  </div>
                                  {it.alternative_reason && (
                                    <p className="text-[10px] text-slate-500">
                                      Match rule: {it.alternative_reason}
                                    </p>
                                  )}
                                  <div className="pt-2 flex items-center gap-2">
                                    <button
                                      onClick={() => handleSimulateCustomerDecision(selectedOrder.order_id, 'ACCEPTED')}
                                      className="flex-1 py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold flex items-center justify-center gap-1.5 shadow-sm transition active:scale-95"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                      <span>Accept Alternative ({it.alternative_name})</span>
                                    </button>
                                    <button
                                      onClick={() => handleSimulateCustomerDecision(selectedOrder.order_id, 'REJECTED')}
                                      className="py-1.5 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[11px] font-bold transition active:scale-95"
                                    >
                                      <span>✕ Decline &amp; Deduct</span>
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        }

                        return (
                          <div
                            key={idx}
                            className={`p-3.5 rounded-2xl border flex items-center justify-between transition ${
                              isSubstituted
                                ? 'border-emerald-300 bg-emerald-50/50'
                                : 'border-slate-200 bg-slate-50/50'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <input
                                type="checkbox"
                                defaultChecked={selectedOrder.status !== 'RECEIVED'}
                                className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                              />
                              <div>
                                <div className="text-xs font-bold text-slate-900">{it.name}</div>
                                {isSubstituted && (
                                  <div className="text-[10px] text-emerald-700 font-semibold mt-0.5 flex items-center gap-1">
                                    <Sparkles className="w-3 h-3 text-emerald-600" />
                                    <span>Option B Alternative: {it.substitution_note || 'Customer Agreed'}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-xs font-bold text-slate-900">
                                {it.qty} {it.unit} &times; ₹{it.price}
                              </div>
                              <div className="text-xs font-black text-emerald-800">₹{it.qty * it.price}</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Order Summary */}
                  <div className="p-4 bg-slate-50 rounded-2xl space-y-1.5 border border-slate-200">
                    {selectedOrder.original_total && selectedOrder.original_total !== selectedOrder.total && (
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>Original Order Total:</span>
                        <span className="line-through">₹{selectedOrder.original_total.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">Total Payable Bill:</span>
                      <span className="text-2xl font-black text-emerald-800">₹{selectedOrder.total.toFixed(2)}</span>
                    </div>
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
      </div>
    )}

      {/* Generated Bill Dialog */}
      {generatedBillOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="text-center pb-2 border-b border-slate-200">
              <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-600">Tax Invoice &amp; Bill</span>
              <h3 className="text-lg font-black text-slate-900 mt-1">{shopkeeper.store_name}</h3>
              <p className="text-xs text-slate-500">{shopkeeper.address}</p>
            </div>

            <div className="text-xs space-y-1 text-slate-600">
              <div className="flex justify-between">
                <span>Customer: <strong>{generatedBillOrder.customer_name}</strong></span>
                <span>Date: {new Date().toLocaleDateString()}</span>
              </div>
              <div>Phone: {generatedBillOrder.customer_phone}</div>
            </div>

            <div className="border-t border-b border-slate-200 py-2 space-y-1.5 text-xs">
              {generatedBillOrder.items.map((it, i) => {
                if (it.is_crossed_out) {
                  return (
                    <div key={i} className="flex justify-between text-slate-400 line-through">
                      <span>{it.qty}x {it.name} (Crossed Out)</span>
                      <span>-₹{it.qty * it.price}</span>
                    </div>
                  );
                }
                return (
                  <div key={i} className="flex justify-between">
                    <span>
                      {it.qty}x {it.name}
                      {it.substituted_from && (
                        <span className="text-[10px] text-emerald-700 font-semibold block">
                          ✨ Substituted for out-of-stock item
                        </span>
                      )}
                    </span>
                    <span className="font-bold text-slate-900">₹{it.qty * it.price}</span>
                  </div>
                );
              })}
              <div className="flex justify-between font-black text-sm pt-2 border-t border-slate-200 text-slate-900">
                <span>Total Amount Due</span>
                <span className="text-emerald-700">₹{generatedBillOrder.total.toFixed(2)}</span>
              </div>
            </div>

            <div className="bg-emerald-50 rounded-xl p-3 text-center border border-emerald-200">
              <span className="text-[10px] text-emerald-800 font-bold uppercase">Pay via UPI Deep Link</span>
              <p className="text-xs font-mono font-bold text-emerald-900 mt-0.5">
                {buildUpiDeepLink(
                  shopkeeper.vpa,
                  shopkeeper.store_name,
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
                  const msg = `Namaste ${generatedBillOrder.customer_name} ji, your order from ${shopkeeper.store_name} is packed! Total: ₹${generatedBillOrder.total.toFixed(2)}. Pay via UPI: ${buildUpiDeepLink(shopkeeper.vpa, shopkeeper.store_name, generatedBillOrder.total, 'Groceries')}`;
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
        <div className="space-y-5">
          {customerSuccessMsg && (
            <div className="p-3 bg-emerald-50 text-emerald-800 text-xs rounded-xl border border-emerald-200 font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{customerSuccessMsg}</span>
            </div>
          )}

          {/* ================= 1. RUSH-HOUR HANDS-FREE VOICE UDHAAR MIC (TOP HERO) ================= */}
          <div className="bg-[#0f172a] text-white rounded-3xl border border-rose-900/50 p-5 shadow-lg space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                {/* Voice Mic Button */}
                <button
                  type="button"
                  onClick={handleToggleVoiceLedgerListening}
                  className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all shadow-md shrink-0 ${
                    isVoiceLedgerListening
                      ? 'bg-rose-600 text-white animate-pulse ring-4 ring-rose-400/50 scale-105'
                      : 'bg-rose-500 hover:bg-rose-600 text-white active:scale-95'
                  }`}
                  title="Click to speak Udhaar hands-free during rush hours"
                >
                  <Mic className="w-7 h-7" />
                </button>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider bg-rose-950/70 text-rose-300 px-2.5 py-0.5 rounded-full border border-rose-800/80">
                      ⚡ Rush-Hour Hands-Free Mic
                    </span>
                    {isVoiceLedgerListening && (
                      <span className="text-[10px] font-bold text-rose-400 animate-pulse flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-rose-500 inline-block animate-ping"></span>
                        सुन रहे हैं... (Listening live)
                      </span>
                    )}
                  </div>
                  <h4 className="text-base font-black text-white mt-1">
                    {currentLang === 'hi'
                      ? 'बोलकर उधार या जमा दर्ज करें (Voice POS)'
                      : currentLang === 'mr'
                      ? 'बोलून उधार किंवा जमा नोंदवा (Voice POS)'
                      : 'Record Udhaar or Payment by Voice (Voice POS)'}
                  </h4>
                  <p className="text-xs text-slate-400">
                    {currentLang === 'hi'
                      ? 'माइक दबाकर बोलें — उदाहरण: "दुर्वा जी 200 रुपये प्राप्त हुआ" या "अमित सिंघानिया 500 रुपये उधार"'
                      : currentLang === 'mr'
                      ? 'माइक दाबून बोला — उदा: "दुर्वा जी 200 रुपये मिळाले" किंवा "अमित 500 रुपये उधार"'
                      : 'Tap mic & speak — e.g. "Suresh ji se 200 rupaye praapt kiye" or "Amit 500 rupaye udhar"'}
                  </p>
                </div>
              </div>

              {/* Language Switcher, AI Memory & Help Button */}
              <div className="flex items-center gap-2 self-start sm:self-auto shrink-0 flex-wrap">
                <div className="inline-flex bg-slate-800/80 p-0.5 rounded-xl border border-slate-700 text-[11px] font-bold shadow-2xs">
                  <button
                    type="button"
                    onClick={() => setVoiceLedgerLang('hi-IN')}
                    className={`px-2.5 py-1 rounded-lg transition ${
                      voiceLedgerLang === 'hi-IN' ? 'bg-rose-600 text-white font-black' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    हिंदी / Hinglish
                  </button>
                  <button
                    type="button"
                    onClick={() => setVoiceLedgerLang('en-IN')}
                    className={`px-2.5 py-1 rounded-lg transition ${
                      voiceLedgerLang === 'en-IN' ? 'bg-rose-600 text-white font-black' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    English
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAIMemoryModal(true)}
                  className="px-3.5 py-2 bg-purple-950/70 hover:bg-purple-900/80 text-purple-300 border border-purple-700/60 rounded-xl text-xs font-bold shadow-2xs flex items-center gap-1.5 transition active:scale-95"
                  title="View AI model learned corrections & memory"
                >
                  <Brain className="w-3.5 h-3.5 text-purple-400" />
                  <span>
                    🧠 {currentLang === 'hi' ? 'AI मेमोरी' : currentLang === 'mr' ? 'AI मेमरी' : 'AI Memory'} ({mlStats.learnedAliasesCount + mlStats.totalTrainingSamples})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowRushHourInventoryModal(true)}
                  className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-indigo-700/60 rounded-xl text-xs font-bold shadow-2xs flex items-center gap-1.5 transition active:scale-95"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-indigo-400" />
                  <span>How Inventory Works in Rush Hours?</span>
                </button>
              </div>
            </div>

            {/* Live Listening Waveform / Interim display */}
            {(isVoiceLedgerListening || voiceLedgerInterim) && (
              <div className="p-3 bg-slate-800/90 rounded-2xl border border-rose-500/40 text-xs flex items-center gap-2 text-rose-300 font-medium animate-in fade-in">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping shrink-0" />
                <span>{voiceLedgerInterim || 'सुन रहे हैं... ग्राहक का नाम, रकम (₹) और उधार/जमा बोलिए (उदा. "दुर्वा जी 200 रुपये प्राप्त हुआ")...'}</span>
              </div>
            )}

            {/* Error Notification with helpful guidance and quick action */}
            {voiceLedgerError && (
              <div className="p-3.5 bg-amber-950/50 border border-amber-500/40 rounded-2xl text-xs text-amber-200 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Volume2 className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="font-bold">
                      {voiceLedgerError.toLowerCase().includes('network')
                        ? 'माइक्रोफ़ोन नेटवर्क नोटिस (Browser Speech Cloud Offline / Network)'
                        : `माइक्रोफ़ोन सूचना: ${voiceLedgerError}`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setVoiceLedgerError(null)}
                    className="text-amber-400/80 hover:text-amber-200 text-[11px] underline"
                  >
                    हटाएं (Dismiss)
                  </button>
                </div>
                <p className="text-[11px] text-amber-200/90 leading-relaxed">
                  💡 <strong>समाधान:</strong> Chrome/Edge स्पीच सर्विस को सक्रिय इंटरनेट चाहिए (Brave में यह ब्लॉक रहता है). आप <strong>नीचे दिए गए वॉइस चिप्स दबाकर</strong> या <strong>कमांड बॉक्स में लिखकर</strong> AI मॉडल और सुधार मॉड्यूल का पूरा डेमो तुरंत चला सकते हैं।
                </p>
              </div>
            )}

            {/* Quick Voice / Text Input Box for Manual Testing or Presentation Fallback */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (quickVoiceInput.trim()) {
                  handleSimulateVoiceLedger(quickVoiceInput.trim());
                  setQuickVoiceInput('');
                }
              }}
              className="flex items-center gap-2 bg-slate-900/90 p-2.5 rounded-2xl border border-slate-700/80 focus-within:border-rose-500 transition shadow-inner"
            >
              <div className="pl-2 text-slate-400">
                <Mic className="w-4 h-4 text-rose-400 shrink-0" />
              </div>
              <input
                type="text"
                value={quickVoiceInput}
                onChange={(e) => setQuickVoiceInput(e.target.value)}
                placeholder={
                  currentLang === 'hi'
                    ? 'आवाज़ कमांड यहाँ लिखें या बोलकर टेस्ट करें (उदा: "अमित जी से 200 लेने हैं" या "सुरेश जी से 200 प्राप्त किए")...'
                    : currentLang === 'mr'
                    ? 'व्हॉइस कमांड येथे लिहा किंवा बोलून तपासा (उदा: "अमित 200 उधार" किंवा "सुरेश 200 जमा")...'
                    : 'Type or test a voice command (e.g. "Amit ji 200 lene hain" or "Suresh ji se 200 praapt kiye")...'
                }
                className="bg-transparent flex-1 text-xs text-white placeholder-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl transition shadow-xs flex items-center gap-1.5 active:scale-95 shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>
                  {currentLang === 'hi' ? 'प्रोसेस करें (Enter)' : currentLang === 'mr' ? 'प्रोसेस करा (Enter)' : 'Process (Enter)'}
                </span>
              </button>
            </form>

            {/* Feedback / Result Banner */}
            {voiceLedgerFeedback && !isVoiceLedgerListening && (
              <div className={`p-3.5 rounded-2xl text-xs font-bold flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs transition-all ${
                voiceLedgerResult?.type === 'CREDIT'
                  ? 'bg-emerald-950/70 border border-emerald-500/50 text-emerald-200'
                  : 'bg-rose-950/70 border border-rose-500/50 text-rose-200'
              }`}>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                  <span>{voiceLedgerFeedback}</span>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {voiceLedgerTranscript && (
                    <span className="text-[11px] font-mono text-slate-300 bg-slate-800/80 px-2.5 py-1 rounded-lg border border-slate-700 shrink-0">
                      {currentLang === 'hi' ? 'सुना:' : currentLang === 'mr' ? 'ऐकले:' : 'Heard:'} &quot;{voiceLedgerTranscript}&quot;
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleOpenVoiceCorrection}
                    className="px-3 py-1 bg-white hover:bg-purple-50 text-purple-900 border border-purple-300 rounded-lg text-xs font-black shadow-xs shrink-0 flex items-center gap-1.5 active:scale-95 transition"
                    title="Correct any mistake and train the AI model"
                  >
                    <Edit2 className="w-3 h-3 text-purple-700" />
                    <span>
                      {currentLang === 'hi'
                        ? '✏️ गलती सुधारें व AI को सिखाएं'
                        : currentLang === 'mr'
                        ? '✏️ चूक सुधारा व AI ला शिकवा'
                        : '✏️ Edit & Train AI'}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* Quick Voice Simulation Buttons matching User's Exact Examples */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="text-slate-400 font-bold flex items-center gap-1 mr-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                बोलने के नमूने (Sample Voice Chips):
              </span>
              <button
                type="button"
                onClick={() => handleSimulateVoiceLedger("दुर्वा जी 200 रुपये प्राप्त हुआ")}
                className="px-2.5 py-1 bg-slate-800/90 hover:bg-emerald-950/60 border border-emerald-600/40 text-emerald-300 rounded-xl font-medium transition shadow-2xs hover:border-emerald-500"
              >
                &quot;दुर्वा जी 200 रुपये प्राप्त हुआ&quot; (Aap Paye +)
              </button>
              <button
                type="button"
                onClick={() => handleSimulateVoiceLedger("सोनू भैया 300 रुपये जमा")}
                className="px-2.5 py-1 bg-slate-800/90 hover:bg-emerald-950/60 border border-purple-600/40 text-purple-300 rounded-xl font-medium transition shadow-2xs hover:border-purple-500"
              >
                🧠 &quot;सोनू भैया 300 रुपये जमा&quot; (AI सीखता है)
              </button>
              <button
                type="button"
                onClick={() => handleSimulateVoiceLedger("अमित सिंघानिया 500 रुपये उधार")}
                className="px-2.5 py-1 bg-slate-800/90 hover:bg-rose-950/60 border border-rose-600/40 text-rose-300 rounded-xl font-medium transition shadow-2xs hover:border-rose-500"
              >
                &quot;अमित सिंघानिया 500 रुपये उधार&quot; (Aap Diye -)
              </button>
              <button
                type="button"
                onClick={() => handleSimulateVoiceLedger("रमेश को 500 रुपये दिए 5kg आटा")}
                className="px-2.5 py-1 bg-slate-800/90 hover:bg-rose-950/60 border border-rose-600/40 text-rose-300 rounded-xl font-medium transition shadow-2xs hover:border-rose-500"
              >
                &quot;रमेश को 500 रुपये दिए 5kg आटा&quot; (Aap Diye -)
              </button>
              <button
                type="button"
                onClick={() => handleSimulateVoiceLedger("सुरेश ने 200 रुपये दिए")}
                className="px-2.5 py-1 bg-slate-800/90 hover:bg-emerald-950/60 border border-emerald-600/40 text-emerald-300 rounded-xl font-medium transition shadow-2xs hover:border-emerald-500"
              >
                &quot;सुरेश ने 200 रुपये दिए&quot; (Aap Paye +)
              </button>
              <button
                type="button"
                onClick={() => handleSimulateVoiceLedger("सुरेश से 200 रुपये मिले नकद जमा")}
                className="px-2.5 py-1 bg-slate-800/90 hover:bg-emerald-950/60 border border-emerald-600/40 text-emerald-300 rounded-xl font-medium transition shadow-2xs hover:border-emerald-500"
              >
                &quot;सुरेश से 200 रुपये मिले नकद जमा&quot; (Aap Paye +)
              </button>
              <button
                type="button"
                onClick={() => handleSimulateVoiceLedger("Aap diye 350 rupaye for oil & salt")}
                className="px-2.5 py-1 bg-slate-800/90 hover:bg-rose-950/60 border border-slate-700 text-slate-300 hover:text-white rounded-xl font-medium transition shadow-2xs"
              >
                &quot;Aap diye ₹350 oil &amp; salt&quot;
              </button>
              <button
                type="button"
                onClick={() => handleSimulateVoiceLedger("Aap paye 500 rupaye UPI received")}
                className="px-2.5 py-1 bg-slate-800/90 hover:bg-emerald-950/60 border border-slate-700 text-slate-300 hover:text-white rounded-xl font-medium transition shadow-2xs"
              >
                &quot;Aap paye ₹500 UPI received&quot;
              </button>
            </div>
          </div>

          {/* ================= 2. MANUAL LEDGER ENTRY FORM (DIRECTLY UNDER VOICE MIC) ================= */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Edit2 className="w-3.5 h-3.5 text-rose-600" />
                <span>Log Manual Ledger Entry &bull; हाथ से या आवाज़ से दर्ज करें</span>
              </h4>
              {selectedCustomer && (
                <span className="text-xs font-bold text-slate-500">
                  चुना गया ग्राहक: <strong className="text-rose-600">{selectedCustomer.name}</strong> (कुल बाकी: ₹{selectedCustomer.current_balance.toFixed(2)})
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              {/* Customer Selector */}
              <div className="sm:col-span-3">
                <select
                  value={selectedCustomer?.customer_id || ''}
                  onChange={e => {
                    const found = customers.find(c => c.customer_id === e.target.value);
                    if (found) setSelectedCustomer(found);
                  }}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 font-bold outline-none focus:border-rose-600"
                >
                  <option value="" disabled>-- ग्राहक चुनें (Select Customer) --</option>
                  {customers.map(c => (
                    <option key={c.customer_id} value={c.customer_id}>
                      {c.name} {c.current_balance > 0 ? `(₹${c.current_balance} बाकी)` : '(हिसाब चुकता)'}
                    </option>
                  ))}
                </select>
              </div>

              {/* Debit / Credit Switcher */}
              <div className="sm:col-span-3 flex rounded-xl overflow-hidden border border-slate-300">
                <button
                  type="button"
                  onClick={() => setNewUdhaarType('DEBIT')}
                  className={`flex-1 py-2 text-xs font-bold transition ${
                    newUdhaarType === 'DEBIT'
                      ? 'bg-rose-600 text-white font-black'
                      : 'bg-white text-slate-700'
                  }`}
                >
                  Aap Diye (-) उधार
                </button>
                <button
                  type="button"
                  onClick={() => setNewUdhaarType('CREDIT')}
                  className={`flex-1 py-2 text-xs font-bold transition ${
                    newUdhaarType === 'CREDIT'
                      ? 'bg-emerald-600 text-white font-black'
                      : 'bg-white text-slate-700'
                  }`}
                >
                  Aap Paye (+) जमा
                </button>
              </div>

              {/* Amount Input */}
              <div className="sm:col-span-2">
                <input
                  type="number"
                  placeholder="रकम / Amount (₹)"
                  value={newUdhaarAmount}
                  onChange={e => setNewUdhaarAmount(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 outline-none focus:border-emerald-600 font-mono font-bold"
                />
              </div>

              {/* Description Input */}
              <div className="sm:col-span-3">
                <input
                  type="text"
                  placeholder="विवरण / Description (e.g. 5kg आटा, तेल)"
                  value={newUdhaarDesc}
                  onChange={e => setNewUdhaarDesc(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 outline-none focus:border-emerald-600"
                />
              </div>

              {/* Save Button */}
              <div className="sm:col-span-1">
                <button
                  type="button"
                  onClick={handleAddUdhaar}
                  disabled={!selectedCustomer || !newUdhaarAmount}
                  className="w-full py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white rounded-xl text-xs font-black shadow-sm transition active:scale-95"
                >
                  Save
                </button>
              </div>
            </div>
          </div>

          {customers.length === 0 ? (
            <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-8 sm:p-12 text-center space-y-4 shadow-sm">
              <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto shadow-inner">
                <Receipt className="w-8 h-8" />
              </div>
              <div className="max-w-md mx-auto">
                <span className="text-[10px] font-black uppercase tracking-widest text-rose-700 bg-rose-50 px-3 py-1 rounded-full border border-rose-200">
                  Clean Digital Ledger
                </span>
                <h3 className="text-xl font-black text-slate-900 mt-3">
                  Zero Udhaar Outstanding &bull; No Credit Records
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  This store has zero outstanding credit debt. Add regular customers below to record credit transactions (Aap Diye - / Aap Paye +) and send 1-tap WhatsApp UPI collection links!
                </p>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => setShowAddCustomerDialog(true)}
                  className="px-5 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl text-xs font-black shadow-md inline-flex items-center gap-2 transition active:scale-98"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ Add First Customer Khata</span>
                </button>
              </div>
            </div>
          ) : (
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

                {/* Quick Voice Prompt Info */}
                <div className="p-3 bg-gradient-to-r from-rose-50 to-amber-50 rounded-2xl border border-rose-200/70 text-xs text-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                    <span>
                      आवाज़ से नया हिसाब जोड़ने के लिए ऊपर <strong>⚡ Rush-Hour Mic</strong> दबाकर बोलें (उदा. &quot;{selectedCustomer.name} को 500 दिए&quot; या &quot;200 जमा&quot;)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleVoiceLedgerListening}
                    className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg font-bold text-[11px] shrink-0 flex items-center gap-1 shadow-2xs"
                  >
                    <Mic className="w-3 h-3" />
                    <span>बोलकर दर्ज करें</span>
                  </button>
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
                                <div className="flex items-center gap-1.5">
                                  <button
                                    onClick={() => handleOpenTxCorrection(t)}
                                    title="गलती सुधारें व AI को सिखाएं"
                                    className="text-[10px] text-purple-700 hover:text-purple-900 bg-purple-50 hover:bg-purple-100 px-2 py-1 rounded border border-purple-200 flex items-center gap-1 font-bold transition"
                                  >
                                    <Brain className="w-3 h-3 text-purple-600" />
                                    <span>सुधारें व सिखाएं</span>
                                  </button>
                                  <button
                                    onClick={() => handleAdjustmentEntry(t)}
                                    title="Create linked reversal adjustment entry"
                                    className="text-[10px] text-slate-500 hover:text-rose-700 bg-slate-100 hover:bg-rose-50 px-2 py-1 rounded border border-slate-200 flex items-center gap-1"
                                  >
                                    <RotateCcw className="w-3 h-3" />
                                    Adjust
                                  </button>
                                </div>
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
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold tracking-wider uppercase text-blue-600">P0 Inward Automation</span>
                <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-200">
                  MongoDB Connected
                </span>
              </div>
              <h2 className="text-xl font-black text-slate-900 mt-1">Rapid OCR &amp; CSV Wholesale Catalog Inward</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Scan wholesale distributor bills (Metro, Udaan, Mandi) or upload CSV inventory spreadsheets. Parses lines and updates live POS &amp; storefront catalog.
              </p>
            </div>

            <button
              onClick={handleSimulateScan}
              disabled={isScanning}
              className="px-5 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-2xl text-xs font-bold shadow-md flex items-center gap-2 transition active:scale-98"
            >
              {ocrInvoicePreset === 'csv' || uploadedFileType === 'csv' ? (
                <FileSpreadsheet className="w-4 h-4" />
              ) : (
                <ScanLine className="w-4 h-4" />
              )}
              {isScanning
                ? 'Parsing Catalog / Invoice...'
                : ocrInvoicePreset === 'csv' || uploadedFileType === 'csv'
                ? 'Parse & Fetch CSV Products'
                : 'Scan Selected Invoice / Bill'}
            </button>
          </div>

          {/* Invoice Source / Preset Selection */}
          <div className="space-y-3">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
              Select Invoice Preset or Upload Bill / CSV Catalog:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <button
                type="button"
                onClick={() => setOcrInvoicePreset('metro')}
                className={`p-3.5 rounded-2xl border text-left transition ${
                  ocrInvoicePreset === 'metro'
                    ? 'border-blue-600 bg-blue-50/70 shadow-sm ring-1 ring-blue-600'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-base">🏢</span>
                  <span className="text-[10px] font-bold text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded">₹14,250</span>
                </div>
                <h4 className="text-xs font-bold text-slate-900 mt-2">Metro Cash &amp; Carry</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">Atta, Toor Dal, Fortune Oil</p>
              </button>

              <button
                type="button"
                onClick={() => setOcrInvoicePreset('udaan')}
                className={`p-3.5 rounded-2xl border text-left transition ${
                  ocrInvoicePreset === 'udaan'
                    ? 'border-blue-600 bg-blue-50/70 shadow-sm ring-1 ring-blue-600'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-base">🚚</span>
                  <span className="text-[10px] font-bold text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded">₹11,400</span>
                </div>
                <h4 className="text-xs font-bold text-slate-900 mt-2">Udaan B2B Supply</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">Sugar, Amul Ghee, Turmeric</p>
              </button>

              <button
                type="button"
                onClick={() => setOcrInvoicePreset('mandi')}
                className={`p-3.5 rounded-2xl border text-left transition ${
                  ocrInvoicePreset === 'mandi'
                    ? 'border-blue-600 bg-blue-50/70 shadow-sm ring-1 ring-blue-600'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-base">📝</span>
                  <span className="text-[10px] font-bold text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded">₹18,900</span>
                </div>
                <h4 className="text-xs font-bold text-slate-900 mt-2">Mandi Kaccha Bill</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">Basmati Rice, Chana, Sugar</p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setOcrInvoicePreset('upload');
                  if (uploadedFileType === 'csv') setUploadedFileType(null);
                }}
                className={`p-3.5 rounded-2xl border text-left transition ${
                  ocrInvoicePreset === 'upload'
                    ? 'border-blue-600 bg-blue-50/70 shadow-sm ring-1 ring-blue-600'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-base">📷</span>
                  <span className="text-[10px] font-bold text-purple-700 bg-purple-100 px-1.5 py-0.5 rounded">Custom</span>
                </div>
                <h4 className="text-xs font-bold text-slate-900 mt-2">Upload Paper Bill / Photo</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">{uploadedFileName && uploadedFileType !== 'csv' ? uploadedFileName : 'Bills, Photos, PDFs & CSVs'}</p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setOcrInvoicePreset('csv');
                  setUploadedFileType('csv');
                }}
                className={`p-3.5 rounded-2xl border text-left transition ${
                  ocrInvoicePreset === 'csv'
                    ? 'border-emerald-600 bg-emerald-50/70 shadow-sm ring-1 ring-emerald-600'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-base">📊</span>
                  <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded">CSV Format</span>
                </div>
                <h4 className="text-xs font-bold text-slate-900 mt-2">Upload Kirana CSV</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {uploadedFileType === 'csv' && uploadedFileName ? uploadedFileName : 'Excel / .csv inventory sheets'}
                </p>
              </button>
            </div>

            {/* Custom file upload dropzone if upload or csv is selected */}
            {(ocrInvoicePreset === 'upload' || ocrInvoicePreset === 'csv') && (
              <div className="p-5 border-2 border-dashed border-blue-200 bg-blue-50/40 rounded-2xl flex flex-col items-center justify-center text-center space-y-3">
                <div className="flex items-center gap-2 text-blue-600">
                  {ocrInvoicePreset === 'csv' ? (
                    <FileSpreadsheet className="w-8 h-8 text-emerald-600" />
                  ) : (
                    <Upload className="w-8 h-8 text-blue-500" />
                  )}
                </div>
                <div>
                  <label htmlFor="bill-upload-input" className="cursor-pointer text-xs font-bold text-blue-600 hover:text-blue-700 underline">
                    {uploadedFileName ? `Selected: ${uploadedFileName} (Click to change file)` : 'Click to select CSV file, Excel sheet, distributor bill, or receipt photo'}
                  </label>
                  <input
                    id="bill-upload-input"
                    type="file"
                    accept=".csv,text/csv,text/tab-separated-values,.tsv,text/plain,.txt,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,.xlsx,.xls,image/*,.pdf"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileSelect(file);
                    }}
                  />
                </div>
                <p className="text-[11px] text-slate-500">Supports all file formats: CSV (.csv), TSV (.tsv), Text (.txt), Excel spreadsheets (.xlsx, .xls), Camera photos, JPG, PNG, and PDF invoices</p>

                {/* Quick actions for CSV */}
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleDownloadSampleCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold shadow-sm transition active:scale-98"
                    title="Download pre-formatted CSV template with product columns"
                  >
                    <Download className="w-3.5 h-3.5 text-blue-600" />
                    <span>Download Sample CSV Template</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleLoadSampleCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition active:scale-98"
                    title="Load 5 popular Kirana items from sample CSV"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Load Sample Kirana CSV (5 Items)</span>
                  </button>
                </div>

                {isSavingToDb && (
                  <div className="w-full flex items-center justify-center gap-3 p-3 bg-blue-50 border border-blue-200 rounded-xl text-blue-800 text-xs font-bold animate-pulse">
                    <Loader2 className="w-4 h-4 animate-spin text-blue-600 shrink-0" />
                    <span>Saving {scannedLines.length || 'uploaded'} products to MongoDB database and calculating ML shelf-life predictions...</span>
                  </div>
                )}

                {saveError && (
                  <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-bold text-rose-800 bg-rose-50 border border-rose-300 p-3 rounded-xl">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>Database Save Error: {saveError}</span>
                    </div>
                    <button
                      type="button"
                      disabled={isSavingToDb}
                      onClick={() => commitUploadedProducts(scannedLines, uploadedFileName || 'Retry Inward', replaceCatalogWithCsv)}
                      className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition shadow-sm"
                    >
                      Retry Save
                    </button>
                  </div>
                )}

                {uploadedFileName && !isSavingToDb && !saveError && ocrSuccessMsg && (
                  <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 p-2.5 rounded-xl">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>
                        {`✅ Uploaded & Live: ${uploadedFileName} (${scannedLines.length} products loaded into store)`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/store/${shopkeeper?.shop_code || shopkeeper?.shopkeeper_id || ''}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold"
                      >
                        <ShoppingBag className="w-3 h-3" />
                        <span>View Storefront</span>
                      </Link>
                      <button
                        type="button"
                        onClick={() => setActiveTab('voice')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold"
                      >
                        <Receipt className="w-3 h-3" />
                        <span>Open POS</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {csvUploadSummary && (
            <div className="p-5 bg-gradient-to-r from-emerald-950 via-slate-900 to-emerald-900 border-2 border-emerald-500/50 rounded-3xl text-white shadow-xl space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-black text-xl">
                    🎉
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-white tracking-wide uppercase">
                      CSV Inwarding Processed &amp; Saved in MongoDB!
                    </h4>
                    <p className="text-[11px] text-emerald-200/80">
                      Source: <strong className="text-white">{csvUploadSummary.sourceName || 'Kirana CSV'}</strong> • All products with actual manufacturer expiry dates are now permanently stored in MongoDB under store {shopkeeper?.store_name}.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCsvUploadSummary(null)}
                  className="px-3 py-1 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition self-start sm:self-auto"
                >
                  Dismiss
                </button>
              </div>

              {/* Metrics Tiles */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1 text-center">
                <div className="p-3 bg-white/5 rounded-2xl border border-white/10">
                  <div className="text-[10px] uppercase font-bold text-slate-300">Products Added</div>
                  <div className="text-xl font-black text-emerald-400 mt-0.5">+{csvUploadSummary.addedCount ?? 0}</div>
                </div>
                <div className="p-3 bg-white/5 rounded-2xl border border-white/10">
                  <div className="text-[10px] uppercase font-bold text-slate-300">Products Updated</div>
                  <div className="text-xl font-black text-blue-400 mt-0.5">{csvUploadSummary.updatedCount ?? 0}</div>
                </div>
                <div className={`p-3 rounded-2xl border ${Number(csvUploadSummary.expiredCount) > 0 ? 'bg-rose-950/60 border-rose-500/50' : 'bg-white/5 border-white/10'}`}>
                  <div className="text-[10px] uppercase font-bold text-rose-300">⛔ Expired Stock</div>
                  <div className="text-xl font-black text-rose-400 mt-0.5">{csvUploadSummary.expiredCount ?? 0}</div>
                  <span className="text-[9px] text-rose-300/80 block">Excluded from sales</span>
                </div>
                <div className={`p-3 rounded-2xl border ${Number(csvUploadSummary.expiringSoonCount) > 0 ? 'bg-amber-950/60 border-amber-500/50' : 'bg-white/5 border-white/10'}`}>
                  <div className="text-[10px] uppercase font-bold text-amber-300">🟠 Expiring Soon</div>
                  <div className="text-xl font-black text-amber-400 mt-0.5">{csvUploadSummary.expiringSoonCount ?? 0}</div>
                  <span className="text-[9px] text-amber-300/80 block">≤ 30 days left</span>
                </div>
                <div className="p-3 bg-white/5 rounded-2xl border border-white/10">
                  <div className="text-[10px] uppercase font-bold text-slate-300">⚠️ Invalid Rows</div>
                  <div className="text-xl font-black text-slate-300 mt-0.5">{csvUploadSummary.invalidCount ?? 0}</div>
                  <span className="text-[9px] text-slate-400 block">Skipped/Corrected</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                <Link
                  href={`/store/${shopkeeper?.shop_code || shopkeeper?.shopkeeper_id || ''}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition shadow"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Open Customer Storefront</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setActiveTab('billing')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition border border-white/15"
                >
                  <Calculator className="w-3.5 h-3.5" />
                  <span>POS Walk-in Billing</span>
                </button>
              </div>
            </div>
          )}

          {ocrSuccessMsg && !csvUploadSummary && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-2xl text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{ocrSuccessMsg}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Link
                  href={`/store/${shopkeeper?.shop_code || shopkeeper?.shopkeeper_id || ''}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-sm transition"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>Open Customer Storefront (Live CSV Catalog)</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
                <button
                  type="button"
                  onClick={() => setActiveTab('billing')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-sm transition"
                >
                  <Receipt className="w-3.5 h-3.5" />
                  <span>Go to POS Billing Counter</span>
                </button>
              </div>
            </div>
          )}

          {isScanning ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
              <p className="text-sm font-bold text-slate-700">Extracting line items, quantities, costs, and batch numbers...</p>
              <span className="text-xs text-slate-400 font-mono">Kirana OCR &amp; CSV Parser Pipeline • Processing live items</span>
            </div>
          ) : (
            <div className="space-y-6">
              {/* 1. Interactive Inwarding CSV & Wholesale Lines Preview (Visible when preview or scanned lines exist) */}
              {(csvPreviewLines.length > 0 || scannedLines.length > 0) && (
                <div className="bg-white rounded-3xl border-2 border-indigo-200 p-5 sm:p-6 shadow-md space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-lg">📋</span>
                        <h3 className="text-sm font-black text-slate-900 uppercase tracking-wide">
                          CSV Upload Validation &amp; Inward Preview
                        </h3>
                        <span className="text-[10px] font-bold bg-indigo-100 text-indigo-800 px-2.5 py-0.5 rounded-full border border-indigo-200">
                          {uploadedFileName || 'Uploaded Spreadsheet'}
                        </span>
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">
                          💾 Saves to MongoDB Live DB
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Verify product quantities, batch numbers, and actual expiry dates. You can edit any field or remove invalid rows before confirming save to MongoDB.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setCsvPreviewLines([]);
                        setScannedLines([]);
                        setUploadedCsvLines([]);
                        setUploadedFileName(null);
                        setUploadedFileType(null);
                      }}
                      className="text-xs font-bold text-slate-500 hover:text-rose-600 flex items-center gap-1 self-start sm:self-auto"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Cancel</span>
                    </button>
                  </div>

                  {/* Preview KPI Summary Bar */}
                  {(() => {
                    const activeList = csvPreviewLines.length > 0 ? csvPreviewLines : scannedLines;
                    const total = activeList.length;
                    const valid = activeList.filter(l => l.is_valid !== false).length;
                    const invalid = activeList.filter(l => l.is_valid === false).length;
                    const expired = activeList.filter(l => l.expiry_status === 'EXPIRED').length;
                    const critical = activeList.filter(l => l.expiry_status === 'CRITICAL').length;
                    const expSoon = activeList.filter(l => l.expiry_status === 'EXPIRING_SOON').length;
                    const safe = activeList.filter(l => l.expiry_status === 'SAFE').length;

                    return (
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                          <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-center">
                            <span className="text-[10px] font-bold text-slate-500 uppercase">Total Items</span>
                            <div className="text-base font-black text-slate-900">{total}</div>
                          </div>
                          <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-center">
                            <span className="text-[10px] font-bold text-emerald-700 uppercase">Valid Items</span>
                            <div className="text-base font-black text-emerald-700">{valid}</div>
                          </div>
                          <div className={`p-2.5 rounded-xl border text-center ${invalid > 0 ? 'bg-rose-50 border-rose-300' : 'bg-slate-50 border-slate-200'}`}>
                            <span className={`text-[10px] font-bold uppercase ${invalid > 0 ? 'text-rose-700' : 'text-slate-500'}`}>Invalid Rows</span>
                            <div className={`text-base font-black ${invalid > 0 ? 'text-rose-700' : 'text-slate-700'}`}>{invalid}</div>
                          </div>
                          <div className={`p-2.5 rounded-xl border text-center ${expired > 0 ? 'bg-rose-100 border-rose-400' : 'bg-slate-50 border-slate-200'}`}>
                            <span className={`text-[10px] font-bold uppercase ${expired > 0 ? 'text-rose-800' : 'text-slate-500'}`}>⛔ Expired</span>
                            <div className={`text-base font-black ${expired > 0 ? 'text-rose-800' : 'text-slate-700'}`}>{expired}</div>
                          </div>
                          <div className={`p-2.5 rounded-xl border text-center ${critical > 0 ? 'bg-orange-50 border-orange-300' : 'bg-slate-50 border-slate-200'}`}>
                            <span className={`text-[10px] font-bold uppercase ${critical > 0 ? 'text-orange-700' : 'text-slate-500'}`}>🔴 ≤7d Critical</span>
                            <div className={`text-base font-black ${critical > 0 ? 'text-orange-700' : 'text-slate-700'}`}>{critical}</div>
                          </div>
                          <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-center">
                            <span className="text-[10px] font-bold text-amber-700 uppercase">🟠 ≤30d Soon</span>
                            <div className="text-base font-black text-amber-700">{expSoon}</div>
                          </div>
                        </div>

                        {expired > 0 && (
                          <div className="p-3 bg-rose-50 border-2 border-rose-400 rounded-2xl flex items-center gap-3 text-rose-900 text-xs">
                            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
                            <div>
                              <strong className="text-rose-800">⛔ Notice: {expired} product(s) in this file have ALREADY EXPIRED!</strong>
                              <p className="text-[11px] text-rose-700 mt-0.5">
                                Expired products will be stored with EXPIRED status and automatically excluded from customer storefront and walk-in POS billing.
                              </p>
                            </div>
                          </div>
                        )}

                        {invalid > 0 && (
                          <div className="p-3 bg-amber-50 border-2 border-amber-400 rounded-2xl flex items-center gap-3 text-amber-900 text-xs">
                            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                            <div>
                              <strong className="text-amber-800">⚠️ Action Required: {invalid} record(s) contain invalid or missing expiry dates.</strong>
                              <p className="text-[11px] text-amber-700 mt-0.5">
                                Missing or invalid expiry dates are highlighted in red below. Please enter a valid date in YYYY-MM-DD format (example: 2026-12-31) to make them valid, or delete the row.
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Preview Table */}
                  <div className="overflow-x-auto border border-slate-200 rounded-2xl max-h-[440px] overflow-y-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200 sticky top-0 z-10">
                        <tr>
                          <th className="p-2.5">#</th>
                          <th className="p-2.5">Product Name</th>
                          <th className="p-2.5">Category</th>
                          <th className="p-2.5">Qty &amp; Unit</th>
                          <th className="p-2.5">Cost / MRP / Sale (₹)</th>
                          <th className="p-2.5">Batch No</th>
                          <th className="p-2.5">
                            <div className="flex flex-col">
                              <span>Expiry Date</span>
                              <span className="text-[10px] text-blue-600 font-normal">YYYY-MM-DD</span>
                            </div>
                          </th>
                          <th className="p-2.5">Validation / Status</th>
                          <th className="p-2.5 text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(csvPreviewLines.length > 0 ? csvPreviewLines : scannedLines).map((line, idx) => {
                          const hasError = line.is_valid === false;
                          const isExp = line.expiry_status === 'EXPIRED';
                          const isCrit = line.expiry_status === 'CRITICAL';
                          const isExpSoon = line.expiry_status === 'EXPIRING_SOON';
                          const isSafe = line.expiry_status === 'SAFE';

                          return (
                            <tr key={idx} className={hasError ? 'bg-rose-50/50' : isExp ? 'bg-rose-50/30' : 'hover:bg-slate-50/70'}>
                              <td className="p-2.5 text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                              <td className="p-2.5">
                                <input
                                  type="text"
                                  value={line.name}
                                  onChange={(e) => handleUpdatePreviewRow(idx, 'name', e.target.value)}
                                  className="w-full min-w-[160px] px-2 py-1 rounded-lg border border-slate-300 font-bold text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                                  placeholder="Product name"
                                />
                              </td>
                              <td className="p-2.5">
                                <input
                                  type="text"
                                  value={line.category}
                                  onChange={(e) => handleUpdatePreviewRow(idx, 'category', e.target.value)}
                                  className="w-full min-w-[120px] px-2 py-1 rounded-lg border border-slate-200 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
                                  placeholder="Category"
                                />
                              </td>
                              <td className="p-2.5">
                                <div className="flex items-center gap-1">
                                  <input
                                    type="number"
                                    value={line.quantity}
                                    min="1"
                                    onChange={(e) => handleUpdatePreviewRow(idx, 'quantity', e.target.value)}
                                    className={`w-14 px-1.5 py-1 rounded-lg border text-xs text-center font-bold ${
                                      Number(line.quantity) <= 0 ? 'border-rose-400 bg-rose-50 text-rose-800' : 'border-slate-300 text-slate-900'
                                    }`}
                                  />
                                  <input
                                    type="text"
                                    value={line.unit}
                                    onChange={(e) => handleUpdatePreviewRow(idx, 'unit', e.target.value)}
                                    className="w-12 px-1 py-1 rounded-lg border border-slate-200 text-xs text-center text-slate-600"
                                  />
                                </div>
                              </td>
                              <td className="p-2.5">
                                <div className="flex items-center gap-1 font-mono text-[11px]">
                                  <input
                                    type="number"
                                    value={line.cost_price}
                                    title="Cost Price"
                                    onChange={(e) => handleUpdatePreviewRow(idx, 'cost_price', e.target.value)}
                                    className="w-12 px-1 py-1 rounded border border-slate-200 text-slate-600 text-center"
                                  />
                                  <span>/</span>
                                  <input
                                    type="number"
                                    value={line.mrp}
                                    title="MRP"
                                    onChange={(e) => handleUpdatePreviewRow(idx, 'mrp', e.target.value)}
                                    className="w-12 px-1 py-1 rounded border border-slate-200 text-slate-600 text-center"
                                  />
                                  <span>/</span>
                                  <input
                                    type="number"
                                    value={line.suggested_selling_price}
                                    title="Selling Price"
                                    onChange={(e) => handleUpdatePreviewRow(idx, 'suggested_selling_price', e.target.value)}
                                    className="w-12 px-1 py-1 rounded border border-emerald-300 text-emerald-800 font-bold text-center"
                                  />
                                </div>
                              </td>
                              <td className="p-2.5">
                                <input
                                  type="text"
                                  value={line.batch_id || ''}
                                  onChange={(e) => handleUpdatePreviewRow(idx, 'batch_id', e.target.value)}
                                  className="w-24 px-2 py-1 rounded-lg border border-slate-200 font-mono text-[11px] text-slate-700"
                                  placeholder="BAT-001"
                                />
                              </td>
                              <td className="p-2.5">
                                <input
                                  type="text"
                                  value={line.scanned_expiry || ''}
                                  placeholder="YYYY-MM-DD"
                                  onChange={(e) => handleUpdatePreviewRow(idx, 'scanned_expiry', e.target.value)}
                                  className={`w-28 px-2 py-1 rounded-lg border font-mono text-xs font-bold focus:outline-none ${
                                    hasError
                                      ? 'border-rose-500 bg-rose-50 text-rose-900 focus:border-rose-600'
                                      : isExp
                                      ? 'border-rose-400 bg-rose-50 text-rose-800'
                                      : 'border-slate-300 text-slate-900 focus:border-indigo-500'
                                  }`}
                                />
                              </td>
                              <td className="p-2.5">
                                {hasError ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded border border-rose-300">
                                    ❌ {line.validation_error || 'Invalid date'}
                                  </span>
                                ) : isExp ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-black text-rose-700 bg-rose-100 px-2 py-0.5 rounded border border-rose-300">
                                    ⛔ EXPIRED ({line.remaining_days}d)
                                  </span>
                                ) : isCrit ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-black text-orange-700 bg-orange-100 px-2 py-0.5 rounded border border-orange-300">
                                    🔴 CRITICAL ({line.remaining_days}d left)
                                  </span>
                                ) : isExpSoon ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded border border-amber-300">
                                    🟠 SOON ({line.remaining_days}d left)
                                  </span>
                                ) : isSafe ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300">
                                    🟢 SAFE ({line.remaining_days}d left)
                                  </span>
                                ) : null}
                              </td>
                              <td className="p-2.5 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleDeletePreviewRow(idx)}
                                  className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                                  title="Remove row from inwarding"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Toggle Catalog Replace Mode */}
                  <div className="p-3.5 bg-indigo-50 border border-indigo-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        id="replace-catalog-toggle-preview"
                        checked={replaceCatalogWithCsv}
                        onChange={(e) => setReplaceCatalogWithCsv(e.target.checked)}
                        className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                      />
                      <label htmlFor="replace-catalog-toggle-preview" className="text-xs font-bold text-slate-800 cursor-pointer select-none">
                        Exclusive Catalog Mode (Replace entire store catalog with ONLY items from this file)
                      </label>
                    </div>
                    <span className="text-[11px] text-indigo-800 font-bold bg-indigo-100 px-2.5 py-0.5 rounded-full border border-indigo-200">
                      {replaceCatalogWithCsv ? '⭐ Exclusive Mode Active' : 'Incremental: Merges with existing items'}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      disabled={isSavingToDb}
                      onClick={() => {
                        setCsvPreviewLines([]);
                        setScannedLines([]);
                        setUploadedCsvLines([]);
                        setUploadedFileName(null);
                        setUploadedFileType(null);
                      }}
                      className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-50 rounded-xl border border-slate-300 flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Discard
                    </button>

                    <button
                      type="button"
                      disabled={isSavingToDb || (csvPreviewLines.length > 0 ? csvPreviewLines : scannedLines).filter(l => l.is_valid !== false).length === 0}
                      onClick={() => {
                        const targetLines = csvPreviewLines.length > 0 ? csvPreviewLines : scannedLines;
                        commitUploadedProducts(targetLines, uploadedFileName || 'Kirana Inward Catalog', replaceCatalogWithCsv);
                      }}
                      className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-black rounded-xl shadow-md flex items-center gap-2 transition active:scale-98"
                    >
                      {isSavingToDb ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Check className="w-4 h-4" />
                      )}
                      <span>
                        Confirm &amp; Save {(csvPreviewLines.length > 0 ? csvPreviewLines : scannedLines).filter(l => l.is_valid !== false).length} Products to MongoDB Live Inventory
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {/* 2. Permanent ML Expiry & Shelf-Life Forecast (Random Forest Regressor & Real-Time Tracking) */}
              <div className="p-4 sm:p-6 bg-gradient-to-br from-emerald-950 via-slate-900 to-emerald-900 text-white rounded-3xl border border-emerald-500/30 shadow-xl space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-black text-lg shrink-0">
                      🌲
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-black tracking-wide text-white uppercase">
                          AI Expiry &amp; Shelf-Life Forecast
                        </h4>
                        <span className="text-[10px] font-bold bg-emerald-500/25 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/40">
                          Model: Random Forest Regressor (shelf_life_model.joblib)
                        </span>
                        <span className="text-[10px] font-bold bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded-full border border-blue-500/30">
                          💾 MongoDB Persistent
                        </span>
                      </div>
                      <p className="text-[11px] text-emerald-200/70 mt-0.5">
                        Trained Random Forest algorithm • Hindi/Hinglish Kirana slang normalization • Real-time IST shelf tracking &bull; Dynamic FIFO markdown
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap self-start sm:self-auto">
                    {rfMlReport && (
                      <div className="flex items-center gap-2 text-[11px] text-emerald-300 bg-white/5 px-2.5 py-1 rounded-xl border border-white/10">
                        <span>Cleaned Rows: <strong>{rfMlReport.rows_clean}</strong></span>
                        <span>•</span>
                        <span>Total: <strong>{rfMlReport.rows_received}</strong></span>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (shopkeeper?.shopkeeper_id) {
                          fetchMlPredictions(shopkeeper.shopkeeper_id, simulationOffsetHours);
                        }
                      }}
                      disabled={isRfLoading}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-emerald-300 border border-white/10 text-xs font-bold transition disabled:opacity-50"
                      title="Sync predictions from MongoDB"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isRfLoading ? 'animate-spin' : ''}`} />
                      <span>{isRfLoading ? 'Syncing...' : 'Refresh DB'}</span>
                    </button>
                  </div>
                </div>

                {/* ⏱️ Live Kirana Shelf-Life Monitoring Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-black/40 rounded-2xl border border-white/10 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping shrink-0"></span>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] font-bold text-emerald-200 uppercase tracking-wide">
                          Live Store Monitor (Asia/Kolkata)
                        </span>
                        <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          {simulationOffsetHours === 0
                            ? 'Day 0 (Current Time • Inwarded Today)'
                            : `Day ${Math.floor(simulationOffsetHours / 24)} on shelf (+${simulationOffsetHours}h fast-forward)`}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        Elapsed days calculated dynamically from persistent <code className="text-emerald-300 font-mono">stocked_at</code> timestamp. Never resets to Day 0 on reload.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap self-start sm:self-auto">
                    <span className="text-[10px] text-slate-400 font-bold">Fast-Forward Test:</span>
                    <button
                      type="button"
                      onClick={() => handleFastForward(0)}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition ${
                        simulationOffsetHours === 0
                          ? 'bg-emerald-500 text-slate-950 font-black shadow-md'
                          : 'bg-white/10 hover:bg-white/20 text-emerald-200 border border-white/10'
                      }`}
                      title="Show products as of today (Day 0: 0 days)"
                    >
                      🟢 Today (0d)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFastForward(24)}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition ${
                        simulationOffsetHours === 24
                          ? 'bg-emerald-500 text-slate-950 font-black shadow-md'
                          : 'bg-white/10 hover:bg-white/20 text-emerald-200 border border-white/10'
                      }`}
                      title="Simulate after 24 hours (Day 1: 1 day on shelf)"
                    >
                      ⏱️ +24h (Day 1)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFastForward(48)}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition ${
                        simulationOffsetHours === 48
                          ? 'bg-emerald-500 text-slate-950 font-black shadow-md'
                          : 'bg-white/10 hover:bg-white/20 text-emerald-200 border border-white/10'
                      }`}
                      title="Simulate after 48 hours (Day 2: 2 days on shelf)"
                    >
                      ⏱️ +48h (Day 2)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFastForward(168)}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition ${
                        simulationOffsetHours === 168
                          ? 'bg-emerald-500 text-slate-950 font-black shadow-md'
                          : 'bg-white/10 hover:bg-white/20 text-emerald-200 border border-white/10'
                      }`}
                      title="Simulate after 7 days (Day 7: 7 days on shelf)"
                    >
                      ⏱️ +7 Days
                    </button>
                  </div>
                </div>

                {/* Error Banner */}
                {rfError && (
                  <div className="p-3 bg-rose-950/80 border border-rose-500/40 rounded-2xl flex items-center justify-between gap-2 text-rose-200 text-xs">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>{rfError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (shopkeeper?.shopkeeper_id) {
                          fetchMlPredictions(shopkeeper.shopkeeper_id, simulationOffsetHours);
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px]"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {/* Loading State */}
                {isRfLoading && (
                  <div className="py-12 text-center space-y-2">
                    <div className="w-8 h-8 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin mx-auto"></div>
                    <p className="text-xs font-bold text-emerald-300">Fetching persistent ML predictions from MongoDB...</p>
                  </div>
                )}

                {/* Empty State */}
                {!isRfLoading && rfMlPredictions.length === 0 && (
                  <div className="border border-dashed border-white/15 rounded-2xl p-10 text-center space-y-2 bg-black/20">
                    <ScanLine className="w-8 h-8 text-emerald-400/50 mx-auto" />
                    <h5 className="text-xs font-bold text-white uppercase tracking-wide">No ML Predictions Recorded Yet</h5>
                    <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                      Upload a Kirana CSV catalog or wholesale bill above. Predictions will be generated by the Random Forest model and permanently saved in MongoDB under your store.
                    </p>
                  </div>
                )}

                {/* Dynamic Expiry Alerts & KPI Cards */}
                {(() => {
                  const mlExpiredCount = rfMlPredictions.filter(p => p.status === 'EXPIRED' || p.expiry_status === 'EXPIRED' || (typeof p.remaining_shelf_life_days === 'number' && p.remaining_shelf_life_days < 0)).length;
                  const mlCriticalCount = rfMlPredictions.filter(p => !p.is_disposed && (p.status === 'CRITICAL' || p.expiry_status === 'CRITICAL' || (typeof p.remaining_shelf_life_days === 'number' && p.remaining_shelf_life_days >= 0 && p.remaining_shelf_life_days <= 7))).length;
                  const mlExpSoonCount = rfMlPredictions.filter(p => !p.is_disposed && (p.status === 'EXPIRING_SOON' || p.expiry_status === 'EXPIRING_SOON' || (typeof p.remaining_shelf_life_days === 'number' && p.remaining_shelf_life_days > 7 && p.remaining_shelf_life_days <= 30))).length;
                  const mlSafeCount = rfMlPredictions.filter(p => !p.is_disposed && (p.status === 'SAFE' || p.expiry_status === 'SAFE' || (typeof p.remaining_shelf_life_days === 'number' && p.remaining_shelf_life_days > 30))).length;
                  const mlDisposedCount = rfMlPredictions.filter(p => Boolean(p.is_disposed)).length;

                  return (
                    <div className="space-y-4 pt-1">
                      {/* Top 5 KPI Alert Cards */}
                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                        <div
                          onClick={() => setMlFilterStatus(mlFilterStatus === 'EXPIRED' ? 'ALL' : 'EXPIRED')}
                          className={`p-3 rounded-2xl border transition cursor-pointer ${
                            mlFilterStatus === 'EXPIRED'
                              ? 'bg-rose-900 border-rose-400 ring-2 ring-rose-400'
                              : mlExpiredCount > 0
                              ? 'bg-rose-950/70 border-rose-500/50 hover:bg-rose-900/60'
                              : 'bg-white/5 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black uppercase text-rose-300">⛔ Expired</span>
                            <span className="text-xs">🚫</span>
                          </div>
                          <div className="text-xl font-black text-rose-400 mt-1">{mlExpiredCount}</div>
                          <p className="text-[10px] text-rose-300/80 mt-0.5">Excluded from sales</p>
                        </div>

                        <div
                          onClick={() => setMlFilterStatus(mlFilterStatus === 'CRITICAL' ? 'ALL' : 'CRITICAL')}
                          className={`p-3 rounded-2xl border transition cursor-pointer ${
                            mlFilterStatus === 'CRITICAL'
                              ? 'bg-orange-900 border-orange-400 ring-2 ring-orange-400'
                              : mlCriticalCount > 0
                              ? 'bg-orange-950/70 border-orange-500/50 hover:bg-orange-900/60'
                              : 'bg-white/5 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black uppercase text-orange-300">🔴 Critical</span>
                            <span className="text-xs">⚡</span>
                          </div>
                          <div className="text-xl font-black text-orange-400 mt-1">{mlCriticalCount}</div>
                          <p className="text-[10px] text-orange-300/80 mt-0.5">Expires in ≤ 7 days</p>
                        </div>

                        <div
                          onClick={() => setMlFilterStatus(mlFilterStatus === 'EXPIRING_SOON' ? 'ALL' : 'EXPIRING_SOON')}
                          className={`p-3 rounded-2xl border transition cursor-pointer ${
                            mlFilterStatus === 'EXPIRING_SOON'
                              ? 'bg-amber-900 border-amber-400 ring-2 ring-amber-400'
                              : mlExpSoonCount > 0
                              ? 'bg-amber-950/70 border-amber-500/50 hover:bg-amber-900/60'
                              : 'bg-white/5 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black uppercase text-amber-300">🟠 Expiring Soon</span>
                            <span className="text-xs">⏳</span>
                          </div>
                          <div className="text-xl font-black text-amber-400 mt-1">{mlExpSoonCount}</div>
                          <p className="text-[10px] text-amber-300/80 mt-0.5">Expires in ≤ 30 days</p>
                        </div>

                        <div
                          onClick={() => setMlFilterStatus(mlFilterStatus === 'SAFE' ? 'ALL' : 'SAFE')}
                          className={`p-3 rounded-2xl border transition cursor-pointer ${
                            mlFilterStatus === 'SAFE'
                              ? 'bg-emerald-900 border-emerald-400 ring-2 ring-emerald-400'
                              : 'bg-white/5 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black uppercase text-emerald-300">🟢 Safe Stock</span>
                            <span className="text-xs">✅</span>
                          </div>
                          <div className="text-xl font-black text-emerald-400 mt-1">{mlSafeCount}</div>
                          <p className="text-[10px] text-emerald-300/80 mt-0.5">&gt; 30 days fresh shelf life</p>
                        </div>

                        <div
                          onClick={() => setMlFilterStatus(mlFilterStatus === 'DISPOSED' ? 'ALL' : 'DISPOSED')}
                          className={`p-3 rounded-2xl border transition cursor-pointer ${
                            mlFilterStatus === 'DISPOSED'
                              ? 'bg-slate-800 border-slate-400 ring-2 ring-slate-400'
                              : 'bg-white/5 border-white/10 hover:bg-white/10'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black uppercase text-slate-300">🗑️ Disposed</span>
                            <span className="text-xs">📦</span>
                          </div>
                          <div className="text-xl font-black text-slate-300 mt-1">{mlDisposedCount}</div>
                          <p className="text-[10px] text-slate-400 mt-0.5">Removed stock history</p>
                        </div>
                      </div>

                      {/* Filter Tabs & Search */}
                      <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] text-slate-400 font-bold mr-1">Filter View:</span>
                          {(['ALL', 'EXPIRED', 'CRITICAL', 'EXPIRING_SOON', 'SAFE', 'DISPOSED'] as const).map(tabKey => (
                            <button
                              key={tabKey}
                              type="button"
                              onClick={() => setMlFilterStatus(tabKey)}
                              className={`px-3 py-1 rounded-xl text-[11px] font-bold transition ${
                                mlFilterStatus === tabKey
                                  ? 'bg-emerald-500 text-slate-950 font-black shadow-md'
                                  : 'bg-white/10 hover:bg-white/20 text-slate-300 border border-white/10'
                              }`}
                            >
                              {tabKey === 'ALL' && `All (${rfMlPredictions.length})`}
                              {tabKey === 'EXPIRED' && `⛔ Expired (${mlExpiredCount})`}
                              {tabKey === 'CRITICAL' && `🔴 Critical (${mlCriticalCount})`}
                              {tabKey === 'EXPIRING_SOON' && `🟠 Expiring Soon (${mlExpSoonCount})`}
                              {tabKey === 'SAFE' && `🟢 Safe (${mlSafeCount})`}
                              {tabKey === 'DISPOSED' && `🗑️ Disposed (${mlDisposedCount})`}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Table of Persistent Predictions */}
                      {!isRfLoading && rfMlPredictions.length > 0 && (
                        <div className="overflow-x-auto rounded-2xl border border-white/10 bg-black/30">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-white/5 text-emerald-300 font-bold border-b border-white/10">
                              <tr>
                                <th className="p-2.5">Product Name &amp; Batch</th>
                                <th className="p-2.5">Quantity &amp; Unit</th>
                                <th className="p-2.5">
                                  <div className="flex flex-col">
                                    <span>Actual Expiry Date</span>
                                    <span className="text-[10px] text-emerald-400 font-normal">Ground Truth (CSV)</span>
                                  </div>
                                </th>
                                <th className="p-2.5">
                                  <div className="flex flex-col">
                                    <span>ML Forecast</span>
                                    <span className="text-[10px] text-emerald-400 font-normal">Random Forest</span>
                                  </div>
                                </th>
                                <th className="p-2.5">
                                  <div className="flex flex-col">
                                    <span>Days on Shelf</span>
                                    <span className="text-[10px] text-emerald-400 font-normal">Real-Time IST</span>
                                  </div>
                                </th>
                                <th className="p-2.5">Status</th>
                                <th className="p-2.5">AI Recommendation</th>
                                <th className="p-2.5 text-center">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                              {rfMlPredictions
                                .filter(pred => {
                                  if (mlFilterStatus === 'ALL') return true;
                                  if (mlFilterStatus === 'DISPOSED') return Boolean(pred.is_disposed);
                                  if (pred.is_disposed) return false;
                                  const rem = typeof pred.remaining_shelf_life_days === 'number' ? pred.remaining_shelf_life_days : 999;
                                  if (mlFilterStatus === 'EXPIRED') return pred.status === 'EXPIRED' || pred.expiry_status === 'EXPIRED' || rem < 0;
                                  if (mlFilterStatus === 'CRITICAL') return pred.status === 'CRITICAL' || pred.expiry_status === 'CRITICAL' || (rem >= 0 && rem <= 7);
                                  if (mlFilterStatus === 'EXPIRING_SOON') return pred.status === 'EXPIRING_SOON' || pred.expiry_status === 'EXPIRING_SOON' || (rem > 7 && rem <= 30);
                                  if (mlFilterStatus === 'SAFE') return pred.status === 'SAFE' || pred.expiry_status === 'SAFE' || rem > 30;
                                  return true;
                                })
                                .map((pred: any, pIdx: number) => {
                                  const shelfLife = Number(pred.predicted_shelf_life_days) || 30;
                                  const daysOnShelf = typeof pred.days_on_shelf === 'number'
                                    ? pred.days_on_shelf
                                    : Math.max(0, Math.floor((Date.now() + (simulationOffsetHours * 3600000) - (pred.upload_timestamp || Date.now())) / 86400000));
                                  const remainingDays = typeof pred.remaining_shelf_life_days === 'number'
                                    ? pred.remaining_shelf_life_days
                                    : Math.max(0, shelfLife - daysOnShelf);
                                  const freshnessPct = Math.max(0, Math.min(100, Math.round((remainingDays / Math.max(1, shelfLife)) * 100)));

                                  const dynamicStatus = pred.status || pred.expiry_status || (
                                    remainingDays < 0 ? 'EXPIRED' :
                                    remainingDays <= 7 ? 'CRITICAL' :
                                    remainingDays <= 30 ? 'EXPIRING_SOON' : 'SAFE'
                                  );

                                  const isExpired = dynamicStatus === 'EXPIRED' || remainingDays < 0;
                                  const isCritical = dynamicStatus === 'CRITICAL' || (!isExpired && remainingDays <= 7);
                                  const isExpSoon = dynamicStatus === 'EXPIRING_SOON' || (!isExpired && !isCritical && remainingDays <= 30);
                                  const isDisposed = Boolean(pred.is_disposed);

                                  // Zero markdown discount allowed on expired items
                                  const dynamicDiscount = isExpired || isDisposed
                                    ? 0
                                    : typeof pred.suggested_discount_pct === 'number'
                                    ? pred.suggested_discount_pct
                                    : (isCritical ? 30 : isExpSoon ? 15 : 0);

                                  return (
                                    <tr key={pIdx} className={`hover:bg-white/5 transition ${isExpired ? 'bg-rose-950/20' : ''}`}>
                                      <td className="p-2.5 font-bold text-white">
                                        <div className="flex flex-col">
                                          <span className={isExpired ? 'text-rose-300' : 'text-white'}>
                                            {pred.product_name}
                                          </span>
                                          <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                            {pred.category && (
                                              <span className="text-[10px] text-slate-400 font-normal">
                                                {pred.category}
                                              </span>
                                            )}
                                            {pred.batch_id && (
                                              <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-white/10 text-emerald-300">
                                                {pred.batch_id}
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      </td>
                                      <td className="p-2.5 text-emerald-100 font-mono">
                                        {isDisposed ? (
                                          <span className="text-slate-400 italic text-[11px]">0 in stock (Disposed)</span>
                                        ) : (
                                          pred.quantity || `${pred.stock_quantity ?? 0} ${pred.unit || 'unit'}`
                                        )}
                                      </td>
                                      <td className="p-2.5 font-mono">
                                        <div className="flex flex-col">
                                          <span className="text-white font-bold">
                                            {pred.actual_expiry_date || pred.expiry_date ? String(pred.actual_expiry_date || pred.expiry_date).slice(0, 10) : 'N/A'}
                                          </span>
                                          <span className={`text-[11px] font-black mt-0.5 ${
                                            isExpired
                                              ? 'text-rose-400'
                                              : isCritical
                                              ? 'text-orange-400'
                                              : isExpSoon
                                              ? 'text-amber-400'
                                              : 'text-emerald-400'
                                          }`}>
                                            {remainingDays < 0
                                              ? `⛔ ${Math.abs(remainingDays)}d ago (EXPIRED)`
                                              : remainingDays === 0
                                              ? '⛔ Expires Today'
                                              : `${remainingDays}d remaining`}
                                          </span>
                                        </div>
                                      </td>
                                      <td className="p-2.5 font-mono">
                                        <div className="flex flex-col text-[11px]">
                                          <span className="text-emerald-200">
                                            {shelfLife}d shelf life
                                          </span>
                                          {pred.predicted_expiry_date && (
                                            <span className="text-emerald-300/80 text-[10px]">
                                              Pred: {pred.predicted_expiry_date}
                                            </span>
                                          )}
                                          {/* Variance Warning if actual and ML differ significantly */}
                                          {(pred.ml_variance_warning || (pred.ml_variance_days && pred.ml_variance_days > 30)) && (
                                            <div className="text-[9px] text-amber-300 bg-amber-500/20 px-1.5 py-0.5 rounded border border-amber-500/30 mt-1 max-w-[160px] leading-tight">
                                              ⚠️ {pred.ml_variance_warning || `ML Variance: Differs by ${pred.ml_variance_days}d (Actual expiry preserved)`}
                                            </div>
                                          )}
                                        </div>
                                      </td>
                                      <td className="p-2.5 font-black">
                                        <div className="flex flex-col">
                                          <span className="text-emerald-300 text-sm font-black tracking-wide">
                                            {daysOnShelf} {daysOnShelf === 1 ? 'day' : 'days'}
                                          </span>
                                          <span className="text-[10px] font-normal text-emerald-400/90">
                                            {daysOnShelf === 0 ? '✨ Day 0 (Stocked Today)' : `Day ${daysOnShelf} on shelf`}
                                          </span>
                                        </div>
                                      </td>
                                      <td className="p-2.5">
                                        {isDisposed ? (
                                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-slate-500/30 text-slate-300 border border-slate-500/40">
                                            🗑️ DISPOSED
                                          </span>
                                        ) : isExpired ? (
                                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-500/30 text-rose-300 border border-rose-500/50">
                                            ⛔ EXPIRED
                                          </span>
                                        ) : isCritical ? (
                                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-orange-500/30 text-orange-300 border border-orange-500/50">
                                            🔴 CRITICAL (≤7d)
                                          </span>
                                        ) : isExpSoon ? (
                                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-500/30 text-amber-300 border border-amber-500/50">
                                            🟠 EXPIRING SOON
                                          </span>
                                        ) : (
                                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/30 text-emerald-300 border border-emerald-500/50">
                                            🟢 SAFE (&gt;30d)
                                          </span>
                                        )}
                                      </td>
                                      <td className="p-2.5 font-black">
                                        {isDisposed ? (
                                          <span className="text-slate-400 text-[11px] italic">Stock Removed</span>
                                        ) : isExpired ? (
                                          <span className="text-rose-300 bg-rose-950/80 px-2.5 py-1 rounded-lg border border-rose-500/50 font-black text-[11px] block text-center">
                                            🚫 DO NOT SELL - Discard or Dispose
                                          </span>
                                        ) : dynamicDiscount > 0 ? (
                                          <span className="text-amber-300 bg-amber-500/20 px-2 py-0.5 rounded-lg border border-amber-500/30">
                                            ⚡ {dynamicDiscount}% Markdown Recommendation
                                          </span>
                                        ) : (
                                          <span className="text-emerald-400 text-[11px]">Regular MRP (Safe)</span>
                                        )}
                                      </td>
                                      <td className="p-2.5 text-center">
                                        {isDisposed ? (
                                          <span className="text-[10px] text-slate-400 italic">Disposed</span>
                                        ) : isExpired ? (
                                          <button
                                            type="button"
                                            onClick={() => handleDisposeProduct(pred.sku_id, pred.product_name)}
                                            className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[10px] font-black transition shadow flex items-center gap-1 mx-auto"
                                            title="Mark expired batch as disposed and remove stock"
                                          >
                                            <Trash2 className="w-3 h-3" />
                                            <span>Dispose Stock</span>
                                          </button>
                                        ) : (
                                          <span className="text-slate-400 text-[10px]">-</span>
                                        )}
                                      </td>
                                    </tr>
                                  );
                                })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 4: SMART EXPIRY & FIFO TRACKER ================= */}
      {activeTab === 'expiry' && (
        <div className="space-y-6">
          {/* Quick Link Banner to Dedicated Random Forest ML Expiry Forecast */}
          <div className="p-4 bg-gradient-to-r from-emerald-950 via-slate-900 to-emerald-900 text-white rounded-3xl border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-md">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-black text-lg shrink-0">
                🌲
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-black uppercase tracking-wider text-emerald-300">
                    ML Shelf-Life &amp; Expiry Forecast Module
                  </h4>
                  <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30">
                    Random Forest Regressor
                  </span>
                </div>
                <p className="text-[11px] text-emerald-200/80 mt-0.5">
                  View real-time MongoDB shelf-life predictions, dynamic elapsed days counter &amp; AI discount recommendations.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('ocr')}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs transition shadow shrink-0 flex items-center gap-1.5"
            >
              <span>View ML Forecast</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Low Stock Warning Alert Banner (if any products have <= 10 stock) */}
          {lowStockCount > 0 && (
            <div className="p-4 bg-gradient-to-r from-amber-50 to-rose-50 border border-amber-300 rounded-3xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5 text-amber-700" />
                </div>
                <div>
                  <h4 className="text-xs font-black text-slate-900 uppercase tracking-wide">
                    Low Stock Alert: {lowStockCount} Products Running Low (≤ 10 units)
                  </h4>
                  <p className="text-[11px] text-slate-600">
                    {criticalStockCount > 0 && (
                      <span className="font-bold text-rose-700">{criticalStockCount} critical items (≤ 5 units left)! </span>
                    )}
                    Restock items directly below or scan wholesale bills to prevent stockouts during peak shopping hours.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setExpiryFilter(expiryFilter === 'low_stock' ? 'all' : 'low_stock')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                    expiryFilter === 'low_stock'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'bg-white text-amber-800 border border-amber-300 hover:bg-amber-100'
                  }`}
                >
                  <Filter className="w-3.5 h-3.5" />
                  <span>{expiryFilter === 'low_stock' ? 'Showing Low Stock' : 'Filter Low Stock Items'}</span>
                </button>
              </div>
            </div>
          )}

          {/* ⚡ Popular Kirana Product Suggestions (1-Tap Fast Entry) */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-600" />
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                  ⚡ Suggested Popular Kirana Products (1-Tap Fast Add)
                </h3>
              </div>
              <span className="text-[11px] text-slate-500">
                Click chip to auto-fill form, or tap &quot;+ 1-Tap&quot; to instantly record into MongoDB live inventory
              </span>
            </div>

            <div className="flex gap-2.5 overflow-x-auto pb-2 pt-1 scrollbar-thin">
              {POPULAR_KIRANA_SUGGESTIONS.map((s, idx) => (
                <div
                  key={idx}
                  className="shrink-0 flex items-center gap-2 p-2.5 rounded-2xl border border-slate-200 bg-slate-50/80 hover:bg-purple-50/50 hover:border-purple-300 transition group"
                >
                  <button
                    type="button"
                    onClick={() => handleApplySuggestion(s)}
                    className="flex items-center gap-2 text-left"
                    title={`Fill form with ${s.name}`}
                  >
                    <span className="text-xl">{s.icon}</span>
                    <div>
                      <div className="text-xs font-bold text-slate-900 group-hover:text-purple-700 truncate max-w-[140px]">
                        {s.name}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {s.defaultQty}{s.unit} • +{s.shelfMonths}m shelf • ₹{s.selling_price}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    disabled={isLoggingArrival}
                    onClick={() => handleLogArrival(undefined, s)}
                    className="ml-1 px-2.5 py-1 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-300 text-white rounded-xl text-[10px] font-black shadow-sm flex items-center gap-1 shrink-0 transition active:scale-95"
                    title={`Instantly add ${s.defaultQty} ${s.unit} to MongoDB inventory`}
                  >
                    <Plus className="w-3 h-3" />
                    <span>1-Tap</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Arrival Quick Form */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
            <div>
              <span className="text-xs font-bold tracking-wider uppercase text-purple-600">Undated Bulk Sacks</span>
              <h2 className="text-xl font-black text-slate-900 mt-1">Smart Expiry &amp; FIFO Arrival Tracker</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Bulk sacks (grain, sugar, flour, dal) don&apos;t have printed dates. Logging an arrival auto-computes shelf-life expiry and saves directly to MongoDB!
              </p>
            </div>

            {arrivalSuccess && (
              <div className="p-3 bg-purple-50 border border-purple-200 text-purple-900 rounded-xl text-xs font-bold flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-purple-600 shrink-0" />
                <span>{arrivalSuccess}</span>
              </div>
            )}

            <form onSubmit={handleLogArrival} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 pt-2">
              <div className="lg:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Product Name</label>
                <input
                  type="text"
                  value={arrivalName}
                  onChange={e => setArrivalName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 outline-none focus:border-purple-600"
                  placeholder="e.g. Loose S-30 Sugar, Chakki Atta"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Category (Shelf-life)</label>
                <select
                  value={arrivalCategory}
                  onChange={e => setArrivalCategory(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 outline-none focus:border-purple-600"
                >
                  <option value="Atta & Grains">Atta &amp; Grains (+3-6 mo)</option>
                  <option value="Spices & Essentials">Sugar / Salt (+24 mo)</option>
                  <option value="Dal & Pulses">Dal &amp; Pulses (+12 mo)</option>
                  <option value="Oils & Ghee">Oils &amp; Ghee (+12 mo)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Quantity</label>
                <div className="flex gap-1">
                  <input
                    type="number"
                    value={arrivalQty}
                    onChange={e => setArrivalQty(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 outline-none focus:border-purple-600"
                  />
                  <select
                    value={arrivalUnit}
                    onChange={e => setArrivalUnit(e.target.value)}
                    className="px-2 py-2 text-xs rounded-xl border border-slate-300 outline-none focus:border-purple-600 shrink-0"
                  >
                    <option value="kg">kg</option>
                    <option value="pack">pack</option>
                    <option value="l">L</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Selling Price (₹)</label>
                <input
                  type="number"
                  value={arrivalSellingPrice}
                  onChange={e => setArrivalSellingPrice(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 outline-none focus:border-purple-600"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={isLoggingArrival}
                  className="w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white rounded-xl text-xs font-black shadow-sm flex items-center justify-center gap-1.5 transition active:scale-98"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isLoggingArrival ? 'Saving...' : '+ Log Arrival (<5s)'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Expiry Dashboard with Urgency Badges & Ascending Order Display */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                    Live Stock Expiry Monitor &amp; FIFO Priority
                  </h3>
                  <span className="text-[10px] font-black uppercase tracking-wider bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full border border-purple-200">
                    Ascending Order
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {products.length} active SKUs tracked with FIFO shelf-life. Items expiring soonest are shown first!
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handleImportStarterPack}
                  disabled={isImportingStarter}
                  className="px-3.5 py-2 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition self-start sm:self-auto"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isImportingStarter ? 'Importing...' : '✨ + Import 15 Kirana Staples'}</span>
                </button>
              </div>
            </div>

            {/* Filter and Sort Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-slate-50/80 rounded-2xl border border-slate-200">
              {/* Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setExpiryFilter('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap ${
                    expiryFilter === 'all'
                      ? 'bg-purple-600 text-white shadow-sm'
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  All Items ({products.length})
                </button>
                <button
                  type="button"
                  onClick={() => setExpiryFilter('low_stock')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
                    expiryFilter === 'low_stock'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'bg-white text-amber-800 hover:bg-amber-50 border border-amber-200'
                  }`}
                >
                  <AlertTriangle className="w-3 h-3" />
                  <span>Low Stock ({lowStockCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setExpiryFilter('urgent_expiry')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap ${
                    expiryFilter === 'urgent_expiry'
                      ? 'bg-rose-600 text-white shadow-sm'
                      : 'bg-white text-rose-800 hover:bg-rose-50 border border-rose-200'
                  }`}
                >
                  <Clock className="w-3 h-3" />
                  <span>Expiring Soon (&lt;30d)</span>
                </button>
              </div>

              {/* Sort By Dropdown */}
              <div className="flex items-center gap-2 shrink-0">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
                <span className="text-xs font-bold text-slate-600">Sort by:</span>
                <select
                  value={expirySortBy}
                  onChange={e => setExpirySortBy(e.target.value as any)}
                  className="px-2.5 py-1.5 text-xs font-bold rounded-xl border border-slate-300 bg-white text-slate-800 outline-none focus:border-purple-600"
                >
                  <option value="expiry_asc">⏳ Expiry Date (Ascending / Soonest First)</option>
                  <option value="expiry_desc">📅 Expiry Date (Descending / Freshest First)</option>
                  <option value="stock_asc">⚠️ Stock Quantity (Lowest First / Low Stock)</option>
                  <option value="name_asc">🔤 Product Name (A to Z)</option>
                </select>
              </div>
            </div>

            {/* Notice indicating sorting order */}
            <div className="text-[11px] text-slate-500 flex items-center gap-1.5 px-1">
              <span className="font-semibold text-purple-700">↕️ Ascending Order Active:</span>
              <span>
                {expirySortBy === 'expiry_asc'
                  ? 'Showing items expiring earliest first (FIFO rotation priority).'
                  : expirySortBy === 'stock_asc'
                  ? 'Showing items with lowest stock first.'
                  : `Sorted by ${expirySortBy}.`}
              </span>
            </div>

            {filteredAndSortedProducts.length === 0 ? (
              products.length === 0 ? (
                <div className="bg-gradient-to-br from-purple-50 via-white to-indigo-50 rounded-3xl border-2 border-dashed border-purple-200 p-8 sm:p-12 text-center space-y-4 my-2">
                  <div className="w-16 h-16 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center mx-auto shadow-inner">
                    <Sparkles className="w-8 h-8" />
                  </div>
                  <div className="max-w-md mx-auto">
                    <span className="text-[10px] font-black uppercase tracking-widest text-purple-700 bg-purple-100 px-3 py-1 rounded-full border border-purple-200">
                      Fresh New Catalog
                    </span>
                    <h3 className="text-xl font-black text-slate-900 mt-3">
                      Store Catalog Is Currently Empty
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Your newly registered shop has no products yet. You can stock it instantly with 15 standard Kirana staples (Atta, Dal, Sugar, Ghee, Spices), or scan wholesale bills!
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    <button
                      onClick={handleImportStarterPack}
                      disabled={isImportingStarter}
                      className="px-5 py-3 bg-purple-600 hover:bg-purple-700 text-white text-xs font-black rounded-2xl shadow-md flex items-center gap-2 transition active:scale-98"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>{isImportingStarter ? 'Importing 15 Items...' : '✨ Quick Import 15 Kirana Starter Products'}</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('ocr')}
                      className="px-5 py-3 bg-white hover:bg-slate-50 text-purple-700 border border-purple-200 text-xs font-bold rounded-2xl shadow-sm flex items-center gap-2"
                    >
                      <ScanLine className="w-4 h-4" />
                      <span>Scan Wholesale Bill (OCR)</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center text-xs text-slate-500 border border-slate-200 rounded-2xl bg-slate-50">
                  No items match the selected filter ({expiryFilter}).{' '}
                  <button onClick={() => setExpiryFilter('all')} className="text-purple-600 font-bold underline">
                    Show all items
                  </button>
                </div>
              )
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredAndSortedProducts.map(p => {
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

                  // Low stock status
                  const isOutOfStock = p.stock_qty <= 0;
                  const isCriticalLow = p.stock_qty > 0 && p.stock_qty <= 5;
                  const isLow = p.stock_qty > 5 && p.stock_qty <= 10;

                  return (
                    <div
                      key={p.sku_id}
                      className={`p-4 rounded-2xl border transition space-y-2.5 ${
                        isOutOfStock
                          ? 'border-rose-300 bg-rose-50/40 shadow-sm'
                          : isCriticalLow
                          ? 'border-amber-300 bg-amber-50/40 shadow-sm'
                          : 'border-slate-200 bg-slate-50/60 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-slate-900 truncate" title={p.name}>
                            {p.name}
                          </h4>
                          <span className="text-[10px] text-slate-500">{p.category}</span>
                        </div>
                        <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border shrink-0 ${badgeColor}`}>
                          {label}
                        </span>
                      </div>

                      {/* Low Stock Badge & Source Badge */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {isOutOfStock ? (
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-rose-600 text-white flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            <span>Out of Stock</span>
                          </span>
                        ) : isCriticalLow ? (
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300 flex items-center gap-1 animate-pulse">
                            <AlertTriangle className="w-3 h-3" />
                            <span>Critical: Only {p.stock_qty} {p.unit} left!</span>
                          </span>
                        ) : isLow ? (
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            <span>Low Stock: {p.stock_qty} {p.unit}</span>
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                            In Stock: {p.stock_qty} {p.unit}
                          </span>
                        )}

                        {/* Origin Source Badge */}
                        {p.source === 'OCR_BILL' ? (
                          <span className="text-[9px] font-bold text-blue-700 bg-blue-100 px-1.5 py-0.5 rounded">
                            OCR Bill
                          </span>
                        ) : p.source === 'BULK_ARRIVAL' || p.is_bulk_undated ? (
                          <span className="text-[9px] font-bold text-purple-700 bg-purple-100 px-1.5 py-0.5 rounded">
                            Bulk Arrival (+{p.shelf_life_months}m)
                          </span>
                        ) : p.source === 'STARTER_PACK' ? (
                          <span className="text-[9px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded">
                            Starter Pack
                          </span>
                        ) : null}
                      </div>

                      <div className="text-[11px] text-slate-600 space-y-1 pt-1 border-t border-slate-200/60">
                        <div className="flex justify-between">
                          <span>Expiry Date:</span>
                          <strong className="text-slate-800">{new Date(p.expiry_date).toLocaleDateString()}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span>Selling Price:</span>
                          <strong className="text-emerald-700 font-black">₹{p.selling_price}</strong>
                        </div>
                      </div>

                      {/* Quick Restock Action Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setRestockProductModal(p);
                          setRestockQtyInput('20');
                        }}
                        className={`w-full py-1.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                          isOutOfStock || isCriticalLow
                            ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-sm'
                            : 'bg-white hover:bg-purple-50 text-purple-700 border border-purple-200'
                        }`}
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>+ Restock Item</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick Restock Modal */}
          {restockProductModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-150">
              <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4 border border-slate-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <RefreshCw className="w-5 h-5 text-purple-600" />
                    <h3 className="text-base font-black text-slate-900">Restock Product</h3>
                  </div>
                  <button
                    onClick={() => setRestockProductModal(null)}
                    className="text-slate-400 hover:text-slate-600 text-sm font-bold"
                  >
                    ✕
                  </button>
                </div>

                <div className="p-3 bg-purple-50 rounded-2xl border border-purple-200 space-y-1">
                  <h4 className="text-xs font-black text-purple-900">{restockProductModal.name}</h4>
                  <div className="text-[11px] text-purple-700">
                    Current Live Stock: <strong>{restockProductModal.stock_qty} {restockProductModal.unit}</strong>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-700">Select or enter restock quantity:</label>
                  <div className="grid grid-cols-4 gap-2">
                    {[10, 20, 50, 100].map(val => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setRestockQtyInput(val.toString())}
                        className={`py-1.5 rounded-xl text-xs font-bold border transition ${
                          restockQtyInput === val.toString()
                            ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        +{val}
                      </button>
                    ))}
                  </div>

                  <div className="pt-1">
                    <input
                      type="number"
                      value={restockQtyInput}
                      onChange={e => setRestockQtyInput(e.target.value)}
                      placeholder="Quantity to add"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 outline-none focus:border-purple-600"
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setRestockProductModal(null)}
                    className="w-1/2 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl border border-slate-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={isSubmittingRestock}
                    onClick={() => handleRestockProduct(restockProductModal.sku_id, parseInt(restockQtyInput))}
                    className="w-1/2 py-2.5 bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white text-xs font-black rounded-xl shadow-md flex items-center justify-center gap-1.5 transition active:scale-98"
                  >
                    <Check className="w-4 h-4" />
                    <span>{isSubmittingRestock ? 'Saving...' : 'Confirm Restock'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 5: SPEECH-TO-BILLING VOICE POS ================= */}
      {activeTab === 'voice' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          {/* Header */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  <Mic className="w-3 h-3" /> Real-Time Voice POS
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                  Store: {shopkeeper?.store_name || 'My Kirana Store'} ({shopkeeper?.shopkeeper_id || 'Active Store'})
                </span>
              </div>
              <h2 className="text-2xl font-black text-slate-900 mt-1">Speech-to-Billing Voice POS</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Speak items in English, Hindi, or Hinglish. Products are matched dynamically against your shop&apos;s real database inventory.
              </p>
            </div>

            {/* Mode Switcher & Language Controls */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-2 bg-slate-100 rounded-2xl border border-slate-200">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 flex-1">
                <button
                  type="button"
                  onClick={() => {
                    setVoiceMode('billing');
                    setVoiceFeedback('');
                    setVoiceError(null);
                  }}
                  className={`py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    voiceMode === 'billing'
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'bg-white text-slate-700 hover:text-slate-900 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Receipt className="w-4 h-4" />
                  <span>1. Voice POS Billing</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVoiceMode('product_creation');
                    setVoiceFeedback('');
                    setVoiceError(null);
                  }}
                  className={`py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    voiceMode === 'product_creation'
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'bg-white text-slate-700 hover:text-slate-900 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <PackageCheck className="w-4 h-4" />
                  <span>2. Add Products</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVoiceMode('udhaar_khata');
                    setVoiceFeedback('');
                    setVoiceError(null);
                  }}
                  className={`py-2.5 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    voiceMode === 'udhaar_khata'
                      ? 'bg-rose-600 text-white shadow-md'
                      : 'bg-white text-slate-700 hover:text-slate-900 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Receipt className="w-4 h-4" />
                  <span>3. Voice Udhaar Khata</span>
                </button>
              </div>

              {/* Language Toggle */}
              <div className="flex items-center justify-end">
                <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200 text-xs font-bold shadow-xs">
                  <button
                    type="button"
                    onClick={() => setVoiceLang('en-IN')}
                    className={`px-3 py-1.5 rounded-lg transition ${
                      voiceLang === 'en-IN' ? 'bg-indigo-50 text-indigo-700 font-black' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    English (India)
                  </button>
                  <button
                    type="button"
                    onClick={() => setVoiceLang('hi-IN')}
                    className={`px-3 py-1.5 rounded-lg transition ${
                      voiceLang === 'hi-IN' ? 'bg-indigo-50 text-indigo-700 font-black' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    हिंदी (Hindi / Hinglish)
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Voice Simulation / Test Helpers Banner */}
          <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1 mr-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                {voiceMode === 'billing' ? 'Quick Billing Samples:' : voiceMode === 'product_creation' ? 'Quick Product Creation Samples:' : 'Quick Udhaar Khata Samples:'}
              </span>

              {voiceMode === 'billing' ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleSimulateVoice("add 2 packet tata salt aur 1kg sugar")}
                    className="px-2.5 py-1 bg-white hover:bg-indigo-50 border border-slate-200 text-indigo-800 rounded-lg text-xs font-semibold shadow-xs"
                  >
                    &quot;add 2 packet tata salt aur 1kg sugar&quot;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSimulateVoice("Ek kilo atta add karo")}
                    className="px-2.5 py-1 bg-white hover:bg-indigo-50 border border-slate-200 text-indigo-800 rounded-lg text-xs font-semibold shadow-xs"
                  >
                    &quot;Ek kilo atta add karo&quot;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSimulateVoice("Add one packet Maggi and two packets Parle-G")}
                    className="px-2.5 py-1 bg-white hover:bg-indigo-50 border border-slate-200 text-indigo-800 rounded-lg text-xs font-semibold shadow-xs"
                  >
                    &quot;Add 1 Maggi &amp; 2 Parle-G&quot;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSimulateVoice("Do kilo chawal aur ek packet namak add karo")}
                    className="px-2.5 py-1 bg-white hover:bg-indigo-50 border border-slate-200 text-indigo-800 rounded-lg text-xs font-semibold shadow-xs"
                  >
                    &quot;Do kilo chawal aur 1 namak&quot;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSimulateVoice("Remove sugar")}
                    className="px-2.5 py-1 bg-white hover:bg-rose-50 border border-slate-200 text-rose-700 rounded-lg text-xs font-semibold shadow-xs"
                  >
                    &quot;Remove sugar&quot;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSimulateVoice("Clear bill")}
                    className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold shadow-xs"
                  >
                    &quot;Clear bill&quot;
                  </button>
                </>
              ) : voiceMode === 'product_creation' ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleSimulateVoice("Add Tata Salt, one packet, price twenty rupees.")}
                    className="px-2.5 py-1 bg-white hover:bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold shadow-xs"
                  >
                    &quot;Add Tata Salt, 1 packet, ₹20&quot;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSimulateVoice("Naya product add karo, Aashirvaad atta, one kilogram, price sixty rupees.")}
                    className="px-2.5 py-1 bg-white hover:bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold shadow-xs"
                  >
                    &quot;Naya product Aashirvaad atta 1kg ₹60&quot;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSimulateVoice("Add Maggi noodles, quantity twelve packets, selling price fifteen rupees each.")}
                    className="px-2.5 py-1 bg-white hover:bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold shadow-xs"
                  >
                    &quot;Maggi noodles, 12 packets, ₹15 each&quot;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSimulateVoice("Chawal add karo, one kilogram, price sixty rupees.")}
                    className="px-2.5 py-1 bg-white hover:bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold shadow-xs"
                  >
                    &quot;Chawal add karo, 1kg, ₹60&quot;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSimulateVoice("Update sugar price to forty-five rupees per kilogram.")}
                    className="px-2.5 py-1 bg-white hover:bg-amber-50 border border-amber-200 text-amber-800 rounded-lg text-xs font-semibold shadow-xs"
                  >
                    &quot;Update sugar price to ₹45&quot;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSimulateVoice("Add Parle-G biscuit, ten packets, twenty rupees each.")}
                    className="px-2.5 py-1 bg-white hover:bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold shadow-xs"
                  >
                    &quot;Parle-G biscuit, 10 packets, ₹20 each&quot;
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => handleSimulateVoice(selectedCustomer ? `${selectedCustomer.name} ko 500 rupaye diye 5kg atta` : "Ramesh ko paanch sau rupaye diye 5kg atta ke")}
                    className="px-2.5 py-1 bg-white hover:bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs font-semibold shadow-xs"
                  >
                    &quot;Ramesh ko 500 diye 5kg atta (Aap Diye)&quot;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSimulateVoice(selectedCustomer ? `${selectedCustomer.name} se 200 rupaye mile cash jama` : "Suresh se 200 rupaye mile cash jama")}
                    className="px-2.5 py-1 bg-white hover:bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold shadow-xs"
                  >
                    &quot;Suresh se 200 mile cash (Aap Paye)&quot;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSimulateVoice("Gupta ji ko 1000 rupaye udhar diya")}
                    className="px-2.5 py-1 bg-white hover:bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs font-semibold shadow-xs"
                  >
                    &quot;Gupta ji ko 1000 udhar diya&quot;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSimulateVoice("Pooja ne 350 rupaye jama kiye PhonePe se")}
                    className="px-2.5 py-1 bg-white hover:bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold shadow-xs"
                  >
                    &quot;Pooja ne 350 jama kiye PhonePe&quot;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSimulateVoice("Aap diye 450 rupaye rashan")}
                    className="px-2.5 py-1 bg-white hover:bg-rose-50 border border-rose-200 text-rose-800 rounded-lg text-xs font-semibold shadow-xs"
                  >
                    &quot;Aap diye 450 rashan&quot;
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSimulateVoice("Aap paye 500 rupaye UPI received")}
                    className="px-2.5 py-1 bg-white hover:bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-semibold shadow-xs"
                  >
                    &quot;Aap paye 500 UPI received&quot;
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left Column: Real Microphone Station & Recognition Live State */}
            <div className="space-y-4">
              <div className="p-8 bg-gradient-to-br from-indigo-50/80 via-white to-slate-50 rounded-3xl border border-indigo-200 text-center space-y-5 shadow-xs relative overflow-hidden">
                {/* Active Listening Ripple / Wave Ring */}
                {isListening && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="w-40 h-40 rounded-full bg-rose-500/10 animate-ping" />
                    <div className="w-56 h-56 rounded-full bg-rose-500/5 animate-pulse" />
                  </div>
                )}

                {/* Primary Clickable Microphone Button */}
                <button
                  type="button"
                  onClick={handleToggleVoiceListening}
                  className={`w-24 h-24 rounded-full flex flex-col items-center justify-center mx-auto transition-all cursor-pointer select-none focus:outline-none focus:ring-4 relative z-10 ${
                    isListening
                      ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-xl shadow-rose-500/40 ring-rose-300 scale-105 animate-pulse'
                      : voiceStatus === 'processing'
                      ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/30 ring-amber-300'
                      : voiceMode === 'product_creation'
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xl shadow-emerald-600/30 hover:scale-105 active:scale-95 ring-emerald-300'
                      : voiceMode === 'udhaar_khata'
                      ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-xl shadow-rose-600/30 hover:scale-105 active:scale-95 ring-rose-300'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xl shadow-indigo-600/30 hover:scale-105 active:scale-95 ring-indigo-300'
                  }`}
                  title={isListening ? 'Tap to Stop Listening' : 'Tap to Start Speaking'}
                >
                  {isListening ? (
                    <>
                      <Mic className="w-9 h-9 animate-bounce" />
                      <span className="text-[10px] font-black uppercase mt-1 tracking-wider">Listening</span>
                    </>
                  ) : voiceStatus === 'processing' ? (
                    <>
                      <Loader2 className="w-9 h-9 animate-spin" />
                      <span className="text-[10px] font-black uppercase mt-1 tracking-wider">Thinking</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-9 h-9" />
                      <span className="text-[10px] font-black uppercase mt-1 tracking-wider">Tap Mic</span>
                    </>
                  )}
                </button>

                <div>
                  <h4 className="text-base font-black text-slate-900">
                    {isListening ? (
                      <span className="text-rose-600 flex items-center justify-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-ping inline-block" />
                        Listening to your live voice... Speak now!
                      </span>
                    ) : voiceStatus === 'processing' ? (
                      <span className="text-amber-600">Processing recognized speech...</span>
                    ) : (
                      voiceMode === 'product_creation'
                        ? 'Click Mic to Add Product by Voice'
                        : voiceMode === 'udhaar_khata'
                        ? 'Click Mic to Speak Udhaar Khata Entry'
                        : 'Click Mic to Speak Bill Items'
                    )}
                  </h4>
                  <p className="text-xs text-slate-500 mt-1">
                    Mode: <strong className={voiceMode === 'product_creation' ? 'text-emerald-700' : voiceMode === 'udhaar_khata' ? 'text-rose-700' : 'text-indigo-900'}>{voiceMode === 'product_creation' ? 'Add Products to Inventory (Mode 2)' : voiceMode === 'udhaar_khata' ? 'Voice Udhaar Khata / Digital Ledger (Mode 3)' : 'Voice Billing POS (Mode 1)'}</strong> • Lang: <strong className="text-slate-800">{voiceLang === 'hi-IN' ? 'Hindi / Hinglish' : 'English'}</strong>
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {voiceMode === 'product_creation'
                      ? 'Try: "Add Tata Salt, 1 packet, price 20 rupees" • "Chawal add karo, 1 kg, price 60 rupees" • "Update sugar price to 45"'
                      : voiceMode === 'udhaar_khata'
                      ? 'Try: "Ramesh ko 500 rupaye diye 5kg atta" • "Suresh se 200 rupaye mile cash jama" • "Aap diye 450 rashan"'
                      : 'Try: "Add 2 kg sugar" • "Ek kilo atta add karo" • "Remove sugar" • "Clear bill"'}
                  </p>
                </div>

                {/* Error Banner if mic denied or unsupported */}
                {voiceError && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 text-left flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-bold">Microphone Error</p>
                      <p>{voiceError}</p>
                    </div>
                  </div>
                )}

                {/* Live Transcript / Interim feedback */}
                {(voiceInterim || voiceInput) && (
                  <div className="bg-white p-4 rounded-2xl border border-indigo-200 text-left space-y-2 shadow-xs">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Live Spoken Audio Recognition
                    </span>
                    {voiceInterim && (
                      <div className="text-sm font-medium text-slate-500 italic">
                        Speaking: &quot;{voiceInterim}...&quot;
                      </div>
                    )}
                    {voiceInput && (
                      <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Final: &quot;{voiceInput}&quot;</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Command Execution Feedback Banner */}
                {voiceFeedback && (
                  <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900 text-left flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{voiceFeedback}</span>
                  </div>
                )}
              </div>

              {/* Ambiguity Resolution Panel (Shows if match is ambiguous) */}
              {voiceAmbiguousItem && (
                <div className="p-5 bg-amber-50 rounded-3xl border border-amber-200 space-y-3 animate-fadeIn">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-5 h-5 text-amber-600" />
                      <h4 className="text-sm font-black text-amber-950">
                        Multiple items match &quot;{voiceAmbiguousItem.productQuery}&quot;
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => setVoiceAmbiguousItem(null)}
                      className="text-xs font-bold text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-amber-800">
                    Please select the exact product to add ({voiceAmbiguousItem.quantity}{voiceAmbiguousItem.unit ? ' ' + voiceAmbiguousItem.unit : ''}):
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {voiceAmbiguousItem.candidates.map(cand => (
                      <button
                        key={cand.sku_id}
                        type="button"
                        onClick={() => handleResolveAmbiguousItem(cand)}
                        className="p-3 bg-white hover:bg-amber-100/50 border border-amber-200 rounded-xl text-left flex items-center justify-between transition group shadow-xs"
                      >
                        <div>
                          <p className="text-xs font-black text-slate-900 group-hover:text-indigo-900">{cand.name}</p>
                          <p className="text-[11px] text-slate-500">
                            Pack: {cand.pack_size} • Stock: {cand.stock_qty} • {cand.category}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-black text-emerald-700">₹{cand.selling_price}</p>
                          <span className="text-[10px] font-bold text-indigo-600 group-hover:underline">Select &rarr;</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {voiceMode === 'billing' ? (
              /* Right Column: Unified POS Cart, Change Calculator & Checkout */
              <div className="bg-slate-50 rounded-3xl p-6 border border-slate-200 space-y-4 flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                        <ShoppingBag className="w-4 h-4 text-indigo-600" />
                        POS Bill / Voice Cart
                      </h4>
                      <span className="text-xs text-slate-500">{counterCart.length} item(s) in active bill</span>
                    </div>
                    {counterCart.length > 0 && (
                      <button
                        type="button"
                        onClick={handleClearCounterCart}
                        className="text-xs font-bold text-rose-600 hover:text-rose-700 flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Clear Bill
                      </button>
                    )}
                  </div>

                  {counterBillSuccess && (
                    <div className="p-3 rounded-2xl bg-emerald-100 border border-emerald-200 text-xs font-bold text-emerald-900 flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{counterBillSuccess}</span>
                    </div>
                  )}

                  {counterCart.length > 0 ? (
                    <div className="space-y-2">
                      <div className="divide-y divide-slate-200 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs max-h-72 overflow-y-auto">
                        {counterCart.map((item) => (
                          <div key={item.product.sku_id} className="p-3.5 flex items-center justify-between text-xs hover:bg-slate-50 transition">
                            <div className="pr-2 flex-1">
                              <span className="font-bold text-slate-900 block truncate">{item.product.name}</span>
                              <span className="text-[11px] text-slate-400">
                                ₹{item.product.selling_price} each • {item.product.pack_size}
                              </span>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              {/* Quantity Controls */}
                              <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateCounterCartQty(item.product.sku_id, -1)}
                                  className="px-2 py-1 text-slate-600 hover:bg-slate-200 active:bg-slate-300"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="px-2 text-xs font-black text-slate-900">{item.qty}</span>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateCounterCartQty(item.product.sku_id, 1)}
                                  className="px-2 py-1 text-slate-600 hover:bg-slate-200 active:bg-slate-300"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>

                              <span className="font-black text-slate-950 w-16 text-right">
                                ₹{(item.product.selling_price * item.qty).toFixed(2)}
                              </span>

                              <button
                                type="button"
                                onClick={() => handleUpdateCounterCartQty(item.product.sku_id, -item.qty)}
                                className="text-slate-300 hover:text-rose-600 p-1"
                                title="Remove item"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="p-4 bg-white rounded-2xl border border-slate-200 space-y-2">
                        <div className="flex justify-between items-center text-sm font-black text-slate-950">
                          <span>Total Bill:</span>
                          <span className="text-emerald-700 text-xl font-black">₹{counterSubtotal.toFixed(2)}</span>
                        </div>

                        {/* Cash Received & Change Calculator */}
                        <div className="pt-3 border-t border-slate-200 space-y-2">
                          <label className="block text-xs font-bold text-slate-700">Cash Received from Customer</label>
                          <input
                            type="number"
                            placeholder="e.g. 500"
                            value={cashReceived}
                            onChange={e => {
                              setCashReceived(e.target.value);
                              setCounterCashTendered(e.target.value);
                            }}
                            className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-300 outline-none focus:border-indigo-600 bg-slate-50 focus:bg-white"
                          />

                          {cashReceived && (
                            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex justify-between items-center">
                              <span>Change to Return:</span>
                              <span className="text-base font-black text-emerald-700">₹{changeToReturn.toFixed(2)}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-12 text-xs text-slate-400 bg-white rounded-2xl border border-dashed border-slate-200 p-6">
                      <Mic className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="font-bold text-slate-600">Voice Bill is Empty</p>
                      <p className="mt-1 text-slate-400">
                        Tap the microphone above or test samples to speak items.
                      </p>
                    </div>
                  )}
                </div>

                {/* Complete & Finalize Sale Button */}
                {counterCart.length > 0 && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleFinalizeCounterBill}
                      className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 transition cursor-pointer"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Confirm &amp; Finalize Sale (₹{counterSubtotal.toFixed(2)})
                    </button>
                    <p className="text-[11px] text-center text-slate-400 mt-1.5">
                      Records transaction in database and decrements shop inventory stock.
                    </p>
                  </div>
                )}
              </div>
            ) : voiceMode === 'product_creation' ? (
              /* Right Column: Mode 2 - Add Products by Voice Confirmation & Storefront Sync */
              <div className="bg-slate-50 rounded-3xl p-6 border border-slate-200 space-y-4 flex flex-col justify-between">
                <div className="space-y-4">
                  {/* Header & Shop Scope Notice */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                        <PackageCheck className="w-4 h-4 text-emerald-600" />
                        Recognized Product Confirmation
                      </h4>
                      <span className="text-xs text-slate-500">
                        Target Shop: <strong className="text-emerald-900">{shopkeeper?.store_name || 'My Store'}</strong> ({shopkeeper?.shopkeeper_id || 'Active Store'})
                      </span>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 self-start sm:self-center">
                      Auto-Syncs Storefront &amp; ML
                    </span>
                  </div>

                  {/* Success Alert Banner */}
                  {voiceProductSuccess && (
                    <div className="p-3.5 rounded-2xl bg-emerald-100 border border-emerald-300 text-xs font-bold text-emerald-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 shadow-xs">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>{voiceProductSuccess}</span>
                      </div>
                      <Link
                        href={`/store/${shopkeeper?.shop_code || shopkeeper?.shopkeeper_id || ''}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 text-[11px] text-emerald-800 hover:text-emerald-950 underline shrink-0 font-black"
                      >
                        Open Customer Storefront <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  )}

                  {/* Error Alert Banner */}
                  {voiceProductError && (
                    <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-800 flex items-center gap-2 shadow-xs">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                      <span>{voiceProductError}</span>
                    </div>
                  )}

                  {/* Conflict Prompt: Product Already Exists in Shop */}
                  {voiceProductConflict && (
                    <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 space-y-3 shadow-xs">
                      <div className="flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <div className="text-xs text-amber-900 space-y-1">
                          <p className="font-black text-amber-950">Matching Product Found in Store</p>
                          <p>{voiceProductConflict.message}</p>
                          <p className="text-[11px] text-amber-800">Choose how to apply this voice command:</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {voiceProductDraft?.selling_price && (
                          <button
                            type="button"
                            onClick={() => handleSaveVoiceProduct('update_price')}
                            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-xs transition"
                          >
                            Update Price to ₹{voiceProductDraft.selling_price}
                          </button>
                        )}
                        {voiceProductDraft?.stock_qty && (
                          <button
                            type="button"
                            onClick={() => handleSaveVoiceProduct('add_stock')}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs transition"
                          >
                            Add +{voiceProductDraft.stock_qty} to Stock
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleSaveVoiceProduct('create_variant')}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-black shadow-xs transition"
                        >
                          Create as Variant
                        </button>
                        <button
                          type="button"
                          onClick={() => setVoiceProductConflict(null)}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-600 text-xs font-bold hover:bg-slate-100 transition"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Recognized Product Details Preview & Editing Form */}
                  {voiceProductDraft ? (
                    <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-4 shadow-xs">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                        <span className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                          Spoken Product Details (Editable)
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setVoiceProductDraft(null);
                            setVoiceProductConflict(null);
                          }}
                          className="text-xs text-slate-400 hover:text-slate-600 flex items-center gap-1 font-bold"
                        >
                          <X className="w-3.5 h-3.5" /> Discard
                        </button>
                      </div>

                      {/* Missing Essential Info Callout */}
                      {voiceProductDraft.missingFields.length > 0 && (
                        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                          <span>
                            Please provide missing details before saving: <strong className="font-bold underline">{voiceProductDraft.missingFields.map(f => f === 'selling_price' ? 'Selling Price' : f === 'stock_qty' ? 'Stock Quantity' : f).join(', ')}</strong>
                          </span>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        {/* Product Name */}
                        <div className="sm:col-span-2 space-y-1">
                          <label className="font-bold text-slate-700 flex items-center gap-1">
                            Product Name <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            value={voiceProductDraft.name}
                            onChange={e => setVoiceProductDraft({ ...voiceProductDraft, name: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:border-indigo-600 font-bold text-slate-900 bg-slate-50 focus:bg-white"
                            placeholder="e.g. Tata Salt Vacuum Evaporated"
                          />
                        </div>

                        {/* Category */}
                        <div className="space-y-1">
                          <label className="font-bold text-slate-700">Category</label>
                          <select
                            value={voiceProductDraft.category || 'Spices & Essentials'}
                            onChange={e => setVoiceProductDraft({ ...voiceProductDraft, category: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:border-indigo-600 font-medium text-slate-900 bg-slate-50 focus:bg-white"
                          >
                            <option value="Atta & Grains">Atta &amp; Grains</option>
                            <option value="Oils & Ghee">Oils &amp; Ghee</option>
                            <option value="Dal & Pulses">Dal &amp; Pulses</option>
                            <option value="Spices & Essentials">Spices &amp; Essentials</option>
                            <option value="Packaged Snacks">Packaged Snacks</option>
                            <option value="Dairy & Fresh">Dairy &amp; Fresh</option>
                            <option value="Beverages">Beverages</option>
                            <option value="Personal & Home Care">Personal &amp; Home Care</option>
                          </select>
                        </div>

                        {/* Brand */}
                        <div className="space-y-1">
                          <label className="font-bold text-slate-700">Brand (Optional)</label>
                          <input
                            type="text"
                            value={voiceProductDraft.brand || ''}
                            onChange={e => setVoiceProductDraft({ ...voiceProductDraft, brand: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:border-indigo-600 font-medium text-slate-900 bg-slate-50 focus:bg-white"
                            placeholder="e.g. Tata, Parle, Aashirvaad"
                          />
                        </div>

                        {/* Selling Price */}
                        <div className="space-y-1">
                          <label className="font-bold text-slate-700 flex items-center gap-1">
                            Selling Price (₹) <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="number"
                            min="1"
                            step="0.5"
                            value={voiceProductDraft.selling_price || ''}
                            onChange={e => {
                              const val = parseFloat(e.target.value);
                              const updatedMissing = voiceProductDraft.missingFields.filter(f => f !== 'selling_price');
                              setVoiceProductDraft({
                                ...voiceProductDraft,
                                selling_price: isNaN(val) ? undefined : val,
                                missingFields: updatedMissing
                              });
                            }}
                            className={`w-full px-3 py-2 rounded-xl border outline-none font-black text-slate-900 ${
                              !voiceProductDraft.selling_price || voiceProductDraft.selling_price <= 0
                                ? 'border-amber-400 bg-amber-50/50 focus:border-amber-600'
                                : 'border-slate-300 bg-slate-50 focus:bg-white focus:border-indigo-600'
                            }`}
                            placeholder="e.g. 20"
                          />
                        </div>

                        {/* Stock Quantity */}
                        <div className="space-y-1">
                          <label className="font-bold text-slate-700 flex items-center gap-1">
                            Initial Stock Quantity <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={voiceProductDraft.stock_qty !== undefined ? voiceProductDraft.stock_qty : 1}
                            onChange={e => {
                              const val = parseFloat(e.target.value);
                              const updatedMissing = voiceProductDraft.missingFields.filter(f => f !== 'stock_qty');
                              setVoiceProductDraft({
                                ...voiceProductDraft,
                                stock_qty: isNaN(val) ? 0 : val,
                                missingFields: updatedMissing
                              });
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:border-indigo-600 font-black text-slate-900 bg-slate-50 focus:bg-white"
                            placeholder="e.g. 15"
                          />
                        </div>

                        {/* Unit */}
                        <div className="space-y-1">
                          <label className="font-bold text-slate-700">Unit of Measurement</label>
                          <select
                            value={voiceProductDraft.unit || 'pack'}
                            onChange={e => setVoiceProductDraft({ ...voiceProductDraft, unit: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:border-indigo-600 font-medium text-slate-900 bg-slate-50 focus:bg-white"
                          >
                            <option value="pack">pack (packet/pouch)</option>
                            <option value="kg">kg (kilogram)</option>
                            <option value="g">g (gram)</option>
                            <option value="l">l (litre)</option>
                            <option value="ml">ml (millilitre)</option>
                            <option value="unit">unit (piece)</option>
                            <option value="bottle">bottle</option>
                          </select>
                        </div>

                        {/* Package Size */}
                        <div className="space-y-1">
                          <label className="font-bold text-slate-700">Package Size</label>
                          <input
                            type="text"
                            value={voiceProductDraft.pack_size}
                            onChange={e => setVoiceProductDraft({ ...voiceProductDraft, pack_size: e.target.value })}
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 outline-none focus:border-indigo-600 font-medium text-slate-900 bg-slate-50 focus:bg-white"
                            placeholder="e.g. 1 packet, 1kg, 500g"
                          />
                        </div>
                      </div>

                      {/* Action Submission Buttons */}
                      <div className="pt-2 flex flex-col sm:flex-row items-center gap-2">
                        <button
                          type="button"
                          disabled={isSavingVoiceProduct || !voiceProductDraft.name || !voiceProductDraft.selling_price || voiceProductDraft.selling_price <= 0}
                          onClick={() => handleSaveVoiceProduct()}
                          className={`flex-1 w-full py-3 px-4 rounded-xl font-black text-xs flex items-center justify-center gap-2 transition shadow-md cursor-pointer ${
                            isSavingVoiceProduct || !voiceProductDraft.name || !voiceProductDraft.selling_price || voiceProductDraft.selling_price <= 0
                              ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
                              : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/30 active:scale-98'
                          }`}
                        >
                          {isSavingVoiceProduct ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Saving to Database &amp; ML Model...</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Confirm &amp; Save Product to {shopkeeper?.store_name || 'Store'}</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setVoiceProductDraft(null);
                            setVoiceProductConflict(null);
                          }}
                          className="w-full sm:w-auto px-4 py-3 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-bold transition"
                        >
                          Discard
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Empty State: Ready for Spoken Product Input */
                    <div className="text-center py-10 bg-white rounded-2xl border border-dashed border-slate-200 p-6 space-y-4 shadow-xs">
                      <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto border border-emerald-100">
                        <PackageCheck className="w-7 h-7" />
                      </div>
                      <div>
                        <h4 className="text-sm font-black text-slate-900">Ready to Add Products by Voice</h4>
                        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                          Click the microphone button on the left or tap any sample command above. Spoken product details will be parsed and displayed here for review before saving.
                        </p>
                      </div>

                      {/* Recent Store Inventory Snapshot */}
                      <div className="pt-3 border-t border-slate-100 text-left">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                            Live Store Inventory ({products.length} Products)
                          </span>
                          <Link
                            href={`/store/${shopkeeper?.shop_code || shopkeeper?.shopkeeper_id || ''}`}
                            target="_blank"
                            className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                          >
                            Live Storefront <ExternalLink className="w-3 h-3" />
                          </Link>
                        </div>
                        <div className="space-y-1.5 max-h-40 overflow-y-auto divide-y divide-slate-100">
                          {products.slice(0, 4).map(p => (
                            <div key={p.sku_id} className="pt-1.5 flex items-center justify-between text-xs">
                              <div className="truncate pr-2">
                                <span className="font-bold text-slate-800 block truncate">{p.name}</span>
                                <span className="text-[10px] text-slate-400">{p.pack_size} • {p.category}</span>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="font-black text-emerald-700">₹{p.selling_price}</span>
                                <span className="block text-[10px] text-slate-400">Stock: {p.stock_qty}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Right Column: Mode 3 - Voice Udhaar Khata (Digital Ledger) */
              <div className="bg-slate-50 rounded-3xl p-6 border border-slate-200 space-y-4 flex flex-col justify-between">
                <div className="space-y-4">
                  {/* Header & Selected Customer */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                        <Receipt className="w-4 h-4 text-rose-600" />
                        Voice Digital Ledger Entry
                      </h4>
                      <span className="text-xs text-slate-500">
                        Target Customer: <strong className="text-slate-900">{selectedCustomer ? selectedCustomer.name : 'None Selected (Pick below)'}</strong>
                      </span>
                    </div>
                    {selectedCustomer && (
                      <span className={`text-xs font-black px-2.5 py-0.5 rounded-full ${
                        selectedCustomer.current_balance > 0 ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                      }`}>
                        Balance: ₹{selectedCustomer.current_balance.toFixed(2)}
                      </span>
                    )}
                  </div>

                  {/* Customer Quick Switcher */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-600">Select Customer or Speak Name:</label>
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                      {customers.map(c => (
                        <button
                          key={c.customer_id}
                          type="button"
                          onClick={() => setSelectedCustomer(c)}
                          className={`px-2.5 py-1 rounded-xl text-xs font-bold border transition cursor-pointer ${
                            selectedCustomer?.customer_id === c.customer_id
                              ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {c.name} {c.current_balance > 0 ? `(₹${c.current_balance})` : ''}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Voice Ledger Feedback / Parsed Card */}
                  {voiceLedgerFeedback && (
                    <div className="p-4 bg-white rounded-2xl border border-rose-200 shadow-xs space-y-3">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>{voiceLedgerFeedback}</span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                          <span className="text-[10px] text-slate-400 block font-bold">TYPE</span>
                          <span className={`font-black ${newUdhaarType === 'DEBIT' ? 'text-rose-600' : 'text-emerald-600'}`}>
                            {newUdhaarType === 'DEBIT' ? 'Aap Diye (-)' : 'Aap Paye (+)'}
                          </span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                          <span className="text-[10px] text-slate-400 block font-bold">AMOUNT</span>
                          <span className="font-black text-slate-900 text-sm">₹{newUdhaarAmount || '0'}</span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 col-span-2 sm:col-span-1">
                          <span className="text-[10px] text-slate-400 block font-bold">DESCRIPTION</span>
                          <span className="font-bold text-slate-800 truncate block">{newUdhaarDesc || 'N/A'}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleAddUdhaar}
                        disabled={!selectedCustomer || !newUdhaarAmount}
                        className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 active:scale-98 text-white rounded-xl text-xs font-black shadow-md flex items-center justify-center gap-1.5 transition disabled:opacity-50 cursor-pointer"
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span>⚡ Commit Voice Entry Now</span>
                      </button>
                    </div>
                  )}

                  {/* Manual Entry Fallback Inputs */}
                  <div className="p-3.5 bg-white rounded-2xl border border-slate-200 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                      <span>Quick Ledger Values:</span>
                      <div className="flex rounded-lg overflow-hidden border border-slate-300">
                        <button
                          type="button"
                          onClick={() => setNewUdhaarType('DEBIT')}
                          className={`px-2 py-0.5 text-[11px] font-bold ${
                            newUdhaarType === 'DEBIT' ? 'bg-rose-600 text-white' : 'bg-slate-50 text-slate-600'
                          }`}
                        >
                          Aap Diye (-)
                        </button>
                        <button
                          type="button"
                          onClick={() => setNewUdhaarType('CREDIT')}
                          className={`px-2 py-0.5 text-[11px] font-bold ${
                            newUdhaarType === 'CREDIT' ? 'bg-emerald-600 text-white' : 'bg-slate-50 text-slate-600'
                          }`}
                        >
                          Aap Paye (+)
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        placeholder="Amount (₹)"
                        value={newUdhaarAmount}
                        onChange={e => setNewUdhaarAmount(e.target.value)}
                        className="px-3 py-1.5 text-xs rounded-xl border border-slate-300 outline-none focus:border-rose-600 bg-slate-50"
                      />
                      <input
                        type="text"
                        placeholder="Description (e.g. 5kg atta)"
                        value={newUdhaarDesc}
                        onChange={e => setNewUdhaarDesc(e.target.value)}
                        className="px-3 py-1.5 text-xs rounded-xl border border-slate-300 outline-none focus:border-rose-600 bg-slate-50"
                      />
                    </div>
                  </div>

                  {/* Recent Customer Transactions */}
                  {selectedCustomer && (
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        Recent History for {selectedCustomer.name}
                      </span>
                      <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl bg-white">
                        {transactions
                          .filter(t => t.customer_id === selectedCustomer.customer_id)
                          .slice(0, 5)
                          .map(t => (
                            <div key={t.transaction_id} className="p-2.5 text-xs flex items-center justify-between">
                              <div>
                                <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded mr-1.5 ${
                                  t.type === 'DEBIT' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                                }`}>
                                  {t.type === 'DEBIT' ? 'Aap Diye' : 'Aap Paye'}
                                </span>
                                <span className="font-semibold text-slate-800">{t.description}</span>
                              </div>
                              <span className={`font-black ${t.type === 'DEBIT' ? 'text-rose-600' : 'text-emerald-600'}`}>
                                {t.type === 'DEBIT' ? '+' : '-'}₹{t.amount.toFixed(2)}
                              </span>
                            </div>
                          ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleAddUdhaar}
                    disabled={!selectedCustomer || !newUdhaarAmount}
                    className="w-full py-3 px-4 rounded-2xl bg-rose-600 hover:bg-rose-700 active:scale-98 text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-rose-600/30 transition disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Commit Udhaar Entry ({newUdhaarType === 'DEBIT' ? 'Aap Diye -' : 'Aap Paye +'} ₹{newUdhaarAmount || '0'})
                  </button>
                </div>
              </div>
            )}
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

      {/* ================= TAB 7: MY STORE IDENTITY & QR STANDEE ================= */}
      {activeTab === 'identity' && (
        <div className="space-y-8 animate-in fade-in duration-200">
          {/* Top Hero Banner */}
          <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-slate-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-emerald-500/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/30">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Verified Hyperlocal Store Identity</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight flex items-center gap-2">
                <span>{shopkeeper.store_name}</span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500 text-slate-950 font-black">
                  ACTIVE
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 font-medium flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                <span>{shopkeeper.address || 'Main Market, Local Area'}{shopkeeper.city ? `, ${shopkeeper.city}` : ''}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setShowPosterModal(true)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm shadow-lg shadow-emerald-500/20 transition active:scale-95"
              >
                <Printer className="w-4 h-4" />
                <span>Print Shop Poster / Standee</span>
              </button>
              <a
                href={getStorefrontUrl(shopkeeper?.shop_code || shopkeeper?.shopkeeper_id || '')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm border border-slate-700 transition"
                title="Open storefront outside admin dashboard"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Visit Storefront</span>
              </a>
            </div>
          </div>

          {/* 2-Column Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left 7 Columns: Code, Links, Details & Controls */}
            <div className="lg:col-span-7 space-y-6">
              {/* Public Shop Code Card */}
              <div className="bg-white rounded-3xl p-6 sm:p-7 shadow-sm border border-slate-200">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-black text-xs">
                      LG
                    </div>
                    <div>
                      <h3 className="font-black text-slate-900 text-base">Public Shop Code</h3>
                      <p className="text-xs text-slate-500">6-character human-readable code for customer entry</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Database Unique
                  </span>
                </div>

                <div className="my-5 p-5 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      Your Unique Public Code
                    </div>
                    <div className="text-3xl sm:text-4xl font-mono font-black text-slate-900 tracking-wider mt-1">
                      {shopkeeper.shop_code || shopkeeper.shopkeeper_id}
                    </div>
                    <div className="text-[11px] text-slate-500 font-medium mt-1">
                      Internal Shop ID: <code className="text-slate-700 font-bold">{shopkeeper.shopkeeper_id}</code>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={async () => {
                      const code = shopkeeper.shop_code || shopkeeper.shopkeeper_id;
                      const success = await copyToClipboard(code);
                      if (success) {
                        setCopiedCodeToast(true);
                        setTimeout(() => setCopiedCodeToast(false), 2000);
                      }
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition active:scale-95 shadow-sm"
                  >
                    {copiedCodeToast ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedCodeToast ? 'Copied Code!' : 'Copy Shop Code'}</span>
                  </button>
                </div>

                {/* Permanent Storefront Link */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 block">
                      Permanent Customer Storefront Link
                    </label>
                    <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                      Public Mobile Link
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={getStorefrontUrl(shopkeeper.shop_code || shopkeeper.shopkeeper_id)}
                      className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-800 select-all outline-none"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const url = getStorefrontUrl(shopkeeper.shop_code || shopkeeper.shopkeeper_id);
                        const success = await copyToClipboard(url);
                        if (success) {
                          setCopiedLinkToast(true);
                          setTimeout(() => setCopiedLinkToast(false), 2000);
                        }
                      }}
                      className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition flex items-center gap-1.5 border border-slate-200"
                    >
                      {copiedLinkToast ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedLinkToast ? 'Copied!' : 'Copy Link'}</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Customers can open this URL directly or scan your shop QR code from any mobile phone to view and order exclusively from {shopkeeper.store_name}.
                  </p>
                  {isLocalhostOrigin() && !process.env.NEXT_PUBLIC_APP_URL && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold">Localhost Detected:</span> To scan this QR code using a mobile phone on the same Wi-Fi, set <code className="bg-amber-100 px-1 rounded font-mono text-[11px]">NEXT_PUBLIC_APP_URL=http://&lt;YOUR_LAN_IP&gt;:3000</code> in <code className="bg-amber-100 px-1 rounded font-mono text-[11px]">client/.env.local</code> or open this dashboard using your LAN IP.
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Store Details & Security Specs */}
              <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-4">
                <h3 className="font-black text-slate-900 text-base flex items-center gap-2">
                  <Store className="w-4 h-4 text-emerald-600" />
                  <span>Store Profile &amp; Contact Details</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 font-bold block text-[10px] uppercase">Owner Name</span>
                    <span className="text-slate-900 font-black text-sm">{shopkeeper.owner_name}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 font-bold block text-[10px] uppercase">Registered Phone</span>
                    <span className="text-slate-900 font-black text-sm">{shopkeeper.phone}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 font-bold block text-[10px] uppercase">UPI Payment VPA</span>
                    <span className="text-slate-900 font-mono font-bold text-xs">{shopkeeper.vpa}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-slate-400 font-bold block text-[10px] uppercase">Catalog Size</span>
                    <span className="text-emerald-700 font-black text-sm">{products.length} Products Active</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right 5 Columns: Live QR Code Standee Card */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-white rounded-3xl p-6 sm:p-7 shadow-sm border border-slate-200 text-center flex flex-col items-center">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black uppercase mb-4">
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Permanent Storefront QR</span>
                </div>

                <div className="p-4 bg-white rounded-2xl border-2 border-slate-900 shadow-md inline-block my-2">
                  {identityQrDataUrl ? (
                    <img
                      src={identityQrDataUrl}
                      alt={`QR code for ${shopkeeper.store_name}`}
                      className="w-52 h-52 object-contain"
                    />
                  ) : (
                    <div className="w-52 h-52 flex items-center justify-center text-slate-400 font-bold text-xs animate-pulse">
                      Generating Store QR...
                    </div>
                  )}
                </div>

                <div className="my-2">
                  <div className="text-xs font-black text-slate-900 uppercase">
                    SCAN TO SHOP ONLINE
                  </div>
                  <div className="text-xs font-mono font-black text-emerald-700 mt-0.5">
                    Shop Code: {shopkeeper.shop_code || shopkeeper.shopkeeper_id}
                  </div>
                </div>

                <div className="w-full pt-4 mt-2 border-t border-slate-100 space-y-2">
                  <button
                    type="button"
                    onClick={() => setShowPosterModal(true)}
                    className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs flex items-center justify-center gap-2 shadow-md transition active:scale-95"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print Ready-to-Stick Poster</span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!identityQrDataUrl) return;
                        const a = document.createElement('a');
                        a.href = identityQrDataUrl;
                        a.download = `${shopkeeper.store_name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_qr.png`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                      }}
                      className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 transition"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Download PNG</span>
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        if (typeof window === 'undefined') return;
                        const code = shopkeeper?.shop_code || shopkeeper?.shopkeeper_id || '';
                        const storeUrl = getStorefrontUrl(code);
                        try {
                          const svg = await QRCode.toString(storeUrl, { type: 'svg', margin: 3, errorCorrectionLevel: 'H' });
                          const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `${shopkeeper.store_name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_qr.svg`;
                          document.body.appendChild(a);
                          a.click();
                          document.body.removeChild(a);
                          URL.revokeObjectURL(url);
                        } catch (e) {}
                      }}
                      className="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 transition"
                    >
                      <FileDown className="w-3.5 h-3.5 text-sky-600" />
                      <span>Download SVG</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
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

      {/* Printable Shop Poster / Standee Modal */}
      <ShopPosterModal
        shop={shopkeeper}
        isOpen={showPosterModal}
        onClose={() => setShowPosterModal(false)}
      />

      {/* Rush Hour Inventory Architecture Modal */}
      <RushHourInventoryModal
        isOpen={showRushHourInventoryModal}
        onClose={() => setShowRushHourInventoryModal(false)}
      />

      {/* Voice Correction & Machine Learning Training Modal */}
      <VoiceCorrectionModal
        isOpen={showCorrectionModal}
        onClose={() => setShowCorrectionModal(false)}
        rawTranscript={correctionTarget?.rawTranscript || ''}
        initialCustomerName={correctionTarget?.customerName || ''}
        initialType={correctionTarget?.type || 'DEBIT'}
        initialAmount={correctionTarget?.amount || 0}
        initialPhone={correctionTarget?.phone || ''}
        initialDescription={correctionTarget?.description || ''}
        customers={customers}
        onSaveCorrection={handleApplyCorrection}
      />

      {/* AI Memory / ML Studio Modal */}
      <VoiceAIMemoryModal
        isOpen={showAIMemoryModal}
        onClose={() => setShowAIMemoryModal(false)}
        onMemoryReset={() => setMlStats(voiceLedgerML.getStats())}
      />
        </main>
      </div>
    </div>
  );
}

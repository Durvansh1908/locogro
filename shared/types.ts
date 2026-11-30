/**
 * LocoGro - Shared Data Models & Business Logic
 * For Indian Kirana WhatsApp-First Commerce & Operations Platform
 */

export interface Customer {
  customer_id: string;
  shopkeeper_id: string;
  name: string;
  phone: string;
  current_balance: number; // positive = customer owes shopkeeper (Aap Diye / Debit), negative = advance/credit
  address?: string;
  pin?: string;
  is_registered?: boolean;
  last_updated: string;
}

export interface Shopkeeper {
  shopkeeper_id: string;
  shop_code?: string;
  store_name: string;
  owner_name: string;
  phone: string;
  vpa: string;
  address: string;
  city?: string;
  category?: string;
  pin?: string;
  rating?: number;
  total_reviews?: number;
  whatsapp_enabled?: boolean;
  role?: string;
  is_active?: boolean;
}

export interface Product {
  sku_id: string;
  shopkeeper_id: string;
  name: string;
  category: string;
  unit: 'kg' | 'g' | 'l' | 'ml' | 'pack' | 'unit' | 'bottle';
  pack_size: string; // e.g. "5kg", "1L", "280g"
  cost_price: number;
  mrp: number;
  selling_price: number;
  stock_qty: number;
  shelf_life_months: number;
  batch_id?: string;
  purchase_date: string; // ISO8601
  expiry_date: string; // ISO8601 (actual manufacturer expiry date)
  is_bulk_undated?: boolean;
  image_url?: string;
  source?: 'OCR_BILL' | 'BULK_ARRIVAL' | 'STARTER_PACK' | 'MANUAL' | 'CSV_IMPORT';
  stocked_at?: string | Date;
  upload_timestamp?: number;
  predicted_shelf_life_days?: number | null;
  predicted_expiry_date?: string;
  expiry_status?: 'EXPIRED' | 'CRITICAL' | 'EXPIRING_SOON' | 'SAFE' | '';
  days_until_expiry?: number | null;
  days_on_shelf?: number;
  is_disposed?: boolean;
  disposed_at?: string | Date | null;
  disposed_reason?: string;
  ml_variance_warning?: string;
  ml_status?: string;
  ml_suggested_discount_pct?: number;
  ml_matched_product?: string;
  ml_confidence_note?: string;
  ml_model_version?: string;
  ml_model_source?: string;
  batches?: any[];
}

export type UdhaarType = 'DEBIT' | 'CREDIT';
export type UdhaarStatus = 'COMPLETED' | 'ADJUSTED';

export interface UdhaarTransaction {
  transaction_id: string;
  customer_id: string;
  type: UdhaarType; // DEBIT = Aap Diye (Owed), CREDIT = Aap Paye (Paid)
  amount: number;
  description: string;
  status: UdhaarStatus;
  parent_transaction_id?: string; // Links adjustment entry to original
  timestamp: string;
}

export type OrderSource = 'WHATSAPP' | 'WEB' | 'VOICE';
export type OrderStatus = 'RECEIVED' | 'PACKED' | 'BILLED' | 'DELIVERED' | 'COMPLETED' | 'READY' | 'PENDING' | 'PREPARING' | 'PICKED_UP';

export interface OrderItem {
  sku_id: string;
  name: string;
  qty: number;
  unit: string;
  price: number;
  out_of_stock?: boolean;
  is_crossed_out?: boolean;
  status?: 'ACTIVE' | 'CROSSED_OUT' | 'SUBSTITUTED' | 'PENDING_APPROVAL';
  substituted_from?: string | null;
  substitution_note?: string;
  alternative_sku?: string | null;
  alternative_name?: string | null;
  alternative_price?: number;
  alternative_savings?: number;
  alternative_reason?: string;
  customer_decision?: 'NONE' | 'PENDING' | 'ACCEPTED' | 'REJECTED';
}

export interface WhatsAppChatMessage {
  id: string;
  sender: 'AI_SYSTEM' | 'SHOPKEEPER' | 'CUSTOMER';
  message: string;
  timestamp: string;
  action_type?: 'SUGGESTION_SENT' | 'CUSTOMER_ACCEPTED' | 'CUSTOMER_REJECTED' | 'BILL_SENT';
}

export interface Order {
  order_id: string;
  shopkeeper_id: string;
  customer_id?: string;
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  source: OrderSource;
  items: OrderItem[];
  status: OrderStatus;
  original_total?: number;
  total: number;
  has_out_of_stock?: boolean;
  pending_whatsapp_reply?: boolean;
  whatsapp_chat_history?: WhatsAppChatMessage[];
  created_at: string;
  createdAt?: string;
  payment_method?: string;
  delivery_type?: 'DELIVERY' | 'PICKUP';
}

export interface InvoiceExtractedLine {
  line_id: string;
  name: string;
  category: string;
  quantity: number;
  unit: 'kg' | 'g' | 'l' | 'ml' | 'pack' | 'unit' | 'bottle' | string;
  pack_size: string;
  cost_price: number;
  mrp: number;
  suggested_selling_price: number;
  batch_id?: string;
  barcode?: string;
  scanned_expiry?: string;
  expiry_date?: string;
  matched_sku_id?: string | null;
  is_new_sku: boolean;
  confidence: number;
  validation_error?: string;
  is_valid?: boolean;
  expiry_status?: 'EXPIRED' | 'CRITICAL' | 'EXPIRING_SOON' | 'SAFE' | 'INVALID';
  remaining_days?: number | null;
}

export interface InvoiceScanResult {
  invoice_id: string;
  vendor_name: string;
  invoice_date: string;
  total_amount: number;
  lines: InvoiceExtractedLine[];
}

export interface SubstitutionProposal {
  original_product: Product;
  substitute_product: Product;
  price_difference: number; // e.g. -10 means saves ₹10
  percent_diff: number;
  reason: string;
}

/**
 * Configurable default shelf-life lookup table for undated Kirana bulk items
 * Used when bulk sacks arrive without printed batch/expiry codes.
 */
export const DEFAULT_SHELF_LIFE_MONTHS: Record<string, number> = {
  'Atta': 3,
  'Flour': 3,
  'Wheat': 6,
  'Rice': 12,
  'Basmati Rice': 12,
  'Sugar': 24,
  'Sugar S-30': 24,
  'Toor Dal': 12,
  'Moong Dal': 12,
  'Chana Dal': 12,
  'Urad Dal': 12,
  'Pulses': 12,
  'Mustard Oil': 12,
  'Refined Oil': 12,
  'Spices': 12,
  'Salt': 24,
  'Tea': 12,
  'Default': 6
};

/**
 * Calculates expiry date based on purchase date and shelf-life months
 */
export function calculateExpiryDate(purchaseDateStr: string, shelfLifeMonths: number): string {
  const date = new Date(purchaseDateStr);
  if (isNaN(date.getTime())) {
    return new Date(Date.now() + shelfLifeMonths * 30 * 24 * 60 * 60 * 1000).toISOString();
  }
  const expiry = new Date(date);
  expiry.setMonth(expiry.getMonth() + shelfLifeMonths);
  return expiry.toISOString();
}

/**
 * Strict 4-Rule AI Substitution Engine ("Option B"):
 * Rule 1: Same category
 * Rule 2: Live stock > 0
 * Rule 3: Price within ±15% of original MRP
 * Rule 4: Matching pack size / unit quantity
 */
export function findBestSubstitution(
  originalProduct: Product,
  catalog: Product[]
): SubstitutionProposal | null {
  const eligible = catalog.filter((candidate) => {
    // Cannot substitute with itself
    if (candidate.sku_id === originalProduct.sku_id) return false;

    // Rule 1: Same category
    if (candidate.category.toLowerCase().trim() !== originalProduct.category.toLowerCase().trim()) {
      return false;
    }

    // Rule 2: Live stock > 0
    if (candidate.stock_qty <= 0) return false;

    // Rule 3: Price within ±15% of original MRP
    const priceDiffRatio = Math.abs(candidate.mrp - originalProduct.mrp) / originalProduct.mrp;
    if (priceDiffRatio > 0.15) return false;

    // Rule 4: Matching pack size/unit
    const unitMatch = candidate.unit.toLowerCase() === originalProduct.unit.toLowerCase();
    const packMatch = candidate.pack_size.toLowerCase().replace(/\s+/g, '') === 
                      originalProduct.pack_size.toLowerCase().replace(/\s+/g, '');
    if (!unitMatch && !packMatch) return false;

    return true;
  });

  if (eligible.length === 0) return null;

  // Rank by closest price match, then highest available stock
  eligible.sort((a, b) => {
    const diffA = Math.abs(a.mrp - originalProduct.mrp);
    const diffB = Math.abs(b.mrp - originalProduct.mrp);
    if (diffA !== diffB) return diffA - diffB;
    return b.stock_qty - a.stock_qty;
  });

  const best = eligible[0];
  const priceDiff = best.selling_price - originalProduct.selling_price;
  const percentDiff = ((best.selling_price - originalProduct.selling_price) / originalProduct.selling_price) * 100;

  let reason = `Same category (${originalProduct.category}), matching ${originalProduct.pack_size} size`;
  if (priceDiff < 0) {
    reason += ` (Saves ₹${Math.abs(priceDiff)})`;
  } else if (priceDiff > 0) {
    reason += ` (+₹${priceDiff})`;
  } else {
    reason += ` (Same price)`;
  }

  return {
    original_product: originalProduct,
    substitute_product: best,
    price_difference: priceDiff,
    percent_diff: Math.round(percentDiff),
    reason
  };
}

/**
 * Builds standard NPCI UPI Deep Link
 * Format: upi://pay?pa=<vpa>&pn=<name>&am=<amount>&tn=<note>&cu=INR
 */
export function buildUpiDeepLink(
  vpa: string,
  payeeName: string,
  amount: number,
  transactionNote: string
): string {
  const cleanVpa = encodeURIComponent(vpa.trim());
  const cleanName = encodeURIComponent(payeeName.trim());
  const formattedAmount = amount.toFixed(2);
  const cleanNote = encodeURIComponent(transactionNote.trim());
  return `upi://pay?pa=${cleanVpa}&pn=${cleanName}&am=${formattedAmount}&tn=${cleanNote}&cu=INR`;
}

/**
 * Builds structured WhatsApp order message from Cart
 */
export function buildWhatsAppOrderMessage(
  shopName: string,
  customerName: string,
  customerPhone: string,
  customerAddress: string,
  deliveryType: 'DELIVERY' | 'PICKUP',
  items: OrderItem[],
  total: number,
  paymentMethod: 'UPI' | 'COD' | 'UDHAAR' = 'UPI',
  shopVpa: string = 'kirana@okaxis'
): string {
  const lines: string[] = [];
  lines.push(`🛒 *New Order for ${shopName}*`);
  lines.push(`👤 *Customer:* ${customerName} (${customerPhone})`);
  lines.push(`📍 *${deliveryType === 'DELIVERY' ? 'Home Delivery' : 'Counter Pickup'}:* ${customerAddress || 'Direct Store Pickup'}`);
  lines.push(`💳 *Payment Mode:* ${paymentMethod === 'UPI' ? 'Direct NPCI UPI (0% Platform Fee)' : paymentMethod === 'UDHAAR' ? 'Kirana Khata (Udhaar)' : 'Cash on Delivery (COD)'}`);
  lines.push(`--------------------------------`);
  lines.push(`*Items Ordered:*`);
  items.forEach((item, idx) => {
    const subText = item.substituted_from ? ` _(Substituted for out-of-stock item)_` : '';
    lines.push(`${idx + 1}. *${item.name}* x ${item.qty} ${item.unit} — ₹${item.price * item.qty}${subText}`);
  });
  lines.push(`--------------------------------`);
  lines.push(`💰 *Total Amount:* ₹${total.toFixed(2)}`);

  if (paymentMethod === 'UPI') {
    const upiLink = buildUpiDeepLink(shopVpa, shopName, total, `Order for ${shopName}`);
    lines.push(`\n⚡ *Direct UPI Payment Link (0% Gateway Fee):*`);
    lines.push(`👉 *UPI ID:* ${shopVpa}`);
    lines.push(`📲 *Tap to Pay (GPay / PhonePe / Paytm / BHIM):*`);
    lines.push(`${upiLink}`);
  } else if (paymentMethod === 'UDHAAR') {
    lines.push(`\n📒 *Add to Monthly Udhaar Khata ledger*`);
  } else {
    lines.push(`\n💵 *Cash on Delivery / Counter Pickup Accepted*`);
  }

  lines.push(`\n📱 Ordered via *LocoGro WhatsApp Storefront*`);
  lines.push(`_⚡ Track your live delivery in real-time on LocoGro!_`);
  return lines.join('\n');
}

/**
 * Builds friendly WhatsApp Udhaar Payment Reminder with UPI link
 */
export function buildWhatsAppReminderMessage(
  shopName: string,
  shopkeeperVpa: string,
  customerName: string,
  balanceDue: number,
  customerPhone?: string
): { message: string; upiLink: string; whatsappUrl: string; webWhatsappUrl: string } {
  const upiLink = buildUpiDeepLink(
    shopkeeperVpa,
    shopName,
    balanceDue,
    `Udhaar clearing for ${shopName}`
  );

  const text = 
`Namaste ${customerName} ji 🙏,
This is a gentle reminder from *${shopName}*.

Your pending balance is: *₹${balanceDue.toFixed(2)}*

You can clear this directly in 1 tap using GPay / PhonePe / Paytm / BHIM:
👉 Tap here to pay via UPI:
${upiLink}

Or pay at counter next time you visit.
Thank you for your business!`;

  const cleanPhone = customerPhone ? customerPhone.replace(/[^0-9]/g, '') : '';
  const phoneParam = cleanPhone ? `phone=${cleanPhone}&` : '';

  return {
    message: text,
    upiLink,
    whatsappUrl: `whatsapp://send?${phoneParam}text=${encodeURIComponent(text)}`,
    webWhatsappUrl: `https://api.whatsapp.com/send?${phoneParam}text=${encodeURIComponent(text)}`
  };
}

/**
 * LocoGro MERN Server Utilities & Business Logic
 */

export const DEFAULT_SHELF_LIFE_MONTHS = {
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

export function calculateExpiryDate(purchaseDateStr, shelfLifeMonths) {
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
export function findBestSubstitution(originalProduct, catalog) {
  const eligible = catalog.filter((candidate) => {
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
    const unitMatch = candidate.unit?.toLowerCase() === originalProduct.unit?.toLowerCase();
    const packMatch = candidate.pack_size?.toLowerCase().replace(/\s+/g, '') === 
                      originalProduct.pack_size?.toLowerCase().replace(/\s+/g, '');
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
export function buildUpiDeepLink(vpa, payeeName, amount, transactionNote) {
  const cleanVpa = encodeURIComponent(vpa.trim());
  const cleanName = encodeURIComponent(payeeName.trim());
  const formattedAmount = Number(amount).toFixed(2);
  const cleanNote = encodeURIComponent(transactionNote.trim());
  return `upi://pay?pa=${cleanVpa}&pn=${cleanName}&am=${formattedAmount}&tn=${cleanNote}&cu=INR`;
}

/**
 * Builds friendly WhatsApp Udhaar Payment Reminder with UPI link
 */
export function buildWhatsAppReminderMessage(shopName, shopkeeperVpa, customerName, balanceDue, customerPhone) {
  const upiLink = buildUpiDeepLink(
    shopkeeperVpa,
    shopName,
    balanceDue,
    `Udhaar clearing for ${shopName}`
  );

  const text = 
`Namaste ${customerName} ji 🙏,
This is a gentle reminder from *${shopName}*.

Your pending balance is: *₹${Number(balanceDue).toFixed(2)}*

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

/**
 * Robust RFC 4180 CSV Parser for Kirana Wholesale Inventory & Catalog Sheets
 */
export function parseCSVText(csvText) {
  if (!csvText || typeof csvText !== 'string') return [];

  // Autodetect delimiter from first line (comma, tab, semicolon, pipe)
  const firstLine = csvText.split(/\r?\n/).find((l) => l.trim().length > 0) || '';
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

  const lines = [];
  let currentRow = [];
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
      if (currentRow.some((c) => c.length > 0)) {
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
    if (currentRow.some((c) => c.length > 0)) {
      lines.push(currentRow);
    }
  }

  if (lines.length < 2) return [];

  const headers = lines[0].map((h) =>
    h
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '')
  );

  const findCol = (...aliases) => {
    for (const a of aliases) {
      const idx = headers.findIndex((h) => h === a || h.includes(a));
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
  const batchIdx = findCol('batch_id', 'batch', 'lot', 'batch_no');
  const expiryIdx = findCol('expiry_date', 'expiry', 'scanned_expiry', 'exp_date', 'exp');
  const barcodeIdx = findCol('barcode', 'bar_code', 'code', 'upc', 'ean');

  const results = [];
  for (let r = 1; r < lines.length; r++) {
    const row = lines[r];
    if (!row || row.every((c) => !c || !String(c).trim())) continue;
    const rawName = nameIdx !== -1 ? row[nameIdx] : row[0];
    const name = rawName ? String(rawName).trim() : '';

    const rawQty = qtyIdx !== -1 ? row[qtyIdx] : '';
    const parsedQty = parseFloat(rawQty);
    const qty = !isNaN(parsedQty) && parsedQty >= 0 ? parsedQty : (rawQty === '' ? 1 : NaN);

    const rawMrp = mrpIdx !== -1 ? row[mrpIdx] : '';
    const parsedMrp = parseFloat(rawMrp);
    const rawPrice = priceIdx !== -1 ? row[priceIdx] : '';
    const parsedPrice = parseFloat(rawPrice);

    const mrp = !isNaN(parsedMrp) && parsedMrp > 0
      ? parsedMrp
      : (!isNaN(parsedPrice) && parsedPrice > 0 ? parsedPrice : NaN);

    const sellingPrice = !isNaN(parsedPrice) && parsedPrice > 0
      ? parsedPrice
      : (!isNaN(parsedMrp) && parsedMrp > 0 ? parsedMrp : NaN);

    const rawCost = costIdx !== -1 ? row[costIdx] : '';
    const parsedCost = parseFloat(rawCost);
    const costPrice = !isNaN(parsedCost) && parsedCost >= 0
      ? parsedCost
      : (!isNaN(sellingPrice) ? Math.round(sellingPrice * 0.85) : 0);

    const unit = unitIdx !== -1 && row[unitIdx] ? row[unitIdx].trim() : 'pack';
    const packSize =
      packSizeIdx !== -1 && row[packSizeIdx]
        ? row[packSizeIdx].trim()
        : (!isNaN(qty) ? `${qty}${unit}` : `1${unit}`);

    // Auto-detect Kirana category if missing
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

    const rawExpiry = expiryIdx !== -1 && row[expiryIdx] ? String(row[expiryIdx]).trim() : '';
    const dateNorm = normalizeAndValidateDate(rawExpiry);

    // Validation checks
    const errors = [];
    if (!name) errors.push('Product name is required');
    if (isNaN(qty) || qty < 0) errors.push('Quantity must be a valid non-negative number');
    if (isNaN(mrp) || mrp <= 0) errors.push('MRP must be a valid number greater than 0');
    if (isNaN(sellingPrice) || sellingPrice <= 0) errors.push('Selling price must be greater than 0');
    if (!rawExpiry) {
      const catMonths = DEFAULT_SHELF_LIFE_MONTHS[category] || 6;
      const d = new Date(Date.now() + catMonths * 30 * 24 * 60 * 60 * 1000);
      dateNorm.isValid = true;
      dateNorm.isoDate = d.toISOString().split('T')[0];
    } else if (!dateNorm.isValid) {
      errors.push(dateNorm.error || 'Invalid Expiry Date (format: YYYY-MM-DD)');
    }

    const isValid = errors.length === 0;
    const expiryDate = dateNorm.isValid ? dateNorm.isoDate : rawExpiry;
    const remainingDays = dateNorm.isValid ? getDaysUntilExpiryIST(expiryDate) : null;
    const expiryStatus = dateNorm.isValid ? classifyExpiryStatus(remainingDays) : (rawExpiry ? 'INVALID' : 'MISSING_DATE');

    const barcode = barcodeIdx !== -1 && row[barcodeIdx] ? row[barcodeIdx].trim() : '';

    results.push({
      line_id: `line_csv_${r}`,
      row_index: r,
      name: name.trim(),
      category,
      quantity: isNaN(qty) ? 0 : qty,
      unit,
      pack_size: packSize,
      cost_price: isNaN(costPrice) ? 0 : costPrice,
      mrp: isNaN(mrp) ? 0 : mrp,
      suggested_selling_price: isNaN(sellingPrice) ? 0 : sellingPrice,
      selling_price: isNaN(sellingPrice) ? 0 : sellingPrice,
      batch_id: batchId,
      barcode: barcode || undefined,
      scanned_expiry: expiryDate,
      expiry_date: expiryDate,
      remaining_days: remainingDays,
      expiry_status: expiryStatus,
      is_valid: isValid,
      validation_error: errors.length > 0 ? errors.join('; ') : undefined,
      validation_errors: errors,
      matched_sku_id: null,
      is_new_sku: true,
      confidence: isValid ? 1.0 : 0.5,
    });
  }

  return results;
}

/**
 * Robust Date Normalizer and Validator for Kirana CSV & Inventory
 * Accepts YYYY-MM-DD, DD-MM-YYYY, DD/MM/YYYY, YYYY/MM/DD, and Excel serial numbers.
 * Validates actual calendar boundaries (leap years, month days).
 */
export function normalizeAndValidateDate(rawDateStr) {
  if (!rawDateStr || typeof rawDateStr !== 'string' || !rawDateStr.trim()) {
    return {
      isValid: false,
      isoDate: '',
      error: 'Expiry date is missing (mandatory in YYYY-MM-DD format)',
    };
  }

  const clean = rawDateStr.trim().split('T')[0];

  // 1. Check Excel serial date number (e.g. 45000 to 55000)
  if (/^\d{5}$/.test(clean)) {
    const serial = parseInt(clean, 10);
    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
    const targetDate = new Date(excelEpoch.getTime() + serial * 86400000);
    if (!isNaN(targetDate.getTime())) {
      const y = targetDate.getUTCFullYear();
      const m = String(targetDate.getUTCMonth() + 1).padStart(2, '0');
      const d = String(targetDate.getUTCDate()).padStart(2, '0');
      return { isValid: true, isoDate: `${y}-${m}-${d}` };
    }
  }

  // 2. Standard delimiters: '-', '/', '.'
  const parts = clean.split(/[-/.]/);
  if (parts.length !== 3) {
    return {
      isValid: false,
      isoDate: clean,
      error: `Invalid date format "${rawDateStr}". Expected YYYY-MM-DD (e.g. 2026-12-31)`,
    };
  }

  let year = 0;
  let month = 0;
  let day = 0;

  if (parts[0].length === 4) {
    // YYYY-MM-DD or YYYY-DD-MM
    year = parseInt(parts[0], 10);
    month = parseInt(parts[1], 10);
    day = parseInt(parts[2], 10);
  } else if (parts[2].length === 4) {
    // DD-MM-YYYY or MM-DD-YYYY
    year = parseInt(parts[2], 10);
    const p0 = parseInt(parts[0], 10);
    const p1 = parseInt(parts[1], 10);
    if (p0 > 12 && p1 <= 12) {
      // Must be DD-MM-YYYY
      day = p0;
      month = p1;
    } else if (p1 > 12 && p0 <= 12) {
      // Must be MM-DD-YYYY
      month = p0;
      day = p1;
    } else {
      // Indian standard: DD-MM-YYYY
      day = p0;
      month = p1;
    }
  } else {
    return {
      isValid: false,
      isoDate: clean,
      error: `Could not determine 4-digit year in "${rawDateStr}". Expected YYYY-MM-DD`,
    };
  }

  if (isNaN(year) || isNaN(month) || isNaN(day) || year < 2000 || year > 2100) {
    return {
      isValid: false,
      isoDate: clean,
      error: `Invalid year in date "${rawDateStr}". Must be between 2000 and 2100.`,
    };
  }

  if (month < 1 || month > 12) {
    return {
      isValid: false,
      isoDate: clean,
      error: `Invalid month (${month}) in date "${rawDateStr}". Must be 1-12.`,
    };
  }

  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (day < 1 || day > daysInMonth) {
    return {
      isValid: false,
      isoDate: clean,
      error: `Invalid day (${day}) for month ${month}/${year}. Must be 1-${daysInMonth}.`,
    };
  }

  const isoDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return { isValid: true, isoDate };
}

/**
 * Dynamic Expiry Countdown in Asia/Kolkata (IST) Timezone
 * Compares calendar dates in IST.
 * - Negative (< 0): Expired in the past
 * - 0: Expires today
 * - Positive (> 0): Days remaining until expiry
 */
export function getDaysUntilExpiryIST(expiryDateStr, now = new Date()) {
  if (!expiryDateStr) return null;
  const istOptions = { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' };
  try {
    const cleanExpiry = String(expiryDateStr).trim().split('T')[0];
    const parts = cleanExpiry.split(/[-/.]/).map(Number);
    let expY, expM, expD;
    if (parts[0] > 1000) {
      [expY, expM, expD] = parts;
    } else {
      [expD, expM, expY] = parts;
    }

    if (!expY || !expM || !expD) return null;

    const nowStr = new Intl.DateTimeFormat('en-CA', istOptions).format(new Date(now));
    const [nowY, nowM, nowD] = nowStr.split('-').map(Number);

    const expUtc = Date.UTC(expY, expM - 1, expD);
    const nowUtc = Date.UTC(nowY, nowM - 1, nowD);
    return Math.round((expUtc - nowUtc) / (1000 * 60 * 60 * 24));
  } catch (e) {
    const diff = new Date(expiryDateStr).getTime() - new Date(now).getTime();
    return Math.round(diff / (1000 * 60 * 60 * 24));
  }
}

/**
 * Classify Dynamic Expiry Status based on remaining days:
 * - < 0: EXPIRED
 * - 0 to 7: CRITICAL
 * - 8 to 30: EXPIRING_SOON
 * - > 30: SAFE
 */
export function classifyExpiryStatus(remainingDays) {
  if (remainingDays === null || remainingDays === undefined || isNaN(remainingDays)) {
    return 'SAFE';
  }
  if (remainingDays < 0) return 'EXPIRED';
  if (remainingDays <= 7) return 'CRITICAL';
  if (remainingDays <= 30) return 'EXPIRING_SOON';
  return 'SAFE';
}

/**
 * Expiry Policy & Safe Selling Recommendation
 * CRITICAL RULE: Never recommend selling expired products.
 */
export function getExpiryRecommendation(status, remainingDays = 0) {
  const normStatus = String(status || '').toUpperCase();
  if (normStatus === 'EXPIRED' || remainingDays < 0) {
    return {
      status: 'EXPIRED',
      badgeColor: 'red',
      canSell: false,
      recommendation: 'DO NOT SELL - Discard or Dispose Expired Stock',
      actionType: 'DISPOSE',
      suggestedDiscountPct: 0,
      warning: 'Product has passed its manufacturer expiry date. Prohibited from sale.',
    };
  }
  if (normStatus === 'CRITICAL' || (remainingDays >= 0 && remainingDays <= 7)) {
    return {
      status: 'CRITICAL',
      badgeColor: 'red',
      canSell: true,
      recommendation: 'Critical (≤ 7 Days) - 40% Clearance Markdown or Return to Vendor',
      actionType: 'FLASH_CLEARANCE',
      suggestedDiscountPct: 40,
      warning: 'Expiring within 7 days. Prioritize sale immediately or return to distributor.',
    };
  }
  if (normStatus === 'EXPIRING_SOON' || (remainingDays > 7 && remainingDays <= 30)) {
    return {
      status: 'EXPIRING_SOON',
      badgeColor: 'orange',
      canSell: true,
      recommendation: 'Expiring Soon (≤ 30 Days) - 20% Markdown Discount Recommended',
      actionType: 'MARKDOWN',
      suggestedDiscountPct: 20,
      warning: 'Expiring within 30 days. Apply early clearance discount.',
    };
  }
  return {
    status: 'SAFE',
    badgeColor: 'green',
    canSell: true,
    recommendation: 'Safe Shelf-Life - Regular MRP',
    actionType: 'REGULAR_SALE',
    suggestedDiscountPct: 0,
    warning: null,
  };
}

/**
 * Real-time Days-on-Shelf Calculation (IST timezone Asia/Kolkata)
 * Day 0 on the upload day; Day 1 on the next calendar day (+24h); Day 2 on the day after (+48h).
 */
export function getDaysOnShelf(stockedAt, now = new Date()) {
  if (!stockedAt) return 0;
  const istOptions = { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' };
  try {
    const stockedStr = new Intl.DateTimeFormat('en-CA', istOptions).format(new Date(stockedAt));
    const nowStr = new Intl.DateTimeFormat('en-CA', istOptions).format(new Date(now));
    const [y1, m1, d1] = stockedStr.split('-').map(Number);
    const [y2, m2, d2] = nowStr.split('-').map(Number);
    const utc1 = Date.UTC(y1, m1 - 1, d1);
    const utc2 = Date.UTC(y2, m2 - 1, d2);
    return Math.max(0, Math.floor((utc2 - utc1) / (1000 * 60 * 60 * 24)));
  } catch (e) {
    const diffMs = Math.max(0, new Date(now).getTime() - new Date(stockedAt).getTime());
    return Math.floor(diffMs / (1000 * 60 * 60 * 24));
  }
}

/**
 * Dynamic Shelf-Life Status & AI Discount Recommendation
 * Based on remaining days and freshness percentage
 * Note: If remainingDays <= 0, recommendation is DO NOT SELL (never markdown expired items).
 */
export function computeShelfLifeStatusAndDiscount(shelfLifeDays, daysOnShelf) {
  const shelfLife = Math.max(1, Number(shelfLifeDays) || 30);
  const remainingDays = Math.max(0, shelfLife - daysOnShelf);
  const freshnessPct = Math.max(0, Math.min(100, Math.round((remainingDays / shelfLife) * 100)));

  let status = 'Safe';
  let suggestedDiscountPct = 0;

  if (remainingDays <= 0) {
    status = 'Expired';
    suggestedDiscountPct = 0; // Never recommend selling expired stock
  } else if (remainingDays <= 3 || freshnessPct <= 10) {
    status = 'Critical';
    suggestedDiscountPct = 40;
  } else if (remainingDays <= 7 || freshnessPct <= 25) {
    status = 'Critical';
    suggestedDiscountPct = 30;
  } else if (remainingDays <= 14 || freshnessPct <= 40) {
    status = 'Warning';
    suggestedDiscountPct = 20;
  } else if (remainingDays <= 30) {
    status = 'Watch';
    suggestedDiscountPct = 10;
  } else {
    status = 'Safe';
    suggestedDiscountPct = 0;
  }

  return {
    remainingDays,
    freshnessPct,
    status,
    suggestedDiscountPct,
  };
}


import Tesseract from 'tesseract.js';
import type { InvoiceExtractedLine } from '../../../shared/types';

function inferCategory(name: string): string {
  const n = name.toLowerCase();
  if (/(atta|flour|besan|rava|suji|rice|basmati|chawal|poha|wheat|maida)/.test(n)) return 'Atta & Grains';
  if (/(oil|ghee|sunlite|fortune|saffola|mustard|butter)/.test(n)) return 'Oils & Ghee';
  if (/(dal|toor|moong|chana|masoor|urad|rajma|pulse|cashew|kaju)/.test(n)) return 'Dal & Pulses';
  if (/(salt|sugar|namak|chini|haldi|turmeric|mirchi|chilli|masala|spice|jeera|dhaniya)/.test(n)) return 'Spices & Essentials';
  if (/(tea|chai|coffee|nescafe|tata tea|milk|juice|cola|pepsi|drink)/.test(n)) return 'Beverages';
  if (/(biscuit|parle|maggi|noodle|kurkure|chips|namkeen|bhujia|snack|chocolate)/.test(n)) return 'Packaged Snacks';
  if (/(milk|paneer|curd|dahi|amul|cheese)/.test(n)) return 'Dairy & Fresh';
  if (/(soap|detergent|surf|vim|harpic|cleaner|shampoo|paste)/.test(n)) return 'Household & Cleaning';
  return 'General Kirana';
}

function inferUnitAndPack(name: string): { unit: string; pack_size: string } {
  const match = name.match(/(\d+(?:\.\d+)?)\s*(kg|g|gm|gms|l|ltr|litre|ml|pack|pcs|pc|tin|box)/i);
  if (match) {
    const num = match[1];
    const u = match[2].toLowerCase();
    const normUnit = u.startsWith('g') ? 'g' : u.startsWith('l') ? 'l' : u === 'kg' ? 'kg' : u === 'ml' ? 'ml' : 'pack';
    return { unit: normUnit, pack_size: `${num}${normUnit}` };
  }
  return { unit: 'pack', pack_size: '1pack' };
}

const NOISE_LINE_REGEX = /\b(total|sub\s*total|grand\s*total|gst|cgst|sgst|igst|tax|invoice|bill\s*no|receipt|date|time|mobile|phone|tel|gstin|fssai|address|road|street|thank\s*you|visit\s*again|cash|upi|balance|round\s*off|discount|hsn|sac|qty\s*rate|item\s*name|description|particulars|amount|sr\.?\s*no)\b/i;

export function parseOcrBillText(rawText: string): InvoiceExtractedLine[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.replace(/[|[\]{}]/g, ' ').replace(/\s+/g, ' ').trim())
    .filter((l) => l.length >= 4);

  const extracted: InvoiceExtractedLine[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (NOISE_LINE_REGEX.test(line)) continue;

    // Must contain at least some letters (product name) and at least one number (price or qty)
    if (!/[a-zA-Z]{3,}/.test(line)) continue;

    // Strip leading serial numbers like "1." or "01)"
    const withoutSr = line.replace(/^\d{1,3}[.)\s]+/, '').trim();

    // Find numeric tokens (amounts / quantities)
    const numMatches = Array.from(withoutSr.matchAll(/(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d{1,2})?)/gi))
      .map((m) => ({
        val: parseFloat(m[1]),
        index: m.index ?? 0,
        raw: m[0],
      }))
      .filter((n) => !isNaN(n.val) && n.val > 0);

    if (numMatches.length === 0) continue;

    // Isolate product name: text before the first trailing price/qty number
    // (keep pack sizes like "5kg" or "1L" attached to the name)
    let cutIndex = withoutSr.length;
    for (let k = numMatches.length - 1; k >= 0; k--) {
      const m = numMatches[k];
      const after = withoutSr.slice(m.index + m.raw.length).trim().toLowerCase();
      const isPackUnit = /^(kg|g|gm|gms|l|ltr|ml|pack|pcs)\b/.test(after);
      if (!isPackUnit) {
        cutIndex = m.index;
      }
    }

    let productName = withoutSr.slice(0, cutIndex).replace(/[-–—:]+$/, '').trim();
    if (productName.length < 3 || !/[a-zA-Z]{3,}/.test(productName)) {
      // Fallback: strip all standalone numbers at the end
      productName = withoutSr.replace(/(\s+\d+(?:\.\d{1,2})?)+$/, '').trim();
    }
    if (productName.length < 3) continue;

    // Determine quantity and price from trailing non-pack numbers
    const trailingNums = numMatches
      .filter((m) => {
        const after = withoutSr.slice(m.index + m.raw.length).trim().toLowerCase();
        return !/^(kg|g|gm|gms|l|ltr|ml)\b/.test(after);
      })
      .map((m) => m.val);

    let qty = 1;
    let costPrice = 0;

    if (trailingNums.length >= 3) {
      // Typically: Qty, Rate, Amount
      qty = trailingNums[0] <= 500 ? trailingNums[0] : 1;
      costPrice = trailingNums[1];
    } else if (trailingNums.length === 2) {
      // Typically: Qty, Price OR Rate, Amount
      if (trailingNums[0] <= 100 && trailingNums[1] >= trailingNums[0]) {
        qty = trailingNums[0];
        costPrice = trailingNums[1] > qty * 5 ? Math.round((trailingNums[1] / qty) * 100) / 100 : trailingNums[1];
      } else {
        qty = 1;
        costPrice = trailingNums[0];
      }
    } else if (trailingNums.length === 1) {
      costPrice = trailingNums[0];
    }

    if (costPrice <= 0) continue;

    const { unit, pack_size } = inferUnitAndPack(productName);
    const mrp = Math.round(costPrice * 1.12);
    const sellingPrice = Math.round(costPrice * 1.08);

    extracted.push({
      line_id: `ocr_${Date.now()}_${i}`,
      name: productName,
      category: inferCategory(productName),
      quantity: qty,
      unit,
      pack_size,
      cost_price: costPrice,
      mrp,
      suggested_selling_price: sellingPrice,
      is_new_sku: true,
      confidence: 0.9,
      is_valid: true,
    });
  }

  return extracted;
}

export async function extractLinesFromBillImage(file: File): Promise<{
  lines: InvoiceExtractedLine[];
  rawText: string;
}> {
  const result = await Tesseract.recognize(file, 'eng');
  const rawText = result?.data?.text || '';
  const lines = parseOcrBillText(rawText);
  return { lines, rawText };
}

/**
 * LocoGro Spoken Product Creation & Inventory Sync Parser
 * 
 * Supports English, Hindi, and Hinglish spoken commands for adding & updating inventory products:
 * 
 * Sample Commands:
 * - "Add Tata Salt, one packet, price twenty rupees."
 * - "Naya product add karo, Aashirvaad atta, one kilogram, price sixty rupees."
 * - "Add Maggi noodles, quantity twelve packets, selling price fifteen rupees each."
 * - "Chawal add karo, one kilogram, price sixty rupees."
 * - "Update sugar price to forty-five rupees per kilogram."
 * - "Add Parle-G biscuit, ten packets, twenty rupees each."
 * - "Update Tata Salt stock add 20 packets"
 * - "Do kilo chawal add karo price assie rupaye"
 */

export interface ParsedVoiceProduct {
  action: 'create' | 'update_price' | 'add_stock' | 'unknown';
  name: string;
  brand?: string;
  category?: string;
  unit: string; // 'pack' | 'kg' | 'g' | 'l' | 'ml' | 'unit' | 'bottle'
  pack_size: string;
  selling_price?: number;
  stock_qty?: number;
  mrp?: number;
  cost_price?: number;
  barcode?: string;
  description?: string;
  rawTranscript: string;
  missingFields: ('name' | 'selling_price' | 'stock_qty' | 'unit')[];
  confidence: number;
}

// Comprehensive Hindi, Hinglish & English number dictionary
const NUMBER_WORDS: Record<string, number> = {
  // Hindi numbers (1-100 & common Kirana fractions)
  'aadha': 0.5, 'adha': 0.5, 'aadhe': 0.5, 'half': 0.5,
  'dedh': 1.5, 'derh': 1.5, 'dhai': 2.5, 'dhaee': 2.5, 'sawa': 1.25, 'paune': 0.75,
  'ek': 1, 'aik': 1, 'ekh': 1, 'one': 1,
  'do': 2, 'doh': 2, 'two': 2,
  'teen': 3, 'tin': 3, 'three': 3,
  'chaar': 4, 'char': 4, 'four': 4,
  'paanch': 5, 'panch': 5, 'five': 5,
  'chhe': 6, 'che': 6, 'chhah': 6, 'six': 6,
  'saat': 7, 'sat': 7, 'seven': 7,
  'aath': 8, 'ath': 8, 'eight': 8,
  'nau': 9, 'no': 9, 'nine': 9,
  'das': 10, 'duss': 10, 'ten': 10,
  'gyarah': 11, 'gyara': 11, 'eleven': 11,
  'barah': 12, 'bara': 12, 'twelve': 12,
  'terah': 13, 'tera': 13, 'thirteen': 13,
  'chaudah': 14, 'chauda': 14, 'fourteen': 14,
  'pandrah': 15, 'pandra': 15, 'fifteen': 15,
  'solah': 16, 'sola': 16, 'sixteen': 16,
  'satrah': 17, 'satra': 17, 'seventeen': 17,
  'atharah': 18, 'athara': 18, 'eighteen': 18,
  'unnees': 19, 'unnis': 19, 'nineteen': 19,
  'bees': 20, 'bis': 20, 'twenty': 20,
  'ikkees': 21, 'ikkis': 21,
  'baees': 22, 'bais': 22,
  'teees': 23, 'teis': 23,
  'chaubees': 24, 'chaubis': 24,
  'pachees': 25, 'pachis': 25, 'twenty five': 25, 'twenty-five': 25,
  'chhabbees': 26, 'chhattis': 36,
  'sattaees': 27,
  'atthaees': 28,
  'untees': 29,
  'tees': 30, 'tis': 30, 'thirty': 30,
  'iktees': 31, 'battees': 32, 'paintees': 35,
  'chalis': 40, 'chaalis': 40, 'forty': 40,
  'pentalis': 45, 'paintalis': 45, 'forty five': 45, 'forty-five': 45,
  'pachaas': 50, 'pachas': 50, 'fifty': 50,
  'pachpan': 55, 'fifty five': 55,
  'saath': 60, 'sath': 60, 'sixty': 60,
  'painsath': 65,
  'sattar': 70, 'seventy': 70,
  'pachattar': 75, 'seventy five': 75,
  'assi': 80, 'assie': 80, 'eighty': 80,
  'pachasi': 85,
  'nabbe': 90, 'nabbey': 90, 'ninety': 90,
  'pachanve': 95,
  'sau': 100, 'so': 100, 'hundred': 100, 'one hundred': 100,
  'dedh sau': 150, 'dhai sau': 250,
  'do sau': 200, 'two hundred': 200,
  'teen sau': 300, 'three hundred': 300,
  'chaar sau': 400, 'four hundred': 400,
  'paanch sau': 500, 'five hundred': 500,
  'hazaar': 1000, 'hazar': 1000, 'thousand': 1000,
};

// Unit mapping to standard representation
const UNIT_MAP: Record<string, string> = {
  // Kilogram
  'kg': 'kg', 'kilo': 'kg', 'kilos': 'kg', 'kilogram': 'kg', 'kilograms': 'kg', 'kgs': 'kg',
  // Gram
  'gm': 'g', 'g': 'g', 'gram': 'g', 'grams': 'g', 'gms': 'g',
  // Litre
  'l': 'l', 'ltr': 'l', 'litre': 'l', 'liter': 'l', 'litres': 'l', 'liters': 'l', 'lt': 'l',
  // Millilitre
  'ml': 'ml', 'milli': 'ml', 'millilitre': 'ml', 'milliliter': 'ml',
  // Packet / Pack
  'packet': 'pack', 'packets': 'pack', 'pkt': 'pack', 'pkts': 'pack', 'pack': 'pack', 'packs': 'pack',
  'pouch': 'pack', 'pouches': 'pack', 'dibba': 'pack', 'dabba': 'pack', 'tin': 'pack', 'can': 'pack',
  'box': 'pack', 'boxes': 'pack', 'bori': 'pack', 'sack': 'pack', 'bag': 'pack', 'bags': 'pack',
  // Piece / Unit
  'piece': 'unit', 'pieces': 'unit', 'pc': 'unit', 'pcs': 'unit', 'unit': 'unit', 'units': 'unit',
  // Bottle
  'bottle': 'bottle', 'bottles': 'bottle'
};

// Known Kirana brands for automatic brand extraction
const KNOWN_BRANDS = [
  'Tata', 'Aashirvaad', 'Ashirvad', 'Maggi', 'Parle-G', 'Parle G', 'Parle',
  'Fortune', 'Amul', 'Madhur', 'Patanjali', 'Britannia', 'Haldiram',
  'Bikaji', 'Saffola', 'Dhara', 'MDH', 'Everest', 'India Gate', 'Daawat',
  'Surf Excel', 'Dettol', 'Lifebuoy', 'Lux', 'Dove', 'Colgate', 'Pepsodent',
  'Red Label', 'Taj Mahal', 'Wagh Bakri', 'Nescafe', 'Bru', 'Mother Dairy',
  'Cadbury', 'Nestle', 'Dabur', 'Sunfeast', 'Good Day', 'Marie Gold'
];

/**
 * Infer grocery category from recognized product name
 */
export function inferCategoryFromName(name: string): string {
  const lower = name.toLowerCase();
  if (/atta|flour|wheat|gehun|chawal|rice|maida|suji|sooji|besan|poha|grain|dubar|basmati/i.test(lower)) {
    return 'Atta & Grains';
  }
  if (/oil|tel|ghee|ghi|mustard|sunflower|refined|soya|vanaspati/i.test(lower)) {
    return 'Oils & Ghee';
  }
  if (/dal|daal|toor|arhar|chana|moong|urad|rajma|chhole|pulse|lentil/i.test(lower)) {
    return 'Dal & Pulses';
  }
  if (/salt|namak|sugar|chini|shakkar|sakkar|masala|mirch|haldi|dhaniya|jeera|zeera|spices|hing/i.test(lower)) {
    return 'Spices & Essentials';
  }
  if (/biscuit|biscuits|parle|cookie|cookies|maggi|maggie|noodle|noodles|chips|kurkure|snack|snacks|bhujia|namkeen/i.test(lower)) {
    return 'Packaged Snacks';
  }
  if (/milk|doodh|dudh|curd|dahi|butter|makhan|makkhan|paneer|cheese|dairy/i.test(lower)) {
    return 'Dairy & Fresh';
  }
  if (/tea|chai|chaipatti|coffee|beverage|drink|juice|water/i.test(lower)) {
    return 'Beverages';
  }
  if (/soap|sabun|surf|detergent|shampoo|paste|colgate|brush|clean|dettol|lifebuoy/i.test(lower)) {
    return 'Personal & Home Care';
  }
  return 'Spices & Essentials';
}

/**
 * Extract a numeric value from words or digits in a specific text slice
 */
function parseNumber(text: string): number | null {
  const clean = text.trim().toLowerCase();
  // Direct digit
  const match = clean.match(/(\d+(?:\.\d+)?)/);
  if (match) {
    return parseFloat(match[1]);
  }
  // Exact word lookup
  if (NUMBER_WORDS[clean] !== undefined) {
    return NUMBER_WORDS[clean];
  }
  // Try hyphenated or space-separated variations
  const hyphenated = clean.replace(/\s+/g, '-');
  if (NUMBER_WORDS[hyphenated] !== undefined) {
    return NUMBER_WORDS[hyphenated];
  }
  const spaced = clean.replace(/-/g, ' ');
  if (NUMBER_WORDS[spaced] !== undefined) {
    return NUMBER_WORDS[spaced];
  }
  // Compound words (check longer entries first with word boundaries)
  const sortedEntries = Object.entries(NUMBER_WORDS).sort((a, b) => b[0].length - a[0].length);
  for (const [word, val] of sortedEntries) {
    const wordBoundary = new RegExp(`(^|\\s|-)${word}($|\\s|-)`, 'i');
    if (wordBoundary.test(clean)) {
      return val;
    }
  }
  return null;
}

/**
 * Parse a spoken product creation or update command into structured product data.
 */
export function parseVoiceProductCommand(transcript: string): ParsedVoiceProduct {
  const rawTranscript = transcript.trim();
  let lower = rawTranscript.toLowerCase();

  // Normalize punctuation & extra spaces
  lower = lower.replace(/[,;:]/g, ' ').replace(/\s+/g, ' ').trim();

  // 1. Detect Action
  let action: 'create' | 'update_price' | 'add_stock' | 'unknown' = 'create';
  if (/\b(update.*price|price.*update|keemat.*badlo|rate.*change|daam.*badlo|price.*to|rate.*to)\b/i.test(lower)) {
    action = 'update_price';
  } else if (/\b(update.*stock|add.*stock|stock.*badhao|stock.*add|quantity.*badhao|matra.*badhao)\b/i.test(lower)) {
    action = 'add_stock';
  } else if (/\b(add|naya.*product|new.*product|product.*add|dalo|daalo|shamil.*karo)\b/i.test(lower)) {
    action = 'create';
  }

  // Dynamically generate number tokens sorted by length descending so longer phrases match first (e.g. forty-five before forty, sixty before six)
  const numTokenPattern = `(?:\\d+(?:\\.\\d+)?|${Object.keys(NUMBER_WORDS).sort((a, b) => b.length - a.length).map(w => w.replace('-', '\\-')).join('|')})`;

  // 2. Extract Selling Price
  let sellingPrice: number | undefined = undefined;

  const priceRegexes = [
    new RegExp(`(?:selling\\s+price|price|rate|keemat|kimat|daam|dam|bhaav|bhav)\\s+(?:is\\s+|to\\s+|hoga\\s+|hai\\s+|rakho\\s+)?(${numTokenPattern})\\s*(?:rupees|rupaye|rupee|rs|inr|₹|\\/|-)?`, 'i'),
    new RegExp(`(${numTokenPattern})\\s*(?:rupees|rupaye|rs|inr|₹)\\s*(?:each|per\\s+[a-z]+|prati\\s+[a-z]+)?`, 'i'),
    /₹\s*(\d+(?:\.\d+)?)/i,
    new RegExp(`(?:to|of)\\s+(${numTokenPattern})\\s*(?:rupees|rupaye|rs)`, 'i')
  ];

  for (const regex of priceRegexes) {
    const m = lower.match(regex);
    if (m && m[1]) {
      const parsed = parseNumber(m[1]);
      if (parsed !== null && parsed > 0) {
        sellingPrice = parsed;
        break;
      }
    }
  }

  // 3. Extract Quantity and Unit
  let stockQty: number | undefined = undefined;
  let unit: string = 'pack';
  let unitExtracted = false;

  const qtyUnitRegexes = [
    new RegExp(`(?:quantity|matra|stock|qty)?\\s*(${numTokenPattern})\\s*(packet|packets|pkt|pkts|pack|packs|pouch|pouches|kg|kilo|kilos|kilogram|kilograms|gm|g|gram|grams|l|ltr|litre|liter|litres|liters|ml|piece|pieces|pc|pcs|unit|units|bottle|bottles|bori|bag|bags)\\b`, 'i'),
    /(\d+(?:\.\d+)?)\s*(kg|kilo|g|gram|l|litre|liter|ml|pack|packet|pc|unit)\b/i
  ];

  for (const regex of qtyUnitRegexes) {
    const m = lower.match(regex);
    if (m && m[1]) {
      const parsedNum = parseNumber(m[1]);
      if (parsedNum !== null && parsedNum > 0) {
        stockQty = parsedNum;
        if (m[2] && UNIT_MAP[m[2].toLowerCase()]) {
          unit = UNIT_MAP[m[2].toLowerCase()];
          unitExtracted = true;
        }
        break;
      }
    }
  }

  // Standalone unit extraction if not found with qty
  if (!unitExtracted) {
    for (const [k, u] of Object.entries(UNIT_MAP)) {
      const unitBoundary = new RegExp(`\\b${k}\\b`, 'i');
      if (unitBoundary.test(lower)) {
        unit = u;
        unitExtracted = true;
        break;
      }
    }
  }

  // Default quantity for product creation is 1 if unspecified but unit or price is given
  if (stockQty === undefined && action === 'create') {
    stockQty = 1;
  }

  // 4. Extract Product Name
  let cleanNameText = rawTranscript;

  const commandStrips = [
    /^(?:naya\s+product\s+add\s+karo|new\s+product\s+add|add\s+new\s+product|add\s+product|add|update|naya\s+samaan|naya\s+item|naya\s+product)\s+/i,
    /\s+(?:add\s+karo|add\s+karna\s+hai|dalo|daalo|shamil\s+karo|save\s+karo|banao|add)$/i,
    /\b(?:selling\s+price|price|rate|keemat|kimat|daam|dam|bhaav|bhav)\s+(?:is\s+|to\s+|hai\s+|rakho\s+)?(?:\d+|[a-z-]+)\s*(?:rupees|rupaye|rs|inr|₹|\/|-)?(?:\s*each|\s*per\s+[a-z]+)?/gi,
    /\b(?:\d+|[a-z-]+)\s*(?:rupees|rupaye|rs|inr|₹)(?:\s*each|\s*per\s+[a-z]+)?/gi,
    /\b(?:quantity|qty|stock|matra)\s+(?:\d+|[a-z-]+)\s*(?:packets?|pkts?|packs?|kg|kilo|kilograms?|grams?|gm|litres?|liters?|ltr|l|ml|pieces?|units?|bottles?|bags?)?/gi,
    new RegExp(`\\b(?:${numTokenPattern})\\s*(?:packets?|pkts?|packs?|kg|kilo|kilograms?|grams?|gm|litres?|liters?|ltr|l|ml|pieces?|units?|bottles?|bags?)\\b`, 'gi'),
    /\b(?:each|per\s+kilogram|per\s+kg|per\s+packet|per\s+pack|prati\s+kilo)\b/gi,
    /\b(?:price\s+to|stock\s+add)\b/gi,
    /\b(?:add\s+karo|naya\s+product|add|karo)\b/gi
  ];

  for (const strip of commandStrips) {
    cleanNameText = cleanNameText.replace(strip, ' ');
  }

  // Clean trailing/leading punctuation and common filler words
  cleanNameText = cleanNameText
    .replace(/[.,!?;:"]/g, ' ')
    .replace(/\b(to|ka|ki|ke|in|for|of|with|and|aur|hai|hoga|bhi|rupees|rupaye|price|rate|stock|quantity|naya|product)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Capitalize clean product name nicely
  let name = cleanNameText.split(' ')
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');

  // If name became empty due to overstripping, fallback to raw tokens
  if (!name && rawTranscript) {
    name = rawTranscript
      .replace(/^(add|update|naya product)/i, '')
      .split(',')[0]
      .trim();
  }

  // 5. Brand Extraction
  let brand: string | undefined = undefined;
  for (const b of KNOWN_BRANDS) {
    const brandRegex = new RegExp(`\\b${b}\\b`, 'i');
    if (brandRegex.test(name) || brandRegex.test(rawTranscript)) {
      brand = b;
      break;
    }
  }

  // 6. Category Inference
  const category = inferCategoryFromName(name || rawTranscript);

  // 7. Format Package Size
  const packSize = stockQty && unit ? `${stockQty} ${unit === 'pack' ? (stockQty > 1 ? 'packets' : 'packet') : unit}` : (unit || '1 pack');

  // 8. Missing Fields Check
  const missingFields: ('name' | 'selling_price' | 'stock_qty' | 'unit')[] = [];
  if (!name || name.length < 2) missingFields.push('name');
  if (sellingPrice === undefined || sellingPrice <= 0) missingFields.push('selling_price');
  if (stockQty === undefined || stockQty <= 0) missingFields.push('stock_qty');

  return {
    action,
    name,
    brand,
    category,
    unit,
    pack_size: packSize,
    selling_price: sellingPrice,
    stock_qty: stockQty,
    mrp: sellingPrice ? Math.round(sellingPrice * 1.15) : undefined,
    cost_price: sellingPrice ? Math.round(sellingPrice * 0.85) : undefined,
    rawTranscript,
    missingFields,
    confidence: missingFields.length === 0 ? 95 : 60
  };
}

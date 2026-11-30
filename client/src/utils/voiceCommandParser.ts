/**
 * LocoGro Reusable Voice Command Parser & Dynamic Inventory Matcher
 * 
 * Supports:
 * - English, Hindi, and Hinglish commands
 * - Single & multi-item speech parsing (e.g. "Do kilo chawal aur ek packet namak add karo")
 * - Hindi and English number words (ek, do, teen, aadha, dedh, one, two, etc.)
 * - Standard units (kg, gram, litre, packet, piece, bottle, etc.)
 * - Rich Indian grocery synonym and phonetics matching (chini -> sugar, namak -> salt, tel -> oil, etc.)
 * - Strict multi-store dynamic product resolution against storeProducts array
 * - Ambiguity detection with multiple candidates for user selection
 * - Actions: 'add' | 'remove' | 'update_qty' | 'clear' | 'show_total'
 */

import type { Product } from '../../../shared/types.ts';

export type VoiceAction = 'add' | 'remove' | 'update_qty' | 'clear' | 'show_total' | 'unknown';

export interface ParsedVoiceItem {
  action: VoiceAction;
  rawClause: string;
  productQuery: string;
  quantity: number;
  unit?: string;
  matchedProduct?: Product;
  candidates: Product[];
  isAmbiguous: boolean;
  isNotFound: boolean;
  isOutOfStock: boolean;
  matchConfidence: number; // 0 to 100
}

export interface VoiceParseResult {
  rawTranscript: string;
  action: VoiceAction;
  isGlobalAction: boolean;
  items: ParsedVoiceItem[];
  feedbackMessage: string;
}

// Hindi & English number normalization
const NUMBER_WORDS: Record<string, number> = {
  // Hindi numbers
  'ek': 1, 'aik': 1, 'ekh': 1,
  'do': 2, 'doh': 2,
  'teen': 3, 'tin': 3,
  'chaar': 4, 'char': 4,
  'paanch': 5, 'panch': 5,
  'chhe': 6, 'che': 6, 'chhah': 6, 'chha': 6,
  'saat': 7, 'sat': 7,
  'aath': 8, 'ath': 8,
  'nau': 9, 'no': 9,
  'das': 10, 'duss': 10,
  'gyarah': 11, 'gyara': 11,
  'barah': 12, 'bara': 12,
  'terah': 13,
  'chaudah': 14,
  'pandrah': 15, 'pandra': 15,
  'solah': 16,
  'satrah': 17,
  'atharah': 18,
  'unnees': 19,
  'bees': 20,
  'pachees': 25, 'pachis': 25,
  'pachaas': 50, 'pachas': 50,
  'aadha': 0.5, 'adha': 0.5, 'aadhe': 0.5,
  'dedh': 1.5, 'derh': 1.5,
  'dhai': 2.5, 'dhaee': 2.5,
  'sawa': 1.25,
  // English words
  'half': 0.5,
  'one': 1,
  'two': 2,
  'three': 3,
  'four': 4,
  'five': 5,
  'six': 6,
  'seven': 7,
  'eight': 8,
  'nine': 9,
  'ten': 10,
  'fifteen': 15,
  'twenty': 20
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

// Grocery synonyms and aliases dictionary
const SYNONYMS: Record<string, string[]> = {
  'sugar': ['sugar', 'chini', 'cheeni', 'shakkar', 'sakkar', 'madhur', 'bura'],
  'atta': ['atta', 'aata', 'flour', 'wheat', 'gehun', 'chakki', 'aashirvaad', 'shudh chakki', 'multigrain'],
  'salt': ['salt', 'namak', 'tata salt', 'iodized salt', 'sendha namak'],
  'oil': ['oil', 'tel', 'refined', 'mustard', 'sunflower', 'sarson', 'soya', 'fortune', 'dhara', 'safola', 'saffola'],
  'rice': ['rice', 'chawal', 'basmati', 'dubar', 'rozzana', 'india gate', 'daawat', 'dawat', 'kolam', 'sona masoori', 'sonamasoori'],
  'dal': ['dal', 'daal', 'toor', 'arhar', 'chana', 'moong', 'urad', 'rajma', 'chhole', 'chole', 'kabuli', 'masoor', 'pulses'],
  'butter': ['butter', 'makhan', 'makkhan', 'amul butter', 'white butter'],
  'milk': ['milk', 'doodh', 'dudh', 'amul milk', 'mother dairy', 'toned'],
  'curd': ['curd', 'dahi'],
  'tea': ['tea', 'chai', 'chaipatti', 'patti', 'tata tea', 'red label', 'taj mahal', 'wagh bakri'],
  'coffee': ['coffee', 'kafi', 'nescafe', 'bru'],
  'soap': ['soap', 'sabun', 'lifebuoy', 'dettol', 'lux', 'dove', 'pears', 'santoor'],
  'detergent': ['detergent', 'surf', 'washing powder', 'surf excel', 'tide', 'ariel', 'ghadi', 'wheel', 'rin'],
  'maggi': ['maggi', 'maggie', 'noodles', 'noodle', 'instant noodles'],
  'biscuit': ['biscuit', 'biscuits', 'parle-g', 'parle g', 'parleg', 'cookies', 'good day', 'marie', 'bourbon', 'monaco', 'krackjack'],
  'ghee': ['ghee', 'ghi', 'desi ghee', 'amul ghee', 'patanjali ghee'],
  'mirch': ['mirch', 'chilli', 'chili', 'lal mirch', 'deggi mirch', 'red chilli'],
  'haldi': ['haldi', 'turmeric', 'turmeric powder'],
  'dhaniya': ['dhaniya', 'coriander', 'coriander powder'],
  'jeera': ['jeera', 'cumin', 'zeera'],
  'paneer': ['paneer', 'cottage cheese', 'amul paneer'],
  'besan': ['besan', 'gram flour'],
  'maida': ['maida', 'all purpose flour', 'refined flour'],
  'suji': ['suji', 'sooji', 'semolina', 'rawa'],
  'poha': ['poha', 'chiwda', 'flattened rice'],
  'namkeen': ['namkeen', 'bhujia', 'sev', 'haldiram', 'bikaji']
};

const STOP_WORDS = new Set([
  'add', 'daalo', 'daal', 'do', 'dedo', 'de', 'chahiye', 'chahiye.', 'karo', 'karo.', 'kar', 'karna',
  'to', 'my', 'cart', 'in', 'bill', 'mein', 'me', 'ko', 'please', 'kripya', 'lagao',
  'mujhe', 'hume', 'humko', 'bhi', 'se', 'ka', 'ki', 'ke', 'lao', 'mangao', 'rakho', 'rakh',
  'from', 'for', 'into', 'with', 'the', 'a', 'an', 'some', 'thoda', 'thodi', 'aur', 'and', 'apne', 'mere', 'meri'
]);

/**
 * Split multi-item spoken sentence into distinct item clauses.
 * Examples:
 * "Add one packet Maggi and two packets Parle-G" -> ["Add one packet Maggi", "two packets Parle-G"]
 * "Do kilo chawal aur ek packet namak add karo" -> ["Do kilo chawal", "ek packet namak add karo"]
 */
export function splitIntoClauses(transcript: string): string[] {
  let cleaned = transcript.trim();
  // Split on conjunctions or punctuation
  cleaned = cleaned.replace(/\s+(aur|and|tatha|saath\s+mein|plus|&)\s+/gi, ' ###SPLIT### ');
  cleaned = cleaned.replace(/,\s*/g, ' ###SPLIT### ');
  return cleaned.split(' ###SPLIT### ').map(s => s.trim()).filter(Boolean);
}

/**
 * Parse an individual clause to extract action, quantity, unit, and product query.
 */
export function parseClause(clauseText: string, defaultAction: VoiceAction = 'add'): {
  action: VoiceAction;
  quantity: number;
  unit?: string;
  productQuery: string;
  rawClause: string;
} {
  const text = clauseText.trim();
  const lowerText = text.toLowerCase();
  let action = defaultAction;

  if (/\b(remove|hatao|hata|hata\s+do|nikaal|nikalo|cancel|delete|mat\s+lo)\b/i.test(lowerText)) {
    action = 'remove';
  } else if (/\b(increase|badhao|kam\s+karo|decrease|update)\b/i.test(lowerText)) {
    action = 'update_qty';
  } else if (/\b(add|chahiye|daalo|daal\s+do|pack\s+karo|le\s+lo|dedo|dena)\b/i.test(lowerText)) {
    action = 'add';
  }

  let qty = 1;
  let unit: string | undefined = undefined;

  // 1. Check numeric digits (e.g., "2 kg", "1.5 l", "500 g", "3")
  const digitMatch = lowerText.match(/\b(\d+(?:\.\d+)?)\s*([a-zA-Z]+)?\b/);
  if (digitMatch) {
    qty = parseFloat(digitMatch[1]);
    const potentialUnit = digitMatch[2]?.toLowerCase();
    if (potentialUnit && UNIT_MAP[potentialUnit]) {
      unit = UNIT_MAP[potentialUnit];
    }
  }

  // 2. Tokenize and check Hindi & English words if unit/qty not fully resolved
  const rawTokens = text.split(/\s+/);
  for (let i = 0; i < rawTokens.length; i++) {
    const cleanT = rawTokens[i].replace(/[.,!?;:"]/g, '').toLowerCase();
    if (!cleanT) continue;

    if (NUMBER_WORDS[cleanT] !== undefined && !digitMatch) {
      qty = NUMBER_WORDS[cleanT];
      // check if immediate next word is a unit
      if (i + 1 < rawTokens.length) {
        const nextClean = rawTokens[i + 1].replace(/[.,!?;:"]/g, '').toLowerCase();
        if (UNIT_MAP[nextClean]) {
          unit = UNIT_MAP[nextClean];
        }
      }
    }

    if (!unit && UNIT_MAP[cleanT]) {
      unit = UNIT_MAP[cleanT];
    }
  }

  // 3. Extract remaining words as clean product query
  const queryTokens = rawTokens.filter(tok => {
    const clean = tok.replace(/[^a-zA-Z0-9-]/g, '').toLowerCase();
    if (!clean) return false;
    if (NUMBER_WORDS[clean] !== undefined) return false;
    if (UNIT_MAP[clean]) return false;
    if (!isNaN(Number(clean))) return false;
    if (STOP_WORDS.has(clean)) return false;
    if (['remove', 'hatao', 'hata', 'nikal', 'nikalo', 'cancel', 'delete', 'increase', 'badhao', 'kam'].includes(clean)) return false;
    return true;
  });

  const productQuery = queryTokens.join(' ').replace(/[.,!?;:"]/g, '').trim();

  return {
    action,
    quantity: Math.max(0.1, qty),
    unit,
    productQuery,
    rawClause: clauseText
  };
}

/**
 * Match an extracted product query dynamically against store products.
 * Returns best matched product, candidate list, ambiguity status, and stock status.
 */
export function matchProductAgainstStore(
  query: string,
  unit: string | undefined,
  quantity: number,
  storeProducts: Product[]
): {
  matchedProduct?: Product;
  candidates: Product[];
  isAmbiguous: boolean;
  isNotFound: boolean;
  isOutOfStock: boolean;
  matchConfidence: number;
} {
  if (!query.trim() || !storeProducts || storeProducts.length === 0) {
    return {
      candidates: [],
      isAmbiguous: false,
      isNotFound: true,
      isOutOfStock: false,
      matchConfidence: 0
    };
  }

  const cleanQuery = query.toLowerCase().trim();
  const queryTokens = cleanQuery.split(/\s+/).filter(Boolean);

  // Identify applicable synonym groups
  const matchingSynonymGroups: string[][] = [];
  for (const synList of Object.values(SYNONYMS)) {
    const matchesSynonym = synList.some(s => 
      cleanQuery.includes(s) || s.includes(cleanQuery) || queryTokens.includes(s)
    );
    if (matchesSynonym) {
      matchingSynonymGroups.push(synList);
    }
  }

  // Score each product in the current store
  const scored = storeProducts.map(prod => {
    let score = 0;
    const prodName = prod.name.toLowerCase();
    const prodCategory = (prod.category || '').toLowerCase();
    const prodTokens = prodName.split(/\s+/);

    // Exact or direct match
    if (prodName === cleanQuery) {
      score += 100;
    } else if (prodName.includes(cleanQuery)) {
      score += 65;
    } else if (cleanQuery.includes(prodName)) {
      score += 55;
    }

    // Token overlap
    for (const qt of queryTokens) {
      if (prodTokens.some(pt => pt.includes(qt) || qt.includes(pt))) {
        score += 25;
      }
    }

    // Synonym group match
    for (const synList of matchingSynonymGroups) {
      if (synList.some(syn => prodName.includes(syn) || prodCategory.includes(syn))) {
        score += 40;
      }
    }

    // Unit / Pack size bonus
    if (unit && prod.pack_size) {
      const ps = prod.pack_size.toLowerCase();
      if (ps.includes(unit)) score += 10;
      if (quantity && (ps.includes(`${quantity}${unit}`) || ps.includes(`${quantity} ${unit}`))) {
        score += 20;
      }
    }

    return { product: prod, score };
  });

  // Filter candidates with sufficient score
  scored.sort((a, b) => b.score - a.score);
  const candidates = scored.filter(s => s.score >= 35).slice(0, 4);

  if (candidates.length === 0) {
    return {
      candidates: [],
      isAmbiguous: false,
      isNotFound: true,
      isOutOfStock: false,
      matchConfidence: 0
    };
  }

  const top = candidates[0];
  const second = candidates[1];

  // Ambiguity: If second product is also a viable match and score difference is within 25 points
  const isAmbiguous = Boolean(second && second.score >= 35 && (top.score - second.score <= 25));
  const matchedProduct = top.product;
  const isOutOfStock = matchedProduct.stock_qty <= 0;

  return {
    matchedProduct,
    candidates: candidates.map(c => c.product),
    isAmbiguous,
    isNotFound: false,
    isOutOfStock,
    matchConfidence: Math.min(100, top.score)
  };
}

/**
 * Main parser entry point: Parses user speech and resolves commands dynamically
 * against the provided store's active inventory.
 */
export function parseVoiceCommand(transcript: string, storeProducts: Product[]): VoiceParseResult {
  const trimmed = transcript.trim();
  const lower = trimmed.toLowerCase();

  // 1. Detect Global Commands
  if (/\b(clear\s+bill|clear\s+cart|sab\s+hatao|sab\s+clear|naya\s+bill|khali\s+karo)\b/i.test(lower)) {
    return {
      rawTranscript: trimmed,
      action: 'clear',
      isGlobalAction: true,
      items: [],
      feedbackMessage: 'Cleared all items from bill / cart.'
    };
  }

  if (/\b(show\s+total|cart\s+total|total\s+kitna|bill\s+kitna|kitne\s+paise|total\s+batao|what\s+is\s+the\s+total)\b/i.test(lower)) {
    return {
      rawTranscript: trimmed,
      action: 'show_total',
      isGlobalAction: true,
      items: [],
      feedbackMessage: 'Showing cart total.'
    };
  }

  // 2. Multi-item Clause Splitting
  const clauses = splitIntoClauses(trimmed);
  const globalAction: VoiceAction = /\b(remove|hatao|cancel|delete)\b/i.test(lower) ? 'remove' : 'add';

  const items: ParsedVoiceItem[] = [];

  for (const clause of clauses) {
    const parsed = parseClause(clause, globalAction);
    if (!parsed.productQuery) continue;

    const match = matchProductAgainstStore(
      parsed.productQuery,
      parsed.unit,
      parsed.quantity,
      storeProducts
    );

    items.push({
      action: parsed.action,
      rawClause: parsed.rawClause,
      productQuery: parsed.productQuery,
      quantity: parsed.quantity,
      unit: parsed.unit,
      matchedProduct: match.matchedProduct,
      candidates: match.candidates,
      isAmbiguous: match.isAmbiguous,
      isNotFound: match.isNotFound,
      isOutOfStock: match.isOutOfStock,
      matchConfidence: match.matchConfidence
    });
  }

  // Construct feedback message
  let feedbackMessage = '';
  if (items.length === 0) {
    feedbackMessage = `Could not extract grocery products from "${trimmed}". Please mention product name and quantity.`;
  } else {
    const itemNames = items
      .map(it => it.matchedProduct ? `${it.quantity}${it.unit || ''} ${it.matchedProduct.name}` : `"${it.productQuery}" (not found)`)
      .join(', ');
    feedbackMessage = `Recognized: ${itemNames}`;
  }

  return {
    rawTranscript: trimmed,
    action: items.length > 0 ? items[0].action : 'unknown',
    isGlobalAction: false,
    items,
    feedbackMessage
  };
}

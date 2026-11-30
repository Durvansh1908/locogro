// Comprehensive Test Suite for Voice Command Parser
import { readFileSync } from 'fs';

const HINDI_NUM_WORDS = {
  'ek': 1, 'do': 2, 'teen': 3, 'chaar': 4, 'char': 4, 'paanch': 5, 'panch': 5,
  'chhe': 6, 'che': 6, 'chhah': 6, 'saat': 7, 'aath': 8, 'nau': 9, 'das': 10,
  'gyarah': 11, 'barah': 12, 'pandrah': 15, 'bees': 20, 'pachees': 25,
  'aadha': 0.5, 'adha': 0.5, 'dedh': 1.5, 'dhai': 2.5, 'sawa': 1.25,
  'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6,
  'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10, 'fifteen': 15, 'twenty': 20, 'half': 0.5
};

const UNIT_MAP = {
  'kg': 'kg', 'kilo': 'kg', 'kilos': 'kg', 'kilogram': 'kg', 'kilograms': 'kg',
  'gm': 'g', 'g': 'g', 'gram': 'g', 'grams': 'g',
  'l': 'l', 'ltr': 'l', 'litre': 'l', 'liter': 'l', 'litres': 'l', 'liters': 'l',
  'ml': 'ml', 'millilitre': 'ml', 'milliliter': 'ml',
  'packet': 'pack', 'packets': 'pack', 'pkt': 'pack', 'pkts': 'pack', 'pack': 'pack', 'packs': 'pack', 'pouch': 'pack', 'pouches': 'pack',
  'piece': 'unit', 'pieces': 'unit', 'pc': 'unit', 'pcs': 'unit', 'unit': 'unit', 'units': 'unit',
  'bottle': 'bottle', 'bottles': 'bottle',
  'dabba': 'pack', 'tin': 'pack', 'can': 'pack', 'box': 'pack', 'boxes': 'pack',
  'bori': 'pack', 'sack': 'pack', 'bag': 'pack', 'bags': 'pack'
};

const SYNONYMS = {
  'sugar': ['sugar', 'chini', 'cheeni', 'shakkar', 'sakkar', 'madhur'],
  'atta': ['atta', 'aata', 'flour', 'wheat', 'gehun', 'chakki', 'aashirvaad'],
  'salt': ['salt', 'namak', 'tata salt'],
  'oil': ['oil', 'tel', 'refined', 'mustard', 'sunflower', 'sarson', 'soya', 'fortune'],
  'rice': ['rice', 'chawal', 'basmati', 'dubar', 'rozzana', 'india gate'],
  'dal': ['dal', 'daal', 'toor', 'arhar', 'chana', 'moong', 'urad', 'rajma', 'chhole', 'chole', 'kabuli'],
  'butter': ['butter', 'makhan', 'makkhan', 'amul'],
  'milk': ['milk', 'doodh', 'dudh', 'amul milk'],
  'curd': ['curd', 'dahi'],
  'tea': ['tea', 'chai', 'chaipatti', 'patti', 'tata tea', 'red label'],
  'coffee': ['coffee', 'kafi', 'nescafe', 'bru'],
  'soap': ['soap', 'sabun', 'lifebuoy', 'dettol', 'lux', 'dove'],
  'detergent': ['detergent', 'surf', 'washing powder', 'surf excel', 'tide', 'ariel', 'ghadi'],
  'maggi': ['maggi', 'maggie', 'noodles', 'noodle'],
  'biscuit': ['biscuit', 'biscuits', 'parle-g', 'parle g', 'parleg', 'cookies', 'good day', 'marie'],
  'ghee': ['ghee', 'ghi', 'desi ghee'],
  'mirch': ['mirch', 'chilli', 'chili', 'lal mirch'],
  'haldi': ['haldi', 'turmeric'],
  'paneer': ['paneer', 'cottage cheese'],
  'besan': ['besan', 'gram flour']
};

const STOP_WORDS = new Set([
  'add', 'daalo', 'daal', 'do', 'dedo', 'de', 'chahiye', 'karo', 'kar', 'karna',
  'to', 'my', 'cart', 'in', 'bill', 'mein', 'ko', 'please', 'kripya', 'lagao',
  'mujhe', 'hume', 'humko', 'bhi', 'se', 'ka', 'ki', 'ke', 'lao', 'mangao', 'rakho', 'rakh',
  'the', 'a', 'an', 'some', 'thoda', 'thodi', 'aur'
]);

function splitIntoClauses(transcript) {
  let cleaned = transcript.toLowerCase().trim();
  // Replace conjunctions and punctuation with delimiter
  cleaned = cleaned.replace(/\s+(aur|and|tatha|saath\s+mein|plus|&)\s+/gi, ' ###SPLIT### ');
  cleaned = cleaned.replace(/,\s*/g, ' ###SPLIT### ');
  return cleaned.split(' ###SPLIT### ').map(s => s.trim()).filter(Boolean);
}

function parseClause(clauseText, globalAction = 'add') {
  let text = clauseText.toLowerCase().trim();
  let action = globalAction;

  if (/\b(remove|hatao|hata|hata\s+do|nikaal|nikalo|cancel|delete)\b/.test(text)) {
    action = 'remove';
  } else if (/\b(increase|badhao|kam\s+karo|decrease|update)\b/.test(text)) {
    action = 'update_qty';
  } else if (/\b(add|chahiye|daalo|daal\s+do|pack\s+karo|le\s+lo|dedo)\b/.test(text)) {
    action = 'add';
  }

  // Detect quantity & unit
  let qty = 1;
  let unit = undefined;

  // Check digit patterns like "2 kg", "2.5 l", "500g", "1"
  const digitMatch = text.match(/(\d+(?:\.\d+)?)\s*([a-zA-Z]+)?/);
  if (digitMatch) {
    qty = parseFloat(digitMatch[1]);
    const potentialUnit = digitMatch[2]?.toLowerCase();
    if (potentialUnit && UNIT_MAP[potentialUnit]) {
      unit = UNIT_MAP[potentialUnit];
    }
  }

  // Check word numbers if qty is still default 1 and Hindi/English number word is present
  const tokens = text.split(/\s+/);
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i].replace(/[.,]/g, '');
    if (HINDI_NUM_WORDS[t] !== undefined) {
      qty = HINDI_NUM_WORDS[t];
      // check if next token is unit
      if (i + 1 < tokens.length) {
        const nextT = tokens[i + 1].replace(/[.,]/g, '');
        if (UNIT_MAP[nextT]) {
          unit = UNIT_MAP[nextT];
        }
      }
      break;
    }
    if (UNIT_MAP[t]) {
      unit = UNIT_MAP[t];
    }
  }

  // Extract cleaned product query: filter out numbers, units, stop words, action words
  const productTokens = tokens.filter(tok => {
    const cleanTok = tok.replace(/[^a-zA-Z0-9-]/g, '').toLowerCase();
    if (!cleanTok) return false;
    if (HINDI_NUM_WORDS[cleanTok] !== undefined) return false;
    if (UNIT_MAP[cleanTok]) return false;
    if (!isNaN(Number(cleanTok))) return false;
    if (STOP_WORDS.has(cleanTok)) return false;
    if (['remove', 'hatao', 'hata', 'nikal', 'nikalo', 'cancel', 'delete', 'increase', 'badhao', 'kam'].includes(cleanTok)) return false;
    return true;
  });

  const productQuery = productTokens.join(' ');
  return { action, quantity: qty, unit, productQuery, raw: clauseText };
}

function matchProduct(query, unit, qty, storeProducts) {
  if (!query.trim()) return null;
  const cleanQuery = query.toLowerCase().trim();
  const queryTokens = cleanQuery.split(/\s+/).filter(Boolean);

  // Find synonym groups that match query
  const matchingSynonymGroups = [];
  for (const [groupName, synList] of Object.entries(SYNONYMS)) {
    if (synList.some(s => cleanQuery.includes(s) || s.includes(cleanQuery) || queryTokens.includes(s))) {
      matchingSynonymGroups.push({ groupName, synList });
    }
  }

  const scored = storeProducts.map(prod => {
    let score = 0;
    const prodName = prod.name.toLowerCase();
    const prodCategory = (prod.category || '').toLowerCase();
    const prodTokens = prodName.split(/\s+/);

    // 1. Exact or whole name match
    if (prodName === cleanQuery) score += 100;
    else if (prodName.includes(cleanQuery)) score += 60;
    else if (cleanQuery.includes(prodName)) score += 50;

    // 2. Token overlap
    for (const qt of queryTokens) {
      if (prodTokens.some(pt => pt.includes(qt) || qt.includes(pt))) {
        score += 25;
      }
    }

    // 3. Synonym matching
    for (const { synList } of matchingSynonymGroups) {
      if (synList.some(syn => prodName.includes(syn) || prodCategory.includes(syn))) {
        score += 40;
      }
    }

    // 4. Unit / Pack Size bonus
    if (unit && prod.pack_size) {
      const ps = prod.pack_size.toLowerCase();
      if (ps.includes(unit)) score += 10;
      if (qty && ps.includes(`${qty}${unit}`)) score += 15;
    }

    return { product: prod, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const candidates = scored.filter(s => s.score >= 35).slice(0, 4);

  if (candidates.length === 0) {
    return { isNotFound: true, matchConfidence: 0 };
  }

  const top = candidates[0];
  const second = candidates[1];

  // Ambiguous if second candidate is also strong and close
  const isAmbiguous = second && second.score >= 35 && (top.score - second.score <= 15);

  return {
    matchedProduct: isAmbiguous ? top.product : top.product,
    candidates: candidates.map(c => c.product),
    isAmbiguous,
    isNotFound: false,
    matchConfidence: Math.min(100, top.score)
  };
}

// Sample store inventory
const sampleInventory = [
  { sku_id: 'SKU-1', name: 'Loose S-30 Crystal Sugar', category: 'Spices & Essentials', pack_size: '1kg', selling_price: 44, stock_qty: 50 },
  { sku_id: 'SKU-2', name: 'Tata Iodized Salt (1kg)', category: 'Spices & Essentials', pack_size: '1kg', selling_price: 26, stock_qty: 48 },
  { sku_id: 'SKU-3', name: 'Loose Chakki Atta', category: 'Atta & Grains', pack_size: '1kg', selling_price: 40, stock_qty: 50 },
  { sku_id: 'SKU-4', name: 'Aashirvaad Shudh Chakki Atta (10kg)', category: 'Atta & Grains', pack_size: '10kg', selling_price: 410, stock_qty: 10 },
  { sku_id: 'SKU-5', name: 'Amul Butter 500g', category: 'Dairy', pack_size: '500g', selling_price: 275, stock_qty: 15 },
  { sku_id: 'SKU-6', name: 'Maggi 2-Minute Noodles (70g)', category: 'Packaged Snacks', pack_size: '70g', selling_price: 14, stock_qty: 100 },
  { sku_id: 'SKU-7', name: 'Parle-G Glucose Biscuits (250g)', category: 'Packaged Snacks', pack_size: '250g', selling_price: 30, stock_qty: 60 },
  { sku_id: 'SKU-8', name: 'Basmati Rice Dubar (Loose)', category: 'Atta & Grains', pack_size: '1kg', selling_price: 85, stock_qty: 40 },
  { sku_id: 'SKU-9', name: 'Fortune Soya Refined Oil (1L Pouch)', category: 'Oils & Ghee', pack_size: '1L', selling_price: 130, stock_qty: 24 }
];

console.log('=== TEST 1: "Add 2 kg sugar." ===');
const c1 = parseClause('Add 2 kg sugar.');
console.log(c1);
console.log(matchProduct(c1.productQuery, c1.unit, c1.quantity, sampleInventory));

console.log('\n=== TEST 2: "Ek kilo atta add karo." ===');
const c2 = parseClause('Ek kilo atta add karo.');
console.log(c2);
console.log(matchProduct(c2.productQuery, c2.unit, c2.quantity, sampleInventory));

console.log('\n=== TEST 3: "Add one packet Maggi and two packets Parle-G." ===');
const split3 = splitIntoClauses('Add one packet Maggi and two packets Parle-G.');
split3.forEach(c => {
  const p = parseClause(c, 'add');
  console.log(p);
  console.log(matchProduct(p.productQuery, p.unit, p.quantity, sampleInventory));
});

console.log('\n=== TEST 4: "Do kilo chawal aur ek packet namak add karo." ===');
const split4 = splitIntoClauses('Do kilo chawal aur ek packet namak add karo.');
split4.forEach(c => {
  const p = parseClause(c, 'add');
  console.log(p);
  console.log(matchProduct(p.productQuery, p.unit, p.quantity, sampleInventory));
});

console.log('\n=== TEST 5: "Mujhe do packet Maggi chahiye." ===');
const c5 = parseClause('Mujhe do packet Maggi chahiye.');
console.log(c5);
console.log(matchProduct(c5.productQuery, c5.unit, c5.quantity, sampleInventory));

console.log('\n=== TEST 6: "Remove sugar from my cart." ===');
const c6 = parseClause('Remove sugar from my cart.');
console.log(c6);
console.log(matchProduct(c6.productQuery, c6.unit, c6.quantity, sampleInventory));

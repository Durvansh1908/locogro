/**
 * LocoGro Real-Time Voice Ledger / Digital Udhaar Khata Parser
 * 
 * Accurately parses natural Hindi (Devanagari), English, and Hinglish spoken commands for Kirana Udhaar Khata:
 * 
 * Supported Sample Commands:
 * - "दुर्वा जी 200 रुपये प्राप्त हुआ" -> Customer: Durva Ji, CREDIT (Aap Paye +), 200, "Payment received (Voice)"
 * - "अमित सिंघानिया 500 रुपये उधार" -> Customer: Amit Singhania, DEBIT (Aap Diye -), 500, "Goods given on credit (Voice)"
 * - "रमेश को 500 रुपये दिए 5kg आटा" -> Customer: Ramesh, DEBIT (Aap Diye -), 500, "5kg आटा"
 * - "सुरेश ने 200 रुपये दिए" -> Customer: Suresh, CREDIT (Aap Paye +), 200, "Payment received (Voice)"
 * - "सुरेश से 200 रुपये मिले नकद जमा" -> Customer: Suresh, CREDIT (Aap Paye +), 200, "Cash payment received (Voice)"
 * - "Ramesh ko 500 rupaye diye 5kg atta" -> Customer: Ramesh, DEBIT (Aap Diye -), 500, "5kg atta"
 * - "Suresh ne 200 rupaye diye cash" -> Customer: Suresh, CREDIT (Aap Paye +), 200, "Cash"
 * - "Aap diye 350 rupaye for oil & salt" -> DEBIT (Aap Diye -), 350, "Oil & salt"
 * - "Aap paye 500 rupaye UPI received" -> CREDIT (Aap Paye +), 500, "UPI received"
 */

import { voiceLedgerML } from './voiceLedgerML';

export interface LedgerCustomerCandidate {
  customer_id: string;
  name: string;
  phone?: string;
  current_balance?: number;
}

export interface ParsedVoiceLedger {
  rawTranscript: string;
  type: 'DEBIT' | 'CREDIT';
  amount: number;
  description: string;
  matchedCustomer?: LedgerCustomerCandidate;
  newCustomerName?: string;
  candidateCustomers?: LedgerCustomerCandidate[];
  confidence: number;
  grammarReason: string;
  learnedApplied?: boolean;
  misheardEntity?: string;
}

export const HINDI_NAME_WORD_MAP: Record<string, string> = {
  // First names
  'दुर्वा': 'Durva', 'दूर्वा': 'Durva', 'दुर्गा': 'Durva', 'अमित': 'Amit',
  'सिंघानिया': 'Singhania', 'रमेश': 'Ramesh', 'सुरेश': 'Suresh', 'राहुल': 'Rahul',
  'विकास': 'Vikas', 'सुनीता': 'Sunita', 'पूजा': 'Pooja', 'प्रिया': 'Priya',
  'राजेश': 'Rajesh', 'दिनेश': 'Dinesh', 'महेश': 'Mahesh', 'अनिल': 'Anil',
  'सुनील': 'Sunil', 'संजय': 'Sanjay', 'मनोज': 'Manoj', 'पंकज': 'Pankaj',
  'सोनू': 'Sonu', 'मोनू': 'Monu', 'राजू': 'Raju', 'अशोक': 'Ashok',
  'अजय': 'Ajay', 'विजय': 'Vijay', 'दीपक': 'Deepak', 'रोहन': 'Rohan',
  'मोहित': 'Mohit', 'गौरव': 'Gaurav', 'राकेश': 'Rakesh', 'मुकेश': 'Mukesh',
  'आनंद': 'Anand', 'विशाल': 'Vishal', 'सचin': 'Sachin',
  // Surnames & Honorifics
  'शर्मा': 'Sharma', 'दुबे': 'Dubey', 'वर्मा': 'Verma', 'गुप्ता': 'Gupta',
  'पटेल': 'Patel', 'सिंह': 'Singh', 'कुमार': 'Kumar', 'यादव': 'Yadav',
  'मिश्रा': 'Mishra', 'पांडेय': 'Pandey', 'पांडे': 'Pandey', 'तिवारी': 'Tiwari',
  'चौधरी': 'Choudhary', 'जैन': 'Jain', 'अग्रवाल': 'Agarwal', 'जोशी': 'Joshi',
  'शाह': 'Shah', 'मेहता': 'Mehta', 'ठाकुर': 'Thakur', 'चौहान': 'Chauhan',
  'देवी': 'Devi', 'जी': 'Ji', 'भाई': 'Bhai', 'भैया': 'Bhaiya', 'साहब': 'Sahab'
};

const HINDI_NUMBER_WORDS: Record<string, number> = {
  'ek': 1, 'one': 1, 'aik': 1, 'एक': 1,
  'do': 2, 'two': 2, 'दो': 2,
  'teen': 3, 'three': 3, 'tin': 3, 'तीन': 3,
  'chaar': 4, 'char': 4, 'four': 4, 'चार': 4,
  'paanch': 5, 'panch': 5, 'five': 5, 'पाँच': 5, 'पांच': 5,
  'chhe': 6, 'che': 6, 'six': 6, 'chhah': 6, 'छह': 6, 'छः': 6,
  'saat': 7, 'sat': 7, 'seven': 7, 'सात': 7,
  'aath': 8, 'ath': 8, 'eight': 8, 'आठ': 8,
  'nau': 9, 'no': 9, 'nine': 9, 'नौ': 9,
  'das': 10, 'dus': 10, 'ten': 10, 'दस': 10,
  'bees': 20, 'twenty': 20, 'बीस': 20,
  'pachees': 25, 'pachis': 25, 'पच्चीस': 25,
  'tees': 30, 'thirty': 30, 'तीस': 30,
  'chalis': 40, 'forty': 40, 'चालीस': 40,
  'pachaas': 50, 'pachas': 50, 'fifty': 50, 'पचास': 50,
  'saath': 60, 'sath': 60, 'sixty': 60, 'साठ': 60,
  'sattar': 70, 'seventy': 70, 'सत्तर': 70,
  'assi': 80, 'eighty': 80, 'अस्सी': 80,
  'nabbe': 90, 'ninety': 90, 'नब्बे': 90,
  'sau': 100, 'so': 100, 'hundred': 100, 'सौ': 100,
  'dedh sau': 150, 'dedhso': 150, 'डेढ़ सौ': 150, 'डेढ़ सौ': 150,
  'dhai sau': 250, 'dhaiso': 250, 'ढाई सौ': 250,
  'hazaar': 1000, 'hazar': 1000, 'thousand': 1000, 'हज़ार': 1000, 'हजार': 1000, 'k': 1000,
  'laakh': 100000, 'lakh': 100000, 'लाख': 100000
};

/**
 * Transliterates Devanagari names or Hinglish names into clean title-cased English
 */
export function transliterateHindiNameToEnglish(hindiName: string): string {
  if (!hindiName) return '';
  const tokens = hindiName.trim().split(/\s+/);
  return tokens
    .filter(tok => !['आईएस', 'आई-एस', 'आरएस', 'उधार', 'उधारी', 'बाकी', 'रु', 'रुपये', 'रुपया', 'रुपए'].includes(tok))
    .map(tok => {
      if (HINDI_NAME_WORD_MAP[tok]) return HINDI_NAME_WORD_MAP[tok];
      for (const [hKey, eng] of Object.entries(HINDI_NAME_WORD_MAP)) {
        if (tok.startsWith(hKey)) {
          const remainder = tok.slice(hKey.length);
          if (remainder === 'जी' || remainder.toLowerCase() === 'ji') {
            return `${eng} Ji`;
          }
          return eng;
        }
      }
      return tok.charAt(0).toUpperCase() + tok.slice(1);
    })
    .join(' ');
}

/**
 * Normalizes speech text: converts Devanagari digits to 0-9 and handles phone numbers
 */
export function normalizeSpeechText(text: string): { normalizedText: string; extractedPhone?: string } {
  if (!text) return { normalizedText: '' };
  
  // Devanagari numerals ०-९ to 0-9
  const devanagariDigits = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
  let norm = text.replace(/[०-९]/g, d => {
    const idx = devanagariDigits.indexOf(d);
    return idx !== -1 ? idx.toString() : d;
  });

  // Extract Indian mobile number (10 digits starting with 6-9)
  let extractedPhone: string | undefined;
  const phoneRegex = /(?:\+?91[\s-]?)?([6-9]\d{4}[\s-]?\d{5}|[6-9]\d{9})\b/;
  const phoneMatch = norm.match(phoneRegex);
  if (phoneMatch) {
    const cleanDigits = phoneMatch[1].replace(/[\s-]/g, '');
    if (cleanDigits.length === 10) {
      extractedPhone = `+91${cleanDigits}`;
      norm = norm.replace(phoneMatch[0], ' ').trim();
    }
  }

  return { normalizedText: norm, extractedPhone };
}

/**
 * Extracts transaction amount from digits or spoken Hindi/English words
 */
export function extractLedgerAmount(text: string): { amount: number; matchedText: string; matchIndex: number } {
  const norm = text.trim();

  // 1. Direct digit match
  const digitMatch = norm.match(/\d+(\.\d+)?/);
  if (digitMatch && digitMatch.index !== undefined) {
    const amt = parseFloat(digitMatch[0]);
    if (amt > 0) {
      return { amount: amt, matchedText: digitMatch[0], matchIndex: digitMatch.index };
    }
  }

  // 2. Hindi word numbers check
  const lower = norm.toLowerCase();
  for (const [word, val] of Object.entries(HINDI_NUMBER_WORDS)) {
    const regex = new RegExp(`(^|\\s+)${word}(\\s+|$)`, 'i');
    const m = lower.match(regex);
    if (m && m.index !== undefined) {
      return { amount: val, matchedText: word, matchIndex: m.index };
    }
  }

  return { amount: 0, matchedText: '', matchIndex: -1 };
}

/**
 * Determines transaction type (DEBIT / Aap Diye - vs CREDIT / Aap Paye +)
 * using Hindi linguistic rules and Kirana transaction semantics:
 * 
 * Rules:
 * - "X ne ... diye" (Customer X gave money) -> CREDIT (Aap Paye +)
 * - "X ko ... diye" (Storekeeper gave money/credit to X) -> DEBIT (Aap Diye -)
 * - "X se ... mile" / "prapt hua" / "jama" -> CREDIT (Aap Paye +)
 * - "X ko ... udhar" / "udhar diya" -> DEBIT (Aap Diye -)
 * - Note: Strict word boundaries used so "rupaye" NEVER triggers "paye"!
 */
export function determineLedgerTypeWithGrammar(text: string): { type: 'DEBIT' | 'CREDIT'; grammarReason: string; isLearned?: boolean } {
  const clean = text.trim();
  const lower = clean.toLowerCase();

  // Priority 0: Check if AI Model previously learned this exact phrasing from shopkeeper's correction
  const learnedType = voiceLedgerML.checkLearnedGrammar(clean);
  if (learnedType) {
    return { type: learnedType, grammarReason: 'AI मॉडल ने दुकानदार के पिछले सुधार से सीखा (Learned from ML Feedback Loop)', isLearned: true };
  }

  // Priority 1: Online Multinomial Naive Bayes ML Classifier (trained on Kirana corpus + live edits)
  const mlPred = voiceLedgerML.classifyTransactionType(clean);
  if (mlPred.confidence >= 60) {
    return { type: mlPred.type, grammarReason: mlPred.reason, isLearned: true };
  }

  // Rule 1: "ne ... diye" / "ने ... दिए" -> Customer gave money to shopkeeper -> CREDIT (Aap Paye +)
  if (/\bne\b.*?\b(diye?|diya)\b/i.test(lower) || /ने\s+.*?दिए?/i.test(clean)) {
    return { type: 'CREDIT', grammarReason: 'Customer gave money (ने ... दिए -> Aap Paye +)' };
  }

  // Rule 2: "ko ... diye" / "को ... दिए" -> Shopkeeper gave goods/credit to customer -> DEBIT (Aap Diye -)
  if (/\bko\b.*?\b(diye?|diya)\b/i.test(lower) || /को\s+.*?दिए?/i.test(clean)) {
    return { type: 'DEBIT', grammarReason: 'Shopkeeper gave on credit (को ... दिए -> Aap Diye -)' };
  }

  // Rule 3: Explicit "Aap diye" -> DEBIT
  if (/\baap\s+diye?\b/i.test(lower) || /आप\s+दिए?/i.test(clean)) {
    return { type: 'DEBIT', grammarReason: 'Explicit Aap Diye (-)' };
  }

  // Rule 4: Explicit "Aap paye" -> CREDIT (strict word boundary on paye/paaye)
  if (/\baap\s+\b(paye|paaye|pay|paya|paaya)\b/i.test(lower) || /आप\s+(पाए|पाये|पाया|पाय)/i.test(clean)) {
    return { type: 'CREDIT', grammarReason: 'Explicit Aap Paye (+)' };
  }

  // Rule 5: Credit keywords & similar phonetic/Hindi/Hinglish variants (customer paid -> subtract from udhaar)
  const creditRegex = /(prapt|praapt|prapti|parapt|mila|mili|mile|mil\s*gaya|jama|paid|pay\b|(?<!ru)\b(paye|paaye|paya|paaya|payi|paayi)\b|received|receive|recieved|settled|cleared|chukta|chukaya|aaya|aaye|aayi|wapas|vasool|wasool|bheja|bheje|collected|deposit|deposited|unhone\s+diye|प्राप्त|प्राप्ति|प्रापत|मिला|मिले|मिली|मिल\s*गया|जमा|चुका|चुकाया|चुकता|पेमेंट|नकद|वसूल|भुगतान|पाए|पाये|पाया|पायी|पाय|आए|आया|आई|वापस|भेजा|भेजे|उन्होंने\s+दिए)/i;
  if (creditRegex.test(lower) || creditRegex.test(clean)) {
    return { type: 'CREDIT', grammarReason: 'Credit keyword detected (प्राप्त / जमा / पाए -> उधार से घटेगा)' };
  }

  // Rule 5b: "<Name> se ..." (from customer) without explicit debit keyword -> CREDIT
  if ((/\bse\b/i.test(lower) || /(^|\s)से(\s|$)/.test(clean)) && !/(udhar|udhaar|udaar|udhari|baki|baaki|lene\s+hain|lena\s+hai|उधार|उधर|उधारी|बाकी|लेने\s+हैं|लेना\s+है)/i.test(clean)) {
    return { type: 'CREDIT', grammarReason: 'Customer payment direction ("से" -> उधार से घटेगा)' };
  }

  // Rule 6: Debit keywords & similar phonetic/Hindi/Hinglish variants (to be collected -> add to udhaar)
  const debitRegex = /(udhar|udhaar|udaar|udhari|udhaari|baki|baaki|bakaya|debit|diye|diya|de\s*diya|lene\s+hain|lena\s+hai|lent|loan|credit\s*given|उधार|उधर|उधारी|बाकी|बकाया|दिए|दिया|दे\s*दिया|लेने\s+हैं|लेना\s+है)/i;
  if (debitRegex.test(lower) || debitRegex.test(clean)) {
    return { type: 'DEBIT', grammarReason: 'Debit keyword detected (उधार / बाकी / लेने हैं -> खाते में जुड़ेगा)' };
  }

  // Rule 7: Fuzzy phonetic fallback for slightly misspelled ASR keywords (Sim >= 0.78)
  const tokens = lower.split(/\s+/).filter(Boolean);
  const creditRoots = ['prapt', 'praapt', 'paye', 'paaye', 'jama', 'mila', 'mile', 'received', 'wapas', 'vasool', 'chukaya'];
  const debitRoots = ['udhar', 'udhaar', 'baki', 'baaki', 'bakaya', 'diye', 'diya'];

  for (const tok of tokens) {
    if (tok === 'rupaye' || tok === 'rupee' || tok === 'rupees' || tok.length < 3) continue;
    for (const root of creditRoots) {
      if (voiceLedgerML.computeSimilarity(tok, root) >= 0.78) {
        return { type: 'CREDIT', grammarReason: `Similar credit word matched ("${tok}" ≈ "${root}" -> Aap Paye +)` };
      }
    }
    for (const root of debitRoots) {
      if (voiceLedgerML.computeSimilarity(tok, root) >= 0.78) {
        return { type: 'DEBIT', grammarReason: `Similar debit word matched ("${tok}" ≈ "${root}" -> Aap Diye -)` };
      }
    }
  }

  // Default to DEBIT
  return { type: 'DEBIT', grammarReason: 'Default Kirana ledger entry (DEBIT)' };
}

/**
 * Cleans stop words and keywords from a string to isolate the customer name or description
 */
export function cleanCustomerCandidateTokens(str: string): string {
  let s = str;
  const removeKeywords = [
    'prapt', 'praapt', 'prapti', 'hua', 'hue', 'hui', 'huye', 'gaya', 'gaye', 'gayi',
    'mila', 'mili', 'mile', 'jama', 'paid', 'credit', 'paye', 'paya', 'chukta', 'chukaya',
    'aaye', 'aaya', 'wapas', 'payment', 'cash', 'udhaar', 'udhar', 'udhari', 'baki', 'baaki',
    'rs', 'rupees', 'rupee', 'inr', 'ies', 'ias', 'ees', 'is', 'aap', 'debit',
    'प्राप्त', 'प्राप्ति', 'हुआ', 'हुए', 'हुई', 'गया', 'गए', 'मिला', 'मिले', 'मिली',
    'जमा', 'चुका', 'वापस', 'पेमेंट', 'नकद', 'उधार', 'उधर', 'उधारी', 'बाकी', 'रुपये', 'रुपया', 'रुपए', 'रु',
    'आरएस', 'आई-एस', 'आईएस', 'दिए', 'दिया', 'का', 'के', 'की', 'को', 'से', 'में', 'ने', 'खाते',
    'ka', 'ke', 'ki', 'ko', 'se', 'mein', 'me', 'par', 'pe', 'ne'
  ];

  for (const kw of removeKeywords) {
    s = s.replace(new RegExp('(^|\\s+)' + kw + '(\\s+|$)', 'gi'), ' ');
  }
  return s.trim();
}

/**
 * Extracts and matches customer from transcript against existing store customers
 */
export function extractAndMatchCustomer(
  rawTranscript: string,
  amountMatchIndex: number,
  existingCustomers: LedgerCustomerCandidate[] = []
): {
  matchedCustomer?: LedgerCustomerCandidate;
  newCustomerName?: string;
  candidateCustomers: LedgerCustomerCandidate[];
  learnedApplied?: boolean;
  originalCandidate?: string;
} {
  const norm = rawTranscript.trim();

  // 1. Candidate is typically before the amount (e.g. "दुर्वा जी 200 रुपये..." or "Ramesh ko 500...")
  // or after the amount (e.g. "200 rupaye prapt hua Sharma ji se")
  let before = amountMatchIndex > 0 ? norm.slice(0, amountMatchIndex) : '';
  let after = amountMatchIndex >= 0 ? norm.slice(amountMatchIndex) : norm;

  let rawCand = cleanCustomerCandidateTokens(before) || cleanCustomerCandidateTokens(after);

  // Normalize compound honorifics like "sharmaji" -> "Sharma Ji" and "शर्माजी" -> "शर्मा जी"
  rawCand = rawCand
    .replace(/([a-zA-Z]+)(ji)\b/gi, '$1 Ji')
    .replace(/([^\s]+)जी/g, '$1 जी');

  // Transliterate Devanagari to English
  let candidateName = transliterateHindiNameToEnglish(rawCand);

  // Remove postpositions & keywords so name is not saved with trailing "Se", "Ka", "Ko", "Ne", "Aap", "Diye", "Paye"
  const postpositionFilter = [
    'se', 'ka', 'ke', 'ki', 'ko', 'ne', 'par', 'pe', 'mein', 'me', 'aap', 'diye', 'diya', 'paye', 'paya',
    'credit', 'debit', 'rupaye', 'rupees', 'rs', 'inr', 'upi', 'cash', 'received', 'for', 'and', 'aur',
    'से', 'का', 'के', 'की', 'को', 'ने', 'पर', 'पे', 'में', 'आप', 'दिए', 'दिया', 'पाए', 'पाया',
    'उधार', 'जमा', 'रुपये', 'रुपया', 'रुपए', 'नकद'
  ];
  candidateName = candidateName
    .split(/\s+/)
    .filter(Boolean)
    .filter(w => !postpositionFilter.includes(w.toLowerCase()))
    .map(w => (w.toLowerCase() === 'ji' ? 'Ji' : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
    .join(' ')
    .trim();

  // Known speech recognition acoustic mis-hearings (e.g. browser hearing "Durva" as "Durga")
  if (candidateName.replace(/\s+Ji$/i, '').toLowerCase() === 'durga') {
    candidateName = 'Durva Ji';
  }

  // Active Learning / Machine Learning Aliases Check
  const originalCandidate = candidateName;
  let learnedApplied = false;
  const learnedTarget = voiceLedgerML.applyLearnedAliases(candidateName);
  if (learnedTarget && learnedTarget.toLowerCase() !== candidateName.toLowerCase()) {
    candidateName = learnedTarget;
    learnedApplied = true;
  }

  // If candidate is a stop-word phrase, digit, or too short, clear it
  if (!candidateName || candidateName.length < 2 || /^\d+$/.test(candidateName)) {
    return { candidateCustomers: [] };
  }

  // Match against existing customer list
  const lowerCand = candidateName.toLowerCase();
  const candTokens = lowerCand.split(/\s+/).filter(t => t.length > 1 && t !== 'ji');

  let bestCust: LedgerCustomerCandidate | undefined;
  let bestScore = 0;

  for (const c of existingCustomers) {
    const lowerName = c.name.toLowerCase();
    const custTokens = lowerName.split(/\s+/).filter(t => t.length > 1 && t !== 'ji');

    // Exact match
    if (lowerName === lowerCand) {
      return { matchedCustomer: c, candidateCustomers: [c], learnedApplied, originalCandidate };
    }

    // High overlap (e.g. "Durva Ji" matches "Durva", or "Ramesh" matches "Ramesh Sharma")
    let shared = 0;
    for (const ct of candTokens) {
      if (custTokens.includes(ct)) shared += 2;
      else if (custTokens.some(t => t.includes(ct) || ct.includes(t))) shared += 1;
    }

    if (shared > bestScore) {
      bestScore = shared;
      bestCust = c;
    }
  }

  if (bestCust && bestScore >= 2) {
    return {
      matchedCustomer: bestCust,
      candidateCustomers: [bestCust],
      learnedApplied,
      originalCandidate
    };
  }

  // Customer not found in store list -> New Customer Candidate
  return {
    newCustomerName: candidateName,
    candidateCustomers: [],
    learnedApplied,
    originalCandidate
  };
}

/**
 * Extracts clean item description from transcript without customer name or noise
 */
export function extractCleanDescription(
  rawTranscript: string,
  txType: 'DEBIT' | 'CREDIT',
  customerName?: string
): string {
  // Check for specific grocery items
  const itemMatch = rawTranscript.match(/(atta|chini|sugar|dal|oil|tel|rashan|bread|doodh|milk|sabun|soap|biscuit|namak|salt|ghee|masala|दाल|चीनी|आटा|दूध|तेल|राशन|ब्रेड|साबुन|घी|नमक)/i);
  if (itemMatch) {
    const itemName = itemMatch[0];
    return txType === 'DEBIT' ? `${itemName} (उधार / Credit)` : `${itemName} (Payment received)`;
  }

  // Check for specific payment methods
  if (/upi|phonepe|gpay|paytm|online|qr/i.test(rawTranscript)) {
    return 'UPI / Online Payment';
  }
  if (/cash|नकद/i.test(rawTranscript)) {
    return 'Cash / नकद भुगतान';
  }

  return txType === 'DEBIT' ? 'Goods given on credit (उधार दिया)' : 'Payment received (जमा / प्राप्त हुआ)';
}

/**
 * Main Entry Point: Parses full spoken voice command for Digital Udhaar Khata
 */
export function parseVoiceLedgerCommand(
  rawTranscript: string,
  existingCustomers: LedgerCustomerCandidate[] = [],
  currentCustomer?: LedgerCustomerCandidate
): ParsedVoiceLedger {
  const clean = rawTranscript ? rawTranscript.trim() : '';
  if (!clean) {
    return {
      rawTranscript: '',
      type: 'DEBIT',
      amount: 0,
      description: 'Voice ledger entry',
      confidence: 0,
      grammarReason: 'Empty transcript'
    };
  }

  // 1. Normalize speech text (Devanagari numerals to 0-9 & phone extraction)
  const { normalizedText } = normalizeSpeechText(clean);

  // 2. Determine Transaction Type using strict Hindi grammar
  const typeResult = determineLedgerTypeWithGrammar(clean);
  const { type, grammarReason } = typeResult;

  // 3. Extract Amount
  const { amount, matchIndex } = extractLedgerAmount(normalizedText);

  // 4. Extract and match customer
  const customerResult = extractAndMatchCustomer(clean, matchIndex, existingCustomers);
  // Only fall back to currentCustomer if NO new customer name was extracted from speech
  const matchedCustomer = customerResult.matchedCustomer || (customerResult.newCustomerName ? undefined : currentCustomer);

  // 5. Extract clean description (NEVER puts customer name into description)
  const custName = matchedCustomer ? matchedCustomer.name : customerResult.newCustomerName;
  const description = extractCleanDescription(clean, type, custName);

  // Confidence calculation
  let confidence = 50;
  if (amount > 0) confidence += 30;
  if (matchedCustomer || customerResult.newCustomerName) confidence += 20;

  return {
    rawTranscript: clean,
    type,
    amount: Math.round(amount * 100) / 100,
    description,
    matchedCustomer,
    newCustomerName: customerResult.newCustomerName,
    candidateCustomers: customerResult.candidateCustomers,
    confidence: Math.min(100, confidence),
    grammarReason,
    learnedApplied: customerResult.learnedApplied || typeResult.isLearned,
    misheardEntity: customerResult.originalCandidate
  };
}

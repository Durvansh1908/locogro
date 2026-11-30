function testRefinedGrammar(phrase) {
  const clean = phrase.toLowerCase().trim();
  
  // 1. Spoken Name Extraction: Look before ko, ne, se, ka, ji, bhai
  let candidateName = null;
  const namePattern = /(?:^|\s)([a-zA-Z\u0900-\u097F]+(?:\s+[a-zA-Z\u0900-\u097F]+)?)\s+(?:ko|ne|se|ka|ki|ke|ji|bhai|bhiya)\b/i;
  const match = clean.match(namePattern);
  if (match) {
    candidateName = match[1].trim();
  }

  // 2. Determine Action Direction:
  let type = 'DEBIT';
  let actionLabel = 'Aap Diye (-) / Customer Took Credit (उधार दिया)';

  // Pattern A: Storekeeper gives credit (Aap Diye)
  // "X ko ... diye", "X ko ... diya", "X ne ... liye", "X ne ... udhar liya", "aap diye", "udhar diya", "baaki"
  const isAapDiye = 
    /(?:ko\s+.*(?:diye|diya|de\s+do|dena|udhar)|ne\s+.*(?:liye|liya|le\s+gaya)|aap\s+diye|udhar|udhari|baaki|debit\b)/i.test(clean);

  // Pattern B: Storekeeper receives payment (Aap Paye)
  // "X ne ... diye", "X ne ... diya", "X se ... mile", "X se ... liye", "jama", "paye", "paya", "credit"
  const isAapPaye = 
    /(?:ne\s+.*(?:diye|diya|chukaye|chukaya|jama|bheje)|se\s+.*(?:mile|mila|aaye|jama|received)|jama|paye\b|paya\b|mile\b|mila\b|credit\b|received\b|aap\s+paye)/i.test(clean);

  if (isAapPaye && !isAapDiye) {
    type = 'CREDIT';
    actionLabel = 'Aap Paye (+) / Customer Paid Money (रुपये मिले/जमा)';
  } else if (isAapDiye && !isAapPaye) {
    type = 'DEBIT';
    actionLabel = 'Aap Diye (-) / Customer Took Credit (उधार दिया)';
  } else if (isAapPaye && isAapDiye) {
    // Disambiguate:
    // If "ko ... diye" is present, it's Aap Diye
    if (/\bko\b.*(?:diye|diya|udhar)/i.test(clean)) {
      type = 'DEBIT';
      actionLabel = 'Aap Diye (-) / Customer Took Credit (उधार दिया)';
    } else {
      type = 'CREDIT';
      actionLabel = 'Aap Paye (+) / Customer Paid Money (रुपये मिले/जमा)';
    }
  } else {
    // Default fallback
    if (/paye|jama|mile/i.test(clean)) {
      type = 'CREDIT';
      actionLabel = 'Aap Paye (+) / Customer Paid Money (रुपये मिले/जमा)';
    } else {
      type = 'DEBIT';
      actionLabel = 'Aap Diye (-) / Customer Took Credit (उधार दिया)';
    }
  }

  return { phrase, candidateName, type, actionLabel };
}

const samples = [
  "Ramesh ko 500 rupaye diye 5kg atta",
  "Ramesh ne 500 rupaye liye 5kg atta ke",
  "Ramesh ne 200 rupaye diye cash",
  "Suresh se 300 rupaye mile",
  "Pooja ne 400 jama kiye PhonePe",
  "Gupta ji ko 1000 rupaye udhar diya",
  "Aap diye 450 rashan",
  "Aap paye 500 UPI",
  "Manoj ko teen sau diye oil ke"
];

samples.forEach(s => {
  const r = testRefinedGrammar(s);
  console.log(`"${r.phrase}" => Name: [${r.candidateName}], Type: [${r.type}] -> ${r.actionLabel}`);
});

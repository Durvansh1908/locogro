/**
 * LocoGro Kirana AI Agent Service
 * Handles parsing and generating WhatsApp conversational updates for
 * Out-of-Stock alternative suggestions, customer decisions, and order mutations.
 */

/**
 * Analyzes inbound WhatsApp customer text to determine whether they ACCEPT
 * or REJECT the proposed alternative product.
 * Supports English, Hindi, Hinglish, and numeric options (1=YES, 2=NO).
 * 
 * @param {string} text - Inbound message from customer
 * @returns {{ decision: 'ACCEPTED' | 'REJECTED' | 'UNKNOWN', intent: string, confidence: number, reasoning: string }}
 */
export function parseCustomerDecision(text) {
  if (!text || typeof text !== 'string') {
    return { decision: 'UNKNOWN', intent: 'UNKNOWN', confidence: 0, reasoning: 'Empty message' };
  }

  const clean = text.trim().toLowerCase();

  // Pattern matching for Acceptance (1, YES, HAAN, CHALEGA, BHEJ DO, OK, AGREE, ADD IT)
  const acceptPatterns = [
    /^1\b/,
    /^yes\b/,
    /^yep\b/,
    /^yeah\b/,
    /^y\b/,
    /^haan\b/,
    /^ha\b/,
    /^han\b/,
    /^thik\b/,
    /^theek\b/,
    /^sahi\b/,
    /^chalega\b/,
    /^bhej do\b/,
    /^daal do\b/,
    /^add\b/,
    /^accept\b/,
    /^agree\b/,
    /^ok\b/,
    /^okay\b/,
    /^done\b/,
    /fortune/, // Mentioning the substitute directly
    /alternative/,
    /substitute/,
    /replace/,
    /le aao/,
    /le lo/,
    /👍/,
    /✅/,
    /👌/
  ];

  // Pattern matching for Rejection (2, NO, NAHI, CANCEL, MAT BHEJO, HATA DO, REJECT, DEDUCT)
  const rejectPatterns = [
    /^2\b/,
    /^no\b/,
    /^nah\b/,
    /^n\b/,
    /^nope\b/,
    /^nahi\b/,
    /^na\b/,
    /^nhn\b/,
    /^mat bhej/,
    /^mat daal/,
    /^cancel\b/,
    /^hata do\b/,
    /^reject\b/,
    /^decline\b/,
    /^don't/,
    /^dont/,
    /^not required/,
    /^rehne do/,
    /^rahne do/,
    /^rahne de/,
    /^bina uske/,
    /^minus/,
    /^deduct/,
    /👎/,
    /❌/,
    /🚫/
  ];

  for (const pattern of acceptPatterns) {
    if (pattern.test(clean)) {
      return {
        decision: 'ACCEPTED',
        intent: 'ACCEPT_ALTERNATIVE',
        confidence: 0.95,
        reasoning: `Matched positive acceptance pattern: "${pattern}"`,
      };
    }
  }

  for (const pattern of rejectPatterns) {
    if (pattern.test(clean)) {
      return {
        decision: 'REJECTED',
        intent: 'REJECT_ALTERNATIVE',
        confidence: 0.95,
        reasoning: `Matched negative rejection pattern: "${pattern}"`,
      };
    }
  }

  return {
    decision: 'UNKNOWN',
    intent: 'UNKNOWN',
    confidence: 0.2,
    reasoning: 'Could not definitively match YES (1) or NO (2)',
  };
}

/**
 * Builds the WhatsApp Alternative Suggestion prompt message sent to customer
 */
export function buildAlternativeSuggestionWhatsAppMessage({
  shopName,
  customerName,
  orderId,
  outOfStockItemName,
  outOfStockPrice,
  alternativeName,
  alternativePrice,
  alternativeSavings,
  alternativeReason,
}) {
  const savingsText = alternativeSavings > 0 ? ` (Saves ₹${alternativeSavings.toFixed(2)})` : '';
  const reasonText = alternativeReason ? `\n💡 _${alternativeReason}_` : '';

  return (
`Namaste ${customerName} ji 🙏,
Thank you for your order *#${orderId}* with *${shopName}*.

⚠️ *Stock Update:*
*${outOfStockItemName}* (₹${outOfStockPrice.toFixed(2)}) is currently *OUT OF STOCK*.

✨ *Recommended In-Stock Alternative:*
👉 *${alternativeName}* @ *₹${alternativePrice.toFixed(2)}*${savingsText}${reasonText}

Would you like us to replace it with ${alternativeName}?
1️⃣ Reply *1* or *YES* to ACCEPT the alternative
2️⃣ Reply *2* or *NO* to REMOVE it (₹${outOfStockPrice.toFixed(2)} will be deducted from your total)

_LocoGro Kirana Assistant 🤖_`
  );
}

/**
 * Builds WhatsApp confirmation message after customer accepts or rejects
 */
export function buildDecisionConfirmationWhatsAppMessage({
  customerName,
  orderId,
  decision,
  outOfStockItemName,
  alternativeName,
  alternativePrice,
  deductedAmount,
  newTotal,
}) {
  if (decision === 'ACCEPTED') {
    return (
`✅ *Alternative Confirmed!*

Namaste ${customerName} ji,
We have updated your order *#${orderId}*:
• Removed: ~${outOfStockItemName}~
• Added: *${alternativeName}* (₹${alternativePrice.toFixed(2)})

💰 *Updated Order Total:* *₹${newTotal.toFixed(2)}*
📦 Your order is now being packed by the shopkeeper!`
    );
  }

  return (
`❌ *Item Removed & Bill Deducted!*

Namaste ${customerName} ji,
We have updated your order *#${orderId}*:
• Crossed out: ~${outOfStockItemName}~
• Price deducted: -₹${deductedAmount.toFixed(2)}

💰 *Updated Order Total:* *₹${newTotal.toFixed(2)}*
📦 The rest of your items are being packed now!`
  );
}

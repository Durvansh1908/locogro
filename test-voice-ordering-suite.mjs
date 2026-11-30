/**
 * LocoGro End-to-End Test Suite: Real-Time Voice Ordering & Multi-Store Isolation
 */

import {
  parseVoiceCommand,
  splitIntoClauses,
  parseClause,
  matchProductAgainstStore
} from './client/src/utils/voiceCommandParser.ts';

// If running in Node without TS transpilation, we can test the parser module directly
console.log('🚀 Running LocoGro Voice Ordering & Multi-Store Isolation Test Suite...\n');

let passedTests = 0;
let totalTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passedTests++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    process.exitCode = 1;
  }
}

// 1. Mock Inventories for two distinct shops to test strict multi-store isolation
const shopA_Products = [
  { sku_id: 'SKU-A1', shopkeeper_id: 'shop_ashok_8445', name: 'Loose S-30 Crystal Sugar', category: 'Spices & Essentials', pack_size: '1kg', selling_price: 44, stock_qty: 50 },
  { sku_id: 'SKU-A2', shopkeeper_id: 'shop_ashok_8445', name: 'Tata Iodized Salt (1kg)', category: 'Spices & Essentials', pack_size: '1kg', selling_price: 26, stock_qty: 48 },
  { sku_id: 'SKU-A3', shopkeeper_id: 'shop_ashok_8445', name: 'Loose Chakki Atta', category: 'Atta & Grains', pack_size: '1kg', selling_price: 40, stock_qty: 50 },
  { sku_id: 'SKU-A4', shopkeeper_id: 'shop_ashok_8445', name: 'Aashirvaad Shudh Chakki Atta (10kg)', category: 'Atta & Grains', pack_size: '10kg', selling_price: 410, stock_qty: 10 },
  { sku_id: 'SKU-A5', shopkeeper_id: 'shop_ashok_8445', name: 'Fortune Soya Refined Oil (1L Pouch)', category: 'Oils & Ghee', pack_size: '1L', selling_price: 130, stock_qty: 24 },
  { sku_id: 'SKU-A6', shopkeeper_id: 'shop_ashok_8445', name: 'Maggi 2-Minute Noodles (70g)', category: 'Packaged Snacks', pack_size: '70g', selling_price: 14, stock_qty: 100 },
  { sku_id: 'SKU-A7', shopkeeper_id: 'shop_ashok_8445', name: 'Parle-G Glucose Biscuits (250g)', category: 'Packaged Snacks', pack_size: '250g', selling_price: 30, stock_qty: 60 },
  { sku_id: 'SKU-A8', shopkeeper_id: 'shop_ashok_8445', name: 'Basmati Rice Dubar (Loose)', category: 'Atta & Grains', pack_size: '1kg', selling_price: 85, stock_qty: 40 },
  { sku_id: 'SKU-A9', shopkeeper_id: 'shop_ashok_8445', name: 'Amul Butter 500g', category: 'Dairy', pack_size: '500g', selling_price: 275, stock_qty: 15 }
];

const shopB_Products = [
  { sku_id: 'SKU-B1', shopkeeper_id: 'shop_sharma_9999', name: 'Organic Brown Sugar', category: 'Essentials', pack_size: '1kg', selling_price: 75, stock_qty: 20 },
  { sku_id: 'SKU-B2', shopkeeper_id: 'shop_sharma_9999', name: 'Patanjali Whole Wheat Atta 5kg', category: 'Flour', pack_size: '5kg', selling_price: 220, stock_qty: 30 }
];

console.log('--- TEST GROUP 1: Single Item Spoken Commands ---');
// Command 1: "Add 2 kg sugar."
const res1 = parseVoiceCommand("Add 2 kg sugar.", shopA_Products);
assert(res1.action === 'add', 'Detects add action');
assert(res1.items.length === 1, 'Extracts 1 item');
assert(res1.items[0].quantity === 2, 'Extracts quantity 2');
assert(res1.items[0].unit === 'kg', 'Extracts unit kg');
assert(res1.items[0].matchedProduct?.sku_id === 'SKU-A1', 'Matches Shop A sugar product dynamically');
assert(res1.items[0].matchedProduct?.selling_price === 44, 'Product selling price is 44');

// Command 2: "Ek kilo atta add karo."
const res2 = parseVoiceCommand("Ek kilo atta add karo.", shopA_Products);
assert(res2.action === 'add', 'Detects add action for Hindi command');
assert(res2.items.length === 1, 'Extracts 1 item for atta');
assert(res2.items[0].quantity === 1, 'Extracts "ek" as quantity 1');
assert(res2.items[0].unit === 'kg', 'Extracts "kilo" as unit kg');
assert(res2.items[0].isAmbiguous === true, 'Correctly flags ambiguity between Loose Chakki Atta and Aashirvaad Atta');
assert(res2.items[0].candidates.length >= 2, 'Provides candidate products for user disambiguation');

console.log('\n--- TEST GROUP 2: Multi-Item Spoken Commands with Conjunctions ---');
// Command 3: "Add one packet Maggi and two packets Parle-G."
const res3 = parseVoiceCommand("Add one packet Maggi and two packets Parle-G.", shopA_Products);
assert(res3.items.length === 2, 'Splits conjunction "and" into 2 distinct items');
assert(res3.items[0].matchedProduct?.name.includes('Maggi'), 'Item 1 matches Maggi');
assert(res3.items[0].quantity === 1, 'Item 1 quantity is 1');
assert(res3.items[1].matchedProduct?.name.includes('Parle-G'), 'Item 2 matches Parle-G');
assert(res3.items[1].quantity === 2, 'Item 2 quantity is 2');

// Command 4: "Do kilo chawal aur ek packet namak add karo."
const res4 = parseVoiceCommand("Do kilo chawal aur ek packet namak add karo.", shopA_Products);
assert(res4.items.length === 2, 'Splits Hindi conjunction "aur" into 2 items');
assert(res4.items[0].quantity === 2, 'Item 1 quantity is 2 (from "Do")');
assert(res4.items[0].matchedProduct?.name.includes('Basmati Rice'), 'Item 1 matches Basmati Rice');
assert(res4.items[1].quantity === 1, 'Item 2 quantity is 1 (from "ek")');
assert(res4.items[1].matchedProduct?.name.includes('Tata Iodized Salt'), 'Item 2 matches Tata Salt');

console.log('\n--- TEST GROUP 3: Customer Storefront Spoken Commands ---');
// Command 5: "Mujhe do packet Maggi chahiye."
const res5 = parseVoiceCommand("Mujhe do packet Maggi chahiye.", shopA_Products);
assert(res5.items.length === 1, 'Extracts customer conversational phrase');
assert(res5.items[0].quantity === 2, 'Extracts quantity 2');
assert(res5.items[0].matchedProduct?.sku_id === 'SKU-A6', 'Matches Maggi 2-Minute Noodles');

// Command 6: "Add one litre oil and one packet biscuits."
const res6 = parseVoiceCommand("Add one litre oil and one packet biscuits.", shopA_Products);
assert(res6.items.length === 2, 'Extracts oil and biscuits');
assert(res6.items[0].matchedProduct?.name.includes('Oil'), 'Matches oil product');
assert(res6.items[1].matchedProduct?.name.includes('Biscuits'), 'Matches biscuit product');

console.log('\n--- TEST GROUP 4: Voice Cart Actions: Remove, Clear, Show Total ---');
// Command 7: "Remove sugar from my cart."
const res7 = parseVoiceCommand("Remove sugar from my cart.", shopA_Products);
assert(res7.action === 'remove', 'Detects remove action');
assert(res7.items[0].action === 'remove', 'Item action is remove');
assert(res7.items[0].matchedProduct?.name.includes('Sugar'), 'Identifies sugar to remove');

// Command 8: "Clear bill" / "Clear cart"
const res8 = parseVoiceCommand("Clear bill", shopA_Products);
assert(res8.action === 'clear', 'Detects global clear bill action');
assert(res8.isGlobalAction === true, 'Flags as global action');

// Command 9: "Show my cart total"
const res9 = parseVoiceCommand("Show my cart total", shopA_Products);
assert(res9.action === 'show_total', 'Detects show_total action');
assert(res9.isGlobalAction === true, 'Flags as global action');

console.log('\n--- TEST GROUP 5: Strict Multi-Store Isolation ---');
// When searching in Shop B, products available only in Shop A must NOT be matched or mixed
const res10 = parseVoiceCommand("Add 2 packet Maggi", shopB_Products);
assert(res10.items[0].isNotFound === true, 'Maggi is not found in Shop B (Strict Store Isolation)');
assert(res10.items[0].matchedProduct === undefined, 'No cross-store product leak from Shop A into Shop B');

// When searching for sugar in Shop B, it matches Shop B\'s Organic Brown Sugar at ₹75, NOT Shop A\'s Crystal Sugar at ₹44
const res11 = parseVoiceCommand("Add 1 kg sugar", shopB_Products);
assert(res11.items[0].matchedProduct?.sku_id === 'SKU-B1', 'Matches Shop B sugar product only');
assert(res11.items[0].matchedProduct?.selling_price === 75, 'Uses Shop B price (₹75) instead of Shop A price (₹44)');

console.log(`\n========================================`);
console.log(`Tests Completed: ${passedTests}/${totalTests} Passed!`);
console.log(`========================================\n`);

if (passedTests === totalTests) {
  process.exit(0);
} else {
  process.exit(1);
}

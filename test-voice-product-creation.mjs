/**
 * LocoGro Test Suite: Voice Product Creation & Spoken Inventory Parser
 */

import { parseVoiceProductCommand } from './client/src/utils/voiceProductParser.ts';

console.log('🚀 Running LocoGro Voice-Based Product Creation Test Suite...\n');

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failed++;
  }
}

// Scenario 1: "Add Tata Salt, one packet, price twenty rupees."
console.log('--- 1. Testing English standard command ---');
const res1 = parseVoiceProductCommand("Add Tata Salt, one packet, price twenty rupees.");
assert(res1.action === 'create', 'Detects action: create');
assert(res1.name.toLowerCase().includes('tata salt'), `Product name extracted: ${res1.name}`);
assert(res1.brand === 'Tata', `Brand extracted: ${res1.brand}`);
assert(res1.unit === 'pack', `Unit extracted: ${res1.unit}`);
assert(res1.stock_qty === 1, `Stock quantity: ${res1.stock_qty}`);
assert(res1.selling_price === 20, `Selling price: ₹${res1.selling_price}`);
assert(res1.category === 'Spices & Essentials', `Category: ${res1.category}`);
assert(res1.missingFields.length === 0, 'No missing essential fields');

// Scenario 2: "Naya product add karo, Aashirvaad atta, one kilogram, price sixty rupees."
console.log('\n--- 2. Testing Hindi/Hinglish creation command ---');
const res2 = parseVoiceProductCommand("Naya product add karo, Aashirvaad atta, one kilogram, price sixty rupees.");
assert(res2.action === 'create', 'Detects action: create');
assert(res2.name.toLowerCase().includes('aashirvaad atta'), `Product name extracted: ${res2.name}`);
assert(res2.brand === 'Aashirvaad', `Brand extracted: ${res2.brand}`);
assert(res2.unit === 'kg', `Unit extracted: ${res2.unit}`);
assert(res2.stock_qty === 1, `Stock quantity: ${res2.stock_qty}`);
assert(res2.selling_price === 60, `Selling price: ₹${res2.selling_price}`);
assert(res2.category === 'Atta & Grains', `Category: ${res2.category}`);

// Scenario 3: "Add Maggi noodles, quantity twelve packets, selling price fifteen rupees each."
console.log('\n--- 3. Testing bulk quantity and price each ---');
const res3 = parseVoiceProductCommand("Add Maggi noodles, quantity twelve packets, selling price fifteen rupees each.");
assert(res3.action === 'create', 'Detects action: create');
assert(res3.name.toLowerCase().includes('maggi noodles'), `Product name extracted: ${res3.name}`);
assert(res3.stock_qty === 12, `Quantity: ${res3.stock_qty}`);
assert(res3.selling_price === 15, `Selling price: ₹${res3.selling_price}`);
assert(res3.category === 'Packaged Snacks', `Category: ${res3.category}`);

// Scenario 4: "Chawal add karo, one kilogram, price sixty rupees."
console.log('\n--- 4. Testing Hindi item with English numbers ---');
const res4 = parseVoiceProductCommand("Chawal add karo, one kilogram, price sixty rupees.");
assert(res4.action === 'create', 'Detects action: create');
assert(res4.name.toLowerCase().includes('chawal'), `Product name extracted: ${res4.name}`);
assert(res4.unit === 'kg', `Unit extracted: ${res4.unit}`);
assert(res4.selling_price === 60, `Selling price: ₹${res4.selling_price}`);
assert(res4.category === 'Atta & Grains', `Category: ${res4.category}`);

// Scenario 5: "Update sugar price to forty-five rupees per kilogram."
console.log('\n--- 5. Testing explicit price update ---');
const res5 = parseVoiceProductCommand("Update sugar price to forty-five rupees per kilogram.");
assert(res5.action === 'update_price', 'Detects action: update_price');
assert(res5.name.toLowerCase().includes('sugar'), `Product name extracted: ${res5.name}`);
assert(res5.selling_price === 45, `Updated selling price: ₹${res5.selling_price}`);
assert(res5.unit === 'kg', `Unit extracted: ${res5.unit}`);

// Scenario 6: "Add Parle-G biscuit, ten packets, twenty rupees each."
console.log('\n--- 6. Testing packaged snack brand and count ---');
const res6 = parseVoiceProductCommand("Add Parle-G biscuit, ten packets, twenty rupees each.");
assert(res6.action === 'create', 'Detects action: create');
assert(res6.name.toLowerCase().includes('parle-g'), `Product name extracted: ${res6.name}`);
assert(res6.brand === 'Parle-G', `Brand: ${res6.brand}`);
assert(res6.stock_qty === 10, `Stock qty: ${res6.stock_qty}`);
assert(res6.selling_price === 20, `Selling price: ₹${res6.selling_price}`);

// Scenario 7: Incomplete command - Missing price
console.log('\n--- 7. Testing incomplete command (missing price) ---');
const res7 = parseVoiceProductCommand("Add Basmati Rice, 5 kg");
assert(res7.name.toLowerCase().includes('basmati rice'), `Product name: ${res7.name}`);
assert(res7.missingFields.includes('selling_price'), 'Flags missing selling_price');

console.log(`\n========================================`);
console.log(`Tests Completed: ${passed}/${passed + failed} Passed!`);
console.log(`========================================\n`);

if (failed === 0) {
  process.exit(0);
} else {
  process.exit(1);
}

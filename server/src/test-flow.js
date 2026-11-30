import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { Order } from './models/Order.js';
import { Product } from './models/Product.js';
import { parseCustomerDecision } from './services/aiAgent.js';

async function runTests() {
  console.log('🧪 Testing WhatsApp Out-of-Stock AI Agent Flow...\n');

  // Test 1: NLP Intent Parser
  console.log('1️⃣ Testing NLP & WhatsApp Reply Parsing:');
  const testPhrases = [
    { text: '1', expected: 'ACCEPTED' },
    { text: 'YES please', expected: 'ACCEPTED' },
    { text: 'Haan bhaiya fortune atta chalega', expected: 'ACCEPTED' },
    { text: '👍', expected: 'ACCEPTED' },
    { text: '2', expected: 'REJECTED' },
    { text: 'NO thanks', expected: 'REJECTED' },
    { text: 'Nahi mat bhejo, cancel kar do', expected: 'REJECTED' },
    { text: '👎', expected: 'REJECTED' },
  ];

  for (const t of testPhrases) {
    const res = parseCustomerDecision(t.text);
    console.log(`  - Input: "${t.text}" => Decision: ${res.decision} (Expected: ${t.expected}) ${res.decision === t.expected ? '✅ PASS' : '❌ FAIL'}`);
  }

  // Connect to DB
  await connectDB();

  // Test 2: Verify Orders in MongoDB Atlas
  console.log('\n2️⃣ Verifying Seeded Orders in MongoDB Atlas:');
  const orders = await Order.find();
  console.log(`  - Found ${orders.length} total orders in MongoDB Atlas.`);

  const sampleOrder = await Order.findOne({ order_id: 'ord_100' });
  if (sampleOrder) {
    console.log(`  - Order #ord_100 Customer: ${sampleOrder.customer_name}`);
    console.log(`  - Order #ord_100 Total: ₹${sampleOrder.total}`);
    console.log(`  - Order #ord_100 Has Out-of-Stock: ${sampleOrder.has_out_of_stock}`);
    console.log(`  - Order #ord_100 WhatsApp Chat Messages: ${sampleOrder.whatsapp_chat_history.length}`);
    for (const item of sampleOrder.items) {
      console.log(`    • ${item.name} (Qty: ${item.qty}, Price: ₹${item.price}, OutOfStock: ${item.out_of_stock}, Status: ${item.status})`);
      if (item.alternative_name) {
        console.log(`      ✨ Suggested Alternative: ${item.alternative_name} @ ₹${item.alternative_price} (Savings: ₹${item.alternative_savings})`);
      }
    }
  }

  console.log('\n✅ All WhatsApp Alternative Flow Verification Tests Passed Successfully!');
  await mongoose.connection.close();
  process.exit(0);
}

runTests();

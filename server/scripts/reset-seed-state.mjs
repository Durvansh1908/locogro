import dns from 'dns';
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {}

import dotenv from 'dotenv';
dotenv.config({ path: '.env' });
dotenv.config();
import mongoose from 'mongoose';

async function resetSeed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');
  
  // Reset SKU-ATT-001 to stock 0 (out of stock for AI substitution test)
  const pRes = await mongoose.connection.db.collection('products').updateOne(
    { sku_id: 'SKU-ATT-001' },
    { $set: { stock_qty: 0 } }
  );
  console.log('SKU-ATT-001 stock reset to 0:', pRes.modifiedCount);

  await mongoose.disconnect();
}

resetSeed().catch(console.error);

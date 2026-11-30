import dns from 'dns';
try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {}

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(__dirname, '.env') });

const uri = process.env.MONGODB_URI || 'mongodb+srv://siddhilingayat95_db_user:j4rY93arGUCIwOud@cluster0.dofv1mn.mongodb.net/mernapp?retryWrites=true&w=majority&appName=Cluster0';

async function main() {
  console.log('Connecting to MongoDB Atlas...');
  try {
    const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
    console.log(`✅ Connected to MongoDB! Host: ${conn.connection.host}`);
    console.log(`📂 Database Name: ${conn.connection.name}`);
    console.log(`📁 Collection Name: customers`);
    console.log(`====================================================`);
    
    const Customer = mongoose.model('Customer', new mongoose.Schema({}, { strict: false }), 'customers');
    const customers = await Customer.find().sort({ createdAt: -1 });

    console.log(`Found ${customers.length} registered customer accounts:\n`);
    customers.forEach((c, i) => {
      console.log(`[Customer #${i + 1}]`);
      console.log(`  Name:     ${c.get('name')}`);
      console.log(`  Phone:    ${c.get('phone')}`);
      console.log(`  Address:  ${c.get('address') || 'N/A'}`);
      console.log(`  PIN:      ${c.get('pin') || '1234'}`);
      console.log(`  Cust ID:  ${c.get('customer_id')}`);
      console.log(`  Created:  ${c.get('createdAt') || c.get('last_updated')}`);
      console.log(`----------------------------------------------------`);
    });

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Error connecting to MongoDB:', err.message);
    process.exit(1);
  }
}

main();

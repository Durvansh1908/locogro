import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { Shopkeeper } from './models/Shopkeeper.js';
import { Product } from './models/Product.js';
import { Customer } from './models/Customer.js';
import { Order } from './models/Order.js';
import { UdhaarTransaction } from './models/UdhaarTransaction.js';

const seedPath = path.resolve(__dirname, '../../shared/seed-data.json');

async function seedData() {
  console.log('🔄 Connecting to MongoDB for seeding...');
  const connected = await connectDB();
  if (!connected) {
    console.error('❌ Cannot seed database: MongoDB connection failed.');
    process.exit(1);
  }

  try {
    const rawData = fs.readFileSync(seedPath, 'utf-8');
    const data = JSON.parse(rawData);

    console.log('🗑️  Clearing existing collections...');
    await Promise.all([
      Shopkeeper.deleteMany({}),
      Product.deleteMany({}),
      Customer.deleteMany({}),
      Order.deleteMany({}),
      UdhaarTransaction.deleteMany({}),
    ]);

    console.log('🌱 Seeding Shopkeeper...');
    await Shopkeeper.create(data.shopkeeper);

    console.log(`🌱 Seeding ${data.products.length} Products...`);
    await Product.insertMany(data.products);

    console.log(`🌱 Seeding ${data.customers.length} Customers...`);
    await Customer.insertMany(data.customers);

    console.log(`🌱 Seeding ${data.orders.length} Orders...`);
    await Order.insertMany(data.orders);

    console.log(`🌱 Seeding ${data.udhaar_transactions.length} Udhaar Transactions...`);
    await UdhaarTransaction.insertMany(data.udhaar_transactions);

    console.log('\n🎉 Database Seeded Successfully with MERN Stack Collections!');
    console.log(`- Shopkeeper: 1`);
    console.log(`- Products: ${data.products.length}`);
    console.log(`- Customers: ${data.customers.length}`);
    console.log(`- Orders: ${data.orders.length}`);
    console.log(`- Transactions: ${data.udhaar_transactions.length}`);

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during seeding:', error.message);
    await mongoose.connection.close();
    process.exit(1);
  }
}

seedData();

import mongoose from '../server/node_modules/mongoose/index.js';
import dotenv from '../server/node_modules/dotenv/lib/main.js';
import dns from 'dns';
import path from 'path';
import { getMySQLPool } from '../server/src/config/mysql.js';

try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {}

dotenv.config({ path: path.resolve('./server/.env') });

const MONGODB_URI = process.env.MONGODB_URI;

async function syncData() {
  console.log('--- Syncing MongoDB Atlas Data -> Local MySQL 8.0 ---');
  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected to MongoDB Atlas');

  const pool = getMySQLPool();
  const db = mongoose.connection.db;

  // 1. Sync Shopkeepers
  const mongoShops = await db.collection('shopkeepers').find().toArray();
  console.log(`Syncing ${mongoShops.length} Shopkeepers to MySQL...`);
  for (const s of mongoShops) {
    await pool.query(
      `INSERT INTO shopkeepers (
        shopkeeper_id, shop_code, store_name, owner_name, phone, vpa,
        address, city, category, pin, rating, total_reviews, whatsapp_enabled, role, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        store_name = VALUES(store_name),
        owner_name = VALUES(owner_name),
        phone = VALUES(phone),
        vpa = VALUES(vpa),
        address = VALUES(address),
        city = VALUES(city),
        pin = VALUES(pin),
        role = VALUES(role),
        is_active = VALUES(is_active)`,
      [
        s.shopkeeper_id,
        s.shop_code || `LG-${s.shopkeeper_id.slice(-6).toUpperCase()}`,
        s.store_name || 'Kirana Store',
        s.owner_name || 'Owner',
        s.phone || '+910000000000',
        s.vpa || 'kirana@upi',
        s.address || 'Market',
        s.city || 'City',
        s.category || 'Grocery',
        s.pin || '1234',
        s.rating || 4.8,
        s.total_reviews || 100,
        s.whatsapp_enabled !== false ? 1 : 0,
        s.role || 'shopkeeper',
        s.is_active !== false ? 1 : 0,
      ]
    );
  }

  // 2. Sync Customers
  const mongoCustomers = await db.collection('customers').find().toArray();
  console.log(`Syncing ${mongoCustomers.length} Customers to MySQL...`);
  for (const c of mongoCustomers) {
    const shopId = c.shopkeeper_id && mongoShops.some(s => s.shopkeeper_id === c.shopkeeper_id)
      ? c.shopkeeper_id
      : null;
    await pool.query(
      `INSERT INTO customers (
        customer_id, shopkeeper_id, name, phone, current_balance, address, pin, is_registered, role
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        name = VALUES(name),
        current_balance = VALUES(current_balance),
        address = VALUES(address),
        pin = VALUES(pin)`,
      [
        c.customer_id || `cust_${c._id}`,
        shopId,
        c.name || 'Customer',
        c.phone,
        Number(c.current_balance) || 0.00,
        c.address || '',
        c.pin || '1234',
        c.is_registered !== false ? 1 : 0,
        c.role || 'customer',
      ]
    );
  }

  // 3. Sync Products
  const mongoProducts = await db.collection('products').find().toArray();
  console.log(`Syncing ${mongoProducts.length} Products to MySQL...`);
  for (const p of mongoProducts) {
    // Only insert if shopkeeper exists in MySQL
    const shopExists = mongoShops.some(s => s.shopkeeper_id === p.shopkeeper_id);
    const targetShop = shopExists ? p.shopkeeper_id : 'shop_12345';

    let expDate = null;
    if (p.expiry_date && String(p.expiry_date).match(/^\d{4}-\d{2}-\d{2}/)) {
      expDate = String(p.expiry_date).slice(0, 10);
    }

    await pool.query(
      `INSERT INTO products (
        sku_id, shopkeeper_id, name, category, unit, pack_size, cost_price, mrp, selling_price, stock_qty,
        shelf_life_months, batch_id, expiry_date, expiry_status, days_until_expiry, source
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        name = VALUES(name),
        selling_price = VALUES(selling_price),
        mrp = VALUES(mrp),
        cost_price = VALUES(cost_price),
        stock_qty = VALUES(stock_qty),
        expiry_date = VALUES(expiry_date),
        expiry_status = VALUES(expiry_status)`,
      [
        p.sku_id,
        targetShop,
        p.name || 'Kirana Item',
        p.category || 'General',
        p.unit || 'pack',
        p.pack_size || '1pack',
        Number(p.cost_price) || 0.00,
        Number(p.mrp) || Number(p.selling_price) || 50.00,
        Number(p.selling_price) || 50.00,
        Number(p.stock_qty) || 0.00,
        Number(p.shelf_life_months) || 6,
        p.batch_id || '',
        expDate,
        p.expiry_status || 'SAFE',
        Number(p.days_until_expiry) || null,
        p.source || 'MANUAL',
      ]
    );
  }

  // 4. Sync Udhaar Transactions
  const mongoUdhaar = await db.collection('udhaartransactions').find().toArray();
  console.log(`Syncing ${mongoUdhaar.length} Udhaar Transactions to MySQL...`);
  for (const u of mongoUdhaar) {
    const shopExists = mongoShops.some(s => s.shopkeeper_id === u.shopkeeper_id);
    const targetShop = shopExists ? u.shopkeeper_id : 'shop_12345';
    await pool.query(
      `INSERT INTO udhaar_transactions (
        transaction_id, customer_id, shopkeeper_id, type, amount, balance_after, description, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        balance_after = VALUES(balance_after),
        status = VALUES(status)`,
      [
        u.transaction_id || `tx_${u._id}`,
        u.customer_id,
        targetShop,
        u.type || 'DEBIT',
        Number(u.amount) || 0.00,
        Number(u.balance_after) || 0.00,
        u.description || '',
        u.status || 'COMPLETED',
      ]
    );
  }

  console.log('\n✅ All collections successfully synced to local MySQL 8.0!');
  await mongoose.disconnect();
  process.exit(0);
}

syncData().catch(err => {
  console.error('Sync Error:', err);
  process.exit(1);
});

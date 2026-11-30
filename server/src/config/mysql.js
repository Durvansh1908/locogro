import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const dbConfig = {
  host: process.env.MYSQL_HOST || '127.0.0.1',
  port: Number(process.env.MYSQL_PORT) || 3306,
  user: process.env.MYSQL_USER || 'root',
  password: process.env.MYSQL_PASSWORD || 'Dgsc@1908',
  database: process.env.MYSQL_DATABASE || 'locogro',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
};

let pool = null;

export function getMySQLPool() {
  if (!pool) {
    pool = mysql.createPool(dbConfig);
  }
  return pool;
}

export async function testMySQLConnection() {
  try {
    const p = getMySQLPool();
    const [rows] = await p.query('SELECT 1 + 1 AS result');
    console.log('✅ Local MySQL Server 8.0 connected successfully! (Database: locogro)');
    return true;
  } catch (err) {
    console.warn(`⚠️ MySQL Connection Warning: ${err.message}`);
    return false;
  }
}

/**
 * Real-Time Dual-Write Helpers: Automatically mirrors new data to local MySQL
 */
export async function syncShopkeeperToMySQL(s) {
  if (!s) return;
  try {
    const pool = getMySQLPool();
    await pool.query(
      `INSERT INTO shopkeepers (
        shopkeeper_id, shop_code, store_name, owner_name, phone, vpa, address, city, category, pin, rating, total_reviews, whatsapp_enabled, role, auth_token, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        store_name = VALUES(store_name),
        owner_name = VALUES(owner_name),
        phone = VALUES(phone),
        vpa = VALUES(vpa),
        address = VALUES(address),
        city = VALUES(city),
        category = VALUES(category),
        pin = VALUES(pin),
        auth_token = VALUES(auth_token),
        is_active = VALUES(is_active)`,
      [
        s.shopkeeper_id,
        s.shop_code || `SHOP${Date.now().toString().slice(-4)}`,
        s.store_name || 'My Kirana Store',
        s.owner_name || 'Store Owner',
        s.phone || '+919999999999',
        s.vpa || 'store@okaxis',
        s.address || 'Local Market',
        s.city || 'Gurugram',
        s.category || 'General Kirana & Grocery',
        s.pin || '1234',
        Number(s.rating) || 4.80,
        Number(s.total_reviews) || 1,
        s.whatsapp_enabled !== false ? 1 : 0,
        s.role || 'shopkeeper',
        s.auth_token || null,
        s.is_active !== false ? 1 : 0,
      ]
    );
  } catch (err) {
    console.warn('MySQL shopkeeper sync notice:', err.message);
  }
}

export async function syncProductToMySQL(p) {
  if (!p) return;
  try {
    const pool = getMySQLPool();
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
        p.sku_id || `SKU-${Date.now().toString().slice(-6)}`,
        p.shopkeeper_id || 'shop_12345',
        p.name || 'Product',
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
  } catch (err) {
    console.warn('MySQL product sync notice:', err.message);
  }
}

export async function syncCustomerToMySQL(c) {
  if (!c) return;
  try {
    const pool = getMySQLPool();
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
        c.customer_id || `cust_${c._id || Date.now()}`,
        c.shopkeeper_id || null,
        c.name || 'Customer',
        c.phone,
        Number(c.current_balance) || 0.00,
        c.address || '',
        c.pin || '1234',
        c.is_registered !== false ? 1 : 0,
        c.role || 'customer',
      ]
    );
  } catch (err) {
    console.warn('MySQL customer sync notice:', err.message);
  }
}

export async function syncOrderToMySQL(o) {
  if (!o) return;
  try {
    const pool = getMySQLPool();
    await pool.query(
      `INSERT INTO orders (
        order_id, shopkeeper_id, customer_id, customer_name, customer_phone, customer_address, source, status, total_amount, subtotal, payment_method, payment_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        status = VALUES(status),
        total_amount = VALUES(total_amount),
        payment_status = VALUES(payment_status)`,
      [
        o.order_id,
        o.shopkeeper_id || 'shop_12345',
        o.customer_id || null,
        o.customer_name || 'Customer',
        o.customer_phone || '+910000000000',
        o.customer_address || '',
        (o.source === 'IN_STORE' ? 'COUNTER_POS' : 'WHATSAPP_STORE'),
        ['RECEIVED', 'PACKED', 'SUBSTITUTED', 'DELIVERED', 'COMPLETED', 'CANCELLED'].includes(o.status) ? o.status : 'RECEIVED',
        Number(o.total_amount || o.total) || 0.00,
        Number(o.subtotal || o.total) || 0.00,
        ['CASH', 'UPI', 'UDHAAR'].includes(String(o.payment_method).toUpperCase()) ? String(o.payment_method).toUpperCase() : 'UPI',
        ['PENDING', 'COMPLETED', 'RECORDED_ON_UDHAAR'].includes(o.payment_status) ? o.payment_status : 'PENDING',
      ]
    );

    if (Array.isArray(o.items)) {
      for (const item of o.items) {
        await pool.query(
          `INSERT INTO order_items (
            order_id, sku_id, name, qty, unit, price, out_of_stock, status, alternative_sku, alternative_name, alternative_price, alternative_savings, alternative_reason
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            o.order_id,
            item.sku_id || 'SKU-ITEM',
            item.name || 'Item',
            Number(item.qty || item.quantity) || 1.00,
            item.unit || 'pack',
            Number(item.price) || 0.00,
            item.out_of_stock ? 1 : 0,
            item.status || 'ACTIVE',
            item.alternative_sku || null,
            item.alternative_name || null,
            Number(item.alternative_price) || 0.00,
            Number(item.alternative_savings) || 0.00,
            item.alternative_reason || '',
          ]
        );
      }
    }
  } catch (err) {
    console.warn('MySQL order sync notice:', err.message);
  }
}

export async function syncUdhaarToMySQL(u) {
  if (!u) return;
  try {
    const pool = getMySQLPool();
    await pool.query(
      `INSERT INTO udhaar_transactions (
        transaction_id, customer_id, shopkeeper_id, type, amount, balance_after, description, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        balance_after = VALUES(balance_after),
        status = VALUES(status)`,
      [
        u.transaction_id || `tx_${Date.now()}`,
        u.customer_id,
        u.shopkeeper_id || 'shop_12345',
        u.type || 'DEBIT',
        Number(u.amount) || 0.00,
        Number(u.balance_after) || 0.00,
        u.description || '',
        u.status || 'COMPLETED',
      ]
    );
  } catch (err) {
    console.warn('MySQL udhaar sync notice:', err.message);
  }
}

export default getMySQLPool;

import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function buildMySQLConfig() {
  const mysqlUrl = process.env.MYSQL_URL || process.env.DATABASE_URL;
  const host = process.env.MYSQL_HOST || '127.0.0.1';
  const isRemoteHost = mysqlUrl
    ? !mysqlUrl.includes('127.0.0.1') && !mysqlUrl.includes('localhost')
    : host !== '127.0.0.1' && host !== 'localhost';

  const useSsl =
    process.env.MYSQL_SSL === 'true' ||
    (process.env.MYSQL_SSL !== 'false' && isRemoteHost);

  if (mysqlUrl) {
    try {
      const parsed = new URL(mysqlUrl);
      return {
        host: parsed.hostname,
        port: Number(parsed.port) || 3306,
        user: decodeURIComponent(parsed.username),
        password: decodeURIComponent(parsed.password),
        database: parsed.pathname.replace(/^\//, '') || process.env.MYSQL_DATABASE || 'locogro',
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
      };
    } catch (e) {
      console.warn('Invalid MYSQL_URL format, falling back to host/port config:', e.message);
    }
  }

  return {
    host,
    port: Number(process.env.MYSQL_PORT) || 3306,
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || 'Dgsc@1908',
    database: process.env.MYSQL_DATABASE || 'locogro',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  };
}

let pool = null;
let schemaInitialized = false;

export function getMySQLPool() {
  if (!pool) {
    pool = mysql.createPool(buildMySQLConfig());
  }
  return pool;
}

export function getMySQLConnectionInfo() {
  const cfg = buildMySQLConfig();
  return {
    host: `${cfg.host}:${cfg.port}`,
    database: cfg.database,
    ssl: Boolean(cfg.ssl),
  };
}

/**
 * Ensures all 7 relational LocoGro tables exist when connecting to a fresh Cloud/Local MySQL DB
 */
export async function ensureMySQLSchema() {
  if (schemaInitialized) return true;
  const p = getMySQLPool();

  const statements = [
    `CREATE TABLE IF NOT EXISTS shopkeepers (
      id INT AUTO_INCREMENT PRIMARY KEY,
      shopkeeper_id VARCHAR(64) NOT NULL UNIQUE,
      shop_code VARCHAR(16) NOT NULL UNIQUE,
      store_name VARCHAR(128) NOT NULL,
      owner_name VARCHAR(128) NOT NULL,
      phone VARCHAR(20) NOT NULL UNIQUE,
      vpa VARCHAR(64) DEFAULT 'guptakirana@okaxis',
      address TEXT NOT NULL,
      city VARCHAR(64) DEFAULT 'Gurugram',
      category VARCHAR(64) DEFAULT 'General Kirana & Grocery',
      pin VARCHAR(10) DEFAULT '1234',
      rating DECIMAL(3, 2) DEFAULT 4.80,
      total_reviews INT DEFAULT 340,
      whatsapp_enabled BOOLEAN DEFAULT TRUE,
      role ENUM('shopkeeper', 'admin') DEFAULT 'shopkeeper',
      auth_token VARCHAR(255) DEFAULT NULL,
      is_active BOOLEAN DEFAULT TRUE,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

    `CREATE TABLE IF NOT EXISTS customers (
      id INT AUTO_INCREMENT PRIMARY KEY,
      customer_id VARCHAR(64) NOT NULL UNIQUE,
      shopkeeper_id VARCHAR(64) DEFAULT NULL,
      name VARCHAR(128) NOT NULL,
      phone VARCHAR(32) NOT NULL UNIQUE,
      current_balance DECIMAL(10, 2) DEFAULT 0.00,
      address TEXT,
      pin VARCHAR(10) DEFAULT '1234',
      is_registered BOOLEAN DEFAULT TRUE,
      auth_token VARCHAR(255) DEFAULT NULL,
      role ENUM('customer') DEFAULT 'customer',
      last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

    `CREATE TABLE IF NOT EXISTS products (
      id INT AUTO_INCREMENT PRIMARY KEY,
      sku_id VARCHAR(64) NOT NULL,
      shopkeeper_id VARCHAR(64) NOT NULL,
      name VARCHAR(255) NOT NULL,
      category VARCHAR(64) NOT NULL,
      unit VARCHAR(20) DEFAULT 'pack',
      pack_size VARCHAR(32) NOT NULL,
      cost_price DECIMAL(10, 2) DEFAULT 0.00,
      mrp DECIMAL(10, 2) NOT NULL,
      selling_price DECIMAL(10, 2) NOT NULL,
      stock_qty DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      shelf_life_months INT DEFAULT 6,
      batch_id VARCHAR(64) DEFAULT '',
      expiry_date DATE DEFAULT NULL,
      expiry_status ENUM('EXPIRED', 'CRITICAL', 'EXPIRING_SOON', 'SAFE', '') DEFAULT 'SAFE',
      days_until_expiry INT DEFAULT NULL,
      source VARCHAR(32) DEFAULT 'MANUAL',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uk_shop_sku (shopkeeper_id, sku_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

    `CREATE TABLE IF NOT EXISTS orders (
      id INT AUTO_INCREMENT PRIMARY KEY,
      order_id VARCHAR(64) NOT NULL UNIQUE,
      shopkeeper_id VARCHAR(64) NOT NULL,
      customer_id VARCHAR(64) DEFAULT NULL,
      customer_name VARCHAR(128) NOT NULL,
      customer_phone VARCHAR(32) NOT NULL,
      customer_address TEXT,
      source ENUM('WHATSAPP_STORE', 'COUNTER_POS', 'ONLINE') DEFAULT 'WHATSAPP_STORE',
      status ENUM('RECEIVED', 'PACKED', 'SUBSTITUTED', 'DELIVERED', 'COMPLETED', 'CANCELLED') DEFAULT 'RECEIVED',
      total_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      subtotal DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      payment_method ENUM('CASH', 'UPI', 'UDHAAR') DEFAULT 'UPI',
      payment_status ENUM('PENDING', 'COMPLETED', 'RECORDED_ON_UDHAAR') DEFAULT 'PENDING',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

    `CREATE TABLE IF NOT EXISTS order_items (
      id INT AUTO_INCREMENT PRIMARY KEY,
      order_id VARCHAR(64) NOT NULL,
      sku_id VARCHAR(64) NOT NULL,
      name VARCHAR(255) NOT NULL,
      qty DECIMAL(10, 2) NOT NULL DEFAULT 1.00,
      unit VARCHAR(20) DEFAULT 'pack',
      price DECIMAL(10, 2) NOT NULL,
      out_of_stock BOOLEAN DEFAULT FALSE,
      status ENUM('ACTIVE', 'CROSSED_OUT', 'SUBSTITUTED', 'PENDING_APPROVAL') DEFAULT 'ACTIVE',
      alternative_sku VARCHAR(64) DEFAULT NULL,
      alternative_name VARCHAR(255) DEFAULT NULL,
      alternative_price DECIMAL(10, 2) DEFAULT 0.00,
      alternative_savings DECIMAL(10, 2) DEFAULT 0.00,
      alternative_reason TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,

    `CREATE TABLE IF NOT EXISTS udhaar_transactions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      transaction_id VARCHAR(64) NOT NULL UNIQUE,
      customer_id VARCHAR(64) NOT NULL,
      shopkeeper_id VARCHAR(64) NOT NULL,
      type ENUM('DEBIT', 'CREDIT', 'ADJUSTMENT') NOT NULL,
      amount DECIMAL(10, 2) NOT NULL,
      balance_after DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
      description TEXT,
      status ENUM('COMPLETED', 'ADJUSTED') DEFAULT 'COMPLETED',
      parent_transaction_id VARCHAR(64) DEFAULT NULL,
      adjustment_reason TEXT DEFAULT NULL,
      timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`,
  ];

  for (const sql of statements) {
    await p.query(sql);
  }

  schemaInitialized = true;
  return true;
}

export async function testMySQLConnection() {
  try {
    const p = getMySQLPool();
    await p.query('SELECT 1 + 1 AS result');
    await ensureMySQLSchema();
    const info = getMySQLConnectionInfo();
    console.log(`✅ MySQL connected successfully! (${info.host} | DB: ${info.database} | SSL: ${info.ssl})`);
    return true;
  } catch (err) {
    console.warn(`⚠️ MySQL Connection Warning: ${err.message}`);
    return false;
  }
}

/**
 * Real-Time Dual-Write Helpers: Automatically mirror new data to MySQL
 */
export async function syncShopkeeperToMySQL(s) {
  if (!s) return;
  try {
    const p = getMySQLPool();
    await ensureMySQLSchema();
    await p.query(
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
        s.phone || `+91${Date.now().toString().slice(-10)}`,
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

export async function syncProductToMySQL(prod) {
  if (!prod) return;
  try {
    const p = getMySQLPool();
    await ensureMySQLSchema();
    let expDate = null;
    if (prod.expiry_date && String(prod.expiry_date).match(/^\d{4}-\d{2}-\d{2}/)) {
      expDate = String(prod.expiry_date).slice(0, 10);
    }

    await p.query(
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
        prod.sku_id || `SKU-${Date.now().toString().slice(-6)}`,
        prod.shopkeeper_id || 'shop_12345',
        prod.name || 'Product',
        prod.category || 'General',
        prod.unit || 'pack',
        prod.pack_size || '1pack',
        Number(prod.cost_price) || 0.00,
        Number(prod.mrp) || Number(prod.selling_price) || 50.00,
        Number(prod.selling_price) || 50.00,
        Number(prod.stock_qty) || 0.00,
        Number(prod.shelf_life_months) || 6,
        prod.batch_id || '',
        expDate,
        prod.expiry_status || 'SAFE',
        Number(prod.days_until_expiry) || null,
        prod.source || 'MANUAL',
      ]
    );
  } catch (err) {
    console.warn('MySQL product sync notice:', err.message);
  }
}

export async function syncCustomerToMySQL(c) {
  if (!c) return;
  try {
    const p = getMySQLPool();
    await ensureMySQLSchema();
    const custId = c.customer_id || `cust_${c._id || Date.now()}`;
    const safePhone = c.phone && String(c.phone).trim()
      ? String(c.phone).trim()
      : `voice_${custId}`;

    await p.query(
      `INSERT INTO customers (
        customer_id, shopkeeper_id, name, phone, current_balance, address, pin, is_registered, role
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        name = VALUES(name),
        phone = VALUES(phone),
        current_balance = VALUES(current_balance),
        address = VALUES(address),
        pin = VALUES(pin)`,
      [
        custId,
        c.shopkeeper_id || null,
        c.name || 'Customer',
        safePhone,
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
    const p = getMySQLPool();
    await ensureMySQLSchema();
    await p.query(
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
      await p.query('DELETE FROM order_items WHERE order_id = ?', [o.order_id]);
      for (const item of o.items) {
        await p.query(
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
    const p = getMySQLPool();
    await ensureMySQLSchema();
    await p.query(
      `INSERT INTO udhaar_transactions (
        transaction_id, customer_id, shopkeeper_id, type, amount, balance_after, description, status, parent_transaction_id, adjustment_reason
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
        u.parent_transaction_id || null,
        u.adjustment_reason || null,
      ]
    );
  } catch (err) {
    console.warn('MySQL udhaar sync notice:', err.message);
  }
}

export default getMySQLPool;

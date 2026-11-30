// @ts-ignore - node:sqlite is natively available in Node.js 22.5.0+ and 24+
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import seedDataRaw from '../../../shared/seed-data.json';
import {
  Customer,
  Product,
  UdhaarTransaction,
  Order,
  DEFAULT_SHELF_LIFE_MONTHS,
  calculateExpiryDate,
  buildWhatsAppReminderMessage
} from '../../../shared/types';

// Ensure data directory exists
const dbDir = path.resolve(process.cwd(), '../data');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}
const dbPath = path.join(dbDir, 'locogro.db');

class LocoGroDatabaseManager {
  private db: DatabaseSync;

  constructor() {
    this.db = new DatabaseSync(dbPath);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA busy_timeout = 10000;
    `);
    this.initTables();
    this.seedIfEmpty();
  }

  private initTables() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS shopkeepers (
        shopkeeper_id TEXT PRIMARY KEY,
        store_name TEXT NOT NULL,
        owner_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        vpa TEXT NOT NULL,
        address TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS customers (
        customer_id TEXT PRIMARY KEY,
        shopkeeper_id TEXT NOT NULL,
        name TEXT NOT NULL,
        phone TEXT NOT NULL UNIQUE,
        current_balance REAL DEFAULT 0.0,
        address TEXT,
        last_updated TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS products (
        sku_id TEXT PRIMARY KEY,
        shopkeeper_id TEXT NOT NULL,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        unit TEXT NOT NULL,
        pack_size TEXT NOT NULL,
        cost_price REAL NOT NULL,
        mrp REAL NOT NULL,
        selling_price REAL NOT NULL,
        stock_qty INTEGER NOT NULL,
        shelf_life_months INTEGER NOT NULL,
        batch_id TEXT,
        purchase_date TEXT NOT NULL,
        expiry_date TEXT NOT NULL,
        is_bulk_undated INTEGER DEFAULT 0,
        image_url TEXT
      );

      CREATE TABLE IF NOT EXISTS udhaar_transactions (
        transaction_id TEXT PRIMARY KEY,
        customer_id TEXT NOT NULL,
        type TEXT NOT NULL, -- DEBIT or CREDIT
        amount REAL NOT NULL,
        description TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'COMPLETED', -- COMPLETED or ADJUSTED
        parent_transaction_id TEXT,
        timestamp TEXT NOT NULL,
        FOREIGN KEY (customer_id) REFERENCES customers(customer_id)
      );

      CREATE TABLE IF NOT EXISTS orders (
        order_id TEXT PRIMARY KEY,
        shopkeeper_id TEXT NOT NULL,
        customer_id TEXT,
        customer_name TEXT NOT NULL,
        customer_phone TEXT NOT NULL,
        customer_address TEXT NOT NULL,
        source TEXT NOT NULL,
        delivery_type TEXT NOT NULL,
        items_json TEXT NOT NULL,
        status TEXT NOT NULL, -- RECEIVED, PACKED, BILLED, DELIVERED
        total REAL NOT NULL,
        created_at TEXT NOT NULL
      );
    `);
  }

  private seedIfEmpty() {
    const customerCount = (this.db.prepare('SELECT COUNT(*) as count FROM customers').get() as any)?.count || 0;
    if (customerCount === 0) {
      // Seed shopkeeper
      const sk = seedDataRaw.shopkeeper;
      this.db.prepare(`
        INSERT OR REPLACE INTO shopkeepers (shopkeeper_id, store_name, owner_name, phone, vpa, address)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(sk.shopkeeper_id, sk.store_name, sk.owner_name, sk.phone, sk.vpa, sk.address);

      // Seed products
      const insertProd = this.db.prepare(`
        INSERT OR IGNORE INTO products (sku_id, shopkeeper_id, name, category, unit, pack_size, cost_price, mrp, selling_price, stock_qty, shelf_life_months, batch_id, purchase_date, expiry_date, is_bulk_undated, image_url)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const p of seedDataRaw.products as any[]) {
        insertProd.run(
          p.sku_id, p.shopkeeper_id, p.name, p.category, p.unit, p.pack_size,
          p.cost_price, p.mrp, p.selling_price, p.stock_qty, p.shelf_life_months,
          p.batch_id || null, p.purchase_date, p.expiry_date, p.is_bulk_undated ? 1 : 0, p.image_url || null
        );
      }

      // Seed customers
      const insertCust = this.db.prepare(`
        INSERT OR IGNORE INTO customers (customer_id, shopkeeper_id, name, phone, current_balance, address, last_updated)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      for (const c of seedDataRaw.customers as any[]) {
        insertCust.run(c.customer_id, c.shopkeeper_id, c.name, c.phone, c.current_balance, c.address || null, c.last_updated);
      }

      // Seed transactions
      const insertTx = this.db.prepare(`
        INSERT OR IGNORE INTO udhaar_transactions (transaction_id, customer_id, type, amount, description, status, parent_transaction_id, timestamp)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const t of seedDataRaw.udhaar_transactions as any[]) {
        insertTx.run(t.transaction_id, t.customer_id, t.type, t.amount, t.description, t.status, t.parent_transaction_id || null, t.timestamp);
      }

      // Seed orders
      const insertOrd = this.db.prepare(`
        INSERT OR IGNORE INTO orders (order_id, shopkeeper_id, customer_id, customer_name, customer_phone, customer_address, source, delivery_type, items_json, status, total, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const o of seedDataRaw.orders as any[]) {
        insertOrd.run(
          o.order_id, o.shopkeeper_id, o.customer_id || null, o.customer_name,
          o.customer_phone, o.customer_address, o.source, o.delivery_type || 'DELIVERY',
          JSON.stringify(o.items), o.status, o.total, o.created_at
        );
      }
    }
  }

  // --- Shopkeeper ---
  getShopkeeper() {
    const row = this.db.prepare('SELECT * FROM shopkeepers LIMIT 1').get() as any;
    if (row) return row;
    return seedDataRaw.shopkeeper;
  }

  // --- Customers & Phone Number Persistence ---
  getCustomers(): Customer[] {
    const rows = this.db.prepare('SELECT * FROM customers ORDER BY current_balance DESC, last_updated DESC').all() as any[];
    return rows.map(r => ({
      customer_id: r.customer_id,
      shopkeeper_id: r.shopkeeper_id,
      name: r.name,
      phone: r.phone,
      current_balance: Number(r.current_balance),
      address: r.address || undefined,
      last_updated: r.last_updated
    }));
  }

  getCustomerById(customerId: string): Customer | undefined {
    const r = this.db.prepare('SELECT * FROM customers WHERE customer_id = ?').get(customerId) as any;
    if (!r) return undefined;
    return {
      customer_id: r.customer_id,
      shopkeeper_id: r.shopkeeper_id,
      name: r.name,
      phone: r.phone,
      current_balance: Number(r.current_balance),
      address: r.address || undefined,
      last_updated: r.last_updated
    };
  }

  getCustomerByPhone(phone: string): Customer | undefined {
    const clean = phone.replace(/[^0-9]/g, '');
    const rows = this.db.prepare('SELECT * FROM customers').all() as any[];
    const match = rows.find(r => r.phone.replace(/[^0-9]/g, '').endsWith(clean.slice(-10)));
    if (!match) return undefined;
    return {
      customer_id: match.customer_id,
      shopkeeper_id: match.shopkeeper_id,
      name: match.name,
      phone: match.phone,
      current_balance: Number(match.current_balance),
      address: match.address || undefined,
      last_updated: match.last_updated
    };
  }

  /**
   * Automatically upserts customer by phone number.
   * If customer phone already exists, updates address/name if provided.
   * If new, generates new customer_id and persists to database!
   */
  upsertCustomerByPhone(name: string, phone: string, address?: string, balance: number = 0): Customer {
    const clean = phone.trim();
    const existing = this.getCustomerByPhone(clean);

    const now = new Date().toISOString();
    if (existing) {
      this.db.prepare(`
        UPDATE customers
        SET name = COALESCE(?, name),
            address = COALESCE(?, address),
            last_updated = ?
        WHERE customer_id = ?
      `).run(name || null, address || null, now, existing.customer_id);

      return this.getCustomerById(existing.customer_id)!;
    }

    const newCustomerId = `cust_${Date.now().toString().slice(-5)}`;
    const shopkeeperId = this.getShopkeeper().shopkeeper_id;

    this.db.prepare(`
      INSERT INTO customers (customer_id, shopkeeper_id, name, phone, current_balance, address, last_updated)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(newCustomerId, shopkeeperId, name, clean, balance, address || null, now);

    return this.getCustomerById(newCustomerId)!;
  }

  // --- Digital Udhaar Khata (Append-Only) ---
  getUdhaarTransactions(customerId?: string): UdhaarTransaction[] {
    let rows: any[];
    if (customerId) {
      rows = this.db.prepare('SELECT * FROM udhaar_transactions WHERE customer_id = ? ORDER BY timestamp DESC').all(customerId) as any[];
    } else {
      rows = this.db.prepare('SELECT * FROM udhaar_transactions ORDER BY timestamp DESC LIMIT 100').all() as any[];
    }

    return rows.map(r => ({
      transaction_id: r.transaction_id,
      customer_id: r.customer_id,
      type: r.type,
      amount: Number(r.amount),
      description: r.description,
      status: r.status,
      parent_transaction_id: r.parent_transaction_id || undefined,
      timestamp: r.timestamp
    }));
  }

  addUdhaarTransaction(customerId: string, type: 'DEBIT' | 'CREDIT', amount: number, description: string): UdhaarTransaction {
    const customer = this.getCustomerById(customerId);
    if (!customer) throw new Error(`Customer ${customerId} not found`);

    const now = new Date().toISOString();
    const txId = `tx_${Date.now()}`;

    // Append transaction
    this.db.prepare(`
      INSERT INTO udhaar_transactions (transaction_id, customer_id, type, amount, description, status, parent_transaction_id, timestamp)
      VALUES (?, ?, ?, ?, ?, 'COMPLETED', NULL, ?)
    `).run(txId, customerId, type, amount, description, now);

    // Update customer running balance
    const updatedBalance = type === 'DEBIT'
      ? customer.current_balance + amount
      : Math.max(0, customer.current_balance - amount);

    this.db.prepare(`
      UPDATE customers SET current_balance = ?, last_updated = ? WHERE customer_id = ?
    `).run(updatedBalance, now, customerId);

    return {
      transaction_id: txId,
      customer_id: customerId,
      type,
      amount,
      description,
      status: 'COMPLETED',
      timestamp: now
    };
  }

  addAdjustmentEntry(parentTransactionId: string, reason: string): UdhaarTransaction {
    const original = this.db.prepare('SELECT * FROM udhaar_transactions WHERE transaction_id = ?').get(parentTransactionId) as any;
    if (!original) throw new Error('Original transaction not found');
    if (original.status === 'ADJUSTED') throw new Error('Transaction is already adjusted');

    const customer = this.getCustomerById(original.customer_id);
    if (!customer) throw new Error('Customer not found');

    const now = new Date().toISOString();
    const adjId = `tx_adj_${Date.now()}`;
    const inverseType = original.type === 'DEBIT' ? 'CREDIT' : 'DEBIT';

    // Mark original as adjusted
    this.db.prepare("UPDATE udhaar_transactions SET status = 'ADJUSTED' WHERE transaction_id = ?").run(parentTransactionId);

    // Insert linked adjustment
    this.db.prepare(`
      INSERT INTO udhaar_transactions (transaction_id, customer_id, type, amount, description, status, parent_transaction_id, timestamp)
      VALUES (?, ?, ?, ?, ?, 'COMPLETED', ?, ?)
    `).run(adjId, customer.customer_id, inverseType, original.amount, `Adjustment for ${parentTransactionId}: ${reason}`, parentTransactionId, now);

    // Update customer running balance
    const updatedBalance = inverseType === 'DEBIT'
      ? customer.current_balance + original.amount
      : Math.max(0, customer.current_balance - original.amount);

    this.db.prepare('UPDATE customers SET current_balance = ?, last_updated = ? WHERE customer_id = ?')
      .run(updatedBalance, now, customer.customer_id);

    return {
      transaction_id: adjId,
      customer_id: customer.customer_id,
      type: inverseType as any,
      amount: original.amount,
      description: `Adjustment for ${parentTransactionId}: ${reason}`,
      status: 'COMPLETED',
      parent_transaction_id: parentTransactionId,
      timestamp: now
    };
  }

  generateCustomerReminder(customerId: string) {
    const customer = this.getCustomerById(customerId);
    if (!customer) throw new Error('Customer not found');
    const shop = this.getShopkeeper();

    return buildWhatsAppReminderMessage(
      shop.store_name,
      shop.vpa,
      customer.name,
      customer.current_balance,
      customer.phone
    );
  }

  // --- Products & Inventory ---
  getProducts(category?: string, query?: string): Product[] {
    let sql = 'SELECT * FROM products';
    const params: any[] = [];
    const conditions: string[] = [];

    if (category && category !== 'All') {
      conditions.push('LOWER(category) = LOWER(?)');
      params.push(category);
    }
    if (query && query.trim()) {
      conditions.push('(LOWER(name) LIKE ? OR LOWER(category) LIKE ? OR LOWER(sku_id) LIKE ?)');
      const q = `%${query.toLowerCase().trim()}%`;
      params.push(q, q, q);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }
    sql += ' ORDER BY name ASC';

    const rows = this.db.prepare(sql).all(...params) as any[];
    return rows.map(r => ({
      sku_id: r.sku_id,
      shopkeeper_id: r.shopkeeper_id,
      name: r.name,
      category: r.category,
      unit: r.unit,
      pack_size: r.pack_size,
      cost_price: Number(r.cost_price),
      mrp: Number(r.mrp),
      selling_price: Number(r.selling_price),
      stock_qty: Number(r.stock_qty),
      shelf_life_months: Number(r.shelf_life_months),
      batch_id: r.batch_id || undefined,
      purchase_date: r.purchase_date,
      expiry_date: r.expiry_date,
      is_bulk_undated: Boolean(r.is_bulk_undated),
      image_url: r.image_url || undefined
    }));
  }

  getProductById(skuId: string): Product | undefined {
    const r = this.db.prepare('SELECT * FROM products WHERE sku_id = ?').get(skuId) as any;
    if (!r) return undefined;
    return {
      sku_id: r.sku_id,
      shopkeeper_id: r.shopkeeper_id,
      name: r.name,
      category: r.category,
      unit: r.unit,
      pack_size: r.pack_size,
      cost_price: Number(r.cost_price),
      mrp: Number(r.mrp),
      selling_price: Number(r.selling_price),
      stock_qty: Number(r.stock_qty),
      shelf_life_months: Number(r.shelf_life_months),
      batch_id: r.batch_id || undefined,
      purchase_date: r.purchase_date,
      expiry_date: r.expiry_date,
      is_bulk_undated: Boolean(r.is_bulk_undated),
      image_url: r.image_url || undefined
    };
  }

  updateStock(skuId: string, delta: number): Product | undefined {
    this.db.prepare('UPDATE products SET stock_qty = MAX(0, stock_qty + ?) WHERE sku_id = ?').run(delta, skuId);
    return this.getProductById(skuId);
  }

  approveInvoiceLines(lines: any[]): { updatedCount: number; createdCount: number } {
    let updatedCount = 0;
    let createdCount = 0;

    for (const line of lines) {
      if (line.matched_sku_id) {
        const existing = this.getProductById(line.matched_sku_id);
        if (existing) {
          this.db.prepare(`
            UPDATE products
            SET stock_qty = stock_qty + ?,
                cost_price = ?,
                mrp = ?,
                selling_price = COALESCE(?, selling_price),
                batch_id = COALESCE(?, batch_id),
                expiry_date = COALESCE(?, expiry_date)
            WHERE sku_id = ?
          `).run(line.quantity, line.cost_price, line.mrp, line.suggested_selling_price || null, line.batch_id || null, line.scanned_expiry || null, line.matched_sku_id);
          updatedCount++;
          continue;
        }
      }

      // Create new SKU
      const newSkuId = `SKU-NEW-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 100)}`;
      const nowIso = new Date().toISOString();
      const defaultShelfLife = DEFAULT_SHELF_LIFE_MONTHS[line.category] || 6;
      const calculatedExp = line.scanned_expiry
        ? new Date(line.scanned_expiry).toISOString()
        : calculateExpiryDate(nowIso, defaultShelfLife);

      this.db.prepare(`
        INSERT INTO products (sku_id, shopkeeper_id, name, category, unit, pack_size, cost_price, mrp, selling_price, stock_qty, shelf_life_months, batch_id, purchase_date, expiry_date, is_bulk_undated, image_url)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
      `).run(
        newSkuId, this.getShopkeeper().shopkeeper_id, line.name, line.category || 'General',
        line.unit || 'pack', line.pack_size || '1 unit', line.cost_price, line.mrp,
        line.suggested_selling_price || line.mrp, line.quantity, defaultShelfLife,
        line.batch_id || `BAT-${Date.now().toString().slice(-4)}`, nowIso, calculatedExp,
        'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&auto=format&fit=crop&q=80'
      );
      createdCount++;
    }

    return { updatedCount, createdCount };
  }

  logArrival(name: string, category: string, quantity: number, unit: any, packSize: string, purchaseDate: string): Product {
    const shelfLife = DEFAULT_SHELF_LIFE_MONTHS[category] || 6;
    const expiryDate = calculateExpiryDate(purchaseDate, shelfLife);
    const existing = this.db.prepare('SELECT * FROM products WHERE LOWER(TRIM(name)) = LOWER(TRIM(?)) LIMIT 1').get(name) as any;

    if (existing) {
      this.db.prepare(`
        UPDATE products SET stock_qty = stock_qty + ?, purchase_date = ?, expiry_date = ? WHERE sku_id = ?
      `).run(quantity, new Date(purchaseDate).toISOString(), expiryDate, existing.sku_id);
      return this.getProductById(existing.sku_id)!;
    }

    const newSkuId = `SKU-ARR-${Date.now().toString().slice(-4)}`;
    this.db.prepare(`
      INSERT INTO products (sku_id, shopkeeper_id, name, category, unit, pack_size, cost_price, mrp, selling_price, stock_qty, shelf_life_months, batch_id, purchase_date, expiry_date, is_bulk_undated)
      VALUES (?, ?, ?, ?, ?, ?, 45, 60, 55, ?, ?, NULL, ?, ?, 1)
    `).run(newSkuId, this.getShopkeeper().shopkeeper_id, name, category, unit, packSize, quantity, shelfLife, new Date(purchaseDate).toISOString(), expiryDate);

    return this.getProductById(newSkuId)!;
  }

  // --- Orders & Automatic Phone Number Capture ---
  getOrders(): Order[] {
    const rows = this.db.prepare('SELECT * FROM orders ORDER BY created_at DESC').all() as any[];
    return rows.map(r => ({
      order_id: r.order_id,
      shopkeeper_id: r.shopkeeper_id,
      customer_id: r.customer_id || undefined,
      customer_name: r.customer_name,
      customer_phone: r.customer_phone,
      customer_address: r.customer_address,
      source: r.source,
      delivery_type: r.delivery_type,
      items: JSON.parse(r.items_json),
      status: r.status,
      total: Number(r.total),
      created_at: r.created_at
    }));
  }

  getOrderById(orderId: string): Order | undefined {
    const r = this.db.prepare('SELECT * FROM orders WHERE order_id = ?').get(orderId) as any;
    if (!r) return undefined;
    return {
      order_id: r.order_id,
      shopkeeper_id: r.shopkeeper_id,
      customer_id: r.customer_id || undefined,
      customer_name: r.customer_name,
      customer_phone: r.customer_phone,
      customer_address: r.customer_address,
      source: r.source,
      delivery_type: r.delivery_type,
      items: JSON.parse(r.items_json),
      status: r.status,
      total: Number(r.total),
      created_at: r.created_at
    };
  }

  /**
   * Places an order AND automatically saves/upserts the customer's phone number into the database!
   */
  createOrder(orderData: Partial<Order>): Order {
    const phone = (orderData.customer_phone || '').trim();
    const name = (orderData.customer_name || 'Customer').trim();
    const address = orderData.customer_address || '';

    // Automatic customer phone persistence in database
    let customerId = orderData.customer_id;
    if (phone) {
      const customer = this.upsertCustomerByPhone(name, phone, address);
      customerId = customer.customer_id;
    }

    const orderId = `ord_${Date.now().toString().slice(-4)}`;
    const now = new Date().toISOString();
    const items = orderData.items || [];
    const total = orderData.total || items.reduce((sum, it) => sum + it.price * it.qty, 0);

    this.db.prepare(`
      INSERT INTO orders (order_id, shopkeeper_id, customer_id, customer_name, customer_phone, customer_address, source, delivery_type, items_json, status, total, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'RECEIVED', ?, ?)
    `).run(
      orderId, this.getShopkeeper().shopkeeper_id, customerId || null,
      name, phone, address, orderData.source || 'WHATSAPP',
      orderData.delivery_type || 'DELIVERY', JSON.stringify(items),
      total, now
    );

    // Decrement stock in database
    for (const item of items) {
      this.updateStock(item.sku_id, -item.qty);
    }

    return this.getOrderById(orderId)!;
  }

  updateOrderStatus(orderId: string, status: Order['status']): Order | undefined {
    this.db.prepare('UPDATE orders SET status = ? WHERE order_id = ?').run(status, orderId);
    return this.getOrderById(orderId);
  }

  // --- Live Database Inspector ---
  getDatabaseStats() {
    const customersCount = (this.db.prepare('SELECT COUNT(*) as c FROM customers').get() as any)?.c || 0;
    const ordersCount = (this.db.prepare('SELECT COUNT(*) as c FROM orders').get() as any)?.c || 0;
    const productsCount = (this.db.prepare('SELECT COUNT(*) as c FROM products').get() as any)?.c || 0;
    const transactionsCount = (this.db.prepare('SELECT COUNT(*) as c FROM udhaar_transactions').get() as any)?.c || 0;

    let fileSize = 0;
    try {
      fileSize = fs.statSync(dbPath).size;
    } catch {}

    return {
      dbPath,
      fileSizeBytes: fileSize,
      tables: {
        customers: customersCount,
        orders: ordersCount,
        products: productsCount,
        udhaar_transactions: transactionsCount
      }
    };
  }

  getTableRows(tableName: string, limit: number = 50) {
    const allowed = ['customers', 'orders', 'products', 'udhaar_transactions', 'shopkeepers'];
    if (!allowed.includes(tableName)) throw new Error('Invalid table name');
    return this.db.prepare(`SELECT * FROM ${tableName} LIMIT ?`).all(limit);
  }
}

// Global Singleton
const globalDb = new LocoGroDatabaseManager();

export default globalDb;

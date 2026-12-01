import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { testMySQLConnection, getMySQLPool, getMySQLConnectionInfo, ensureMySQLSchema } from './config/mysql.js';
import inventoryRoutes from './routes/inventoryRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import ledgerRoutes from './routes/ledgerRoutes.js';
import customerRoutes from './routes/customerRoutes.js';
import shopkeeperRoutes from './routes/shopkeeperRoutes.js';
import whatsappRoutes from './routes/whatsappRoutes.js';
import authRoutes from './routes/authRoutes.js';
import { resetMemoryStore } from './utils/memoryStore.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-user-role', 'x-role', 'role'],
}));
app.use(express.json());

// Root & Health Check
app.get('/', (req, res) => {
  res.json({
    status: 'online',
    app: 'LocoGro Express & Mongoose API (MERN)',
    version: '1.0.0',
    endpoints: [
      '/api/v1/inventory',
      '/api/v1/orders',
      '/api/v1/ledger',
      '/api/v1/shopkeeper',
      '/api/v1/whatsapp',
    ],
  });
});

app.get('/health', async (req, res) => {
  let mysqlStatus = 'unknown';
  try {
    const pool = getMySQLPool();
    await pool.query('SELECT 1');
    mysqlStatus = 'connected';
  } catch (e) {
    mysqlStatus = 'disconnected';
  }
  const mysqlInfo = getMySQLConnectionInfo();

  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    databases: {
      mongodb: {
        status: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
        name: mongoose.connection.name || 'mernapp',
      },
      mysql: {
        status: mysqlStatus,
        database: mysqlInfo.database,
        host: mysqlInfo.host,
        ssl: mysqlInfo.ssl,
      },
    },
  });
});

// Live Database Inspector endpoint (MySQL -> MongoDB -> Memory fallback)
app.get('/api/v1/database', async (req, res) => {
  const allowedTables = ['customers', 'orders', 'products', 'udhaar_transactions'];
  const requested = String(req.query.table || 'customers');
  const table = allowedTables.includes(requested) ? requested : 'customers';

  try {
    const pool = getMySQLPool();
    await ensureMySQLSchema();
    const mysqlInfo = getMySQLConnectionInfo();
    const [[cCount]] = await pool.query('SELECT COUNT(*) AS cnt FROM customers');
    const [[oCount]] = await pool.query('SELECT COUNT(*) AS cnt FROM orders');
    const [[pCount]] = await pool.query('SELECT COUNT(*) AS cnt FROM products');
    const [[uCount]] = await pool.query('SELECT COUNT(*) AS cnt FROM udhaar_transactions');
    const [rows] = await pool.query(`SELECT * FROM \`${table}\` ORDER BY id DESC LIMIT 100`);

    return res.json({
      success: true,
      engine: 'MySQL',
      stats: {
        db_path: `mysql://${mysqlInfo.host}/${mysqlInfo.database}`,
        counts: {
          customers: cCount?.cnt || 0,
          orders: oCount?.cnt || 0,
          products: pCount?.cnt || 0,
          udhaar_transactions: uCount?.cnt || 0,
        },
      },
      rows,
    });
  } catch (sqlErr) {
    // Fallback to MongoDB or MemoryStore if MySQL is offline
    if (mongoose.connection.readyState === 1) {
      const db = mongoose.connection.db;
      const collectionMap = {
        customers: 'customers',
        orders: 'orders',
        products: 'products',
        udhaar_transactions: 'udhaartransactions',
      };
      const [cCnt, oCnt, pCnt, uCnt, rows] = await Promise.all([
        db.collection('customers').countDocuments(),
        db.collection('orders').countDocuments(),
        db.collection('products').countDocuments(),
        db.collection('udhaartransactions').countDocuments(),
        db.collection(collectionMap[table]).find().sort({ _id: -1 }).limit(100).toArray(),
      ]);
      return res.json({
        success: true,
        engine: 'MongoDB',
        stats: {
          db_path: `mongodb://${mongoose.connection.host}/${mongoose.connection.name}`,
          counts: {
            customers: cCnt,
            orders: oCnt,
            products: pCnt,
            udhaar_transactions: uCnt,
          },
        },
        rows,
      });
    }

    const { memoryStore } = await import('./utils/memoryStore.js');
    const map = {
      customers: memoryStore.customers || [],
      orders: memoryStore.orders || [],
      products: memoryStore.products || [],
      udhaar_transactions: memoryStore.transactions || [],
    };
    return res.json({
      success: true,
      engine: 'MemoryStore',
      stats: {
        db_path: 'in-memory/seed-data.json',
        counts: {
          customers: (memoryStore.customers || []).length,
          orders: (memoryStore.orders || []).length,
          products: (memoryStore.products || []).length,
          udhaar_transactions: (memoryStore.transactions || []).length,
        },
      },
      rows: map[table],
    });
  }
});

app.get('/download-zip', (req, res) => {
  const zipPath = path.resolve('C:/Users/durva/Downloads/LocoGro-Complete-Project.zip');
  if (fs.existsSync(zipPath)) {
    res.download(zipPath, 'LocoGro-Complete-Project.zip');
  } else {
    res.status(404).send('Zip file not found');
  }
});

app.post('/api/v1/reset', (req, res) => {
  resetMemoryStore();
  res.json({ success: true, message: 'Store reset to fresh seed state' });
});

// API Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/inventory', inventoryRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/ledger', ledgerRoutes);
app.use('/api/v1/customers', customerRoutes);
app.use('/api/v1/shopkeeper', shopkeeperRoutes);
app.use('/api/v1/shopkeepers', shopkeeperRoutes);
app.use('/api/v1/whatsapp', whatsappRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ success: false, error: `Route not found: ${req.method} ${req.url}` });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(500).json({ success: false, error: err.message || 'Internal Server Error' });
});

// Start Server
app.listen(PORT, async () => {
  console.log(`\n🚀 LocoGro MERN Express Server running on http://localhost:${PORT}`);
  const connected = await connectDB();
  if (connected) {
    try {
      const { ensureShopCodes } = await import('./utils/shopCodeHelper.js');
      await ensureShopCodes();
    } catch (e) {
      console.warn('ShopCode migration warning:', e.message);
    }
  }
  await testMySQLConnection();
});

export default app;

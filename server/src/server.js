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
import { testMySQLConnection, getMySQLPool } from './config/mysql.js';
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
        database: 'locogro',
        host: '127.0.0.1:3306',
      },
    },
  });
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

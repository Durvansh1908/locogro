import express from 'express';
import {
  registerCustomer,
  loginCustomer,
  resetCustomerPin,
  getCurrentCustomer,
} from '../controllers/customerController.js';
import {
  getLedger,
  createCustomer,
  getCustomerTransactions,
  addTransaction,
  adjustTransaction,
  generateReminder,
} from '../controllers/ledgerController.js';

import { requireShopkeeper } from '../middleware/authMiddleware.js';

const router = express.Router();

// Customer Authentication & Account Management
router.post('/register', registerCustomer);
router.post('/login', loginCustomer);
router.post('/reset-pin', resetCustomerPin);
router.get('/me', getCurrentCustomer);

// Ledger & Store Management Compatibility (Protected for Shopkeepers)
router.get('/', requireShopkeeper, getLedger);
router.post('/', requireShopkeeper, createCustomer);
router.post('/customers', requireShopkeeper, createCustomer);
router.post('/transactions', requireShopkeeper, addTransaction);
router.post('/transactions/adjust', requireShopkeeper, adjustTransaction);
router.get('/:customerId/transactions', requireShopkeeper, getCustomerTransactions);
router.post('/:customerId/reminder', requireShopkeeper, generateReminder);

export default router;

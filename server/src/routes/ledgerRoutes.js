import express from 'express';
import {
  getLedger,
  createCustomer,
  updateCustomer,
  getCustomerTransactions,
  addTransaction,
  adjustTransaction,
  generateReminder,
} from '../controllers/ledgerController.js';
import { requireShopkeeper } from '../middleware/authMiddleware.js';

const router = express.Router();

// Route Guard: Udhaar Khata / Ledger is strictly restricted to Shopkeeper role
router.use(requireShopkeeper);

router.get('/', getLedger);
router.post('/', createCustomer);
router.post('/customers', createCustomer);
router.patch('/customers/:customerId', updateCustomer);
router.post('/transactions', addTransaction);
router.post('/transactions/adjust', adjustTransaction);
router.get('/:customerId/transactions', getCustomerTransactions);
router.post('/:customerId/reminder', generateReminder);

export default router;

import express from 'express';
import {
  getInventory,
  scanInvoice,
  approveInvoice,
  uploadCsvInventory,
  importStarterPack,
  logBulkArrival,
  updateProductStock,
  predictExpiry,
  getMlPredictions,
  createOrUpdateVoiceProduct,
  disposeStock,
  getSampleCsvTemplate,
} from '../controllers/inventoryController.js';
import { requireShopkeeper } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', getInventory);
router.get('/ml-predictions', getMlPredictions);
router.get('/sample-template', getSampleCsvTemplate);
router.get('/template', getSampleCsvTemplate);
router.post('/scan-invoice', requireShopkeeper, scanInvoice);
router.post('/approve', requireShopkeeper, approveInvoice);
router.post('/approve-invoice', requireShopkeeper, approveInvoice);
router.post('/upload-csv', requireShopkeeper, uploadCsvInventory);
router.post('/predict-expiry', predictExpiry);
router.post('/dispose-stock', requireShopkeeper, disposeStock);
router.post('/:skuId/dispose', requireShopkeeper, disposeStock);
router.post('/starter-pack', requireShopkeeper, importStarterPack);
router.post('/arrival', requireShopkeeper, logBulkArrival);
router.post('/voice-product', requireShopkeeper, createOrUpdateVoiceProduct);
router.post('/products', requireShopkeeper, createOrUpdateVoiceProduct);
router.patch('/:skuId/stock', requireShopkeeper, updateProductStock);

export default router;


import express from 'express';
import {
  getOrders,
  getOrderById,
  createOrder,
  getSubstitution,
  applySubstitution,
  updateOrderStatus,
  handleCustomerDecision,
  simulateCustomerReply,
  sendAlternativeWhatsApp,
  autoResolveDecision,
} from '../controllers/orderController.js';

const router = express.Router();

router.get('/', getOrders);
router.post('/', createOrder);
router.get('/:id', getOrderById);
router.get('/:id/substitute', getSubstitution);
router.patch('/:id/substitute', applySubstitution);
router.patch('/:id/status', updateOrderStatus);
router.post('/:id/customer-decision', handleCustomerDecision);
router.post('/:id/simulate-reply', simulateCustomerReply);
router.post('/:id/send-whatsapp', sendAlternativeWhatsApp);
router.post('/:id/auto-resolve', autoResolveDecision);

export default router;

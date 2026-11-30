import express from 'express';
import mongoose from 'mongoose';
import { Order } from '../models/Order.js';
import { WhatsAppMessage } from '../models/WhatsAppMessage.js';
import { memoryStore } from '../utils/memoryStore.js';
import { parseCustomerDecision } from '../services/aiAgent.js';
import { handleCustomerDecision } from '../controllers/orderController.js';

const router = express.Router();

/**
 * WhatsApp Webhook Endpoint (Supports Twilio & Meta format payloads)
 */
router.post('/webhook', async (req, res) => {
  try {
    // Extract message body and sender from various webhook formats
    const body = req.body.Body || req.body.text || req.body.message || '';
    const from = req.body.From || req.body.from || req.body.phone || '';
    const cleanPhone = from.replace(/[^0-9]/g, '');

    // Find the latest pending order for this customer
    let order = null;
    if (mongoose.connection.readyState === 1) {
      if (cleanPhone) {
        order = await Order.findOne({
          customer_phone: { $regex: cleanPhone.slice(-10) },
          pending_whatsapp_reply: true,
        }).sort({ createdAt: -1 });
      }
      if (!order) {
        order = await Order.findOne({ pending_whatsapp_reply: true }).sort({ createdAt: -1 });
      }
    } else {
      order = memoryStore.orders.find((o) => o.pending_whatsapp_reply);
    }

    if (!order) {
      return res.json({
        success: true,
        message: 'No pending order awaiting alternative decision.',
      });
    }

    req.params = { id: order.order_id };
    req.body = { messageText: body };

    return handleCustomerDecision(req, res);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * Get all logged WhatsApp messages
 */
router.get('/messages', async (req, res) => {
  try {
    if (mongoose.connection.readyState === 1) {
      const messages = await WhatsAppMessage.find().sort({ createdAt: -1 }).limit(50);
      return res.json({ success: true, count: messages.length, messages });
    }
    res.json({ success: true, count: 0, messages: [] });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;

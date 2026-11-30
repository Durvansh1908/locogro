import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    sku_id: { type: String, required: true },
    name: { type: String, required: true },
    qty: { type: Number, required: true, default: 1 },
    unit: { type: String, default: 'pack' },
    price: { type: Number, required: true },
    out_of_stock: { type: Boolean, default: false },
    is_crossed_out: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['ACTIVE', 'CROSSED_OUT', 'SUBSTITUTED', 'PENDING_APPROVAL'],
      default: 'ACTIVE',
    },
    substituted_from: { type: String, default: null },
    substitution_note: { type: String, default: '' },
    alternative_sku: { type: String, default: null },
    alternative_name: { type: String, default: null },
    alternative_price: { type: Number, default: 0 },
    alternative_savings: { type: Number, default: 0 },
    alternative_reason: { type: String, default: '' },
    customer_decision: {
      type: String,
      enum: ['NONE', 'PENDING', 'ACCEPTED', 'REJECTED'],
      default: 'NONE',
    },
  },
  { _id: false }
);

const whatsAppChatSchema = new mongoose.Schema(
  {
    id: { type: String, default: () => `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` },
    sender: {
      type: String,
      enum: ['AI_SYSTEM', 'SHOPKEEPER', 'CUSTOMER'],
      required: true,
    },
    message: { type: String, required: true },
    timestamp: { type: String, default: () => new Date().toISOString() },
    action_type: { type: String, default: '' },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    order_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    shopkeeper_id: {
      type: String,
      default: 'shop_12345',
      index: true,
    },
    customer_id: {
      type: String,
      default: null,
    },
    customer_name: {
      type: String,
      required: true,
      trim: true,
    },
    customer_phone: {
      type: String,
      required: true,
      trim: true,
    },
    customer_address: {
      type: String,
      default: '',
    },
    source: {
      type: String,
      enum: ['WHATSAPP', 'IN_STORE', 'VOICE', 'WEB'],
      default: 'WHATSAPP',
    },
    delivery_type: {
      type: String,
      enum: ['DELIVERY', 'PICKUP'],
      default: 'DELIVERY',
    },
    status: {
      type: String,
      enum: ['RECEIVED', 'PENDING', 'CONFIRMED', 'PREPARING', 'PACKED', 'BILLED', 'READY', 'DELIVERED', 'CANCELLED'],
      default: 'RECEIVED',
    },
    items: [orderItemSchema],
    original_total: {
      type: Number,
      default: 0,
    },
    total: {
      type: Number,
      required: true,
    },
    has_out_of_stock: {
      type: Boolean,
      default: false,
    },
    pending_whatsapp_reply: {
      type: Boolean,
      default: false,
    },
    whatsapp_chat_history: [whatsAppChatSchema],
    created_at: {
      type: String,
      default: () => new Date().toISOString(),
    },
  },
  { timestamps: true }
);

export const Order = mongoose.model('Order', orderSchema);

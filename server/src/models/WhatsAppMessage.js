import mongoose from 'mongoose';

const whatsAppMessageSchema = new mongoose.Schema(
  {
    message_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    order_id: {
      type: String,
      index: true,
      default: null,
    },
    customer_phone: {
      type: String,
      required: true,
      index: true,
    },
    shopkeeper_id: {
      type: String,
      default: 'shop_12345',
      index: true,
    },
    direction: {
      type: String,
      enum: ['INBOUND', 'OUTBOUND'],
      required: true,
    },
    sender: {
      type: String,
      enum: ['AI_SYSTEM', 'SHOPKEEPER', 'CUSTOMER'],
      required: true,
    },
    body: {
      type: String,
      required: true,
    },
    intent: {
      type: String,
      enum: ['ACCEPT_ALTERNATIVE', 'REJECT_ALTERNATIVE', 'GENERAL_QUERY', 'UNKNOWN'],
      default: 'UNKNOWN',
    },
    decision: {
      type: String,
      enum: ['ACCEPTED', 'REJECTED', 'NONE'],
      default: 'NONE',
    },
    action_type: {
      type: String,
      default: '',
    },
    raw_payload: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    processed: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

export const WhatsAppMessage = mongoose.model('WhatsAppMessage', whatsAppMessageSchema);

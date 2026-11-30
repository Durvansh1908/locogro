import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema(
  {
    customer_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    shopkeeper_id: {
      type: String,
      default: null,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    current_balance: {
      type: Number,
      default: 0,
    },
    address: {
      type: String,
      default: '',
    },
    pin: {
      type: String,
      default: '1234',
    },
    is_registered: {
      type: Boolean,
      default: true,
    },
    auth_token: {
      type: String,
      default: null,
    },
    role: {
      type: String,
      enum: ['customer', 'shopkeeper'],
      default: 'customer',
    },
    last_updated: {
      type: String,
      default: () => new Date().toISOString(),
    },
  },
  { timestamps: true }
);

export const Customer = mongoose.model('Customer', customerSchema);

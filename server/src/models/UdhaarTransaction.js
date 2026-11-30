import mongoose from 'mongoose';

const udhaarTransactionSchema = new mongoose.Schema(
  {
    transaction_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    customer_id: {
      type: String,
      required: true,
      index: true,
    },
    shopkeeper_id: {
      type: String,
      default: 'shop_12345',
      index: true,
    },
    type: {
      type: String,
      enum: ['DEBIT', 'CREDIT', 'ADJUSTMENT'],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    description: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['COMPLETED', 'ADJUSTED'],
      default: 'COMPLETED',
    },
    parent_transaction_id: {
      type: String,
      default: null,
      index: true,
    },
    adjustment_reason: {
      type: String,
      default: null,
    },
    timestamp: {
      type: String,
      default: () => new Date().toISOString(),
    },
  },
  { timestamps: true }
);

export const UdhaarTransaction = mongoose.model('UdhaarTransaction', udhaarTransactionSchema);

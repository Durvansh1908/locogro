import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    sku_id: {
      type: String,
      required: true,
      index: true,
    },
    shopkeeper_id: {
      type: String,
      default: 'shop_12345',
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    unit: {
      type: String,
      default: 'pack',
    },
    pack_size: {
      type: String,
      required: true,
    },
    cost_price: {
      type: Number,
      default: 0,
    },
    mrp: {
      type: Number,
      required: true,
    },
    selling_price: {
      type: Number,
      required: true,
    },
    stock_qty: {
      type: Number,
      required: true,
      default: 0,
    },
    shelf_life_months: {
      type: Number,
      default: 6,
    },
    batch_id: {
      type: String,
      default: '',
    },
    purchase_date: {
      type: String,
      default: () => new Date().toISOString(),
    },
    expiry_date: {
      type: String,
      default: '',
    },
    is_bulk_undated: {
      type: Boolean,
      default: false,
    },
    image_url: {
      type: String,
      default: '',
    },
    source: {
      type: String,
      default: 'MANUAL',
    },
    stocked_at: {
      type: Date,
      default: () => new Date(),
      index: true,
    },
    upload_timestamp: {
      type: Number,
      default: () => Date.now(),
    },
    predicted_shelf_life_days: {
      type: Number,
      default: null,
    },
    predicted_expiry_date: {
      type: String,
      default: '',
    },
    ml_model_version: {
      type: String,
      default: '',
    },
    ml_model_source: {
      type: String,
      default: '',
    },
    ml_status: {
      type: String,
      default: '',
    },
    ml_suggested_discount_pct: {
      type: Number,
      default: 0,
    },
    ml_matched_product: {
      type: String,
      default: '',
    },
    ml_confidence_note: {
      type: String,
      default: '',
    },
    ml_cleaning_report: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    expiry_status: {
      type: String,
      enum: ['EXPIRED', 'CRITICAL', 'EXPIRING_SOON', 'SAFE', ''],
      default: 'SAFE',
      index: true,
    },
    days_until_expiry: {
      type: Number,
      default: null,
    },
    is_disposed: {
      type: Boolean,
      default: false,
      index: true,
    },
    disposed_at: {
      type: Date,
      default: null,
    },
    disposed_reason: {
      type: String,
      default: '',
    },
    ml_variance_warning: {
      type: String,
      default: '',
    },
    batches: [
      {
        batch_id: { type: String, required: true },
        quantity: { type: Number, required: true, default: 0 },
        stocked_at: { type: Date, default: () => new Date() },
        purchase_date: { type: String, default: '' },
        expiry_date: { type: String, default: '' },
        predicted_shelf_life_days: { type: Number, default: null },
        predicted_expiry_date: { type: String, default: '' },
        expiry_status: { type: String, default: 'SAFE' },
        is_disposed: { type: Boolean, default: false },
        disposed_at: { type: Date, default: null },
        mrp: { type: Number, default: 0 },
        selling_price: { type: Number, default: 0 },
        cost_price: { type: Number, default: 0 },
      },
    ],
  },
  { timestamps: true }
);

productSchema.index({ shopkeeper_id: 1, sku_id: 1 });
productSchema.index({ shopkeeper_id: 1, stocked_at: -1 });
productSchema.index({ shopkeeper_id: 1, expiry_status: 1 });

export const Product = mongoose.model('Product', productSchema);

import mongoose from 'mongoose';

const shopkeeperSchema = new mongoose.Schema(
  {
    shopkeeper_id: {
      type: String,
      required: true,
      unique: true,
      default: 'shop_12345',
    },
    store_name: {
      type: String,
      required: true,
      default: 'Gupta General & Kirana Store',
    },
    owner_name: {
      type: String,
      required: true,
      default: 'Radheshyam Gupta',
    },
    phone: {
      type: String,
      required: true,
      default: '+918692939033',
    },
    vpa: {
      type: String,
      required: true,
      default: 'guptakirana@okaxis',
    },
    address: {
      type: String,
      required: true,
      default: 'Shop 4, Main Market, Sector 14, Gurugram, Haryana',
    },
    city: {
      type: String,
      default: 'Gurugram',
    },
    category: {
      type: String,
      default: 'General Kirana & Grocery',
    },
    pin: {
      type: String,
      default: '1234',
    },
    rating: {
      type: Number,
      default: 4.8,
    },
    total_reviews: {
      type: Number,
      default: 340,
    },
    whatsapp_enabled: {
      type: Boolean,
      default: true,
    },
    role: {
      type: String,
      default: 'shopkeeper',
    },
    auth_token: {
      type: String,
      default: '',
    },
    shop_code: {
      type: String,
      unique: true,
      sparse: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    is_active: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export const Shopkeeper = mongoose.model('Shopkeeper', shopkeeperSchema);

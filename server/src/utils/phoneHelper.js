import mongoose from 'mongoose';
import { Customer } from '../models/Customer.js';
import { Shopkeeper } from '../models/Shopkeeper.js';
import { memoryStore } from './memoryStore.js';

export const DUPLICATE_PHONE_MESSAGE = 'Number already registered. Please sign in instead.';

export function extractPhoneDigits(phone) {
  return String(phone || '').replace(/[^0-9]/g, '').slice(-10);
}

/**
 * Checks whether a 10-digit mobile number already exists in Customer or Shopkeeper records.
 */
export async function isPhoneAlreadyRegistered(cleanDigits) {
  if (!cleanDigits || cleanDigits.length < 10) return false;

  if (mongoose.connection.readyState === 1) {
    const [existingCustomer, existingShopkeeper] = await Promise.all([
      Customer.findOne({ phone: { $regex: cleanDigits } }).select('_id').lean(),
      Shopkeeper.findOne({ phone: { $regex: cleanDigits } }).select('_id').lean(),
    ]);
    return Boolean(existingCustomer || existingShopkeeper);
  }

  const inCustomers = (memoryStore.customers || []).some(
    (c) => c.phone && extractPhoneDigits(c.phone) === cleanDigits
  );
  const shopkeepersList = memoryStore.shopkeepers || (memoryStore.shopkeeper ? [memoryStore.shopkeeper] : []);
  const inShopkeepers = shopkeepersList.some(
    (s) => s.phone && extractPhoneDigits(s.phone) === cleanDigits
  );
  return inCustomers || inShopkeepers;
}

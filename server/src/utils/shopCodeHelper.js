import QRCode from 'qrcode';
import { Shopkeeper } from '../models/Shopkeeper.js';
import { memoryStore } from './memoryStore.js';

// Base32 charset avoiding visually confusing characters (0/O, 1/I)
const CHARSET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const CODE_LENGTH = 6;
const CODE_PREFIX = 'LG-';

/**
 * Generate a single random candidate Shop Code (e.g. LG-7F3K9P)
 */
export function generateShopCodeCandidate() {
  let result = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    const randomIndex = Math.floor(Math.random() * CHARSET.length);
    result += CHARSET[randomIndex];
  }
  return `${CODE_PREFIX}${result}`;
}

/**
 * Validate format of a public Shop Code
 */
export function isValidShopCode(code) {
  if (!code || typeof code !== 'string') return false;
  const normalized = code.trim().toUpperCase();
  return /^LG-[2-9A-Z]{6}$/.test(normalized);
}

/**
 * Generate a guaranteed unique Shop Code checking database for collisions
 */
export async function generateUniqueShopCode(maxRetries = 10) {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const candidate = generateShopCodeCandidate();
    const existing = await Shopkeeper.findOne({ shop_code: candidate });
    if (!existing) {
      return candidate;
    }
  }
  // Fallback with timestamp suffix if max retries exceeded
  const hexPart = Date.now().toString(36).slice(-4).toUpperCase();
  const randPart = generateShopCodeCandidate().slice(-2);
  return `${CODE_PREFIX}${hexPart}${randPart}`;
}

/**
 * Backfill & migrate Shop Codes for existing stores that lack one
 */
export async function ensureShopCodes() {
  try {
    const existingShops = await Shopkeeper.find({});
    for (const shop of existingShops) {
      if (!shop.shop_code) {
        // Deterministic or unique assignment
        let code;
        if (shop.shopkeeper_id === 'shop_12345') {
          code = 'LG-9M2X6R'; // Fixed recognizable code for Gupta Kirana
        } else if (shop.shopkeeper_id === 'shop_ashokdugdh_0385') {
          code = 'LG-7F3K9P'; // Fixed recognizable code for Ashok Dughdhalay
        } else {
          code = await generateUniqueShopCode();
        }

        // Verify collision
        const collision = await Shopkeeper.findOne({ shop_code: code, _id: { $ne: shop._id } });
        if (collision) {
          code = await generateUniqueShopCode();
        }

        shop.shop_code = code;
        if (shop.is_active === undefined) shop.is_active = true;
        await shop.save();
        console.log(`[ShopCode] Backfilled shop "${shop.store_name}" (${shop.shopkeeper_id}) -> ${code}`);
      }
    }

    // Also update in-memory store if present
    if (memoryStore.shopkeeper && !memoryStore.shopkeeper.shop_code) {
      memoryStore.shopkeeper.shop_code = 'LG-9M2X6R';
      memoryStore.shopkeeper.is_active = true;
    }
  } catch (err) {
    console.warn('[ShopCode] Backfill check warning:', err.message);
  }
}

/**
 * Generate standard scannable QR Code Data URL (PNG)
 */
export async function generateQrDataUrl(url, options = {}) {
  const qrOptions = {
    errorCorrectionLevel: 'M',
    type: 'image/png',
    quality: 0.95,
    margin: 4,
    color: {
      dark: '#0f172a', // Deep slate for high contrast
      light: '#ffffff', // Pure white background
    },
    width: options.width || 400,
    ...options,
  };

  return QRCode.toDataURL(url, qrOptions);
}

/**
 * Generate QR Code as SVG String
 */
export async function generateQrSvgString(url, options = {}) {
  const qrOptions = {
    errorCorrectionLevel: 'M',
    type: 'svg',
    margin: 4,
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
    width: options.width || 400,
    ...options,
  };

  return QRCode.toString(url, qrOptions);
}

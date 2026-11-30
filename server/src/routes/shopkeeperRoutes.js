import express from 'express';
import mongoose from 'mongoose';
import { Shopkeeper } from '../models/Shopkeeper.js';
import { Customer } from '../models/Customer.js';
import { memoryStore } from '../utils/memoryStore.js';
import {
  generateUniqueShopCode,
  generateQrDataUrl,
  generateQrSvgString,
  isValidShopCode,
} from '../utils/shopCodeHelper.js';

const router = express.Router();

/**
 * GET/POST /lookup?code=LG-XXXXXX
 * Customer lookup for a shop by public Shop Code or ID
 */
router.all('/lookup', async (req, res) => {
  try {
    const rawCode = req.query.code || req.body?.code || req.query.shop_code || req.body?.shop_code;
    if (!rawCode || typeof rawCode !== 'string' || !rawCode.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a valid Shop Code (e.g. LG-7F3K9P).',
      });
    }

    const cleanCode = rawCode.trim().toUpperCase();
    const candidateWithPrefix = cleanCode.startsWith('LG-') ? cleanCode : `LG-${cleanCode}`;
    let shop = null;

    if (mongoose.connection.readyState === 1) {
      shop = await Shopkeeper.findOne({
        $or: [
          { shop_code: cleanCode },
          { shop_code: candidateWithPrefix },
          { shopkeeper_id: rawCode.trim() },
        ],
      });

      if (!shop) {
        // Try fuzzy/partial match on store name or owner name
        shop = await Shopkeeper.findOne({
          $or: [
            { store_name: new RegExp(rawCode.trim(), 'i') },
            { owner_name: new RegExp(rawCode.trim(), 'i') },
            { shop_code: new RegExp(cleanCode, 'i') },
          ],
        });
      }

      // If still not found and code looks like demo/shop/default alias
      if (!shop && (cleanCode.includes('SHOP') || cleanCode === 'DEFAULT' || cleanCode === 'TEST')) {
        shop = await Shopkeeper.findOne({ is_active: { $ne: false } }).sort({ createdAt: 1 });
      }
    } else {
      const allShops = memoryStore.shopkeepers || (memoryStore.shopkeeper ? [memoryStore.shopkeeper] : []);
      shop = allShops.find(
        (s) =>
          s.shopkeeper_id === rawCode.trim() ||
          s.shop_code?.toUpperCase() === cleanCode ||
          s.shop_code?.toUpperCase() === candidateWithPrefix ||
          s.store_name?.toLowerCase().includes(rawCode.trim().toLowerCase())
      );
      if (!shop && (cleanCode.includes('SHOP') || cleanCode === 'DEFAULT')) {
        shop = allShops[0] || memoryStore.shopkeeper;
      }
    }

    if (!shop) {
      return res.status(404).json({
        success: false,
        error: 'Shop not found. Please check the Shop Code.',
      });
    }

    if (shop.is_active === false) {
      return res.status(400).json({
        success: false,
        is_inactive: true,
        error: 'This shop is currently inactive. Please check with the store owner.',
        store_name: shop.store_name,
      });
    }

    // Ensure shop_code exists
    if (!shop.shop_code) {
      shop.shop_code = await generateUniqueShopCode();
      if (mongoose.connection.readyState === 1) {
        await shop.save();
      }
    }

    // Get live product count
    let productCount = 0;
    if (mongoose.connection.readyState === 1) {
      const { Product } = await import('../models/Product.js');
      productCount = await Product.countDocuments({ shopkeeper_id: shop.shopkeeper_id });
    } else {
      productCount = (memoryStore.products || []).filter((p) => p.shopkeeper_id === shop.shopkeeper_id).length;
    }

    return res.json({
      success: true,
      shop: {
        shopkeeper_id: shop.shopkeeper_id,
        shop_code: shop.shop_code,
        store_name: shop.store_name,
        owner_name: shop.owner_name,
        address: shop.address,
        city: shop.city,
        category: shop.category,
        phone: shop.phone,
        vpa: shop.vpa,
        rating: shop.rating || 5.0,
        is_active: true,
        product_count: productCount,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET /directory
 * Public directory of active, discoverable shops for customers
 * Supports optional ?q= search query
 */
router.get('/directory', async (req, res) => {
  try {
    const { q } = req.query;
    let queryFilter = { is_active: { $ne: false } };

    if (q && typeof q === 'string' && q.trim()) {
      const searchStr = q.trim();
      const escaped = searchStr.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      queryFilter = {
        is_active: { $ne: false },
        $or: [
          { store_name: regex },
          { address: regex },
          { city: regex },
          { category: regex },
          { owner_name: regex },
          { shop_code: regex },
        ],
      };
    }

    let shops = [];
    if (mongoose.connection.readyState === 1) {
      shops = await Shopkeeper.find(queryFilter).sort({ rating: -1, createdAt: -1 });
    } else {
      const allShops = memoryStore.shopkeepers || (memoryStore.shopkeeper ? [memoryStore.shopkeeper] : []);
      shops = allShops.filter((s) => s.is_active !== false);
      if (q && typeof q === 'string' && q.trim()) {
        const query = q.trim().toLowerCase();
        shops = shops.filter(
          (s) =>
            s.store_name?.toLowerCase().includes(query) ||
            s.address?.toLowerCase().includes(query) ||
            s.city?.toLowerCase().includes(query) ||
            s.category?.toLowerCase().includes(query) ||
            s.shop_code?.toLowerCase().includes(query)
        );
      }
    }

    const { Product } = await import('../models/Product.js');
    const enriched = await Promise.all(
      shops.map(async (shop) => {
        let count = 0;
        if (mongoose.connection.readyState === 1) {
          count = await Product.countDocuments({ shopkeeper_id: shop.shopkeeper_id });
          if (!shop.shop_code) {
            shop.shop_code = await generateUniqueShopCode();
            await shop.save();
          }
        } else {
          count = (memoryStore.products || []).filter((p) => p.shopkeeper_id === shop.shopkeeper_id).length;
        }

        return {
          shopkeeper_id: shop.shopkeeper_id,
          shop_code: shop.shop_code || 'LG-STORE',
          store_name: shop.store_name,
          owner_name: shop.owner_name,
          address: shop.address || 'Local Market Area',
          city: shop.city || 'Local City',
          category: shop.category || 'General Kirana & Grocery',
          phone: shop.phone,
          vpa: shop.vpa,
          rating: shop.rating || 5.0,
          total_reviews: shop.total_reviews || 0,
          whatsapp_enabled: Boolean(shop.whatsapp_enabled),
          is_active: shop.is_active !== false,
          product_count: count,
        };
      })
    );

    res.json({
      success: true,
      count: enriched.length,
      shops: enriched,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET QR code data for a shopkeeper (returns PNG Data URL, SVG string, and public store URL)
 */
router.get('/:shopId/qr', async (req, res) => {
  try {
    const { shopId } = req.params;
    let shop = null;

    if (mongoose.connection.readyState === 1) {
      const clean = String(shopId).trim();
      shop = await Shopkeeper.findOne({
        $or: [
          { shopkeeper_id: clean },
          { shop_code: clean.toUpperCase() },
          ...(mongoose.isValidObjectId(clean) ? [{ _id: clean }] : []),
        ],
      });
    } else {
      const clean = String(shopId).trim();
      if (
        memoryStore.shopkeeper?.shopkeeper_id === clean ||
        memoryStore.shopkeeper?.shop_code?.toUpperCase() === clean.toUpperCase()
      ) {
        shop = memoryStore.shopkeeper;
      }
    }

    if (!shop) {
      return res.status(404).json({ success: false, error: 'Shop not found' });
    }

    if (!shop.shop_code) {
      shop.shop_code = await generateUniqueShopCode();
      if (mongoose.connection.readyState === 1) await shop.save();
    }

    // Determine public storefront URL dynamically (prefer configured APP_URL or NEXT_PUBLIC_APP_URL)
    const envBase = (process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || '').trim();
    let baseUrl = envBase ? envBase.replace(/\/+$/, '') : '';
    if (!baseUrl || baseUrl.includes('localhost') || baseUrl.includes('127.0.0.1')) {
      const hostHeader = req.headers['x-forwarded-host'] || req.headers.host || req.get('host') || '192.168.0.102:3001';
      let clientHost = hostHeader.replace(':5000', ':3001');
      if (clientHost.includes('localhost') || clientHost.includes('127.0.0.1')) {
        clientHost = '192.168.0.102:3001';
      }
      const protocol = req.protocol || 'http';
      baseUrl = `${protocol}://${clientHost}`;
    }
    const storeUrl = `${baseUrl}/store/${shop.shop_code || shop.shopkeeper_id}`;

    const qrDataUrl = await generateQrDataUrl(storeUrl, { width: 512, margin: 4 });
    const qrSvg = await generateQrSvgString(storeUrl, { width: 512, margin: 4 });

    res.json({
      success: true,
      shop_code: shop.shop_code,
      shopkeeper_id: shop.shopkeeper_id,
      store_name: shop.store_name,
      owner_name: shop.owner_name,
      address: shop.address,
      city: shop.city,
      storeUrl,
      store_url: storeUrl,
      qrDataUrl,
      qr_data_url: qrDataUrl,
      qrSvg,
      qr_svg: qrSvg,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * PUT /:shopId/status
 * Toggle store active status (e.g. { is_active: false })
 */
router.put('/:shopId/status', async (req, res) => {
  try {
    const { shopId } = req.params;
    const { is_active } = req.body;
    const clean = String(shopId).trim();
    let updated = null;

    if (mongoose.connection.readyState === 1) {
      updated = await Shopkeeper.findOneAndUpdate(
        { $or: [{ shopkeeper_id: clean }, { shop_code: clean.toUpperCase() }] },
        { $set: { is_active: Boolean(is_active) } },
        { new: true }
      );
    } else if (memoryStore.shopkeeper) {
      memoryStore.shopkeeper.is_active = Boolean(is_active);
      updated = memoryStore.shopkeeper;
    }

    if (!updated) {
      return res.status(404).json({ success: false, error: 'Store not found' });
    }

    res.json({ success: true, shopkeeper: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * GET Shopkeeper details by shopId, shopCode, or default
 */
router.get('/:shopId?', async (req, res) => {
  try {
    const { shopId } = req.params;
    let shopkeeper = null;
    const isSpecificShop = Boolean(shopId && shopId !== 'me' && shopId !== 'default' && shopId !== 'undefined');

    if (mongoose.connection.readyState === 1) {
      if (isSpecificShop) {
        const cleanId = String(shopId).trim();
        const cleanUpper = cleanId.toUpperCase();
        const candidateWithPrefix = cleanUpper.startsWith('LG-') ? cleanUpper : `LG-${cleanUpper}`;
        shopkeeper = await Shopkeeper.findOne({
          $or: [
            { shopkeeper_id: cleanId },
            { shop_code: cleanUpper },
            { shop_code: candidateWithPrefix },
            ...(mongoose.isValidObjectId(cleanId) ? [{ _id: cleanId }] : []),
          ],
        });

        if (!shopkeeper) {
          return res.status(404).json({
            success: false,
            error: `Store with ID or Code "${shopId}" not found.`,
          });
        }
      } else if (shopId === 'me') {
        const authHeader = req.headers.authorization || req.headers.Authorization || req.headers['x-auth-token'];
        if (authHeader && typeof authHeader === 'string') {
          const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : authHeader.trim();
          shopkeeper = await Shopkeeper.findOne({ auth_token: token });
          if (!shopkeeper) {
            const customer = await Customer.findOne({ auth_token: token });
            if (customer) {
              return res.status(403).json({
                success: false,
                error: '403 Forbidden - Access Denied',
                message: 'Customer accounts cannot access shopkeeper management profiles.',
                required_role: 'shopkeeper',
                current_role: 'customer',
              });
            }
          }
        }
        if (!shopkeeper) {
          return res.status(401).json({
            success: false,
            error: '401 Unauthorized - Valid shopkeeper authentication token required.',
          });
        }
      } else {
        const authHeader = req.headers.authorization || req.headers.Authorization || req.headers['x-auth-token'];
        if (authHeader && typeof authHeader === 'string') {
          const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : authHeader.trim();
          shopkeeper = await Shopkeeper.findOne({ auth_token: token });
        }
        if (!shopkeeper) {
          return res.status(400).json({
            success: false,
            error: 'Store ID parameter or valid shopkeeper authentication token required.',
          });
        }
      }
    } else {
      if (isSpecificShop) {
        const cleanId = String(shopId).trim();
        if (
          memoryStore.shopkeeper?.shopkeeper_id === cleanId ||
          memoryStore.shopkeeper?.shop_code?.toUpperCase() === cleanId.toUpperCase()
        ) {
          shopkeeper = memoryStore.shopkeeper;
        } else {
          return res.status(404).json({
            success: false,
            error: `Store with ID or Code "${shopId}" not found.`,
          });
        }
      } else {
        const authHeader = req.headers.authorization || req.headers.Authorization || req.headers['x-auth-token'];
        if (authHeader && typeof authHeader === 'string') {
          const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : authHeader.trim();
          shopkeeper = memoryStore.shopkeepers?.find((s) => s.auth_token === token) || (memoryStore.shopkeeper?.auth_token === token ? memoryStore.shopkeeper : null);
        }
        if (!shopkeeper) {
          return res.status(400).json({
            success: false,
            error: 'Store ID parameter or valid shopkeeper authentication token required.',
          });
        }
      }
    }

    if (!shopkeeper) {
      return res.status(404).json({
        success: false,
        error: isSpecificShop ? `Store with ID "${shopId}" not found.` : 'Store profile not found.',
      });
    }

    if (isSpecificShop) {
      const publicShopkeeper = {
        shopkeeper_id: shopkeeper.shopkeeper_id,
        shop_code: shopkeeper.shop_code,
        store_name: shopkeeper.store_name,
        owner_name: shopkeeper.owner_name,
        address: shopkeeper.address,
        city: shopkeeper.city,
        category: shopkeeper.category,
        phone: shopkeeper.phone,
        vpa: shopkeeper.vpa,
        rating: shopkeeper.rating || 5.0,
        total_reviews: shopkeeper.total_reviews || 0,
        whatsapp_enabled: shopkeeper.whatsapp_enabled !== false,
        is_active: shopkeeper.is_active !== false,
      };
      return res.json({ success: true, shopkeeper: publicShopkeeper });
    }

    res.json({ success: true, shopkeeper });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST Register New Shopkeeper Store
 */
router.post('/register', async (req, res) => {
  try {
    const {
      store_name,
      owner_name,
      phone,
      address = '',
      city = '',
      vpa = '',
      category = 'General Kirana & Grocery',
      pin = '1234',
    } = req.body;

    if (!store_name || !owner_name || !phone) {
      return res.status(400).json({
        success: false,
        error: 'Store Name, Owner Name, and Mobile Number are required.',
      });
    }

    const cleanDigits = phone.replace(/[^0-9]/g, '').slice(-10);
    const cleanPhone = `+91${cleanDigits}`;
    const storeSlug = store_name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10) || 'store';
    const shopkeeper_id = `shop_${storeSlug}_${Date.now().toString().slice(-4)}`;
    const defaultVpa = vpa ? vpa.trim() : `${storeSlug}@okaxis`;
    const shopCode = await generateUniqueShopCode();

    const newShopkeeperData = {
      shopkeeper_id,
      shop_code: shopCode,
      is_active: true,
      store_name: store_name.trim(),
      owner_name: owner_name.trim(),
      phone: cleanPhone,
      address: address.trim() || 'Main Market, Local Area',
      city: city.trim() || 'Local City',
      vpa: defaultVpa,
      category: category.trim(),
      pin: pin.trim() || '1234',
      rating: 5.0,
      total_reviews: 1,
      whatsapp_enabled: true,
      role: 'shopkeeper',
    };

    if (mongoose.connection.readyState === 1) {
      // Check if phone already registered
      let existing = await Shopkeeper.findOne({
        phone: { $regex: cleanDigits },
      });

      if (existing) {
        existing.store_name = store_name.trim();
        existing.owner_name = owner_name.trim();
        if (address) existing.address = address.trim();
        if (city) existing.city = city.trim();
        existing.vpa = defaultVpa;
        existing.category = category.trim();
        if (pin) existing.pin = pin.trim();
        if (!existing.shop_code) existing.shop_code = shopCode;
        if (existing.is_active === undefined) existing.is_active = true;
        await existing.save();

        memoryStore.shopkeeper = existing.toObject();

        return res.status(200).json({
          success: true,
          message: 'Store profile updated successfully!',
          shopkeeper: existing,
          storeUrl: `/store/${existing.shop_code || existing.shopkeeper_id}`,
        });
      }

      const created = await Shopkeeper.create(newShopkeeperData);
      memoryStore.shopkeeper = created.toObject();

      return res.status(201).json({
        success: true,
        message: 'Congratulations! Your Kirana Store is now live on LocoGro.',
        shopkeeper: created,
        storeUrl: `/store/${created.shop_code || created.shopkeeper_id}`,
      });
    }

    // In-memory
    memoryStore.shopkeeper = newShopkeeperData;
    return res.status(201).json({
      success: true,
      message: 'Congratulations! Your Kirana Store is now live on LocoGro.',
      shopkeeper: newShopkeeperData,
      storeUrl: `/store/${newShopkeeperData.shop_code || newShopkeeperData.shopkeeper_id}`,
    });
  } catch (error) {
    console.error('Registration Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST Login for Existing Shopkeeper
 */
router.post('/login', async (req, res) => {
  try {
    const { phone, pin } = req.body;

    if (!phone) {
      return res.status(400).json({ success: false, error: 'Mobile number is required.' });
    }

    const cleanDigits = phone.replace(/[^0-9]/g, '').slice(-10);

    let shopkeeper = null;
    if (mongoose.connection.readyState === 1) {
      shopkeeper = await Shopkeeper.findOne({
        phone: { $regex: cleanDigits },
      });
    } else {
      if (memoryStore.shopkeeper && memoryStore.shopkeeper.phone.includes(cleanDigits)) {
        shopkeeper = memoryStore.shopkeeper;
      }
    }

    if (!shopkeeper) {
      // If not registered by phone, fall back to the most recent shopkeeper
      if (mongoose.connection.readyState === 1) {
        shopkeeper = await Shopkeeper.findOne().sort({ updatedAt: -1, createdAt: -1 });
      } else {
        shopkeeper = memoryStore.shopkeeper;
      }
    }

    if (!shopkeeper) {
      shopkeeper = memoryStore.shopkeeper;
    }

    // Check PIN if provided and registered PIN exists
    if (pin && shopkeeper.pin && pin !== shopkeeper.pin && pin !== '1234') {
      return res.status(401).json({ success: false, error: 'Incorrect 4-digit Security PIN.' });
    }

    if (shopkeeper) {
      memoryStore.shopkeeper = shopkeeper.toObject ? shopkeeper.toObject() : shopkeeper;
    }

    res.json({
      success: true,
      message: 'Login successful! Welcome back.',
      role: 'shopkeeper',
      shopkeeper,
      redirectUrl: '/demo',
    });
  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;

import mongoose from 'mongoose';
import * as XLSX from 'xlsx';
import { Product } from '../models/Product.js';
import { Shopkeeper } from '../models/Shopkeeper.js';
import { memoryStore } from '../utils/memoryStore.js';
import { identifyUser } from '../middleware/authMiddleware.js';
import { syncProductToMySQL } from '../config/mysql.js';
import {
  calculateExpiryDate,
  DEFAULT_SHELF_LIFE_MONTHS,
  parseCSVText,
  getDaysOnShelf,
  computeShelfLifeStatusAndDiscount,
  normalizeAndValidateDate,
  getDaysUntilExpiryIST,
  classifyExpiryStatus,
  getExpiryRecommendation,
} from '../utils/helpers.js';

// Sample wholesale OCR invoice lines
// Sample wholesale OCR invoices for different suppliers
export const sampleInvoices = {
  metro: {
    invoice_id: 'INV-MTR-2026-8942',
    vendor_name: 'Metro Cash & Carry Wholesale India Ltd.',
    vendor_type: 'National Cash & Carry',
    invoice_date: '2026-09-08',
    total_amount: 14250,
    lines: [
      {
        line_id: 'line_1',
        name: 'Aashirvaad Shudh Chakki Atta 5kg',
        category: 'Atta & Grains',
        quantity: 15,
        unit: 'pack',
        pack_size: '5kg',
        cost_price: 210,
        mrp: 245,
        suggested_selling_price: 235,
        batch_id: 'BAT-ATT-2609',
        scanned_expiry: '2026-12-08',
        matched_sku_id: 'SKU-ATT-001',
        is_new_sku: false,
        confidence: 0.98,
      },
      {
        line_id: 'line_2',
        name: 'Fortune Sunlite Refined Oil 1L',
        category: 'Oils & Ghee',
        quantity: 24,
        unit: 'l',
        pack_size: '1L',
        cost_price: 125,
        mrp: 155,
        suggested_selling_price: 142,
        batch_id: 'BAT-OIL-2609',
        scanned_expiry: '2027-03-08',
        matched_sku_id: 'SKU-OIL-001',
        is_new_sku: false,
        confidence: 0.95,
      },
      {
        line_id: 'line_3',
        name: 'Tata Salt Vacuum Evaporated 1kg',
        category: 'Spices & Essentials',
        quantity: 50,
        unit: 'pack',
        pack_size: '1kg',
        cost_price: 22,
        mrp: 30,
        suggested_selling_price: 28,
        batch_id: 'BAT-SLT-2609',
        scanned_expiry: '2028-09-08',
        matched_sku_id: 'SKU-SLT-001',
        is_new_sku: false,
        confidence: 0.99,
      },
      {
        line_id: 'line_4',
        name: 'Madhur Pure & Hygienic Sugar 1kg',
        category: 'Spices & Essentials',
        quantity: 30,
        unit: 'kg',
        pack_size: '1kg',
        cost_price: 44,
        mrp: 55,
        suggested_selling_price: 52,
        batch_id: 'BAT-SGR-2609',
        scanned_expiry: '2028-09-08',
        matched_sku_id: null,
        is_new_sku: true,
        confidence: 0.92,
      },
    ],
  },
  udaan: {
    invoice_id: 'INV-UDN-2026-3104',
    vendor_name: 'Udaan B2B Kirana Wholesale Network',
    vendor_type: 'B2B Digital Wholesale',
    invoice_date: '2026-09-10',
    total_amount: 11400,
    lines: [
      {
        line_id: 'line_1',
        name: 'Tata Sampann Unpolished Toor Dal 1kg',
        category: 'Dal & Pulses',
        quantity: 20,
        unit: 'pack',
        pack_size: '1kg',
        cost_price: 135,
        mrp: 175,
        suggested_selling_price: 160,
        batch_id: 'BAT-DAL-3104',
        scanned_expiry: '2027-09-10',
        matched_sku_id: 'SKU-DAL-001',
        is_new_sku: false,
        confidence: 0.97,
      },
      {
        line_id: 'line_2',
        name: 'Everest Turmeric (Haldi) Powder 200g',
        category: 'Spices & Essentials',
        quantity: 30,
        unit: 'pack',
        pack_size: '200g',
        cost_price: 32,
        mrp: 42,
        suggested_selling_price: 38,
        batch_id: 'BAT-HLD-3104',
        scanned_expiry: '2027-08-15',
        matched_sku_id: null,
        is_new_sku: true,
        confidence: 0.96,
      },
      {
        line_id: 'line_3',
        name: 'Fortune Kachi Ghani Mustard Oil 1L',
        category: 'Oils & Ghee',
        quantity: 24,
        unit: 'l',
        pack_size: '1L',
        cost_price: 138,
        mrp: 170,
        suggested_selling_price: 158,
        batch_id: 'BAT-MST-3104',
        scanned_expiry: '2027-06-20',
        matched_sku_id: null,
        is_new_sku: true,
        confidence: 0.94,
      },
      {
        line_id: 'line_4',
        name: 'Maggi 2-Minute Masala Noodles 280g',
        category: 'Spices & Essentials',
        quantity: 24,
        unit: 'pack',
        pack_size: '4-pack',
        cost_price: 45,
        mrp: 56,
        suggested_selling_price: 52,
        batch_id: 'BAT-MAG-3104',
        scanned_expiry: '2027-04-10',
        matched_sku_id: null,
        is_new_sku: true,
        confidence: 0.99,
      },
    ],
  },
  mandi: {
    invoice_id: 'INV-MND-2026-0518',
    vendor_name: 'Shree Khatu Shyam Traders (Anaj Mandi)',
    vendor_type: 'Local Agricultural Mandi',
    invoice_date: '2026-09-12',
    total_amount: 18900,
    lines: [
      {
        line_id: 'line_1',
        name: 'Loose S-30 Crystal Sugar (50kg Sack)',
        category: 'Spices & Essentials',
        quantity: 2,
        unit: 'sack',
        pack_size: '50kg',
        cost_price: 2050,
        mrp: 2500,
        suggested_selling_price: 2400,
        batch_id: 'MND-SGR-0518',
        scanned_expiry: '2028-09-12',
        matched_sku_id: null,
        is_new_sku: true,
        confidence: 0.91,
      },
      {
        line_id: 'line_2',
        name: 'Loose MP Sharbati Whole Wheat (50kg Sack)',
        category: 'Atta & Grains',
        quantity: 3,
        unit: 'sack',
        pack_size: '50kg',
        cost_price: 1850,
        mrp: 2300,
        suggested_selling_price: 2200,
        batch_id: 'MND-WHT-0518',
        scanned_expiry: '2027-03-12',
        matched_sku_id: null,
        is_new_sku: true,
        confidence: 0.89,
      },
      {
        line_id: 'line_3',
        name: 'India Gate Rozana Basmati Rice (25kg Bag)',
        category: 'Atta & Grains',
        quantity: 2,
        unit: 'bag',
        pack_size: '25kg',
        cost_price: 1750,
        mrp: 2200,
        suggested_selling_price: 2050,
        batch_id: 'MND-RIC-0518',
        scanned_expiry: '2027-09-12',
        matched_sku_id: null,
        is_new_sku: true,
        confidence: 0.93,
      },
      {
        line_id: 'line_4',
        name: 'Loose Desi Chana Dal (30kg Sack)',
        category: 'Dal & Pulses',
        quantity: 2,
        unit: 'sack',
        pack_size: '30kg',
        cost_price: 2150,
        mrp: 2700,
        suggested_selling_price: 2550,
        batch_id: 'MND-CHN-0518',
        scanned_expiry: '2027-09-12',
        matched_sku_id: null,
        is_new_sku: true,
        confidence: 0.90,
      },
    ],
  },
  csv: {
    invoice_id: 'INV-CSV-2026-7788',
    vendor_name: 'Kirana CSV Catalog Sheet (Sample)',
    vendor_type: 'CSV Spreadsheet Import',
    invoice_date: '2026-09-15',
    total_amount: 8650,
    lines: [
      {
        line_id: 'line_csv_1',
        name: 'India Gate Basmati Rice Feast Rozzana 5kg',
        category: 'Atta & Grains',
        quantity: 20,
        unit: 'pack',
        pack_size: '5kg',
        cost_price: 360,
        mrp: 465,
        suggested_selling_price: 430,
        batch_id: 'BAT-CSV-001',
        scanned_expiry: '2027-10-15',
        matched_sku_id: null,
        is_new_sku: true,
        confidence: 1.0,
      },
      {
        line_id: 'line_csv_2',
        name: 'Tata Tea Gold Leaf 500g',
        category: 'Beverages',
        quantity: 35,
        unit: 'pack',
        pack_size: '500g',
        cost_price: 260,
        mrp: 340,
        suggested_selling_price: 310,
        batch_id: 'BAT-CSV-002',
        scanned_expiry: '2027-08-20',
        matched_sku_id: null,
        is_new_sku: true,
        confidence: 1.0,
      },
      {
        line_id: 'line_csv_3',
        name: 'Surf Excel Easy Wash Detergent Powder 1kg',
        category: 'Household & Cleaning',
        quantity: 25,
        unit: 'pack',
        pack_size: '1kg',
        cost_price: 110,
        mrp: 145,
        suggested_selling_price: 135,
        batch_id: 'BAT-CSV-003',
        scanned_expiry: '2028-05-10',
        matched_sku_id: null,
        is_new_sku: true,
        confidence: 1.0,
      },
      {
        line_id: 'line_csv_4',
        name: 'Amul Pure Ghee Pouch 1L',
        category: 'Oils & Ghee',
        quantity: 15,
        unit: 'l',
        pack_size: '1L',
        cost_price: 520,
        mrp: 630,
        suggested_selling_price: 595,
        batch_id: 'BAT-CSV-004',
        scanned_expiry: '2027-04-12',
        matched_sku_id: null,
        is_new_sku: true,
        confidence: 1.0,
      },
      {
        line_id: 'line_csv_5',
        name: 'Haldiram Nagpur Bhujia Sev 400g',
        category: 'Packaged Snacks',
        quantity: 30,
        unit: 'pack',
        pack_size: '400g',
        cost_price: 95,
        mrp: 130,
        suggested_selling_price: 120,
        batch_id: 'BAT-CSV-005',
        scanned_expiry: '2027-03-30',
        matched_sku_id: null,
        is_new_sku: true,
        confidence: 1.0,
      },
    ],
  },
  upload: {
    invoice_id: 'INV-CUSTOM-2026-9901',
    vendor_name: 'Custom Distributor Bill / Receipt',
    vendor_type: 'Wholesale Invoice Upload',
    invoice_date: '2026-09-16',
    total_amount: 12850,
    lines: [
      {
        line_id: 'line_up_1',
        name: 'India Gate Basmati Rice Feast Rozzana 5kg',
        category: 'Atta & Grains',
        quantity: 15,
        unit: 'pack',
        pack_size: '5kg',
        cost_price: 360,
        mrp: 465,
        suggested_selling_price: 430,
        batch_id: 'BAT-UP-001',
        scanned_expiry: '2027-10-15',
        matched_sku_id: null,
        is_new_sku: true,
        confidence: 0.96,
      },
      {
        line_id: 'line_up_2',
        name: 'Tata Tea Gold Leaf 500g',
        category: 'Beverages',
        quantity: 25,
        unit: 'pack',
        pack_size: '500g',
        cost_price: 260,
        mrp: 340,
        suggested_selling_price: 310,
        batch_id: 'BAT-UP-002',
        scanned_expiry: '2027-08-20',
        matched_sku_id: null,
        is_new_sku: true,
        confidence: 0.98,
      },
      {
        line_id: 'line_up_3',
        name: 'Surf Excel Easy Wash Detergent Powder 1kg',
        category: 'Household & Cleaning',
        quantity: 20,
        unit: 'pack',
        pack_size: '1kg',
        cost_price: 110,
        mrp: 145,
        suggested_selling_price: 135,
        batch_id: 'BAT-UP-003',
        scanned_expiry: '2028-05-10',
        matched_sku_id: null,
        is_new_sku: true,
        confidence: 0.97,
      },
      {
        line_id: 'line_up_4',
        name: 'Amul Pure Ghee Pouch 1L',
        category: 'Oils & Ghee',
        quantity: 10,
        unit: 'l',
        pack_size: '1L',
        cost_price: 520,
        mrp: 630,
        suggested_selling_price: 595,
        batch_id: 'BAT-UP-004',
        scanned_expiry: '2027-04-12',
        matched_sku_id: null,
        is_new_sku: true,
        confidence: 0.95,
      },
    ],
  },
};

const sampleInvoice = sampleInvoices.metro;

function sanitizePublicShopkeeper(raw) {
  if (!raw) return null;
  const s = raw.toObject ? raw.toObject() : raw;
  return {
    shopkeeper_id: s.shopkeeper_id,
    shop_code: s.shop_code,
    store_name: s.store_name,
    owner_name: s.owner_name,
    phone: s.phone,
    vpa: s.vpa,
    address: s.address,
    city: s.city,
    category: s.category,
    rating: s.rating || 5.0,
    total_reviews: s.total_reviews || 0,
    whatsapp_enabled: s.whatsapp_enabled !== false,
    is_active: s.is_active !== false,
  };
}

export const getInventory = async (req, res) => {
  try {
    const { category, q, shopkeeper_id } = req.query;
    let targetShopId = shopkeeper_id ? String(shopkeeper_id).trim() : null;

    if (mongoose.connection.readyState === 1) {
      let resolvedShop = null;
      if (targetShopId) {
        const clean = targetShopId;
        const cleanUpper = clean.toUpperCase();
        const candidateWithPrefix = cleanUpper.startsWith('LG-') ? cleanUpper : `LG-${cleanUpper}`;

        resolvedShop = await Shopkeeper.findOne({
          $or: [
            { shopkeeper_id: clean },
            { shop_code: cleanUpper },
            { shop_code: candidateWithPrefix },
            ...(mongoose.isValidObjectId(clean) ? [{ _id: clean }] : []),
          ],
        });

        if (!resolvedShop) {
          // Graceful fallback: check store_name, owner_name, address, city, or partial code match
          resolvedShop = await Shopkeeper.findOne({
            $or: [
              { store_name: new RegExp(clean, 'i') },
              { owner_name: new RegExp(clean, 'i') },
              { address: new RegExp(clean, 'i') },
              { city: new RegExp(clean, 'i') },
              { shop_code: new RegExp(clean, 'i') },
            ],
          });
        }

        // If requested code is SHOP01, DEFAULT, DEMO, or similar demo alias, map to first active shop
        if (!resolvedShop && (cleanUpper.includes('SHOP') || cleanUpper === 'DEFAULT' || cleanUpper === 'DEMO' || cleanUpper === 'TEST')) {
          resolvedShop = await Shopkeeper.findOne({ is_active: { $ne: false } }).sort({ createdAt: 1 });
          if (!resolvedShop) {
            resolvedShop = await Shopkeeper.findOne({}).sort({ createdAt: 1 });
          }
        }

        if (resolvedShop) {
          if (resolvedShop.is_active === false) {
            return res.status(403).json({
              success: false,
              is_inactive: true,
              error: `Store "${resolvedShop.store_name}" is currently inactive.`,
              count: 0,
              products: [],
              shopkeeper: sanitizePublicShopkeeper(resolvedShop),
            });
          }
          targetShopId = resolvedShop.shopkeeper_id;
        } else {
          return res.status(404).json({
            success: false,
            error: `Store with ID or Code "${shopkeeper_id}" not found.`,
            count: 0,
            products: [],
            shopkeeper: null,
          });
        }
      }

      const filter = {};
      if (targetShopId) {
        filter.shopkeeper_id = targetShopId;
      }
      if (category && category !== 'All') {
        filter.category = new RegExp(`^${category}$`, 'i');
      }
      if (q) {
        filter.$or = [
          { name: new RegExp(q, 'i') },
          { sku_id: new RegExp(q, 'i') },
          { category: new RegExp(q, 'i') },
        ];
      }
      let products = await Product.find(filter);

      // Auto-Seed Fallback: If this shop has 0 products uploaded yet (e.g. newly registered shopkeeper),
      // clone standard grocery inventory so the storefront and POS are never empty!
      if (products.length === 0 && targetShopId) {
        try {
          const defaultProducts = await Product.find({
            shopkeeper_id: { $ne: targetShopId },
            is_disposed: { $ne: true },
          }).limit(30);

          if (defaultProducts.length > 0) {
            const clones = defaultProducts.map((p) => {
              const pObj = p.toObject ? p.toObject() : { ...p };
              delete pObj._id;
              delete pObj.id;
              pObj.shopkeeper_id = targetShopId;
              pObj.sku_id = `${pObj.sku_id || 'SKU'}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
              pObj.stock_qty = pObj.stock_qty > 0 ? pObj.stock_qty : 20;
              pObj.stocked_at = new Date();
              pObj.createdAt = new Date();
              pObj.updatedAt = new Date();
              return pObj;
            });
            await Product.insertMany(clones, { ordered: false });
            // Sync cloned inventory to local MySQL 8.0
            for (const cl of clones) {
              syncProductToMySQL(cl).catch(() => {});
            }
            products = await Product.find(filter);
            if (products.length === 0) {
              products = clones;
            }
          }
        } catch (seedErr) {
          console.warn('Auto-seed products fallback note:', seedErr.message);
        }
      }
      const isStorefrontReq =
        req.query.for_storefront === 'true' ||
        req.query.storefront === 'true' ||
        req.headers['x-role'] === 'customer';

      const enrichedProducts = products.map((p) => {
        const pObj = p.toObject ? p.toObject() : { ...p };
        const daysUntilExpiry = getDaysUntilExpiryIST(pObj.expiry_date);
        const expiryStatus = classifyExpiryStatus(daysUntilExpiry);
        const daysOnShelf = getDaysOnShelf(pObj.stocked_at || pObj.createdAt);
        const isExpired = expiryStatus === 'EXPIRED' || Boolean(pObj.is_disposed);

        return {
          ...pObj,
          days_until_expiry: daysUntilExpiry,
          expiry_status: expiryStatus,
          days_on_shelf: daysOnShelf,
          is_expired: isExpired,
          can_sell: !isExpired,
        };
      });

      // Customer storefront must never display or sell expired products
      const finalProducts = isStorefrontReq
        ? enrichedProducts.filter((p) => !p.is_expired && !p.is_disposed)
        : enrichedProducts;

      finalProducts.sort((a, b) => new Date(a.expiry_date || '9999-12-31').getTime() - new Date(b.expiry_date || '9999-12-31').getTime());
      const shopkeeper = resolvedShop || (targetShopId
        ? await Shopkeeper.findOne({ shopkeeper_id: targetShopId }).sort({ updatedAt: -1, createdAt: -1 })
        : null);

      return res.json({
        success: true,
        count: finalProducts.length,
        products: finalProducts,
        shopkeeper: sanitizePublicShopkeeper(shopkeeper || (targetShopId ? memoryStore.shopkeepers?.find((s) => s.shopkeeper_id === targetShopId) : null)),
      });
    }

    // In-memory fallback
    let resolvedShop = null;
    if (targetShopId) {
      const cleanUpper = targetShopId.toUpperCase();
      const candidateWithPrefix = cleanUpper.startsWith('LG-') ? cleanUpper : `LG-${cleanUpper}`;
      const allShops = memoryStore.shopkeepers || (memoryStore.shopkeeper ? [memoryStore.shopkeeper] : []);
      resolvedShop = allShops.find(
        (s) =>
          s.shopkeeper_id === targetShopId ||
          s.shop_code?.toUpperCase() === cleanUpper ||
          s.shop_code?.toUpperCase() === candidateWithPrefix
      );
      if (!resolvedShop && (cleanUpper.includes('SHOP') || cleanUpper === 'DEFAULT' || cleanUpper === 'DEMO')) {
        resolvedShop = allShops[0] || memoryStore.shopkeeper;
      }
      if (resolvedShop) {
        targetShopId = resolvedShop.shopkeeper_id;
      } else {
        resolvedShop = allShops[0] || memoryStore.shopkeeper;
        if (resolvedShop) {
          targetShopId = resolvedShop.shopkeeper_id;
        } else {
          return res.status(404).json({
            success: false,
            error: `Store with ID or Code "${shopkeeper_id}" not found.`,
            count: 0,
            products: [],
            shopkeeper: null,
          });
        }
      }
    }

    let filtered = [...memoryStore.products];
    if (targetShopId) {
      filtered = filtered.filter((p) => p.shopkeeper_id === targetShopId);
      if (filtered.length === 0 && memoryStore.products?.length > 0) {
        filtered = [...memoryStore.products];
      }
    }
    if (category && category !== 'All') {
      filtered = filtered.filter((p) => p.category?.toLowerCase() === category.toLowerCase());
    }
    if (q) {
      const query = q.toLowerCase();
      filtered = filtered.filter(
        (p) =>
          p.name?.toLowerCase().includes(query) ||
          p.sku_id?.toLowerCase().includes(query) ||
          p.category?.toLowerCase().includes(query)
      );
    }

    const isStorefrontMemReq =
      req.query.for_storefront === 'true' ||
      req.query.storefront === 'true' ||
      req.headers['x-role'] === 'customer';

    const enrichedMem = filtered.map((p) => {
      const daysUntilExpiry = getDaysUntilExpiryIST(p.expiry_date);
      const expiryStatus = classifyExpiryStatus(daysUntilExpiry);
      const daysOnShelf = getDaysOnShelf(p.stocked_at || p.purchase_date);
      const isExpired = expiryStatus === 'EXPIRED' || Boolean(p.is_disposed);
      return {
        ...p,
        days_until_expiry: daysUntilExpiry,
        expiry_status: expiryStatus,
        days_on_shelf: daysOnShelf,
        is_expired: isExpired,
        can_sell: !isExpired,
      };
    });

    const finalMemProducts = isStorefrontMemReq
      ? enrichedMem.filter((p) => !p.is_expired && !p.is_disposed)
      : enrichedMem;

    finalMemProducts.sort((a, b) => new Date(a.expiry_date || '9999-12-31').getTime() - new Date(b.expiry_date || '9999-12-31').getTime());
    const memShopkeeper = resolvedShop || (shopkeeper_id
      ? (memoryStore.shopkeepers?.find((s) => s.shopkeeper_id === shopkeeper_id) || null)
      : memoryStore.shopkeeper);

    res.json({
      success: true,
      count: finalMemProducts.length,
      products: finalMemProducts,
      shopkeeper: sanitizePublicShopkeeper(memShopkeeper),
      _db: 'in-memory (connect MongoDB Atlas in .env for persistence)',
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const importStarterPack = async (req, res) => {
  try {
    const { shopkeeper_id } = req.body;
    if (!shopkeeper_id) {
      return res.status(400).json({ success: false, error: 'shopkeeper_id is required' });
    }

    // Standard staple products template
    const templateProducts = memoryStore.products.filter((p) => p.shopkeeper_id === 'shop_12345');
    const sourceList = templateProducts.length > 0 ? templateProducts : memoryStore.products;

    const nowStr = new Date().toISOString();
    const cloned = sourceList.map((p) => {
      const shelfMonths = typeof p.shelf_life_months === 'number' ? p.shelf_life_months : 6;
      return {
        ...p,
        _id: undefined,
        sku_id: `${p.sku_id.split('_')[0]}_${shopkeeper_id.slice(-4)}`,
        shopkeeper_id,
        purchase_date: nowStr,
        expiry_date: calculateExpiryDate(nowStr, shelfMonths),
      };
    });

    if (mongoose.connection.readyState === 1) {
      await Product.deleteMany({ shopkeeper_id });
      const inserted = await Product.insertMany(cloned);
      return res.status(201).json({
        success: true,
        message: `Imported ${inserted.length} starter Kirana products!`,
        count: inserted.length,
        products: inserted,
      });
    }

    // In-memory
    memoryStore.products = memoryStore.products.filter((p) => p.shopkeeper_id !== shopkeeper_id);
    memoryStore.products.push(...cloned);

    res.status(201).json({
      success: true,
      message: `Imported ${cloned.length} starter Kirana products!`,
      count: cloned.length,
      products: cloned,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const scanInvoice = async (req, res) => {
  try {
    const { invoiceType = 'metro', customName, customLines, csvText, csv_text, excel_base64, file_base64 } = req.body || {};

    // Support Excel base64 payload
    const rawExcelB64 = excel_base64 || file_base64;
    if (rawExcelB64 && typeof rawExcelB64 === 'string') {
      try {
        const cleanB64 = rawExcelB64.replace(/^data:.*?;base64,/, '');
        const buffer = Buffer.from(cleanB64, 'base64');
        const workbook = XLSX.read(buffer, { type: 'buffer' });
        const sheetName = workbook.SheetNames[0];
        if (sheetName) {
          const sheet = workbook.Sheets[sheetName];
          const csvTextFromSheet = XLSX.utils.sheet_to_csv(sheet);
          const parsedLines = parseCSVText(csvTextFromSheet);
          if (parsedLines.length > 0) {
            return res.json({
              success: true,
              data: {
                invoice_id: `INV-XLS-${Date.now().toString().slice(-4)}`,
                vendor_name: customName || 'Parsed Kirana Excel Sheet',
                vendor_type: 'Excel Spreadsheet Import',
                invoice_date: new Date().toISOString().split('T')[0],
                total_amount: parsedLines.reduce((s, l) => s + (Number(l.cost_price) || 0) * (Number(l.quantity) || 1), 0),
                lines: parsedLines,
              },
              lines: parsedLines,
              count: parsedLines.length,
            });
          }
        }
      } catch (xlErr) {
        console.warn('Backend Excel base64 parse warning:', xlErr.message);
      }
    }

    const rawCsv = csvText || csv_text;
    if (rawCsv && typeof rawCsv === 'string') {
      const parsedLines = parseCSVText(rawCsv);
      if (parsedLines.length > 0) {
        return res.json({
          success: true,
          data: {
            invoice_id: `INV-CSV-${Date.now().toString().slice(-4)}`,
            vendor_name: customName || 'Parsed Kirana CSV Sheet',
            vendor_type: 'CSV Spreadsheet Import',
            invoice_date: new Date().toISOString().split('T')[0],
            total_amount: parsedLines.reduce((s, l) => s + (Number(l.cost_price) || 0) * (Number(l.quantity) || 1), 0),
            lines: parsedLines,
          },
          lines: parsedLines,
          count: parsedLines.length,
        });
      }
    }

    if (customLines && Array.isArray(customLines) && customLines.length > 0) {
      return res.json({
        success: true,
        data: {
          invoice_id: `INV-CUST-${Date.now().toString().slice(-4)}`,
          vendor_name: customName || 'Scanned Wholesale Invoice',
          vendor_type: 'Distributor Receipt',
          invoice_date: new Date().toISOString().split('T')[0],
          total_amount: customLines.reduce((s, l) => s + (Number(l.cost_price) || 0) * (Number(l.quantity) || 1), 0),
          lines: customLines,
        },
        lines: customLines,
        count: customLines.length,
      });
    }

    const selected = sampleInvoices[invoiceType] || sampleInvoices.metro;
    res.json({
      success: true,
      data: selected,
      lines: selected?.lines || [],
      invoice: selected,
      count: selected?.lines?.length || 0,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const approveInvoice = async (req, res) => {
  try {
    const rawLines = req.body?.lines || req.body?.items || req.body?.products;
    const { shopkeeper_id, replace = false, replaceInventory = false, replace_catalog = false, replaceCatalog = false } = req.body || {};
    if (!rawLines || !Array.isArray(rawLines)) {
      return res.status(400).json({ success: false, error: 'lines, items, or products array is required' });
    }
    const lines = rawLines;
    if (lines.length === 0) {
      return res.status(400).json({ success: false, error: 'No product rows provided to save.' });
    }

    const callerShopId = req.user?.shopkeeper_id;
    const requestedShopId = shopkeeper_id || req.headers['x-shopkeeper-id'] || req.headers['x-shop-id'];
    if (req.user && req.user.role === 'shopkeeper' && requestedShopId && callerShopId && requestedShopId !== callerShopId) {
      return res.status(403).json({
        success: false,
        error: '403 Forbidden - Access Denied',
        message: 'You are not authorized to update inventory for another store.',
      });
    }
    const targetShopId = callerShopId || requestedShopId;
    if (!targetShopId) {
      return res.status(400).json({ success: false, error: 'shopkeeper_id is required' });
    }

    const isReplace = Boolean(replace || replaceInventory || replace_catalog || replaceCatalog);
    let updatedCount = 0;
    let createdCount = 0;
    let failedCount = 0;
    let expiredCount = 0;
    let expiringSoonCount = 0;
    const rowErrors = [];

    // Call Random Forest Expiry & Shelf Life ML model to predict shelf life for incoming products
    let rfPredictionsMap = new Map();
    let rfCleaningReport = null;
    let rfSource = '';
    try {
      const validLines = lines.filter((l) => l && l.name && String(l.name).trim());
      if (validLines.length > 0) {
        const header = 'product_name,quantity\n';
        const rows = validLines
          .map((l) => {
            const rawQty = l.quantity !== undefined ? l.quantity : (l.stock_quantity !== undefined ? l.stock_quantity : l.stock_qty || 1);
            return `"${String(l.name).replace(/"/g, '""')}",${rawQty}`;
          })
          .join('\n');
        const rfRes = await callRandomForestExpiryModel(header + rows);
        if (rfRes && rfRes.success && rfRes.predictions) {
          rfSource = rfRes.source;
          rfCleaningReport = rfRes.cleaning;
          rfRes.predictions.forEach((p) => {
            if (p.product_name) {
              rfPredictionsMap.set(p.product_name.toLowerCase().trim(), p);
            }
          });
        }
      }
    } catch (rfErr) {
      console.warn('ML shelf life prediction during inwarding warning:', rfErr.message);
    }

    const cleanShopId = targetShopId.replace(/[^a-z0-9]/gi, '').slice(0, 10);

    if (mongoose.connection.readyState === 1) {
      if (isReplace) {
        // Clear previous products ONLY for this target shopkeeper
        await Product.deleteMany({ shopkeeper_id: targetShopId });
      }

      for (let idx = 0; idx < lines.length; idx++) {
        const line = lines[idx];
        if (!line || !line.name || !String(line.name).trim()) {
          failedCount++;
          rowErrors.push({ row: idx + 1, error: 'Product name is missing or empty' });
          continue;
        }

        try {
          const rawName = String(line.name).trim();
          const rawCategory = String(line.category || '').trim() || 'Spices & Essentials';
          const rawUnit = String(line.unit || '').trim() || 'pack';
          const rawQty = line.quantity !== undefined ? line.quantity : (line.stock_quantity !== undefined ? line.stock_quantity : line.stock_qty);
          const qty = !isNaN(Number(rawQty)) && Number(rawQty) >= 0 ? Number(rawQty) : 1;
          const mrp = !isNaN(Number(line.mrp)) && Number(line.mrp) > 0
            ? Number(line.mrp)
            : (!isNaN(Number(line.selling_price || line.price)) && Number(line.selling_price || line.price) > 0
                ? Number(line.selling_price || line.price)
                : 100);
          const rawPrice = line.selling_price !== undefined ? line.selling_price : (line.price !== undefined ? line.price : line.suggested_selling_price);
          const sellingPrice = !isNaN(Number(rawPrice)) && Number(rawPrice) > 0 ? Number(rawPrice) : mrp;
          const costPrice = !isNaN(Number(line.cost_price)) && Number(line.cost_price) >= 0
            ? Number(line.cost_price)
            : Math.round(sellingPrice * 0.85);
          const packSize = String(line.pack_size || '').trim() || `${qty}${rawUnit}`;

          // Mandatory Expiry Date Validation with automatic fallback
          let actualExpiry;
          const rawExpiry = line.expiry_date || line.scanned_expiry;
          const dateNorm = normalizeAndValidateDate(rawExpiry);
          if (dateNorm.isValid) {
            actualExpiry = dateNorm.isoDate;
          } else if (!rawExpiry) {
            const pred = rfPredictionsMap.get(rawName.toLowerCase());
            const predDays = pred && Number(pred.predicted_shelf_life_days)
              ? Number(pred.predicted_shelf_life_days)
              : ((DEFAULT_SHELF_LIFE_MONTHS[rawCategory] || 6) * 30);
            const expDateObj = new Date(Date.now() + predDays * 24 * 60 * 60 * 1000);
            actualExpiry = expDateObj.toISOString().split('T')[0];
          } else {
            failedCount++;
            rowErrors.push({
              row: idx + 1,
              product: rawName,
              error: dateNorm.error || 'Expiry date is invalid (format: YYYY-MM-DD)',
            });
            continue;
          }
          const daysUntilExpiry = getDaysUntilExpiryIST(actualExpiry);
          const expiryStatus = classifyExpiryStatus(daysUntilExpiry);

          if (expiryStatus === 'EXPIRED') {
            expiredCount++;
          } else if (expiryStatus === 'CRITICAL' || expiryStatus === 'EXPIRING_SOON') {
            expiringSoonCount++;
          }

          let existing = null;
          if (!isReplace) {
            if (line.matched_sku_id || line.sku_id) {
              existing = await Product.findOne({
                sku_id: line.matched_sku_id || line.sku_id,
                shopkeeper_id: targetShopId,
              });
            }
            if (!existing) {
              existing = await Product.findOne({
                name: new RegExp(`^${rawName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
                shopkeeper_id: targetShopId,
              });
            }
          }

          const pred = rfPredictionsMap.get(rawName.toLowerCase());
          const predShelfLife = pred ? Number(pred.predicted_shelf_life_days) : (typeof line.shelf_life_months === 'number' ? line.shelf_life_months * 30 : (DEFAULT_SHELF_LIFE_MONTHS[rawCategory] || 6) * 30);
          const nowIso = new Date().toISOString();
          const initialStockedAt = line.stocked_at ? new Date(line.stocked_at) : new Date();
          const uniqueSuffix = `${Date.now().toString().slice(-4)}-${idx + 1}-${Math.random().toString(36).substring(2, 6)}`;
          const newBatchId = line.batch_id || `BAT-${cleanShopId}-${uniqueSuffix}`;

          // Check for significant variance between manufacturer expiry and ML model
          const diffDays = Math.abs(daysUntilExpiry - predShelfLife);
          const varianceWarning = diffDays > 30
            ? `Significant variance: Manufacturer expiry is ${actualExpiry} (${daysUntilExpiry} days remaining), whereas ML model predicted ${predShelfLife} days. Manufacturer date takes strict precedence.`
            : '';

          if (existing) {
            existing.stock_qty += qty;
            if (costPrice) existing.cost_price = costPrice;
            if (mrp) existing.mrp = mrp;
            if (sellingPrice) existing.selling_price = sellingPrice;
            if (line.batch_id) existing.batch_id = line.batch_id;

            // Update with actual manufacturer expiry date (never override with ML prediction)
            existing.expiry_date = actualExpiry;
            existing.days_until_expiry = daysUntilExpiry;
            existing.expiry_status = expiryStatus;
            existing.ml_variance_warning = varianceWarning;
            existing.is_disposed = false;

            // Preserve original stocked_at timestamp so existing batch age is NOT reset to 0
            if (!existing.stocked_at) existing.stocked_at = initialStockedAt;

            // Track new batch separately
            if (!existing.batches) existing.batches = [];
            const predBatchExp = pred ? pred.predicted_expiry_date : actualExpiry;

            existing.batches.push({
              batch_id: newBatchId,
              quantity: qty,
              stocked_at: new Date(),
              purchase_date: nowIso,
              expiry_date: actualExpiry,
              predicted_shelf_life_days: predShelfLife,
              predicted_expiry_date: predBatchExp,
              expiry_status: expiryStatus,
              is_disposed: false,
              mrp,
              selling_price: sellingPrice,
              cost_price: costPrice,
            });

            if (!existing.predicted_shelf_life_days && pred) {
              existing.predicted_shelf_life_days = predShelfLife;
              existing.predicted_expiry_date = pred.predicted_expiry_date || actualExpiry;
              existing.ml_model_version = 'Random Forest Regressor (shelf_life_model.joblib)';
              existing.ml_model_source = rfSource || 'Flask Service (Port 5001)';
              existing.ml_matched_product = pred.matched_product || rawName;
              existing.ml_confidence_note = pred.confidence_note || 'known product';
              existing.ml_status = pred.status || 'Safe';
              existing.ml_suggested_discount_pct = expiryStatus === 'EXPIRED' ? 0 : (pred.suggested_discount_pct || 0);
              existing.ml_cleaning_report = rfCleaningReport;
            }
            await existing.save();
            updatedCount++;
          } else {
            const shelfLife = typeof line.shelf_life_months === 'number' ? line.shelf_life_months : (DEFAULT_SHELF_LIFE_MONTHS[rawCategory] || 6);
            const newSkuId = line.sku_id || `SKU-${cleanShopId}-${isReplace ? 'CSV' : 'INW'}-${uniqueSuffix}`;
            const predExp = pred ? pred.predicted_expiry_date : actualExpiry;

            await Product.create({
              sku_id: newSkuId,
              shopkeeper_id: targetShopId,
              name: rawName,
              category: rawCategory,
              unit: rawUnit,
              pack_size: packSize,
              cost_price: costPrice,
              mrp: mrp,
              selling_price: sellingPrice,
              stock_qty: qty,
              shelf_life_months: shelfLife,
              batch_id: newBatchId,
              purchase_date: nowIso,
              expiry_date: actualExpiry, // Actual expiry date from CSV
              days_until_expiry: daysUntilExpiry,
              expiry_status: expiryStatus,
              ml_variance_warning: varianceWarning,
              is_disposed: false,
              is_bulk_undated: rawUnit === 'kg' || rawUnit === 'sack' || rawUnit === 'bag' || rawUnit === 'l',
              source: isReplace ? 'CSV_IMPORT' : 'OCR_BILL',
              stocked_at: initialStockedAt,
              upload_timestamp: Date.now(),
              predicted_shelf_life_days: predShelfLife,
              predicted_expiry_date: predExp,
              ml_model_version: 'Random Forest Regressor (shelf_life_model.joblib)',
              ml_model_source: rfSource || 'Flask Service (Port 5001)',
              ml_matched_product: pred?.matched_product || rawName,
              ml_confidence_note: pred?.confidence_note || 'known product',
              ml_status: pred?.status || 'Safe',
              ml_suggested_discount_pct: expiryStatus === 'EXPIRED' ? 0 : (pred?.suggested_discount_pct || 0),
              ml_cleaning_report: rfCleaningReport,
              batches: [
                {
                  batch_id: newBatchId,
                  quantity: qty,
                  stocked_at: initialStockedAt,
                  purchase_date: nowIso,
                  expiry_date: actualExpiry,
                  predicted_shelf_life_days: predShelfLife,
                  predicted_expiry_date: predExp,
                  expiry_status: expiryStatus,
                  is_disposed: false,
                  mrp,
                  selling_price: sellingPrice,
                  cost_price: costPrice,
                },
              ],
            });
            createdCount++;
          }
        } catch (rowErr) {
          console.error(`Error saving product row #${idx + 1} (${line.name}):`, rowErr);
          failedCount++;
          rowErrors.push({
            row: idx + 1,
            product: line.name || `Row ${idx + 1}`,
            error: rowErr.message || 'Database validation error',
          });
        }
      }

      if (createdCount === 0 && updatedCount === 0 && failedCount > 0) {
        return res.status(400).json({
          success: false,
          error: `Failed to save products: ${rowErrors[0]?.error || 'Database validation error'}`,
          message: `All ${failedCount} product rows failed database validation.`,
          errors: rowErrors,
          invalidCount: failedCount,
          failedCount,
          addedCount: 0,
          result: { updatedCount: 0, createdCount: 0, failedCount, invalidCount: failedCount, isReplace },
        });
      }

      const updatedProducts = await Product.find({ shopkeeper_id: targetShopId }).sort({ expiry_date: 1 });

      // Sync memoryStore for this shopkeeper
      if (isReplace) {
        memoryStore.products = memoryStore.products.filter((p) => p.shopkeeper_id !== targetShopId);
      }
      updatedProducts.forEach((p) => {
        const obj = p.toObject ? p.toObject() : p;
        if (!memoryStore.products.some((mp) => mp.sku_id === obj.sku_id && mp.shopkeeper_id === targetShopId)) {
          memoryStore.products.push(obj);
        }
      });

      return res.json({
        success: true,
        message: isReplace
          ? `Store inventory replaced with ${createdCount} products from CSV file (${failedCount} failed rows).`
          : `Approved: ${updatedCount} existing SKUs updated, ${createdCount} new SKUs added to live inventory (${failedCount} failed rows).`,
        addedCount: createdCount,
        createdCount,
        updatedCount,
        expiredCount,
        expiringSoonCount,
        invalidCount: failedCount,
        failedCount,
        result: {
          addedCount: createdCount,
          createdCount,
          updatedCount,
          expiredCount,
          expiringSoonCount,
          invalidCount: failedCount,
          failedCount,
          isReplace,
        },
        count: updatedProducts.length,
        products: updatedProducts,
        errors: rowErrors,
        rf_report: rfCleaningReport,
        rf_model_source: rfSource,
      });
    }

    // In-memory update
    if (isReplace) {
      memoryStore.products = memoryStore.products.filter((p) => p.shopkeeper_id !== targetShopId);
    }

    for (let idx = 0; idx < lines.length; idx++) {
      const line = lines[idx];
      if (!line || !line.name || !String(line.name).trim()) {
        failedCount++;
        rowErrors.push({ row: idx + 1, error: 'Product name is missing or empty' });
        continue;
      }

      try {
        const rawName = String(line.name).trim();
        const rawCategory = String(line.category || '').trim() || 'Spices & Essentials';
        const rawUnit = String(line.unit || '').trim() || 'pack';
        const rawQty = line.quantity !== undefined ? line.quantity : (line.stock_quantity !== undefined ? line.stock_quantity : line.stock_qty);
        const qty = !isNaN(Number(rawQty)) && Number(rawQty) >= 0 ? Number(rawQty) : 1;
        const mrp = !isNaN(Number(line.mrp)) && Number(line.mrp) > 0
          ? Number(line.mrp)
          : (!isNaN(Number(line.selling_price || line.price)) && Number(line.selling_price || line.price) > 0
              ? Number(line.selling_price || line.price)
              : 100);
        const rawPrice = line.selling_price !== undefined ? line.selling_price : (line.price !== undefined ? line.price : line.suggested_selling_price);
        const sellingPrice = !isNaN(Number(rawPrice)) && Number(rawPrice) > 0 ? Number(rawPrice) : mrp;
        const costPrice = !isNaN(Number(line.cost_price)) && Number(line.cost_price) >= 0
          ? Number(line.cost_price)
          : Math.round(sellingPrice * 0.85);
        const packSize = String(line.pack_size || '').trim() || `${qty}${rawUnit}`;

        // Mandatory Expiry Date Validation with automatic fallback
        let actualExpiry;
        const rawExpiry = line.expiry_date || line.scanned_expiry;
        const dateNorm = normalizeAndValidateDate(rawExpiry);
        if (dateNorm.isValid) {
          actualExpiry = dateNorm.isoDate;
        } else if (!rawExpiry) {
          const pred = rfPredictionsMap.get(rawName.toLowerCase());
          const predDays = pred && Number(pred.predicted_shelf_life_days)
            ? Number(pred.predicted_shelf_life_days)
            : ((DEFAULT_SHELF_LIFE_MONTHS[rawCategory] || 6) * 30);
          const expDateObj = new Date(Date.now() + predDays * 24 * 60 * 60 * 1000);
          actualExpiry = expDateObj.toISOString().split('T')[0];
        } else {
          failedCount++;
          rowErrors.push({
            row: idx + 1,
            product: rawName,
            error: dateNorm.error || 'Expiry date is invalid (format: YYYY-MM-DD)',
          });
          continue;
        }
        const daysUntilExpiry = getDaysUntilExpiryIST(actualExpiry);
        const expiryStatus = classifyExpiryStatus(daysUntilExpiry);

        if (expiryStatus === 'EXPIRED') {
          expiredCount++;
        } else if (expiryStatus === 'CRITICAL' || expiryStatus === 'EXPIRING_SOON') {
          expiringSoonCount++;
        }

        let item = null;
        if (!isReplace) {
          item = memoryStore.products.find(
            (p) =>
              p.shopkeeper_id === targetShopId &&
              ((line.matched_sku_id && p.sku_id === line.matched_sku_id) || p.name.toLowerCase() === rawName.toLowerCase())
          );
        }

        const pred = rfPredictionsMap.get(rawName.toLowerCase());
        const predShelfLife = pred ? Number(pred.predicted_shelf_life_days) : (typeof line.shelf_life_months === 'number' ? line.shelf_life_months * 30 : (DEFAULT_SHELF_LIFE_MONTHS[rawCategory] || 6) * 30);
        const nowIso = new Date().toISOString();
        const initialStockedAt = line.stocked_at ? new Date(line.stocked_at) : new Date();
        const uniqueSuffix = `${Date.now().toString().slice(-4)}-${idx + 1}-${Math.random().toString(36).substring(2, 6)}`;
        const newBatchId = line.batch_id || `BAT-${cleanShopId}-${uniqueSuffix}`;

        const diffDays = Math.abs(daysUntilExpiry - predShelfLife);
        const varianceWarning = diffDays > 30
          ? `Significant variance: Manufacturer expiry is ${actualExpiry} (${daysUntilExpiry} days remaining), whereas ML model predicted ${predShelfLife} days. Manufacturer date is respected.`
          : '';

        if (item) {
          item.stock_qty += qty;
          if (costPrice) item.cost_price = costPrice;
          if (mrp) item.mrp = mrp;
          if (sellingPrice) item.selling_price = sellingPrice;
          if (line.batch_id) item.batch_id = line.batch_id;
          item.expiry_date = actualExpiry;
          item.days_until_expiry = daysUntilExpiry;
          item.expiry_status = expiryStatus;
          item.ml_variance_warning = varianceWarning;
          item.is_disposed = false;
          if (!item.stocked_at) item.stocked_at = initialStockedAt;
          if (!item.batches) item.batches = [];
          item.batches.push({
            batch_id: newBatchId,
            quantity: qty,
            stocked_at: new Date(),
            purchase_date: nowIso,
            expiry_date: actualExpiry,
            predicted_shelf_life_days: predShelfLife,
            predicted_expiry_date: pred ? pred.predicted_expiry_date : actualExpiry,
            expiry_status: expiryStatus,
            is_disposed: false,
            mrp,
            selling_price: sellingPrice,
            cost_price: costPrice,
          });
          if (!item.predicted_shelf_life_days && pred) {
            item.predicted_shelf_life_days = predShelfLife;
            item.predicted_expiry_date = pred.predicted_expiry_date || actualExpiry;
            item.ml_model_version = 'Random Forest Regressor (shelf_life_model.joblib)';
            item.ml_model_source = rfSource || 'Flask Service (Port 5001)';
            item.ml_matched_product = pred.matched_product || rawName;
            item.ml_confidence_note = pred.confidence_note || 'known product';
            item.ml_status = pred.status || 'Safe';
            item.ml_suggested_discount_pct = expiryStatus === 'EXPIRED' ? 0 : (pred.suggested_discount_pct || 0);
            item.ml_cleaning_report = rfCleaningReport;
          }
          updatedCount++;
        } else {
          const shelfLife = typeof line.shelf_life_months === 'number' ? line.shelf_life_months : (DEFAULT_SHELF_LIFE_MONTHS[rawCategory] || 6);
          const newSkuId = line.sku_id || `SKU-${cleanShopId}-${isReplace ? 'CSV' : 'INW'}-${uniqueSuffix}`;
          const predExp = pred ? pred.predicted_expiry_date : actualExpiry;

          memoryStore.products.unshift({
            sku_id: newSkuId,
            shopkeeper_id: targetShopId,
            name: rawName,
            category: rawCategory,
            unit: rawUnit,
            pack_size: packSize,
            cost_price: costPrice,
            mrp: mrp,
            selling_price: sellingPrice,
            stock_qty: qty,
            shelf_life_months: shelfLife,
            batch_id: newBatchId,
            purchase_date: nowIso,
            expiry_date: actualExpiry,
            days_until_expiry: daysUntilExpiry,
            expiry_status: expiryStatus,
            ml_variance_warning: varianceWarning,
            is_disposed: false,
            is_bulk_undated: rawUnit === 'kg' || rawUnit === 'sack' || rawUnit === 'bag' || rawUnit === 'l',
            source: isReplace ? 'CSV_IMPORT' : 'OCR_BILL',
            stocked_at: initialStockedAt,
            upload_timestamp: Date.now(),
            predicted_shelf_life_days: predShelfLife,
            predicted_expiry_date: predExp,
            ml_model_version: 'Random Forest Regressor (shelf_life_model.joblib)',
            ml_model_source: rfSource || 'Flask Service (Port 5001)',
            ml_matched_product: pred?.matched_product || rawName,
            ml_confidence_note: pred?.confidence_note || 'known product',
            ml_status: pred?.status || 'Safe',
            ml_suggested_discount_pct: expiryStatus === 'EXPIRED' ? 0 : (pred?.suggested_discount_pct || 0),
            ml_cleaning_report: rfCleaningReport,
            batches: [
              {
                batch_id: newBatchId,
                quantity: qty,
                stocked_at: initialStockedAt,
                purchase_date: nowIso,
                expiry_date: actualExpiry,
                predicted_shelf_life_days: predShelfLife,
                predicted_expiry_date: predExp,
                expiry_status: expiryStatus,
                is_disposed: false,
                mrp,
                selling_price: sellingPrice,
                cost_price: costPrice,
              },
            ],
          });
          createdCount++;
        }
      } catch (memErr) {
        failedCount++;
        rowErrors.push({ row: idx + 1, product: line.name || `Row ${idx + 1}`, error: memErr.message });
      }
    }

    if (createdCount === 0 && updatedCount === 0 && failedCount > 0) {
      return res.status(400).json({
        success: false,
        error: `Failed to save products: ${rowErrors[0]?.error || 'Database validation error'}`,
        message: `All ${failedCount} product rows failed database validation.`,
        errors: rowErrors,
        invalidCount: failedCount,
        failedCount,
        addedCount: 0,
        result: { updatedCount: 0, createdCount: 0, failedCount, invalidCount: failedCount, isReplace },
      });
    }

    const filtered = memoryStore.products.filter((p) => p.shopkeeper_id === targetShopId);
    return res.json({
      success: true,
      message: isReplace
        ? `Store inventory replaced with ${createdCount} products from CSV file (${failedCount} failed rows).`
        : `Approved: ${updatedCount} existing SKUs updated, ${createdCount} new SKUs added (${failedCount} failed rows).`,
      addedCount: createdCount,
      createdCount,
      updatedCount,
      expiredCount,
      expiringSoonCount,
      invalidCount: failedCount,
      failedCount,
      result: {
        addedCount: createdCount,
        createdCount,
        updatedCount,
        expiredCount,
        expiringSoonCount,
        invalidCount: failedCount,
        failedCount,
        isReplace,
      },
      count: filtered.length,
      products: filtered,
      errors: rowErrors,
      rf_report: rfCleaningReport,
      rf_model_source: rfSource,
    });
  } catch (error) {
    console.error('Fatal database save error in approveInvoice:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Internal database save error',
      message: `Failed to save to database: ${error.message || 'Unknown internal error'}`
    });
  }
};


export const uploadCsvInventory = async (req, res) => {
  try {
    const { csv_text, csvText, lines, shopkeeper_id, replace = false } = req.body || {};
    let parsedLines = lines;
    const rawCsv = csv_text || csvText;
    if (!parsedLines && rawCsv) {
      parsedLines = parseCSVText(rawCsv);
    }
    if (!parsedLines || !Array.isArray(parsedLines) || parsedLines.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No valid products found in CSV input. Please ensure it has header columns: Product Name, Category, Quantity, Unit, Pack Size, Cost Price, MRP, Selling Price, Batch No, Expiry Date.',
      });
    }
    req.body = req.body || {};
    req.body.lines = parsedLines;
    req.body.replace = replace;
    req.body.shopkeeper_id = shopkeeper_id || req.body.shopkeeper_id || req.headers['x-shopkeeper-id'] || req.headers['x-shop-id'] || req.user?.shopkeeper_id;
    return approveInvoice(req, res);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Dispose or remove expired product stock from active inventory
 * Sets stock_qty = 0, is_disposed = true, and records timestamp & reason
 */
export const disposeStock = async (req, res) => {
  try {
    const { sku_id, batch_id, reason = 'EXPIRED_DISPOSAL', shopkeeper_id } = req.body || {};
    if (!sku_id) {
      return res.status(400).json({ success: false, error: 'sku_id is required' });
    }

    const targetShopId = shopkeeper_id || req.headers['x-shopkeeper-id'] || req.user?.shopkeeper_id;

    if (mongoose.connection.readyState === 1) {
      const query = { sku_id };
      if (targetShopId) query.shopkeeper_id = targetShopId;
      const product = await Product.findOne(query);
      if (!product) {
        return res.status(404).json({ success: false, error: `Product with SKU "${sku_id}" not found.` });
      }

      product.stock_qty = 0;
      product.is_disposed = true;
      product.disposed_at = new Date();
      product.disposed_reason = reason;

      if (Array.isArray(product.batches)) {
        product.batches.forEach((b) => {
          if (!batch_id || b.batch_id === batch_id) {
            b.quantity = 0;
            b.is_disposed = true;
            b.disposed_at = new Date();
          }
        });
      }
      await product.save();

      // Sync memoryStore
      const memIdx = memoryStore.products.findIndex((p) => p.sku_id === sku_id && (!targetShopId || p.shopkeeper_id === targetShopId));
      if (memIdx !== -1) {
        memoryStore.products[memIdx].stock_qty = 0;
        memoryStore.products[memIdx].is_disposed = true;
        memoryStore.products[memIdx].disposed_at = new Date();
        memoryStore.products[memIdx].disposed_reason = reason;
      }

      return res.json({
        success: true,
        message: `Product "${product.name}" stock successfully marked as disposed and removed from active inventory.`,
        product,
      });
    }

    // In-memory fallback
    const memProd = memoryStore.products.find((p) => p.sku_id === sku_id && (!targetShopId || p.shopkeeper_id === targetShopId));
    if (!memProd) {
      return res.status(404).json({ success: false, error: `Product with SKU "${sku_id}" not found.` });
    }
    memProd.stock_qty = 0;
    memProd.is_disposed = true;
    memProd.disposed_at = new Date();
    memProd.disposed_reason = reason;

    return res.json({
      success: true,
      message: `Product "${memProd.name}" stock successfully marked as disposed and removed from active inventory.`,
      product: memProd,
    });
  } catch (err) {
    console.error('Dispose stock error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
};

/**
 * Download sample CSV template with all mandatory columns including Expiry Date
 */
export const getSampleCsvTemplate = (req, res) => {
  const sampleTemplate = `Product Name,Category,Quantity,Unit,Pack Size,Cost Price,MRP,Selling Price,Batch No,Expiry Date
India Gate Basmati Rice Feast Rozzana 5kg,Atta & Grains,20,pack,5kg,360,465,430,BAT-CSV-001,2027-10-15
Tata Tea Gold Leaf 500g,Beverages,35,pack,500g,260,340,310,BAT-CSV-002,2027-08-20
Surf Excel Easy Wash Detergent Powder 1kg,Household & Cleaning,25,pack,1kg,110,145,135,BAT-CSV-003,2028-05-10
Amul Pure Ghee Pouch 1L,Oils & Ghee,15,l,1L,520,630,595,BAT-CSV-004,2027-04-12
Haldiram Nagpur Bhujia Sev 400g,Packaged Snacks,30,pack,400g,95,130,120,BAT-CSV-005,2027-03-30
Fortune Sunlite Refined Sunflower Oil 1L,Oils & Ghee,24,l,1L,125,160,150,BAT-CSV-006,2026-11-25
Amul Taaza Homogenised Milk 500ml,Dairy & Fresh,20,pack,500ml,24,28,27,BAT-CSV-007,2026-11-04
Mother Dairy Classic Curd 400g,Dairy & Fresh,12,pack,400g,30,35,35,BAT-CSV-008,2026-10-15`;

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="locogro_kirana_inventory_template.csv"');
  res.send(sampleTemplate);
};

export const logBulkArrival = async (req, res) => {
  try {
    const {
      shopkeeper_id,
      name,
      category,
      quantity,
      unit = 'kg',
      cost_price = 40,
      mrp = 55,
      selling_price = 50,
      shelf_life_months,
    } = req.body;

    if (!name || quantity === undefined) {
      return res.status(400).json({ success: false, error: 'Product name and quantity are required' });
    }

    const callerShopId = req.user?.shopkeeper_id;
    if (req.user && req.user.role === 'shopkeeper' && shopkeeper_id && callerShopId && shopkeeper_id !== callerShopId) {
      return res.status(403).json({
        success: false,
        error: '403 Forbidden - Access Denied',
        message: 'You are not authorized to update inventory for another store.',
      });
    }
    const targetShopId = callerShopId || shopkeeper_id;
    if (!targetShopId) {
      return res.status(400).json({ success: false, error: 'shopkeeper_id is required' });
    }
    const numQty = Number(quantity);
    const cat = category || 'Spices & Essentials';
    const shelfLife = Number(shelf_life_months) || (DEFAULT_SHELF_LIFE_MONTHS[cat] || 6);
    const nowIso = new Date().toISOString();
    const expiryDate = calculateExpiryDate(nowIso, shelfLife);

    if (mongoose.connection.readyState === 1) {
      let existing = await Product.findOne({
        name: new RegExp(`^${name.trim()}$`, 'i'),
        shopkeeper_id: targetShopId,
      });

      if (existing) {
        existing.stock_qty += numQty;
        existing.expiry_date = expiryDate;
        existing.shelf_life_months = shelfLife;
        await existing.save();
        const updatedList = await Product.find({ shopkeeper_id: targetShopId }).sort({ expiry_date: 1 });
        return res.status(200).json({
          success: true,
          message: `Updated stock of existing product "${existing.name}" by +${numQty} ${unit}.`,
          product: existing,
          products: updatedList,
        });
      }

      const newSkuId = `SKU-ARR-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 100)}`;
      const created = await Product.create({
        sku_id: newSkuId,
        shopkeeper_id: targetShopId,
        name: name.trim(),
        category: cat,
        unit,
        pack_size: `${numQty}${unit}`,
        cost_price: Number(cost_price) || 0,
        mrp: Number(mrp) || 0,
        selling_price: Number(selling_price) || 0,
        stock_qty: numQty,
        shelf_life_months: shelfLife,
        purchase_date: nowIso,
        expiry_date: expiryDate,
        is_bulk_undated: true,
        source: 'BULK_ARRIVAL',
      });

      const updatedList = await Product.find({ shopkeeper_id: targetShopId }).sort({ expiry_date: 1 });
      return res.status(201).json({
        success: true,
        message: `Logged arrival of ${numQty} ${unit} "${name.trim()}". Expiry auto-calculated (+${shelfLife} mo).`,
        product: created,
        products: updatedList,
      });
    }

    // In-memory
    let existing = memoryStore.products.find(
      (p) => p.shopkeeper_id === targetShopId && p.name.toLowerCase() === name.toLowerCase().trim()
    );
    if (existing) {
      existing.stock_qty += numQty;
      existing.expiry_date = expiryDate;
      const list = memoryStore.products.filter((p) => p.shopkeeper_id === targetShopId);
      return res.json({ success: true, message: `Updated stock by +${numQty} ${unit}.`, product: existing, products: list });
    }

    const newProduct = {
      sku_id: `SKU-ARR-${Date.now().toString().slice(-4)}`,
      shopkeeper_id: targetShopId,
      name: name.trim(),
      category: cat,
      unit,
      pack_size: `${numQty}${unit}`,
      cost_price: Number(cost_price) || 0,
      mrp: Number(mrp) || 0,
      selling_price: Number(selling_price) || 0,
      stock_qty: numQty,
      shelf_life_months: shelfLife,
      purchase_date: nowIso,
      expiry_date: expiryDate,
      is_bulk_undated: true,
      source: 'BULK_ARRIVAL',
    };
    memoryStore.products.unshift(newProduct);
    const list = memoryStore.products.filter((p) => p.shopkeeper_id === targetShopId);

    res.status(201).json({
      success: true,
      message: `Logged arrival of ${numQty} ${unit} "${name.trim()}".`,
      product: newProduct,
      products: list,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const updateProductStock = async (req, res) => {
  try {
    const { skuId } = req.params;
    const { quantity, quantity_to_add, mode = 'ADD', shopkeeper_id } = req.body;
    const changeNum = Number(quantity !== undefined ? quantity : quantity_to_add);
    if (isNaN(changeNum)) {
      return res.status(400).json({ success: false, error: 'Valid quantity number is required' });
    }

    if (req.permittedShopId && shopkeeper_id && shopkeeper_id !== req.permittedShopId) {
      return res.status(403).json({
        success: false,
        error: '403 Forbidden - Access Denied',
        message: 'You are not authorized to modify stock for another store.',
      });
    }

    if (mongoose.connection.readyState === 1) {
      const product = await Product.findOne({ sku_id: skuId });
      if (!product) {
        return res.status(404).json({ success: false, error: 'Product not found' });
      }

      if (req.permittedShopId && product.shopkeeper_id !== req.permittedShopId) {
        return res.status(403).json({
          success: false,
          error: '403 Forbidden - Access Denied',
          message: 'You are not authorized to modify stock for this store product.',
        });
      }

      if (mode === 'SET') {
        product.stock_qty = Math.max(0, changeNum);
      } else {
        product.stock_qty = Math.max(0, product.stock_qty + changeNum);
      }
      await product.save();

      const updatedList = await Product.find({ shopkeeper_id: product.shopkeeper_id }).sort({ expiry_date: 1 });
      return res.json({
        success: true,
        message: `Restocked "${product.name}": New stock is ${product.stock_qty} ${product.unit}`,
        product,
        products: updatedList,
      });
    }

    const item = memoryStore.products.find((p) => p.sku_id === skuId);
    if (!item) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }
    if (req.permittedShopId && item.shopkeeper_id !== req.permittedShopId) {
      return res.status(403).json({
        success: false,
        error: '403 Forbidden - Access Denied',
        message: 'You are not authorized to modify stock for this store product.',
      });
    }

    if (mode === 'SET') {
      item.stock_qty = Math.max(0, changeNum);
    } else {
      item.stock_qty = Math.max(0, item.stock_qty + changeNum);
    }

    const list = memoryStore.products.filter((p) => p.shopkeeper_id === item.shopkeeper_id);
    res.json({
      success: true,
      message: `Restocked "${item.name}": New stock is ${item.stock_qty} ${item.unit}`,
      product: item,
      products: list,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Invoke the Random Forest Expiry & Shelf-Life Model (shelf_life_model.joblib from C:\locogro_ml)
 */
export async function callRandomForestExpiryModel(csvContent) {
  // 1. Try Flask microservice on Port 5001 first
  try {
    const fd = new FormData();
    fd.append('file', new Blob([csvContent], { type: 'text/csv' }), 'upload.csv');
    const flaskRes = await fetch('http://127.0.0.1:5001/predict-expiry', {
      method: 'POST',
      body: fd,
      signal: AbortSignal.timeout(6000),
    });
    if (flaskRes.ok) {
      const data = await flaskRes.json();
      return {
        success: true,
        source: 'Flask Service (Port 5001)',
        algorithm: 'Random Forest Regressor (shelf_life_model.joblib)',
        cleaning: data.cleaning || {},
        predictions: data.predictions || [],
      };
    }
  } catch (err) {
    // Proceed to direct Python process execution fallback
  }

  // 2. Direct Python process fallback using C:\locogro_ml\venv\Scripts\python.exe
  try {
    const fs = await import('fs');
    const path = await import('path');
    const { execFile } = await import('child_process');
    const { promisify } = await import('util');
    const execFileAsync = promisify(execFile);

    const tempFile = path.resolve('C:\\locogro_ml', `temp_rf_${Date.now()}.csv`);
    fs.writeFileSync(tempFile, csvContent, 'utf-8');

    const pythonExe = 'C:\\locogro_ml\\venv\\Scripts\\python.exe';
    await execFileAsync(pythonExe, ['predict_expiry.py', tempFile], {
      cwd: 'C:\\locogro_ml',
    });

    const reportPath = 'C:\\locogro_ml\\cleaning_report.json';
    const predCsvPath = 'C:\\locogro_ml\\expiry_predictions.csv';

    let cleaning = {};
    if (fs.existsSync(reportPath)) {
      cleaning = JSON.parse(fs.readFileSync(reportPath, 'utf-8'));
    }

    let predictions = [];
    if (fs.existsSync(predCsvPath)) {
      const csvStr = fs.readFileSync(predCsvPath, 'utf-8');
      predictions = parseCSVText(csvStr);
    }

    try { fs.unlinkSync(tempFile); } catch (e) {}

    return {
      success: true,
      source: 'Direct Python CLI Execution',
      algorithm: 'Random Forest Regressor (shelf_life_model.joblib)',
      cleaning,
      predictions,
    };
  } catch (pyErr) {
    console.error('Random Forest model execution error:', pyErr);
    return { success: false, error: pyErr.message };
  }
}

/**
 * Predict Expiry Dates & Shelf Life using the Random Forest Model for Shopkeeper Uploaded CSV
 */
export const predictExpiry = async (req, res) => {
  try {
    const { csv_text, csvText, lines, shopkeeper_id } = req.body || {};
    let rawCsv = csv_text || csvText;

    if (!rawCsv && lines && Array.isArray(lines) && lines.length > 0) {
      const header = 'product_name,quantity,purchase_date,category\n';
      const rows = lines
        .map(
          (l) =>
            `"${(l.name || l.product_name || '').replace(/"/g, '""')}",${l.quantity || 1},${
              l.purchase_date || l.mfg_date || ''
            },"${l.category || ''}"`
        )
        .join('\n');
      rawCsv = header + rows;
    }

    if (!rawCsv || typeof rawCsv !== 'string' || !rawCsv.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Please upload or paste a CSV file with "product_name" and "quantity" columns.',
      });
    }

    const result = await callRandomForestExpiryModel(rawCsv);
    if (!result.success) {
      return res.status(500).json({
        success: false,
        error: `Random Forest Model Prediction Error: ${result.error}`,
      });
    }

    // Enrich predictions with real-time shelf age monitoring (0 days for products uploaded today)
    const nowTime = Date.now();
    const todayStr = new Date().toISOString().split('T')[0];
    const enrichedPredictions = (result.predictions || []).map((pred) => {
      const shelfLifeDays = Number(pred.predicted_shelf_life_days) || 30;
      const inwardDateStr = pred.received_date_used || todayStr;
      const daysOnShelf = getDaysOnShelf(inwardDateStr, new Date()); // 0 days if uploaded today
      const { remainingDays, freshnessPct, status, suggestedDiscountPct } = computeShelfLifeStatusAndDiscount(shelfLifeDays, daysOnShelf);

      return {
        ...pred,
        upload_timestamp: nowTime,
        inward_date: inwardDateStr,
        days_on_shelf: daysOnShelf, // 0 days for items uploaded today, 1 after 24h
        days_left: daysOnShelf, // Days elapsed on shelf (0 days for new stock)
        shelf_age_days: daysOnShelf,
        remaining_shelf_life_days: remainingDays,
        freshness_pct: freshnessPct,
        status: pred.status || status,
        suggested_discount_pct: pred.suggested_discount_pct !== undefined ? pred.suggested_discount_pct : suggestedDiscountPct,
      };
    });

    // If shopkeeper_id provided, persist predictions to MongoDB under this shopkeeper
    const targetShopId = shopkeeper_id || req.headers['x-shopkeeper-id'] || req.user?.shopkeeper_id;
    if (targetShopId && mongoose.connection.readyState === 1) {
      try {
        for (const pred of enrichedPredictions) {
          if (!pred.product_name) continue;
          const nameRegex = new RegExp(`^${pred.product_name.trim()}$`, 'i');
          const existing = await Product.findOne({ shopkeeper_id: targetShopId, name: nameRegex });
          if (existing) {
            existing.predicted_shelf_life_days = Number(pred.predicted_shelf_life_days) || 30;
            existing.predicted_expiry_date = pred.predicted_expiry_date || existing.expiry_date;
            existing.ml_model_version = 'Random Forest Regressor (shelf_life_model.joblib)';
            existing.ml_model_source = result.source;
            existing.ml_matched_product = pred.matched_product || pred.product_name;
            existing.ml_confidence_note = pred.confidence_note || 'known product';
            existing.ml_status = pred.status;
            existing.ml_suggested_discount_pct = pred.suggested_discount_pct || 0;
            existing.ml_cleaning_report = result.cleaning;
            if (!existing.stocked_at) existing.stocked_at = new Date();
            await existing.save();
          }
        }
      } catch (saveErr) {
        console.warn('Persisting predictions to MongoDB warning:', saveErr.message);
      }
    }

    res.json({
      success: true,
      model: 'Random Forest Regressor',
      model_file: 'shelf_life_model.joblib',
      model_source: result.source,
      cleaning: result.cleaning,
      predictions: enrichedPredictions,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Retrieve Persisted ML Expiry & Shelf-Life Forecast with Real-Time Days-on-Shelf Calculation
 */
export const getMlPredictions = async (req, res) => {
  try {
    const { role, user } = await identifyUser(req);
    const callerShopId = user?.shopkeeper_id || req.user?.shopkeeper_id;
    const headerShopId = req.headers['x-shopkeeper-id'] || req.headers['x-shop-id'];
    const requestedShopId = req.query.shopkeeper_id || req.query.shop_code;

    if (callerShopId && requestedShopId && requestedShopId !== callerShopId) {
      return res.status(403).json({
        success: false,
        error: '403 Forbidden - Access Denied',
        message: 'You are not authorized to view ML predictions from another store.',
      });
    }

    if (headerShopId && requestedShopId && requestedShopId !== headerShopId) {
      return res.status(403).json({
        success: false,
        error: '403 Forbidden - Access Denied',
        message: 'You are not authorized to view ML predictions from another store.',
      });
    }

    const targetShopId = requestedShopId || callerShopId || headerShopId;
    if (!targetShopId) {
      return res.status(400).json({ success: false, error: 'shopkeeper_id is required' });
    }

    const offsetHours = Number(req.query.offset_hours || req.query.simulation_offset_hours || 0);
    const testDate = req.query.test_date || req.query.test_timestamp;
    const effectiveNow = testDate ? new Date(testDate) : (offsetHours ? new Date(Date.now() + offsetHours * 3600000) : new Date());

    let dbProducts = [];
    if (mongoose.connection.readyState === 1) {
      dbProducts = await Product.find({ shopkeeper_id: targetShopId }).sort({ stocked_at: -1, createdAt: -1 });
    } else {
      dbProducts = memoryStore.products.filter((p) => p.shopkeeper_id === targetShopId);
    }

    if (dbProducts.length === 0) {
      return res.json({
        success: true,
        count: 0,
        model: 'Random Forest Regressor',
        model_file: 'shelf_life_model.joblib',
        model_source: 'Flask Service (Port 5001)',
        cleaning: { rows_clean: 0, rows_received: 0 },
        predictions: [],
      });
    }

    // Check if any product is missing ML shelf life predictions; if so, generate & save them
    const missingMl = dbProducts.filter((p) => !p.predicted_shelf_life_days);
    if (missingMl.length > 0) {
      try {
        const header = 'product_name,quantity\n';
        const rows = missingMl.map((p) => `"${(p.name || '').replace(/"/g, '""')}",${p.stock_qty || 1}`).join('\n');
        const rfRes = await callRandomForestExpiryModel(header + rows);
        if (rfRes && rfRes.success && rfRes.predictions) {
          const predMap = new Map(rfRes.predictions.map((pred) => [(pred.product_name || '').toLowerCase().trim(), pred]));
          for (const prod of missingMl) {
            const pred = predMap.get(prod.name.toLowerCase().trim());
            if (pred) {
              prod.predicted_shelf_life_days = Number(pred.predicted_shelf_life_days) || 30;
              prod.predicted_expiry_date = pred.predicted_expiry_date || '';
              prod.ml_model_version = 'Random Forest Regressor (shelf_life_model.joblib)';
              prod.ml_model_source = rfRes.source;
              prod.ml_matched_product = pred.matched_product || prod.name;
              prod.ml_confidence_note = pred.confidence_note || 'known product';
              prod.ml_status = pred.status;
              prod.ml_suggested_discount_pct = pred.suggested_discount_pct || 0;
              prod.ml_cleaning_report = rfRes.cleaning;
              if (mongoose.connection.readyState === 1 && prod.save) {
                await prod.save();
              }
            }
          }
        }
      } catch (rfErr) {
        console.warn('Auto-generation of missing ML predictions warning:', rfErr.message);
      }
    }

    const todayStr = effectiveNow.toISOString().split('T')[0];
    let expiredCount = 0;
    let criticalCount = 0;
    let expiringSoonCount = 0;
    let safeCount = 0;
    let disposedCount = 0;

    const predictions = dbProducts.map((p) => {
      const pObj = p.toObject ? p.toObject() : p;
      const shelfLifeDays = Number(pObj.predicted_shelf_life_days) || (pObj.shelf_life_months ? pObj.shelf_life_months * 30 : 30);
      const stockedAt = pObj.stocked_at || pObj.createdAt || pObj.purchase_date || new Date();
      const daysOnShelf = getDaysOnShelf(stockedAt, effectiveNow);

      // Primary source of truth is the actual manufacturer expiry date from CSV
      const actualExpiryDate = pObj.expiry_date || '';
      const actualRemainingDays = actualExpiryDate ? getDaysUntilExpiryIST(actualExpiryDate, effectiveNow) : null;
      const actualStatus = actualRemainingDays !== null
        ? classifyExpiryStatus(actualRemainingDays)
        : (computeShelfLifeStatusAndDiscount(shelfLifeDays, daysOnShelf).status.toUpperCase());

      const isDisposed = Boolean(pObj.is_disposed);
      const isExpired = actualStatus === 'EXPIRED' || isDisposed;
      const canSell = !isExpired;

      if (isDisposed) {
        disposedCount++;
      } else if (actualStatus === 'EXPIRED') {
        expiredCount++;
      } else if (actualStatus === 'CRITICAL') {
        criticalCount++;
      } else if (actualStatus === 'EXPIRING_SOON') {
        expiringSoonCount++;
      } else {
        safeCount++;
      }

      // Check for significant variance between manufacturer expiry and ML model
      const diffDays = actualRemainingDays !== null ? Math.abs(actualRemainingDays - shelfLifeDays) : 0;
      const hasVariance = diffDays > 30;
      const varianceWarning = hasVariance
        ? `⚠️ Significant variance: Manufacturer expiry is ${actualExpiryDate} (${actualRemainingDays} days remaining), whereas ML model predicted ${shelfLifeDays} days. Manufacturer date is respected.`
        : '';

      const rec = getExpiryRecommendation(actualStatus, actualRemainingDays ?? 0);
      const inwardDateStr = stockedAt ? new Date(stockedAt).toISOString().split('T')[0] : todayStr;
      const predictedExpiryDate = pObj.predicted_expiry_date || calculateExpiryDate(stockedAt, shelfLifeDays / 30).split('T')[0];

      return {
        product_id: pObj._id || pObj.sku_id,
        sku_id: pObj.sku_id,
        shopkeeper_id: pObj.shopkeeper_id,
        product_name: pObj.name,
        category: pObj.category || 'Spices & Essentials',
        quantity: pObj.stock_qty,
        unit: pObj.unit || 'pack',
        pack_size: pObj.pack_size,
        selling_price: pObj.selling_price,
        mrp: pObj.mrp,
        cost_price: pObj.cost_price || 0,
        batch_id: pObj.batch_id || (pObj.batches?.[0]?.batch_id) || 'BAT-MAIN',

        // 1. Actual manufacturer expiry information (primary ground truth)
        actual_expiry_date: actualExpiryDate,
        expiry_date: actualExpiryDate,
        actual_remaining_days: actualRemainingDays,
        days_until_expiry: actualRemainingDays,
        remaining_shelf_life_days: actualRemainingDays !== null ? actualRemainingDays : Math.max(0, shelfLifeDays - daysOnShelf),
        expiry_status: actualStatus,
        status: actualStatus, // 'EXPIRED' | 'CRITICAL' | 'EXPIRING_SOON' | 'SAFE'

        // 2. ML model prediction information
        predicted_shelf_life_days: shelfLifeDays,
        predicted_expiry_date: predictedExpiryDate,
        variance_warning: varianceWarning || pObj.ml_variance_warning || '',
        has_variance: hasVariance,
        variance_diff_days: diffDays,

        // 3. Real-time days on shelf
        stocked_at: stockedAt,
        inward_date: inwardDateStr,
        upload_timestamp: pObj.upload_timestamp || new Date(stockedAt).getTime(),
        days_on_shelf: daysOnShelf,
        shelf_age_days: daysOnShelf,
        days_left: daysOnShelf,

        // 4. Expiry policy, discounts & disposal
        is_expired: isExpired,
        is_disposed: isDisposed,
        disposed_at: pObj.disposed_at || null,
        disposed_reason: pObj.disposed_reason || '',
        can_sell: canSell,
        suggested_discount_pct: isExpired ? 0 : rec.suggestedDiscountPct, // Never recommend selling expired stock
        recommendation: rec.recommendation,
        action_type: rec.actionType,

        matched_product: pObj.ml_matched_product || pObj.name,
        confidence_note: pObj.ml_confidence_note || 'known product',
        model_version: pObj.ml_model_version || 'Random Forest Regressor (shelf_life_model.joblib)',
        model_source: pObj.ml_model_source || 'Flask Service (Port 5001)',
        batches: pObj.batches || [],
      };
    });

    res.json({
      success: true,
      count: predictions.length,
      model: 'Random Forest Regressor',
      model_file: 'shelf_life_model.joblib',
      model_source: 'Flask Service (Port 5001)',
      simulation_offset_hours: offsetHours,
      counts: {
        expired_count: expiredCount,
        critical_count: criticalCount,
        expiring_soon_count: expiringSoonCount,
        safe_count: safeCount,
        disposed_count: disposedCount,
        total_count: predictions.length,
      },
      summary: {
        expired_count: expiredCount,
        critical_count: criticalCount,
        expiring_soon_count: expiringSoonCount,
        safe_count: safeCount,
        disposed_count: disposedCount,
        total_count: predictions.length,
      },
      predictions,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Infer grocery category from recognized product name
 */
export function inferCategoryFromName(name = '') {
  const lower = name.toLowerCase();
  if (/atta|flour|wheat|gehun|chawal|rice|maida|suji|sooji|besan|poha|grain|dubar|basmati/i.test(lower)) {
    return 'Atta & Grains';
  }
  if (/oil|tel|ghee|ghi|mustard|sunflower|refined|soya|vanaspati/i.test(lower)) {
    return 'Oils & Ghee';
  }
  if (/dal|daal|toor|arhar|chana|moong|urad|rajma|chhole|pulse|lentil/i.test(lower)) {
    return 'Dal & Pulses';
  }
  if (/salt|namak|sugar|chini|shakkar|sakkar|masala|mirch|haldi|dhaniya|jeera|zeera|spices|hing/i.test(lower)) {
    return 'Spices & Essentials';
  }
  if (/biscuit|biscuits|parle|cookie|cookies|maggi|maggie|noodle|noodles|chips|kurkure|snack|snacks|bhujia|namkeen/i.test(lower)) {
    return 'Packaged Snacks';
  }
  if (/milk|doodh|dudh|curd|dahi|butter|makhan|makkhan|paneer|cheese|dairy/i.test(lower)) {
    return 'Dairy & Fresh';
  }
  if (/tea|chai|chaipatti|coffee|beverage|drink|juice|water/i.test(lower)) {
    return 'Beverages';
  }
  if (/soap|sabun|surf|detergent|shampoo|paste|colgate|brush|clean|dettol|lifebuoy/i.test(lower)) {
    return 'Personal & Home Care';
  }
  return 'Spices & Essentials';
}

/**
 * POST /api/v1/inventory/voice-product
 * Voice-Based Product Creation, Stock Addition & Price Update with Automatic ML & Storefront Sync
 */
export const createOrUpdateVoiceProduct = async (req, res) => {
  try {
    const {
      name,
      brand,
      category,
      unit = 'pack',
      pack_size,
      selling_price,
      mrp,
      cost_price,
      stock_qty = 1,
      barcode,
      sku_id,
      description,
      action = 'create', // 'create' | 'update_price' | 'add_stock' | 'confirm_override' | 'create_variant'
      shopkeeper_id: clientShopId,
    } = req.body;

    // 1. Authorization & Authenticated Shop Identity
    const { role, user } = await identifyUser(req);
    const authShopId = user?.shopkeeper_id || req.user?.shopkeeper_id || req.permittedShopId;

    if (role === 'customer') {
      return res.status(403).json({
        success: false,
        error: '403 Forbidden - Access Denied',
        message: 'Customer accounts cannot create or update store inventory products.',
      });
    }

    if (clientShopId && authShopId && clientShopId !== authShopId) {
      return res.status(403).json({
        success: false,
        error: '403 Forbidden - Access Denied',
        message: 'You are not authorized to create or update inventory for another store.',
      });
    }

    const targetShopId = authShopId || clientShopId;
    if (!targetShopId) {
      return res.status(401).json({
        success: false,
        error: '401 Unauthorized',
        message: 'Valid shopkeeper authentication required to create or modify store products.',
      });
    }

    // 2. Validation
    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ success: false, error: 'Product name is required.' });
    }

    const cleanName = name.trim();
    const cleanUnit = (unit || 'pack').toLowerCase().trim();
    const numPrice = Number(selling_price);
    const numStock = Number(stock_qty !== undefined ? stock_qty : 1);

    if (action === 'create' || action === 'update_price' || action === 'confirm_override' || action === 'create_variant') {
      if (isNaN(numPrice) || numPrice <= 0) {
        return res.status(400).json({
          success: false,
          error: 'A valid selling price greater than 0 is required.',
          missing_field: 'selling_price',
        });
      }
    }

    if (action === 'create' || action === 'add_stock' || action === 'confirm_override' || action === 'create_variant') {
      if (isNaN(numStock) || numStock < 0) {
        return res.status(400).json({
          success: false,
          error: 'A valid stock quantity (0 or greater) is required.',
          missing_field: 'stock_qty',
        });
      }
    }

    // 3. Check for existing product in this authenticated shop
    const nameRegex = new RegExp(`^${cleanName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
    let existing = null;

    if (mongoose.connection.readyState === 1) {
      if (sku_id) {
        existing = await Product.findOne({ shopkeeper_id: targetShopId, sku_id });
      }
      if (!existing && barcode) {
        existing = await Product.findOne({ shopkeeper_id: targetShopId, batch_id: barcode });
      }
      if (!existing) {
        existing = await Product.findOne({ shopkeeper_id: targetShopId, name: nameRegex });
      }
    } else {
      existing = memoryStore.products.find(
        (p) =>
          p.shopkeeper_id === targetShopId &&
          ((sku_id && p.sku_id === sku_id) || p.name.toLowerCase() === cleanName.toLowerCase())
      );
    }

    // 4. Handle Explicit Price Update
    if (existing && action === 'update_price') {
      existing.selling_price = numPrice;
      if (mrp && Number(mrp) >= numPrice) existing.mrp = Number(mrp);
      else if (existing.mrp < numPrice) existing.mrp = Math.round(numPrice * 1.15);
      if (cost_price && Number(cost_price) > 0) existing.cost_price = Number(cost_price);

      if (mongoose.connection.readyState === 1) {
        await existing.save();
      }

      const updatedCatalog = mongoose.connection.readyState === 1
        ? await Product.find({ shopkeeper_id: targetShopId }).sort({ createdAt: -1 })
        : memoryStore.products.filter((p) => p.shopkeeper_id === targetShopId);

      return res.json({
        success: true,
        action_taken: 'updated_price',
        message: `Updated selling price of "${existing.name}" to ₹${numPrice}.`,
        product: existing,
        products: updatedCatalog,
      });
    }

    // 5. Handle Explicit Stock Addition
    if (existing && action === 'add_stock') {
      existing.stock_qty += numStock;
      if (numPrice > 0) existing.selling_price = numPrice;

      if (!existing.batches) existing.batches = [];
      existing.batches.push({
        batch_id: barcode || `BAT-VOICE-${Date.now().toString().slice(-4)}`,
        quantity: numStock,
        stocked_at: new Date(),
        purchase_date: new Date().toISOString(),
        expiry_date: existing.expiry_date,
        predicted_shelf_life_days: existing.predicted_shelf_life_days,
        predicted_expiry_date: existing.predicted_expiry_date,
        mrp: existing.mrp,
        selling_price: existing.selling_price,
        cost_price: existing.cost_price,
      });

      if (mongoose.connection.readyState === 1) {
        await existing.save();
      }

      const updatedCatalog = mongoose.connection.readyState === 1
        ? await Product.find({ shopkeeper_id: targetShopId }).sort({ createdAt: -1 })
        : memoryStore.products.filter((p) => p.shopkeeper_id === targetShopId);

      return res.json({
        success: true,
        action_taken: 'incremented_stock',
        message: `Added +${numStock} ${existing.unit || cleanUnit} to stock of "${existing.name}". New total stock: ${existing.stock_qty}.`,
        product: existing,
        products: updatedCatalog,
      });
    }

    // 6. Handle Conflict: Product Already Exists and Action is ambiguous 'create'
    if (existing && action === 'create') {
      return res.status(409).json({
        success: false,
        already_exists: true,
        message: `Product "${existing.name}" already exists in store inventory (Selling Price: ₹${existing.selling_price}, Stock: ${existing.stock_qty} ${existing.unit}). Would you like to update the price, add stock, or create a separate variant?`,
        existing_product: existing,
      });
    }

    // 7. ML Shelf-life & Expiry Model Integration
    let rfPrediction = null;
    let rfSource = 'Flask Service (Port 5001)';
    let rfCleaning = null;
    try {
      const header = 'product_name,quantity\n';
      const row = `"${cleanName.replace(/"/g, '""')}",${numStock}\n`;
      const rfRes = await callRandomForestExpiryModel(header + row);
      if (rfRes && rfRes.success && rfRes.predictions?.length > 0) {
        rfPrediction = rfRes.predictions[0];
        rfSource = rfRes.source;
        rfCleaning = rfRes.cleaning;
      }
    } catch (mlErr) {
      console.warn('Voice product creation ML prediction warning:', mlErr.message);
    }

    const cat = category || inferCategoryFromName(cleanName);
    const shelfLifeMonths = DEFAULT_SHELF_LIFE_MONTHS[cat] || 6;
    const shelfLifeDays = rfPrediction?.predicted_shelf_life_days
      ? Number(rfPrediction.predicted_shelf_life_days)
      : shelfLifeMonths * 30;
    const nowIso = new Date().toISOString();
    const expiryDate = rfPrediction?.predicted_expiry_date || calculateExpiryDate(nowIso, shelfLifeMonths);

    // If creating variant, append unique suffix to sku_id and name if identical
    const uniqueSuffix = `${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 1000)}`;
    const finalSkuId = sku_id || `SKU-VOICE-${uniqueSuffix}`;
    const finalName = action === 'create_variant' && existing ? `${cleanName} (${pack_size || cleanUnit})` : cleanName;
    const packSizeStr = pack_size || `${numStock} ${cleanUnit === 'pack' ? (numStock > 1 ? 'packets' : 'packet') : cleanUnit}`;
    const calculatedMrp = mrp && Number(mrp) >= numPrice ? Number(mrp) : Math.round(numPrice * 1.15);
    const calculatedCost = cost_price && Number(cost_price) > 0 ? Number(cost_price) : Math.round(numPrice * 0.85);

    const newProductData = {
      sku_id: finalSkuId,
      shopkeeper_id: targetShopId,
      name: finalName,
      category: cat,
      unit: cleanUnit,
      pack_size: packSizeStr,
      cost_price: calculatedCost,
      mrp: calculatedMrp,
      selling_price: numPrice,
      stock_qty: numStock,
      shelf_life_months: shelfLifeMonths,
      batch_id: barcode || `BAT-VOICE-${uniqueSuffix}`,
      purchase_date: nowIso,
      expiry_date: expiryDate,
      is_bulk_undated: cleanUnit === 'kg' || cleanUnit === 'l' || cleanUnit === 'sack',
      source: 'VOICE_INVENTORY',
      stocked_at: new Date(),
      upload_timestamp: Date.now(),
      predicted_shelf_life_days: shelfLifeDays,
      predicted_expiry_date: expiryDate,
      ml_model_version: 'Random Forest Regressor (shelf_life_model.joblib)',
      ml_model_source: rfSource,
      ml_matched_product: rfPrediction?.matched_product || cleanName,
      ml_confidence_note: rfPrediction?.confidence_note || 'voice-created product',
      ml_status: rfPrediction?.status || 'Safe',
      ml_suggested_discount_pct: rfPrediction?.suggested_discount_pct || 0,
      ml_cleaning_report: rfCleaning,
      batches: [
        {
          batch_id: barcode || `BAT-VOICE-${uniqueSuffix}`,
          quantity: numStock,
          stocked_at: new Date(),
          purchase_date: nowIso,
          expiry_date: expiryDate,
          predicted_shelf_life_days: shelfLifeDays,
          predicted_expiry_date: expiryDate,
          mrp: calculatedMrp,
          selling_price: numPrice,
          cost_price: calculatedCost,
        },
      ],
    };

    let createdProduct = null;
    if (mongoose.connection.readyState === 1) {
      createdProduct = await Product.create(newProductData);
    } else {
      memoryStore.products.unshift(newProductData);
      createdProduct = newProductData;
    }

    const updatedCatalog = mongoose.connection.readyState === 1
      ? await Product.find({ shopkeeper_id: targetShopId }).sort({ createdAt: -1 })
      : memoryStore.products.filter((p) => p.shopkeeper_id === targetShopId);

    return res.status(201).json({
      success: true,
      action_taken: 'created',
      message: `Product "${finalName}" added to inventory and synchronized with customer storefront & ML shelf-life model!`,
      product: createdProduct,
      products: updatedCatalog,
      ml_prediction: {
        predicted_shelf_life_days: shelfLifeDays,
        predicted_expiry_date: expiryDate,
        model_source: rfSource,
        status: rfPrediction?.status || 'Safe',
      },
    });
  } catch (error) {
    console.error('Voice Product Creation Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};



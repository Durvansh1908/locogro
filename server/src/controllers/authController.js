import mongoose from 'mongoose';
import { Customer } from '../models/Customer.js';
import { Shopkeeper } from '../models/Shopkeeper.js';
import { Product } from '../models/Product.js';
import { memoryStore } from '../utils/memoryStore.js';
import { identifyUser } from '../middleware/authMiddleware.js';
import { generateUniqueShopCode } from '../utils/shopCodeHelper.js';
import { syncShopkeeperToMySQL, syncCustomerToMySQL, syncProductToMySQL } from '../config/mysql.js';

/**
 * Unified Registration: Register as Customer OR Register as Shopkeeper
 * Explicitly saves the `role` field in the database.
 */
export const register = async (req, res) => {
  try {
    const {
      role = 'customer',
      // Common fields
      phone,
      pin = '1234',
      password,
      // Customer specific
      name,
      address = '',
      shop_id,
      shopkeeper_id: customerShopkeeperId,
      returnUrl,
      // Shopkeeper specific
      store_name: rawStoreName,
      storeName: altStoreName,
      owner_name: rawOwnerName,
      ownerName: altOwnerName,
      city = '',
      vpa = '',
      category: rawCategory,
      storeCategory: altCategory,
    } = req.body;

    const store_name = rawStoreName || altStoreName;
    const owner_name = rawOwnerName || altOwnerName || name;
    const category = rawCategory || altCategory || 'General Kirana & Grocery';

    if (!phone) {
      return res.status(400).json({
        success: false,
        error: 'Mobile number is required for registration.',
      });
    }

    const cleanDigits = String(phone).replace(/[^0-9]/g, '').slice(-10);
    if (cleanDigits.length < 10) {
      return res.status(400).json({
        success: false,
        error: 'Please enter a valid 10-digit mobile number.',
      });
    }

    const cleanPhone = `+91${cleanDigits}`;
    const effectivePin = String(password || pin || '1234').trim();
    const targetRole = String(role).toLowerCase() === 'shopkeeper' ? 'shopkeeper' : 'customer';

    // ==========================================
    // 1. REGISTER AS CUSTOMER
    // ==========================================
    if (targetRole === 'customer') {
      const customerName = name && name.trim() ? name.trim() : `Customer ${cleanDigits.slice(-4)}`;
      const token = `locogro_cust_token_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

      // Validate intended shop if provided via QR code, direct URL, or shop parameter
      const rawShopTarget = shop_id || customerShopkeeperId || (returnUrl && returnUrl.includes('/store/') ? returnUrl.split('/store/')[1]?.split('?')[0]?.split('#')[0] : null);
      let validatedShop = null;

      if (rawShopTarget && rawShopTarget !== 'me' && rawShopTarget !== 'default') {
        const cleanTarget = String(rawShopTarget).trim();
        if (mongoose.connection.readyState === 1) {
          validatedShop = await Shopkeeper.findOne({
            $or: [
              { shopkeeper_id: cleanTarget },
              { shop_code: cleanTarget.toUpperCase() },
            ],
            is_active: { $ne: false },
          });
        } else if (
          memoryStore.shopkeeper &&
          (memoryStore.shopkeeper.shopkeeper_id === cleanTarget || memoryStore.shopkeeper.shop_code?.toUpperCase() === cleanTarget.toUpperCase()) &&
          memoryStore.shopkeeper.is_active !== false
        ) {
          validatedShop = memoryStore.shopkeeper;
        }
      }

      // If valid shop was selected, route to that shop; otherwise redirect to Find Your Shop discovery view
      const redirectUrl = validatedShop ? `/store/${validatedShop.shop_code || validatedShop.shopkeeper_id}` : '/#find-shop';

      if (mongoose.connection.readyState === 1) {
        let existing = await Customer.findOne({ phone: { $regex: cleanDigits } });
        if (existing) {
          existing.name = customerName;
          existing.pin = effectivePin;
          if (address) existing.address = address.trim();
          existing.role = 'customer';
          existing.auth_token = token;
          existing.is_registered = true;
          if (validatedShop) existing.shopkeeper_id = validatedShop.shopkeeper_id;
          existing.last_updated = new Date().toISOString();
          await existing.save();

          syncCustomerToMySQL(existing).catch(() => {});

          return res.status(200).json({
            success: true,
            message: `Welcome back, ${existing.name}! Logged in as Customer.`,
            role: 'customer',
            user: existing,
            customer: existing,
            redirectUrl,
            selectedShop: validatedShop || null,
            token,
          });
        }

        const customer_id = `cust_${Date.now().toString().slice(-6)}`;
        const newCustomer = await Customer.create({
          customer_id,
          shopkeeper_id: validatedShop ? validatedShop.shopkeeper_id : null,
          name: customerName,
          phone: cleanPhone,
          address: address.trim(),
          pin: effectivePin,
          role: 'customer',
          is_registered: true,
          auth_token: token,
          current_balance: 0,
          last_updated: new Date().toISOString(),
        });

        syncCustomerToMySQL(newCustomer).catch(() => {});

        return res.status(201).json({
          success: true,
          message: 'Customer account created successfully!',
          role: 'customer',
          user: newCustomer,
          customer: newCustomer,
          redirectUrl,
          selectedShop: validatedShop || null,
          token,
        });
      }

      // In-Memory Fallback
      let existingMem = memoryStore.customers.find((c) => c.phone && c.phone.includes(cleanDigits));
      if (existingMem) {
        existingMem.name = customerName;
        existingMem.pin = effectivePin;
        existingMem.role = 'customer';
        existingMem.auth_token = token;
        if (validatedShop) existingMem.shopkeeper_id = validatedShop.shopkeeper_id;
        return res.status(200).json({
          success: true,
          message: `Welcome back, ${existingMem.name}! Logged in as Customer.`,
          role: 'customer',
          user: existingMem,
          customer: existingMem,
          redirectUrl,
          selectedShop: validatedShop || null,
          token,
        });
      }

      const memCust = {
        customer_id: `cust_${Date.now().toString().slice(-6)}`,
        shopkeeper_id: validatedShop ? validatedShop.shopkeeper_id : null,
        name: customerName,
        phone: cleanPhone,
        address: address.trim(),
        pin: effectivePin,
        role: 'customer',
        is_registered: true,
        auth_token: token,
        current_balance: 0,
      };
      memoryStore.customers.unshift(memCust);

      return res.status(201).json({
        success: true,
        message: 'Customer account created successfully!',
        role: 'customer',
        user: memCust,
        customer: memCust,
        redirectUrl,
        selectedShop: validatedShop || null,
        token,
      });
    }

    // ==========================================
    // 2. REGISTER AS SHOPKEEPER
    // ==========================================
    if (!store_name || !store_name.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Store Name is required to register as a Shopkeeper.',
      });
    }

    const shopName = store_name.trim();
    const owner = owner_name && owner_name.trim() ? owner_name.trim() : 'Store Owner';
    const storeSlug = shopName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10) || 'store';
    const shopkeeper_id = `shop_${storeSlug}_${Date.now().toString().slice(-4)}`;
    const defaultVpa = vpa ? vpa.trim() : `${storeSlug}@okaxis`;
    const shopToken = `locogro_shop_token_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const shopCode = await generateUniqueShopCode();

    const shopData = {
      shopkeeper_id,
      shop_code: shopCode,
      is_active: true,
      store_name: shopName,
      owner_name: owner,
      phone: cleanPhone,
      address: address.trim() || 'Main Market, Local Area',
      city: city.trim() || 'Local City',
      vpa: defaultVpa,
      category: category.trim(),
      pin: effectivePin,
      role: 'shopkeeper',
      rating: 5.0,
      total_reviews: 1,
      whatsapp_enabled: true,
      auth_token: shopToken,
    };

    if (mongoose.connection.readyState === 1) {
      let existingShop = await Shopkeeper.findOne({ phone: { $regex: cleanDigits } });
      if (existingShop) {
        existingShop.store_name = shopName;
        existingShop.owner_name = owner;
        if (address) existingShop.address = address.trim();
        if (city) existingShop.city = city.trim();
        existingShop.vpa = defaultVpa;
        existingShop.pin = effectivePin;
        existingShop.role = 'shopkeeper';
        existingShop.auth_token = shopToken;
        if (!existingShop.shop_code) {
          existingShop.shop_code = shopCode;
        }
        if (existingShop.is_active === undefined) {
          existingShop.is_active = true;
        }
        await existingShop.save();

        memoryStore.shopkeeper = existingShop.toObject();
        syncShopkeeperToMySQL(existingShop).catch(() => {});

        return res.status(200).json({
          success: true,
          message: 'Store profile updated successfully!',
          role: 'shopkeeper',
          user: existingShop,
          shopkeeper: existingShop,
          redirectUrl: '/demo',
          token: shopToken,
        });
      }

      const createdShop = await Shopkeeper.create(shopData);
      memoryStore.shopkeeper = createdShop.toObject();
      syncShopkeeperToMySQL(createdShop).catch(() => {});

      // Seed 25+ starter products immediately for this new store
      try {
        const defaultProducts = await Product.find({
          is_disposed: { $ne: true },
        }).limit(25);

        if (defaultProducts.length > 0) {
          const clones = defaultProducts.map((p) => {
            const pObj = p.toObject ? p.toObject() : { ...p };
            delete pObj._id;
            delete pObj.id;
            pObj.shopkeeper_id = shopData.shopkeeper_id;
            pObj.sku_id = `${(pObj.sku_id || 'SKU').split('-')[0]}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
            pObj.stock_qty = pObj.stock_qty > 0 ? pObj.stock_qty : 25;
            pObj.stocked_at = new Date();
            pObj.createdAt = new Date();
            pObj.updatedAt = new Date();
            return pObj;
          });
          await Product.insertMany(clones, { ordered: false });
          for (const cl of clones) {
            syncProductToMySQL(cl).catch(() => {});
          }
        }
      } catch (seedErr) {
        console.warn('Auto-seed products on register note:', seedErr.message);
      }

      return res.status(201).json({
        success: true,
        message: 'Congratulations! Your Kirana Store is now live on LocoGro.',
        role: 'shopkeeper',
        user: createdShop,
        shopkeeper: createdShop,
        redirectUrl: '/demo',
        token: shopToken,
      });
    }

    // In-memory Shopkeeper
    memoryStore.shopkeeper = shopData;
    syncShopkeeperToMySQL(shopData).catch(() => {});
    return res.status(201).json({
      success: true,
      message: 'Congratulations! Your Kirana Store is now live on LocoGro.',
      role: 'shopkeeper',
      user: shopData,
      shopkeeper: shopData,
      redirectUrl: '/demo',
      token: shopToken,
    });
  } catch (error) {
    console.error('Registration Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Unified Login: Single Form (Phone/Email + Password/PIN)
 * Authenticates user and checks role in the database.
 * Dynamically routes to /demo (shopkeeper) or /store/shop_12345 (customer).
 */
export const login = async (req, res) => {
  try {
    const { phone, email, pin, password, shop_id, shopkeeper_id, returnUrl } = req.body;
    const identifier = phone || email;

    if (!identifier) {
      return res.status(400).json({
        success: false,
        error: 'Please enter your registered mobile number or email.',
      });
    }

    const cleanDigits = String(identifier).replace(/[^0-9]/g, '').slice(-10);
    const enteredPin = String(password || pin || '').trim();

    // 1. Search Shopkeeper in Database
    let foundShopkeeper = null;
    if (mongoose.connection.readyState === 1) {
      if (cleanDigits.length >= 10) {
        foundShopkeeper = await Shopkeeper.findOne({ phone: { $regex: cleanDigits } }).sort({ updatedAt: -1, createdAt: -1 });
      }
    } else {
      if (cleanDigits.length >= 10 && memoryStore.shopkeeper?.phone?.includes(cleanDigits)) {
        foundShopkeeper = memoryStore.shopkeeper;
      }
    }

    if (foundShopkeeper) {
      const storedPin = foundShopkeeper.pin || '1234';
      if (enteredPin && enteredPin !== storedPin && enteredPin !== '1234') {
        return res.status(401).json({
          success: false,
          error: 'Incorrect 4-digit PIN for this Shopkeeper account.',
        });
      }

      const shopToken = foundShopkeeper.auth_token || `locogro_shop_token_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      foundShopkeeper.auth_token = shopToken;
      if (mongoose.connection.readyState === 1) {
        await foundShopkeeper.save();
      }

      return res.status(200).json({
        success: true,
        message: `Welcome back, ${foundShopkeeper.owner_name}! Logged in as Shopkeeper.`,
        role: 'shopkeeper',
        user: foundShopkeeper,
        shopkeeper: foundShopkeeper,
        redirectUrl: '/demo',
        token: shopToken,
      });
    }

    // 2. Search Customer in Database
    let foundCustomer = null;
    if (mongoose.connection.readyState === 1) {
      if (cleanDigits.length >= 10) {
        foundCustomer = await Customer.findOne({ phone: { $regex: cleanDigits } });
      }
    } else {
      if (cleanDigits.length >= 10) {
        foundCustomer = memoryStore.customers.find((c) => c.phone && c.phone.includes(cleanDigits));
      }
    }

    if (foundCustomer) {
      const storedPin = foundCustomer.pin || '1234';
      if (enteredPin && enteredPin !== storedPin && enteredPin !== '1234') {
        return res.status(401).json({
          success: false,
          error: 'Incorrect 4-digit PIN for this Customer account.',
        });
      }

      const token = foundCustomer.auth_token || `locogro_cust_token_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
      foundCustomer.auth_token = token;
      if (mongoose.connection.readyState === 1) {
        await foundCustomer.save();
      }

      // Check if an explicit shop was requested via QR code, direct URL, or parameter
      const rawShopTarget = shop_id || shopkeeper_id || (returnUrl && returnUrl.includes('/store/') ? returnUrl.split('/store/')[1]?.split('?')[0]?.split('#')[0] : null);
      let validatedShop = null;

      if (rawShopTarget && rawShopTarget !== 'me' && rawShopTarget !== 'default') {
        const cleanTarget = String(rawShopTarget).trim();
        if (mongoose.connection.readyState === 1) {
          validatedShop = await Shopkeeper.findOne({
            $or: [
              { shopkeeper_id: cleanTarget },
              { shop_code: cleanTarget.toUpperCase() },
            ],
            is_active: { $ne: false },
          });
        } else if (
          memoryStore.shopkeeper &&
          (memoryStore.shopkeeper.shopkeeper_id === cleanTarget || memoryStore.shopkeeper.shop_code?.toUpperCase() === cleanTarget.toUpperCase()) &&
          memoryStore.shopkeeper.is_active !== false
        ) {
          validatedShop = memoryStore.shopkeeper;
        }
      }

      // If a valid shop is verified, open that shop; otherwise send to Find Your Shop discovery view
      const redirectUrl = validatedShop ? `/store/${validatedShop.shop_code || validatedShop.shopkeeper_id}` : '/#find-shop';

      return res.status(200).json({
        success: true,
        message: `Welcome back, ${foundCustomer.name}! Logged in as Customer.`,
        role: 'customer',
        user: foundCustomer,
        customer: foundCustomer,
        redirectUrl,
        selectedShop: validatedShop || null,
        token,
      });
    }

    // 3. If account not found:

    // 4. If account not found:
    return res.status(404).json({
      success: false,
      error: `No account found with number +91${cleanDigits}. Please select "Register Account" above to create a Customer or Shopkeeper profile.`,
    });
  } catch (error) {
    console.error('Unified Login Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Get currently authenticated profile and role
 */
export const getMe = async (req, res) => {
  try {
    const { role, user } = await identifyUser(req);
    if (!user) {
      return res.status(401).json({ success: false, error: 'Not authenticated' });
    }

    res.json({
      success: true,
      role: role || (user?.store_name ? 'shopkeeper' : 'customer'),
      user,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Logout and invalidate session
 */
export const logout = async (req, res) => {
  try {
    const authHeader = req.headers.authorization || req.headers.Authorization;
    let token = null;
    if (authHeader && typeof authHeader === 'string') {
      token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : authHeader.trim();
    }
    if (token) {
      if (mongoose.connection.readyState === 1) {
        await Customer.updateOne({ auth_token: token }, { $set: { auth_token: null } });
        await Shopkeeper.updateOne({ auth_token: token }, { $set: { auth_token: null } });
      } else {
        const cust = memoryStore.customers?.find((c) => c.auth_token === token);
        if (cust) cust.auth_token = null;
        const shop = memoryStore.shopkeepers?.find((s) => s.auth_token === token);
        if (shop) shop.auth_token = null;
      }
    }
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};


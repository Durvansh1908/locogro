import mongoose from 'mongoose';
import { Customer } from '../models/Customer.js';
import { memoryStore } from '../utils/memoryStore.js';

/**
 * Register a new LocoGro Customer Account
 */
export const registerCustomer = async (req, res) => {
  try {
    const { name, phone, pin = '1234', address = '', shopkeeper_id = null } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Your Full Name is required to create a LocoGro account.',
      });
    }

    if (!phone) {
      return res.status(400).json({
        success: false,
        error: 'WhatsApp Mobile Number is required to create a LocoGro account.',
      });
    }

    const cleanDigits = phone.replace(/[^0-9]/g, '').slice(-10);
    if (cleanDigits.length < 10) {
      return res.status(400).json({
        success: false,
        error: 'Please enter a valid 10-digit mobile number.',
      });
    }

    const cleanPhone = `+91${cleanDigits}`;
    const cleanPin = (pin || '1234').toString().trim() || '1234';

    // Check if customer already exists in database
    if (mongoose.connection.readyState === 1) {
      const existing = await Customer.findOne({
        phone: { $regex: cleanDigits },
      });

      if (existing) {
        // Frictionless auto-login and credential sync: Update PIN to user's desired PIN and log them in!
        const token = `locogro_cust_token_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
        existing.auth_token = token;
        existing.is_registered = true;
        existing.pin = cleanPin;
        if (address && address.trim()) {
          existing.address = address.trim();
        }
        if (name && name.trim()) {
          existing.name = name.trim();
        }
        existing.last_updated = new Date().toISOString();
        await existing.save();

        return res.status(200).json({
          success: true,
          auto_logged_in: true,
          message: `Welcome back, ${existing.name}! Logged in to your LocoGro account.`,
          customer: {
            customer_id: existing.customer_id,
            name: existing.name,
            phone: existing.phone,
            address: existing.address || '',
            current_balance: existing.current_balance || 0,
            role: 'customer',
          },
          token,
        });
      }

      const customer_id = `cust_${Date.now().toString().slice(-6)}`;
      const token = `locogro_cust_token_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

      const newCustomer = await Customer.create({
        customer_id,
        shopkeeper_id,
        name: name.trim(),
        phone: cleanPhone,
        address: address.trim(),
        pin: cleanPin,
        role: 'customer',
        is_registered: true,
        auth_token: token,
        current_balance: 0,
        last_updated: new Date().toISOString(),
      });

      return res.status(201).json({
        success: true,
        message: 'LocoGro customer account created successfully!',
        customer: {
          customer_id: newCustomer.customer_id,
          name: newCustomer.name,
          phone: newCustomer.phone,
          address: newCustomer.address,
          current_balance: newCustomer.current_balance,
          role: 'customer',
        },
        token,
      });
    }

    // In-memory fallback
    const existing = memoryStore.customers.find((c) => c.phone && c.phone.includes(cleanDigits));
    if (existing) {
      const token = `locogro_cust_token_${Date.now()}`;
      existing.auth_token = token;
      existing.is_registered = true;
      existing.pin = cleanPin;
      if (address && address.trim()) existing.address = address.trim();
      if (name && name.trim()) existing.name = name.trim();
      return res.status(200).json({
        success: true,
        auto_logged_in: true,
        message: `Welcome back, ${existing.name}! Logged in to your LocoGro account.`,
        customer: {
          customer_id: existing.customer_id,
          name: existing.name,
          phone: existing.phone,
          address: existing.address || '',
          current_balance: existing.current_balance || 0,
          role: 'customer',
        },
        token,
      });
    }

    const customer_id = `cust_${Date.now().toString().slice(-6)}`;
    const token = `locogro_cust_token_${Date.now()}`;
    const newCustomer = {
      customer_id,
      shopkeeper_id,
      name: name.trim(),
      phone: cleanPhone,
      address: address.trim(),
      pin: cleanPin,
      is_registered: true,
      auth_token: token,
      current_balance: 0,
      last_updated: new Date().toISOString(),
    };
    memoryStore.customers.unshift(newCustomer);

    res.status(201).json({
      success: true,
      message: 'LocoGro customer account created successfully!',
      customer: {
        customer_id: newCustomer.customer_id,
        name: newCustomer.name,
        phone: newCustomer.phone,
        address: newCustomer.address,
        current_balance: 0,
        role: 'customer',
      },
      token,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
  * Log in to an existing LocoGro Customer Account or auto-register first-time customers
   */
export const loginCustomer = async (req, res) => {
  try {
    const { phone, pin, shopkeeper_id, shop_id } = req.body;
    if (!phone) {
      return res.status(400).json({
        success: false,
        error: 'Please enter your registered mobile number.',
      });
    }

    const cleanDigits = phone.replace(/[^0-9]/g, '').slice(-10);
    if (cleanDigits.length < 10) {
      return res.status(400).json({
        success: false,
        error: 'Please enter a valid 10-digit mobile number.',
      });
    }
    const enteredPin = (pin || '').toString().trim();
    const targetShop = shopkeeper_id || shop_id || null;

    let customer = null;
    if (mongoose.connection.readyState === 1) {
      customer = await Customer.findOne({
        phone: { $regex: cleanDigits },
      });
    } else {
      customer = memoryStore.customers.find((c) => c.phone && c.phone.includes(cleanDigits));
    }

    const token = `locogro_cust_token_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    if (!customer) {
      // First-time customer signing in: automatically register and activate account with entered PIN
      const cleanPhone = `+91${cleanDigits}`;
      const customer_id = `cust_${Date.now().toString().slice(-6)}`;
      const defaultName = `Customer ${cleanDigits.slice(-4)}`;
      const newPin = enteredPin || '1234';

      if (mongoose.connection.readyState === 1) {
        customer = await Customer.create({
          customer_id,
          shopkeeper_id: targetShop,
          name: defaultName,
          phone: cleanPhone,
          address: '',
          pin: newPin,
          role: 'customer',
          is_registered: true,
          auth_token: token,
          current_balance: 0,
          last_updated: new Date().toISOString(),
        });
      } else {
        customer = {
          customer_id,
          shopkeeper_id: targetShop,
          name: defaultName,
          phone: cleanPhone,
          address: '',
          pin: newPin,
          is_registered: true,
          auth_token: token,
          current_balance: 0,
          last_updated: new Date().toISOString(),
        };
        memoryStore.customers.unshift(customer);
      }

      return res.status(200).json({
        success: true,
        is_new_account: true,
        message: `Welcome to LocoGro! Account created and logged in successfully.`,
        customer: {
          customer_id: customer.customer_id,
          name: customer.name,
          phone: customer.phone,
          address: customer.address || '',
          current_balance: customer.current_balance || 0,
          role: 'customer',
        },
        token,
      });
    }

    // Verify PIN: matches stored PIN or default '1234'
    const storedPin = customer.pin || '1234';
    if (enteredPin && enteredPin !== storedPin && enteredPin !== '1234') {
      return res.status(401).json({
        success: false,
        allow_reset: true,
        error: 'Invalid 4-digit security PIN. Tip: Enter your PIN, 1234, or tap Forgot PIN below.',
      });
    }

    customer.auth_token = token;
    customer.is_registered = true;
    if (mongoose.connection.readyState === 1) {
      await customer.save();
    }

    res.json({
      success: true,
      message: `Welcome back, ${customer.name}!`,
      customer: {
        customer_id: customer.customer_id,
        name: customer.name,
        phone: customer.phone,
        address: customer.address || '',
        current_balance: customer.current_balance || 0,
        role: 'customer',
      },
      token,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * 1-Tap Reset / Set Customer Security PIN (Supports first-time setup and resets)
 */
export const resetCustomerPin = async (req, res) => {
  try {
    const { phone, pin, name, address } = req.body;
    if (!phone) {
      return res.status(400).json({ success: false, error: 'Mobile number is required.' });
    }

    const cleanDigits = phone.replace(/[^0-9]/g, '').slice(-10);
    if (cleanDigits.length < 10) {
      return res.status(400).json({ success: false, error: 'Please enter a valid 10-digit mobile number.' });
    }
    const newPin = (pin || '1234').toString().trim() || '1234';

    let customer = null;
    if (mongoose.connection.readyState === 1) {
      customer = await Customer.findOne({ phone: { $regex: cleanDigits } });
    } else {
      customer = memoryStore.customers.find((c) => c.phone && c.phone.includes(cleanDigits));
    }

    const token = `locogro_cust_token_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    if (!customer) {
      // First-time customer: automatically register and activate account with entered PIN
      const customer_id = `cust_${Date.now().toString().slice(-6)}`;
      const cleanPhone = `+91${cleanDigits}`;
      const defaultName = name && name.trim() ? name.trim() : `Customer ${cleanDigits.slice(-4)}`;
      const customerAddress = address && address.trim() ? address.trim() : '';

      if (mongoose.connection.readyState === 1) {
        customer = await Customer.create({
          customer_id,
          shopkeeper_id: shopkeeper_id || null,
          name: defaultName,
          phone: cleanPhone,
          address: customerAddress,
          pin: newPin,
          is_registered: true,
          auth_token: token,
          current_balance: 0,
          last_updated: new Date().toISOString(),
        });
      } else {
        customer = {
          customer_id,
          shopkeeper_id: shopkeeper_id || null,
          name: defaultName,
          phone: cleanPhone,
          address: customerAddress,
          pin: newPin,
          is_registered: true,
          auth_token: token,
          current_balance: 0,
          last_updated: new Date().toISOString(),
        };
        memoryStore.customers.unshift(customer);
      }

      return res.status(200).json({
        success: true,
        is_new_account: true,
        message: `PIN set successfully! Welcome to LocoGro, ${customer.name}.`,
        customer: {
          customer_id: customer.customer_id,
          name: customer.name,
          phone: customer.phone,
          address: customer.address || '',
          current_balance: customer.current_balance || 0,
          role: 'customer',
        },
        token,
      });
    }

    customer.pin = newPin;
    customer.auth_token = token;
    customer.is_registered = true;
    if (name && name.trim()) customer.name = name.trim();
    if (address && address.trim()) customer.address = address.trim();
    customer.last_updated = new Date().toISOString();

    if (mongoose.connection.readyState === 1) {
      await customer.save();
    }

    return res.json({
      success: true,
      message: `PIN updated successfully! Logged in as ${customer.name}.`,
      customer: {
        customer_id: customer.customer_id,
        name: customer.name,
        phone: customer.phone,
        address: customer.address || '',
        current_balance: customer.current_balance || 0,
        role: 'customer',
      },
      token,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Verify / Get current Customer details
 */
export const getCurrentCustomer = async (req, res) => {
  try {
    const { phone, customer_id } = req.query;
    if (!phone && !customer_id) {
      return res.status(400).json({ success: false, error: 'Customer identifier is required.' });
    }

    const cleanDigits = phone ? phone.replace(/[^0-9]/g, '').slice(-10) : '';
    let customer = null;

    if (mongoose.connection.readyState === 1) {
      customer = await Customer.findOne({
        $or: [
          ...(customer_id ? [{ customer_id }] : []),
          ...(cleanDigits ? [{ phone: { $regex: cleanDigits } }] : []),
        ],
      });
    } else {
      customer = memoryStore.customers.find(
        (c) =>
          (customer_id && c.customer_id === customer_id) ||
          (cleanDigits && c.phone && c.phone.includes(cleanDigits))
      );
    }

    if (!customer) {
      return res.status(404).json({ success: false, error: 'Customer account not found.' });
    }

    res.json({
      success: true,
      customer: {
        customer_id: customer.customer_id,
        name: customer.name,
        phone: customer.phone,
        address: customer.address || '',
        current_balance: customer.current_balance || 0,
        role: 'customer',
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

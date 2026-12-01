import mongoose from 'mongoose';
import { Customer } from '../models/Customer.js';
import { UdhaarTransaction } from '../models/UdhaarTransaction.js';
import { Shopkeeper } from '../models/Shopkeeper.js';
import { memoryStore } from '../utils/memoryStore.js';
import { buildWhatsAppReminderMessage } from '../utils/helpers.js';
import { syncUdhaarToMySQL, syncCustomerToMySQL } from '../config/mysql.js';

export const getLedger = async (req, res) => {
  try {
    const { shopkeeper_id } = req.query;
    const callerShopId = req.user?.shopkeeper_id;
    if (req.user && req.user.role === 'shopkeeper' && shopkeeper_id && callerShopId && shopkeeper_id !== callerShopId) {
      return res.status(403).json({
        success: false,
        error: '403 Forbidden - Access Denied',
        message: 'You are not authorized to view the ledger of another store.',
      });
    }
    const targetShopId = callerShopId || shopkeeper_id;

    if (mongoose.connection.readyState === 1) {
      const filter = targetShopId ? { shopkeeper_id: targetShopId } : {};
      const customers = await Customer.find(filter).sort({ current_balance: -1, name: 1 });
      const txFilter = targetShopId ? { shopkeeper_id: targetShopId } : {};
      const recent_transactions = await UdhaarTransaction.find(txFilter).sort({ createdAt: -1 }).limit(30);
      return res.json({ success: true, count: customers.length, customers, recent_transactions });
    }
    const filtered = memoryStore.customers.filter(
      (c) => !targetShopId || c.shopkeeper_id === targetShopId
    );
    const sorted = [...filtered].sort((a, b) => b.current_balance - a.current_balance);
    const recent_transactions = (memoryStore.transactions || []).filter(
      (t) => !targetShopId || t.shopkeeper_id === targetShopId
    );
    res.json({ success: true, count: sorted.length, customers: sorted, recent_transactions });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const createCustomer = async (req, res) => {
  try {
    const { customer_id, name, phone, balance, address, shopkeeper_id } = req.body;
    const custId = customer_id || `cust_${Date.now().toString().slice(-6)}`;
    let cleanPhone = `voice_${custId}`;
    if (phone && String(phone).trim()) {
      const cleanDigits = String(phone).replace(/[^0-9]/g, '').slice(-10);
      cleanPhone = cleanDigits.length >= 10 ? `+91${cleanDigits}` : String(phone).trim();
    }

    const callerShopId = req.user?.shopkeeper_id;
    if (req.user && req.user.role === 'shopkeeper' && shopkeeper_id && callerShopId && shopkeeper_id !== callerShopId) {
      return res.status(403).json({
        success: false,
        error: '403 Forbidden - Access Denied',
        message: 'You are not authorized to create customers for another store.',
      });
    }
    const targetShopId = callerShopId || shopkeeper_id || 'shop_12345';

    const customerData = {
      customer_id: custId,
      shopkeeper_id: targetShopId,
      name: name || 'Customer',
      phone: cleanPhone,
      current_balance: Number(balance) || 0,
      address: address || '',
      last_updated: new Date().toISOString(),
    };

    if (mongoose.connection.readyState === 1) {
      const existing = await Customer.findOne({
        shopkeeper_id: targetShopId,
        $or: [
          { customer_id: custId },
          ...(name ? [{ name: new RegExp(`^${String(name).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }] : []),
        ],
      });
      if (existing) {
        try {
          await syncCustomerToMySQL(existing);
        } catch (sqlErr) {}
        return res.status(200).json({ success: true, customer: existing, existing: true });
      }

      const created = await Customer.create(customerData);
      try {
        await syncCustomerToMySQL(created);
      } catch (sqlErr) {}
      return res.status(201).json({ success: true, customer: created });
    }

    memoryStore.customers.unshift(customerData);
    try {
      await syncCustomerToMySQL(customerData);
    } catch (sqlErr) {}
    res.status(201).json({ success: true, customer: customerData });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const updateCustomer = async (req, res) => {
  try {
    const { customerId } = req.params;
    const { name, phone, address } = req.body || {};

    let updatedPhone = phone;
    if (phone && String(phone).trim()) {
      const cleanDigits = String(phone).replace(/[^0-9]/g, '').slice(-10);
      updatedPhone = cleanDigits.length >= 10 ? `+91${cleanDigits}` : String(phone).trim();
    }

    if (mongoose.connection.readyState === 1) {
      const customer = await Customer.findOne({ customer_id: customerId });
      if (!customer) {
        return res.status(404).json({ success: false, error: 'Customer not found' });
      }
      if (name && String(name).trim()) customer.name = String(name).trim();
      if (updatedPhone) customer.phone = updatedPhone;
      if (address !== undefined) customer.address = address;
      customer.last_updated = new Date().toISOString();
      await customer.save();
      try {
        await syncCustomerToMySQL(customer);
      } catch (sqlErr) {}
      return res.json({ success: true, customer });
    }

    const customer = memoryStore.customers.find((c) => c.customer_id === customerId);
    if (!customer) {
      return res.status(404).json({ success: false, error: 'Customer not found' });
    }
    if (name && String(name).trim()) customer.name = String(name).trim();
    if (updatedPhone) customer.phone = updatedPhone;
    if (address !== undefined) customer.address = address;
    customer.last_updated = new Date().toISOString();
    try {
      await syncCustomerToMySQL(customer);
    } catch (sqlErr) {}
    return res.json({ success: true, customer });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getCustomerTransactions = async (req, res) => {
  try {
    const { customerId } = req.params;
    if (mongoose.connection.readyState === 1) {
      const transactions = await UdhaarTransaction.find({ customer_id: customerId }).sort({ createdAt: -1 });
      return res.json({ success: true, count: transactions.length, transactions });
    }
    const list = memoryStore.transactions.filter((t) => t.customer_id === customerId);
    res.json({ success: true, count: list.length, transactions: list });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const addTransaction = async (req, res) => {
  try {
    const { customer_id, type, amount, description } = req.body;

    if (!customer_id || !type || amount === undefined) {
      return res.status(400).json({ success: false, error: 'customer_id, type, and amount are required' });
    }

    const numAmount = Number(amount);
    const txId = `tx_${Date.now().toString().slice(-6)}`;

    if (mongoose.connection.readyState === 1) {
      const customer = await Customer.findOne({ customer_id });
      if (!customer) {
        return res.status(404).json({ success: false, error: 'Customer not found' });
      }

      const transaction = await UdhaarTransaction.create({
        transaction_id: txId,
        customer_id,
        shopkeeper_id: customer.shopkeeper_id || req.user?.shopkeeper_id,
        type,
        amount: numAmount,
        description: description || (type === 'DEBIT' ? 'Goods purchased on credit' : 'Payment received'),
        status: 'COMPLETED',
        timestamp: new Date().toISOString(),
      });

      if (type === 'DEBIT') {
        customer.current_balance += numAmount;
      } else if (type === 'CREDIT') {
        customer.current_balance -= numAmount;
      }
      customer.last_updated = new Date().toISOString();
      await customer.save();

      // Dual-write sync transaction and balance to local MySQL
      try {
        await syncUdhaarToMySQL({
          ...transaction.toObject(),
          balance_after: customer.current_balance,
        });
        await syncCustomerToMySQL(customer);
      } catch (sqlErr) {}

      return res.status(201).json({ success: true, transaction, customer });
    }

    // In-memory
    const customer = memoryStore.customers.find((c) => c.customer_id === customer_id);
    if (!customer) return res.status(404).json({ success: false, error: 'Customer not found' });

    const transaction = {
      transaction_id: txId,
      customer_id,
      shopkeeper_id: customer.shopkeeper_id || req.user?.shopkeeper_id,
      type,
      amount: numAmount,
      description: description || (type === 'DEBIT' ? 'Goods purchased on credit' : 'Payment received'),
      status: 'COMPLETED',
      timestamp: new Date().toISOString(),
    };
    memoryStore.transactions.push(transaction);

    if (type === 'DEBIT') {
      customer.current_balance += numAmount;
    } else if (type === 'CREDIT') {
      customer.current_balance -= numAmount;
    }
    customer.last_updated = new Date().toISOString();

    try {
      await syncUdhaarToMySQL({
        ...transaction,
        balance_after: customer.current_balance,
      });
      await syncCustomerToMySQL(customer);
    } catch (sqlErr) {}

    res.status(201).json({ success: true, transaction, customer });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const adjustTransaction = async (req, res) => {
  try {
    const { parent_transaction_id, reason } = req.body;

    if (!parent_transaction_id) {
      return res.status(400).json({ success: false, error: 'parent_transaction_id is required' });
    }

    if (mongoose.connection.readyState === 1) {
      const parentTx = await UdhaarTransaction.findOne({ transaction_id: parent_transaction_id });
      if (!parentTx) {
        return res.status(404).json({ success: false, error: 'Original transaction not found' });
      }

      const customer = await Customer.findOne({ customer_id: parentTx.customer_id });
      if (!customer) {
        return res.status(404).json({ success: false, error: 'Customer not found' });
      }

      parentTx.status = 'ADJUSTED';
      await parentTx.save();

      const adjTxId = `adj_${Date.now().toString().slice(-6)}`;
      const adjustmentTx = await UdhaarTransaction.create({
        transaction_id: adjTxId,
        customer_id: parentTx.customer_id,
        shopkeeper_id: parentTx.shopkeeper_id,
        type: 'ADJUSTMENT',
        amount: parentTx.amount,
        description: `Adjustment: ${reason || 'Correction of entry ' + parentTx.transaction_id}`,
        parent_transaction_id: parentTx.transaction_id,
        adjustment_reason: reason || 'Audit adjustment',
        status: 'COMPLETED',
        timestamp: new Date().toISOString(),
      });

      if (parentTx.type === 'DEBIT') {
        customer.current_balance -= parentTx.amount;
      } else if (parentTx.type === 'CREDIT') {
        customer.current_balance += parentTx.amount;
      }
      customer.last_updated = new Date().toISOString();
      await customer.save();

      // Dual-write reversal & adjustment to MySQL
      try {
        await syncUdhaarToMySQL({
          ...(parentTx.toObject ? parentTx.toObject() : parentTx),
          balance_after: customer.current_balance,
        });
        await syncUdhaarToMySQL({
          ...(adjustmentTx.toObject ? adjustmentTx.toObject() : adjustmentTx),
          balance_after: customer.current_balance,
        });
        await syncCustomerToMySQL(customer);
      } catch (sqlErr) {}

      return res.json({
        success: true,
        message: 'Adjustment transaction created and balance reversed successfully',
        adjustment_transaction: adjustmentTx,
        customer,
      });
    }

    // In-memory
    const parentTx = memoryStore.transactions.find((t) => t.transaction_id === parent_transaction_id);
    if (!parentTx) return res.status(404).json({ success: false, error: 'Original transaction not found' });

    const customer = memoryStore.customers.find((c) => c.customer_id === parentTx.customer_id);
    if (!customer) return res.status(404).json({ success: false, error: 'Customer not found' });

    parentTx.status = 'ADJUSTED';
    const adjTxId = `adj_${Date.now().toString().slice(-6)}`;
    const adjustmentTx = {
      transaction_id: adjTxId,
      customer_id: parentTx.customer_id,
      shopkeeper_id: parentTx.shopkeeper_id || req.user?.shopkeeper_id,
      type: 'ADJUSTMENT',
      amount: parentTx.amount,
      description: `Adjustment: ${reason || 'Correction of entry ' + parentTx.transaction_id}`,
      parent_transaction_id: parentTx.transaction_id,
      adjustment_reason: reason || 'Audit adjustment',
      status: 'COMPLETED',
      timestamp: new Date().toISOString(),
    };
    memoryStore.transactions.push(adjustmentTx);

    if (parentTx.type === 'DEBIT') {
      customer.current_balance -= parentTx.amount;
    } else if (parentTx.type === 'CREDIT') {
      customer.current_balance += parentTx.amount;
    }
    customer.last_updated = new Date().toISOString();

    res.json({
      success: true,
      message: 'Adjustment transaction created and balance reversed successfully',
      adjustment_transaction: adjustmentTx,
      customer,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const generateReminder = async (req, res) => {
  try {
    const { customerId } = req.params;

    let customer;
    let shopkeeper;

    if (mongoose.connection.readyState === 1) {
      customer = await Customer.findOne({ customer_id: customerId });
      shopkeeper = await Shopkeeper.findOne().sort({ updatedAt: -1, createdAt: -1 });
    } else {
      customer = memoryStore.customers.find((c) => c.customer_id === customerId);
      shopkeeper = memoryStore.shopkeeper;
    }

    if (!customer) {
      return res.status(404).json({ success: false, error: 'Customer not found' });
    }

    if (!shopkeeper) {
      shopkeeper = {
        store_name: 'Gupta General & Kirana Store',
        vpa: 'guptakirana@okaxis',
      };
    }

    const reminder = buildWhatsAppReminderMessage(
      shopkeeper.store_name,
      shopkeeper.vpa,
      customer.name,
      customer.current_balance,
      customer.phone
    );

    res.json({
      success: true,
      customer,
      reminder,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

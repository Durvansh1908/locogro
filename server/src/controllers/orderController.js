import mongoose from 'mongoose';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Customer } from '../models/Customer.js';
import { WhatsAppMessage } from '../models/WhatsAppMessage.js';
import { Shopkeeper } from '../models/Shopkeeper.js';
import { memoryStore } from '../utils/memoryStore.js';
import { syncOrderToMySQL, syncCustomerToMySQL } from '../config/mysql.js';
import { findBestSubstitution, getDaysUntilExpiryIST } from '../utils/helpers.js';
import {
  parseCustomerDecision,
  buildAlternativeSuggestionWhatsAppMessage,
  buildDecisionConfirmationWhatsAppMessage,
} from '../services/aiAgent.js';
import {
  autoDispatchAlternativeSuggestion,
  autoDispatchDecisionConfirmation,
} from '../services/whatsappAutoDispatcher.js';

import { identifyUser } from '../middleware/authMiddleware.js';

/**
 * Fetch shopkeeper details by store ID
 */
async function getActiveShopkeeper(shopId) {
  if (mongoose.connection.readyState === 1) {
    if (shopId) {
      const shop = await Shopkeeper.findOne({ shopkeeper_id: shopId });
      if (shop) return shop;
    }
  }
  return (shopId && memoryStore.shopkeepers?.find((s) => s.shopkeeper_id === shopId)) || null;
}

/**
 * Fetch all products from either MongoDB or MemoryStore
 */
async function getFullCatalog() {
  if (mongoose.connection.readyState === 1) {
    const products = await Product.find();
    return products.map((p) => p.toObject());
  }
  return memoryStore.products;
}

export const getOrders = async (req, res) => {
  try {
    const { shopkeeper_id, shop_code, status, customer_phone, customer_id } = req.query;
    const { user } = await identifyUser(req);

    // Resolve shop code to shopkeeper_id if provided (e.g. LG-EG93PK)
    let requestedShopId = shopkeeper_id || shop_code;
    if (requestedShopId) {
      const cleanUpper = String(requestedShopId).trim().toUpperCase();
      if (cleanUpper.startsWith('LG-') || cleanUpper.length <= 10) {
        if (mongoose.connection.readyState === 1) {
          const foundShop = await Shopkeeper.findOne({
            $or: [{ shop_code: cleanUpper }, { shopkeeper_id: requestedShopId }],
          });
          if (foundShop) requestedShopId = foundShop.shopkeeper_id;
        } else if (
          memoryStore.shopkeeper?.shop_code?.toUpperCase() === cleanUpper ||
          memoryStore.shopkeeper?.shopkeeper_id === requestedShopId
        ) {
          requestedShopId = memoryStore.shopkeeper.shopkeeper_id;
        }
      }
    }

    // If caller is authenticated as a shopkeeper, enforce isolation
    if (user && user.role === 'shopkeeper') {
      if (requestedShopId && requestedShopId !== user.shopkeeper_id) {
        return res.status(403).json({
          success: false,
          error: '403 Forbidden - Access Denied',
          message: 'You are not authorized to view orders from another store.',
        });
      }
    }

    const effectiveShopId = (user && user.role === 'shopkeeper') ? user.shopkeeper_id : requestedShopId;

    if (mongoose.connection.readyState === 1) {
      const filter = {};
      if (effectiveShopId) filter.shopkeeper_id = effectiveShopId;
      if (customer_id) filter.customer_id = customer_id;
      if (customer_phone) {
        const cleanDigits = customer_phone.replace(/[^0-9]/g, '').slice(-10);
        filter.customer_phone = { $regex: cleanDigits };
      }
      if (status) {
        const statusUpper = status.toUpperCase();
        if (statusUpper === 'PENDING') {
          filter.status = { $in: ['RECEIVED', 'PENDING', 'PACKED', 'PREPARING', 'CONFIRMED'] };
        } else if (statusUpper === 'COMPLETED' || statusUpper === 'BILLED') {
          filter.status = { $in: ['BILLED', 'READY', 'DELIVERED', 'COMPLETED'] };
        } else {
          filter.status = statusUpper;
        }
      }

      if (!effectiveShopId && !customer_id && !customer_phone) {
        return res.status(401).json({
          success: false,
          error: '401 Unauthorized - Authentication Required',
          message: 'Please provide customer_phone or log in as a shopkeeper to retrieve orders.',
        });
      }

      const orders = await Order.find(filter).sort({ createdAt: -1, _id: -1 });
      return res.json({ success: true, count: orders.length, orders });
    }

    const cleanDigits = customer_phone ? customer_phone.replace(/[^0-9]/g, '').slice(-10) : '';
    if (!effectiveShopId && !customer_id && !cleanDigits) {
      return res.status(401).json({
        success: false,
        error: '401 Unauthorized - Authentication Required',
        message: 'Please provide customer_phone or log in as a shopkeeper to retrieve orders.',
      });
    }

    const orders = memoryStore.orders.filter((o) => {
      if (effectiveShopId && o.shopkeeper_id !== effectiveShopId) return false;
      if (customer_id && o.customer_id !== customer_id) return false;
      if (cleanDigits && (!o.customer_phone || !o.customer_phone.includes(cleanDigits))) return false;
      if (status) {
        const statusUpper = status.toUpperCase();
        if (statusUpper === 'PENDING') {
          return ['RECEIVED', 'PENDING', 'PACKED', 'PREPARING', 'CONFIRMED'].includes(o.status);
        } else if (statusUpper === 'COMPLETED' || statusUpper === 'BILLED') {
          return ['BILLED', 'READY', 'DELIVERED', 'COMPLETED'].includes(o.status);
        }
        return o.status === statusUpper;
      }
      return true;
    });
    res.json({ success: true, count: orders.length, orders });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    if (mongoose.connection.readyState === 1) {
      const order = await Order.findOne({ order_id: id });
      if (!order) {
        return res.status(404).json({ success: false, error: 'Order not found' });
      }
      return res.json({ success: true, order });
    }
    const order = memoryStore.orders.find((o) => o.order_id === id);
    if (!order) return res.status(404).json({ success: false, error: 'Order not found' });
    res.json({ success: true, order });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const createOrder = async (req, res) => {
  try {
    const {
      customer_id,
      customer_name = '',
      customer_phone = '',
      customer_address = '',
      source = 'WHATSAPP',
      delivery_type = 'DELIVERY',
      items = [],
    } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, error: 'Order must contain at least 1 item' });
    }

    // Validate item quantities
    for (const it of items) {
      if (!it.sku_id) {
        return res.status(400).json({ success: false, error: 'Every item must specify a valid sku_id' });
      }
      const qtyNum = Number(it.qty ?? it.quantity);
      if (isNaN(qtyNum) || qtyNum <= 0) {
        return res.status(400).json({
          success: false,
          error: `Invalid quantity for item "${it.name || it.sku_id}". Quantity must be at least 1.`,
        });
      }
    }

    const catalog = await getFullCatalog();

    // Resolve target shopkeeper from ID or public Shop Code (e.g. LG-EG93PK)
    let rawShopInput = req.body.shopkeeper_id || req.body.shop_code || req.body.store_code;
    let targetShopkeeperId = null;
    let activeShop = null;

    if (rawShopInput) {
      const cleanInput = String(rawShopInput).trim();
      const cleanUpper = cleanInput.toUpperCase();
      if (mongoose.connection.readyState === 1) {
        activeShop = await Shopkeeper.findOne({
          $or: [
            { shopkeeper_id: cleanInput },
            { shop_code: cleanUpper },
            { shop_code: cleanUpper.startsWith('LG-') ? cleanUpper : `LG-${cleanUpper}` },
          ],
        });
      } else {
        activeShop = memoryStore.shopkeepers?.find(
          (s) =>
            s.shopkeeper_id === cleanInput ||
            s.shop_code?.toUpperCase() === cleanUpper ||
            s.shop_code?.toUpperCase() === (cleanUpper.startsWith('LG-') ? cleanUpper : `LG-${cleanUpper}`)
        ) || (memoryStore.shopkeeper?.shop_code?.toUpperCase() === cleanUpper ? memoryStore.shopkeeper : null);
      }
      if (activeShop) {
        targetShopkeeperId = activeShop.shopkeeper_id;
      }
    }

    // If still not resolved, try inferring from the first item in the catalog
    if (!targetShopkeeperId) {
      const firstLive = items[0] ? catalog.find((p) => p.sku_id === items[0].sku_id) : null;
      targetShopkeeperId = firstLive?.shopkeeper_id;
      if (targetShopkeeperId) {
        activeShop = await getActiveShopkeeper(targetShopkeeperId);
      }
    }

    if (!targetShopkeeperId) {
      return res.status(400).json({
        success: false,
        error: 'Target store could not be resolved from shopkeeper_id or shop_code.',
      });
    }

    // Check if request is authenticated as the shopkeeper testing their own store
    const { role: callerRole, user: callerUser } = await identifyUser(req);
    const isOwnerTest = callerRole === 'shopkeeper' && callerUser && (
      !rawShopInput || callerUser.shopkeeper_id === targetShopkeeperId
    );

    let registeredCustomer = null;

    if (isOwnerTest) {
      registeredCustomer = {
        customer_id: `owner_${callerUser.shopkeeper_id}`,
        name: customer_name || (callerUser.store_name ? `${callerUser.store_name} (Owner Preview)` : 'Store Owner (Preview)'),
        phone: customer_phone || callerUser.phone || '+910000000000',
        address: customer_address || 'Store Owner Self-Test',
        is_owner_preview: true,
      };
    } else {
      if (!customer_phone && !customer_id) {
        return res.status(403).json({
          success: false,
          error: '403 Forbidden - Access Denied',
          message: 'Customer account authentication required to place an order. Guest checkout is not permitted.',
        });
      }

      const cleanDigits = (customer_phone || '').replace(/[^0-9]/g, '').slice(-10);
      if (cleanDigits.length < 10 && !customer_id) {
        return res.status(400).json({
          success: false,
          error: 'Please provide a valid 10-digit mobile number.',
        });
      }

      if (mongoose.connection.readyState === 1) {
        registeredCustomer = await Customer.findOne({
          $or: [
            ...(customer_id ? [{ customer_id }] : []),
            ...(cleanDigits ? [{ phone: { $regex: cleanDigits } }] : []),
          ],
        });

        if (!registeredCustomer) {
          // Seamless customer auto-registration for guest / mobile customer storefront checkout
          const newCustId = `cust_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
          registeredCustomer = await Customer.create({
            customer_id: newCustId,
            shopkeeper_id: targetShopkeeperId,
            name: (customer_name && customer_name.trim()) || 'Store Customer',
            phone: `+91${cleanDigits}`,
            address: (customer_address && customer_address.trim()) || '',
            pin: '1234',
            role: 'customer',
            is_registered: true,
            current_balance: 0,
            last_updated: new Date().toISOString(),
          });
        } else {
          // Sync updated name or delivery address if provided
          let updated = false;
          if (customer_address && customer_address.trim()) {
            registeredCustomer.address = customer_address.trim();
            updated = true;
          }
          if (customer_name && customer_name.trim() && (!registeredCustomer.name || registeredCustomer.name === 'Store Customer')) {
            registeredCustomer.name = customer_name.trim();
            updated = true;
          }
          if (updated) {
            registeredCustomer.last_updated = new Date().toISOString();
            await registeredCustomer.save();
          }
        }
      } else {
        registeredCustomer = memoryStore.customers.find(
          (c) =>
            (customer_id && c.customer_id === customer_id) ||
            (cleanDigits && c.phone && c.phone.includes(cleanDigits))
        );
        if (!registeredCustomer) {
          const newCustId = `cust_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
          registeredCustomer = {
            customer_id: newCustId,
            shopkeeper_id: targetShopkeeperId,
            name: (customer_name && customer_name.trim()) || 'Store Customer',
            phone: `+91${cleanDigits}`,
            address: (customer_address && customer_address.trim()) || '',
            pin: '1234',
            role: 'customer',
            is_registered: true,
            current_balance: 0,
            last_updated: new Date().toISOString(),
          };
          memoryStore.customers.push(registeredCustomer);
        }
      }
    }

    // Validate that cart products belong to the selected store (Storefront isolation)
    for (const rawItem of items) {
      const liveProduct = catalog.find((p) => p.sku_id === rawItem.sku_id);
      if (liveProduct && liveProduct.shopkeeper_id && targetShopkeeperId) {
        const prodStore = liveProduct.shopkeeper_id;
        if (prodStore !== targetShopkeeperId && !(targetShopkeeperId === 'shop_12345' && prodStore === 'default')) {
          return res.status(400).json({
            success: false,
            error: `Product "${liveProduct.name}" does not belong to store "${targetShopkeeperId}". Cart cannot mix items from multiple stores.`,
          });
        }
      }

      // Food Safety: Expired products must be strictly excluded from customer purchase
      if (liveProduct) {
        const isDisposed = Boolean(liveProduct.is_disposed);
        const daysUntilExp = liveProduct.expiry_date ? getDaysUntilExpiryIST(liveProduct.expiry_date) : null;
        const isExpired = isDisposed || (daysUntilExp !== null && daysUntilExp < 0);
        if (isExpired) {
          return res.status(400).json({
            success: false,
            error: `Cannot purchase expired product "${liveProduct.name}". This item expired on ${liveProduct.expiry_date} and has been excluded from sale.`,
          });
        }
      }
    }

    // Duplicate Prevention: Check if customer retried request within 20 seconds
    const cleanCustomerPhone = registeredCustomer.phone;
    if (mongoose.connection.readyState === 1 && !isOwnerTest) {
      const recentDuplicate = await Order.findOne({
        shopkeeper_id: targetShopkeeperId,
        customer_phone: cleanCustomerPhone,
        createdAt: { $gte: new Date(Date.now() - 20000) },
      });

      if (recentDuplicate) {
        return res.status(200).json({
          success: true,
          message: 'Order already received',
          is_duplicate: true,
          order: recentDuplicate,
        });
      }
    }

    const order_id = `ord_${Date.now()}_${Math.floor(Math.random() * 9000 + 1000)}`;
    let hasOutOfStock = false;
    const whatsappChatHistory = [];

    // Check inventory stock and automatically discover substitutions for any out-of-stock items
    const enrichedItems = items.map((rawItem) => {
      const liveProduct = catalog.find((p) => p.sku_id === rawItem.sku_id) || null;
      const isOutOfStock = liveProduct ? liveProduct.stock_qty <= 0 : false;

      let alternative_sku = null;
      let alternative_name = null;
      let alternative_price = 0;
      let alternative_savings = 0;
      let alternative_reason = '';
      let customer_decision = 'NONE';

      if (isOutOfStock && liveProduct) {
        hasOutOfStock = true;
        customer_decision = 'PENDING';
        const proposal = findBestSubstitution(liveProduct, catalog);

        if (proposal) {
          alternative_sku = proposal.substitute_product.sku_id;
          alternative_name = proposal.substitute_product.name;
          alternative_price = proposal.substitute_product.selling_price;
          alternative_savings = Math.max(0, (rawItem.price || liveProduct.selling_price) - proposal.substitute_product.selling_price);
          alternative_reason = proposal.reason;

          // Build automated AI suggestion message for customer WhatsApp
          const msgBody = buildAlternativeSuggestionWhatsAppMessage({
            shopName: activeShop?.store_name || 'LocoGro Kirana Store',
            customerName: (customer_name && customer_name.trim()) || registeredCustomer.name,
            orderId: order_id,
            outOfStockItemName: rawItem.name || liveProduct.name,
            outOfStockPrice: Number(rawItem.price) || liveProduct.selling_price,
            alternativeName: proposal.substitute_product.name,
            alternativePrice: proposal.substitute_product.selling_price,
            alternativeSavings: alternative_savings,
            alternativeReason: proposal.reason,
          });

          whatsappChatHistory.push({
            id: `msg_sug_${Date.now()}_${rawItem.sku_id}`,
            sender: 'AI_SYSTEM',
            message: msgBody,
            timestamp: new Date().toISOString(),
            action_type: 'SUGGESTION_SENT',
          });
        }
      }

      return {
        sku_id: rawItem.sku_id,
        name: rawItem.name || liveProduct?.name || 'Item',
        qty: Number(rawItem.qty ?? rawItem.quantity) || 1,
        unit: rawItem.unit || liveProduct?.unit || 'pack',
        price: Number(rawItem.price) || liveProduct?.selling_price || 0,
        out_of_stock: isOutOfStock,
        is_crossed_out: false,
        status: isOutOfStock ? 'PENDING_APPROVAL' : 'ACTIVE',
        substituted_from: rawItem.substituted_from || null,
        substitution_note: rawItem.substitution_note || '',
        alternative_sku,
        alternative_name,
        alternative_price,
        alternative_savings,
        alternative_reason,
        customer_decision,
      };
    });

    const total = enrichedItems
      .filter((it) => !it.is_crossed_out)
      .reduce((sum, item) => sum + (Number(item.price) || 0) * (Number(item.qty) || 1), 0);

    const orderData = {
      order_id,
      shopkeeper_id: targetShopkeeperId,
      customer_id: registeredCustomer.customer_id,
      customer_name: (customer_name && customer_name.trim()) || registeredCustomer.name,
      customer_phone: registeredCustomer.phone,
      customer_address: (customer_address && customer_address.trim()) || registeredCustomer.address || '',
      source,
      delivery_type,
      payment_method: req.body.payment_method || 'UPI',
      status: 'RECEIVED',
      items: enrichedItems,
      original_total: total,
      total,
      has_out_of_stock: hasOutOfStock,
      pending_whatsapp_reply: hasOutOfStock,
      whatsapp_chat_history: whatsappChatHistory,
      created_at: new Date().toISOString(),
    };

    if (mongoose.connection.readyState === 1) {
      const newOrder = await Order.create(orderData);

      // Real-Time Dual-Write: Mirror live order and customer to local MySQL 8.0
      try {
        await syncOrderToMySQL(newOrder.toObject ? newOrder.toObject() : orderData);
        if (registeredCustomer) {
          await syncCustomerToMySQL(registeredCustomer);
        }
      } catch (sqlErr) {
        console.warn('MySQL dual-write order sync notice:', sqlErr.message);
      }

      // Decrement stock for in-stock active items
      for (const itm of enrichedItems) {
        if (!itm.out_of_stock && !itm.is_crossed_out && itm.qty > 0) {
          await Product.findOneAndUpdate(
            { sku_id: itm.sku_id },
            { $inc: { stock_qty: -Number(itm.qty) } }
          );
        }
      }

      await Customer.findOneAndUpdate(
        { customer_id: registeredCustomer.customer_id },
        {
          $set: {
            last_updated: new Date().toISOString(),
            ...(customer_address ? { address: customer_address.trim() } : {}),
          },
        }
      );

      // Record any outbound suggestion WhatsApp messages in collection
      for (const chatMsg of whatsappChatHistory) {
        await WhatsAppMessage.create({
          message_id: chatMsg.id,
          order_id,
          customer_phone: registeredCustomer.phone,
          shopkeeper_id: targetShopkeeperId,
          direction: 'OUTBOUND',
          sender: 'AI_SYSTEM',
          body: chatMsg.message,
          intent: 'GENERAL_QUERY',
          action_type: 'SUGGESTION_SENT',
          processed: true,
        });
      }

      return res.status(201).json({ success: true, message: 'Order created', order: newOrder });
    }

    // In-memory fallback
    for (const itm of enrichedItems) {
      if (!itm.out_of_stock && !itm.is_crossed_out && itm.qty > 0) {
        const prod = memoryStore.products?.find((p) => p.sku_id === itm.sku_id);
        if (prod) prod.stock_qty = Math.max(0, (prod.stock_qty || 0) - Number(itm.qty));
      }
    }
    memoryStore.orders.unshift(orderData);
    res.status(201).json({ success: true, message: 'Order created', order: orderData });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Handles customer decision on out-of-stock product alternative
 * (When customer replies via WhatsApp: 1 / YES -> Accept Alternative, 2 / NO -> Remove & Deduct)
 */
export const handleCustomerDecision = async (req, res) => {
  try {
    const { id } = req.params;
    const { decision: explicitDecision, messageText, sku_id } = req.body;

    let targetDecision = explicitDecision;
    if (!targetDecision && messageText) {
      const parsed = parseCustomerDecision(messageText);
      targetDecision = parsed.decision;
    }

    if (!targetDecision || (targetDecision !== 'ACCEPTED' && targetDecision !== 'REJECTED')) {
      return res.status(400).json({
        success: false,
        error: 'Invalid decision. Must be ACCEPTED (1/YES) or REJECTED (2/NO).',
      });
    }

    let order = null;
    let isMongo = mongoose.connection.readyState === 1;

    if (isMongo) {
      order = await Order.findOne({ order_id: id });
    } else {
      order = memoryStore.orders.find((o) => o.order_id === id);
    }

    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }

    // Find the out-of-stock item
    let targetIndex = -1;
    if (sku_id) {
      targetIndex = order.items.findIndex((it) => it.sku_id === sku_id && it.out_of_stock);
    }
    if (targetIndex === -1) {
      targetIndex = order.items.findIndex((it) => it.out_of_stock && it.customer_decision === 'PENDING');
    }
    if (targetIndex === -1) {
      targetIndex = order.items.findIndex((it) => it.out_of_stock);
    }

    if (targetIndex === -1) {
      return res.status(400).json({
        success: false,
        error: 'No pending out-of-stock item found in this order to resolve.',
      });
    }

    const outItem = order.items[targetIndex];
    const catalog = await getFullCatalog();
    const subProduct = outItem.alternative_sku
      ? catalog.find((p) => p.sku_id === outItem.alternative_sku)
      : null;

    let replyMessage = '';

    // Record incoming customer chat message
    if (messageText) {
      order.whatsapp_chat_history.push({
        id: `msg_in_${Date.now()}`,
        sender: 'CUSTOMER',
        message: messageText,
        timestamp: new Date().toISOString(),
        action_type: targetDecision === 'ACCEPTED' ? 'CUSTOMER_ACCEPTED' : 'CUSTOMER_REJECTED',
      });
    }

    if (targetDecision === 'ACCEPTED') {
      // 1. Cross out the out-of-stock item
      outItem.is_crossed_out = true;
      outItem.status = 'CROSSED_OUT';
      outItem.customer_decision = 'ACCEPTED';

      // 2. Add the alternative product to the order items list
      const replacementSku = subProduct?.sku_id || outItem.alternative_sku || 'SKU-SUB';
      const replacementName = subProduct?.name || outItem.alternative_name || 'Alternative Item';
      const replacementPrice = subProduct?.selling_price || outItem.alternative_price || outItem.price;

      // Check if replacement already exists in items to avoid duplicates
      const alreadySubstituted = order.items.some(
        (it) => it.sku_id === replacementSku && it.substituted_from === outItem.sku_id
      );

      if (!alreadySubstituted) {
        order.items.push({
          sku_id: replacementSku,
          name: replacementName,
          qty: outItem.qty,
          unit: subProduct?.unit || outItem.unit || 'pack',
          price: replacementPrice,
          out_of_stock: false,
          is_crossed_out: false,
          status: 'ACTIVE',
          substituted_from: outItem.sku_id,
          substitution_note: `Option B: Replaced out-of-stock ${outItem.name} (Customer Agreed)`,
          customer_decision: 'NONE',
        });
      }

      // 3. Recalculate total
      order.total = order.items
        .filter((it) => !it.is_crossed_out)
        .reduce((sum, it) => sum + (Number(it.price) || 0) * (Number(it.qty) || 1), 0);

      // 4. Build AI confirmation response
      replyMessage = buildDecisionConfirmationWhatsAppMessage({
        customerName: order.customer_name,
        orderId: order.order_id,
        decision: 'ACCEPTED',
        outOfStockItemName: outItem.name,
        alternativeName: replacementName,
        alternativePrice: replacementPrice,
        newTotal: order.total,
      });
    } else {
      // REJECTED:
      // 1. Cross out the out-of-stock item
      outItem.is_crossed_out = true;
      outItem.status = 'CROSSED_OUT';
      outItem.customer_decision = 'REJECTED';

      // 2. Deduct price from total
      order.total = order.items
        .filter((it) => !it.is_crossed_out)
        .reduce((sum, it) => sum + (Number(it.price) || 0) * (Number(it.qty) || 1), 0);

      // 3. Build AI confirmation response
      replyMessage = buildDecisionConfirmationWhatsAppMessage({
        customerName: order.customer_name,
        orderId: order.order_id,
        decision: 'REJECTED',
        outOfStockItemName: outItem.name,
        deductedAmount: (Number(outItem.price) || 0) * (Number(outItem.qty) || 1),
        newTotal: order.total,
      });
    }

    // Check if any more pending out-of-stock items remain
    const remainingPending = order.items.some(
      (it) => it.out_of_stock && it.customer_decision === 'PENDING'
    );
    order.pending_whatsapp_reply = remainingPending;

    // Add outgoing AI confirmation to chat history
    order.whatsapp_chat_history.push({
      id: `msg_conf_${Date.now()}`,
      sender: 'AI_SYSTEM',
      message: replyMessage,
      timestamp: new Date().toISOString(),
      action_type: targetDecision === 'ACCEPTED' ? 'CUSTOMER_ACCEPTED' : 'CUSTOMER_REJECTED',
    });

    if (isMongo) {
      await order.save();
      if (order.customer_phone) {
        await WhatsAppMessage.create({
          message_id: `msg_db_${Date.now()}`,
          order_id: order.order_id,
          customer_phone: order.customer_phone,
          shopkeeper_id: order.shopkeeper_id,
          direction: 'OUTBOUND',
          sender: 'AI_SYSTEM',
          body: replyMessage,
          intent: targetDecision === 'ACCEPTED' ? 'ACCEPT_ALTERNATIVE' : 'REJECT_ALTERNATIVE',
          decision: targetDecision,
          action_type: 'CONFIRMATION_SENT',
          processed: true,
        });
      }
    }

    res.json({
      success: true,
      message: `Order updated successfully with decision: ${targetDecision}`,
      decision: targetDecision,
      reply_message: replyMessage,
      order,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Simulates WhatsApp message receipt from customer
 */
export const simulateCustomerReply = async (req, res) => {
  try {
    const { id } = req.params;
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ success: false, error: 'message text is required' });
    }

    const parsed = parseCustomerDecision(message);
    req.body.decision = parsed.decision;
    req.body.messageText = message;

    return handleCustomerDecision(req, res);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Automatically resolves out-of-stock alternative decision autonomously
 * (Auto-pilot mode: customer auto-agrees or auto-rejects after notification)
 */
export const autoResolveDecision = async (req, res) => {
  try {
    const { id } = req.params;
    const { decision = 'ACCEPTED', delayMs = 0 } = req.body;

    const execute = async () => {
      req.body.decision = decision;
      req.body.messageText = decision === 'ACCEPTED'
        ? '1 - Haan Fortune Atta bhej do (Autonomous WhatsApp Auto-Reply)'
        : '2 - Nahi mat bhejo, deduct price (Autonomous WhatsApp Auto-Reply)';
      return handleCustomerDecision(req, res);
    };

    if (delayMs > 0) {
      setTimeout(execute, delayMs);
    } else {
      return execute();
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

/**
 * Sends/generates WhatsApp alternative suggestion message for an order
 */
export const sendAlternativeWhatsApp = async (req, res) => {
  try {
    const { id } = req.params;
    let order = null;

    if (mongoose.connection.readyState === 1) {
      order = await Order.findOne({ order_id: id });
    } else {
      order = memoryStore.orders.find((o) => o.order_id === id);
    }

    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }

    const outItem = order.items.find((it) => it.out_of_stock);
    if (!outItem) {
      return res.status(400).json({ success: false, error: 'No out-of-stock items in this order' });
    }

    const activeShop = await getActiveShopkeeper();
    const messageText = buildAlternativeSuggestionWhatsAppMessage({
      shopName: activeShop?.store_name || 'LocoGro Kirana Store',
      customerName: order.customer_name,
      orderId: order.order_id,
      outOfStockItemName: outItem.name,
      outOfStockPrice: outItem.price,
      alternativeName: outItem.alternative_name || 'Alternative Item',
      alternativePrice: outItem.alternative_price || outItem.price,
      alternativeSavings: outItem.alternative_savings || 0,
      alternativeReason: outItem.alternative_reason || '',
    });

    const cleanPhone = order.customer_phone ? order.customer_phone.replace(/[^0-9]/g, '') : '';
    const phoneParam = cleanPhone ? `phone=${cleanPhone}&` : '';
    const whatsappUrl = `whatsapp://send?${phoneParam}text=${encodeURIComponent(messageText)}`;
    const webWhatsappUrl = `https://api.whatsapp.com/send?${phoneParam}text=${encodeURIComponent(messageText)}`;

    // Append to chat history
    order.whatsapp_chat_history.push({
      id: `msg_send_${Date.now()}`,
      sender: 'AI_SYSTEM',
      message: messageText,
      timestamp: new Date().toISOString(),
      action_type: 'SUGGESTION_SENT',
    });

    if (mongoose.connection.readyState === 1) {
      await order.save();
    }

    res.json({
      success: true,
      message_text: messageText,
      whatsapp_url: whatsappUrl,
      web_whatsapp_url: webWhatsappUrl,
      order,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const getSubstitution = async (req, res) => {
  try {
    const { sku_id } = req.query;
    if (!sku_id) {
      return res.status(400).json({ success: false, error: 'sku_id is required' });
    }

    const catalog = await getFullCatalog();
    const originalProduct = catalog.find((p) => p.sku_id === sku_id);

    if (!originalProduct) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }

    const proposal = findBestSubstitution(originalProduct, catalog);

    res.json({
      success: true,
      has_substitute: !!proposal,
      proposal,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const applySubstitution = async (req, res) => {
  try {
    const { id } = req.params;
    const { original_sku, substitute_sku, accept } = req.body;

    req.body.decision = accept ? 'ACCEPTED' : 'REJECTED';
    req.body.sku_id = original_sku;
    return handleCustomerDecision(req, res);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ success: false, error: 'Status is required' });
    }

    const { user } = await identifyUser(req);

    if (mongoose.connection.readyState === 1) {
      const order = await Order.findOne({
        $or: [
          { order_id: id },
          ...(mongoose.Types.ObjectId.isValid(id) ? [{ _id: id }] : []),
        ],
      });

      if (!order) return res.status(404).json({ success: false, error: 'Order not found' });

      // Check shopkeeper authorization if caller is authenticated shopkeeper
      if (user && user.role === 'shopkeeper' && user.shopkeeper_id !== order.shopkeeper_id) {
        return res.status(403).json({
          success: false,
          error: '403 Forbidden - Access Denied',
          message: 'You are not authorized to update orders from another store.',
        });
      }

      order.status = status;
      await order.save();
      return res.json({ success: true, message: 'Order status updated successfully', order });
    }

    const order = memoryStore.orders.find((o) => o.order_id === id);
    if (!order) return res.status(404).json({ success: false, error: 'Order not found' });

    if (user && user.role === 'shopkeeper' && user.shopkeeper_id !== order.shopkeeper_id) {
      return res.status(403).json({
        success: false,
        error: '403 Forbidden - Access Denied',
        message: 'You are not authorized to update orders from another store.',
      });
    }

    order.status = status;
    res.json({ success: true, message: 'Order status updated successfully', order });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

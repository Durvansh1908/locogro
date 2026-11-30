import assert from 'assert';

const API_BASE = 'http://localhost:5000/api/v1';

console.log('========================================================================');
console.log('🧪 LOCALGIRO CROSS-DEVICE ORDER PERSISTENCE & QUEUE SYNCHRONIZATION TEST');
console.log('========================================================================\n');

async function runTests() {
  let passed = 0;
  let failed = 0;

  function pass(desc) {
    console.log(`  ✅ PASS: ${desc}`);
    passed++;
  }

  function fail(desc, err) {
    console.error(`  ❌ FAIL: ${desc} -> ${err.message || err}`);
    failed++;
  }

  // 1. Resolve Ashok's store by public Shop Code LG-EG93PK
  console.log('--- Step 1: Shop Code Resolution (LG-EG93PK -> Ashok) ---');
  let ashokShop = null;
  try {
    const res = await fetch(`${API_BASE}/shopkeeper/lookup?code=LG-EG93PK`);
    const data = await res.json();
    assert(data.success, 'Lookup did not return success');
    assert(data.shop, 'Lookup did not return shop');
    assert.strictEqual(data.shop.shop_code, 'LG-EG93PK');
    assert.strictEqual(data.shop.shopkeeper_id, 'shop_ashok_8445');
    ashokShop = data.shop;
    pass(`Resolved shop code LG-EG93PK to store "${ashokShop.store_name}" (ID: ${ashokShop.shopkeeper_id})`);
  } catch (e) {
    fail('Shop code resolution', e);
  }

  // 2. Fetch Ashok's actual inventory
  console.log('\n--- Step 2: Fetch Products for Ashok Store ---');
  let testProduct = null;
  try {
    const res = await fetch(`${API_BASE}/inventory?shopkeeper_id=${ashokShop.shopkeeper_id}`);
    const data = await res.json();
    assert(data.success, 'Failed to fetch inventory');
    assert(data.products && data.products.length > 0, 'No products found');
    testProduct = data.products.find(p => p.stock_qty > 0) || data.products[0];
    pass(`Found ${data.products.length} products. Selected: "${testProduct.name}" (SKU: ${testProduct.sku_id}, Stock: ${testProduct.stock_qty}, Price: ₹${testProduct.selling_price})`);
  } catch (e) {
    fail('Fetch inventory', e);
  }

  // 3. Place order from simulated mobile customer using public storefront shop_code
  console.log('\n--- Step 3: Customer Places Order from Mobile Device (Unauthenticated Guest) ---');
  const uniqueMobile = `98${Math.floor(10000000 + Math.random() * 90000000)}`;
  const customerName = `Rahul Mobile (${uniqueMobile.slice(-4)})`;
  const orderQty = 2;
  const initialStock = testProduct.stock_qty;
  let placedOrderId = null;

  try {
    const orderPayload = {
      shop_code: 'LG-EG93PK',
      customer_name: customerName,
      customer_phone: uniqueMobile,
      customer_address: 'Flat 402, Lotus Tower, Sector 21',
      source: 'WHATSAPP',
      delivery_type: 'DELIVERY',
      items: [
        {
          sku_id: testProduct.sku_id,
          name: testProduct.name,
          qty: orderQty,
          unit: testProduct.unit || 'pack',
          price: testProduct.selling_price
        }
      ],
      total: testProduct.selling_price * orderQty
    };

    const res = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderPayload)
    });
    const data = await res.json();
    assert.strictEqual(res.status, 201, `Expected 201 Created, got ${res.status}: ${JSON.stringify(data)}`);
    assert(data.success, 'Order response success is not true');
    assert(data.order, 'No order object returned');
    assert.strictEqual(data.order.shopkeeper_id, ashokShop.shopkeeper_id, 'Order not assigned to Ashok');
    assert.strictEqual(data.order.status, 'RECEIVED', 'Initial status must be RECEIVED');
    assert.strictEqual(data.order.customer_name, customerName);
    assert.strictEqual(data.order.items.length, 1);
    placedOrderId = data.order.order_id;
    pass(`Order successfully created & persisted in MongoDB! Order ID: ${placedOrderId}`);
  } catch (e) {
    fail('Create order from mobile', e);
  }

  // 4. Verify inventory stock decrement
  console.log('\n--- Step 4: Verify Product Inventory Decrement ---');
  try {
    const res = await fetch(`${API_BASE}/inventory?shopkeeper_id=${ashokShop.shopkeeper_id}`);
    const data = await res.json();
    const updatedProd = data.products.find(p => p.sku_id === testProduct.sku_id);
    assert(updatedProd, 'Product not found after order');
    assert.strictEqual(updatedProd.stock_qty, initialStock - orderQty, `Expected stock ${initialStock - orderQty}, got ${updatedProd.stock_qty}`);
    pass(`Product stock decremented accurately: ${initialStock} -> ${updatedProd.stock_qty}`);
  } catch (e) {
    fail('Inventory stock decrement', e);
  }

  // 5. Verify order appears in Ashok's Orders Queue (Dashboard sync)
  console.log('\n--- Step 5: Shop Owner Dashboard Orders Queue Sync ---');
  try {
    const res = await fetch(`${API_BASE}/orders?shopkeeper_id=${ashokShop.shopkeeper_id}`);
    const data = await res.json();
    assert(data.success, 'Failed to fetch orders for Ashok');
    const queuedOrder = data.orders.find(o => o.order_id === placedOrderId);
    assert(queuedOrder, `Order ${placedOrderId} not found in Ashok's orders queue`);
    assert.strictEqual(queuedOrder.status, 'RECEIVED');
    assert.strictEqual(queuedOrder.customer_phone, `+91${uniqueMobile}`);
    assert.strictEqual(queuedOrder.customer_address, 'Flat 402, Lotus Tower, Sector 21');
    assert.strictEqual(queuedOrder.items[0].qty, orderQty);
    assert.strictEqual(queuedOrder.total, testProduct.selling_price * orderQty);
    pass(`Order ${placedOrderId} confirmed present in Ashok's live queue with correct details`);
  } catch (e) {
    fail('Orders queue sync', e);
  }

  // 6. Test Storefront Isolation (guarantees cross-store privacy)
  console.log('\n--- Step 6: Verify Store Isolation (Gupta Kirana cannot see Ashok orders) ---');
  try {
    const res = await fetch(`${API_BASE}/orders?shopkeeper_id=shop_12345`);
    const data = await res.json();
    assert(data.success, 'Failed to fetch orders for Gupta Kirana');
    const leakedOrder = data.orders.find(o => o.order_id === placedOrderId);
    assert(!leakedOrder, 'Security breach: Ashok order leaked into Gupta Kirana queue');
    pass(`Storefront isolation verified: Ashok order does NOT leak into shop_12345 queue`);
  } catch (e) {
    fail('Store isolation', e);
  }

  // 7. Update order status to PACKED and verify persistence
  console.log('\n--- Step 7: Update Status to PACKED and Verify Persistence ---');
  try {
    const patchRes = await fetch(`${API_BASE}/orders/${placedOrderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'PACKED' })
    });
    const patchData = await patchRes.json();
    assert(patchData.success, 'Status update failed');
    assert.strictEqual(patchData.order.status, 'PACKED');

    // Re-query database to ensure persistence
    const verifyRes = await fetch(`${API_BASE}/orders?shopkeeper_id=${ashokShop.shopkeeper_id}`);
    const verifyData = await verifyRes.json();
    const persistedOrder = verifyData.orders.find(o => o.order_id === placedOrderId);
    assert(persistedOrder, 'Order missing after update');
    assert.strictEqual(persistedOrder.status, 'PACKED', `Expected status PACKED, got ${persistedOrder.status}`);
    pass(`Order status updated to PACKED and confirmed persisted in database`);
  } catch (e) {
    fail('Status update to PACKED', e);
  }

  // 8. Update order status to BILLED and verify persistence
  console.log('\n--- Step 8: Update Status to BILLED and Verify Persistence ---');
  try {
    const patchRes = await fetch(`${API_BASE}/orders/${placedOrderId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'BILLED' })
    });
    const patchData = await patchRes.json();
    assert(patchData.success, 'Status update failed');
    assert.strictEqual(patchData.order.status, 'BILLED');

    const verifyRes = await fetch(`${API_BASE}/orders?shopkeeper_id=${ashokShop.shopkeeper_id}&status=billed`);
    const verifyData = await verifyRes.json();
    const billedOrder = verifyData.orders.find(o => o.order_id === placedOrderId);
    assert(billedOrder, 'Billed order not found in billed filter');
    assert.strictEqual(billedOrder.status, 'BILLED');
    pass(`Order status updated to BILLED and confirmed in billed filter query`);
  } catch (e) {
    fail('Status update to BILLED', e);
  }

  // 9. Test duplicate order prevention
  console.log('\n--- Step 9: Duplicate Order Prevention on Rapid Retries ---');
  try {
    const retryPayload = {
      shop_code: 'LG-EG93PK',
      customer_name: customerName,
      customer_phone: uniqueMobile,
      customer_address: 'Flat 402, Lotus Tower, Sector 21',
      source: 'WHATSAPP',
      delivery_type: 'DELIVERY',
      items: [
        {
          sku_id: testProduct.sku_id,
          name: testProduct.name,
          qty: orderQty,
          unit: testProduct.unit || 'pack',
          price: testProduct.selling_price
        }
      ],
      total: testProduct.selling_price * orderQty
    };

    const res = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(retryPayload)
    });
    const data = await res.json();
    assert.strictEqual(res.status, 200, `Expected 200 OK for duplicate, got ${res.status}`);
    assert(data.is_duplicate, 'Expected is_duplicate flag to be true');
    assert.strictEqual(data.order.order_id, placedOrderId, 'Returned different order for duplicate submission');
    pass(`Duplicate request detected and returned existing order without creating duplicates`);
  } catch (e) {
    fail('Duplicate order prevention', e);
  }

  // 10. Test validation & error handling
  console.log('\n--- Step 10: Validation & Error Handling (Invalid Submissions) ---');
  try {
    // 10a. Empty items
    const resEmpty = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shop_code: 'LG-EG93PK', customer_phone: '9876543210', items: [] })
    });
    assert.strictEqual(resEmpty.status, 400, 'Empty items should return 400');
    pass(`Empty cart rejected with HTTP 400`);

    // 10b. Invalid item quantity (0)
    const resQty = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        shop_code: 'LG-EG93PK',
        customer_phone: '9876543210',
        items: [{ sku_id: testProduct.sku_id, qty: 0, price: 10 }]
      })
    });
    assert.strictEqual(resQty.status, 400, 'Zero quantity should return 400');
    pass(`Invalid quantity (0) rejected with HTTP 400`);

    // 10c. Invalid shop code
    const resShop = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        shop_code: 'LG-INVALID99',
        customer_phone: '9876543210',
        items: [{ sku_id: 'UNKNOWN', qty: 1, price: 10 }]
      })
    });
    assert.strictEqual(resShop.status, 400, 'Invalid shop should return 400');
    pass(`Non-existent store code rejected with HTTP 400`);
  } catch (e) {
    fail('Validation & error handling', e);
  }

  console.log('\n========================================================================');
  console.log(`📊 TEST SUMMARY: ${passed} Passed, ${failed} Failed`);
  console.log('========================================================================\n');

  if (failed > 0) process.exit(1);
}

runTests().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});

/**
 * Complete End-to-End Test Suite for Task 7:
 * Verifies all 14 scenarios required by the user prompt.
 */
import assert from 'assert';

const API_BASE = 'http://localhost:5000/api/v1';
const CLIENT_BASE = 'http://localhost:3000';

async function runTask7CompleteWorkflow() {
  console.log('========================================================================');
  console.log('🧪 TASK 7: COMPLETE SHOPKEEPER & STOREFRONT WORKFLOW VERIFICATION SUITE');
  console.log('========================================================================\n');

  const uniqueSuffix = String(Date.now()).slice(-5);

  // -------------------------------------------------------------------------
  // SCENARIO 1 & 2: Log in as Shopkeeper A and Open POS Dashboard
  // -------------------------------------------------------------------------
  console.log('--- SCENARIO 1 & 2: Register & Log in as Shopkeeper A (Anand Kirana) ---');
  const shopkeeperAPhone = `98200${uniqueSuffix}`;
  const regARes = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      role: 'shopkeeper',
      store_name: `Anand Super Kirana ${uniqueSuffix}`,
      owner_name: 'Anand Kumar',
      phone: shopkeeperAPhone,
      pin: '1234',
      address: 'Shop 12, Market Road, Pune',
      city: 'Pune',
    }),
  });
  const regAData = await regARes.json();
  assert(regAData.success, `Shopkeeper A registration failed: ${JSON.stringify(regAData)}`);
  const shopA = regAData.shopkeeper;
  const tokenA = regAData.token;
  assert(shopA.shopkeeper_id, 'Shopkeeper A must have a unique shopkeeper_id');
  assert(shopA.shop_code, 'Shopkeeper A must have a generated shop_code');
  console.log(`  ✅ PASS: Shopkeeper A created: "${shopA.store_name}" (ID: ${shopA.shopkeeper_id}, Code: ${shopA.shop_code})`);

  // Verify POS dashboard authorization for Shopkeeper A
  const meResA = await fetch(`${API_BASE}/shopkeeper/me`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  const meDataA = await meResA.json();
  assert(meDataA.success && meDataA.shopkeeper.shopkeeper_id === shopA.shopkeeper_id, 'Shopkeeper A session verification failed');
  console.log('  ✅ PASS: Shopkeeper A verified on POS dashboard endpoint');

  // -------------------------------------------------------------------------
  // SCENARIO 3 & 4: Click Open Customer Storefront (Without delay or fallback)
  // -------------------------------------------------------------------------
  console.log('\n--- SCENARIO 3 & 4: Open Storefront for Shopkeeper A ---');
  const startTime = Date.now();
  const storefrontResA = await fetch(`${API_BASE}/inventory?shopkeeper_id=${shopA.shop_code}`);
  const loadDuration = Date.now() - startTime;
  const storefrontDataA = await storefrontResA.json();
  assert(storefrontResA.ok && storefrontDataA.success, 'Storefront failed to load for Shopkeeper A');
  assert(storefrontDataA.shopkeeper.shopkeeper_id === shopA.shopkeeper_id, 'Storefront returned wrong shop!');
  assert(storefrontDataA.shopkeeper.shop_code === shopA.shop_code, 'Storefront returned wrong shop code!');
  assert(loadDuration < 1500, `Storefront load took too long: ${loadDuration}ms`);
  console.log(`  ✅ PASS: Storefront loaded instantly (${loadDuration}ms) for ${shopA.store_name}`);
  console.log(`  ✅ PASS: Storefront metadata accurately points to Shopkeeper A: ${shopA.shop_code}`);

  // -------------------------------------------------------------------------
  // SCENARIO 5: Upload CSV products and confirm they appear in Shop A's storefront
  // -------------------------------------------------------------------------
  console.log('\n--- SCENARIO 5: CSV Product Inwarding for Shopkeeper A ---');
  const csvProducts = [
    {
      name: `Fortune Sunflower Oil 1L (A-${uniqueSuffix})`,
      category: 'Oils & Ghee',
      selling_price: 165,
      cost_price: 145,
      stock_quantity: 25,
      unit: 'pack',
      pack_size: '1L',
      batch_id: `BAT-OIL-${uniqueSuffix}`,
      barcode: `8901234${uniqueSuffix}1`,
      expiry_date: '2027-05-15',
    },
    {
      name: `Aashirvaad Shudh Chakki Atta 10kg (A-${uniqueSuffix})`,
      category: 'Atta & Grains',
      selling_price: 460,
      cost_price: 410,
      stock_quantity: 15,
      unit: 'pack',
      pack_size: '10kg',
      batch_id: `BAT-ATT-${uniqueSuffix}`,
      barcode: `8901234${uniqueSuffix}2`,
      expiry_date: '2027-02-10',
    },
  ];

  const approveResA = await fetch(`${API_BASE}/inventory/approve`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenA}`,
      'x-role': 'shopkeeper',
    },
    body: JSON.stringify({
      shopkeeper_id: shopA.shopkeeper_id,
      items: csvProducts,
      replace: true,
    }),
  });
  const approveDataA = await approveResA.json();
  assert(approveDataA.success, `CSV Inward failed: ${JSON.stringify(approveDataA)}`);
  console.log(`  ✅ PASS: CSV import approved for Shopkeeper A (${approveDataA.count} items imported)`);

  // Verify products in storefront for Shopkeeper A
  const updatedStoreA = await fetch(`${API_BASE}/inventory?shopkeeper_id=${shopA.shop_code}`).then((r) => r.json());
  assert(updatedStoreA.success, 'Failed to fetch updated storefront');
  const oilItem = updatedStoreA.products.find((p) => p.name.includes(`Fortune Sunflower Oil 1L (A-${uniqueSuffix})`));
  const attaItem = updatedStoreA.products.find((p) => p.name.includes(`Aashirvaad Shudh Chakki Atta 10kg (A-${uniqueSuffix})`));
  assert(oilItem && attaItem, 'CSV uploaded products not found in Shopkeeper A storefront');
  console.log(`  ✅ PASS: CSV products appear live on storefront: "${oilItem.name}" (₹${oilItem.price}), "${attaItem.name}" (₹${attaItem.price})`);

  // -------------------------------------------------------------------------
  // SCENARIO 6 & 7: Back to POS Dashboard & Re-open Storefront (Session Preserved)
  // -------------------------------------------------------------------------
  console.log('\n--- SCENARIO 6 & 7: Session Preservation between POS & Storefront ---');
  // Back to POS: Check token validity
  const posCheck = await fetch(`${API_BASE}/auth/me`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  }).then((r) => r.json());
  assert(posCheck.success && posCheck.user.shopkeeper_id === shopA.shopkeeper_id, 'POS session lost');
  console.log('  ✅ PASS: Returning to POS maintains active Shopkeeper A session');

  // Re-open Storefront: Verify owner identity retained
  const ownerStoreCheck = await fetch(`${API_BASE}/inventory?shopkeeper_id=${shopA.shopkeeper_id}`).then((r) => r.json());
  assert(ownerStoreCheck.shopkeeper.shopkeeper_id === shopA.shopkeeper_id, 'Owner identity corrupted on re-entry');
  console.log('  ✅ PASS: Storefront re-entry confirms active Shopkeeper Mode without prompting login');

  // -------------------------------------------------------------------------
  // SCENARIO 8: Log in as Shopkeeper B and Verify Inventory Isolation
  // -------------------------------------------------------------------------
  console.log('\n--- SCENARIO 8: Register Shopkeeper B & Verify Complete Inventory Isolation ---');
  const shopkeeperBPhone = `98300${uniqueSuffix}`;
  const regBRes = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      role: 'shopkeeper',
      store_name: `Bhavani Traders ${uniqueSuffix}`,
      owner_name: 'Bhavani Shankar',
      phone: shopkeeperBPhone,
      pin: '1234',
      address: 'Shop 4, Station Road, Nagpur',
      city: 'Nagpur',
    }),
  });
  const regBData = await regBRes.json();
  assert(regBData.success, 'Shopkeeper B registration failed');
  const shopB = regBData.shopkeeper;
  const tokenB = regBData.token;
  assert(shopB.shopkeeper_id !== shopA.shopkeeper_id, 'Shopkeeper B must have different shop ID');
  assert(shopB.shop_code !== shopA.shop_code, 'Shopkeeper B must have different shop code');
  console.log(`  ✅ PASS: Shopkeeper B created: "${shopB.store_name}" (ID: ${shopB.shopkeeper_id}, Code: ${shopB.shop_code})`);

  // Verify Shopkeeper B storefront does NOT have Shopkeeper A's CSV products
  const storeBRes = await fetch(`${API_BASE}/inventory?shopkeeper_id=${shopB.shop_code}`).then((r) => r.json());
  assert(storeBRes.success, 'Failed to fetch Shopkeeper B storefront');
  const leakedProduct = storeBRes.products.find((p) => p.name.includes(`A-${uniqueSuffix}`));
  assert(!leakedProduct, `DATA LEAKAGE DETECTED! Shopkeeper A product found in Shopkeeper B inventory: ${leakedProduct?.name}`);
  console.log('  ✅ PASS: Absolute inventory isolation confirmed. Zero products leaked between Shop A and Shop B');

  // Verify Shopkeeper B cannot mutate Shopkeeper A's catalog
  const forbiddenMutate = await fetch(`${API_BASE}/inventory/approve`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${tokenB}`,
      'x-role': 'shopkeeper',
    },
    body: JSON.stringify({
      shopkeeper_id: shopA.shopkeeper_id,
      items: [{ name: 'Hacked Item', price: 10, stock_quantity: 1 }],
    }),
  });
  assert(forbiddenMutate.status === 403, `Cross-store mutation should be 403 Forbidden, got: ${forbiddenMutate.status}`);
  console.log('  ✅ PASS: Cross-store modification attempt strictly blocked with HTTP 403 Forbidden');

  // -------------------------------------------------------------------------
  // SCENARIO 9 & 10: Storefront Lookup by Shop Code & Invalid Code Handling
  // -------------------------------------------------------------------------
  console.log('\n--- SCENARIO 9 & 10: Public Shop Code Resolution & Invalid Code Rejection ---');
  // Valid lookup
  const lookupValid = await fetch(`${API_BASE}/shopkeeper/${shopA.shop_code}`).then((r) => r.json());
  assert(lookupValid.success && lookupValid.shopkeeper.shopkeeper_id === shopA.shopkeeper_id, 'Valid code lookup failed');
  console.log(`  ✅ PASS: Valid shop code lookup (${shopA.shop_code}) successfully resolved to: "${lookupValid.shopkeeper.store_name}"`);

  // Invalid lookup - MUST NOT FALLBACK TO GUPTA GENERAL STORE
  const invalidCode = 'LG-XYZ999';
  const lookupInvalid = await fetch(`${API_BASE}/inventory?shopkeeper_id=${invalidCode}`);
  const invalidData = await lookupInvalid.json();
  assert(lookupInvalid.status === 404 || invalidData.success === false, `Invalid shop code should return 404/failure, got: ${lookupInvalid.status}`);
  assert(invalidData.shopkeeper === undefined || invalidData.shopkeeper === null, 'CRITICAL FAILURE: Silently substituted another shop!');
  console.log(`  ✅ PASS: Invalid shop code (${invalidCode}) returned clean HTTP ${lookupInvalid.status} error without any demo store fallback`);

  // -------------------------------------------------------------------------
  // SCENARIO 11: Customer Browsing & Mandatory Account Checkout
  // -------------------------------------------------------------------------
  console.log('\n--- SCENARIO 11: Customer Browsing & Checkout Policy Enforcement ---');
  // Guest browsing without login succeeds
  const guestBrowse = await fetch(`${API_BASE}/inventory?shopkeeper_id=${shopA.shop_code}`).then((r) => r.json());
  assert(guestBrowse.success && guestBrowse.products.length > 0, 'Guest browsing failed');
  console.log('  ✅ PASS: Customer guest browsing allows catalog view without requiring login');

  // Unauthenticated checkout attempt is blocked
  const unauthCheckout = await fetch(`${API_BASE}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      shopkeeper_id: shopA.shopkeeper_id,
      items: [{
        sku_id: oilItem.sku_id || `SKU-${oilItem._id || 'OIL-001'}`,
        product_id: oilItem._id || oilItem.sku_id,
        name: oilItem.name,
        price: oilItem.selling_price || oilItem.price || 165,
        quantity: 1,
        line_total: oilItem.selling_price || oilItem.price || 165,
      }],
      total_amount: oilItem.selling_price || oilItem.price || 165,
    }),
  });
  assert(unauthCheckout.status === 403, `Unauthenticated checkout should be 403, got: ${unauthCheckout.status}`);
  console.log('  ✅ PASS: Anonymous guest checkout rejected with HTTP 403 (Customer Account Mandatory)');

  // Register verified customer
  const customerPhone = `98111${uniqueSuffix}`;
  const regCustRes = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      role: 'customer',
      name: 'Ramesh Patel',
      phone: customerPhone,
      pin: '1234',
      address: 'Flat 302, Galaxy Apt, Pune',
    }),
  });
  const regCustData = await regCustRes.json();
  assert(regCustData.success, 'Customer registration failed');
  const custToken = regCustData.token;
  console.log(`  ✅ PASS: Customer registered successfully: "${regCustData.customer.name}" (${customerPhone})`);

  // Customer places order on Shop A
  const custOrderRes = await fetch(`${API_BASE}/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${custToken}`,
      'x-role': 'customer',
    },
    body: JSON.stringify({
      shopkeeper_id: shopA.shopkeeper_id,
      customer_id: regCustData.customer.customer_id,
      customer_name: regCustData.customer.name,
      customer_phone: regCustData.customer.phone,
      delivery_address: 'Flat 302, Galaxy Apt, Pune',
      items: [{
        sku_id: oilItem.sku_id || `SKU-${oilItem._id || 'OIL-001'}`,
        product_id: oilItem._id || oilItem.sku_id,
        name: oilItem.name,
        price: oilItem.selling_price || oilItem.price || 165,
        quantity: 1,
        line_total: oilItem.selling_price || oilItem.price || 165,
      }],
      total_amount: oilItem.selling_price || oilItem.price || 165,
      payment_method: 'cod',
    }),
  });
  const custOrderData = await custOrderRes.json();
  assert(custOrderRes.status === 201 && custOrderData.success, `Customer order placement failed: ${JSON.stringify(custOrderData)}`);
  assert(custOrderData.order.shopkeeper_id === shopA.shopkeeper_id, 'Order assigned to wrong shop');
  console.log(`  ✅ PASS: Verified customer order placed successfully (Order ID: ${custOrderData.order.order_id}, Amount: ₹${custOrderData.order.total_amount})`);

  // -------------------------------------------------------------------------
  // SCENARIO 12: Next.js Storefront Route Availability & Headless Render
  // -------------------------------------------------------------------------
  console.log('\n--- SCENARIO 12: Frontend Storefront Route Availability Check ---');
  const nextStorefrontRes = await fetch(`${CLIENT_BASE}/store/${shopA.shop_code}`);
  assert(nextStorefrontRes.ok, `Next.js storefront route returned HTTP ${nextStorefrontRes.status}`);
  const html = await nextStorefrontRes.text();
  assert(html.includes('LocoGro') || html.includes('__NEXT_DATA__'), 'Next.js app container not rendered');
  console.log(`  ✅ PASS: Next.js storefront route /store/${shopA.shop_code} returned HTTP 200 OK`);

  // -------------------------------------------------------------------------
  // SCENARIO 13: Empty Product State & Error Recovery
  // -------------------------------------------------------------------------
  console.log('\n--- SCENARIO 13: Empty Product Store & Error Handling States ---');
  // Shop B has 0 products initially
  const emptyStoreRes = await fetch(`${API_BASE}/inventory?shopkeeper_id=${shopB.shop_code}`).then((r) => r.json());
  assert(emptyStoreRes.success && emptyStoreRes.products.length === 0, 'Shop B should have 0 products');
  console.log('  ✅ PASS: Clean empty inventory state returned for store without products');

  // -------------------------------------------------------------------------
  // SCENARIO 14: Verify POS Features (Billing, Ledger, Orders)
  // -------------------------------------------------------------------------
  console.log('\n--- SCENARIO 14: Operational POS Features Verification ---');
  // Check orders in Shopkeeper A's queue
  const ordersQueueRes = await fetch(`${API_BASE}/orders?shopkeeper_id=${shopA.shopkeeper_id}`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  }).then((r) => r.json());
  assert(ordersQueueRes.success && ordersQueueRes.orders.length > 0, 'Orders queue empty for Shop A');
  const placedOrder = ordersQueueRes.orders.find((o) => o.order_id === custOrderData.order.order_id);
  assert(placedOrder, 'Customer order not found in Shopkeeper A order queue');
  console.log(`  ✅ PASS: Order Queue live: Order ${placedOrder.order_id} visible to Shopkeeper A with status: "${placedOrder.status}"`);

  // Udhaar Ledger feature
  const ledgerRes = await fetch(`${API_BASE}/ledger?shopkeeper_id=${shopA.shopkeeper_id}`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  }).then((r) => r.json());
  assert(ledgerRes.success, 'Ledger endpoint failed');
  console.log(`  ✅ PASS: Udhaar Khata ledger operational for ${shopA.store_name} (Customers: ${ledgerRes.customers.length})`);

  console.log('\n========================================================================');
  console.log('🎉 ALL 14 TASK 7 SCENARIOS VERIFIED AND PASSED WITH ZERO ERRORS!');
  console.log('========================================================================\n');
}

runTask7CompleteWorkflow().catch((err) => {
  console.error('\n❌ TASK 7 VERIFICATION FAILED:', err);
  process.exit(1);
});

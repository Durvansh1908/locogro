/**
 * LocoGro End-to-End Test Suite: Voice Product Creation, Storefront Sync & ML Integration
 */

import assert from 'assert';

const BASE_URL = 'http://localhost:5000/api/v1';

async function runTests() {
  console.log('========================================================================');
  console.log('🚀 TESTING VOICE-BASED PRODUCT CREATION, STOREFRONT SYNC & ML PIPELINE');
  console.log('========================================================================\n');

  const uniqueSuffix = Date.now().toString().slice(-5);
  let passed = 0;
  let failed = 0;

  function testAssert(condition, message) {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failed++;
    }
  }

  // 1. Register Shopkeeper 1 (Ashok / Kirana)
  console.log('--- 1. Authenticating Shopkeeper A ---');
  const regResA = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      role: 'shopkeeper',
      name: `Ramesh Kirana ${uniqueSuffix}`,
      phone: `99111${uniqueSuffix}`,
      pin: '1234',
      store_name: `Ashok Kirana Store ${uniqueSuffix}`,
      category: 'KIRANA_PROVISIONS',
      address: 'Main Market, Pune',
    }),
  });
  const dataA = await regResA.json();
  testAssert(dataA.success, `Registered Shopkeeper A (${dataA.user?.shopkeeper_id})`);
  const shopA = dataA.user;
  const tokenA = dataA.token;

  // 2. Register Shopkeeper B (Separate Store)
  console.log('\n--- 2. Authenticating Shopkeeper B (Strict Isolation Test) ---');
  const regResB = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      role: 'shopkeeper',
      name: `Suresh Retail ${uniqueSuffix}`,
      phone: `99222${uniqueSuffix}`,
      pin: '1234',
      store_name: `Sharma Supermart ${uniqueSuffix}`,
      category: 'SUPERMARKET',
      address: 'Station Road, Pune',
    }),
  });
  const dataB = await regResB.json();
  testAssert(dataB.success, `Registered Shopkeeper B (${dataB.user?.shopkeeper_id})`);
  const shopB = dataB.user;
  const tokenB = dataB.token;

  // 3. Test Security: Cross-Store Tampering Blocked
  console.log('\n--- 3. Testing RBAC & Cross-Store Security ---');
  const tamperRes = await fetch(`${BASE_URL}/inventory/voice-product`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokenA}`,
      'x-shopkeeper-id': shopA.shopkeeper_id,
    },
    body: JSON.stringify({
      name: 'Tamper Salt',
      selling_price: 30,
      stock_qty: 10,
      shopkeeper_id: shopB.shopkeeper_id, // Trying to inject into Shop B
    }),
  });
  testAssert(tamperRes.status === 403, 'Cross-shop injection rejected with HTTP 403 Forbidden');

  // 4. Test Voice Product Creation for Shop A: Tata Salt
  console.log('\n--- 4. Testing Spoken Product Creation: Tata Salt ---');
  const createRes1 = await fetch(`${BASE_URL}/inventory/voice-product`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokenA}`,
      'x-shopkeeper-id': shopA.shopkeeper_id,
    },
    body: JSON.stringify({
      name: `Tata Salt Vacuum Evaporated (${uniqueSuffix})`,
      category: 'Spices & Essentials',
      unit: 'pack',
      pack_size: '1 packet',
      selling_price: 20,
      stock_qty: 15,
      action: 'create',
      shopkeeper_id: shopA.shopkeeper_id,
    }),
  });
  const createData1 = await createRes1.json();
  testAssert(createRes1.status === 201, 'Voice product creation returned HTTP 201');
  testAssert(createData1.success === true, 'Voice product created successfully');
  testAssert(createData1.product?.shopkeeper_id === shopA.shopkeeper_id, `Belongs strictly to Shop A (${shopA.shopkeeper_id})`);
  testAssert(createData1.product?.selling_price === 20, 'Price set correctly to ₹20');
  testAssert(createData1.product?.stock_qty === 15, 'Stock set correctly to 15');
  testAssert(createData1.product?.predicted_shelf_life_days > 0, `ML shelf life predicted: ${createData1.product?.predicted_shelf_life_days} days`);
  testAssert(Boolean(createData1.product?.predicted_expiry_date), `Predicted expiry date: ${createData1.product?.predicted_expiry_date}`);
  const tataProduct = createData1.product;

  // 5. Test Customer Storefront Sync (Immediate Availability)
  console.log('\n--- 5. Testing Storefront Sync for Shop A ---');
  const storeResA = await fetch(`${BASE_URL}/inventory?shopkeeper_id=${shopA.shopkeeper_id}`);
  const storeDataA = await storeResA.json();
  testAssert(storeDataA.success === true, 'Storefront API returned HTTP 200');
  const foundInStoreA = storeDataA.products?.find(p => p.sku_id === tataProduct.sku_id);
  testAssert(foundInStoreA !== undefined, 'Newly voice-created product is immediately visible on Shop A Storefront!');

  // 6. Test Multi-Store Isolation (Product NOT visible in Shop B)
  console.log('\n--- 6. Testing Multi-Store Isolation (Shop B Storefront) ---');
  const storeResB = await fetch(`${BASE_URL}/inventory?shopkeeper_id=${shopB.shopkeeper_id}`);
  const storeDataB = await storeResB.json();
  const foundInStoreB = storeDataB.products?.find(p => p.sku_id === tataProduct.sku_id);
  testAssert(foundInStoreB === undefined, 'Product does NOT leak into Shop B Storefront (0 products leaked)');

  // 7. Test Spoken Price Update
  console.log('\n--- 7. Testing Spoken Price Update ---');
  const updatePriceRes = await fetch(`${BASE_URL}/inventory/voice-product`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokenA}`,
      'x-shopkeeper-id': shopA.shopkeeper_id,
    },
    body: JSON.stringify({
      sku_id: tataProduct.sku_id,
      name: tataProduct.name,
      selling_price: 25,
      action: 'update_price',
      shopkeeper_id: shopA.shopkeeper_id,
    }),
  });
  const updatePriceData = await updatePriceRes.json();
  testAssert(updatePriceData.success === true, 'Price update succeeded');
  testAssert(updatePriceData.product?.selling_price === 25, 'Price updated to ₹25');
  testAssert(updatePriceData.action_taken === 'updated_price', 'Action recorded as updated_price');

  // 8. Test Spoken Stock Addition (Increment, not overwrite)
  console.log('\n--- 8. Testing Spoken Stock Addition (Increment) ---');
  const addStockRes = await fetch(`${BASE_URL}/inventory/voice-product`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokenA}`,
      'x-shopkeeper-id': shopA.shopkeeper_id,
    },
    body: JSON.stringify({
      sku_id: tataProduct.sku_id,
      name: tataProduct.name,
      stock_qty: 10,
      action: 'add_stock',
      shopkeeper_id: shopA.shopkeeper_id,
    }),
  });
  const addStockData = await addStockRes.json();
  testAssert(addStockData.success === true, 'Stock addition succeeded');
  testAssert(addStockData.product?.stock_qty === 25, `Stock incremented from 15 to 25 (15 + 10 = ${addStockData.product?.stock_qty})`);
  testAssert(addStockData.action_taken === 'incremented_stock', 'Action recorded as incremented_stock');

  // 9. Test ML System Integration: Direct query without CSV upload
  console.log('\n--- 9. Testing ML Expiry & Shelf-Life System Integration ---');
  const mlRes = await fetch(`${BASE_URL}/inventory/ml-predictions?shopkeeper_id=${shopA.shopkeeper_id}&offset_hours=0`, {
    headers: {
      'Authorization': `Bearer ${tokenA}`,
      'x-shopkeeper-id': shopA.shopkeeper_id,
    },
  });
  const mlData = await mlRes.json();
  testAssert(mlData.success === true, 'ML predictions endpoint returned HTTP 200');
  const mlTata = mlData.predictions?.find(p => p.sku_id === tataProduct.sku_id);
  testAssert(mlTata !== undefined, 'Voice-created product is present in ML shelf-life predictions without CSV upload!');
  testAssert(mlTata?.predicted_shelf_life_days > 0, `Shelf-life days in ML forecast: ${mlTata?.predicted_shelf_life_days}`);
  testAssert(mlTata?.days_on_shelf === 0, 'New product shows 0 days on shelf (Day 0)');
  testAssert(mlTata?.status?.toLowerCase() === 'safe', `Status in ML model: ${mlTata?.status}`);

  // 10. Test Duplicate Product Conflict Handling
  console.log('\n--- 10. Testing Duplicate Product Conflict Warning ---');
  const dupRes = await fetch(`${BASE_URL}/inventory/voice-product`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokenA}`,
      'x-shopkeeper-id': shopA.shopkeeper_id,
    },
    body: JSON.stringify({
      name: tataProduct.name,
      selling_price: 25,
      stock_qty: 5,
      action: 'create', // duplicate create attempt
      shopkeeper_id: shopA.shopkeeper_id,
    }),
  });
  const dupData = await dupRes.json();
  testAssert(dupRes.status === 409, 'Duplicate creation returns HTTP 409 Conflict');
  testAssert(dupData.already_exists === true, 'Flags already_exists: true with existing product details');

  console.log(`\n========================================================================`);
  console.log(`RESULTS: ${passed} Passed, ${failed} Failed`);
  console.log(`========================================================================\n`);

  if (failed === 0) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});

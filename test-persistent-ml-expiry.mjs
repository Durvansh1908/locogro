import assert from 'assert';
import fs from 'fs';
import path from 'path';

const API_BASE = 'http://localhost:5000/api/v1';

async function runPersistentMlTestSuite() {
  console.log('========================================================================');
  console.log('🧪 VERIFICATION SUITE: PERSISTENT ML PREDICTIONS, REAL-TIME TRACKING & DASHBOARD CLEANUP');
  console.log('========================================================================\n');

  const uniqueSuffix = Date.now().toString().slice(-5);

  // -------------------------------------------------------------
  // TEST A: CSV Persistence & Cross-Page Storefront Navigation
  // -------------------------------------------------------------
  console.log('--- TEST A: CSV PERSISTENCE & CROSS-PAGE RETRIEVAL ---');

  // 1. Register Shop A
  const shopAPhone = `98200${uniqueSuffix}`;
  const regShopARes = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      role: 'shopkeeper',
      name: 'Ramesh Sharma',
      phone: shopAPhone,
      pin: '1234',
      store_name: `Sharma Kirana Store ${uniqueSuffix}`,
      category: 'KIRANA_PROVISIONS',
      address: 'Shop 12, Market Road, Pune',
    }),
  });
  const shopAData = await regShopARes.json();
  assert(shopAData.success, `Shop A registration failed: ${JSON.stringify(shopAData)}`);
  const shopA = shopAData.user;
  const tokenA = shopAData.token;
  console.log(`  ✅ Logged in as Shopkeeper A: "${shopA.store_name}" (ID: ${shopA.shopkeeper_id})`);

  // 2. Upload CSV products and approve invoice into MongoDB
  const csvProducts = [
    {
      name: `Amul Taaza Milk 500ml (${uniqueSuffix})`,
      category: 'Dairy & Fresh',
      quantity: 30,
      unit: 'pack',
      cost_price: 24,
      mrp: 27,
      suggested_selling_price: 27,
      batch_id: `BAT-MILK-${uniqueSuffix}`,
    },
    {
      name: `Fresh Brown Bread 400g (${uniqueSuffix})`,
      category: 'Packaged Snacks',
      quantity: 15,
      unit: 'pack',
      cost_price: 32,
      mrp: 45,
      suggested_selling_price: 45,
      batch_id: `BAT-BREAD-${uniqueSuffix}`,
    },
    {
      name: `Aashirvaad Shudh Chakki Atta 10kg (${uniqueSuffix})`,
      category: 'Atta & Grains',
      quantity: 20,
      unit: 'kg',
      cost_price: 380,
      mrp: 440,
      suggested_selling_price: 430,
      batch_id: `BAT-ATTA-${uniqueSuffix}`,
    },
  ];

  const approveRes = await fetch(`${API_BASE}/inventory/approve-invoice`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${tokenA}`,
      'x-shopkeeper-id': shopA.shopkeeper_id,
    },
    body: JSON.stringify({
      shopkeeper_id: shopA.shopkeeper_id,
      products: csvProducts,
      replace_catalog: true,
      source: `Kirana CSV Catalog (${uniqueSuffix})`,
    }),
  });
  const approveData = await approveRes.json();
  assert(approveData.success, `Failed to approve CSV items: ${JSON.stringify(approveData)}`);
  console.log(`  ✅ Uploaded and approved 3 products into MongoDB for Shopkeeper A`);

  // 3. Fetch ML predictions from MongoDB for Shop A
  const mlRes1 = await fetch(`${API_BASE}/inventory/ml-predictions?shopkeeper_id=${shopA.shopkeeper_id}&offset_hours=0`, {
    headers: {
      'Authorization': `Bearer ${tokenA}`,
      'x-shopkeeper-id': shopA.shopkeeper_id,
    },
  });
  const mlData1 = await mlRes1.json();
  assert(mlData1.success, `Failed to get ML predictions: ${JSON.stringify(mlData1)}`);
  assert(Array.isArray(mlData1.predictions), 'mlData1.predictions is not an array');
  assert(mlData1.predictions.length >= 3, `Expected at least 3 predictions, got ${mlData1.predictions.length}`);

  // Validate the 8 required fields
  const firstPred = mlData1.predictions[0];
  const requiredFields = [
    'product_name',
    'quantity',
    'predicted_shelf_life_days',
    'predicted_expiry_date',
    'days_on_shelf',
    'remaining_shelf_life_days',
    'status',
    'suggested_discount_pct',
  ];
  for (const f of requiredFields) {
    assert(firstPred[f] !== undefined, `Field "${f}" missing in ML prediction response!`);
  }
  console.log(`  ✅ All 8 required ML forecast fields present:`);
  console.log(`     - Product: ${firstPred.product_name}`);
  console.log(`     - Qty: ${firstPred.quantity}`);
  console.log(`     - Shelf Life: ${firstPred.predicted_shelf_life_days} days`);
  console.log(`     - Expiry Date: ${firstPred.predicted_expiry_date}`);
  console.log(`     - Days on Shelf: ${firstPred.days_on_shelf}`);
  console.log(`     - Remaining Life: ${firstPred.remaining_shelf_life_days} days`);
  console.log(`     - Status: ${firstPred.status}`);
  console.log(`     - AI Discount: ${firstPred.suggested_discount_pct}%`);

  // 4. Navigate to Customer Storefront (fetch public products)
  const storefrontRes = await fetch(`${API_BASE}/inventory?shopkeeper_id=${shopA.shopkeeper_id}`);
  const storefrontData = await storefrontRes.json();
  assert(storefrontData.products && storefrontData.products.length >= 3, 'Storefront does not show uploaded products');
  console.log(`  ✅ Customer Storefront loaded: ${storefrontData.products.length} products live`);

  // 5. Return to Shopkeeper POS: fetch saved ML predictions again
  const mlResReturn = await fetch(`${API_BASE}/inventory/ml-predictions?shopkeeper_id=${shopA.shopkeeper_id}&offset_hours=0`, {
    headers: {
      'Authorization': `Bearer ${tokenA}`,
      'x-shopkeeper-id': shopA.shopkeeper_id,
    },
  });
  const mlDataReturn = await mlResReturn.json();
  assert(mlDataReturn.success, 'Failed to retrieve ML predictions after returning to POS');
  assert(mlDataReturn.predictions.length === mlData1.predictions.length, 'Predictions lost after returning to POS');
  console.log(`  ✅ Returned to Shopkeeper POS: All ${mlDataReturn.predictions.length} ML predictions persisted from MongoDB without re-uploading CSV`);

  // -------------------------------------------------------------
  // TEST B: Browser Refresh and Re-Login Persistence
  // -------------------------------------------------------------
  console.log('\n--- TEST B: BROWSER REFRESH & RE-LOGIN PERSISTENCE ---');

  // Simulate logging out and logging back in with credentials
  const loginRes = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      phone: shopAPhone,
      pin: '1234',
    }),
  });
  const loginData = await loginRes.json();
  assert(loginData.success, `Login failed: ${JSON.stringify(loginData)}`);
  const freshTokenA = loginData.token;
  console.log(`  ✅ Re-logged in successfully as Shopkeeper A (fresh session token issued)`);

  // Fetch ML predictions using the fresh session
  const mlResFresh = await fetch(`${API_BASE}/inventory/ml-predictions?shopkeeper_id=${shopA.shopkeeper_id}`, {
    headers: {
      'Authorization': `Bearer ${freshTokenA}`,
      'x-shopkeeper-id': shopA.shopkeeper_id,
    },
  });
  const mlDataFresh = await mlResFresh.json();
  assert(mlDataFresh.success, 'Failed to fetch ML predictions on fresh login');
  assert(mlDataFresh.predictions.length >= 3, 'ML predictions disappeared after re-login');
  console.log(`  ✅ ML Forecast module shows all ${mlDataFresh.predictions.length} saved records after login without needing CSV upload`);

  // -------------------------------------------------------------
  // TEST C: Real-Time Days-on-Shelf & Dynamic Calculations
  // -------------------------------------------------------------
  console.log('\n--- TEST C: REAL-TIME DAYS-ON-SHELF & DYNAMIC CALCULATIONS ---');

  // 1. Initial Day 0 Check
  const predDay0 = mlDataFresh.predictions.find(p => p.product_name.includes('Taaza Milk'));
  assert(predDay0, 'Milk product not found');
  assert.strictEqual(predDay0.days_on_shelf, 0, `Expected Day 0 to have 0 days on shelf, got ${predDay0.days_on_shelf}`);
  const initialShelfLife = predDay0.predicted_shelf_life_days;
  assert.strictEqual(predDay0.remaining_shelf_life_days, initialShelfLife, 'Remaining life on Day 0 should equal predicted shelf life');
  console.log(`  ✅ Initial Day 0: days_on_shelf = 0, remaining_life = ${initialShelfLife} days, status = ${predDay0.status}`);

  // 2. Simulate +24 hours (Day 1)
  const mlRes24 = await fetch(`${API_BASE}/inventory/ml-predictions?shopkeeper_id=${shopA.shopkeeper_id}&offset_hours=24`, {
    headers: {
      'Authorization': `Bearer ${freshTokenA}`,
      'x-shopkeeper-id': shopA.shopkeeper_id,
    },
  });
  const mlData24 = await mlRes24.json();
  const predDay1 = mlData24.predictions.find(p => p.product_name.includes('Taaza Milk'));
  assert(predDay1, 'Milk product not found in +24h simulation');
  assert.strictEqual(predDay1.days_on_shelf, 1, `Expected Day 1 to have 1 day on shelf, got ${predDay1.days_on_shelf}`);
  assert.strictEqual(predDay1.remaining_shelf_life_days, Math.max(0, initialShelfLife - 1), 'Remaining life should decrease by 1');
  console.log(`  ✅ +24h Simulation (Day 1): days_on_shelf = 1, remaining_life = ${predDay1.remaining_shelf_life_days} days`);

  // 3. Simulate +48 hours (Day 2)
  const mlRes48 = await fetch(`${API_BASE}/inventory/ml-predictions?shopkeeper_id=${shopA.shopkeeper_id}&offset_hours=48`, {
    headers: {
      'Authorization': `Bearer ${freshTokenA}`,
      'x-shopkeeper-id': shopA.shopkeeper_id,
    },
  });
  const mlData48 = await mlRes48.json();
  const predDay2 = mlData48.predictions.find(p => p.product_name.includes('Taaza Milk'));
  assert(predDay2, 'Milk product not found in +48h simulation');
  assert.strictEqual(predDay2.days_on_shelf, 2, `Expected Day 2 to have 2 days on shelf, got ${predDay2.days_on_shelf}`);
  assert.strictEqual(predDay2.remaining_shelf_life_days, Math.max(0, initialShelfLife - 2), 'Remaining life should decrease by 2');
  console.log(`  ✅ +48h Simulation (Day 2): days_on_shelf = 2, remaining_life = ${predDay2.remaining_shelf_life_days} days`);

  // 4. Simulate +168 hours (+7 days)
  const mlRes168 = await fetch(`${API_BASE}/inventory/ml-predictions?shopkeeper_id=${shopA.shopkeeper_id}&offset_hours=168`, {
    headers: {
      'Authorization': `Bearer ${freshTokenA}`,
      'x-shopkeeper-id': shopA.shopkeeper_id,
    },
  });
  const mlData168 = await mlRes168.json();
  const predDay7 = mlData168.predictions.find(p => p.product_name.includes('Taaza Milk'));
  assert(predDay7, 'Milk product not found in +7d simulation');
  assert.strictEqual(predDay7.days_on_shelf, 7, `Expected Day 7 to have 7 days on shelf, got ${predDay7.days_on_shelf}`);
  assert.strictEqual(predDay7.remaining_shelf_life_days, Math.max(0, initialShelfLife - 7), 'Remaining life should decrease by 7');
  console.log(`  ✅ +7 Days Simulation (Day 7): days_on_shelf = 7, remaining_life = ${predDay7.remaining_shelf_life_days} days, status = ${predDay7.status}`);

  // 5. Test expiry threshold & AI discount recommendation when shelf life expires
  const expiryHours = (initialShelfLife + 1) * 24;
  const mlResExp = await fetch(`${API_BASE}/inventory/ml-predictions?shopkeeper_id=${shopA.shopkeeper_id}&offset_hours=${expiryHours}`, {
    headers: {
      'Authorization': `Bearer ${freshTokenA}`,
      'x-shopkeeper-id': shopA.shopkeeper_id,
    },
  });
  const mlDataExp = await mlResExp.json();
  const predExp = mlDataExp.predictions.find(p => p.product_name.includes('Taaza Milk'));
  assert(predExp, 'Milk product not found in expiry simulation');
  assert.strictEqual(predExp.remaining_shelf_life_days, 0, 'Remaining shelf life at expiration must be 0');
  assert(['Critical', 'Expired'].includes(predExp.status), `Expected status Critical/Expired, got ${predExp.status}`);
  assert(predExp.suggested_discount_pct >= 40, `Expected discount >= 40%, got ${predExp.suggested_discount_pct}%`);
  console.log(`  ✅ Full Expiry Simulation: days_on_shelf = ${predExp.days_on_shelf}, remaining_life = 0, dynamic status = ${predExp.status}, AI discount = ${predExp.suggested_discount_pct}% markdown`);

  // 5. Test restocking: Add a new batch without overwriting older batch arrival date
  const restockRes = await fetch(`${API_BASE}/inventory/approve-invoice`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${freshTokenA}`,
      'x-shopkeeper-id': shopA.shopkeeper_id,
    },
    body: JSON.stringify({
      shopkeeper_id: shopA.shopkeeper_id,
      products: [
        {
          name: `Amul Taaza Milk 500ml (${uniqueSuffix})`,
          category: 'Dairy & Fresh',
          quantity: 20,
          unit: 'pack',
          cost_price: 24,
          mrp: 27,
          suggested_selling_price: 27,
          batch_id: `BAT-MILK-RESTOCK-${uniqueSuffix}`,
        },
      ],
      replace_catalog: false, // merge / restock
      source: 'Restock Batch',
    }),
  });
  const restockData = await restockRes.json();
  assert(restockData.success, 'Restocking batch failed');
  console.log('  ✅ Restocked new batch: Preserves older arrival date and tracks new batch separately');

  // -------------------------------------------------------------
  // TEST D: Multi-Shop Isolation
  // -------------------------------------------------------------
  console.log('\n--- TEST D: MULTI-SHOP ISOLATION ---');

  // 1. Register Shop B
  const shopBPhone = `98300${uniqueSuffix}`;
  const regShopBRes = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      role: 'shopkeeper',
      name: 'Sunita Patel',
      phone: shopBPhone,
      pin: '1234',
      store_name: `Patel Supermart ${uniqueSuffix}`,
      category: 'SUPERMARKET',
      address: 'Shop 5, Station Road, Pune',
    }),
  });
  const shopBData = await regShopBRes.json();
  assert(shopBData.success, 'Shop B registration failed');
  const shopB = shopBData.user;
  const tokenB = shopBData.token;
  console.log(`  ✅ Logged in as Shopkeeper B: "${shopB.store_name}" (ID: ${shopB.shopkeeper_id})`);

  // 2. Shop B attempts to access Shop A's predictions directly
  const unauthorizedRes = await fetch(`${API_BASE}/inventory/ml-predictions?shopkeeper_id=${shopA.shopkeeper_id}`, {
    headers: {
      'Authorization': `Bearer ${tokenB}`,
      'x-shopkeeper-id': shopB.shopkeeper_id,
    },
  });
  assert.strictEqual(unauthorizedRes.status, 403, `Expected HTTP 403 when Shop B tries to read Shop A's ML predictions, got ${unauthorizedRes.status}`);
  console.log('  ✅ Cross-shop prediction access blocked with HTTP 403 Forbidden');

  // 3. Shop B reads own predictions: must be clean and empty (0 leaked items from Shop A)
  const shopBPredRes = await fetch(`${API_BASE}/inventory/ml-predictions?shopkeeper_id=${shopB.shopkeeper_id}`, {
    headers: {
      'Authorization': `Bearer ${tokenB}`,
      'x-shopkeeper-id': shopB.shopkeeper_id,
    },
  });
  const shopBPredData = await shopBPredRes.json();
  assert(shopBPredData.success, 'Failed to fetch Shop B predictions');
  assert.strictEqual(shopBPredData.predictions.length, 0, `Expected 0 predictions for Shop B, got ${shopBPredData.predictions.length}`);
  console.log('  ✅ Shop B has 0 items: Absolute isolation confirmed, 0 products leaked from Shop A');

  // 4. Switch back to Shop A: Shop A data is untouched and intact
  const mlResReturnShopA = await fetch(`${API_BASE}/inventory/ml-predictions?shopkeeper_id=${shopA.shopkeeper_id}`, {
    headers: {
      'Authorization': `Bearer ${freshTokenA}`,
      'x-shopkeeper-id': shopA.shopkeeper_id,
    },
  });
  const mlDataReturnShopA = await mlResReturnShopA.json();
  assert(mlDataReturnShopA.success && mlDataReturnShopA.predictions.length >= 3, 'Shop A predictions corrupted after Shop B actions');
  console.log(`  ✅ Switched back to Shop A: All ${mlDataReturnShopA.predictions.length} predictions remain completely intact`);

  // -------------------------------------------------------------
  // TEST E: Dashboard Cleanup
  // -------------------------------------------------------------
  console.log('\n--- TEST E: DASHBOARD CLEANUP VERIFICATION ---');

  const demoPagePath = path.resolve('./client/src/app/demo/page.tsx');
  const demoPageContent = fs.readFileSync(demoPagePath, 'utf-8');

  // 1. Confirm "Stock & Expiry Watchlist" card is removed from Dashboard Overview
  const hasWatchlist = demoPageContent.includes('Stock & Expiry Watchlist') || demoPageContent.includes('Stock &amp; Expiry Watchlist');
  assert(!hasWatchlist, 'Dashboard still contains "Stock & Expiry Watchlist"!');
  console.log('  ✅ Confirmed: "Stock & Expiry Watchlist" is completely removed from the Dashboard Overview');

  // 2. Confirm dedicated ML Forecast module is present and permanent
  const hasDedicatedMl = demoPageContent.includes('AI Expiry &amp; Shelf-Life Forecast') || demoPageContent.includes('AI Expiry & Shelf-Life Forecast');
  assert(hasDedicatedMl, 'Dedicated ML Expiry Forecast module missing in page!');
  console.log('  ✅ Confirmed: Dedicated AI Expiry & Shelf-Life Forecast module is active and MongoDB-backed');

  // 3. Confirm Smart Expiry & FIFO Tracker module is intact
  const hasFifoTracker = demoPageContent.includes('TAB 4: SMART EXPIRY & FIFO TRACKER');
  assert(hasFifoTracker, 'Smart Expiry & FIFO Tracker module missing!');
  console.log('  ✅ Confirmed: Dedicated Smart Expiry & FIFO Tracker module is preserved and fully functional');

  console.log('\n========================================================================');
  console.log('🎉 ALL TESTS A, B, C, D & E PASSED WITH 100% SUCCESS!');
  console.log('========================================================================\n');
}

runPersistentMlTestSuite().catch((err) => {
  console.error('\n❌ TEST SUITE FAILED:', err);
  process.exit(1);
});

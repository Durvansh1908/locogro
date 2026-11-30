// test-e2e-expiry.mjs
// Comprehensive automated test suite for LocoGro Kirana OS Expiry Tracking & ML Prediction System

const BASE_URL = 'http://localhost:5000/api/v1';

let passed = 0;
let failed = 0;

function assert(condition, testName, details = '') {
  if (condition) {
    console.log(`✅ PASS: ${testName}`);
    passed++;
  } else {
    console.error(`❌ FAIL: ${testName} ${details ? '(' + details + ')' : ''}`);
    failed++;
  }
}

async function runTests() {
  console.log('================================================================');
  console.log(' LocoGro Kirana OS - Expiry & ML Prediction E2E Test Suite');
  console.log('================================================================\n');

  // STEP 0: Register a dedicated test shopkeeper
  console.log('--- SETUP: Registering Isolated Test Shopkeeper ---');
  let testShopId = '';
  let authToken = '';
  let shopCode = '';

  try {
    const regRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'shopkeeper',
        phone: String(Date.now()).slice(-10),
        store_name: 'E2E Expiry Mart',
        owner_name: 'Rajesh Kumar',
        pin: '1234'
      })
    });
    const regData = await regRes.json();
    assert(regRes.ok && regData.success, 'Successfully registered test shopkeeper');
    testShopId = regData.user.shopkeeper_id;
    authToken = regData.token;
    shopCode = regData.user.shop_code;
    console.log(`Test Shopkeeper ID: ${testShopId}, Shop Code: ${shopCode}`);
  } catch (err) {
    assert(false, 'Shopkeeper registration failed', err.message);
    process.exit(1);
  }

  const authHeaders = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${authToken}`,
    'x-user-role': 'shopkeeper'
  };

  // TEST 1: Sample CSV Template Endpoint
  console.log('\n--- TEST 1: Sample CSV Template Endpoint ---');
  try {
    const res = await fetch(`${BASE_URL}/inventory/sample-template`);
    assert(res.ok, 'GET /inventory/sample-template returns HTTP 200');
    const csvText = await res.text();
    const lines = csvText.trim().split('\n');
    const header = lines[0].trim();
    const expectedCols = [
      'Product Name', 'Category', 'Quantity', 'Unit', 'Pack Size',
      'Cost Price', 'MRP', 'Selling Price', 'Batch No', 'Expiry Date'
    ];
    const headerCols = header.split(',').map(c => c.trim());
    assert(
      expectedCols.every(col => headerCols.includes(col)),
      'Template contains all 10 mandatory columns',
      `Found: ${header}`
    );
    assert(lines.length >= 8, `Template has at least 8 sample items (found ${lines.length - 1})`);
    
    // Validate date format in rows
    let allValidDates = true;
    for (let i = 1; i < lines.length; i++) {
      const parts = lines[i].split(',');
      const datePart = parts[parts.length - 1].trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
        allValidDates = false;
        console.error(`Row ${i} has invalid date format: ${datePart}`);
      }
    }
    assert(allValidDates, 'All sample rows contain valid YYYY-MM-DD dates');
  } catch (err) {
    assert(false, 'Sample template fetch failed', err.message);
  }

  // TEST 2: Validation of Invalid & Missing Expiry Dates
  console.log('\n--- TEST 2: Strict Validation on Inward Approval ---');
  try {
    const invalidBatch = {
      shopkeeper_id: testShopId,
      lines: [
        {
          line_id: 'bad-1',
          name: 'Missing Expiry Item',
          category: 'Dairy & Fresh',
          quantity: 10,
          unit: 'pack',
          cost_price: 20,
          mrp: 30,
          suggested_selling_price: 30,
          scanned_expiry: '', // Missing
        },
        {
          line_id: 'bad-2',
          name: 'Invalid Date Item',
          category: 'Packaged Snacks',
          quantity: 5,
          unit: 'pack',
          cost_price: 50,
          mrp: 60,
          suggested_selling_price: 60,
          scanned_expiry: '2027-02-31', // Invalid day
        }
      ]
    };

    const res = await fetch(`${BASE_URL}/inventory/approve`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(invalidBatch)
    });
    const result = await res.json();
    assert(res.status === 400, 'POST /inventory/approve returns HTTP 400 when all rows are invalid');
    const invalidCount = result.invalidCount || result.failedCount || result.result?.failedCount;
    assert(invalidCount === 2, 'Rejected 2 invalid rows without fabricating dates');
    assert((result.addedCount || 0) === 0, 'No invalid products were saved to inventory');
    assert(result.errors && result.errors.length === 2, 'Returned detailed error messages for invalid rows');
  } catch (err) {
    assert(false, 'Invalid row validation test threw exception', err.message);
  }

  // TEST 3: Uploading Diverse Expiry Scenarios (Expired, Critical, Expiring Soon, Safe)
  console.log('\n--- TEST 3: Uploading Real Inventory with Status Classification ---');
  let testProducts = [];
  try {
    const validBatch = {
      shopkeeper_id: testShopId,
      lines: [
        {
          line_id: 'item-expired',
          name: 'Expired Paneer Batch',
          category: 'Dairy & Fresh',
          quantity: 15,
          unit: 'pack',
          pack_size: '200g',
          cost_price: 60,
          mrp: 90,
          suggested_selling_price: 85,
          batch_id: 'BAT-EXP-001',
          scanned_expiry: '2026-10-15', // Past date -> EXPIRED
        },
        {
          line_id: 'item-critical',
          name: 'Critical Fresh Milk 1L',
          category: 'Dairy & Fresh',
          quantity: 20,
          unit: 'pack',
          pack_size: '1L',
          cost_price: 50,
          mrp: 66,
          suggested_selling_price: 64,
          batch_id: 'BAT-CRT-002',
          scanned_expiry: '2026-11-04', // 4 days away -> CRITICAL
        },
        {
          line_id: 'item-expiring-soon',
          name: 'Expiring Soon Bread Loaf',
          category: 'Packaged Snacks',
          quantity: 25,
          unit: 'pack',
          pack_size: '400g',
          cost_price: 30,
          mrp: 45,
          suggested_selling_price: 42,
          batch_id: 'BAT-SOON-003',
          scanned_expiry: '2026-11-20', // 20 days away -> EXPIRING_SOON
        },
        {
          line_id: 'item-safe',
          name: 'Premium Basmati Rice 5kg',
          category: 'Atta & Grains',
          quantity: 30,
          unit: 'pack',
          pack_size: '5kg',
          cost_price: 380,
          mrp: 480,
          suggested_selling_price: 450,
          batch_id: 'BAT-SAFE-004',
          scanned_expiry: '2027-10-15', // Far future -> SAFE
        }
      ]
    };

    const res = await fetch(`${BASE_URL}/inventory/approve`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify(validBatch)
    });
    const result = await res.json();
    assert(res.ok && result.success, 'POST /inventory/approve succeeded for valid items');
    assert((result.addedCount || result.createdCount) === 4, 'Added all 4 valid items to database');
    assert(result.expiredCount === 1, 'Accurately counted 1 expired item');
    assert(result.expiringSoonCount === 2, 'Accurately counted 2 critical/expiring soon items');

    testProducts = result.products || [];
    const expiredProd = testProducts.find(p => p.name === 'Expired Paneer Batch');
    const criticalProd = testProducts.find(p => p.name === 'Critical Fresh Milk 1L');
    const soonProd = testProducts.find(p => p.name === 'Expiring Soon Bread Loaf');
    const safeProd = testProducts.find(p => p.name === 'Premium Basmati Rice 5kg');

    assert(expiredProd?.expiry_status === 'EXPIRED', 'Expired product classified as EXPIRED');
    assert(criticalProd?.expiry_status === 'CRITICAL', '≤7 days product classified as CRITICAL');
    assert(soonProd?.expiry_status === 'EXPIRING_SOON', '≤30 days product classified as EXPIRING_SOON');
    assert(safeProd?.expiry_status === 'SAFE', '>30 days product classified as SAFE');
  } catch (err) {
    assert(false, 'Upload valid inventory test threw exception', err.message);
  }

  // TEST 4: Storefront Protection (Exclusion of Expired Products)
  console.log('\n--- TEST 4: Storefront Protection ---');
  try {
    const res = await fetch(`${BASE_URL}/inventory?shopkeeper_id=${testShopId}&for_storefront=true`);
    const result = await res.json();
    assert(res.ok, 'GET /inventory?for_storefront=true returns HTTP 200');
    const sfProducts = result.products || [];
    const hasExpiredOnStorefront = sfProducts.some(p => p.name === 'Expired Paneer Batch' || p.expiry_status === 'EXPIRED');
    assert(!hasExpiredOnStorefront, 'Expired products are strictly excluded from customer storefront');
    const hasSafeOnStorefront = sfProducts.some(p => p.name === 'Premium Basmati Rice 5kg');
    assert(hasSafeOnStorefront, 'Safe products are available on customer storefront');
  } catch (err) {
    assert(false, 'Storefront filtering test threw exception', err.message);
  }

  // TEST 5: Order Creation Protection (Blocking Expired Products)
  console.log('\n--- TEST 5: Blocking Purchase of Expired Items ---');
  try {
    const expiredProd = testProducts.find(p => p.name === 'Expired Paneer Batch');
    const orderPayload = {
      shopkeeper_id: testShopId,
      customer_name: 'Test Customer',
      customer_phone: '9876543210',
      customer_address: 'Flat 101, Test Road',
      source: 'WEB',
      items: [
        {
          sku_id: expiredProd.sku_id,
          name: expiredProd.name,
          qty: 1,
          unit: 'pack',
          price: expiredProd.selling_price
        }
      ]
    };

    const res = await fetch(`${BASE_URL}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderPayload)
    });
    assert(res.status === 400, 'POST /orders returns HTTP 400 when order contains expired product');
    const result = await res.json();
    assert(result.error && result.error.includes('expired'), 'Error message clearly states product is expired', result.error);
  } catch (err) {
    assert(false, 'Order creation block test threw exception', err.message);
  }

  // TEST 6: ML Predictions & Ground Truth Separation
  console.log('\n--- TEST 6: ML Prediction & Expiry Monitoring API ---');
  try {
    const res = await fetch(`${BASE_URL}/inventory/ml-predictions?shopkeeper_id=${testShopId}`, {
      headers: authHeaders
    });
    assert(res.ok, 'GET /inventory/ml-predictions returns HTTP 200');
    const result = await res.json();
    assert(result.predictions && Array.isArray(result.predictions), 'Returns predictions array');
    const summary = result.summary || result.counts;
    assert(summary && summary.expired_count >= 1, 'Summary reflects expired count accurately');

    const preds = result.predictions;
    const expiredPred = preds.find(p => p.product_name === 'Expired Paneer Batch');
    const safePred = preds.find(p => p.product_name === 'Premium Basmati Rice 5kg');

    assert(expiredPred?.expiry_date === '2026-10-15', 'Preserves manufacturer date as Ground Truth');
    assert(expiredPred?.suggested_discount_pct === 0, 'Zero discount recommended for expired stock (0% markdown rule)');
    assert(expiredPred?.recommendation?.includes('DO NOT SELL') || expiredPred?.action_type === 'DISPOSE', 'Recommends DO NOT SELL for expired stock');

    assert(safePred?.actual_expiry_date === '2027-10-15', 'Safe product has correct actual expiry date');
    assert(typeof safePred?.predicted_shelf_life_days === 'number', 'Random Forest ML prediction exists');
    assert(typeof safePred?.remaining_shelf_life_days === 'number', 'IST remaining shelf life days calculated dynamically');
  } catch (err) {
    assert(false, 'ML prediction test threw exception', err.message);
  }

  // TEST 7: Stock Disposal Endpoint
  console.log('\n--- TEST 7: Stock Disposal Endpoint ---');
  try {
    const expiredProd = testProducts.find(p => p.name === 'Expired Paneer Batch');
    const res = await fetch(`${BASE_URL}/inventory/dispose-stock`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        sku_id: expiredProd.sku_id,
        shopkeeper_id: testShopId,
        reason: 'Expired during pre-Diwali stock audit'
      })
    });
    assert(res.ok, 'POST /inventory/dispose-stock returns HTTP 200');
    const result = await res.json();
    assert(result.data?.is_disposed === true || result.product?.is_disposed === true, 'Product marked as disposed');
    assert((result.data?.stock_qty ?? result.product?.stock_qty) === 0, 'Stock quantity set to 0');
    assert(result.data?.disposed_at || result.product?.disposed_at, 'Disposal timestamp recorded');

    // Verify product shows as disposed in inventory
    const verifyRes = await fetch(`${BASE_URL}/inventory?shopkeeper_id=${testShopId}`, {
      headers: authHeaders
    });
    const verifyData = await verifyRes.json();
    const disposedInDb = verifyData.products.find(p => p.sku_id === expiredProd.sku_id);
    assert(disposedInDb?.is_disposed === true, 'Disposal status persisted in MongoDB');
    assert(disposedInDb?.stock_qty === 0, 'Zero stock persisted in MongoDB');
  } catch (err) {
    assert(false, 'Disposal test threw exception', err.message);
  }

  console.log('\n================================================================');
  console.log(` Summary: ${passed} Passed, ${failed} Failed`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  } else {
    console.log('🎉 ALL TESTS PASSED SUCCESSFULLY!');
  }
}

runTests();

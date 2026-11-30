import assert from 'assert';
import http from 'http';

const API_BASE = 'http://localhost:5000/api/v1';
const CLIENT_BASE = 'http://localhost:3000';

async function fetchJson(url, options = {}) {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => null);
  return { status: res.status, ok: res.ok, data };
}

async function run() {
  console.log('='.repeat(70));
  console.log('  🧪 Multi-Storefront, CSV Upload & POS Inventory Sync Test Suite');
  console.log('='.repeat(70));

  // -------------------------------------------------------------
  // Test 1: Shopkeeper Identification & Login (Ashok Dughdhalay)
  // -------------------------------------------------------------
  console.log('\n[TEST 1] Logging in as Ashok Dughdhalay (+918591609843)...');
  const loginRes = await fetchJson(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      phone: '8591609843',
      pin: '1234',
    }),
  });

  assert.strictEqual(loginRes.status, 200, `Expected 200 login status, got ${loginRes.status}`);
  assert.strictEqual(loginRes.data.success, true, 'Expected success: true');
  assert.strictEqual(loginRes.data.role, 'shopkeeper', 'Expected role: shopkeeper');

  const ashokShop = loginRes.data.shopkeeper || loginRes.data.user;
  assert(ashokShop, 'Expected shopkeeper record in response');
  assert(ashokShop.store_name.toLowerCase().includes('ashok'), `Store name should include Ashok, got: ${ashokShop.store_name}`);
  const ashokShopId = ashokShop.shopkeeper_id;
  assert(ashokShopId, 'Expected valid shopkeeper_id');
  assert.notStrictEqual(ashokShopId, 'shop_12345', 'Ashok must NOT be given Gupta Kirana shop_12345 ID');
  assert(loginRes.data.redirectUrl.startsWith('/demo'), `redirectUrl must route to /demo, got: ${loginRes.data.redirectUrl}`);
  console.log(`✅ Ashok Dughdhalay authenticated: ID = "${ashokShopId}", Store = "${ashokShop.store_name}", Redirect = "${loginRes.data.redirectUrl}"`);

  const ashokToken = loginRes.data.token;

  // -------------------------------------------------------------
  // Test 2: CSV Product Upload & MongoDB Persistence
  // -------------------------------------------------------------
  console.log('\n[TEST 2] Uploading CSV catalog for Ashok Dughdhalay...');
  const sampleCsv = `Product Name,Category,Quantity,Unit,Pack Size,Cost Price,MRP,Selling Price,Batch No,Expiry Date
Amul Taaza Homogenised Toned Milk 1L,Dairy & Fresh,30,l,1L,65,72,70,BAT-MLK-01,2026-11-20
Gowardhan Fresh Paneer Block 200g,Dairy & Fresh,25,pack,200g,90,110,105,BAT-PNR-01,2026-10-30
Epigamia Greek Yogurt Natural 100g,Dairy & Fresh,40,pack,100g,40,50,48,BAT-YGT-01,2026-11-05
Nestle Everyday Dairy Whitener 1kg,Dairy & Fresh,15,pack,1kg,420,510,485,BAT-WHT-01,2027-02-15`;

  const uploadRes = await fetchJson(`${API_BASE}/inventory/upload-csv`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${ashokToken}`,
      'x-shopkeeper-id': ashokShopId,
    },
    body: JSON.stringify({
      csv_text: sampleCsv,
      shopkeeper_id: ashokShopId,
      replace: true,
    }),
  });

  assert.strictEqual(uploadRes.status, 200, `Expected 200 upload status, got ${uploadRes.status}`);
  assert.strictEqual(uploadRes.data.success, true, 'Expected upload success: true');
  assert.strictEqual(uploadRes.data.result.createdCount, 4, `Expected 4 created products, got ${uploadRes.data.result?.createdCount}`);
  assert.strictEqual(uploadRes.data.result.failedCount, 0, `Expected 0 failed rows, got ${uploadRes.data.result?.failedCount}`);
  assert.strictEqual(uploadRes.data.products.length, 4, `Expected 4 products in updated catalog, got ${uploadRes.data.products?.length}`);
  console.log(`✅ Upload successfully processed and persisted 4 products for ${ashokShopId}`);

  // -------------------------------------------------------------
  // Test 3: Customer Storefront API for Ashok Dughdhalay
  // -------------------------------------------------------------
  console.log('\n[TEST 3] Verifying Customer Storefront API for Ashok Dughdhalay...');
  const storeRes = await fetchJson(`${API_BASE}/shopkeeper/${ashokShopId}`);
  assert.strictEqual(storeRes.status, 200, 'Expected 200 for Ashok shopkeeper lookup');
  assert.strictEqual(storeRes.data.shopkeeper.shopkeeper_id, ashokShopId, 'Expected matching shopkeeper_id');
  assert(storeRes.data.shopkeeper.store_name.toLowerCase().includes('ashok'), 'Expected Ashok store name');

  const invRes = await fetchJson(`${API_BASE}/inventory?shopkeeper_id=${ashokShopId}`);
  assert.strictEqual(invRes.status, 200, 'Expected 200 for Ashok inventory lookup');
  assert.strictEqual(invRes.data.products.length, 4, `Expected exactly 4 products for Ashok, got ${invRes.data.products.length}`);

  // Verify all products belong strictly to Ashok
  invRes.data.products.forEach(p => {
    assert.strictEqual(p.shopkeeper_id, ashokShopId, `Product ${p.name} shopkeeper_id must be ${ashokShopId}, got ${p.shopkeeper_id}`);
    assert(p.selling_price > 0, `Product ${p.name} must have a valid selling price`);
    assert(p.stock_qty > 0, `Product ${p.name} must have valid stock`);
  });

  // Verify shopkeeper returned with inventory does NOT default to Gupta Kirana
  assert(invRes.data.shopkeeper.store_name.toLowerCase().includes('ashok'), `Inventory shopkeeper must be Ashok, got ${invRes.data.shopkeeper.store_name}`);
  console.log(`✅ Customer Storefront API correctly displays Ashok's store and all 4 uploaded products.`);

  // -------------------------------------------------------------
  // Test 4: Store Isolation (Gupta Kirana remains untouched)
  // -------------------------------------------------------------
  console.log('\n[TEST 4] Verifying Store Isolation (Gupta Kirana shop_12345)...');
  const guptaStoreRes = await fetchJson(`${API_BASE}/shopkeeper/shop_12345`);
  assert.strictEqual(guptaStoreRes.status, 200);
  assert.strictEqual(guptaStoreRes.data.shopkeeper.store_name, 'Gupta General & Kirana Store');

  const guptaInvRes = await fetchJson(`${API_BASE}/inventory?shopkeeper_id=shop_12345`);
  assert.strictEqual(guptaInvRes.status, 200);
  assert(guptaInvRes.data.products.length >= 10, `Gupta Kirana products must exist (found ${guptaInvRes.data.products.length})`);

  // Verify no Ashok dairy products appear in Gupta's catalog
  const leakedAshokProd = guptaInvRes.data.products.find(p => p.name.includes('Gowardhan Fresh Paneer') || p.shopkeeper_id === ashokShopId);
  assert(!leakedAshokProd, 'No products from Ashok store should appear in Gupta Kirana catalog!');
  console.log(`✅ Store Isolation Verified: Gupta Kirana has ${guptaInvRes.data.products.length} isolated products, 0 leaked.`);

  // -------------------------------------------------------------
  // Test 5: Invalid CSV Error Handling
  // -------------------------------------------------------------
  console.log('\n[TEST 5] Testing invalid CSV upload & error handling...');
  const invalidCsv = `Product Name,Price,Quantity
,40,10
   ,50,5
Valid Green Tea,120,8`;

  const invalidUploadRes = await fetchJson(`${API_BASE}/inventory/upload-csv`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${ashokToken}`,
      'x-shopkeeper-id': ashokShopId,
    },
    body: JSON.stringify({
      csv_text: invalidCsv,
      shopkeeper_id: ashokShopId,
      replace: false,
    }),
  });

  assert.strictEqual(invalidUploadRes.status, 200);
  assert.strictEqual(invalidUploadRes.data.result.failedCount, 2, `Expected 2 failed rows, got ${invalidUploadRes.data.result.failedCount}`);
  assert.strictEqual(invalidUploadRes.data.result.createdCount, 1, `Expected 1 created product, got ${invalidUploadRes.data.result.createdCount}`);
  assert(invalidUploadRes.data.errors.length === 2, `Expected 2 row error details, got ${invalidUploadRes.data.errors.length}`);
  console.log(`✅ Invalid CSV correctly rejected 2 rows with errors: ${JSON.stringify(invalidUploadRes.data.errors)}`);

  // Missing lines check
  const emptyRes = await fetchJson(`${API_BASE}/inventory/upload-csv`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${ashokToken}`,
    },
    body: JSON.stringify({
      csv_text: '',
      shopkeeper_id: ashokShopId,
    }),
  });
  assert.strictEqual(emptyRes.status, 400, 'Empty CSV should return HTTP 400');
  console.log('✅ Empty CSV correctly rejected with HTTP 400.');

  // Invalid lines payload check
  const invalidLinesRes = await fetchJson(`${API_BASE}/inventory/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      lines: 'invalid-non-array',
    }),
  });
  assert.strictEqual(invalidLinesRes.status, 400, 'Non-array lines payload must return HTTP 400');
  console.log('✅ Non-array lines payload correctly rejected with HTTP 400.');

  // -------------------------------------------------------------
  // Test 6: Next.js Client Route Integrity
  // -------------------------------------------------------------
  console.log('\n[TEST 6] Testing Next.js Frontend Routes...');
  const nextStoreRes = await fetch(`${CLIENT_BASE}/store/${ashokShopId}`);
  assert.strictEqual(nextStoreRes.status, 200, `Expected 200 for /store/${ashokShopId}`);
  console.log(`✅ Next.js Customer Storefront route /store/${ashokShopId} loaded with HTTP 200.`);

  const nextPosRes = await fetch(`${CLIENT_BASE}/demo?shop=${ashokShopId}`);
  assert.strictEqual(nextPosRes.status, 200, `Expected 200 for /demo?shop=${ashokShopId}`);
  console.log(`✅ Next.js POS Demo route /demo?shop=${ashokShopId} loaded with HTTP 200.`);

  console.log('\n' + '='.repeat(70));
  console.log('  🎉 ALL 6 MULTI-STORE & CSV INVENTORY TESTS PASSED PERFECTLY!');
  console.log('='.repeat(70));
}

run().catch(err => {
  console.error('\n❌ Test Suite Failed:', err);
  process.exit(1);
});

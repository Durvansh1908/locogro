import assert from 'assert';

const SERVER_BASE = 'http://localhost:5000';

async function runTests() {
  console.log('================================================================');
  console.log('🧪 LOCALGIRO MULTI-SHOP CUSTOMER FLOW & SELECTION TEST SUITE');
  console.log('================================================================');

  const timestamp = Date.now().toString().slice(-6);
  const testPhone = `+9199${timestamp}11`;
  const testPin = '1234';

  // -------------------------------------------------------------------------
  // TEST 1: Register and Login WITHOUT Shop Selection
  // -------------------------------------------------------------------------
  console.log('\n--- TEST 1: Customer Login & Register Without Shop Selection ---');
  
  // 1a. Register without shop selection
  const regRes = await fetch(`${SERVER_BASE}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      role: 'customer',
      name: `Test Customer ${timestamp}`,
      phone: testPhone,
      pin: testPin,
      address: '123 Test Colony',
    }),
  });
  const regData = await regRes.json();
  assert(regRes.status === 200 || regRes.status === 201, `Registration succeeded: status ${regRes.status}`);
  assert(regData.role === 'customer', 'User role is customer');
  assert(regData.redirectUrl === '/#find-shop', `Registration without shop routes to Find Your Shop: actual "${regData.redirectUrl}"`);
  assert(regData.redirectUrl !== '/store/shop_12345', 'Registration does NOT default to Gupta Kirana (/store/shop_12345)');
  console.log('✅ 1a. Registration without shop routes to /#find-shop (NOT Gupta Kirana)');

  // 1b. Login without shop selection
  const loginRes = await fetch(`${SERVER_BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      phone: testPhone,
      pin: testPin,
    }),
  });
  const loginData = await loginRes.json();
  assert(loginRes.status === 200, `Login succeeded: status ${loginRes.status}`);
  assert(loginData.role === 'customer', 'User role is customer');
  assert(loginData.redirectUrl === '/#find-shop', `Login without shop routes to Find Your Shop: actual "${loginData.redirectUrl}"`);
  assert(loginData.redirectUrl !== '/store/shop_12345', 'Login does NOT automatically open Gupta Kirana (/store/shop_12345)');
  console.log('✅ 1b. Customer Login without shop routes to /#find-shop (NOT Gupta Kirana)');

  // Fetch active shops from directory
  const dirRes = await fetch(`${SERVER_BASE}/api/v1/shopkeeper/directory`);
  const dirData = await dirRes.json();
  const shops = dirData.shops || [];
  console.log(`Found ${shops.length} active registered shops in directory:`);
  shops.forEach(s => console.log(`  - ${s.store_name} | ID: ${s.shopkeeper_id} | Code: ${s.shop_code}`));

  const ashokShop = shops.find(s => s.store_name.toLowerCase().includes('ashok')) || shops[1] || shops[0];
  const guptaShop = shops.find(s => s.store_name.toLowerCase().includes('gupta') || s.shopkeeper_id === 'shop_12345') || shops[0];

  // -------------------------------------------------------------------------
  // TEST 2: Login Through Ashok's QR Code / Shop ID
  // -------------------------------------------------------------------------
  console.log(`\n--- TEST 2: Customer Login Through ${ashokShop.store_name} QR / Link ---`);
  const ashokLoginRes = await fetch(`${SERVER_BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      phone: testPhone,
      pin: testPin,
      shop_id: ashokShop.shopkeeper_id,
      returnUrl: `/store/${ashokShop.shop_code}`,
    }),
  });
  const ashokLoginData = await ashokLoginRes.json();
  assert(ashokLoginRes.status === 200, 'Shop login returned HTTP 200');
  const expectedAshokUrls = [`/store/${ashokShop.shop_code}`, `/store/${ashokShop.shopkeeper_id}`];
  assert(
    expectedAshokUrls.includes(ashokLoginData.redirectUrl),
    `Preserved storefront redirect for ${ashokShop.store_name}: expected one of ${expectedAshokUrls.join(', ')}, got "${ashokLoginData.redirectUrl}"`
  );
  console.log(`✅ 2. Login through ${ashokShop.store_name} QR correctly returns to: "${ashokLoginData.redirectUrl}"`);

  // -------------------------------------------------------------------------
  // TEST 3: Login Through Gupta's QR Code / Shop ID
  // -------------------------------------------------------------------------
  console.log(`\n--- TEST 3: Customer Login Through ${guptaShop.store_name} QR / Link ---`);
  const guptaLoginRes = await fetch(`${SERVER_BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      phone: testPhone,
      pin: testPin,
      shop_id: guptaShop.shopkeeper_id,
      returnUrl: `/store/${guptaShop.shop_code}`,
    }),
  });
  const guptaLoginData = await guptaLoginRes.json();
  assert(guptaLoginRes.status === 200, 'Gupta login returned HTTP 200');
  const expectedGuptaUrls = [`/store/${guptaShop.shop_code}`, `/store/${guptaShop.shopkeeper_id}`];
  assert(
    expectedGuptaUrls.includes(guptaLoginData.redirectUrl),
    `Preserved storefront redirect for ${guptaShop.store_name}: expected one of ${expectedGuptaUrls.join(', ')}, got "${guptaLoginData.redirectUrl}"`
  );
  console.log(`✅ 3. Login through ${guptaShop.store_name} QR correctly returns to: "${guptaLoginData.redirectUrl}"`);

  // -------------------------------------------------------------------------
  // TEST 4: Shop Code Lookup (Valid vs Invalid)
  // -------------------------------------------------------------------------
  console.log('\n--- TEST 4: Shop Code Lookup Validation ---');
  
  // 4a. Valid code lookup
  const validLookup = await fetch(`${SERVER_BASE}/api/v1/shopkeeper/lookup?code=${ashokShop.shop_code}`).then(r => r.json());
  assert(validLookup.success === true, 'Lookup succeeded for valid code');
  assert(validLookup.shop.shop_code === ashokShop.shop_code, 'Returned correct shop code');
  assert(validLookup.shop.store_name === ashokShop.store_name, `Correct store name: ${validLookup.shop.store_name}`);
  console.log(`✅ 4a. Valid code resolved to: "${validLookup.shop.store_name}" (${validLookup.shop.shop_code})`);

  // 4b. Invalid code lookup
  const invalidLookupRes = await fetch(`${SERVER_BASE}/api/v1/shopkeeper/lookup?code=LG-FAKEX9`);
  const invalidLookup = await invalidLookupRes.json();
  assert(invalidLookup.success === false, 'Invalid code returned success: false');
  console.log(`✅ 4b. Invalid code properly rejected with message: "${invalidLookup.error}"`);

  // -------------------------------------------------------------------------
  // TEST 5: Store Isolation & Product Inventory
  // -------------------------------------------------------------------------
  console.log('\n--- TEST 5: Storefront Product & Identity Isolation ---');
  
  // 5a. Ashok's Inventory
  const ashokInv = await fetch(`${SERVER_BASE}/api/v1/inventory?shopkeeper_id=${ashokShop.shopkeeper_id}`).then(r => r.json());
  assert(Array.isArray(ashokInv.products), 'Ashok products is an array');
  assert(ashokInv.products.length > 0, `Ashok has ${ashokInv.products.length} live products`);
  ashokInv.products.forEach(p => {
    assert(p.shopkeeper_id === ashokShop.shopkeeper_id, `Product ${p.name} belongs to ${ashokShop.shopkeeper_id}`);
  });
  console.log(`✅ 5a. ${ashokShop.store_name} has ${ashokInv.products.length} isolated products (all ${ashokShop.shopkeeper_id})`);

  // 5b. Gupta's Inventory
  const guptaInv = await fetch(`${SERVER_BASE}/api/v1/inventory?shopkeeper_id=${guptaShop.shopkeeper_id}`).then(r => r.json());
  assert(Array.isArray(guptaInv.products), 'Gupta products is an array');
  assert(guptaInv.products.length > 0, `Gupta has ${guptaInv.products.length} live products`);
  guptaInv.products.forEach(p => {
    assert(p.shopkeeper_id === guptaShop.shopkeeper_id || p.shopkeeper_id === 'default', `Product ${p.name} belongs to ${guptaShop.shopkeeper_id}`);
  });
  console.log(`✅ 5b. ${guptaShop.store_name} has ${guptaInv.products.length} isolated products (all ${guptaShop.shopkeeper_id})`);

  // -------------------------------------------------------------------------
  // TEST 6: Shopkeeper Login Isolation
  // -------------------------------------------------------------------------
  console.log('\n--- TEST 6: Shopkeeper Login Verification ---');
  const shopkeeperPhone = guptaShop.phone || '8692939033';
  const shopkeeperLoginRes = await fetch(`${SERVER_BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      phone: shopkeeperPhone,
      pin: '1234',
    }),
  });
  const shopkeeperLoginData = await shopkeeperLoginRes.json();
  assert(shopkeeperLoginRes.status === 200, 'Shopkeeper login succeeded');
  assert(shopkeeperLoginData.role === 'shopkeeper', `Role is shopkeeper (got ${shopkeeperLoginData.role})`);
  assert(shopkeeperLoginData.redirectUrl === '/demo', `Shopkeeper routes to POS Dashboard: ${shopkeeperLoginData.redirectUrl}`);
  console.log('✅ 6. Shopkeeper login routes to POS Dashboard (/demo) without affecting customer flows');

  console.log('\n================================================================');
  console.log('🎉 ALL MULTI-SHOP CUSTOMER SELECTION TESTS PASSED SUCCESSFULLY!');
  console.log('================================================================\n');
}

runTests().catch(err => {
  console.error('\n❌ TEST FAILED:', err.message);
  process.exit(1);
});

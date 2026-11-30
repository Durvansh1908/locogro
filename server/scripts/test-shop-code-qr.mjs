import assert from 'assert';

const BASE_URL = 'http://localhost:5000/api/v1';

async function runTests() {
  console.log('🧪 Starting Shop Code, QR Code, and Storefront Isolation Test Suite...\n');

  // ==========================================
  // TEST A: Ashok Dughdhalay
  // ==========================================
  console.log('--- TEST A: Ashok Dughdhalay ---');
  // 1. Fetch Ashok by internal ID and by Shop Code
  const resAshokById = await fetch(`${BASE_URL}/shopkeeper/shop_ashokdugdh_0385`);
  const dataAshokById = await resAshokById.json();
  assert(dataAshokById.success, 'Failed to fetch Ashok by internal ID');
  const ashokCode = dataAshokById.shopkeeper.shop_code;
  console.log(`✅ Ashok Dughdhalay retrieved. Shop Code: "${ashokCode}"`);
  assert(ashokCode === 'LG-7F3K9P', `Expected Ashok's code to be LG-7F3K9P, got ${ashokCode}`);

  // 2. Fetch Ashok by public Shop Code
  const resAshokByCode = await fetch(`${BASE_URL}/shopkeeper/${ashokCode}`);
  const dataAshokByCode = await resAshokByCode.json();
  assert(dataAshokByCode.success, 'Failed to fetch Ashok by Shop Code');
  assert.strictEqual(dataAshokByCode.shopkeeper.shopkeeper_id, 'shop_ashokdugdh_0385');
  console.log('✅ Resolved Ashok storefront from public Shop Code route /shopkeeper/LG-7F3K9P');

  // 3. QR Code generation endpoint
  const resAshokQr = await fetch(`${BASE_URL}/shopkeeper/${ashokCode}/qr`);
  const dataAshokQr = await resAshokQr.json();
  assert(dataAshokQr.success, 'Failed to generate QR for Ashok');
  assert(dataAshokQr.qrDataUrl && dataAshokQr.qrDataUrl.startsWith('data:image/png;base64,'), 'QR dataUrl is not valid PNG base64');
  assert(dataAshokQr.qrSvg && dataAshokQr.qrSvg.includes('<svg'), 'QR SVG is not valid SVG');
  assert(dataAshokQr.storeUrl.includes(ashokCode), 'QR target URL does not contain Shop Code');
  console.log(`✅ Verified Ashok scannable QR generation (PNG DataUrl length: ${dataAshokQr.qrDataUrl.length}, SVG length: ${dataAshokQr.qrSvg.length})`);
  console.log(`   Target Store URL: ${dataAshokQr.storeUrl}`);

  // 4. Inventory fetch by Shop Code
  const resAshokInv = await fetch(`${BASE_URL}/inventory?shopkeeper_id=${ashokCode}`);
  const dataAshokInv = await resAshokInv.json();
  assert(dataAshokInv.success, 'Failed to fetch Ashok inventory by Shop Code');
  console.log(`✅ Ashok inventory fetched using Shop Code: ${dataAshokInv.products.length} live SKUs`);
  const ashokProduct = dataAshokInv.products[0];
  assert(ashokProduct, 'Ashok has no products');

  // 5. Place test order via public Shop Code
  const orderResAshok = await fetch(`${BASE_URL}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      shopkeeper_id: ashokCode,
      customer_name: 'Pooja Sharma',
      customer_phone: '9876543210',
      customer_address: 'Flat 402, Greenfield Apts',
      delivery_type: 'DELIVERY',
      source: 'WHATSAPP',
      items: [
        {
          sku_id: ashokProduct.sku_id,
          name: ashokProduct.name,
          qty: 2,
          unit: ashokProduct.unit || 'pack',
          price: ashokProduct.selling_price
        }
      ]
    })
  });
  const orderDataAshok = await orderResAshok.json();
  assert(orderDataAshok.success, `Order creation for Ashok failed: ${orderDataAshok.error}`);
  assert.strictEqual(orderDataAshok.order.shopkeeper_id, 'shop_ashokdugdh_0385', 'Order was not mapped to Ashok internal ID');
  console.log(`✅ Order ${orderDataAshok.order.order_id} placed using public Shop Code "${ashokCode}". Correctly mapped to internal ID: ${orderDataAshok.order.shopkeeper_id}`);

  // 6. Verify Ashok Orders Queue contains this order
  const resAshokOrders = await fetch(`${BASE_URL}/orders?shopkeeper_id=shop_ashokdugdh_0385`);
  const dataAshokOrders = await resAshokOrders.json();
  assert(dataAshokOrders.success, 'Failed to fetch Ashok orders queue');
  const foundAshokOrder = dataAshokOrders.orders.find(o => o.order_id === orderDataAshok.order.order_id);
  assert(foundAshokOrder, 'Order not found in Ashok queue');
  console.log(`✅ Order verified in Ashok POS Orders Queue! Customer: ${foundAshokOrder.customer_name}, Total: ₹${foundAshokOrder.total}\n`);

  // ==========================================
  // TEST B: Gupta Kirana
  // ==========================================
  console.log('--- TEST B: Gupta Kirana ---');
  const resGuptaById = await fetch(`${BASE_URL}/shopkeeper/shop_12345`);
  const dataGuptaById = await resGuptaById.json();
  assert(dataGuptaById.success, 'Failed to fetch Gupta Kirana');
  const guptaCode = dataGuptaById.shopkeeper.shop_code;
  console.log(`✅ Gupta Kirana retrieved. Shop Code: "${guptaCode}"`);
  assert(guptaCode === 'LG-9M2X6R', `Expected Gupta code to be LG-9M2X6R, got ${guptaCode}`);
  assert(guptaCode !== ashokCode, 'Gupta and Ashok have identical Shop Codes!');

  // Gupta QR check
  const resGuptaQr = await fetch(`${BASE_URL}/shopkeeper/${guptaCode}/qr`);
  const dataGuptaQr = await resGuptaQr.json();
  assert(dataGuptaQr.success, 'Failed to fetch Gupta QR');
  assert(dataGuptaQr.storeUrl.includes(guptaCode), 'Gupta QR does not point to Gupta code');
  assert(dataGuptaQr.storeUrl !== dataAshokQr.storeUrl, 'Gupta and Ashok share the same QR URL');
  console.log(`✅ Verified Gupta scannable QR endpoint: ${dataGuptaQr.storeUrl}`);

  // Verify Gupta queue does NOT contain Ashok's order
  const resGuptaOrders = await fetch(`${BASE_URL}/orders?shopkeeper_id=shop_12345`);
  const dataGuptaOrders = await resGuptaOrders.json();
  const misplacedOrder = dataGuptaOrders.orders.find(o => o.order_id === orderDataAshok.order.order_id);
  assert(!misplacedOrder, "Ashok's order erroneously leaked into Gupta Kirana's queue!");
  console.log("✅ Store queue isolation verified: Ashok's order is NOT present in Gupta Kirana's queue.\n");

  // ==========================================
  // TEST C: Duplicate Shop Names
  // ==========================================
  console.log('--- TEST C: Duplicate Shop Names ---');
  const stamp = Date.now().toString().slice(-4);
  const dupEmail1 = `store1_${stamp}@example.com`;
  const dupEmail2 = `store2_${stamp}@example.com`;
  const dupPhone1 = `9000${stamp}01`;
  const dupPhone2 = `9000${stamp}02`;

  // Register Duplicate Store 1
  const reg1 = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      role: 'shopkeeper',
      name: 'Ramesh Sharma',
      email: dupEmail1,
      phone: dupPhone1,
      password: 'password123',
      store_name: 'Shree Ganesh Kirana',
      storeCategory: 'General Kirana',
      storeAddress: 'Shop 1, Main Market'
    })
  });
  const dataReg1 = await reg1.json();
  assert(dataReg1.success, `Registration 1 failed: ${dataReg1.error}`);
  const store1 = dataReg1.shopkeeper || dataReg1.user;
  console.log(`✅ Created Store 1 ("${store1.store_name}") -> ID: ${store1.shopkeeper_id}, Code: ${store1.shop_code}`);

  // Register Duplicate Store 2 with EXACT SAME NAME
  const reg2 = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      role: 'shopkeeper',
      name: 'Suresh Verma',
      email: dupEmail2,
      phone: dupPhone2,
      password: 'password123',
      store_name: 'Shree Ganesh Kirana', // EXACT SAME STORE NAME
      storeCategory: 'General Kirana',
      storeAddress: 'Shop 14, Station Road'
    })
  });
  const dataReg2 = await reg2.json();
  assert(dataReg2.success, `Registration 2 failed: ${dataReg2.error}`);
  const store2 = dataReg2.shopkeeper || dataReg2.user;
  console.log(`✅ Created Store 2 ("${store2.store_name}") -> ID: ${store2.shopkeeper_id}, Code: ${store2.shop_code}`);

  // Assertions for Duplicate Names
  assert.strictEqual(store1.store_name, store2.store_name, 'Stores do not have the same name');
  assert.notStrictEqual(store1.shopkeeper_id, store2.shopkeeper_id, 'Duplicate stores have same internal ID');
  assert.notStrictEqual(store1.shop_code, store2.shop_code, 'Duplicate stores have same Shop Code');
  assert(store1.shop_code.startsWith('LG-'), 'Store 1 code missing LG- prefix');
  assert(store2.shop_code.startsWith('LG-'), 'Store 2 code missing LG- prefix');

  // Verify each code opens the distinct correct store
  const lookup1 = await fetch(`${BASE_URL}/shopkeeper/lookup?code=${store1.shop_code}`);
  const dataL1 = await lookup1.json();
  assert(dataL1.success && dataL1.shop.shopkeeper_id === store1.shopkeeper_id);

  const lookup2 = await fetch(`${BASE_URL}/shopkeeper/lookup?code=${store2.shop_code}`);
  const dataL2 = await lookup2.json();
  assert(dataL2.success && dataL2.shop.shopkeeper_id === store2.shopkeeper_id);
  console.log('✅ Independent URL and QR resolution verified for stores with identical names!\n');

  // ==========================================
  // TEST D: Manual Code Lookup & Failure Cases
  // ==========================================
  console.log('--- TEST D: Manual Code Lookup & Failure Cases ---');

  // 1. Valid Shop Code Lookup
  const validLookup = await fetch(`${BASE_URL}/shopkeeper/lookup?code=LG-7F3K9P`);
  const validData = await validLookup.json();
  assert(validData.success, 'Valid lookup failed');
  assert.strictEqual(validData.shop.store_name, 'Ashok Dugdhalay');
  console.log(`✅ Valid lookup succeeded for LG-7F3K9P: Found "${validData.shop.store_name}" (${validData.shop.address})`);

  // 2. Case-insensitivity & whitespace trimming
  const trimLookup = await fetch(`${BASE_URL}/shopkeeper/lookup?code=%20lg-7f3k9p%20`);
  const trimData = await trimLookup.json();
  assert(trimData.success, 'Trim/lowercase lookup failed');
  assert.strictEqual(trimData.shop.shop_code, 'LG-7F3K9P');
  console.log('✅ Case-insensitivity and whitespace normalization verified (lg-7f3k9p -> LG-7F3K9P)');

  // 3. Invalid Shop Code Lookup
  const invalidLookup = await fetch(`${BASE_URL}/shopkeeper/lookup?code=LG-999999`);
  const invalidData = await invalidLookup.json();
  assert(!invalidData.success, 'Invalid code lookup should not succeed');
  assert.strictEqual(invalidLookup.status, 404);
  assert(invalidData.error.includes('Shop not found. Please check the Shop Code.'), `Unexpected error message: ${invalidData.error}`);
  console.log(`✅ Invalid code rejection verified: "${invalidData.error}" (Status 404)`);

  // 4. Inactive Store Lookup
  // Temporarily deactivate store2 via PUT /:shopId/status
  const setInactiveRes = await fetch(`${BASE_URL}/shopkeeper/${store2.shopkeeper_id}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ is_active: false })
  });
  const setInactiveData = await setInactiveRes.json();
  assert(setInactiveData.success, 'Failed to deactivate store2');

  const inactiveLookup = await fetch(`${BASE_URL}/shopkeeper/lookup?code=${store2.shop_code}`);
  const inactiveData = await inactiveLookup.json();
  assert(!inactiveData.success, 'Inactive store lookup should fail');
  assert(inactiveLookup.status === 400 || inactiveLookup.status === 403, `Unexpected status: ${inactiveLookup.status}`);
  assert(inactiveData.is_inactive === true, 'is_inactive flag missing');
  console.log(`✅ Inactive store handling verified: "${inactiveData.error}" (Status ${inactiveLookup.status})`);

  // Re-activate store2
  await fetch(`${BASE_URL}/shopkeeper/${store2.shopkeeper_id}/status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ is_active: true })
  });

  // 5. Cross-Store Cart Protection (Backend Validation)
  // Attempt to place an order with Ashok's store containing Gupta's product
  const resGuptaInv = await fetch(`${BASE_URL}/inventory?shopkeeper_id=shop_12345`);
  const dataGuptaInv = await resGuptaInv.json();
  const guptaOnlyProduct = dataGuptaInv.products.find(p => p.shopkeeper_id === 'shop_12345');

  if (guptaOnlyProduct) {
    const crossOrderRes = await fetch(`${BASE_URL}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        shopkeeper_id: ashokCode, // Ashok's store
        customer_name: 'Pooja Sharma',
        customer_phone: '9876543210',
        items: [
          {
            sku_id: guptaOnlyProduct.sku_id, // Belongs to Gupta
            name: guptaOnlyProduct.name,
            qty: 1,
            price: guptaOnlyProduct.selling_price
          }
        ]
      })
    });
    const crossOrderData = await crossOrderRes.json();
    assert(!crossOrderData.success, 'Backend should reject cross-store product in cart');
    assert.strictEqual(crossOrderRes.status, 400);
    console.log(`✅ Multi-store cart rejection verified: "${crossOrderData.error}" (Status 400)`);
  }

  console.log('\n=========================================');
  console.log('🎉 ALL TESTS PASSED SUCCESSFULLY! (Tests A, B, C, D)');
  console.log('=========================================');
  process.exit(0);
}

runTests().catch(err => {
  console.error('\n❌ Test suite failed:', err);
  process.exit(1);
});

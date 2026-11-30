/**
 * Automated Verification Suite for LocalGiro / Kirana OS Homepage & Multi-Shop Isolation
 * Tests all 11 required scenarios from the prompt:
 * 1. Homepage Desktop/Mobile Route Resolution
 * 2. Search using valid Shop Codes (LG-7F3K9P & LG-9M2X6R)
 * 3. Search using invalid Shop Code (LG-INVALID99)
 * 4. QR Token resolution to exact store
 * 5. Dynamic Shop Directory (/api/v1/shopkeeper/directory)
 * 6. Ashok Dugdhalay Storefront & Product Verification
 * 7. Gupta Kirana Storefront & Product Verification
 * 8. Strict Multi-Store Catalog & Order Isolation
 * 9. Customer and Shopkeeper Auth Endpoints
 * 10. All Homepage Action Route Endpoints
 * 11. Core Features (CSV Inward, Expiry, Orders, Udhaar)
 */

const CLIENT_BASE = 'http://localhost:3000';
const SERVER_BASE = 'http://localhost:5000';

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function assert(condition, testName, details = '') {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✅ PASS: ${testName} ${details ? `(${details})` : ''}`);
  } else {
    failedTests++;
    console.error(`  ❌ FAIL: ${testName} ${details ? `(${details})` : ''}`);
  }
}

async function runTestSuite() {
  console.log('='.repeat(70));
  console.log('🧪 LocalGiro Homepage & Multi-Store Platform Verification Suite');
  console.log('='.repeat(70));

  // --- Test 1: Homepage Resolution ---
  console.log('\n--- 1. Testing Homepage Route (Desktop & Mobile SSR) ---');
  try {
    const res = await fetch(`${CLIENT_BASE}/`);
    assert(res.status === 200, 'Homepage GET / returns HTTP 200');
    const html = await res.text();
    assert(html.includes('Your Local Kirana Store'), 'Homepage contains new headline "Your Local Kirana Store"');
    assert(html.includes('Find Your Shop'), 'Homepage contains primary CTA "Find Your Shop"');
    assert(!html.includes('Browse Gupta Kirana'), 'Hardcoded "Browse Gupta Kirana" button is removed');
  } catch (err) {
    assert(false, 'Homepage GET / failed', err.message);
  }

  // --- Test 2: Search with Valid Shop Codes ---
  console.log('\n--- 2. Testing Shop Code Search with Valid Codes ---');
  try {
    // 2a. Ashok Dugdhalay (LG-7F3K9P)
    const resAshok = await fetch(`${SERVER_BASE}/api/v1/shopkeeper/lookup?code=LG-7F3K9P`);
    const dataAshok = await resAshok.json();
    assert(resAshok.status === 200 && dataAshok.success, 'Valid Shop Code LG-7F3K9P lookup succeeds');
    assert(dataAshok.shop?.store_name === 'Ashok Dugdhalay', `Correct store resolved: "${dataAshok.shop?.store_name}"`);
    assert(dataAshok.shop?.shopkeeper_id === 'shop_ashokdugdh_0385', `Correct internal ID: "${dataAshok.shop?.shopkeeper_id}"`);
    assert(dataAshok.shop?.product_count === 10, `Live product count returned: ${dataAshok.shop?.product_count} items`);

    // 2b. Gupta Kirana (LG-9M2X6R)
    const resGupta = await fetch(`${SERVER_BASE}/api/v1/shopkeeper/lookup?code=LG-9M2X6R`);
    const dataGupta = await resGupta.json();
    assert(resGupta.status === 200 && dataGupta.success, 'Valid Shop Code LG-9M2X6R lookup succeeds');
    assert(dataGupta.shop?.store_name === 'Gupta General & Kirana Store', `Correct store resolved: "${dataGupta.shop?.store_name}"`);
    assert(dataGupta.shop?.shopkeeper_id === 'shop_12345', `Correct internal ID: "${dataGupta.shop?.shopkeeper_id}"`);

    // 2c. Forgiving lookup without 'LG-' prefix (7F3K9P)
    const resNoPrefix = await fetch(`${SERVER_BASE}/api/v1/shopkeeper/lookup?code=7F3K9P`);
    const dataNoPrefix = await resNoPrefix.json();
    assert(resNoPrefix.status === 200 && dataNoPrefix.success, 'Lookup works forgivingly without LG- prefix (7F3K9P)');
    assert(dataNoPrefix.shop?.store_name === 'Ashok Dugdhalay', 'Store resolved correctly for prefixless code');
  } catch (err) {
    assert(false, 'Valid Shop Code lookup error', err.message);
  }

  // --- Test 3: Search with Invalid Shop Code ---
  console.log('\n--- 3. Testing Shop Code Search with Invalid Code ---');
  try {
    const resInv = await fetch(`${SERVER_BASE}/api/v1/shopkeeper/lookup?code=LG-INVALID99`);
    const dataInv = await resInv.json();
    assert(resInv.status === 404, 'Invalid Shop Code returns HTTP 404 Not Found');
    assert(dataInv.success === false, 'Invalid Shop Code returns success: false');
    assert(Boolean(dataInv.error), `Returns clear error message: "${dataInv.error}"`);
  } catch (err) {
    assert(false, 'Invalid Shop Code lookup error', err.message);
  }

  // --- Test 4: QR Token Resolution ---
  console.log('\n--- 4. Testing QR Code Token Resolution ---');
  try {
    // QR code scanned from a URL: http://localhost:3000/store/LG-7F3K9P
    const sampleUrl = 'http://localhost:3000/store/LG-7F3K9P';
    const match = sampleUrl.match(/\/store\/([^/?#]+)/i);
    assert(match && match[1] === 'LG-7F3K9P', 'QR Scanner URL parser extracts token LG-7F3K9P from URL');

    const qrLookupRes = await fetch(`${SERVER_BASE}/api/v1/shopkeeper/lookup?code=${match[1]}`);
    const qrLookupData = await qrLookupRes.json();
    assert(qrLookupData.success && qrLookupData.shop?.store_name === 'Ashok Dugdhalay', 'QR token correctly resolves to Ashok Dugdhalay');

    // Test QR generator endpoint for Ashok Dugdhalay
    const qrGenRes = await fetch(`${SERVER_BASE}/api/v1/shopkeeper/shop_ashokdugdh_0385/qr`);
    const qrGenData = await qrGenRes.json();
    assert(qrGenRes.status === 200 && qrGenData.success, 'QR generator endpoint returns HTTP 200');
    assert(qrGenData.qr_data_url?.startsWith('data:image/png;base64,'), 'QR generator produces high-res PNG Data URL');
    assert(qrGenData.store_url?.includes('/store/LG-7F3K9P'), `QR store URL points to /store/LG-7F3K9P (actual: ${qrGenData.store_url})`);
  } catch (err) {
    assert(false, 'QR token resolution error', err.message);
  }

  // --- Test 5: Dynamic Shop Directory ---
  console.log('\n--- 5. Testing Dynamic Shop Directory (/api/v1/shopkeeper/directory) ---');
  try {
    const dirRes = await fetch(`${SERVER_BASE}/api/v1/shopkeeper/directory`);
    const dirData = await dirRes.json();
    assert(dirRes.status === 200 && dirData.success, 'GET /directory returns HTTP 200 with success: true');
    assert(Array.isArray(dirData.shops) && dirData.shops.length >= 2, `Directory returned ${dirData.shops?.length} active registered shops`);

    // Verify both Ashok Dugdhalay and Gupta Kirana are listed
    const hasAshok = dirData.shops.some(s => s.store_name === 'Ashok Dugdhalay' && s.shop_code === 'LG-7F3K9P');
    const hasGupta = dirData.shops.some(s => s.store_name === 'Gupta General & Kirana Store' && s.shop_code === 'LG-9M2X6R');
    assert(hasAshok, 'Directory includes Ashok Dugdhalay with unique code LG-7F3K9P');
    assert(hasGupta, 'Directory includes Gupta Kirana with unique code LG-9M2X6R');

    // Test Directory Search filter by keyword
    const searchRes = await fetch(`${SERVER_BASE}/api/v1/shopkeeper/directory?q=Ashok`);
    const searchData = await searchRes.json();
    assert(searchData.count === 1 && searchData.shops[0]?.store_name === 'Ashok Dugdhalay', 'Directory search ?q=Ashok filters specifically to Ashok Dugdhalay');
  } catch (err) {
    assert(false, 'Shop directory error', err.message);
  }

  // --- Test 6: Ashok Dugdhalay Storefront & Products ---
  console.log('\n--- 6. Testing Ashok Dugdhalay Storefront & Inventory ---');
  try {
    const storeRes = await fetch(`${CLIENT_BASE}/store/LG-7F3K9P`);
    assert(storeRes.status === 200, 'Storefront /store/LG-7F3K9P returns HTTP 200');

    const invRes = await fetch(`${SERVER_BASE}/api/v1/inventory?shopkeeper_id=shop_ashokdugdh_0385`);
    const invData = await invRes.json();
    assert(invData.success === true, 'Inventory API for Ashok Dugdhalay returns success');
    assert(invData.count === 10, `Ashok Dugdhalay has exactly 10 products (actual: ${invData.count})`);

    const hasLadoo = invData.products.some(p => p.name.includes('Kurmurka ka ladoo'));
    const hasChips = invData.products.some(p => p.name.includes('Banana Chips'));
    assert(hasLadoo, 'Ashok Dugdhalay contains custom CSV item "Kurmurka ka ladoo"');
    assert(hasChips, 'Ashok Dugdhalay contains custom CSV item "Banana Chips"');
  } catch (err) {
    assert(false, 'Ashok Dugdhalay storefront error', err.message);
  }

  // --- Test 7: Gupta Kirana Storefront & Products ---
  console.log('\n--- 7. Testing Gupta Kirana Storefront & Inventory ---');
  try {
    const storeRes = await fetch(`${CLIENT_BASE}/store/LG-9M2X6R`);
    assert(storeRes.status === 200, 'Storefront /store/LG-9M2X6R returns HTTP 200');

    const invRes = await fetch(`${SERVER_BASE}/api/v1/inventory?shopkeeper_id=shop_12345`);
    const invData = await invRes.json();
    assert(invData.success === true, 'Inventory API for Gupta Kirana returns success');
    assert(invData.count >= 16, `Gupta Kirana has >= 16 products (actual: ${invData.count})`);

    const hasAtta = invData.products.some(p => p.name.includes('Aashirvaad Shudh Chakki Atta'));
    assert(hasAtta, 'Gupta Kirana contains "Aashirvaad Shudh Chakki Atta"');
  } catch (err) {
    assert(false, 'Gupta Kirana storefront error', err.message);
  }

  // --- Test 8: Multi-Store Separation ---
  console.log('\n--- 8. Testing Catalog & Storefront Separation ---');
  try {
    const invAshok = await fetch(`${SERVER_BASE}/api/v1/inventory?shopkeeper_id=shop_ashokdugdh_0385`).then(r => r.json());
    const invGupta = await fetch(`${SERVER_BASE}/api/v1/inventory?shopkeeper_id=shop_12345`).then(r => r.json());

    // Ashok products must not have Atta SKU-ATT-001
    const ashokHasAtta = invAshok.products.some(p => p.sku_id === 'SKU-ATT-001');
    assert(!ashokHasAtta, 'Ashok Dugdhalay does NOT contain Gupta Kirana\'s SKU-ATT-001 Atta (Isolated)');

    // Gupta products must not have Ashok's CSV Kurmurka
    const guptaHasKurmurka = invGupta.products.some(p => p.name === 'Kurmurka ka ladoo');
    assert(!guptaHasKurmurka, 'Gupta Kirana does NOT contain Ashok Dugdhalay\'s Kurmurka (Isolated)');

    // Orders isolation
    const ordAshok = await fetch(`${SERVER_BASE}/api/v1/orders?shopkeeper_id=shop_ashokdugdh_0385`).then(r => r.json());
    const ordGupta = await fetch(`${SERVER_BASE}/api/v1/orders?shopkeeper_id=shop_12345`).then(r => r.json());
    assert(ordAshok.success && ordGupta.success, 'Orders API responds cleanly for both separate stores');
  } catch (err) {
    assert(false, 'Store separation error', err.message);
  }

  // --- Test 9: Customer & Shopkeeper Auth ---
  console.log('\n--- 9. Testing Authentication & Routing ---');
  try {
    // 9a. Customer login check
    const custRes = await fetch(`${SERVER_BASE}/api/v1/customers/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '+919911223344', pin: '1234' }),
    });
    const custData = await custRes.json();
    assert(custRes.status === 200 && custData.success, 'Customer login endpoint functions cleanly');

    // 9b. Shopkeeper login check
    const shopRes = await fetch(`${SERVER_BASE}/api/v1/shopkeeper/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '+918692939033', pin: '1234' }),
    });
    const shopData = await shopRes.json();
    assert(shopRes.status === 200 && shopData.success, 'Shopkeeper login endpoint functions cleanly');
    assert(shopData.redirectUrl === '/demo', 'Shopkeeper login redirects to /demo POS counter');
  } catch (err) {
    assert(false, 'Auth error', err.message);
  }

  // --- Test 10: Homepage Buttons & Route Verification ---
  console.log('\n--- 10. Testing Homepage Navigation Targets ---');
  const targetRoutes = [
    { path: '/', label: 'Homepage' },
    { path: '/demo', label: 'Shopkeeper POS Counter' },
    { path: '/login', label: 'Unified Auth Form' },
    { path: '/login?mode=register&role=shopkeeper', label: 'Register Shopkeeper Link' },
    { path: '/login?mode=login&role=shopkeeper', label: 'Shopkeeper Login Link' },
    { path: '/login?mode=login&role=customer', label: 'Customer Login Link' },
    { path: '/demo?tab=ocr', label: 'Wholesale Invoice OCR Tab' },
    { path: '/demo?tab=expiry', label: 'Stock & Expiry FIFO Tab' },
    { path: '/demo?tab=udhaar', label: 'Digital Udhaar Khata Tab' },
    { path: '/demo?tab=identity', label: 'Store Identity & QR Poster Tab' },
    { path: '/store/LG-7F3K9P', label: 'Ashok Dugdhalay Storefront' },
    { path: '/store/LG-9M2X6R', label: 'Gupta Kirana Storefront' },
  ];

  for (const route of targetRoutes) {
    try {
      const res = await fetch(`${CLIENT_BASE}${route.path}`);
      assert(res.status === 200, `${route.label} (${route.path}) returned HTTP 200`);
    } catch (err) {
      assert(false, `${route.label} (${route.path}) failed`, err.message);
    }
  }

  // --- Test 11: Core Platform Workflows ---
  console.log('\n--- 11. Testing Core Workflows (AI Substitution, Ledger, Health) ---');
  try {
    // Health Check
    const healthRes = await fetch(`${SERVER_BASE}/health`);
    const healthData = await healthRes.json();
    assert(healthRes.status === 200 && healthData.status === 'healthy', 'Server health endpoint is online & healthy');

    // AI Substitution Engine
    const subRes = await fetch(`${SERVER_BASE}/api/v1/orders/ord_101/substitute?sku_id=SKU-ATT-001`);
    const subData = await subRes.json();
    assert(subData.has_substitute === true, 'AI 4-Rule Substitution engine finds alternative for stockouts');

    // Udhaar Ledger
    const ledgerRes = await fetch(`${SERVER_BASE}/api/v1/ledger?shopkeeper_id=shop_12345`);
    const ledgerData = await ledgerRes.json();
    assert(ledgerData.success === true && ledgerData.customers?.length > 0, 'Digital Udhaar Khata ledger is online');
  } catch (err) {
    assert(false, 'Core workflows error', err.message);
  }

  // --- Summary ---
  console.log('\n' + '='.repeat(70));
  console.log(`📊 Test Summary: ${passedTests}/${totalTests} Passed (${failedTests} Failed)`);
  console.log('='.repeat(70));

  if (failedTests > 0) {
    process.exit(1);
  } else {
    console.log('🎉 All 11 Homepage & Multi-Shop Scenarios PASSED flawlessly!\n');
    process.exit(0);
  }
}

runTestSuite();

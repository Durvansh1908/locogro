/**
 * Comprehensive Automated Test Suite for Shopkeeper POS Authentication & Multi-Store Isolation
 * Verifies Test Cases A through G according to PRD / User Specification:
 * - Test A: Unauthenticated visitor navigation
 * - Test B: Successful shopkeeper login & store scoping
 * - Test C: Multiple shopkeepers & cross-store isolation
 * - Test D: Logout & session invalidation
 * - Test E: Direct URL access protection
 * - Test F: Backend API security & 401 Unauthorized enforcement
 * - Test G: Customer account restriction & 403 Forbidden enforcement
 */

const BASE_URL = 'http://localhost:5000';
const CLIENT_URL = 'http://localhost:3000';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failed++;
  }
}

async function runTests() {
  console.log('\n========================================================================');
  console.log('🚀 LOCALGIRO SHOPKEEPER POS AUTHENTICATION & SECURITY VERIFICATION SUITE');
  console.log('========================================================================\n');

  // -----------------------------------------------------------------
  // Test A — Unauthenticated visitor
  // -----------------------------------------------------------------
  console.log('--- TEST A: Unauthenticated Visitor Flow ---');
  try {
    // 1. Fetch Homepage
    const homeRes = await fetch(`${CLIENT_URL}/`);
    const homeHtml = await homeRes.text();
    assert(homeRes.status === 200, 'Main homepage loads successfully (HTTP 200)');
    
    // Check that Shopkeeper POS navigation links to login, NOT directly to /demo or Gupta Kirana
    const hasProtectedPosLink = homeHtml.includes('/login?mode=login&role=shopkeeper&returnUrl=/demo') ||
                                homeHtml.includes('Please+log+in+to+access+your+Shopkeeper+POS');
    assert(hasProtectedPosLink, 'Shopkeeper POS button directs unauthenticated visitors to Shopkeeper Login');

    // Verify Gupta Kirana is not hardcoded as the destination for the Shopkeeper POS button
    const directGuptaPos = homeHtml.includes('href="/demo?shop=shop_12345"');
    assert(!directGuptaPos, 'Gupta Kirana is NOT loaded as the default shopkeeper destination');
  } catch (err) {
    assert(false, `Test A error: ${err.message}`);
  }

  // -----------------------------------------------------------------
  // Test B — Successful shopkeeper login
  // -----------------------------------------------------------------
  console.log('\n--- TEST B: Successful Shopkeeper Login ---');
  const shopOnePhone = `9811${Math.floor(100000 + Math.random() * 900000)}`;
  let shopOneToken = null;
  let shopOneId = null;

  try {
    // 1. Register a new real shopkeeper
    const regRes = await fetch(`${BASE_URL}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'shopkeeper',
        store_name: 'Shree Ganesh Supermarket',
        owner_name: 'Ganesh Shinde',
        phone: shopOnePhone,
        address: 'Shop 4, Ganesh Chowk, Pune',
        vpa: 'ganeshkirana@upi',
        pin: '2468',
      }),
    });
    const regData = await regRes.json();
    assert(regRes.status === 200 || regRes.status === 201, 'Shopkeeper One registered successfully');
    assert(regData.role === 'shopkeeper', 'Role saved as shopkeeper');
    assert(regData.token, 'Authentication token returned on registration');
    shopOneToken = regData.token;
    shopOneId = regData.user?.shopkeeper_id || regData.shopkeeper?.shopkeeper_id;

    // 2. Log in with credentials
    const loginRes = await fetch(`${BASE_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: shopOnePhone,
        pin: '2468',
        role: 'shopkeeper',
      }),
    });
    const loginData = await loginRes.json();
    assert(loginRes.status === 200, 'Login succeeded with valid shopkeeper credentials');
    assert(loginData.role === 'shopkeeper', 'Login validated user role as shopkeeper');
    assert(loginData.redirectUrl && loginData.redirectUrl.includes('/demo'), 'Destination points to POS Dashboard (/demo)');

    // 3. Verify server-validated /api/v1/shopkeeper/me resolves to this shopkeeper's store ONLY
    const meRes = await fetch(`${BASE_URL}/api/v1/shopkeeper/me`, {
      headers: { 'Authorization': `Bearer ${loginData.token}` },
    });
    const meData = await meRes.json();
    assert(meRes.status === 200, 'Server verified identity via /api/v1/shopkeeper/me');
    assert(meData.shopkeeper.store_name === 'Shree Ganesh Supermarket', `Loaded authorized store: "${meData.shopkeeper.store_name}" (NOT Gupta Kirana)`);
    assert(meData.shopkeeper.shopkeeper_id !== 'shop_12345', 'Store ID is uniquely assigned and not demo shop_12345');
  } catch (err) {
    assert(false, `Test B error: ${err.message}`);
  }

  // -----------------------------------------------------------------
  // Test C — Multiple shopkeepers & cross-store isolation
  // -----------------------------------------------------------------
  console.log('\n--- TEST C: Multiple Shopkeepers & Cross-Store Data Isolation ---');
  const shopTwoPhone = `9822${Math.floor(100000 + Math.random() * 900000)}`;
  let shopTwoToken = null;
  let shopTwoId = null;

  try {
    // 1. Register Shopkeeper Two
    const regTwoRes = await fetch(`${BASE_URL}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'shopkeeper',
        store_name: 'Balaji Provisions',
        owner_name: 'Tirupati Balaji',
        phone: shopTwoPhone,
        address: 'MG Road, Kothrud',
        vpa: 'balajiprovisions@upi',
        pin: '1357',
      }),
    });
    const regTwoData = await regTwoRes.json();
    assert(regTwoRes.status === 200 || regTwoRes.status === 201, 'Shopkeeper Two registered successfully');
    shopTwoToken = regTwoData.token;
    shopTwoId = regTwoData.user?.shopkeeper_id || regTwoData.shopkeeper?.shopkeeper_id;

    // 2. Shopkeeper One adds product to their inventory
    const addInvRes = await fetch(`${BASE_URL}/api/v1/inventory/arrival`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${shopOneToken}`,
      },
      body: JSON.stringify({
        shopkeeper_id: shopOneId,
        name: 'Ganesh Premium Poha 1kg',
        category: 'Atta & Grains',
        quantity: 50,
        unit: 'kg',
        shelf_life_months: 6,
        cost_price: 35,
        mrp: 55,
        selling_price: 50,
      }),
    });
    const addInvData = await addInvRes.json();
    assert(addInvRes.status === 200 || addInvRes.status === 201, 'Shopkeeper One successfully logged stock arrival');
    const shopOneSku = addInvData.product?.sku_id;

    // 3. Shopkeeper Two verifies they do NOT see Shopkeeper One's inventory
    const shopTwoInvRes = await fetch(`${BASE_URL}/api/v1/inventory?shopkeeper_id=${shopTwoId}`, {
      headers: { 'Authorization': `Bearer ${shopTwoToken}` },
    });
    const shopTwoInvData = await shopTwoInvRes.json();
    const hasShopOneProduct = (shopTwoInvData.products || []).some(p => p.sku_id === shopOneSku);
    assert(!hasShopOneProduct, 'Shopkeeper Two cannot see Shopkeeper One inventory');

    // 4. Shopkeeper Two attempts to modify Shopkeeper One inventory (Cross-store attack)
    const crossStoreRes = await fetch(`${BASE_URL}/api/v1/inventory/${shopOneSku}/stock`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${shopTwoToken}`,
      },
      body: JSON.stringify({
        quantity_to_add: 10,
        shopkeeper_id: shopOneId,
      }),
    });
    assert(crossStoreRes.status === 403, `Cross-store modification forbidden with HTTP 403 (actual: ${crossStoreRes.status})`);

    // 5. Shopkeeper Two attempts to access Shopkeeper One Udhaar Ledger
    const crossLedgerRes = await fetch(`${BASE_URL}/api/v1/ledger?shopkeeper_id=${shopOneId}`, {
      headers: { 'Authorization': `Bearer ${shopTwoToken}` },
    });
    assert(crossLedgerRes.status === 403, `Cross-store ledger access forbidden with HTTP 403 (actual: ${crossLedgerRes.status})`);
  } catch (err) {
    assert(false, `Test C error: ${err.message}`);
  }

  // -----------------------------------------------------------------
  // Test D — Logout and Session Invalidation
  // -----------------------------------------------------------------
  console.log('\n--- TEST D: Logout and Session Invalidation ---');
  try {
    // Simulate invalidating / clearing token after logout
    const invalidToken = 'invalid.bearer.token';
    const postLogoutRes = await fetch(`${BASE_URL}/api/v1/shopkeeper/me`, {
      headers: { 'Authorization': `Bearer ${invalidToken}` },
    });
    assert(postLogoutRes.status === 401, `Post-logout request rejected with HTTP 401 (actual: ${postLogoutRes.status})`);

    // Request without token
    const noTokenRes = await fetch(`${BASE_URL}/api/v1/shopkeeper/me`);
    assert(noTokenRes.status === 401, `Request with no token rejected with HTTP 401 (actual: ${noTokenRes.status})`);
  } catch (err) {
    assert(false, `Test D error: ${err.message}`);
  }

  // -----------------------------------------------------------------
  // Test E — Direct URL Access Protection
  // -----------------------------------------------------------------
  console.log('\n--- TEST E: Direct Protected URL Access ---');
  try {
    // Unauthenticated GET to protected APIs that /demo relies on
    const directMeRes = await fetch(`${BASE_URL}/api/v1/shopkeeper/me`);
    assert(directMeRes.status === 401, 'Direct /api/v1/shopkeeper/me without credentials returns HTTP 401');

    // Check /demo page renders auth guard when unauthenticated
    const demoPageRes = await fetch(`${CLIENT_URL}/demo`);
    const demoHtml = await demoPageRes.text();
    assert(demoPageRes.status === 200, 'POS page loads Next.js app container (HTTP 200)');
    const containsAuthGuard = demoHtml.includes('Shopkeeper Login Required') ||
                              demoHtml.includes('Verifying shopkeeper authentication') ||
                              demoHtml.includes('Please log in to access your Shopkeeper POS');
    assert(containsAuthGuard, 'POS contains client-side authentication guard and redirect to login');
  } catch (err) {
    assert(false, `Test E error: ${err.message}`);
  }

  // -----------------------------------------------------------------
  // Test F — Backend API Security
  // -----------------------------------------------------------------
  console.log('\n--- TEST F: Backend API Security Without Session ---');
  try {
    // 1. Unauthenticated CSV/invoice approve
    const approveRes = await fetch(`${BASE_URL}/api/v1/inventory/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lines: [{ name: 'Test Rice', quantity: 10, unit: 'kg', mrp: 50, selling_price: 45 }] }),
    });
    assert(approveRes.status === 401, `Unauthenticated invoice approval rejected with HTTP 401 (actual: ${approveRes.status})`);

    // 2. Unauthenticated inventory arrival
    const arrivalRes = await fetch(`${BASE_URL}/api/v1/inventory/arrival`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test Dal', quantity: 10, unit: 'kg' }),
    });
    assert(arrivalRes.status === 401, `Unauthenticated stock arrival rejected with HTTP 401 (actual: ${arrivalRes.status})`);

    // 3. Unauthenticated Udhaar ledger access
    const ledgerRes = await fetch(`${BASE_URL}/api/v1/ledger`);
    assert(ledgerRes.status === 401, `Unauthenticated ledger query rejected with HTTP 401 (actual: ${ledgerRes.status})`);

    // 4. Unauthenticated transaction logging
    const txRes = await fetch(`${BASE_URL}/api/v1/ledger/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customer_id: 'cust_123', type: 'DEBIT', amount: 100 }),
    });
    assert(txRes.status === 401, `Unauthenticated transaction rejected with HTTP 401 (actual: ${txRes.status})`);
  } catch (err) {
    assert(false, `Test F error: ${err.message}`);
  }

  // -----------------------------------------------------------------
  // Test G — Customer Account Restricted from POS
  // -----------------------------------------------------------------
  console.log('\n--- TEST G: Customer Account Role Enforcement ---');
  const custPhone = `9833${Math.floor(100000 + Math.random() * 900000)}`;
  try {
    // 1. Register a Customer
    const custRegRes = await fetch(`${BASE_URL}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'customer',
        name: 'Sneha Kulkarni',
        phone: custPhone,
        address: 'Flat 101, Green Acres',
        pin: '9999',
      }),
    });
    const custRegData = await custRegRes.json();
    assert(custRegRes.status === 200 || custRegRes.status === 201, 'Customer registered successfully');
    const custToken = custRegData.token;

    // 2. Customer token accessing /api/v1/shopkeeper/me
    const custMeRes = await fetch(`${BASE_URL}/api/v1/shopkeeper/me`, {
      headers: { 'Authorization': `Bearer ${custToken}` },
    });
    assert(custMeRes.status === 403, `Customer accessing shopkeeper profile rejected with HTTP 403 (actual: ${custMeRes.status})`);

    // 3. Customer token accessing inventory approve
    const custApproveRes = await fetch(`${BASE_URL}/api/v1/inventory/approve`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${custToken}`,
      },
      body: JSON.stringify({ lines: [] }),
    });
    assert(custApproveRes.status === 403, `Customer accessing inventory approve rejected with HTTP 403 (actual: ${custApproveRes.status})`);

    // 4. Customer token accessing ledger
    const custLedgerRes = await fetch(`${BASE_URL}/api/v1/ledger`, {
      headers: { 'Authorization': `Bearer ${custToken}` },
    });
    assert(custLedgerRes.status === 403, `Customer accessing ledger rejected with HTTP 403 (actual: ${custLedgerRes.status})`);
  } catch (err) {
    assert(false, `Test G error: ${err.message}`);
  }

  // -----------------------------------------------------------------
  // Summary
  // -----------------------------------------------------------------
  console.log('\n========================================================================');
  console.log(`FINAL RESULT: ${passed} PASSED, ${failed} FAILED`);
  console.log('========================================================================\n');

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTests();

/**
 * LocoGro RBAC & Shopkeeper/Customer Split Test Suite
 * Validates:
 * 1. User Registration Flow (Customer vs Shopkeeper role selection & explicit DB save)
 * 2. Unified Login Form & Dynamic Role Routing
 * 3. Role-Based Feature Protection (Route Guards & 403 Forbidden errors for customers)
 */

async function runRbacTests() {
  const baseUrl = 'http://localhost:5000';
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

  console.log('\n======================================================');
  console.log('🛡️  LocoGro RBAC & Role-Based Access Control Test Suite');
  console.log('======================================================');

  // Test credentials
  const testCustPhone = '9911223344';
  const testShopPhone = '9955667788';
  let customerToken = null;
  let shopkeeperToken = null;

  // -----------------------------------------------------------------
  // 1. User Registration Flow: Customer vs Shopkeeper
  // -----------------------------------------------------------------
  console.log('\n--- 1. Testing Registration Flow & Database Role Field ---');

  // 1a. Register as Customer
  try {
    const custRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'customer',
        name: 'Aarav Mehta',
        phone: testCustPhone,
        address: 'Flat 402, Lotus Towers, Sector 15',
        pin: '1234',
      }),
    });
    const custData = await custRes.json();
    assert(custRes.status === 200 || custRes.status === 201, 'Customer registration returned success HTTP status');
    assert(custData.role === 'customer', `Profile explicitly saved with role: "customer" (actual: ${custData.role})`);
    assert(custData.redirectUrl === '/#find-shop', `Customer registration without shop routes to Find Your Shop: ${custData.redirectUrl}`);
    customerToken = custData.token;
  } catch (err) {
    assert(false, `Customer registration error: ${err.message}`);
  }

  // 1b. Register as Shopkeeper
  try {
    const shopRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'shopkeeper',
        store_name: 'Mehta Provisions & Kirana',
        owner_name: 'Suresh Mehta',
        phone: testShopPhone,
        address: 'Shop 12, Sector 15 Market',
        vpa: 'mehtaprovisions@okaxis',
        pin: '1234',
      }),
    });
    const shopData = await shopRes.json();
    assert(shopRes.status === 200 || shopRes.status === 201, 'Shopkeeper registration returned success HTTP status');
    assert(shopData.role === 'shopkeeper', `Profile explicitly saved with role: "shopkeeper" (actual: ${shopData.role})`);
    assert(shopData.redirectUrl === '/demo', `Shopkeeper routing points to POS Dashboard: ${shopData.redirectUrl}`);
    shopkeeperToken = shopData.token;
  } catch (err) {
    assert(false, `Shopkeeper registration error: ${err.message}`);
  }

  // -----------------------------------------------------------------
  // 2. Unified Login & Dynamic Role Routing
  // -----------------------------------------------------------------
  console.log('\n--- 2. Testing Unified Login & Dynamic Role Routing ---');

  // 2a. Unified Login for Customer without shop selection -> routes to /#find-shop
  try {
    const loginCustRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: testCustPhone,
        pin: '1234',
      }),
    });
    const loginCustData = await loginCustRes.json();
    assert(loginCustRes.status === 200, 'Unified login authenticated customer successfully');
    assert(loginCustData.role === 'customer', 'Backend verified user role is "customer"');
    assert(loginCustData.redirectUrl === '/#find-shop', `Dynamic routing routes Customer without shop to Find Your Shop: ${loginCustData.redirectUrl}`);

    // 2a-ii. Unified Login for Customer WITH explicit shop selection (e.g. shop_12345)
    const loginWithShopRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: testCustPhone,
        pin: '1234',
        shop_id: 'shop_12345',
      }),
    });
    const loginWithShopData = await loginWithShopRes.json();
    assert(loginWithShopRes.status === 200, 'Login with shop returns HTTP 200');
    assert(loginWithShopData.redirectUrl === '/store/LG-9M2X6R' || loginWithShopData.redirectUrl === '/store/shop_12345', `Preserves explicit shop selection: ${loginWithShopData.redirectUrl}`);
  } catch (err) {
    assert(false, `Unified login (customer) error: ${err.message}`);
  }

  // 2b. Unified Login for Shopkeeper
  try {
    const loginShopRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: testShopPhone,
        pin: '1234',
      }),
    });
    const loginShopData = await loginShopRes.json();
    assert(loginShopRes.status === 200, 'Unified login authenticated shopkeeper successfully');
    assert(loginShopData.role === 'shopkeeper', 'Backend verified user role is "shopkeeper"');
    assert(loginShopData.redirectUrl === '/demo', 'Dynamic routing routes Shopkeeper to Dashboard (/demo)');
  } catch (err) {
    assert(false, `Unified login (shopkeeper) error: ${err.message}`);
  }

  // -----------------------------------------------------------------
  // 3. Role-Based Feature Protection (Security Layer)
  // -----------------------------------------------------------------
  console.log('\n--- 3. Testing Backend Route Guards & 403 Forbidden Enforcement ---');

  // 3a. Customer attempting to access Shopkeeper Ledger
  try {
    const ledgerGuardRes = await fetch(`${baseUrl}/api/v1/ledger`, {
      headers: {
        'x-user-role': 'customer',
        Authorization: `Bearer ${customerToken || 'locogro_cust_token_test'}`,
      },
    });
    const ledgerGuardData = await ledgerGuardRes.json();
    assert(ledgerGuardRes.status === 403, `Customer blocked from Ledger with HTTP 403 (actual: ${ledgerGuardRes.status})`);
    assert(ledgerGuardData.error?.includes('403 Forbidden - Access Denied'), `Error specifies "403 Forbidden - Access Denied"`);
  } catch (err) {
    assert(false, `Ledger guard test error: ${err.message}`);
  }

  // 3b. Customer attempting to access CSV Upload endpoint
  try {
    const csvGuardRes = await fetch(`${baseUrl}/api/v1/inventory/upload-csv`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': 'customer',
      },
      body: JSON.stringify({ csvText: 'Name,Price\nAtta,100' }),
    });
    const csvGuardData = await csvGuardRes.json();
    assert(csvGuardRes.status === 403, `Customer blocked from CSV upload with HTTP 403 (actual: ${csvGuardRes.status})`);
    assert(csvGuardData.error?.includes('403 Forbidden - Access Denied'), `CSV upload error specifies "403 Forbidden - Access Denied"`);
  } catch (err) {
    assert(false, `CSV upload guard test error: ${err.message}`);
  }

  // 3c. Customer attempting to access Wholesale Invoice Scanner
  try {
    const scanGuardRes = await fetch(`${baseUrl}/api/v1/inventory/scan-invoice`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': 'customer',
      },
      body: JSON.stringify({}),
    });
    const scanGuardData = await scanGuardRes.json();
    assert(scanGuardRes.status === 403, `Customer blocked from invoice scan with HTTP 403 (actual: ${scanGuardRes.status})`);
    assert(scanGuardData.error?.includes('403 Forbidden - Access Denied'), `Invoice scan error specifies "403 Forbidden - Access Denied"`);
  } catch (err) {
    assert(false, `Invoice scan guard test error: ${err.message}`);
  }

  // 3d. Customer attempting to access Invoice Approval
  try {
    const approveGuardRes = await fetch(`${baseUrl}/api/v1/inventory/approve`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': 'customer',
      },
      body: JSON.stringify({ lines: [] }),
    });
    const approveGuardData = await approveGuardRes.json();
    assert(approveGuardRes.status === 403, `Customer blocked from invoice approve with HTTP 403 (actual: ${approveGuardRes.status})`);
    assert(approveGuardData.error?.includes('403 Forbidden - Access Denied'), `Invoice approve error specifies "403 Forbidden - Access Denied"`);
  } catch (err) {
    assert(false, `Invoice approve guard test error: ${err.message}`);
  }

  // 3e. Shopkeeper accessing Shopkeeper Ledger (Should be allowed)
  try {
    const shopLedgerRes = await fetch(`${baseUrl}/api/v1/ledger`, {
      headers: {
        'x-user-role': 'shopkeeper',
        Authorization: `Bearer ${shopkeeperToken || 'locogro_shop_token_test'}`,
      },
    });
    const shopLedgerData = await shopLedgerRes.json();
    assert(shopLedgerRes.status === 200 && shopLedgerData.success === true, 'Shopkeeper successfully granted access to Udhaar Khata Ledger');
  } catch (err) {
    assert(false, `Shopkeeper ledger access error: ${err.message}`);
  }

  // 3f. Customer accessing public inventory catalog (Should be allowed for browsing)
  try {
    const invRes = await fetch(`${baseUrl}/api/v1/inventory`);
    const invData = await invRes.json();
    assert(invRes.status === 200 && invData.success === true, 'Product catalog remains public for Customer browsing');
  } catch (err) {
    assert(false, `Catalog browse error: ${err.message}`);
  }

  console.log('\n=======================================');
  console.log(`RBAC TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('=======================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runRbacTests();

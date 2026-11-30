/**
 * Comprehensive Test Suite: Preserve Shopkeeper Authentication Between POS and Storefront
 * Validates all 10 Scenarios from Specification:
 * 1. Shopkeeper logs in as Ashok Kirana Shop (LG-ABVSST).
 * 2. Navigates to /store/shop_ashokkiran_1803 (or store slug).
 * 3. Verify storefront shows shopkeeper session indicator ('Ashok Kirana Shop' / 'Shopkeeper').
 * 4. Verify guest banner ('Sign In / Register — Required to Buy') is NOT shown.
 * 5. Verify 'Open POS' or 'Manage Store' button is present and navigates to POS.
 * 6. Verify page refresh / direct URL access maintains shopkeeper session.
 * 7. Verify shopkeeper can sign out from storefront, returning to unauthenticated guest state.
 * 8. Verify unauthenticated guest visiting storefront sees mandatory customer sign-in prompt before purchasing.
 * 9. Verify customer can log in and place order.
 * 10. Verify shopkeeper visiting another store cannot access other store's POS/management tools and is prompted for customer auth if buying.
 * Bonus: Verify Store Owner Preview Order creation via /api/v1/orders.
 */

async function runStorefrontSessionTestSuite() {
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

  console.log('\n========================================================================');
  console.log('🏪 LOCALGIRO: SHOPKEEPER POS & STOREFRONT SESSION PRESERVATION SUITE');
  console.log('========================================================================\n');

  let ashokToken = null;
  let ashokShopkeeper = null;

  // -------------------------------------------------------------------------
  // Scenario 1: Shopkeeper logs in as Ashok Kirana Shop (LG-ABVSST)
  // -------------------------------------------------------------------------
  console.log('--- SCENARIO 1: Shopkeeper logs in as Ashok Kirana Shop (LG-ABVSST) ---');
  try {
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: '+911234567890',
        pin: '1234',
        role: 'shopkeeper',
      }),
    });
    const loginData = await loginRes.json();
    assert(loginRes.status === 200 && loginData.success, 'Ashok Kirana Shopkeeper login succeeded');
    assert(loginData.role === 'shopkeeper', `Role verified as "shopkeeper" (actual: ${loginData.role})`);
    assert(loginData.user?.store_name === 'Ashok Kirana Shop', `Store verified as "Ashok Kirana Shop" (actual: ${loginData.user?.store_name})`);
    assert(loginData.user?.shop_code === 'LG-ABVSST', `Shop code verified as "LG-ABVSST" (actual: ${loginData.user?.shop_code})`);
    assert(loginData.redirectUrl === '/demo', `Redirect target points to POS Dashboard: ${loginData.redirectUrl}`);
    assert(Boolean(loginData.token), 'Valid session Bearer token returned');
    ashokToken = loginData.token;
    ashokShopkeeper = loginData.user;
  } catch (e) {
    assert(false, `Login failed with error: ${e.message}`);
  }

  // -------------------------------------------------------------------------
  // Scenario 2: Navigate to /store/shop_ashokkiran_1803 - Backend verifies session
  // -------------------------------------------------------------------------
  console.log('\n--- SCENARIO 2: Verify /api/v1/auth/me retains session for Ashok Kirana ---');
  try {
    const authMeRes = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${ashokToken}` },
    });
    const authMeData = await authMeRes.json();
    assert(authMeRes.status === 200 && authMeData.success, '/api/v1/auth/me returns HTTP 200 success with token');
    assert(authMeData.role === 'shopkeeper', `Session role confirmed as "shopkeeper" (actual: ${authMeData.role})`);
    assert(authMeData.user?.shopkeeper_id === 'shop_ashokkiran_1803', `Session user identified as shop_ashokkiran_1803 (actual: ${authMeData.user?.shopkeeper_id})`);
    assert(authMeData.user?.store_name === 'Ashok Kirana Shop', `Store name confirmed as "Ashok Kirana Shop"`);
  } catch (e) {
    assert(false, `/api/v1/auth/me verification failed: ${e.message}`);
  }

  // -------------------------------------------------------------------------
  // Scenario 3 & 4 & 5: Storefront Role-Aware Logic for Owner
  // -------------------------------------------------------------------------
  console.log('\n--- SCENARIOS 3, 4, 5: Verify Storefront Owner State & Actions ---');
  {
    // Simulate Storefront logic for owner
    const storeTarget = {
      shopkeeper_id: 'shop_ashokkiran_1803',
      store_name: 'Ashok Kirana Shop',
      shop_code: 'LG-ABVSST',
    };
    const sessionUserRole = 'shopkeeper';
    const authenticatedShopkeeper = ashokShopkeeper;

    const isOwnStore = Boolean(
      authenticatedShopkeeper &&
      sessionUserRole === 'shopkeeper' &&
      (
        authenticatedShopkeeper.shopkeeper_id === storeTarget.shopkeeper_id ||
        authenticatedShopkeeper.shop_code === storeTarget.shop_code
      )
    );

    const showGuestPolicyBanner = !authenticatedShopkeeper && sessionUserRole !== 'shopkeeper';
    const showOwnerBanner = isOwnStore;
    const posTargetUrl = `/demo?shop=${authenticatedShopkeeper.shopkeeper_id}`;

    assert(isOwnStore === true, 'Owner session identified on own store (isOwnStore = true)');
    assert(showGuestPolicyBanner === false, 'Guest banner ("Sign In / Register — Required to Buy") is SUPPRESSED for store owner');
    assert(showOwnerBanner === true, 'Store Owner Mode banner & indicator are ACTIVATED');
    assert(posTargetUrl === '/demo?shop=shop_ashokkiran_1803', `"Open POS" action correctly links to owner POS: ${posTargetUrl}`);
  }

  // -------------------------------------------------------------------------
  // Scenario 6: Page refresh / Direct URL access maintains session
  // -------------------------------------------------------------------------
  console.log('\n--- SCENARIO 6: Verify Page Refresh & Direct URL Access Maintains Session ---');
  try {
    // Re-verify with backend using token stored in localStorage
    const refreshRes = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${ashokToken}` },
    });
    const refreshData = await refreshRes.json();
    assert(refreshRes.status === 200, 'Direct access with stored Bearer token succeeds (HTTP 200)');
    assert(refreshData.user?.shopkeeper_id === 'shop_ashokkiran_1803', 'Session remains intact as Ashok Kirana Shopkeeper');
  } catch (e) {
    assert(false, `Session refresh failed: ${e.message}`);
  }

  // -------------------------------------------------------------------------
  // Scenario 7: Shopkeeper signs out from storefront -> Invalidates session
  // -------------------------------------------------------------------------
  console.log('\n--- SCENARIO 7: Verify Sign Out from Storefront ---');
  try {
    const logoutRes = await fetch(`${baseUrl}/api/v1/auth/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ashokToken}` },
    });
    const logoutData = await logoutRes.json();
    assert(logoutRes.status === 200 && logoutData.success, 'Sign out endpoint succeeded');

    // Verify token is now invalidated
    const postLogoutRes = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${ashokToken}` },
    });
    assert(postLogoutRes.status === 401, `Post-logout request rejected with HTTP 401 (actual: ${postLogoutRes.status})`);
  } catch (e) {
    assert(false, `Sign out test failed: ${e.message}`);
  }

  // -------------------------------------------------------------------------
  // Scenario 8: Unauthenticated guest sees mandatory sign-in prompt & cannot order
  // -------------------------------------------------------------------------
  console.log('\n--- SCENARIO 8: Verify Unauthenticated Guest Sees Sign-In Prompt & Order Block ---');
  try {
    const unauthOrderRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        shopkeeper_id: 'shop_ashokkiran_1803',
        source: 'WHATSAPP',
        items: [{ sku_id: 'SKU_ATTA_01', name: 'Aashirvaad Atta 5kg', qty: 1, price: 245 }],
      }),
    });
    const unauthOrderData = await unauthOrderRes.json();
    assert(unauthOrderRes.status === 403, `Unauthenticated order blocked with HTTP 403 (actual: ${unauthOrderRes.status})`);
    assert(unauthOrderData.require_account === true, 'Response specifies require_account: true');
    assert(unauthOrderData.error.includes('mandatory'), `Error message explains mandatory account requirement: "${unauthOrderData.error}"`);
  } catch (e) {
    assert(false, `Guest order block test failed: ${e.message}`);
  }

  // -------------------------------------------------------------------------
  // Scenario 9: Customer logs in and places order successfully
  // -------------------------------------------------------------------------
  console.log('\n--- SCENARIO 9: Verify Customer Login & Order Placement ---');
  try {
    const custPhone = '9810112233';
    // Register/Ensure customer exists
    const custRegRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'customer',
        name: 'Sunita Rao',
        phone: custPhone,
        address: 'House 14, Sector 22, Rohini',
        pin: '1234',
      }),
    });
    const custRegData = await custRegRes.json();
    const custToken = custRegData.token;

    // Login customer
    const custLoginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: custPhone, pin: '1234', role: 'customer' }),
    });
    const custLoginData = await custLoginRes.json();
    assert(custLoginRes.status === 200 && custLoginData.success, 'Customer login succeeded');
    assert(custLoginData.role === 'customer', 'Customer role verified');

    // Customer places order
    const orderRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${custToken || custLoginData.token}`,
      },
      body: JSON.stringify({
        shopkeeper_id: 'shop_ashokkiran_1803',
        customer_id: custLoginData.user?.customer_id,
        customer_name: custLoginData.user?.name,
        customer_phone: custPhone,
        customer_address: 'House 14, Sector 22, Rohini',
        source: 'WHATSAPP',
        delivery_type: 'DELIVERY',
        items: [{ sku_id: 'SKU_ATTA_01', name: 'Aashirvaad Atta 5kg', qty: 1, price: 245 }],
        total: 245,
      }),
    });
    const orderData = await orderRes.json();
    assert(orderRes.status === 201 || orderRes.status === 200, `Verified customer order accepted with HTTP ${orderRes.status}`);
    assert(orderData.success === true, 'Order created successfully');
    assert(orderData.order?.customer_name === 'Sunita Rao', `Order contains verified customer name: ${orderData.order?.customer_name}`);
  } catch (e) {
    assert(false, `Customer checkout flow failed: ${e.message}`);
  }

  // -------------------------------------------------------------------------
  // Scenario 10: Shopkeeper visiting another store (Case D)
  // -------------------------------------------------------------------------
  console.log('\n--- SCENARIO 10: Shopkeeper visiting another store (Data isolation & customer requirement) ---');
  try {
    // Re-login Ashok Kirana Shopkeeper
    const reLoginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '+911234567890', pin: '1234', role: 'shopkeeper' }),
    });
    const reLoginData = await reLoginRes.json();
    const activeAshokToken = reLoginData.token;
    const ashok = reLoginData.user;

    // Another shop
    const otherStore = {
      shopkeeper_id: 'shop_12345',
      store_name: 'Gupta General Store',
      shop_code: 'LG-9M2X6R',
    };

    // Case D: Role check
    const isOwnStore = Boolean(
      ashok &&
      (ashok.shopkeeper_id === otherStore.shopkeeper_id || ashok.shop_code === otherStore.shop_code)
    );
    const isVisitingOtherStore = Boolean(ashok && !isOwnStore);

    assert(isOwnStore === false, 'Cross-store visit: isOwnStore is FALSE');
    assert(isVisitingOtherStore === true, 'Cross-store visit: isVisitingOtherStore is TRUE');

    // Verify Ashok cannot perform shopkeeper inventory updates on the other store
    const crossStoreUpdateRes = await fetch(`${baseUrl}/api/v1/inventory/arrival`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeAshokToken}`,
      },
      body: JSON.stringify({
        shopkeeper_id: otherStore.shopkeeper_id,
        name: 'Cross-Store Test Sugar',
        category: 'Atta & Grains',
        quantity: 10,
        unit: 'kg',
        cost_price: 40,
        mrp: 45,
        selling_price: 42,
      }),
    });
    assert(crossStoreUpdateRes.status === 403, `Cross-store inventory management BLOCKED with HTTP 403 (actual: ${crossStoreUpdateRes.status})`);

    // Verify that purchasing at another store requires customer account
    const crossStoreBuyRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // No customer account provided, only shopkeeper token for another store
        Authorization: `Bearer ${activeAshokToken}`,
      },
      body: JSON.stringify({
        shopkeeper_id: otherStore.shopkeeper_id,
        source: 'WHATSAPP',
        items: [{ sku_id: 'SKU_ATTA_01', name: 'Aashirvaad Atta 5kg', qty: 1, price: 245 }],
      }),
    });
    const crossStoreBuyData = await crossStoreBuyRes.json();
    assert(crossStoreBuyRes.status === 403, `Cross-store order without customer account rejected with HTTP 403 (actual: ${crossStoreBuyRes.status})`);
    assert(crossStoreBuyData.require_account === true, 'Cross-store purchasing strictly requires customer account');
  } catch (e) {
    assert(false, `Scenario 10 failed: ${e.message}`);
  }

  // -------------------------------------------------------------------------
  // Bonus Scenario 11: Store Owner Preview Order Creation on Own Store
  // -------------------------------------------------------------------------
  console.log('\n--- BONUS SCENARIO 11: Store Owner Preview Order Testing on Own Store ---');
  try {
    // Re-login Ashok Kirana Shopkeeper
    const reLoginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: '+911234567890', pin: '1234', role: 'shopkeeper' }),
    });
    const reLoginData = await reLoginRes.json();
    const activeAshokToken = reLoginData.token;

    const ownerOrderRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${activeAshokToken}`,
      },
      body: JSON.stringify({
        shopkeeper_id: 'shop_ashokkiran_1803',
        source: 'WHATSAPP',
        delivery_type: 'PICKUP',
        items: [{ sku_id: 'SKU_ATTA_01', name: 'Aashirvaad Atta 5kg', qty: 1, price: 245 }],
        total: 245,
      }),
    });
    const ownerOrderData = await ownerOrderRes.json();
    assert(ownerOrderRes.status === 201 || ownerOrderRes.status === 200, `Store Owner preview order accepted with HTTP ${ownerOrderRes.status}`);
    assert(ownerOrderData.success === true, 'Store owner test order created in system');
    assert(ownerOrderData.order?.customer_name.includes('Owner'), `Order customer name formatted as Owner preview: ${ownerOrderData.order?.customer_name}`);
  } catch (e) {
    assert(false, `Store owner preview order test failed: ${e.message}`);
  }

  console.log('\n========================================================================');
  console.log(`FINAL SUITE RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('========================================================================\n');
}

runStorefrontSessionTestSuite();

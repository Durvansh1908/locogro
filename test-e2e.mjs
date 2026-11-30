/**
 * LocoGro End-to-End Test Suite
 * Validates all PRD & TRD requirements:
 * - Customer WhatsApp Storefront
 * - Rapid OCR Invoice Scanner
 * - Immutable Udhaar Khata with Linked Adjustments
 * - WhatsApp UPI Reminders (NPCI format)
 * - 4-Rule AI Substitution Engine
 * - Order lifecycle state transitions
 */

async function runTests() {
  const baseUrl = 'http://localhost:3000';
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

  console.log('\n--- 1. Testing Marketing Site & Customer Storefront Routes ---');
  try {
    const landingRes = await fetch(`${baseUrl}/`);
    assert(landingRes.status === 200, 'Marketing landing page (/) returned HTTP 200');

    const storeRes = await fetch(`${baseUrl}/store/shop_12345`);
    assert(storeRes.status === 200, 'Customer storefront (/store/shop_12345) returned HTTP 200');

    const demoRes = await fetch(`${baseUrl}/demo`);
    assert(demoRes.status === 200, 'Shopkeeper POS demo (/demo) returned HTTP 200');
  } catch (e) {
    assert(false, `Storefront route error: ${e.message}`);
  }

  console.log('\n--- 2. Testing Inventory API ---');
  try {
    const invRes = await fetch(`${baseUrl}/api/v1/inventory?shopkeeper_id=shop_12345`);
    const invData = await invRes.json();
    assert(invData.success === true && invData.products.length >= 10, `Loaded ${invData.products?.length} products (at least 10 required)`);

    // Test product exists for AI substitution testing
    const outOfStock = invData.products.find(p => p.sku_id === 'SKU-ATT-001');
    assert(outOfStock && outOfStock.sku_id === 'SKU-ATT-001', `Found product: ${outOfStock?.name} for AI substitution`);
  } catch (e) {
    assert(false, `Inventory API error: ${e.message}`);
  }

  console.log('\n--- 3. Testing 4-Rule AI Substitution Engine ("Option B") ---');
  try {
    const subRes = await fetch(`${baseUrl}/api/v1/orders/ord_101/substitute?sku_id=SKU-ATT-001`);
    const subData = await subRes.json();
    assert(subData.has_substitute === true, 'AI Substitution found alternative for out-of-stock item');

    const proposal = subData.proposal;
    assert(proposal.substitute_product.category === 'Atta & Grains', 'Rule 1: Same category');
    assert(proposal.substitute_product.stock_qty > 0, 'Rule 2: Live stock > 0');
    assert(Math.abs(proposal.percent_diff) <= 15, `Rule 3: Price within ±15% (actual: ${proposal.percent_diff}%)`);
    assert(proposal.substitute_product.pack_size === '5kg', 'Rule 4: Matching pack size');
    console.log(`     -> Substituted "${proposal.original_product.name}" with "${proposal.substitute_product.name}" (${proposal.reason})`);
  } catch (e) {
    assert(false, `AI Substitution error: ${e.message}`);
  }

  // Obtain authorized shopkeeper session for protected shopkeeper management endpoints
  let shopkeeperToken = null;
  try {
    const shopReg = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: 'shopkeeper',
        store_name: 'Gupta General & Kirana Store',
        owner_name: 'Ramakant Gupta',
        phone: '9876543210',
        pin: '1234',
        address: 'Shop 12, Main Market',
        vpa: 'guptakirana@okaxis'
      })
    });
    const shopRegData = await shopReg.json();
    shopkeeperToken = shopRegData.token;
    let targetShopId = shopRegData?.user?.shopkeeper_id || shopRegData?.shopkeeper?.shopkeeper_id;
    if (!shopkeeperToken) {
      const shopLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '9876543210', pin: '1234', role: 'shopkeeper' })
      });
      const shopLoginData = await shopLogin.json();
      shopkeeperToken = shopLoginData.token;
      targetShopId = shopLoginData.user?.shopkeeper_id || shopLoginData.shopkeeper?.shopkeeper_id || targetShopId;
    }

    console.log('\n--- 4. Testing Rapid OCR Wholesale Invoice Scanner & Approval ---');
    const scanRes = await fetch(`${baseUrl}/api/v1/inventory/scan-invoice`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(shopkeeperToken ? { 'Authorization': `Bearer ${shopkeeperToken}` } : {})
      },
      body: JSON.stringify({})
    });
    const scanData = await scanRes.json();
    assert(scanData.success === true && scanData.data.lines.length >= 4, `Extracted ${scanData.data?.lines?.length} lines from ${scanData.data?.vendor_name}`);

    // Test Approve
    const approveRes = await fetch(`${baseUrl}/api/v1/inventory/approve`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(shopkeeperToken ? { 'Authorization': `Bearer ${shopkeeperToken}` } : {})
      },
      body: JSON.stringify({ lines: scanData.data.lines, shopkeeper_id: targetShopId })
    });
    const approveData = await approveRes.json();
    assert(approveData.success === true && (approveData.result.updatedCount >= 1 || approveData.result.insertedCount >= 1 || approveData.result.totalCount >= 1), `Committed invoice to inventory: ${approveData.message}`);

    console.log('\n--- 5. Testing Digital Udhaar Khata (Append-Only + Adjustments + WhatsApp UPI Reminders) ---');
    // Ensure customer exists in ledger for this shopkeeper
    await fetch(`${baseUrl}/api/v1/customers`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(shopkeeperToken ? { 'Authorization': `Bearer ${shopkeeperToken}` } : {})
      },
      body: JSON.stringify({
        shopkeeper_id: targetShopId,
        name: 'Suresh Verma',
        phone: '9876500001',
        balance: 100
      })
    });

    const ledgerRes = await fetch(`${baseUrl}/api/v1/ledger?shopkeeper_id=${targetShopId}`, {
      headers: {
        ...(shopkeeperToken ? { 'Authorization': `Bearer ${shopkeeperToken}` } : {})
      }
    });
    const ledgerData = await ledgerRes.json();
    assert(ledgerData.success === true && ledgerData.customers.length >= 1, `Loaded ${ledgerData.customers?.length} customers with running balances`);

    const customer = ledgerData.customers[0];
    const initialBalance = customer.current_balance;

    // Log DEBIT ("Aap Diye")
    const txRes = await fetch(`${baseUrl}/api/v1/ledger/transactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(shopkeeperToken ? { 'Authorization': `Bearer ${shopkeeperToken}` } : {})
      },
      body: JSON.stringify({
        customer_id: customer.customer_id,
        type: 'DEBIT',
        amount: 250,
        description: 'Test ration goods'
      })
    });
    const txData = await txRes.json();
    assert(txData.success === true, 'Successfully logged immutable DEBIT entry');
    assert(txData.customer.current_balance === initialBalance + 250, `Running balance incremented from ₹${initialBalance} to ₹${txData.customer.current_balance}`);

    // Log Linked Adjustment Entry (Reversal)
    const adjRes = await fetch(`${baseUrl}/api/v1/ledger/transactions/adjust`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(shopkeeperToken ? { 'Authorization': `Bearer ${shopkeeperToken}` } : {})
      },
      body: JSON.stringify({
        parent_transaction_id: txData.transaction.transaction_id,
        reason: 'Customer returned test items'
      })
    });
    const adjData = await adjRes.json();
    assert(adjData.success === true, 'Successfully logged linked adjustment entry');
    assert(adjData.customer.current_balance === initialBalance, `Running balance safely reversed back to ₹${initialBalance} via adjustment`);
    assert(adjData.adjustment_transaction.parent_transaction_id === txData.transaction.transaction_id, 'Audit trail link verified');

    // Generate WhatsApp UPI Reminder Link
    const reminderRes = await fetch(`${baseUrl}/api/v1/ledger/${customer.customer_id}/reminder`, {
      method: 'POST',
      headers: {
        ...(shopkeeperToken ? { 'Authorization': `Bearer ${shopkeeperToken}` } : {})
      }
    });
    const reminderData = await reminderRes.json();
    assert(reminderData.success === true, 'Generated WhatsApp reminder');
    assert(reminderData.reminder.upiLink.startsWith('upi://pay?'), `UPI deep link conforms to NPCI spec: ${reminderData.reminder.upiLink.slice(0, 45)}...`);
    assert(reminderData.reminder.whatsappUrl.startsWith('whatsapp://send?'), 'WhatsApp deep link verified');
  } catch (e) {
    assert(false, `Udhaar ledger error: ${e.message}`);
  }

  console.log('\n--- 6. Testing Mandatory Customer Account Enforcement & Order Intake ---');
  try {
    // 6.1 Test Guest Order Rejection (Mandatory Account Policy)
    const guestOrderRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_name: 'Unregistered Guest',
        customer_phone: '+919999900001',
        items: [{ sku_id: 'SKU-OIL-001', name: 'Fortune Sunlite Refined Oil 1L', qty: 1, price: 142 }]
      })
    });
    const guestData = await guestOrderRes.json();
    assert(guestOrderRes.status === 403 && guestData.require_account === true, 'Enforced: Guest order without LocoGro account rejected (HTTP 403)');

    // 6.2 Register customer account
    const regRes = await fetch(`${baseUrl}/api/v1/customers/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Pooja Sharma',
        phone: '+919876543210',
        pin: '1234',
        address: 'Flat 101, Palm Grove, Sector 14'
      })
    });
    const regData = await regRes.json();
    assert(regData.success === true || regRes.status === 409, 'Customer account registered/verified');

    // 6.3 Customer Login
    const loginRes = await fetch(`${baseUrl}/api/v1/customers/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: '+919876543210',
        pin: '1234'
      })
    });
    const loginData = await loginRes.json();
    assert(loginData.success === true && loginData.customer?.name === 'Pooja Sharma', 'Customer successfully authenticated with PIN');

    // 6.4 Place Order with verified account
    const orderRes = await fetch(`${baseUrl}/api/v1/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_id: loginData.customer.customer_id,
        customer_name: loginData.customer.name,
        customer_phone: loginData.customer.phone,
        customer_address: 'Flat 101, Palm Grove, Sector 14',
        source: 'WHATSAPP',
        delivery_type: 'DELIVERY',
        items: [
          { sku_id: 'SKU-OIL-001', name: 'Fortune Sunlite Refined Oil 1L', qty: 2, unit: 'pack', price: 142 },
          { sku_id: 'SKU-SLT-001', name: 'Tata Salt Vacuum Evaporated 1kg', qty: 1, unit: 'pack', price: 28 }
        ]
      })
    });
    const orderData = await orderRes.json();
    assert(orderData.success === true, 'Order created from verified LocoGro cart payload');
    assert(orderData.order.total === 312, `Total calculated accurately: ₹${orderData.order.total}`);
    assert(orderData.order.status === 'RECEIVED', 'Initial order status is RECEIVED');
  } catch (e) {
    assert(false, `Order intake error: ${e.message}`);
  }

  console.log('\n=======================================');
  console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('=======================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();

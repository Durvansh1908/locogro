/**
 * LocoGro MERN Express Backend Test Suite
 * Validates all Express + Mongoose routes:
 * - Inventory & Wholesale OCR Scanner
 * - 4-Rule AI Substitution Engine
 * - Digital Udhaar Khata (Append-only + Linked Adjustments)
 * - NPCI UPI WhatsApp Reminders
 * - WhatsApp Web Storefront Order Intake
 */

async function runTests() {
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

  console.log('\n--- 1. Testing Express Server Health & Root ---');
  try {
    const res = await fetch(`${baseUrl}/`);
    const data = await res.json();
    assert(res.status === 200 && data.status === 'online', `Express server online: ${data.app}`);
  } catch (e) {
    assert(false, `Server health check failed: ${e.message}`);
  }

  console.log('\n--- 2. Testing MERN Inventory API ---');
  try {
    const res = await fetch(`${baseUrl}/api/v1/inventory`);
    const data = await res.json();
    assert(data.success === true && data.products.length >= 10, `Loaded ${data.products?.length} products from inventory`);

    const outOfStock = data.products.find(p => p.stock_qty <= 0);
    assert(outOfStock && outOfStock.sku_id === 'SKU-ATT-001', `Found out-of-stock product for AI substitution: ${outOfStock?.name}`);
  } catch (e) {
    assert(false, `Inventory API error: ${e.message}`);
  }

  console.log('\n--- 3. Testing 4-Rule AI Substitution Engine ---');
  try {
    const res = await fetch(`${baseUrl}/api/v1/orders/ord_101/substitute?sku_id=SKU-ATT-001`);
    const data = await res.json();
    assert(data.has_substitute === true, 'AI Substitution found eligible replacement product');

    const proposal = data.proposal;
    assert(proposal.substitute_product.category === 'Atta & Grains', 'Rule 1: Same category (Atta & Grains)');
    assert(proposal.substitute_product.stock_qty > 0, 'Rule 2: Live stock > 0');
    assert(Math.abs(proposal.percent_diff) <= 15, `Rule 3: Price within ±15% (actual: ${proposal.percent_diff}%)`);
    assert(proposal.substitute_product.pack_size === '5kg', 'Rule 4: Matching pack size (5kg)');
    console.log(`     -> Substitute: "${proposal.substitute_product.name}" (${proposal.reason})`);
  } catch (e) {
    assert(false, `AI substitution error: ${e.message}`);
  }

  console.log('\n--- 4. Testing Rapid OCR Wholesale Invoice Scanner & Batch Approval ---');
  try {
    const scanRes = await fetch(`${baseUrl}/api/v1/inventory/scan-invoice`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    const scanData = await scanRes.json();
    assert(scanData.success === true && scanData.data.lines.length >= 4, `Extracted ${scanData.data?.lines?.length} lines from invoice`);

    const approveRes = await fetch(`${baseUrl}/api/v1/inventory/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lines: scanData.data.lines })
    });
    const approveData = await approveRes.json();
    assert(approveData.success === true && approveData.result.updatedCount >= 1, `Committed invoice to inventory: ${approveData.message}`);
  } catch (e) {
    assert(false, `OCR invoice error: ${e.message}`);
  }

  console.log('\n--- 5. Testing Digital Udhaar Khata (Append-Only + Adjustments + UPI Reminders) ---');
  try {
    const ledgerRes = await fetch(`${baseUrl}/api/v1/ledger`);
    const ledgerData = await ledgerRes.json();
    assert(ledgerData.success === true && ledgerData.customers.length >= 5, `Loaded ${ledgerData.customers?.length} customers with running balances`);

    const customer = ledgerData.customers[0];
    const initialBalance = customer.current_balance;

    // Log DEBIT
    const txRes = await fetch(`${baseUrl}/api/v1/ledger/transactions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer_id: customer.customer_id,
        type: 'DEBIT',
        amount: 250,
        description: 'Test ration goods'
      })
    });
    const txData = await txRes.json();
    assert(txData.success === true, 'Successfully logged immutable DEBIT transaction');
    assert(txData.customer.current_balance === initialBalance + 250, `Running balance updated from ₹${initialBalance} to ₹${txData.customer.current_balance}`);

    // Log Linked Adjustment
    const adjRes = await fetch(`${baseUrl}/api/v1/ledger/transactions/adjust`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        parent_transaction_id: txData.transaction.transaction_id,
        reason: 'Customer returned test items'
      })
    });
    const adjData = await adjRes.json();
    assert(adjData.success === true, 'Successfully logged linked audit adjustment');
    assert(adjData.customer.current_balance === initialBalance, `Running balance reversed back to ₹${initialBalance}`);
    assert(adjData.adjustment_transaction.parent_transaction_id === txData.transaction.transaction_id, 'Audit trail link verified');

    // Generate WhatsApp UPI Reminder
    const reminderRes = await fetch(`${baseUrl}/api/v1/ledger/${customer.customer_id}/reminder`, {
      method: 'POST'
    });
    const reminderData = await reminderRes.json();
    assert(reminderData.success === true, 'Generated WhatsApp UPI reminder payload');
    assert(reminderData.reminder.upiLink.startsWith('upi://pay?'), `Conforms to NPCI standard: ${reminderData.reminder.upiLink.slice(0, 45)}...`);
    assert(reminderData.reminder.whatsappUrl.startsWith('whatsapp://send?'), 'WhatsApp deep link verified');
  } catch (e) {
    assert(false, `Ledger error: ${e.message}`);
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

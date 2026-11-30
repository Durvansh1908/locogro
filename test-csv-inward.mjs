import assert from 'assert';

const baseUrl = 'http://localhost:5000';
const clientUrl = 'http://localhost:3000';

async function runCsvInwardTest() {
  console.log('--- Testing CSV Inward & Catalog Replacement End-to-End ---');

  const testCsvContent = `Product Name,Category,Quantity,Unit,Pack Size,Cost Price,MRP,Selling Price,Batch No,Expiry Date
Dabur 100% Pure Honey 500g,Spices & Essentials,25,pack,500g,180,230,215,BAT-HON-001,2028-02-15
Parle-G Gold Glucose Biscuits 1kg,Packaged Snacks,40,pack,1kg,85,110,102,BAT-PRL-002,2027-06-20
Brooke Bond Taj Mahal Tea 250g,Beverages,30,pack,250g,140,185,170,BAT-TAJ-003,2027-11-10`;

  // 1. Test scanning/parsing raw CSV via backend
  console.log('1. Testing /api/v1/inventory/scan-invoice with raw CSV text...');
  const scanRes = await fetch(`${baseUrl}/api/v1/inventory/scan-invoice`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-role': 'shopkeeper' },
    body: JSON.stringify({
      csvText: testCsvContent,
      customName: 'my_kirana_stock.csv'
    })
  });
  const scanData = await scanRes.json();
  assert(scanData.success === true, 'Scan invoice succeeded');
  assert(scanData.lines.length === 3, 'Extracted exactly 3 products from CSV');
  console.log(`   ✅ Extracted ${scanData.lines.length} products:`, scanData.lines.map(l => l.name));

  // 2. Test approving with replace: true (exclusive catalog mode)
  console.log('2. Testing /api/v1/inventory/approve with replace: true...');
  const approveRes = await fetch(`${baseUrl}/api/v1/inventory/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-role': 'shopkeeper' },
    body: JSON.stringify({
      lines: scanData.lines,
      shopkeeper_id: 'shop_12345',
      replace: true,
      vendor_name: 'CSV Catalog (my_kirana_stock.csv)'
    })
  });
  const approveData = await approveRes.json();
  assert(approveData.success === true, 'Approve succeeded');
  assert(approveData.products.length === 3, `Expected 3 products in live catalog, got ${approveData.products.length}`);
  console.log(`   ✅ Live catalog now has strictly ${approveData.products.length} products`);

  // 3. Test querying inventory via Storefront API endpoint
  console.log('3. Testing /api/v1/inventory?shopkeeper_id=shop_12345 (used by Customer Storefront)...');
  const storeRes = await fetch(`${baseUrl}/api/v1/inventory?shopkeeper_id=shop_12345`);
  const storeData = await storeRes.json();
  assert(storeData.success === true, 'Storefront inventory fetch succeeded');
  assert(storeData.products.length === 3, `Storefront has exactly 3 products: got ${storeData.products.length}`);

  const productNames = storeData.products.map(p => p.name);
  assert(productNames.includes('Dabur 100% Pure Honey 500g'), 'Contains Dabur Honey');
  assert(productNames.includes('Parle-G Gold Glucose Biscuits 1kg'), 'Contains Parle-G Gold');
  assert(productNames.includes('Brooke Bond Taj Mahal Tea 250g'), 'Contains Taj Mahal Tea');
  console.log('   ✅ Storefront only shows products from CSV:', productNames);

  // 4. Test dedicated /api/v1/inventory/upload-csv endpoint
  console.log('4. Testing dedicated /api/v1/inventory/upload-csv endpoint...');
  const uploadRes = await fetch(`${baseUrl}/api/v1/inventory/upload-csv`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-role': 'shopkeeper' },
    body: JSON.stringify({
      csv_text: testCsvContent,
      shopkeeper_id: 'shop_12345',
      replace: true
    })
  });
  const uploadData = await uploadRes.json();
  assert(uploadData.success === true, 'Upload CSV succeeded');
  assert(uploadData.products.length === 3, 'Returned 3 products');
  console.log('   ✅ /upload-csv successfully parsed and replaced catalog');

  console.log('\n🎉 ALL CSV INWARD TESTS PASSED PERFECTLY!');
}

runCsvInwardTest().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});

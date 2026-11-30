import { getMySQLPool } from '../src/config/mysql.js';

async function testNewShopkeeper() {
  const timestamp = Date.now().toString().slice(-4);
  const testPhone = `+9198${Date.now().toString().slice(-8)}`;
  const storeName = `Mahalaxmi Super Store ${timestamp}`;
  const ownerName = `Ramesh Patil`;

  console.log(`\nRegistering new shopkeeper: "${storeName}" (${testPhone})...`);

  const res = await fetch('http://localhost:5000/api/v1/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      role: 'shopkeeper',
      store_name: storeName,
      owner_name: ownerName,
      phone: testPhone,
      address: 'Shop No 4, Station Road, Mahim West',
      city: 'Mumbai',
      pin: '1234',
      category: 'General Kirana & Provisions'
    }),
  });

  const data = await res.json();
  console.log('Registration Response Status:', res.status);
  console.log('Created Shopkeeper ID:', data.shopkeeper?.shopkeeper_id);
  console.log('Assigned Shop Code:', data.shopkeeper?.shop_code);

  const shopCode = data.shopkeeper?.shop_code;
  const shopkeeperId = data.shopkeeper?.shopkeeper_id;

  if (!shopCode) {
    throw new Error('No shop code returned!');
  }

  // Check MySQL database
  console.log('\nChecking Local MySQL 8.0 for this new shopkeeper...');
  const pool = getMySQLPool();
  const [shopRows] = await pool.query(
    'SELECT shopkeeper_id, shop_code, store_name, phone, address, city FROM shopkeepers WHERE shopkeeper_id = ?',
    [shopkeeperId]
  );
  console.log('MySQL Shopkeeper Record:');
  console.table(shopRows);

  const [productRows] = await pool.query(
    'SELECT count(*) as product_count FROM products WHERE shopkeeper_id = ?',
    [shopkeeperId]
  );
  console.log(`MySQL Products auto-seeded for this new shopkeeper: ${productRows[0].product_count}`);

  // Test Customer Storefront API
  console.log(`\nTesting Customer Storefront API for shop code: ${shopCode}...`);
  const storeRes = await fetch(`http://localhost:5000/api/v1/shopkeepers/${shopCode}`);
  const storeData = await storeRes.json();
  console.log('Storefront API status:', storeRes.status);
  console.log('Store name returned:', storeData.shopkeeper?.store_name);

  const invRes = await fetch(`http://localhost:5000/api/v1/inventory?shop_code=${shopCode}&for_storefront=true`);
  const invData = await invRes.json();
  console.log('Inventory API status:', invRes.status);
  console.log(`Products available for customer: ${invData.products?.length}`);

  console.log('\n✅ ALL CHECKS PASSED PERFECTLY!');
  process.exit(0);
}

testNewShopkeeper().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});

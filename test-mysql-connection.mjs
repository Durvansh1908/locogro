import { testMySQLConnection, getMySQLPool } from './server/src/config/mysql.js';

async function main() {
  console.log('--- Testing MySQL Server 8.0 Live Connection ---');
  const ok = await testMySQLConnection();
  if (ok) {
    const pool = getMySQLPool();
    const [tables] = await pool.query('SHOW TABLES');
    console.log('Tables in locogro database:');
    tables.forEach(t => console.log('  -', Object.values(t)[0]));

    const [shopkeepers] = await pool.query('SELECT shopkeeper_id, store_name, shop_code, owner_name FROM shopkeepers');
    console.log('\nShopkeepers registered in MySQL:');
    shopkeepers.forEach(s => console.log(`  - [${s.shop_code}] ${s.store_name} (Owner: ${s.owner_name})`));

    const [products] = await pool.query('SELECT sku_id, name, selling_price, stock_qty, expiry_status FROM products LIMIT 5');
    console.log('\nSample Products in MySQL:');
    products.forEach(p => console.log(`  - ${p.name} | ₹${p.selling_price} | Stock: ${p.stock_qty} | Status: ${p.expiry_status}`));

    console.log('\n🎉 MySQL Live Verification Complete!');
    process.exit(0);
  } else {
    console.error('❌ Failed to connect to MySQL.');
    process.exit(1);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

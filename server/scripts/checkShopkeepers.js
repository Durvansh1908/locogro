import { getMySQLPool } from '../src/config/mysql.js';

async function main() {
  const pool = getMySQLPool();
  const [rows] = await pool.query('SELECT shopkeeper_id, shop_code, store_name, phone, role FROM shopkeepers ORDER BY id DESC LIMIT 5');
  console.log('Latest 5 MySQL shopkeepers:');
  console.table(rows);
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

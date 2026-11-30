import mongoose from './server/node_modules/mongoose/index.js';
import dotenv from './server/node_modules/dotenv/lib/main.js';
import dns from 'dns';
import path from 'path';

try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {}

dotenv.config({ path: path.resolve('./server/.env') });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/locogro';

async function checkDatabase() {
  console.log('='.repeat(65));
  console.log('  🍃 LocoGro MongoDB Live Data Inspector');
  console.log('='.repeat(65));
  console.log(`Connecting to: ${MONGODB_URI}...`);

  try {
    await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    console.log(`✅ Connected successfully to MongoDB database: "${mongoose.connection.name}"\n`);

    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();

    if (collections.length === 0) {
      console.log('⚠️  No collections found in this database yet.');
      await mongoose.disconnect();
      return;
    }

    console.log(`Found ${collections.length} collections:\n`);

    for (const col of collections) {
      const name = col.name;
      const count = await db.collection(name).countDocuments();
      console.log(`📁 Collection: [${name}] -> ${count} documents`);

      if (name === 'products') {
        const products = await db.collection('products')
          .find({})
          .sort({ expiry_date: 1 })
          .limit(8)
          .toArray();

        console.log(`   Sample Products (Sorted in Ascending Expiry Order):`);
        products.forEach((p, idx) => {
          const exp = p.expiry_date ? p.expiry_date.toString().slice(0, 10) : 'N/A';
          const src = p.source || 'MANUAL';
          console.log(`    ${idx + 1}. [${src}] ${p.name.padEnd(35)} | Stock: ${String(p.stock_qty).padEnd(4)} ${p.unit.padEnd(4)} | Expiry: ${exp} | ₹${p.selling_price}`);
        });
        if (count > 8) console.log(`       ... and ${count - 8} more products`);
        console.log('');
      } else if (name === 'shopkeepers') {
        const shops = await db.collection('shopkeepers').find({}).sort({ createdAt: -1, _id: -1 }).toArray();
        console.log(`   All Registered Shops in MongoDB (${shops.length} total):`);
        shops.forEach((s, idx) => {
          const dateStr = s.createdAt ? new Date(s.createdAt).toLocaleString() : 'SEED';
          console.log(`    ${idx + 1}. Store: "${s.store_name}"`);
          console.log(`       Owner: ${s.owner_name} | Phone: ${s.phone}`);
          console.log(`       Shop Code: ${s.shop_code} | ID: ${s.shopkeeper_id}`);
          console.log(`       Registered At: ${dateStr}`);
        });
        console.log('');
      } else if (name === 'customers') {
        const custs = await db.collection('customers').find({}).sort({ createdAt: -1, last_updated: -1 }).toArray();
        custs.forEach((c, idx) => {
          const isNew = c.createdAt ? `[NEW - ${new Date(c.createdAt).toLocaleDateString()}]` : '[SEED]';
          console.log(`    ${idx + 1}. ${isNew} ${c.name.padEnd(20)} | Phone: ${c.phone.padEnd(14)} | Address: ${c.address || 'N/A'}`);
        });
        console.log('');
      } else if (name === 'orders') {
        const orders = await db.collection('orders').find({}).limit(3).toArray();
        orders.forEach((o, idx) => {
          console.log(`    ${idx + 1}. Order: #${o.order_id} | Status: ${o.status} | Total: ₹${o.total ?? o.total_amount ?? 0}`);
        });
        console.log('');
      }
    }

    console.log('='.repeat(65));
    console.log('✅ Real MongoDB storage is verified and active!');
    console.log('='.repeat(65));
  } catch (err) {
    console.error('❌ MongoDB Connection Error:', err.message);
  } finally {
    await mongoose.disconnect();
  }
}

checkDatabase();

import dns from 'dns';
import mongoose from '../server/node_modules/mongoose/index.js';

dns.setServers(['8.8.8.8', '1.1.1.1']);

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://siddhilingayat95_db_user:j4rY93arGUCIwOud@cluster0.dofv1mn.mongodb.net/mernapp?retryWrites=true&w=majority&appName=Cluster0';

async function main() {
  await mongoose.connect(MONGODB_URI);
  const res = await mongoose.connection.db.collection('products').updateOne(
    { sku_id: 'SKU-ATT-001', shopkeeper_id: 'shop_12345' },
    { $set: { stock_qty: 0 } }
  );
  console.log('Reset SKU-ATT-001 result:', res);
  await mongoose.disconnect();
}

main().catch(console.error);

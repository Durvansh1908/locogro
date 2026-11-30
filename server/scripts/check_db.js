import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const uri = process.env.MONGO_URI || 'mongodb+srv://dpatil0799:VjC91d29e3D1oM0q@locogrocluster.c0waz.mongodb.net/mernapp?retryWrites=true&w=majority&appName=LocogroCluster';

async function main() {
  await mongoose.connect(uri);
  const Shopkeeper = mongoose.connection.collection('shopkeepers');
  const Product = mongoose.connection.collection('products');
  const shops = await Shopkeeper.find({}).toArray();
  console.log('SHOPS COUNT:', shops.length);
  for (const s of shops) {
    const count = await Product.countDocuments({ shopkeeper_id: s.shopkeeper_id });
    console.log(`SHOP: id=${s.shopkeeper_id}, code=${s.shop_code}, name="${s.store_name}", products=${count}`);
  }
  const totalP = await Product.countDocuments({});
  console.log('TOTAL PRODUCTS IN DB:', totalP);
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import dns from 'dns';
import path from 'path';

try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {}

dotenv.config({ path: path.resolve('./.env') });

const MONGODB_URI = process.env.MONGODB_URI;

async function run() {
  console.log('Connecting to MongoDB Atlas at:', MONGODB_URI);
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
  console.log('Connected to MongoDB Atlas');

  const db = mongoose.connection.db;
  const shopkeepersCol = db.collection('shopkeepers');
  const productsCol = db.collection('products');

  const allShops = await shopkeepersCol.find().toArray();
  console.log('All Shopkeepers:');
  allShops.forEach(s => {
    console.log(`- ID: ${s.shopkeeper_id}, Name: ${s.store_name}, Phone: ${s.phone}, Owner: ${s.owner_name}`);
  });

  const allProducts = await productsCol.find().toArray();
  console.log(`\nTotal Products: ${allProducts.length}`);
  const prodsByShop = {};
  allProducts.forEach(p => {
    prodsByShop[p.shopkeeper_id] = (prodsByShop[p.shopkeeper_id] || 0) + 1;
  });
  console.log('Products by shopkeeper_id:', prodsByShop);

  // Check Ashok Dugdhalay shops
  const ashokShops = allShops.filter(s =>
    (s.store_name && s.store_name.toLowerCase().includes('ashok')) ||
    (s.phone && s.phone.includes('8591609843'))
  );

  console.log(`\nFound ${ashokShops.length} records for Ashok:`);
  ashokShops.forEach(s => console.log(JSON.stringify(s)));

  if (ashokShops.length > 1) {
    // Keep the one with products, or the primary one
    const primaryShop = ashokShops.find(s => prodsByShop[s.shopkeeper_id] > 0) || ashokShops[0];
    const targetShopId = primaryShop.shopkeeper_id;
    console.log(`\nConsolidating Ashok records to primary ID: ${targetShopId}`);

    for (const shop of ashokShops) {
      if (shop._id.toString() !== primaryShop._id.toString()) {
        console.log(`Reassigning any products from ${shop.shopkeeper_id} to ${targetShopId}`);
        await productsCol.updateMany({ shopkeeper_id: shop.shopkeeper_id }, { $set: { shopkeeper_id: targetShopId } });
        console.log(`Deleting duplicate shop record: ${shop.shopkeeper_id} (${shop._id})`);
        await shopkeepersCol.deleteOne({ _id: shop._id });
      }
    }

    // Ensure store_name is "Ashok Dughdhalay" or matches consistently
    await shopkeepersCol.updateOne(
      { _id: primaryShop._id },
      {
        $set: {
          store_name: 'Ashok Dughdhalay',
          owner_name: 'Ashok Dughdhalay',
          phone: '+918591609843',
          pin: '1234',
          role: 'shopkeeper',
        }
      }
    );
    console.log('Updated primary Ashok Dughdhalay record.');
  } else if (ashokShops.length === 1) {
    const primaryShop = ashokShops[0];
    await shopkeepersCol.updateOne(
      { _id: primaryShop._id },
      {
        $set: {
          store_name: 'Ashok Dughdhalay',
          owner_name: 'Ashok Dughdhalay',
          phone: '+918591609843',
          pin: '1234',
          role: 'shopkeeper',
        }
      }
    );
    console.log('Updated single Ashok Dughdhalay record.');
  }

  const remainingShops = await shopkeepersCol.find().toArray();
  console.log('\nRemaining Shopkeepers after consolidation:');
  remainingShops.forEach(s => {
    console.log(`- ID: ${s.shopkeeper_id}, Name: ${s.store_name}, Phone: ${s.phone}, Owner: ${s.owner_name}`);
  });

  const updatedProducts = await productsCol.find().toArray();
  const updatedProdsByShop = {};
  updatedProducts.forEach(p => {
    updatedProdsByShop[p.shopkeeper_id] = (updatedProdsByShop[p.shopkeeper_id] || 0) + 1;
  });
  console.log('\nProducts by shopkeeper_id after consolidation:', updatedProdsByShop);

  await mongoose.disconnect();
  console.log('Done!');
}

run().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});

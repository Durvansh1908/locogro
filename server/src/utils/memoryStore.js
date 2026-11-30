import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const seedPath = path.resolve(__dirname, '../../../shared/seed-data.json');

function loadSeedData() {
  try {
    const raw = fs.readFileSync(seedPath, 'utf-8');
    return JSON.parse(raw);
  } catch (e) {
    return {
      shopkeeper: {
        shopkeeper_id: 'shop_12345',
        store_name: 'Gupta General & Kirana Store',
        owner_name: 'Radheshyam Gupta',
        phone: '+918692939033',
        vpa: 'guptakirana@okaxis',
        address: 'Shop 4, Main Market, Sector 14, Gurugram, Haryana',
      },
      products: [],
      customers: [],
      orders: [],
      udhaar_transactions: [],
    };
  }
}

const seedData = loadSeedData();

export const memoryStore = {
  shopkeeper: JSON.parse(JSON.stringify(seedData.shopkeeper)),
  products: JSON.parse(JSON.stringify(seedData.products || [])),
  customers: JSON.parse(JSON.stringify(seedData.customers || [])),
  orders: JSON.parse(JSON.stringify(seedData.orders || [])),
  transactions: JSON.parse(JSON.stringify(seedData.udhaar_transactions || [])),
};

export function resetMemoryStore() {
  const fresh = loadSeedData();
  memoryStore.shopkeeper = JSON.parse(JSON.stringify(fresh.shopkeeper));
  memoryStore.products = JSON.parse(JSON.stringify(fresh.products || []));
  memoryStore.customers = JSON.parse(JSON.stringify(fresh.customers || []));
  memoryStore.orders = JSON.parse(JSON.stringify(fresh.orders || []));
  memoryStore.transactions = JSON.parse(JSON.stringify(fresh.udhaar_transactions || []));
}

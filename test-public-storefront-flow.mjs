import assert from 'assert';
import fs from 'fs';

function parseEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const content = fs.readFileSync(filePath, 'utf-8');
  const env = {};
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx !== -1) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      env[key] = val;
    }
  }
  return env;
}

const clientEnv = parseEnvFile('client/.env.local');
const rootEnv = parseEnvFile('.env');
const CONFIGURED_APP_URL = process.env.NEXT_PUBLIC_APP_URL || clientEnv.NEXT_PUBLIC_APP_URL || rootEnv.NEXT_PUBLIC_APP_URL || 'http://192.168.1.5:3000';
const API_BASE = 'http://localhost:5000/api/v1';
const NEXT_DEV_LOCAL = 'http://localhost:3000';

console.log('========================================================================');
console.log('🧪 VERIFYING PUBLIC STOREFRONT, DYNAMIC URLS & MOBILE QR ACCESSIBILITY');
console.log('========================================================================\n');
console.log(`Configured Public App URL: ${CONFIGURED_APP_URL}`);

async function runVerification() {
  let passed = 0;
  let failed = 0;

  function test(desc, fn) {
    try {
      fn();
      console.log(`  ✅ PASS: ${desc}`);
      passed++;
    } catch (e) {
      console.error(`  ❌ FAIL: ${desc} -> ${e.message}`);
      failed++;
    }
  }

  // 1. Verify configured public domain / LAN IP in client/.env.local
  test('NEXT_PUBLIC_APP_URL is properly configured and does not assume localhost', () => {
    assert(CONFIGURED_APP_URL, 'CONFIGURED_APP_URL must be defined');
    assert(!CONFIGURED_APP_URL.includes('localhost'), 'Configured public URL should not be hardcoded to localhost');
    assert(CONFIGURED_APP_URL.startsWith('http://') || CONFIGURED_APP_URL.startsWith('https://'), 'URL must include valid protocol');
  });

  // 2. Fetch Shop Details by public Shop Code
  console.log('\n--- 1. Testing Shop Code Resolution & Public Profile ---');
  const shopCode = 'LG-9M2X6R';
  const shopRes = await fetch(`${API_BASE}/shopkeeper/${shopCode}`);
  const shopData = await shopRes.json();

  test('Shopkeeper resolved by public shop code LG-9M2X6R', () => {
    assert.strictEqual(shopRes.status, 200);
    assert.strictEqual(shopData.success, true);
    assert.strictEqual(shopData.shopkeeper.shop_code, shopCode);
    assert(shopData.shopkeeper.store_name, 'Store name must be present');
    assert(shopData.shopkeeper.phone, 'Phone must be present');
    console.log(`     -> Store: "${shopData.shopkeeper.store_name}" | Phone: ${shopData.shopkeeper.phone}`);
  });

  test('Sensitive shop credentials (auth_token, pin, password) are strictly omitted from public profile', () => {
    assert.strictEqual(shopData.shopkeeper.auth_token, undefined, 'auth_token must NOT be exposed');
    assert.strictEqual(shopData.shopkeeper.pin, undefined, 'pin must NOT be exposed');
    assert.strictEqual(shopData.shopkeeper.password, undefined, 'password must NOT be exposed');
  });

  // 3. Test QR Generation Endpoint
  console.log('\n--- 2. Testing Dynamic Storefront URL & QR Generation ---');
  const qrRes = await fetch(`${API_BASE}/shopkeeper/${shopCode}/qr`);
  const qrData = await qrRes.json();

  test('QR endpoint generates dynamic storefront URL pointing to configured base URL', () => {
    assert.strictEqual(qrRes.status, 200);
    assert.strictEqual(qrData.success, true);
    const expectedUrl = `${CONFIGURED_APP_URL}/store/${shopCode}`;
    assert.strictEqual(qrData.store_url, expectedUrl, `Expected store_url "${expectedUrl}", got "${qrData.store_url}"`);
    console.log(`     -> Target Storefront URL: ${qrData.store_url}`);
  });

  test('QR code image payload contains valid high-resolution PNG data URL and SVG', () => {
    assert(qrData.qr_data_url && qrData.qr_data_url.startsWith('data:image/png;base64,'), 'Invalid PNG data URL');
    assert(qrData.qr_svg && qrData.qr_svg.includes('<svg'), 'Invalid SVG string');
    console.log(`     -> Generated QR PNG Base64 (${qrData.qr_data_url.length} chars) & SVG`);
  });

  // 4. Test Live Inventory by Shop Code
  console.log('\n--- 3. Testing Public Inventory Endpoint by Shop Code ---');
  const invRes = await fetch(`${API_BASE}/inventory?shopkeeper_id=${shopCode}`);
  const invData = await invRes.json();

  test('Public inventory endpoint loads products by shop code with sanitized store details', () => {
    assert.strictEqual(invRes.status, 200);
    assert.strictEqual(invData.success, true);
    assert(Array.isArray(invData.products) && invData.products.length > 0, 'Products array must not be empty');
    assert(invData.shopkeeper, 'Shopkeeper details must be returned');
    assert.strictEqual(invData.shopkeeper.auth_token, undefined, 'auth_token must NOT be in inventory response');
    assert.strictEqual(invData.shopkeeper.pin, undefined, 'pin must NOT be in inventory response');
    console.log(`     -> Live Products Available: ${invData.products.length} SKUs`);
  });

  // 5. Test Invalid Shop Code Handling
  console.log('\n--- 4. Testing Invalid Shop Code Error Handling ---');
  const badCodeRes = await fetch(`${API_BASE}/shopkeeper/LG-INVALID999`);
  const badCodeData = await badCodeRes.json();

  test('Invalid shop code returns clean 404 status with friendly error message', () => {
    assert.strictEqual(badCodeRes.status, 404);
    assert.strictEqual(badCodeData.success, false);
    assert(badCodeData.error && badCodeData.error.includes('not found'), 'Expected not found error message');
    console.log(`     -> Rejection message: "${badCodeData.error}"`);
  });

  // 6. Test Public Next.js Storefront Route Accessibility
  console.log('\n--- 5. Testing Next.js Route Accessibility (/store/[shopCode]) ---');
  const localPageRes = await fetch(`${NEXT_DEV_LOCAL}/store/${shopCode}`);
  test('Storefront route renders successfully via localhost (HTTP 200)', () => {
    assert.strictEqual(localPageRes.status, 200);
  });

  const lanPageRes = await fetch(`${CONFIGURED_APP_URL}/store/${shopCode}`);
  test(`Storefront route renders successfully via LAN IP interface (${CONFIGURED_APP_URL}/store/${shopCode}) (HTTP 200)`, () => {
    assert.strictEqual(lanPageRes.status, 200);
  });

  console.log('\n========================================================================');
  console.log(`SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('========================================================================');

  if (failed > 0) process.exit(1);
}

runVerification().catch((err) => {
  console.error('\n❌ Verification failed with unhandled error:', err);
  process.exit(1);
});

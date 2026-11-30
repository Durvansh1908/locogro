async function test() {
  const [r1, r2, r3, r4, r5, r6] = await Promise.all([
    fetch('http://localhost:3001'),
    fetch('http://192.168.0.102:3001'),
    fetch('http://192.168.0.102:3001/locogro-logo.jpg'),
    fetch('http://localhost:5000/api/v1/shopkeeper/LG-YLRYX7/qr'),
    fetch('http://localhost:3001/store/LG-YLRYX7'),
    fetch('http://localhost:3001/demo'),
  ]);

  console.log('Landing Page (/) Status:', r1.status);
  console.log('LAN IP Status:', r2.status);
  console.log('Logo Image Status:', r3.status);
  console.log('QR Code API Status:', r4.status);
  console.log('Storefront (/store/LG-YLRYX7) Status:', r5.status);
  console.log('POS Counter (/demo) Status:', r6.status);
}

test().catch(console.error);

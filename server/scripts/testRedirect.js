async function testRedirect() {
  const res = await fetch('http://localhost:3001/dem', { redirect: 'manual' });
  console.log('GET /dem status:', res.status);
  console.log('Location header:', res.headers.get('location'));
}
testRedirect().catch(console.error);

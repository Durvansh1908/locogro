import puppeteer from 'puppeteer';

(async () => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900 });

  console.log('Navigating to storefront...');
  await page.goto('http://localhost:3001/store/LG-YLRYX7', { waitUntil: 'networkidle2', timeout: 30000 });

  // Look for product Add buttons
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const addBtn = buttons.find(b => b.innerText && (b.innerText.includes('Add') || b.innerText.includes('+')));
    if (addBtn) addBtn.click();
  });
  await new Promise(r => setTimeout(r, 1200));

  // Open cart drawer
  await page.evaluate(() => {
    const buttons = Array.from(document.querySelectorAll('button'));
    const cartBtn = buttons.find(b => b.innerText && (b.innerText.includes('Cart') || b.innerText.includes('₹')));
    if (cartBtn) cartBtn.click();
  });
  await new Promise(r => setTimeout(r, 1500));

  const content = await page.content();
  console.log('Has Direct UPI:', content.includes('Direct UPI'));
  console.log('Has Shopkeeper UPI ID:', content.includes('Shopkeeper UPI ID'));
  console.log('Has 0% Fee:', content.includes('0% Fee'));

  await page.screenshot({ path: 'C:/Users/durva/Documents/Codex/report_images/Storefront_Direct_UPI_Cart.png' });
  console.log('Screenshot saved to report_images/Storefront_Direct_UPI_Cart.png');

  await browser.close();
})();

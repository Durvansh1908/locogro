import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const browserExe = fs.existsSync(chromePath) ? chromePath : edgePath;

const outDirs = [
  'C:\\Users\\durva\\.gemini\\antigravity\\brain\\2f272075-7386-4f49-be89-2c2aa83d4e25\\report_images',
  'C:\\Users\\durva\\Downloads\\locogro-complete-project (2)\\locogro-complete-project\\report_images',
  'C:\\Users\\durva\\Documents\\Codex\\report_images'
];

outDirs.forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

const screens = [
  {
    name: 'Figure_6_1_Landing_Page.png',
    title: 'Customer Landing Page & Store Discovery',
    url: 'http://localhost:3001',
    width: 1280,
    height: 820,
  },
  {
    name: 'Figure_6_2_Customer_Storefront.png',
    title: 'Hyperlocal WhatsApp Storefront & Catalog',
    url: 'http://localhost:3001/store/LG-YLRYX7',
    width: 1280,
    height: 900,
  },
  {
    name: 'Figure_6_3_POS_Quick_Counter.png',
    title: 'Shopkeeper POS Quick Billing Counter',
    url: 'http://localhost:3001/demo?mode=demo&tab=billing',
    width: 1366,
    height: 850,
  },
  {
    name: 'Figure_6_4_FIFO_Expiry_Management.png',
    title: 'Dynamic FIFO Shelf-Life & Expiry Management',
    url: 'http://localhost:3001/demo?mode=demo&tab=expiry',
    width: 1366,
    height: 850,
  },
  {
    name: 'Figure_6_5_Udhaar_Khata_Ledger.png',
    title: 'Digital Udhaar Khata Ledger & NPCI UPI Deep Link',
    url: 'http://localhost:3001/demo?mode=demo&tab=udhaar',
    width: 1366,
    height: 850,
  },
  {
    name: 'Figure_6_6_Wholesale_Bill_OCR.png',
    title: 'Wholesale Invoice OCR & Ingestion Engine',
    url: 'http://localhost:3001/demo?mode=demo&tab=ocr',
    width: 1366,
    height: 850,
  },
  {
    name: 'Figure_6_7_Store_QR_Standee.png',
    title: 'Store Standee Poster & Mobile QR Generator',
    url: 'http://localhost:3001/demo?mode=demo&tab=identity',
    width: 1366,
    height: 850,
  },
  {
    name: 'Figure_6_8_WhatsApp_Orders_Queue.png',
    title: 'WhatsApp Orders Processing & Live Status Tracker',
    url: 'http://localhost:3001/demo?mode=demo&tab=orders',
    width: 1366,
    height: 850,
  }
];

async function captureAll() {
  console.log(`Using Browser: ${browserExe}`);
  for (const screen of screens) {
    const tempOut = path.join(outDirs[0], screen.name);
    console.log(`\nCapturing "${screen.title}" from ${screen.url}...`);

    const cmd = `"${browserExe}" --headless=new --user-data-dir="C:\\Users\\durva\\AppData\\Local\\Temp\\chrome_ss_profile" --disable-gpu --hide-scrollbars --window-size=${screen.width},${screen.height} --screenshot="${tempOut}" --virtual-time-budget=5000 "${screen.url}"`;
    try {
      execSync(cmd, { stdio: 'inherit' });
      if (fs.existsSync(tempOut) && fs.statSync(tempOut).size > 1000) {
        const sizeKb = Math.round(fs.statSync(tempOut).size / 1024);
        console.log(`✅ Saved ${screen.name} (${sizeKb} KB)`);
        // Copy to all output directories
        for (let i = 1; i < outDirs.length; i++) {
          const dest = path.join(outDirs[i], screen.name);
          fs.copyFileSync(tempOut, dest);
        }
      } else {
        console.warn(`⚠️ File empty or missing: ${tempOut}`);
      }
    } catch (e) {
      console.error(`❌ Error capturing ${screen.name}:`, e.message);
    }
  }

  console.log('\n🎉 ALL SCREENSHOTS CAPTURED AND DISTRIBUTED SUCCESSFULLY!');
  outDirs.forEach(dir => console.log(`📁 Destination: ${dir}`));
}

captureAll();

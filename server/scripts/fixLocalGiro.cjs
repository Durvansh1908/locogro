const fs = require('fs');

const files = [
  'C:/Users/durva/Downloads/locogro-complete-project (2)/locogro-complete-project/client/src/app/demo/page.tsx',
  'C:/Users/durva/Downloads/locogro-complete-project (2)/locogro-complete-project/client/src/app/login/page.tsx',
  'C:/Users/durva/Downloads/locogro-complete-project (2)/locogro-complete-project/client/src/app/page.tsx',
  'C:/Users/durva/Downloads/locogro-complete-project (2)/locogro-complete-project/client/src/components/ShopPosterModal.tsx',
  'C:/Users/durva/Downloads/locogro-complete-project (2)/locogro-complete-project/client/src/utils/safeApi.ts',
  'C:/Users/durva/Downloads/locogro-complete-project (2)/locogro-complete-project/client/src/utils/storeUrl.ts'
];

files.forEach(f => {
  let content = fs.readFileSync(f, 'utf8');
  const beforeCount = (content.match(/localgiro/gi) || []).length;
  if (beforeCount > 0) {
    content = content.replace(/LocalGiro/g, 'LocoGro');
    content = content.replace(/localgiro/g, 'locogro');
    content = content.replace(/LOCALGIRO/g, 'LOCOGRO');
    fs.writeFileSync(f, content, 'utf8');
    console.log(`Updated ${f}: replaced ${beforeCount} occurrences.`);
  }
});
console.log('Done!');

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
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  console.log('=== ' + f + ' ===');
  lines.forEach((l, i) => {
    if (/localgiro/i.test(l)) {
      console.log('Line ' + (i+1) + ': ' + l.trim());
    }
  });
});

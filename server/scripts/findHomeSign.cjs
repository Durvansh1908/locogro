const fs = require('fs');

const files = [
  'C:/Users/durva/Downloads/locogro-complete-project (2)/locogro-complete-project/client/src/app/page.tsx',
  'C:/Users/durva/Downloads/locogro-complete-project (2)/locogro-complete-project/client/src/app/store/[shopCode]/page.tsx',
  'C:/Users/durva/Downloads/locogro-complete-project (2)/locogro-complete-project/client/src/app/demo/page.tsx',
  'C:/Users/durva/Downloads/locogro-complete-project (2)/locogro-complete-project/client/src/app/login/page.tsx',
  'C:/Users/durva/Downloads/locogro-complete-project (2)/locogro-complete-project/client/src/components/CustomerHeaderNav.tsx'
];

files.forEach(f => {
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  lines.forEach((l, i) => {
    if (l.includes('href="/"') || l.includes("href='/'") || l.includes('Home') || l.includes('LG') || l.includes('storefront') || l.includes('Store')) {
      if (l.includes('<Link') || l.includes('<img') || l.includes('rounded-xl') || l.includes('rounded-lg')) {
        console.log(f + ':' + (i+1) + ': ' + l.trim());
      }
    }
  });
});

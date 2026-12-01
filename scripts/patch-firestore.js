import fs from 'fs';

const files = [
  'node_modules/@firebase/firestore/dist/common-DE1gv9M5.esm.js',
  'node_modules/@firebase/firestore/dist/common-DmMihXvg.cjs.js',
  'node_modules/@firebase/firestore/dist/common-_FXym2z8.rn.js',
];

for (const f of files) {
  if (fs.existsSync(f)) {
    let c = fs.readFileSync(f, 'utf8');
    if (c.includes('i.includes("database")')) {
      c = c.replaceAll('i.includes("database")', '(Boolean(i) && i.includes("database"))');
      fs.writeFileSync(f, c, 'utf8');
      console.log('Patched:', f);
    } else {
      console.log('Already safe:', f);
    }
  }
}

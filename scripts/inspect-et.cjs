const fs = require('fs');
const content = fs.readFileSync('dist/assets/index-EtylM8es.js', 'utf8');

const target = 'if(!r.includes(i))return!1';
const pos = content.indexOf(target);
if (pos !== -1) {
  console.log(content.slice(pos - 300, pos + 500));
} else {
  console.log('Not found');
}

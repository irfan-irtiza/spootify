const fs = require('fs');
const path = require('path');

let patchCount = 0;

function patchFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  let content = fs.readFileSync(filePath, 'utf8');
  const original = content;

  // 1. Any variation of [].value.includes("keyChanged")
  content = content.replace(/([a-zA-Z0-9_$[\]?.]+)\.value\.includes\((['"]keyChanged['"])\)/g, (m, p1, p2) => {
    return `${p1}?.value?.includes?.(${p2})`;
  });

  // 2. results[0]?.value.indexOf
  content = content.replace(/([a-zA-Z0-9_$[\]?.]+)\.value\.indexOf\((['"]keyChanged['"])\)/g, (m, p1, p2) => {
    return `${p1}?.value?.indexOf?.(${p2})`;
  });

  // 3. (await this._poll()).includes(
  content = content.replace(/\(await this\._poll\(\)\)\.includes\(/g, '((await this._poll()) || []).includes(');

  // 4. keys.includes(data.key) or keys.includes(t.key)
  content = content.replace(/keys\.includes\((data\.key|t\.key)\)/g, '(keys || [])?.includes?.($1)');

  // 5. consumer.filter.includes
  content = content.replace(/consumer\.filter\.includes\(/g, '(consumer?.filter || [])?.includes?.(');

  if (content !== original) {
    fs.writeFileSync(filePath, content, 'utf8');
    patchCount++;
    console.log(`Patched: ${filePath.replace(/\\/g, '/')}`);
  }
}

function walk(dir) {
  if (!fs.existsSync(dir)) return;
  for (const item of fs.readdirSync(dir)) {
    const full = path.join(dir, item);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      if (item !== '.cache' && item !== '.git') walk(full);
    } else if (item.endsWith('.js') || item.endsWith('.mjs')) {
      patchFile(full);
    }
  }
}

walk('node_modules/@firebase');
walk('node_modules/firebase');
console.log(`Firebase patch complete. Patched ${patchCount} files.`);

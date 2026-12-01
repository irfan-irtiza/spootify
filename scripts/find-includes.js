const fs = require('fs');
const path = require('path');

function searchFiles(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      if (file !== 'node_modules' && file !== '.git' && file !== 'dist') searchFiles(fullPath);
    } else if (file.endsWith('.ts') || file.endsWith('.tsx')) {
      const content = fs.readFileSync(fullPath, 'utf8');
      const lines = content.split('\n');
      lines.forEach((line, idx) => {
        const regex = /([a-zA-Z0-9_?.\[\]\(\)'"$]+)\.includes\(/g;
        let m;
        while ((m = regex.exec(line)) !== null) {
          const expr = m[1];
          if (!expr.endsWith('?') && !expr.startsWith('[') && !expr.startsWith('"') && !expr.startsWith("'")) {
            console.log(`${fullPath.replace(/\\/g, '/')}:${idx + 1} -> ${line.trim()}`);
          }
        }
      });
    }
  }
}
searchFiles('./src');

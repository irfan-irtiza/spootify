const { execSync } = require('child_process');
try {
  const content = execSync('tar -xOf public/spootify.apk assets/capacitor.config.json').toString();
  console.log('capacitor.config.json:', content);
} catch (e) {
  console.log('tar error:', e.message);
}

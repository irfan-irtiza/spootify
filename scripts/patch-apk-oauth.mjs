import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const extractDir = process.argv[2];
if (!extractDir) {
  console.error('Usage: node scripts/patch-apk-oauth.mjs <extracted-apk-dir>');
  process.exit(1);
}

const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf8').replace(/^\uFEFF/, ''));

const OLD_CLIENT_ID = '1025987687524-f4qqjc3971tm3fvpbbm2u8mgs8ei4rgm.apps.googleusercontent.com';
const NEW_CLIENT_ID = String(firebaseConfig.oAuthClientId || '').trim();

const oldBuf = Buffer.from(OLD_CLIENT_ID, 'utf8');
const newBuf = Buffer.from(NEW_CLIENT_ID, 'utf8');

if (!NEW_CLIENT_ID || oldBuf.length !== newBuf.length) {
  console.error(
    `Invalid OAuth Client ID lengths: old=${oldBuf.length}, new=${newBuf.length} (${NEW_CLIENT_ID})`
  );
  process.exit(1);
}

function adler32(buf) {
  const MOD = 65521;
  let a = 1;
  let b = 0;
  for (let i = 0; i < buf.length; i++) {
    a = (a + buf[i]) % MOD;
    b = (b + a) % MOD;
  }
  return ((b << 16) | a) >>> 0;
}

const dexFiles = fs
  .readdirSync(extractDir)
  .filter((f) => /^classes\d*\.dex$/i.test(f))
  .sort();

let totalReplacements = 0;
for (const fileName of dexFiles) {
  const dexPath = path.join(extractDir, fileName);
  const buf = fs.readFileSync(dexPath);
  let idx = buf.indexOf(oldBuf);
  if (idx === -1) continue;

  let fileCount = 0;
  while (idx !== -1) {
    newBuf.copy(buf, idx);
    fileCount++;
    totalReplacements++;
    idx = buf.indexOf(oldBuf, idx + newBuf.length);
  }

  // Recompute DEX SHA-1 signature (bytes 12..31 over bytes 32..end)
  const sha1 = crypto.createHash('sha1').update(buf.subarray(32)).digest();
  sha1.copy(buf, 12);

  // Recompute DEX Adler-32 checksum (bytes 8..11 over bytes 12..end)
  const checksum = adler32(buf.subarray(12));
  buf.writeUInt32LE(checksum, 8);

  fs.writeFileSync(dexPath, buf);
  console.log(
    `Patched ${fileName}: replaced ${fileCount} OAuth Client ID(s) with ${NEW_CLIENT_ID} (checksum=0x${checksum.toString(16)})`
  );
}

const verifyFoundNew = dexFiles.some((fileName) =>
  fs.readFileSync(path.join(extractDir, fileName)).includes(newBuf)
);
if (!verifyFoundNew) {
  console.error('Expected OAuth Client ID not found in any DEX file after patching.');
  process.exit(1);
}
console.log(`APK DEX OAuth patch complete (${totalReplacements} replacement(s)).`);

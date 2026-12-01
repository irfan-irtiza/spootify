import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const [extractDir, outZipPath] = process.argv.slice(2);
if (!extractDir || !outZipPath) {
  console.error('Usage: node scripts/pack-apk-zip.mjs <extractDir> <outZipPath>');
  process.exit(1);
}

// Precompute CRC32 table
const crcTable = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[i] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function walkFiles(dir, root) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, root));
    } else if (entry.isFile()) {
      const rel = path.relative(root, full).replace(/\\/g, '/');
      results.push({ full, rel });
    }
  }
  return results;
}

const files = walkFiles(extractDir, extractDir);
const outFd = fs.openSync(outZipPath, 'w');
const centralHeaders = [];
let offset = 0;

for (const { full, rel } of files) {
  const raw = fs.readFileSync(full);
  const crc = crc32(raw);
  const lower = rel.toLowerCase();

  // Android 11+ (targetSdk >= 30) REQUIRES resources.arsc and .so libs to be STORED (method 0, uncompressed)!
  const mustStore =
    lower === 'resources.arsc' ||
    lower.endsWith('.so') ||
    lower.endsWith('.png') ||
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg') ||
    lower.endsWith('.webp') ||
    lower.endsWith('.ogg') ||
    lower.endsWith('.mp3') ||
    lower.endsWith('.mp4');

  let method = 0; // STORED
  let payload = raw;
  if (!mustStore && raw.length > 64) {
    const deflated = zlib.deflateRawSync(raw, { level: 9 });
    if (deflated.length < raw.length) {
      method = 8; // DEFLATE
      payload = deflated;
    }
  }

  const nameBuf = Buffer.from(rel, 'utf8');

  // Local file header (30 bytes + name)
  const lfh = Buffer.alloc(30);
  lfh.writeUInt32LE(0x04034b50, 0); // signature
  lfh.writeUInt16LE(20, 4); // version needed
  lfh.writeUInt16LE(0x0800, 6); // UTF-8 flag
  lfh.writeUInt16LE(method, 8); // compression method (0 = STORED, 8 = DEFLATE)
  lfh.writeUInt16LE(0, 10); // mod time
  lfh.writeUInt16LE(0x5421, 12); // mod date
  lfh.writeUInt32LE(crc, 14);
  lfh.writeUInt32LE(payload.length, 18);
  lfh.writeUInt32LE(raw.length, 22);
  lfh.writeUInt16LE(nameBuf.length, 26);
  lfh.writeUInt16LE(0, 28); // extra len

  fs.writeSync(outFd, lfh);
  fs.writeSync(outFd, nameBuf);
  fs.writeSync(outFd, payload);

  // Central directory header (46 bytes + name)
  const cdh = Buffer.alloc(46);
  cdh.writeUInt32LE(0x02014b50, 0);
  cdh.writeUInt16LE(20, 4); // version made by
  cdh.writeUInt16LE(20, 6); // version needed
  cdh.writeUInt16LE(0x0800, 8); // UTF-8 flag
  cdh.writeUInt16LE(method, 10);
  cdh.writeUInt16LE(0, 12);
  cdh.writeUInt16LE(0x5421, 14);
  cdh.writeUInt32LE(crc, 16);
  cdh.writeUInt32LE(payload.length, 20);
  cdh.writeUInt32LE(raw.length, 24);
  cdh.writeUInt16LE(nameBuf.length, 28);
  cdh.writeUInt16LE(0, 30);
  cdh.writeUInt16LE(0, 32);
  cdh.writeUInt16LE(0, 34);
  cdh.writeUInt16LE(0, 36);
  cdh.writeUInt32LE(0, 38);
  cdh.writeUInt32LE(offset, 42);

  centralHeaders.push(Buffer.concat([cdh, nameBuf]));
  offset += lfh.length + nameBuf.length + payload.length;
}

const cdStart = offset;
let cdSize = 0;
for (const h of centralHeaders) {
  fs.writeSync(outFd, h);
  cdSize += h.length;
}

// End of Central Directory (22 bytes)
const eocd = Buffer.alloc(22);
eocd.writeUInt32LE(0x06054b50, 0);
eocd.writeUInt16LE(0, 4);
eocd.writeUInt16LE(0, 6);
eocd.writeUInt16LE(files.length, 8);
eocd.writeUInt16LE(files.length, 10);
eocd.writeUInt32LE(cdSize, 12);
eocd.writeUInt32LE(cdStart, 16);
eocd.writeUInt16LE(0, 20);
fs.writeSync(outFd, eocd);
fs.closeSync(outFd);

console.log(`Packed ${files.length} files into ${outZipPath} (resources.arsc STORED uncompressed)`);

const fs = require('fs');

const content = fs.readFileSync('src/data/world-artists.ts', 'utf8');

const artistBlocks = content.split(/\{\s*["']?id["']?:\s*['"]/g).slice(1);
console.log('Total artist blocks:', artistBlocks.length);

let genericCount = 0;
let validCount = 0;

artistBlocks.forEach((b, idx) => {
  const nameMatch = b.match(/["']?name["']?:\s*['"]([^'"]+)['"]/);
  const imgMatch = b.match(/["']?imageUrl["']?:\s*['"]([^'"]+)['"]/);
  const songMatches = [...b.matchAll(/["']?coverUrl["']?:\s*['"]([^'"]+)['"]/g)];

  const name = nameMatch ? nameMatch[1] : `Unknown #${idx}`;
  const img = imgMatch ? imgMatch[1] : 'NONE';
  
  const isGenericImg = img.includes('images.unsplash.com') || img === 'NONE';
  if (isGenericImg) {
    genericCount++;
    console.log(`[GENERIC] Artist: ${name} -> ${img}`);
  } else {
    validCount++;
    console.log(`[VALID] Artist: ${name} -> ${img.slice(0, 80)}`);
  }

  let songGenerics = 0;
  songMatches.forEach(sm => {
    if (sm[1].includes('images.unsplash.com')) songGenerics++;
  });
  if (songGenerics > 0) {
    console.log(`   -> ${name} has ${songGenerics} generic song covers!`);
  }
});

console.log(`Summary: ${validCount} valid covers, ${genericCount} generic covers.`);

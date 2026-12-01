import { WORLD_ARTISTS } from '../src/data/world-artists';

console.log('Total artists in WORLD_ARTISTS:', WORLD_ARTISTS.length);
let totalSongs = 0;
let genericSongCovers = 0;
let missingArtistImg = 0;

for (const a of WORLD_ARTISTS) {
  if (!a.imageUrl || a.imageUrl.includes('unsplash.com')) {
    console.log(`[ARTIST GENERIC/MISSING] ${a.name}: ${a.imageUrl}`);
    missingArtistImg++;
  }
  for (const s of a.songs) {
    totalSongs++;
    if (!s.coverUrl || s.coverUrl.includes('unsplash.com')) {
      console.log(`[SONG GENERIC/MISSING] ${a.name} - ${s.title}: ${s.coverUrl}`);
      genericSongCovers++;
    }
  }
}

console.log(`Total artists: ${WORLD_ARTISTS.length}`);
console.log(`Total songs: ${totalSongs}`);
console.log(`Generic artist images: ${missingArtistImg}`);
console.log(`Generic song covers: ${genericSongCovers}`);

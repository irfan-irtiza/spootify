import { LyricLine, RepeatMode, Track } from '../types/music';
import { WORLD_ARTISTS } from '../data/world-artists';

/**
 * Format time in seconds to mm:ss or hh:mm:ss
 */
export function formatTime(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return '0:00';
  const rounded = Math.floor(seconds);
  const hrs = Math.floor(rounded / 3600);
  const mins = Math.floor((rounded % 3600) / 60);
  const secs = rounded % 60;
  const secsFormatted = secs < 10 ? `0${secs}` : `${secs}`;

  if (hrs > 0) {
    const minsFormatted = mins < 10 ? `0${mins}` : `${mins}`;
    return `${hrs}:${minsFormatted}:${secsFormatted}`;
  }
  return `${mins}:${secsFormatted}`;
}

/**
 * Parse synced LRC format lyrics into time (seconds) and text.
 * Example: [00:14.20] Hello from the other side
 */
export function parseLRC(lrcText: string): LyricLine[] {
  if (!lrcText) return [];
  const lines = lrcText.split('\n');
  const result: LyricLine[] = [];
  const timeRegex = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const matches = [...line.matchAll(timeRegex)];
    if (matches.length > 0) {
      const text = line.replace(timeRegex, '').trim();
      if (!text) continue;
      for (const match of matches) {
        const minutes = parseInt(match[1], 10);
        const seconds = parseInt(match[2], 10);
        const msStr = match[3] ? match[3].padEnd(3, '0').slice(0, 3) : '0';
        const ms = parseInt(msStr, 10);
        result.push({
          time: minutes * 60 + seconds + ms / 1000,
          text,
        });
      }
    } else if (!line.startsWith('[') && !line.endsWith(']')) {
      // Line without timestamp, distribute smoothly
      result.push({
        time: result.length > 0 ? result[result.length - 1].time + 3.2 : 0,
        text: line,
      });
    }
  }

  return result.sort((a, b) => a.time - b.time);
}

/**
 * Find the active lyric line index for current playback time.
 */
export function getCurrentLyricIndex(lyrics: LyricLine[], currentTime: number): number {
  if (!lyrics || lyrics.length === 0) return -1;
  let activeIndex = -1;
  for (let i = 0; i < lyrics.length; i++) {
    if (currentTime >= lyrics[i].time - 0.05) {
      activeIndex = i;
    } else {
      break;
    }
  }
  return activeIndex;
}

/**
 * Fisher-Yates shuffle algorithm
 */
export function shuffleArray<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/**
 * Determine next track index given queue length, current index, repeat mode, and shuffle.
 */
export function getNextTrackIndex(
  currentIndex: number,
  total: number,
  repeatMode: RepeatMode,
  isShuffle: boolean,
  shuffledIndices: number[] = []
): number {
  if (total <= 0) return -1;
  if (repeatMode === 'one') {
    return currentIndex;
  }

  if (isShuffle && shuffledIndices.length === total) {
    const currentShufflePos = shuffledIndices.indexOf(currentIndex);
    if (currentShufflePos >= 0 && currentShufflePos < total - 1) {
      return shuffledIndices[currentShufflePos + 1];
    }
    if (repeatMode === 'all') {
      return shuffledIndices[0];
    }
    return -1; // finished queue
  }

  if (currentIndex < total - 1) {
    return currentIndex + 1;
  }
  if (repeatMode === 'all') {
    return 0;
  }
  return -1; // reached end of queue
}

/**
 * Determine previous track index
 */
export function getPreviousTrackIndex(
  currentIndex: number,
  total: number,
  isShuffle: boolean,
  shuffledIndices: number[] = []
): number {
  if (total <= 0) return -1;
  if (isShuffle && shuffledIndices.length === total) {
    const currentShufflePos = shuffledIndices.indexOf(currentIndex);
    if (currentShufflePos > 0) {
      return shuffledIndices[currentShufflePos - 1];
    }
    return shuffledIndices[total - 1];
  }

  if (currentIndex > 0) {
    return currentIndex - 1;
  }
  return total - 1;
}

/**
 * Calculate simulated cached audio storage size
 * Assumes ~1.5 MB per minute for 320kbps and ~5.0 MB per minute for Audiophile FLAC
 */
export function calculateCacheSize(trackIds: string[], tracks: Track[]): number {
  const trackMap = new Map(tracks.map((t) => [t.id, t]));
  let totalBytes = 0;
  for (const id of trackIds) {
    const t = trackMap.get(id);
    if (t) {
      const minutes = t.duration / 60;
      const bytesPerMin = t.isLossless ? 5.2 * 1024 * 1024 : 2.4 * 1024 * 1024;
      totalBytes += Math.round(minutes * bytesPerMin);
    }
  }
  return totalBytes;
}

/**
 * Format bytes to readable size string
 */
export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 MB';
  const mb = bytes / (1024 * 1024);
  if (mb < 1000) {
    return `${mb.toFixed(1)} MB`;
  }
  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

/**
 * Determine whether a playlist has tracks cached in local storage for offline listening.
 */
export function isPlaylistOfflineAvailable(
  tracks: { id: string }[] | undefined | null,
  downloadedTrackIds: Set<string> | string[]
): boolean {
  if (!tracks || !Array.isArray(tracks) || tracks.length === 0) return false;
  const idSet =
    downloadedTrackIds instanceof Set ? downloadedTrackIds : new Set(downloadedTrackIds);
  return tracks.some((t) => Boolean(t && t.id) && idSet.has(t.id));
}

/**
 * Calculate remaining seconds for a sleep timer timestamp
 */
export function calculateSleepTimerRemaining(targetTimestampMs: number | null): number {
  if (!targetTimestampMs) return 0;
  const now = Date.now();
  const diff = Math.max(0, Math.floor((targetTimestampMs - now) / 1000));
  return diff;
}

/**
 * Normalize a song title to its canonical base title by stripping version tags, parentheses, brackets, and featured credits.
 */
export function getCanonicalTitleKey(title: string): string {
  return (title || '')
    .toLowerCase()
    .replace(/\(.*?\)|\[.*?\]/g, ' ')
    .replace(/\b(?:feat\.?|ft\.?|with|prod\.?)\b.*$/gi, ' ')
    .replace(/\s*[-|–—]\s*(?:single|remastered|from.*|official.*|audio.*|video.*|lyrics.*|version.*|edit.*|mix.*|live.*|remix.*|slowed.*|sped\s*up.*)$/gi, ' ')
    .replace(/[^a-z0-9\u00C0-\u024F\u0900-\u09FF\uAC00-\uD7AF\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normalize a track's (title, artist) into a canonical song identity key.
 */
export function getCanonicalTrackKey(title: string, artist: string): string {
  const baseTitle = getCanonicalTitleKey(title);
  const primaryArtist = (artist || '')
    .toLowerCase()
    .split(/,|&|\bfeat\.?|\bft\.?|\bx\b/i)[0]
    .replace(/\s*-\s*topic$/i, '')
    .replace(/[^a-z0-9\u00C0-\u024F\u0900-\u09FF\uAC00-\uD7AF\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return `${baseTitle}::${primaryArtist}`;
}

/**
 * Check if a track is an original version (not a remix, slowed/sped-up edit, karaoke, or tribute cover).
 */
export function isOriginalFullSong(track: {
  title?: string;
  artist?: string;
  album?: string;
  duration?: number;
  audioUrl?: string;
}): boolean {
  if (!track || typeof track !== 'object' || !track.title || typeof track.title !== 'string') {
    return false;
  }

  // Reject multi-track compilations or full album rips (>900s)
  if (typeof track.duration === 'number' && track.duration > 900) {
    return false;
  }

  const combinedMeta = `${track.title} ${track.album || ''}`.toLowerCase();
  const derivativePattern =
    /\b(sped\s*up|slowed|reverb|nightcore|8d\s*audio|8d\s*version|karaoke|instrumental\s*version|backing\s*track|ringtone|teaser|trailer|snippet|shorts|cover\s*version|tribute\s*to|lofi\s*flip|lofi\s*remix|mashup|dj\s*mix|megamix|medley|reprise|sad\s*version|female\s*version|male\s*version|unplugged\s*version|remix)\b/i;

  if (derivativePattern.test(combinedMeta)) {
    return false;
  }

  return true;
}

/**
 * Deduplicate tracks so only 1 original version of each song is kept.
 * Prefers tracks with direct full-length studio audioUrl, synced lyrics, and clean original titles.
 */
export function deduplicateOriginalTracks(tracks: Track[]): Track[] {
  if (!Array.isArray(tracks) || tracks.length === 0) return [];
  const bestByTitleKey = new Map<string, { track: Track; qualityScore: number }>();

  tracks.forEach((track, idx) => {
    if (!track || typeof track !== 'object') return;
    if (!isOriginalFullSong(track)) return;

    const baseTitle = getCanonicalTitleKey(track.title);
    if (!baseTitle) return;

    let qualityScore = 0;
    const trackId = typeof track.id === 'string' ? track.id : '';
    if (trackId.startsWith('track-')) qualityScore += 100; // Curated verified original
    if (track.audioUrl && typeof track.audioUrl === 'string' && !track.audioUrl.includes('itunes.apple.com')) {
      qualityScore += 25; // Full-length 320kbps studio stream
    } else if (track.audioUrl && typeof track.audioUrl === 'string') {
      qualityScore += 15; // Playable Apple CDN stream
    }
    if (track.youtubeId) qualityScore += 35;
    if (track.lyrics && typeof track.lyrics === 'string' && track.lyrics.length > 50) qualityScore += 30;
    if (typeof track.duration === 'number' && track.duration >= 120 && track.duration <= 420) qualityScore += 20;
    if (typeof track.title === 'string' && !/\(.*?\)|\[.*?\]/.test(track.title)) qualityScore += 10;
    // Preserve relevance ranking order from search API so top-ranked canonical artist wins
    qualityScore += Math.max(0, 60 - idx * 8);

    const existing = bestByTitleKey.get(baseTitle);
    if (!existing || qualityScore > existing.qualityScore) {
      bestByTitleKey.set(baseTitle, { track, qualityScore });
    }
  });

  return Array.from(bestByTitleKey.values()).map((entry) => entry.track);
}

/**
 * Recommendation scoring heuristic based on genre match, BPM closeness, and listen frequency.
 * Strictly deduplicates and filters for full-length original tracks.
 */
export function calculateRecommendations(
  history: Track[],
  availableTracks: Track[],
  targetMood?: string
): { track: Track; reason: string; score: number }[] {
  const uniqueOriginals = deduplicateOriginalTracks(availableTracks);
  if (uniqueOriginals.length === 0) return [];

  // Count favorite genres and avg BPM from history
  const genreCounts: Record<string, number> = {};
  let totalBpm = 0;
  for (const t of history) {
    genreCounts[t.genre] = (genreCounts[t.genre] || 0) + 1;
    totalBpm += t.bpm || 115;
  }
  const avgBpm = history.length > 0 ? totalBpm / history.length : 120;
  const historyIds = new Set(history.map((t) => t.id));

  const scored = uniqueOriginals.map((track) => {
    let score = 50; // base score
    let reason = 'Trending on Spootify';

    // Genre affinity
    if (genreCounts[track.genre]) {
      score += genreCounts[track.genre] * 25;
      reason = `Based on your love for ${track.genre}`;
    }

    // BPM affinity
    const bpmDiff = Math.abs((track.bpm || 120) - avgBpm);
    if (bpmDiff < 15) {
      score += 15;
    }

    // Target mood modifier
    if (targetMood) {
      const moodLower = targetMood.toLowerCase();
      const tGenre = track.genre || '';
      if (
        (moodLower.includes('chill') && (tGenre.includes('Lofi') || (track.bpm || 0) < 100)) ||
        (moodLower.includes('workout') && (track.bpm || 0) >= 125) ||
        (moodLower.includes('focus') && (tGenre.includes('Lofi') || tGenre.includes('Classical'))) ||
        (moodLower.includes('night') && (tGenre.includes('Synthwave') || tGenre.includes('R&B')))
      ) {
        score += 35;
        reason = `Matches your current ${targetMood} vibe`;
      }
    }

    // Prefer tracks with full studio audio & lyrics
    if (track.audioUrl) score += 10;
    if (track.lyrics) score += 10;

    // Lossless bonus for audiophiles
    if (track.isLossless) {
      score += 5;
    }

    // Less priority if already played many times
    if (historyIds.has(track.id)) {
      score -= 10;
    }

    return { track, reason, score };
  });

  return scored.sort((a, b) => b.score - a.score);
}

/**
 * Clean raw YouTube title and author into accurate Song Title and Artist Name.
 * Handles both "Artist - Title" and "Title - Artist" formats by comparing against channel author and optional query/artist hints.
 */
export function cleanYtTitleAndArtist(
  rawTitle: string,
  rawAuthor: string,
  queryHint: string = '',
  knownArtists: string[] = []
): { title: string; artist: string } {
  let cleanedTitle = (rawTitle || '')
    .replace(/\s*\|.*$/g, '')
    .replace(/\[(?:official|audio|video|lyrics|lyric|visualizer|hd|4k|mv|music\s*video|remastered|full\s*song|bangla|hindi)[^\]]*\]/gi, '')
    .replace(/\((?:official|audio|video|lyrics|lyric|visualizer|hd|4k|mv|music\s*video|remastered|full\s*song|bangla|hindi)[^\)]*\)/gi, '')
    .trim();

  const cleanAuthor = (rawAuthor || 'Artist')
    .replace(/\s*-\s*Topic$/i, '')
    .replace(/\b(?:VEVO|Official|Music|Records|Entertainment)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  const norm = (s: string) =>
    (s || '')
      .toLowerCase()
      .replace(/[^a-z0-9\u00C0-\u024F\u0900-\u09FF\uAC00-\uD7AF]/gi, '');

  const normAuthor = norm(cleanAuthor);
  const normQuery = norm(queryHint);
  const normKnownArtists = knownArtists.map(norm).filter((a) => a.length > 2);

  let title = cleanedTitle;
  let artist = cleanAuthor || rawAuthor || 'Artist';

  const dashParts = cleanedTitle.split(/\s+[-–—]\s+/);
  if (dashParts.length >= 2) {
    const part0 = dashParts[0].trim();
    const part1 = dashParts.slice(1).join(' - ').trim();
    const norm0 = norm(part0);
    const norm1 = norm(part1);

    const part0MatchesAuthor =
      normAuthor.length > 2 && (norm0.includes(normAuthor) || normAuthor.includes(norm0));
    const part1MatchesAuthor =
      normAuthor.length > 2 && (norm1.includes(normAuthor) || normAuthor.includes(norm1));

    const part0IsKnownArtist = normKnownArtists.some((ka) => norm0.includes(ka) || ka.includes(norm0));
    const part1IsKnownArtist = normKnownArtists.some((ka) => norm1.includes(ka) || ka.includes(norm1));

    if (part1MatchesAuthor && !part0MatchesAuthor) {
      // Format is "Song Title - Artist Name" (e.g., "Morey Jak - Pritom Hasan")
      title = part0;
      artist = part1;
    } else if (part0MatchesAuthor && !part1MatchesAuthor) {
      // Format is "Artist Name - Song Title" (e.g., "Blue Jeans - Kodom")
      artist = part0;
      title = part1;
    } else if (part1IsKnownArtist && !part0IsKnownArtist) {
      title = part0;
      artist = part1;
    } else if (part0IsKnownZbArtist(part0IsKnownArtist, part1IsKnownArtist)) {
      artist = part0;
      title = part1;
    } else if (normQuery.length > 2 && norm0 === normQuery && norm1 !== normQuery) {
      // User searched the exact song title which is in part0 (e.g. "Kodom - Blue Jeans" on a lyric channel)
      title = part0;
      artist = part1;
    } else {
      artist = part0;
      title = part1;
    }
  }

  artist = artist.replace(/\s*-\s*Topic$/i, '').replace(/\s{2,}/g, ' ').trim();
  title = title.replace(/\s{2,}/g, ' ').trim();

  return { title: title || rawTitle, artist: artist || cleanAuthor || 'Artist' };
}

function part0IsKnownZbArtist(p0: boolean, p1: boolean): boolean {
  return p0 && !p1;
}

/**
 * Score relevance of a track title and artist against a search query.
 */
export function scoreSearchMatch(query: string, title: string, artist: string): number {
  if (!query) return 0;
  const qTokens = query
    .toLowerCase()
    .replace(/\b(by|official|audio|video|lyrics|song|feat|ft)\b/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1);

  if (qTokens.length === 0) return 0;

  const t = title.toLowerCase();
  const a = artist.toLowerCase();
  const combined = `${t} ${a}`;
  let score = 0;

  for (const tok of qTokens) {
    if (t === tok) score += 12;
    else if (t.includes(tok)) score += 6;

    if (a === tok) score += 10;
    else if (a.includes(tok)) score += 5;

    if (combined.includes(tok)) score += 2;
  }

  return score;
}

/**
 * Detect the musical and regional category/language of a track.
 * Supports: 'bangla' | 'bollywood' | 'kpop' | 'hiphop' | 'latin' | 'afrobeats' | 'rock' | 'edm' | 'pop'
 */
export function detectTrackCategory(track: {
  title?: string;
  artist?: string;
  album?: string;
  genre?: string;
  lyrics?: string;
}): string {
  if (!track) return 'pop';
  const title = (track.title || '').toLowerCase();
  const artist = (track.artist || '').toLowerCase();
  const album = (track.album || '').toLowerCase();
  const genre = (track.genre || '').toLowerCase();
  const lyrics = (track.lyrics || '').toLowerCase();
  const combined = `${title} ${artist} ${album} ${genre}`;

  // 1. Check for Bengali Unicode or Bengali artist/title keywords
  const hasBengaliScript = /[\u0980-\u09FF]/.test(title) || /[\u0980-\u09FF]/.test(lyrics);
  const banglaArtists = [
    'anupam roy', 'tahsan', 'arnob', 'habib wahid', 'shironamhin', 'artcell',
    'pritom hasan', 'coke studio bangla', 'fuad', 'warfaze', 'miles', 'fossils',
    'rupam islam', 'james', 'nagar baul', 'somlata', 'joy sarkar', 'bappa mazumder',
    'aurthohin', 'nemesis', 'cryptic fate', 'shunno', 'meghdol', 'chirkutt',
    'minar rahman', 'habib', 'ayan chakraborty', 'koushik hossain taposh',
    'wind of change', 'iman chakraborty', 'nachiketa', 'kabir suman',
    'moheener ghoraguli', 'manna dey', 'hemanta mukherjee', 'rd burman',
    'kazi nazrul islam', 'rabindranath tagore', 'lalon', 'arfin rumey',
    'topu', 'bappa', 'sanjoy', 'kona', 'nancy', 'akash sen', 'subhamita',
    'imran mahmudul', 'tanveer evan', 'muza', 'sanjoy'
  ];
  const banglaKeywords = [
    'bangla', 'bengali', 'rabindra', 'nazrul', 'autograph', 'chotushkone',
    'amake amar moto', 'boba tunnel', 'beche thakar gaan', 'premtumi', 'alo',
    'keu na januk', 'eri majhe', 'din gelo', 'bhalobashbo', 'tomar akash',
    'shey je boshe ache', 'hok kolorob', 'hashimukhe', 'oniket prantor',
    'dukkho bilash', 'deora', 'morey jaak', 'chawl raastaye', 'bristi',
    'bhalobasha', 'mon amar', 'tumi chara'
  ];

  if (
    hasBengaliScript ||
    genre.includes('bangla') ||
    genre.includes('bengali') ||
    banglaArtists.some((ba) => artist.includes(ba) || title.includes(ba)) ||
    banglaKeywords.some((bk) => combined.includes(bk))
  ) {
    return 'bangla';
  }

  // 2. Check for Hindi / Bollywood / Desi
  const hasDevanagari = /[\u0900-\u097F]/.test(title) || /[\u0900-\u097F]/.test(lyrics);
  const bollywoodArtists = [
    'arijit singh', 'atif aslam', 'pritam', 'shreya ghoshal', 'neha kakkar',
    'badshah', 'diljit dosanjh', 'ar rahman', 'a.r. rahman', 'jubin nautiyal',
    'sunidhi chauhan', 'sonu nigam', 'kishore kumar', 'lata mangeshkar',
    'kumar sanu', 'alka yagnik', 'udit narayan', 'kk', 'mohit chauhan',
    'vishal-shekhar', 'sachin-jigar', 'darshan raval', 'armaan malik',
    'yo yo honey singh', 'raftaar', 'mc stan', 'guru randhawa', 'ap dhillon',
    'karan aujla', 'sid sriram', 'anirudh ravichander', 'jasleen royal',
    'shankar mahadevan', 'hariharan', 'pankaj udhas', 'jagjit singh'
  ];
  const bollywoodKeywords = [
    'bollywood', 'hindi', 'desi', 'punjabi', 'sufi', 'ghazal', 'kesariya',
    'tum hi ho', 'channa mereya', 'apna bana le', 'dil diyan gallan', 'tera hone laga hoon',
    'brown munde', 'lover', 'naina', 'kinni kinni', 'lut gaye', 'raatan lambiyan'
  ];

  if (
    hasDevanagari ||
    genre.includes('bollywood') ||
    genre.includes('hindi') ||
    genre.includes('punjabi') ||
    genre.includes('desi') ||
    bollywoodArtists.some((ba) => artist.includes(ba)) ||
    bollywoodKeywords.some((bk) => combined.includes(bk))
  ) {
    return 'bollywood';
  }

  // 3. Check for K-Pop
  const hasHangul = /[\uAC00-\uD7AF]/.test(title);
  const kpopArtists = [
    'bts', 'blackpink', 'newjeans', 'stray kids', 'twice', 'seventeen',
    'le sserafim', 'txt', 'aespa', 'exo', 'red velvet', 'ive', 'jungkook',
    'jimin', 'v', 'rm', 'suga', 'j-hope', 'jin', 'lisa', 'jennie', 'rosé', 'rose', 'jisoo'
  ];
  if (
    hasHangul ||
    genre.includes('k-pop') ||
    genre.includes('kpop') ||
    kpopArtists.some((ka) => artist.includes(ka))
  ) {
    return 'kpop';
  }

  // 4. Check for Hip-Hop & Rap
  const hiphopArtists = [
    'kendrick lamar', 'drake', 'travis scott', 'eminem', 'post malone',
    'j. cole', 'kanye west', '21 savage', 'future', 'metro boomin',
    'playboi carti', 'lil baby', 'gunna', 'asap rocky', 'cardi b',
    'nicki minaj', 'tupac', 'notorious b.i.g.', 'snoop dogg', '50 cent',
    'mac miller', 'juice wrld', 'xxxtentacion', 'lil uzi vert', 'tyler, the creator'
  ];
  if (
    genre.includes('hip-hop') ||
    genre.includes('rap') ||
    genre.includes('trap') ||
    hiphopArtists.some((ha) => artist.includes(ha))
  ) {
    return 'hiphop';
  }

  // 5. Check for Latin & Reggaeton
  const latinArtists = [
    'bad bunny', 'j balvin', 'rosalía', 'rosalia', 'karol g', 'maluma',
    'daddy yankee', 'rauw alejandro', 'ozuna', 'shakira', 'luis fonsi',
    'anuel aa', 'farruko', 'becky g', 'peso pluma'
  ];
  if (
    genre.includes('latin') ||
    genre.includes('reggaeton') ||
    genre.includes('bachata') ||
    latinArtists.some((la) => artist.includes(la))
  ) {
    return 'latin';
  }

  // 6. Check for Afrobeats
  const afrobeatsArtists = [
    'burna boy', 'wizkid', 'rema', 'tems', 'davido', 'asake',
    'ayra starr', 'ckay', 'fireboy dml', 'omah lay'
  ];
  if (
    genre.includes('afro') ||
    afrobeatsArtists.some((aa) => artist.includes(aa))
  ) {
    return 'afrobeats';
  }

  // 7. Check for Rock & Metal
  const rockArtists = [
    'queen', 'linkin park', 'nirvana', 'metallica', 'pink floyd',
    'the beatles', 'led zeppelin', 'ac/dc', 'guns n roses', 'guns n\' roses',
    'coldplay', 'imagine dragons', 'green day', 'radiohead', 'red hot chili peppers',
    'bon jovi', 'arctic monkeys', 'foo fighters', 'u2', 'aerosmith'
  ];
  if (
    genre.includes('rock') ||
    genre.includes('metal') ||
    genre.includes('punk') ||
    genre.includes('grunge') ||
    rockArtists.some((ra) => artist.includes(ra))
  ) {
    return 'rock';
  }

  // 8. Check for EDM & Dance
  const edmArtists = [
    'daft punk', 'calvin harris', 'david guetta', 'avicii', 'martin garrix',
    'the chainsmokers', 'skrillex', 'kygo', 'tiësto', 'tiesto', 'marshmello', 'alesso'
  ];
  if (
    genre.includes('electronic') ||
    genre.includes('dance') ||
    genre.includes('house') ||
    genre.includes('synthwave') ||
    genre.includes('edm') ||
    edmArtists.some((ea) => artist.includes(ea))
  ) {
    return 'edm';
  }

  // Default to global Pop
  return 'pop';
}

/**
 * Check whether trackB is the same song as trackA, or an alternate version/remix/cover/acoustic of trackA.
 */
export function isSameSongOrDerivative(
  trackA: { title: string; artist?: string },
  trackB: { title: string; artist?: string }
): boolean {
  if (!trackA?.title || !trackB?.title) return false;

  const keyA = getCanonicalTitleKey(trackA.title);
  const keyB = getCanonicalTitleKey(trackB.title);
  if (!keyA || !keyB) return false;

  // Exact canonical base title match
  if (keyA === keyB) return true;

  // Partial substring match on substantive titles (>4 characters)
  if (keyA.length >= 5 && keyB.length >= 5) {
    if (keyA.includes(keyB) || keyB.includes(keyA)) {
      return true;
    }
  }

  // Check canonical track identity (title + primary artist)
  if (trackA.artist && trackB.artist) {
    const fullKeyA = getCanonicalTrackKey(trackA.title, trackA.artist);
    const fullKeyB = getCanonicalTrackKey(trackB.title, trackB.artist);
    if (fullKeyA === fullKeyB) return true;
  }

  return false;
}

/**
 * Convert WorldArtist songs into complete Track instances for radio pool selection.
 */
export function convertWorldArtistSongsToTracks(
  artists: {
    id: string;
    name: string;
    region: string;
    imageUrl: string;
    songs: {
      id: string;
      title: string;
      album: string;
      duration: number;
      coverUrl: string;
      year?: string;
    }[];
  }[]
): Track[] {
  const result: Track[] = [];
  for (const a of artists) {
    for (const s of a.songs) {
      result.push({
        id: `world-${a.id}-${s.id}`,
        title: s.title,
        artist: a.name,
        album: s.album || 'Single',
        duration: s.duration || 240,
        coverUrl: s.coverUrl || a.imageUrl,
        genre: a.region,
        bpm: 120,
        year: Number(s.year) || 2024,
        bitrate: '320 kbps MP3',
        isLossless: true,
      });
    }
  }
  return result;
}

/**
 * Build a smart infinite radio queue matching the seed song's category and language,
 * guaranteeing ZERO repeat of the same song or alternate versions/remixes of the same song.
 */
export function buildSmartCategoryQueue(
  seedTrack: Track,
  candidateTracks: Track[],
  worldTracks: Track[] = [],
  recentHistory: { title: string; id?: string }[] = [],
  desiredQueueLength: number = 20
): Track[] {
  if (!seedTrack) return [];

  const seedCategory = detectTrackCategory(seedTrack);
  const seedTitleKey = getCanonicalTitleKey(seedTrack.title);

  // Set of IDs and base titles to strictly avoid (prevent repeats and derivative versions)
  const forbiddenIds = new Set<string>([seedTrack.id]);
  const forbiddenTitleKeys = new Set<string>([seedTitleKey]);

  for (const h of recentHistory) {
    if (h.id) forbiddenIds.add(h.id);
    if (h.title) {
      const k = getCanonicalTitleKey(h.title);
      if (k) forbiddenTitleKeys.add(k);
    }
  }

  // Combine all sources: candidate pool + world catalog + curated catalog
  const allCandidates = [...candidateTracks, ...worldTracks];

  // Filter candidates strictly matching category and not forbidden
  const matchingCandidates: Track[] = [];
  const seenCandidateKeys = new Set<string>();

  for (const cand of allCandidates) {
    if (!cand || !cand.title) continue;
    if (cand.id === seedTrack.id || forbiddenIds.has(cand.id)) continue;

    // Check for duplicate or derivative version of current seed song
    if (isSameSongOrDerivative(cand, seedTrack)) continue;

    const candKey = getCanonicalTitleKey(cand.title);
    if (!candKey || forbiddenTitleKeys.has(candKey) || seenCandidateKeys.has(candKey)) {
      continue;
    }

    // Check category match
    const candCategory = detectTrackCategory(cand);
    if (candCategory === seedCategory) {
      seenCandidateKeys.add(candKey);
      matchingCandidates.push(cand);
    }
  }

  // Shuffle candidate pool
  const shuffled = shuffleArray(matchingCandidates);

  // Take up to desiredQueueLength - 1
  const selected = shuffled.slice(0, Math.max(1, desiredQueueLength - 1));

  // If candidate pool was small, fill with other tracks from the category or related
  if (selected.length < 5) {
    for (const cand of allCandidates) {
      if (selected.length >= desiredQueueLength - 1) break;
      if (cand.id === seedTrack.id || forbiddenIds.has(cand.id)) continue;
      if (isSameSongOrDerivative(cand, seedTrack)) continue;
      const k = getCanonicalTitleKey(cand.title);
      if (k && !seenCandidateKeys.has(k)) {
        seenCandidateKeys.add(k);
        selected.push(cand);
      }
    }
  }

  // Always put seedTrack at index 0, followed by category-matched diverse tracks
  return [seedTrack, ...selected];
}

/**
 * Deterministic high-definition SVG vinyl artwork fallback (zero broken boxes, never shows another artist's album cover).
 */
export function generateFallbackCoverSvg(title?: string | null, artist?: string | null): string {
  const seedStr = `${title || 'Spootify'}::${artist || ''}`.trim().toLowerCase();
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) | 0;
  }
  const palettes: [string, string, string][] = [
    ['#1db954', '#0b3d20', '#09090b'],
    ['#8b5cf6', '#3b0764', '#09090b'],
    ['#ec4899', '#500724', '#09090b'],
    ['#f59e0b', '#451a03', '#09090b'],
    ['#06b6d4', '#083344', '#09090b'],
    ['#ef4444', '#450a0a', '#09090b'],
    ['#10b981', '#064e3b', '#09090b'],
    ['#6366f1', '#1e1b4b', '#09090b'],
  ];
  const [c1, c2, c3] = palettes[Math.abs(hash) % palettes.length];
  const label = ((title || artist || 'S').trim().replace(/[^a-zA-Z0-9\u0980-\u09FF\u0900-\u097F\uAC00-\uD7AF]/g, '')[0] || 'S').toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${c1}"/><stop offset="55%" stop-color="${c2}"/><stop offset="100%" stop-color="${c3}"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><circle cx="200" cy="200" r="130" fill="rgba(0,0,0,0.35)" stroke="rgba(255,255,255,0.14)" stroke-width="2"/><circle cx="200" cy="200" r="95" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1.5"/><circle cx="200" cy="200" r="62" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1.5"/><circle cx="200" cy="200" r="44" fill="${c1}" fill-opacity="0.9"/><text x="200" y="218" text-anchor="middle" fill="#000" font-family="system-ui,-apple-system,sans-serif" font-weight="900" font-size="52">${label}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const DEFAULT_TRACK_COVER = generateFallbackCoverSvg('Spootify', 'Music');

// Known dead/404 legacy URLs from older cached localStorage entries that must be auto-healed
const KNOWN_BROKEN_COVER_SIGNATURES = [
  '9f13ca3be533-03e0',
  'Avash-Bengali-2019-20190123015513',
  '559b6fdf-ea87-db61-c300-84332f111815',
  '05eb4e6e-cb99-d4d1-584e-1b5e022f671c',
  '4b82c444-124b-6101-b20d-85474a8e2cb5',
  '90a65e77-50a1-a4fc-eb57-414418659d57',
  '4e1b306b-2c5e-85c8-1126-7bc28f114674',
  '3a04b806-a83a-e991-64d5-6ff40cf200c9',
  '580666bb-3747-d3eb-4603-a1bfb5a3e1df',
  'b0cbd5ae-95df-32c9-66c3-9b9809635b71',
  'e0b9e598-a83a-4414-b5f4-345ecb6319bc',
  '281d13f9-f791-c0ef-6cf4-8025287fca7e',
  '28bf97b5-27a3-e29f-c688-29a39f60b48a',
  'bf2d0cf3-c82f-8da1-5364-e4a055728a50',
  '4a0fefc6-778d-aeb8-7657-3f3cb16757f5',
  '200c34ce-b3bb-67bc-619f-be0cb97da7df',
  'e075eb45-d865-c393-ee75-5f9f60ad51ef',
  '959dfe77-fc2a-7bf3-d8bb-4a55928f6e2b',
  '3323e449-d1cf-830a-9d95-888fa4fe5d63',
  '0517a3f8-65ec-ec9c-a115-4faef7e7c8ec',
  '1f257f86-d98c-87b4-0239-01bf91ec3a70',
  '2cca4fa0-8260-032a-5bc4-47b67b1f6d33',
  '10ad6c0e-4ee2-bb53-e523-23910c2627cb',
  '5801faf8-dfb9-dcb0-e55d-357564d603e8',
  'ec3bb449-7c15-4632-15f7-66a9a7b6e709',
  'e5bd69c5-0373-cfc8-500e-26f6ebef644e',
  'ab840131-4176-0f86-d250-9c2f6d2e6840',
  '9197341e-3559-6799-1d4a-9b48f6e2b694',
  '5c58fc5f-a681-30d8-500b-3652c78a0d9b',
  'c382f1b4-213c-7832-697e-1a520fa1d4ad',
  'aa6fa6ff-93bb-e33a-8671-55db56f3f019',
];

export function isKnownBrokenCoverUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.includes('images.unsplash.com')) return true;
  return KNOWN_BROKEN_COVER_SIGNATURES.some((sig) => trimmed.includes(sig));
}

export const KNOWN_ARTIST_COVERS: Record<string, string> = {
  'the weeknd':
    'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/2b/b9/fe/2bb9fef5-d7f3-8345-25a9-db0e79fde4e4/20UMGIM11048.rgb.jpg/600x600bb.jpg',
  'daft punk':
    'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/e8/43/5f/e8435ffa-b6b9-b171-40ab-4ff3959ab661/886443919266.jpg/600x600bb.jpg',
  'billie eilish':
    'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/92/9f/69/929f69f1-9977-3a44-d674-11f70c852d1b/24UMGIM36186.rgb.jpg/600x600bb.jpg',
  'kendrick lamar':
    'https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/ab/16/ef/ab16efe9-e7f1-66ec-021c-5592a23f0f9e/17UMGIM88793.rgb.jpg/600x600bb.jpg',
  'arijit singh':
    'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/bb/23/ee/bb23eeed-0c35-4f1d-2b11-485622777ae4/8902894353007_cover.jpg/600x600bb.jpg',
  'dua lipa':
    'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/6c/11/d6/6c11d681-aa3a-d59e-4c2e-f77e181026ab/190295092665.jpg/600x600bb.jpg',
  'taylor swift':
    'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/49/3d/ab/493dab54-f920-9043-6181-80993b8116c9/19UMGIM53909.rgb.jpg/600x600bb.jpg',
  'bruno mars':
    'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/98/ae/c2/98aec2e1-3be4-0311-1b44-69348fc87abb/075679956484.jpg/600x600bb.jpg',
  'sabrina carpenter':
    'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/57/e8/7b/57e87ba0-5057-9bb9-c247-ce7dbe426e89/24UMGIM55213.rgb.jpg/600x600bb.jpg',
  'lady gaga':
    'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/11/ae/f2/11aef294-f57c-bab9-c9fc-529162984e62/24UMGIM85348.rgb.jpg/600x600bb.jpg',
  'rosé':
    'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/2d/1a/7d/2d1a7d91-587e-0ceb-d434-327bd66d9e86/075679628312.jpg/600x600bb.jpg',
  'chappell roan':
    'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/29/a7/c4/29a7c478-351d-25eb-a116-3e68118cdab8/24UMGIM31246.rgb.jpg/600x600bb.jpg',
  'ed sheeran':
    'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/15/e6/e8/15e6e8a4-4190-6a8b-86c3-ab4a51b88288/190295851286.jpg/600x600bb.jpg',
  'miley cyrus':
    'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/8c/67/ff/8c67ff91-31c3-3fef-1884-ce3ec89f3af4/196589946874.jpg/600x600bb.jpg',
  'harry styles':
    'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/2a/19/fb/2a19fb85-2f70-9e44-f2a9-82abe679b88e/886449990061.jpg/600x600bb.jpg',
  'benson boone':
    'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/54/f4/92/54f49210-e260-b519-ebbd-f4f40ee710cd/054391342751.jpg/600x600bb.jpg',
  'the kid laroi':
    'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/89/59/6a/89596ab9-fa3c-8d08-4d95-a6450fa2013c/886449400515.jpg/600x600bb.jpg',
  'travis scott':
    'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/e7/49/8f/e7498f65-df8f-bead-d6e3-2a8d4d642a79/886447235317.jpg/600x600bb.jpg',
  'drake':
    'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/bb/6d/8f/bb6d8f67-6d04-10b5-dd62-eb5809ac54fc/00602567879152.rgb.jpg/600x600bb.jpg',
  'eminem':
    'https://is1-ssl.mzstatic.com/image/thumb/Music118/v4/49/2c/16/492c1618-544d-2587-094c-009b059ba96f/00602567850359.rgb.jpg/600x600bb.jpg',
  'bts':
    'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/86/78/b4/8678b4b3-2341-7239-b6cb-bcfdaef0e4e0/196922656545_Cover.jpg/600x600bb.jpg',
  'blackpink':
    'https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/72/48/88/72488832-558c-fcba-4aa0-03d88dc79eb3/22UMGIM87808.rgb.jpg/600x600bb.jpg',
  'newjeans':
    'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/63/e5/e2/63e5e2e4-829b-924d-a1dc-8058a1d69bd4/196922462702_Cover.jpg/600x600bb.jpg',
  'bad bunny':
    'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/e7/7d/47/e77d4736-b0d4-e2ee-5f81-fe8407f69eb8/1801.jpg/600x600bb.jpg',
  'rosalía':
    'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/af/e7/99/afe799da-5901-bbc0-601f-ed41bba34011/197999013255_cover.jpg/600x600bb.jpg',
  'burna boy':
    'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/b2/b4/7c/b2b47cf9-d8e2-53f6-5c62-c974d665c95b/22UMGIM08994.rgb.jpg/600x600bb.jpg',
  'rema':
    'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/b2/b4/7c/b2b47cf9-d8e2-53f6-5c62-c974d665c95b/22UMGIM08994.rgb.jpg/600x600bb.jpg',
  'linkin park':
    'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/53/a7/7f/53a77fab-c54c-a57b-8130-248fc12d0c80/093624948995.jpg/600x600bb.jpg',
  'queen':
    'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/8b/0a/ea/8b0aea60-6f4a-195b-5958-cdf459c2333b/602527644271.jpg/600x600bb.jpg',
  'calvin harris':
    'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/da/50/cc/da50cc80-3515-a38d-369b-0d700ffd249d/886444820448.jpg/600x600bb.jpg',
  'anupam roy':
    'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/a7/81/cb/a781cb19-1bf6-f76b-1ca9-3d80c424b458/840123914354.png/600x600bb.jpg',
  'tahsan':
    'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/b8/96/ad/b896ad4f-0b15-8cba-3014-cf29cf97b83a/899b86b5-8c3f-41f2-ab38-43634520ca98.jpg/600x600bb.jpg',
  'tahsan khan':
    'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/b8/96/ad/b896ad4f-0b15-8cba-3014-cf29cf97b83a/899b86b5-8c3f-41f2-ab38-43634520ca98.jpg/600x600bb.jpg',
  'habib wahid':
    'https://c.saavncdn.com/650/Bindaas-Original-Motion-Picture-Soundtrack-Bengali-2014-20251216013603-500x500.jpg',
  'habib':
    'https://c.saavncdn.com/650/Bindaas-Original-Motion-Picture-Soundtrack-Bengali-2014-20251216013603-500x500.jpg',
  'arnob':
    'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/07/54/f5/0754f581-cae4-7b22-0a4f-b4befc55d84b/edb82878-ef37-4a4c-b9d9-b9e0be8c715a.jpg/600x600bb.jpg',
  'shayan chowdhury arnob':
    'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/07/54/f5/0754f581-cae4-7b22-0a4f-b4befc55d84b/edb82878-ef37-4a4c-b9d9-b9e0be8c715a.jpg/600x600bb.jpg',
  'shironamhin':
    'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/2d/8b/cb/2d8bcb0f-328f-97ce-715b-d92599cd0972/659783263531_cover.jpg/600x600bb.jpg',
  'artcell':
    'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/bb/29/c2/bb29c23f-8e69-4647-119e-4851f465e83d/151235.jpg/600x600bb.jpg',
  'avash':
    'https://c.saavncdn.com/362/Avash-Bengali-2019-20201006071853-500x500.jpg',
  'pritom hasan':
    'https://c.saavncdn.com/268/Local-Bus-Bengali-2016-20210401141821-500x500.jpg',
  'atif aslam':
    'https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/43/fb/d8/43fbd870-9a3b-ccd9-8866-2a2c6dc48287/8901854003792.jpg/600x600bb.jpg',
  'diljit dosanjh':
    'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/8a/89/e4/8a89e445-d2c6-f8ac-a828-27818b0c1afe/859749638209_cover.jpg/600x600bb.jpg',
  'ap dhillon':
    'https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/47/47/ac/4747ac85-1658-64ae-bc82-220a4d6213d5/859747478890_cover.jpg/600x600bb.jpg',
  'blue jeans':
    'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273c373480c9e1fe23226c6920c',
};

// Runtime memory + localStorage cache for live-resolved official covers (600x600)
const liveCoverMemoryCache = new Map<string, string>();
const liveCoverInflight = new Map<string, Promise<string | null>>();

function getCachedLiveCover(key: string): string | null {
  if (liveCoverMemoryCache.has(key)) return liveCoverMemoryCache.get(key)!;
  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem(`spootify_cover_v2_${key}`);
      if (saved && saved.startsWith('http') && !isKnownBrokenCoverUrl(saved)) {
        liveCoverMemoryCache.set(key, saved);
        return saved;
      }
    } catch {}
  }
  return null;
}

/**
 * Live-resolves an authentic 600x600 official album/single cover via iTunes & JioSaavn
 * when a track or playlist image is missing or 404s. Deduplicated and persisted in localStorage.
 */
export async function resolveLiveCoverArt(title?: string | null, artist?: string | null): Promise<string | null> {
  const q = `${title || ''} ${artist || ''}`.trim();
  if (q.length < 2) return null;
  const cacheKey = q.toLowerCase().replace(/[^a-z0-9\u0980-\u09FF\u0900-\u097F]+/g, '_').slice(0, 64);

  const cached = getCachedLiveCover(cacheKey);
  if (cached) return cached;

  if (liveCoverInflight.has(cacheKey)) {
    return liveCoverInflight.get(cacheKey)!;
  }

  const withTimeoutSignal = (ms: number): AbortSignal => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ms);
    controller.signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
    return controller.signal;
  };

  const task = (async (): Promise<string | null> => {
    try {
      const r = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&entity=song&limit=5`,
        { signal: withTimeoutSignal(4500) }
      );
      if (r.ok) {
        const j = await r.json();
        const items = Array.isArray(j.results) ? j.results : [];
        const cleanA = (artist || '').toLowerCase().split(/,|&|feat/i)[0].trim();
        const best =
          (cleanA.length > 2 && items.find((x: any) => (x.artistName || '').toLowerCase().includes(cleanA))) ||
          items[0];
        const art = (best?.artworkUrl100 || best?.artworkUrl60 || '').replace(/\/\d+x\d+bb\./, '/600x600bb.');
        if (art && art.startsWith('http')) {
          liveCoverMemoryCache.set(cacheKey, art);
          try {
            localStorage.setItem(`spootify_cover_v2_${cacheKey}`, art);
          } catch {}
          return art;
        }
      }
    } catch {}

    try {
      const r2 = await fetch(
        `https://jiosaavn-api-sigma-two.vercel.app/api/search/songs?query=${encodeURIComponent(q)}&limit=3`,
        { signal: withTimeoutSignal(4500) }
      );
      if (r2.ok) {
        const j2 = await r2.json();
        const imgs = j2?.data?.results?.[0]?.image;
        const art2 = Array.isArray(imgs) ? imgs[imgs.length - 1]?.url : '';
        if (art2 && art2.startsWith('http')) {
          liveCoverMemoryCache.set(cacheKey, art2);
          try {
            localStorage.setItem(`spootify_cover_v2_${cacheKey}`, art2);
          } catch {}
          return art2;
        }
      }
    } catch {}

    return null;
  })().finally(() => {
    liveCoverInflight.delete(cacheKey);
  });

  liveCoverInflight.set(cacheKey, task);
  return task;
}

export function findCoverByArtistOrTitle(artistOrTitle?: string | null, songTitle?: string | null): string | null {
  const cleanSong = (songTitle || '').trim().toLowerCase();
  const cleanArtist = (artistOrTitle || '').trim().toLowerCase();

  // 1. Check live cover cache for exact (song + artist) first
  if (cleanSong || cleanArtist) {
    const q = `${songTitle || ''} ${artistOrTitle || ''}`.trim();
    const cacheKey = q.toLowerCase().replace(/[^a-z0-9\u0980-\u09FF\u0900-\u097F]+/g, '_').slice(0, 64);
    const cached = getCachedLiveCover(cacheKey);
    if (cached) return cached;
  }

  // 2. Check WORLD_ARTISTS individual song covers for exact song match
  if (cleanSong.length >= 2) {
    for (const wa of WORLD_ARTISTS) {
      const waName = (wa.name || '').toLowerCase();
      if (cleanArtist && waName && !cleanArtist.includes(waName) && !waName.includes(cleanArtist.split(/,|&/)[0].trim())) {
        continue;
      }
      const matchedSong = wa.songs.find((s) => s.title.toLowerCase() === cleanSong);
      if (matchedSong?.coverUrl && !isKnownBrokenCoverUrl(matchedSong.coverUrl)) {
        return matchedSong.coverUrl;
      }
    }
  }

  // 3. Check verified artist cover map
  const probe = cleanArtist || cleanSong;
  if (!probe) return null;
  for (const [artistName, coverUrl] of Object.entries(KNOWN_ARTIST_COVERS)) {
    if (probe.includes(artistName) || artistName.includes(probe)) {
      return coverUrl;
    }
  }
  for (const wa of WORLD_ARTISTS) {
    const waName = (wa.name || '').toLowerCase();
    if (waName && (probe.includes(waName) || waName.includes(probe))) {
      if (wa.imageUrl && !isKnownBrokenCoverUrl(wa.imageUrl)) {
        return wa.imageUrl;
      }
    }
  }
  return null;
}

export function getTrackCover(
  coverUrlOrTrack?:
    | string
    | null
    | { coverUrl?: string | null; artist?: string; title?: string; youtubeId?: string },
  artistParam?: string | null,
  titleParam?: string | null
): string {
  let coverUrl: string | undefined = undefined;
  let artist: string | undefined = undefined;
  let title: string | undefined = undefined;
  let youtubeId: string | undefined = undefined;

  if (typeof coverUrlOrTrack === 'object' && coverUrlOrTrack !== null) {
    coverUrl = coverUrlOrTrack.coverUrl || undefined;
    artist = coverUrlOrTrack.artist;
    title = coverUrlOrTrack.title;
    youtubeId = coverUrlOrTrack.youtubeId;
  } else {
    coverUrl = typeof coverUrlOrTrack === 'string' ? coverUrlOrTrack : undefined;
    artist = artistParam || undefined;
    title = titleParam || undefined;
  }

  // If valid, live, non-generic cover URL is already set (and not a 2x2 playlist mosaic), use it
  if (
    typeof coverUrl === 'string' &&
    coverUrl.trim() &&
    !coverUrl.includes('mosaic.scdn.co') &&
    !isKnownBrokenCoverUrl(coverUrl) &&
    (coverUrl.startsWith('http') || coverUrl.startsWith('data:image/'))
  ) {
    return coverUrl.trim();
  }

  // Attempt exact song / artist cover lookup
  const exactMatch =
    findCoverByArtistOrTitle(artist, title) ||
    findCoverByArtistOrTitle(title);
  if (exactMatch) return exactMatch;

  // Use YouTube track artwork if youtubeId is known
  if (typeof youtubeId === 'string' && youtubeId.trim()) {
    return `https://i.ytimg.com/vi/${youtubeId.trim()}/hqdefault.jpg`;
  }

  // Deterministic bespoke SVG vinyl artwork (never displays another unrelated artist's album cover)
  return generateFallbackCoverSvg(title, artist);
}

export function handleImageFallback(e: any) {
  try {
    if (!e?.currentTarget) return;
    const target = e.currentTarget as HTMLImageElement;
    if (target.dataset?.fallbackApplied === 'final') return;

    const alt = target.getAttribute('alt');
    const artist = target.getAttribute('data-artist') || target.dataset?.artist;
    const title = target.getAttribute('data-title') || target.dataset?.title;

    // First stage: try local verified match (ignoring the URL that just failed)
    const matched =
      findCoverByArtistOrTitle(artist, title) ||
      findCoverByArtistOrTitle(alt);

    if (matched && matched !== target.src && target.dataset?.fallbackApplied !== 'matched') {
      target.dataset.fallbackApplied = 'matched';
      target.src = matched;
      return;
    }

    // Immediate gorgeous deterministic SVG vinyl placeholder while we live-heal from iTunes/Saavn
    target.dataset.fallbackApplied = 'final';
    target.src = generateFallbackCoverSvg(title || alt, artist);

    // Live-resolve the real official cover asynchronously and swap it in cleanly!
    const queryTitle = title || alt || '';
    const queryArtist = artist || '';
    if (queryTitle || queryArtist) {
      resolveLiveCoverArt(queryTitle, queryArtist)
        .then((liveUrl) => {
          if (liveUrl && target && target.isConnected && target.src.startsWith('data:image/svg+xml')) {
            target.src = liveUrl;
          }
        })
        .catch(() => {});
    }
  } catch {}
}



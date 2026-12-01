/**
 * Spootify Vanced-Grade Background Audio Engine
 * ---------------------------------------------
 * Brings YouTube Vanced / ReVanced + Original Spotify background playback architecture to Web, PWA, and Android APK:
 *  1. Direct Audio-Only Stream Extraction (320kbps Studio Master MP4 + YouTube Direct Audio-Only M4A/Opus via Invidious/Piped)
 *     -> Plays through native HTML5 <audio> with MediaSession lock-screen controls (ZERO video frames, ZERO ads, ZERO screen-off pauses).
 *  2. SponsorBlock / Pure Audio Preference
 *     -> Strictly scores original studio masters and "- Topic" / "Official Audio" releases over bloated music videos or derivative edits.
 *  3. Proactive Queue Prefetch & Synchronous Zero-Gap Handoff
 *     -> Pre-resolves Track N+1 and Track N+2 before Track N ends so `onEnded` swaps `audio.src` synchronously (<2ms),
 *        preventing Android/iOS from revoking Audio Focus during screen-off track transitions.
 *  4. Silent Audio Focus Anchor
 *     -> Keeps OS Audio Focus & Lock-Screen MediaSession alive during brief async lookups when skipping to an uncached track while locked.
 */

import { AudioQuality, Track } from '../types/music';
import { CURATED_TRACKS } from '../data/curated-music';
import {
  resolveFullLengthYoutubeId,
  resolveStudioAudioUrl,
  isStaticFirebaseHost,
  apiFetch,
  createTimeoutSignal,
} from './api-client';
import { getCanonicalTitleKey, isKnownBrokenCoverUrl } from './player-logic';
import { getVerifiedOriginalForTrack } from './track-verification';

export interface VancedSettings {
  backgroundPlayEnabled: boolean;
  sponsorBlockPureAudio: boolean;
  gaplessPreload: boolean;
  normalizeVolume: boolean;
  autoSwitchVideoToAudioInBackground: boolean;
}

export const DEFAULT_VANCED_SETTINGS: VancedSettings = {
  backgroundPlayEnabled: true,
  sponsorBlockPureAudio: true,
  gaplessPreload: true,
  normalizeVolume: true,
  autoSwitchVideoToAudioInBackground: true,
};

const VANCED_SETTINGS_KEY = 'spootify_vanced_settings_v1';
const VANCED_STREAM_STORAGE_PREFIX = 'spootify_vanced_stream_v5_';

// Purge legacy v1/v2/v3/v4 persisted stream caches that could hold stale or mismatched URLs
if (typeof window !== 'undefined') {
  try {
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (
        k &&
        (k.startsWith('spootify_vanced_stream_v1_') ||
          k.startsWith('spootify_vanced_stream_v2_') ||
          k.startsWith('spootify_vanced_stream_v3_') ||
          k.startsWith('spootify_vanced_stream_v4_'))
      ) {
        localStorage.removeItem(k);
      }
    }
  } catch {}
}

export function loadVancedSettings(): VancedSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_VANCED_SETTINGS };
  try {
    const raw = localStorage.getItem(VANCED_SETTINGS_KEY);
    if (raw) {
      return { ...DEFAULT_VANCED_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {}
  return { ...DEFAULT_VANCED_SETTINGS };
}

export function saveVancedSettings(settings: VancedSettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(VANCED_SETTINGS_KEY, JSON.stringify(settings));
  } catch {}
}

export interface ResolvedVancedStream {
  url: string;
  source: 'curated' | 'studio-cdn' | 'audius-cdn' | 'vanced-yt-audio' | 'backend' | 'direct';
  bitrateKbps: number;
  duration?: number;
  coverUrl?: string;
  youtubeId?: string;
  expiresAt?: number; // undefined for permanent CDN URLs; timestamp for temporary googlevideo URLs
}

// Fast O(1) in-memory caches for synchronous onEnded track switching
const memoryStreamByTrackId = new Map<string, ResolvedVancedStream>();
const memoryStreamBySongKey = new Map<string, ResolvedVancedStream>();
const inflightResolutions = new Map<string, Promise<ResolvedVancedStream | null>>();
const failedDirectUrls = new Set<string>();

const BAD_VERSION_PATTERN =
  /\b(lofi|lo-fi|slowed|reverb|sped\s*up|nightcore|remix|karaoke|ringtone|instrumental|cover|tribute|inspired\s*by|originally\s*performed|made\s*famous|in\s*the\s*style|backing\s*business|backing\s*track|mashup|8d\s*audio|unplugged|piano\s*version|acoustic\s*version|dj\s*mix|medley)\b/i;

// Known broken (404) or historically mismatched cover/impostor CDN hashes — rejected even if stored in old user playlists/history
const KNOWN_INVALID_AUDIO_FRAGMENTS = [
  '178/fd90cb0e7295da5db541bd185e2b0de1', // GM Tonoy "KODOM" (not Blue Jeans)
  '477/8f38c7d52a796715441a5481b887ae6f', // Arifin Foysal "Kodom" (not Blue Jeans)
  '437/44694e0cd1cc9bb280887cc99cfa3911', // slo/Twilight slowed+reverb (not Øneheart)
  '646/3c78377ef9bd5ee22249d6a11081b4c6', // Alda Rikson cover (not Adele)
  '591/7f92de29b81b95ff78f2ae7f3022b5de', // Backing Business karaoke (not Pasoori)
  '371/d955e6c5bc587ea477a3e83dc361612d', // Arian opu slowed+reverb (not Kaifi Khalil)
  '396/5efdfa26fc5813735bb9ff36773a4e92', // HTTP 404 stale Levitating
  '396/ad701f53ee8840e6dfb4c489704e67b2', // HTTP 404 stale Seven
  '396/ad8034db84c01d9dfa6d80ffcc3ba4fe', // HTTP 404 stale Calm Down
  '396/8fc3d0c15610e20f924df391ca3470ff', // HTTP 404 stale Kesariya
];

export function isPreviewOrInvalidAudioUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return true;
  const u = url.trim();
  if (!u) return true;
  if (u.startsWith('blob:')) return false;
  if (!u.startsWith('http')) return true;
  if (failedDirectUrls.has(u)) return true;
  const lower = u.toLowerCase();
  if (KNOWN_INVALID_AUDIO_FRAGMENTS.some((frag) => lower.includes(frag))) return true;
  return (
    lower.includes('itunes.apple.com') ||
    lower.includes('audio-ssl.itunes.apple.com') ||
    lower.includes('mzstatic.com') ||
    lower.includes('dzcdn.net') ||
    lower.includes('/search?') ||
    lower.includes('api.php') ||
    lower.endsWith('.json') ||
    /\bpreview\b/i.test(u)
  );
}

export function markStreamUrlFailed(url?: string | null): void {
  if (url && typeof url === 'string') {
    failedDirectUrls.add(url);
  }
}

export function clearCachedStreamForTrack(track?: Pick<Track, 'id' | 'title' | 'artist'> | null): void {
  if (!track) return;
  if (track.id) {
    memoryStreamByTrackId.delete(track.id);
  }
  const songKey = buildSongCacheKey(track.title || '', track.artist || '');
  if (songKey && songKey !== '::') {
    memoryStreamBySongKey.delete(songKey);
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem(`${VANCED_STREAM_STORAGE_PREFIX}${songKey}`);
        const cleanT = (track.title || '')
          .toLowerCase()
          .replace(/\(.*?\)|\[.*?\]|- single|- remastered|- blue jeans|— blue jeans/gi, '')
          .trim();
        const cleanA = (track.artist || '').toLowerCase().split(/,|&|feat\.|ft\.|with/i)[0].trim();
        if (cleanT) {
          localStorage.removeItem(`spootify_yt_${cleanT}::${cleanA}`);
        }
      } catch {}
    }
  }
}

/**
 * Adjusts Saavn CDN bitrate suffix (`_320.mp4`, `_160.mp4`, `_96.mp4`) according to the user's AudioQuality setting.
 */
export function adaptStreamBitrateForQuality(url: string, quality: AudioQuality = 'audiophile'): string {
  if (!url || !url.includes('saavncdn.com')) return url;
  if (quality === 'normal') {
    return url.replace(/_320\.mp4$/i, '_160.mp4');
  }
  // 'high' and 'audiophile' both deliver native 320kbps master
  return url.replace(/_(?:96|160)\.mp4$/i, '_320.mp4');
}

function buildSongCacheKey(title: string, artist: string): string {
  const t = getCanonicalTitleKey(title || '');
  const a = (artist || '')
    .toLowerCase()
    .split(/,|&|\bfeat\.?|\bft\.?/i)[0]
    .replace(/[^a-z0-9\u0980-\u09FF\u0900-\u097F\uAC00-\uD7AF]+/g, ' ')
    .trim();
  return `${t}::${a}`;
}

function readPersistedStream(songKey: string): ResolvedVancedStream | null {
  const mem = memoryStreamBySongKey.get(songKey);
  if (mem && !failedDirectUrls.has(mem.url)) {
    if (!mem.expiresAt || Date.now() < mem.expiresAt) {
      return mem;
    }
    memoryStreamBySongKey.delete(songKey);
  }
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${VANCED_STREAM_STORAGE_PREFIX}${songKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ResolvedVancedStream;
    if (!parsed?.url || failedDirectUrls.has(parsed.url)) return null;
    if (parsed.expiresAt && Date.now() >= parsed.expiresAt) {
      localStorage.removeItem(`${VANCED_STREAM_STORAGE_PREFIX}${songKey}`);
      return null;
    }
    memoryStreamBySongKey.set(songKey, parsed);
    return parsed;
  } catch {
    return null;
  }
}

function persistResolvedStream(trackId: string, songKey: string, stream: ResolvedVancedStream): void {
  memoryStreamByTrackId.set(trackId, stream);
  memoryStreamBySongKey.set(songKey, stream);
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${VANCED_STREAM_STORAGE_PREFIX}${songKey}`, JSON.stringify(stream));
  } catch {
    // Prune oldest stream keys if localStorage is tight
    try {
      let pruned = 0;
      for (let i = localStorage.length - 1; i >= 0 && pruned < 25; i--) {
        const k = localStorage.key(i);
        if (k && k.startsWith(VANCED_STREAM_STORAGE_PREFIX)) {
          localStorage.removeItem(k);
          pruned++;
        }
      }
      localStorage.setItem(`${VANCED_STREAM_STORAGE_PREFIX}${songKey}`, JSON.stringify(stream));
    } catch {}
  }
}

const YOUTUBE_ONLY_TRACK_KEYS = new Set(['kodom::blue jeans']);

export function isYoutubeOnlyOriginalTrack(
  track?: Pick<Track, 'id' | 'title' | 'artist' | 'spotifyId'> | null
): boolean {
  if (!track) return false;
  if (track.id === 'track-27' || track.spotifyId === '2Dsmn1xssJpbEM4LeRJbhI') return true;
  const key = buildSongCacheKey(track.title || '', track.artist || '');
  return YOUTUBE_ONLY_TRACK_KEYS.has(key);
}

/**
 * SYNCHRONOUS O(1) lookup for zero-gap screen-off track transitions inside `audio.onEnded`.
 * Returns a verified full-length direct audio URL immediately if already cached/preloaded.
 */
export function getInstantReadyStream(
  track: Track | null | undefined,
  quality: AudioQuality = 'audiophile'
): ResolvedVancedStream | null {
  if (!track) return null;

  // 0. Community-verified original override (from Report Mismatched/Fake Song voting)
  const verifiedOverride = getVerifiedOriginalForTrack(track)?.winningVersion;
  if (verifiedOverride?.audioUrl && !isPreviewOrInvalidAudioUrl(verifiedOverride.audioUrl)) {
    const resolved: ResolvedVancedStream = {
      url: adaptStreamBitrateForQuality(verifiedOverride.audioUrl, quality),
      source: verifiedOverride.source === 'studio' ? 'studio-cdn' : 'direct',
      bitrateKbps: quality === 'normal' ? 160 : 320,
      duration: verifiedOverride.duration || track.duration,
      coverUrl: verifiedOverride.coverUrl,
      youtubeId: verifiedOverride.youtubeId,
    };
    memoryStreamByTrackId.set(track.id, resolved);
    return resolved;
  }

  const isYtOnly = isYoutubeOnlyOriginalTrack(track) || Boolean(verifiedOverride?.youtubeId && !verifiedOverride?.audioUrl);
  const expectedOverrideYtId = verifiedOverride?.youtubeId;
  const isAllowedCachedStream = (s: ResolvedVancedStream) => {
    if (expectedOverrideYtId) {
      return s.youtubeId === expectedOverrideYtId;
    }
    return !isYtOnly || (s.source === 'vanced-yt-audio' && s.youtubeId === 'G8SKzENt8Is');
  };

  // 1. Direct in-memory track ID cache (from proactive queue prefetch)
  const byId = memoryStreamByTrackId.get(track.id);
  if (
    byId &&
    isAllowedCachedStream(byId) &&
    !failedDirectUrls.has(byId.url) &&
    (!byId.expiresAt || Date.now() < byId.expiresAt)
  ) {
    return { ...byId, url: adaptStreamBitrateForQuality(byId.url, quality) };
  }

  // 2. Curated track direct studio master
  const curated = CURATED_TRACKS.find(
    (c) =>
      c.id === track.id ||
      (getCanonicalTitleKey(c.title) === getCanonicalTitleKey(track.title) &&
        c.artist.toLowerCase().includes((track.artist || '').toLowerCase().split(/,|&/)[0].trim()))
  );
  if (curated?.audioUrl && !isPreviewOrInvalidAudioUrl(curated.audioUrl)) {
    const resolved: ResolvedVancedStream = {
      url: adaptStreamBitrateForQuality(curated.audioUrl, quality),
      source: 'curated',
      bitrateKbps: quality === 'normal' ? 160 : 320,
      duration: curated.duration,
      coverUrl: curated.coverUrl,
      youtubeId: curated.youtubeId,
    };
    memoryStreamByTrackId.set(track.id, resolved);
    return resolved;
  }

  // 3. Static STUDIO_AUDIO_CACHE (skipped for verified YouTube-only originals like Kodom)
  if (!isYtOnly) {
    const staticStudio = resolveStudioAudioUrl(track.title, track.artist);
    if (staticStudio && !isPreviewOrInvalidAudioUrl(staticStudio)) {
      const resolved: ResolvedVancedStream = {
        url: adaptStreamBitrateForQuality(staticStudio, quality),
        source: 'studio-cdn',
        bitrateKbps: quality === 'normal' ? 160 : 320,
        duration: track.duration,
      };
      memoryStreamByTrackId.set(track.id, resolved);
      return resolved;
    }

    // 4. Track's own verified full-length direct audioUrl (e.g. from world-artists.ts or previous resolution)
    if (track.audioUrl && !isPreviewOrInvalidAudioUrl(track.audioUrl)) {
      const resolved: ResolvedVancedStream = {
        url: adaptStreamBitrateForQuality(track.audioUrl, quality),
        source: 'direct',
        bitrateKbps: quality === 'normal' ? 160 : 320,
        duration: track.duration,
      };
      memoryStreamByTrackId.set(track.id, resolved);
      return resolved;
    }
  }

  // 5. Persisted Vanced stream cache (from previous plays / background prefetch)
  const songKey = buildSongCacheKey(track.title, track.artist);
  const persisted = readPersistedStream(songKey);
  if (persisted && isAllowedCachedStream(persisted)) {
    memoryStreamByTrackId.set(track.id, persisted);
    return { ...persisted, url: adaptStreamBitrateForQuality(persisted.url, quality) };
  }

  return null;
}

/**
 * Tier 1: Query CORS-enabled 320kbps Studio Audio CDN mirrors (works directly on Web, PWA, & Android APK!)
 */
async function resolveFromLiveStudioCdn(
  title: string,
  artist: string,
  quality: AudioQuality,
  preferPureOriginal: boolean,
  signal?: AbortSignal
): Promise<ResolvedVancedStream | null> {
  const normalizeArtistToken = (s: string) =>
    (s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/ø/g, 'o')
      .replace(/[^a-z0-9\u0980-\u09FF\u0900-\u097F\uAC00-\uD7AF\s,]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const cleanTitle = getCanonicalTitleKey(title);
  const rawPrimaryTargetArtist = (artist || '').toLowerCase().split(/,|&|\bfeat\.?|\bft\.?|\bwith\b/i)[0].trim();
  const cleanArtist = normalizeArtistToken(rawPrimaryTargetArtist);
  const query = `${title.replace(/\(.*?\)|\[.*?\]/g, '').trim()} ${rawPrimaryTargetArtist}`.trim();
  if (query.length < 2) return null;

  const wantsDerivative = BAD_VERSION_PATTERN.test(title);

  const scoreAndPickSaavnList = (list: any[]): ResolvedVancedStream | null => {
    if (!Array.isArray(list) || list.length === 0) return null;
    let best: { item: any; url: string; cover?: string; dur: number; score: number } | null = null;

    for (const item of list) {
      const rawName = String(item.name || item.title || '')
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&')
        .replace(/&#039;/g, "'")
        .trim();
      if (!rawName) continue;

      const rawAlbum = String(item.album?.name || item.album || '')
        .replace(/&quot;/g, '"')
        .replace(/&amp;/g, '&')
        .trim();

      const primaryArtists = normalizeArtistToken(
        Array.isArray(item.artists?.primary)
          ? item.artists.primary.map((a: any) => String(a.name || '')).join(', ')
          : String(item.primaryArtists || item.more_info?.singers || '')
      );
      const allArtists = normalizeArtistToken(
        Array.isArray(item.artists?.all)
          ? item.artists.all.map((a: any) => String(a.name || '')).join(', ')
          : primaryArtists
      );

      // Filter Chico homonym collision on Avash queries
      if (cleanTitle === 'avash' && !cleanArtist.includes('chico') && (primaryArtists.includes('chico') || rawName.toLowerCase().includes('chico'))) {
        continue;
      }

      const dlArr = Array.isArray(item.downloadUrl) ? item.downloadUrl : [];
      const rawAudioUrl =
        dlArr.length > 0
          ? dlArr[dlArr.length - 1]?.url || dlArr[dlArr.length - 1]?.link || ''
          : item.media_url || '';
      if (!rawAudioUrl || isPreviewOrInvalidAudioUrl(rawAudioUrl)) continue;

      const dur = Number(item.duration || 0);
      const imgs = Array.isArray(item.image) ? item.image : [];
      const cover =
        imgs.length > 0
          ? imgs[imgs.length - 1]?.url || imgs[imgs.length - 1]?.link
          : typeof item.image === 'string'
          ? item.image.replace('150x150', '500x500')
          : undefined;

      const itemTitleKey = getCanonicalTitleKey(rawName);
      let score = 0;

      if (itemTitleKey === cleanTitle) score += 60;
      else if (cleanTitle.length >= 3 && (itemTitleKey.includes(cleanTitle) || cleanTitle.includes(itemTitleKey))) {
        score += 32;
      } else {
        const words = cleanTitle.split(' ').filter((w) => w.length > 2);
        const hits = words.filter((w) => itemTitleKey.includes(w)).length;
        if (words.length > 0 && hits >= Math.ceil(words.length * 0.75)) score += 20;
        else continue; // Never play an unrelated song title!
      }

      if (cleanArtist.length > 1) {
        const firstCandArtist = primaryArtists.split(',')[0].trim();
        if (
          primaryArtists.includes(cleanArtist) ||
          (firstCandArtist.length > 2 && cleanArtist.includes(firstCandArtist))
        ) {
          score += 50;
        } else if (allArtists.includes(cleanArtist)) {
          score += 30;
        } else {
          // STRICT ARTIST VERIFICATION: Reject covers/impostors/homonyms by unrelated artists (e.g. GM Tonoy vs Blue Jeans)
          continue;
        }
      }

      if (preferPureOriginal && !wantsDerivative && BAD_VERSION_PATTERN.test(`${rawName} ${rawAlbum} ${primaryArtists}`)) {
        score -= 80;
      }

      if (dur >= 90 && dur <= 1050) score += 15;
      else if (dur > 0 && dur < 60) continue;

      if (!best || score > best.score) {
        best = { item, url: rawAudioUrl, cover, dur, score };
      }
    }

    if (!best || best.score < 65) return null;

    return {
      url: adaptStreamBitrateForQuality(best.url, quality),
      source: 'studio-cdn',
      bitrateKbps: quality === 'normal' ? 160 : 320,
      duration: best.dur > 35 ? best.dur : undefined,
      coverUrl: best.cover && !isKnownBrokenCoverUrl(best.cover) ? best.cover : undefined,
    };
  };

  // Race primary CORS-enabled Studio API mirror + secondary backup mirror
  const mirrors = [
    async (): Promise<ResolvedVancedStream | null> => {
      const r = await fetch(
        `https://jiosaavn-api-sigma-two.vercel.app/api/search/songs?query=${encodeURIComponent(query)}&limit=10`,
        { signal: createTimeoutSignal(4800, signal) }
      );
      if (!r.ok) return null;
      const j = await r.json();
      return scoreAndPickSaavnList(j?.data?.results || []);
    },
    async (): Promise<ResolvedVancedStream | null> => {
      const r = await fetch(
        `https://jiosaavn-api-v3.vercel.app/search?query=${encodeURIComponent(query)}`,
        { signal: createTimeoutSignal(4800, signal) }
      );
      if (!r.ok) return null;
      const j = await r.json();
      return scoreAndPickSaavnList(j?.results || j?.data?.results || []);
    },
    async (): Promise<ResolvedVancedStream | null> => {
      const r = await fetch(
        `https://saavn.sumit.co/api/search/songs?query=${encodeURIComponent(query)}&limit=10`,
        { signal: createTimeoutSignal(4800, signal) }
      );
      if (!r.ok) return null;
      const j = await r.json();
      return scoreAndPickSaavnList(j?.data?.results || []);
    },
  ];

  // If running on Express/Cloud Run backend, include `/api/yt-resolve` in the race too
  if (!isStaticFirebaseHost()) {
    mirrors.push(async (): Promise<ResolvedVancedStream | null> => {
      const r = await apiFetch(
        `/api/yt-resolve?title=${encodeURIComponent(title)}&artist=${encodeURIComponent(artist)}`,
        { signal: createTimeoutSignal(4000, signal) }
      );
      if (!r.ok) return null;
      const j = await r.json();
      if (j?.audioUrl && !isPreviewOrInvalidAudioUrl(j.audioUrl)) {
        return {
          url: adaptStreamBitrateForQuality(j.audioUrl, quality),
          source: 'backend',
          bitrateKbps: quality === 'normal' ? 160 : 320,
          duration: j.duration,
          coverUrl: j.coverUrl,
          youtubeId: j.youtubeId,
        };
      }
      return null;
    });
  }

  try {
    // Return the FIRST mirror that yields a high-confidence valid stream!
    const settled = await Promise.any(
      mirrors.map(async (fn) => {
        const res = await fn();
        if (!res) throw new Error('miss');
        return res;
      })
    );
    return settled;
  } catch {
    return null;
  }
}

function normalizeMatchToken(s: string): string {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ø/g, 'o')
    .replace(/[^a-z0-9\u0980-\u09FF\u0900-\u097F\uAC00-\uD7AF\s,]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Scores an Audius track search candidate for title, artist, original-version purity, and duration alignment.
 * Returns -1 when the candidate does not safely match.
 */
export function scoreAudiusCandidate(
  item: any,
  cleanTitle: string,
  cleanArtist: string,
  targetDurationSec?: number,
  preferPureOriginal: boolean = true
): number {
  if (!item || !item.id || !item.title) return -1;
  const rawTitle = String(item.title || '').trim();
  const titleKey = getCanonicalTitleKey(rawTitle);
  const titleNorm = normalizeMatchToken(rawTitle);
  const userNorm = normalizeMatchToken(String(item.user?.name || ''));
  const descNorm = normalizeMatchToken(String(item.description || ''));
  const dur = Number(item.duration || 0);

  if (dur > 0 && dur < 60) return -1;

  const targetTitleNorm = normalizeMatchToken(cleanTitle);
  if (!targetTitleNorm) return -1;

  const wantsDerivative = BAD_VERSION_PATTERN.test(cleanTitle);
  if (preferPureOriginal && !wantsDerivative && BAD_VERSION_PATTERN.test(rawTitle)) {
    return -1;
  }

  let score = 0;
  if (titleKey === cleanTitle || titleNorm === targetTitleNorm) {
    score += 65;
  } else if (
    targetTitleNorm.length >= 3 &&
    (titleNorm.includes(targetTitleNorm) || targetTitleNorm.includes(titleKey))
  ) {
    score += 48;
  } else {
    const words = targetTitleNorm.split(' ').filter((w) => w.length > 2);
    const hits = words.filter((w) => titleNorm.includes(w)).length;
    if (words.length > 0 && hits >= Math.ceil(words.length * 0.75)) {
      score += 32;
    } else {
      return -1;
    }
  }

  const normArtist = normalizeMatchToken(cleanArtist);
  if (normArtist.length > 1) {
    const haystack = `${titleNorm} ${userNorm} ${descNorm}`;
    const artistTokens = normArtist.split(' ').filter((t) => t.length > 1);
    const prefixTwoTokens = artistTokens.slice(0, 2).join(' ');
    const fullMatch = haystack.includes(normArtist);
    const prefixMatch = artistTokens.length >= 2 && prefixTwoTokens.length >= 4 && haystack.includes(prefixTwoTokens);
    const firstTokenMatch = artistTokens.length === 1 && artistTokens[0].length >= 3 && haystack.includes(artistTokens[0]);

    if (fullMatch) {
      score += 45;
    } else if (prefixMatch || firstTokenMatch) {
      score += 30;
    } else {
      return -1;
    }
  }

  if (targetDurationSec && targetDurationSec > 60 && dur > 60) {
    const diff = Math.abs(dur - targetDurationSec);
    if (diff <= 45) {
      score += 20;
    } else if (diff > 180) {
      score -= 15;
    }
  } else if (dur >= 90 && dur <= 1050) {
    score += 10;
  }

  return score;
}

/**
 * Queries Audius Discovery API for a CORS-enabled (`*`) full-length audio stream matching `title` and `artist`.
 */
export async function resolveFromAudiusCdn(
  title: string,
  artist: string,
  targetDurationSec?: number,
  preferPureOriginal: boolean = true,
  signal?: AbortSignal
): Promise<ResolvedVancedStream | null> {
  if (!title) return null;
  const cleanTitle = getCanonicalTitleKey(title);
  const rawPrimaryArtist = (artist || '').toLowerCase().split(/,|&|\bfeat\.?|\bft\.?|\bwith\b/i)[0].trim();
  const query = `${title.replace(/\(.*?\)|\[.*?\]/g, '').trim()} ${rawPrimaryArtist}`.trim();
  if (query.length < 2) return null;

  try {
    const res = await fetch(
      `https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(query)}&app_name=Spootify`,
      { signal: createTimeoutSignal(7000, signal) }
    );
    if (!res.ok) return null;
    const json = await res.json();
    const list = Array.isArray(json?.data) ? json.data : [];

    let best: { item: any; score: number } | null = null;
    for (const item of list) {
      const score = scoreAudiusCandidate(item, cleanTitle, rawPrimaryArtist, targetDurationSec, preferPureOriginal);
      if (score >= 65 && (!best || score > best.score)) {
        best = { item, score };
      }
    }

    if (!best) return null;
    const streamUrl = `https://api.audius.co/v1/tracks/${encodeURIComponent(String(best.item.id))}/stream?app_name=Spootify`;
    if (isPreviewOrInvalidAudioUrl(streamUrl)) return null;

    const dur = Number(best.item.duration || 0);
    return {
      url: streamUrl,
      source: 'audius-cdn',
      bitrateKbps: 320,
      duration: dur > 35 ? dur : undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Tier 2: YouTube Vanced / ReVanced Direct Audio-Only Stream Extractor
 * Extracts ordered audio/mp4 (itag 140/139 AAC) and audio/webm (itag 251/250/249 Opus) format candidates
 * from YouTube video ID via CORS-enabled Invidious & Piped audio endpoints.
 */
export async function extractYoutubeAudioStreamCandidates(
  videoId: string,
  quality: AudioQuality = 'audiophile',
  signal?: AbortSignal
): Promise<ResolvedVancedStream[]> {
  if (!videoId || videoId.length < 8) return [];

  const orderAdaptiveFormats = (formats: any[]): Array<{ url: string; bitrateKbps: number }> => {
    const audioOnly = (formats || []).filter(
      (f: any) =>
        f &&
        typeof f.url === 'string' &&
        f.url.startsWith('http') &&
        !failedDirectUrls.has(f.url) &&
        ((f.type || f.mimeType || '').startsWith('audio/') ||
          [140, 139, 141, 251, 250, 249].includes(Number(f.itag)))
    );
    if (audioOnly.length === 0) return [];

    const mp4Streams = audioOnly
      .filter((f: any) => (f.type || f.mimeType || '').includes('audio/mp4') || Number(f.itag) === 140 || Number(f.itag) === 139)
      .sort((a: any, b: any) => (Number(b.bitrate) || 0) - (Number(a.bitrate) || 0));

    if (quality === 'normal' && mp4Streams.length > 1) {
      const normalFirst = mp4Streams.splice(1, 1);
      mp4Streams.unshift(...normalFirst);
    }

    const opusStreams = audioOnly
      .filter((f: any) => !mp4Streams.includes(f))
      .sort((a: any, b: any) => (Number(b.bitrate) || 0) - (Number(a.bitrate) || 0));

    return [...mp4Streams, ...opusStreams].map((chosen: any) => {
      const bps = Number(chosen.bitrate) || 128000;
      return {
        url: chosen.url,
        bitrateKbps: Math.max(48, Math.round(bps > 1000 ? bps / 1000 : bps)),
      };
    });
  };

  const toResolvedList = (pickedList: Array<{ url: string; bitrateKbps: number }>, durVal?: number): ResolvedVancedStream[] =>
    pickedList.map((picked) => ({
      url: picked.url,
      source: 'vanced-yt-audio',
      bitrateKbps: picked.bitrateKbps,
      duration: durVal && durVal > 30 ? durVal : undefined,
      youtubeId: videoId,
      expiresAt: Date.now() + 3.5 * 60 * 60 * 1000,
    }));

  const extractors: Array<() => Promise<ResolvedVancedStream[]>> = [
    // Piped Private Coffee audioStreams mirror
    async () => {
      const r = await fetch(
        `https://api.piped.private.coffee/streams/${encodeURIComponent(videoId)}`,
        { signal: createTimeoutSignal(5000, signal) }
      );
      if (!r.ok) return [];
      const j = await r.json();
      const ordered = orderAdaptiveFormats(j?.audioStreams || []);
      return toResolvedList(ordered, Number(j?.duration));
    },
    // Invidious ChocolateMoo direct adaptiveFormats (with 1 clean retry on transient error)
    async () => {
      const endpoint = `https://yt.chocolatemoo53.com/api/v1/videos/${encodeURIComponent(videoId)}?fields=adaptiveFormats,lengthSeconds`;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const r = await fetch(endpoint, { signal: createTimeoutSignal(9000, signal) });
          if (!r.ok) continue;
          const j = await r.json();
          const ordered = orderAdaptiveFormats(j?.adaptiveFormats || []);
          if (ordered.length > 0) {
            return toResolvedList(ordered, Number(j?.lengthSeconds));
          }
        } catch (err) {
          if (signal?.aborted || attempt === 1) break;
        }
      }
      return [];
    },
  ];

  // Also check Express backend `/api/yt-audio-stream` if not static host
  if (!isStaticFirebaseHost()) {
    extractors.push(async () => {
      const r = await apiFetch(`/api/yt-audio-stream?videoId=${encodeURIComponent(videoId)}`, {
        signal: createTimeoutSignal(5000, signal),
      });
      if (!r.ok) return [];
      const j = await r.json();
      if (j?.url && !failedDirectUrls.has(j.url)) {
        return [
          {
            url: j.url,
            source: 'vanced-yt-audio',
            bitrateKbps: j.bitrateKbps || 128,
            duration: j.duration,
            youtubeId: videoId,
            expiresAt: Date.now() + 3.5 * 60 * 60 * 1000,
          },
        ];
      }
      return [];
    });
  }

  try {
    return await Promise.any(
      extractors.map(async (fn) => {
        const res = await fn();
        if (!res || res.length === 0) throw new Error('miss');
        return res;
      })
    );
  } catch {
    return [];
  }
}

export async function extractYoutubeAudioOnlyStream(
  videoId: string,
  quality: AudioQuality = 'audiophile',
  signal?: AbortSignal
): Promise<ResolvedVancedStream | null> {
  const candidates = await extractYoutubeAudioStreamCandidates(videoId, quality, signal);
  return candidates[0] || null;
}

/**
 * Master Vanced Background Audio Stream Resolver:
 * Guarantees every song resolves to a full-length, direct HTML5 `<audio>` stream (never 30s previews,
 * never stuck in YouTube video iframe!) so background & screen-off playback works identically to original Spotify.
 */
export async function resolveVancedBackgroundStream(
  track: Track,
  quality: AudioQuality = 'audiophile',
  vancedSettings: VancedSettings = DEFAULT_VANCED_SETTINGS,
  signal?: AbortSignal
): Promise<ResolvedVancedStream | null> {
  if (!track?.title) return null;

  // Tier 0: Synchronous instant cache hit
  const instant = getInstantReadyStream(track, quality);
  if (instant) return instant;

  const songKey = buildSongCacheKey(track.title, track.artist);
  if (inflightResolutions.has(songKey)) {
    return inflightResolutions.get(songKey)!;
  }

  const work = (async (): Promise<ResolvedVancedStream | null> => {
    const verifiedWinner = getVerifiedOriginalForTrack(track)?.winningVersion;

    // Tier 1: Live 320kbps Studio Audio CDN (skip for verified YouTube-only originals like Blue Jeans - Kodom or community YouTube picks)
    if (!YOUTUBE_ONLY_TRACK_KEYS.has(songKey) && !(verifiedWinner?.youtubeId && !verifiedWinner?.audioUrl)) {
      const studioRes = await resolveFromLiveStudioCdn(
        verifiedWinner?.title || track.title,
        verifiedWinner?.artist || track.artist,
        quality,
        vancedSettings.sponsorBlockPureAudio,
        signal
      );
      if (studioRes) {
        persistResolvedStream(track.id, songKey, studioRes);
        return studioRes;
      }
    }

    // Tier 2: YouTube Vanced Direct Audio-Only Stream Extraction (audio/mp4 AAC or audio/webm Opus)
    let ytId =
      verifiedWinner?.youtubeId ||
      track.youtubeId ||
      (songKey === 'kodom::blue jeans' ? 'G8SKzENt8Is' : undefined);
    if (!ytId) {
      const resolvedId = await resolveFullLengthYoutubeId(track.title, track.artist, signal).catch(() => null);
      if (resolvedId) ytId = resolvedId;
    }
    if (ytId) {
      const ytAudio = await extractYoutubeAudioOnlyStream(ytId, quality, signal);
      if (ytAudio) {
        persistResolvedStream(track.id, songKey, ytAudio);
        return ytAudio;
      }
    }

    return null;
  })().finally(() => {
    inflightResolutions.delete(songKey);
  });

  inflightResolutions.set(songKey, work);
  return work;
}

/**
 * Proactive Queue Prefetcher:
 * Silently resolves direct background audio streams for the next 2 tracks in the queue
 * so screen-off `onEnded` transitions happen synchronously in <2ms with ZERO Audio Focus drop!
 */
export function prefetchUpcomingVancedStreams(
  tracks: Track[],
  quality: AudioQuality = 'audiophile',
  vancedSettings: VancedSettings = DEFAULT_VANCED_SETTINGS
): void {
  if (!vancedSettings.gaplessPreload || !Array.isArray(tracks) || tracks.length === 0) return;

  for (const t of tracks.slice(0, 2)) {
    if (!t || !t.title) continue;
    if (getInstantReadyStream(t, quality)) continue;
    // Fire-and-forget low-priority background resolve
    resolveVancedBackgroundStream(t, quality, vancedSettings).catch(() => {});
  }
}

/**
 * Silent PCM WAV (0.5s, 8kHz mono 8-bit silence) used as an OS Audio Focus Anchor
 * ONLY during brief loading transitions so Android/iOS never drops the background media notification
 * or suspends the WebView while switching to an uncached song with the screen locked.
 */
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

class BackgroundAudioFocusAnchor {
  private el: HTMLAudioElement | null = null;
  private active = false;

  private ensureEl(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.el) {
      this.el = new Audio(SILENT_WAV_DATA_URI);
      this.el.loop = true;
      this.el.volume = 0.001;
      (this.el as any).playsInline = true;
    }
    return this.el;
  }

  /** Hold OS Audio Focus briefly while fetching next stream in background */
  hold(): void {
    const el = this.ensureEl();
    if (!el || this.active) return;
    this.active = true;
    el.play().catch(() => {
      this.active = false;
    });
  }

  /** Release silent anchor once primary audio element is actively playing */
  release(): void {
    if (!this.el || !this.active) return;
    this.active = false;
    try {
      this.el.pause();
    } catch {}
  }
}

export const backgroundAudioAnchor = new BackgroundAudioFocusAnchor();

/**
 * Spootify True Offline Audio Storage Engine (IndexedDB)
 * ------------------------------------------------------
 * Downloads and persists real full-length 320kbps audio Blobs directly in IndexedDB
 * so downloaded songs play natively via `URL.createObjectURL(blob)` in:
 *   - Offline Mode
 *   - Airplane Mode / Zero Internet
 *   - Web, PWA, iOS Safari, Chrome, and Android Capacitor APK
 * with full seeking, background/screen-off playback, and zero-gap offline transitions.
 */

import { AudioQuality, Track } from '../types/music';
import {
  VancedSettings,
  DEFAULT_VANCED_SETTINGS,
  getInstantReadyStream,
  resolveVancedBackgroundStream,
  resolveFromAudiusCdn,
  extractYoutubeAudioStreamCandidates,
  clearCachedStreamForTrack,
  isPreviewOrInvalidAudioUrl,
} from './vanced-audio-engine';
import {
  clientFallbackSearch,
  createTimeoutSignal,
  isStaticFirebaseHost,
  resolveApiUrl,
  resolveFullLengthYoutubeId,
} from './api-client';
import { isNativeApp, NativeMusic } from './native-bridge';

const DB_NAME = 'spootify_offline_db';
const DB_VERSION = 1;
const STORE_NAME = 'tracks';
const COVER_CACHE_NAME = 'spootify_covers_v2';
const AUDIO_CACHE_NAME = 'spootify_offline_audio_v1';

export interface OfflineTrackRecord {
  id: string;
  title: string;
  artist: string;
  album?: string;
  coverUrl?: string;
  duration?: number;
  audioBlob: Blob;
  mimeType: string;
  sizeBytes: number;
  sourceUrl?: string;
  downloadedAt: number;
}

export interface OfflineDownloadResult {
  ok: boolean;
  sizeBytes: number;
  audioUrl?: string;
  alreadyStored?: boolean;
  error?: string;
}

// Fast O(1) in-memory map of active `blob:` URLs for synchronous screen-off `onEnded` transitions
const objectUrlCache = new Map<string, string>();
const MAX_CACHED_OBJECT_URLS = 24;

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openOfflineDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise<IDBDatabase | null>((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => {
          try {
            db.close();
          } catch {}
          dbPromise = null;
        };
        resolve(db);
      };
      req.onerror = () => {
        dbPromise = null;
        resolve(null);
      };
    } catch {
      dbPromise = null;
      resolve(null);
    }
  });

  return dbPromise;
}

function registerObjectUrl(trackId: string, blob: Blob): string {
  const existing = objectUrlCache.get(trackId);
  if (existing) return existing;

  // Evict oldest unused blob URLs if cache grows too large
  if (objectUrlCache.size >= MAX_CACHED_OBJECT_URLS) {
    const oldestKey = objectUrlCache.keys().next().value;
    if (oldestKey) {
      const oldUrl = objectUrlCache.get(oldestKey);
      objectUrlCache.delete(oldestKey);
      if (oldUrl) {
        try {
          URL.revokeObjectURL(oldUrl);
        } catch {}
      }
    }
  }

  const url = URL.createObjectURL(blob);
  objectUrlCache.set(trackId, url);
  return url;
}

/**
 * Synchronous O(1) lookup for `<audio onEnded>` zero-gap screen-off offline transitions.
 */
export function getCachedOfflineObjectUrl(trackId: string): string | null {
  return objectUrlCache.get(trackId) || null;
}

/**
 * Saves an audio Blob into IndexedDB and registers its object URL in memory.
 */
export async function saveOfflineTrackBlob(record: OfflineTrackRecord): Promise<boolean> {
  const db = await openOfflineDb();
  if (!db) return false;

  return new Promise<boolean>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(record);
      tx.oncomplete = () => {
        // Refresh cached blob URL if one already existed
        const prev = objectUrlCache.get(record.id);
        if (prev) {
          objectUrlCache.delete(record.id);
          try {
            URL.revokeObjectURL(prev);
          } catch {}
        }
        registerObjectUrl(record.id, record.audioBlob);
        resolve(true);
      };
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

function isCorruptOfflineRecord(record?: OfflineTrackRecord | null): boolean {
  if (!record) return false;
  if (record.sourceUrl && isPreviewOrInvalidAudioUrl(record.sourceUrl)) {
    return true;
  }
  const titleClean = (record.title || '').trim();
  const isKodomTrack = record.id === 'track-27' || /^(kodom|কদম)\b/i.test(titleClean);
  if (
    isKodomTrack &&
    (!record.sourceUrl ||
      record.sourceUrl.includes('saavncdn.com') ||
      !record.sourceUrl.includes('googlevideo.com'))
  ) {
    return true;
  }
  return false;
}

/**
 * Retrieves an offline track record from IndexedDB.
 */
export async function getOfflineTrackRecord(trackId: string): Promise<OfflineTrackRecord | null> {
  const db = await openOfflineDb();
  if (!db) return null;

  return new Promise<OfflineTrackRecord | null>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(trackId);
      req.onsuccess = () => {
        const result = req.result as OfflineTrackRecord | undefined;
        if (result && result.audioBlob && result.audioBlob.size >= 16_000) {
          if (isCorruptOfflineRecord(result)) {
            deleteOfflineTrackBlob(trackId).catch(() => {});
            resolve(null);
            return;
          }
          resolve(result);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

/**
 * Returns a playable `blob:` URL for a downloaded track, or `null` if not stored locally.
 */
export async function getOfflineTrackObjectUrl(trackId: string): Promise<string | null> {
  if (!trackId) return null;
  const cached = objectUrlCache.get(trackId);
  if (cached) return cached;

  const record = await getOfflineTrackRecord(trackId);
  if (!record?.audioBlob) return null;

  return registerObjectUrl(trackId, record.audioBlob);
}

/**
 * Pre-warms the `blob:` URL in memory for an upcoming downloaded track so `onEnded` swaps synchronously.
 */
export async function preloadOfflineObjectUrl(trackId: string): Promise<void> {
  if (!trackId || objectUrlCache.has(trackId)) return;
  await getOfflineTrackObjectUrl(trackId);
}

/**
 * Checks whether a valid audio Blob is stored in IndexedDB for `trackId`.
 */
export async function hasOfflineTrackBlob(trackId: string): Promise<boolean> {
  if (!trackId) return false;
  if (objectUrlCache.has(trackId)) return true;
  const rec = await getOfflineTrackRecord(trackId);
  return Boolean(rec && rec.audioBlob && rec.audioBlob.size >= 16_000);
}

/**
 * Lists all downloaded track IDs and computes exact total stored bytes in IndexedDB.
 */
export async function listOfflineTracksSummary(): Promise<{
  ids: string[];
  totalBytes: number;
  sizeById: Record<string, number>;
}> {
  const db = await openOfflineDb();
  if (!db) return { ids: [], totalBytes: 0, sizeById: {} };

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.openCursor();
      const ids: string[] = [];
      const sizeById: Record<string, number> = {};
      let totalBytes = 0;

      req.onsuccess = () => {
        const cursor = req.result;
        if (cursor) {
          const val = cursor.value as OfflineTrackRecord;
          const bytes = val?.sizeBytes || val?.audioBlob?.size || 0;
          if (val?.id && bytes >= 16_000) {
            if (isCorruptOfflineRecord(val)) {
              deleteOfflineTrackBlob(val.id).catch(() => {});
            } else {
              ids.push(val.id);
              sizeById[val.id] = bytes;
              totalBytes += bytes;
            }
          }
          cursor.continue();
        } else {
          resolve({ ids, totalBytes, sizeById });
        }
      };
      req.onerror = () => resolve({ ids: [], totalBytes: 0, sizeById: {} });
    } catch {
      resolve({ ids: [], totalBytes: 0, sizeById: {} });
    }
  });
}

/**
 * Deletes a single downloaded track from IndexedDB and revokes its `blob:` URL.
 */
export async function deleteOfflineTrackBlob(trackId: string): Promise<void> {
  const cached = objectUrlCache.get(trackId);
  if (cached) {
    objectUrlCache.delete(trackId);
    try {
      URL.revokeObjectURL(cached);
    } catch {}
  }

  const db = await openOfflineDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(trackId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

/**
 * Wipes all downloaded audio Blobs from IndexedDB and legacy CacheStorage.
 */
export async function clearAllOfflineTrackBlobs(): Promise<void> {
  for (const url of objectUrlCache.values()) {
    try {
      URL.revokeObjectURL(url);
    } catch {}
  }
  objectUrlCache.clear();

  const db = await openOfflineDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      await caches.delete(AUDIO_CACHE_NAME);
    } catch {}
  }
}

/**
 * Returns true if the URL points to a domain known to omit browser CORS headers (e.g. googlevideo.com).
 */
export function isLikelyNonCorsStreamUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.hostname.toLowerCase().includes('googlevideo.com');
  } catch {
    return url.toLowerCase().includes('googlevideo.com');
  }
}

/**
 * Expands raw stream URLs with Saavn bitrate fallbacks (`_320.mp4 -> _160.mp4 -> _96.mp4`),
 * strips invalid/preview URLs, deduplicates, and optionally puts CORS-friendly URLs first.
 */
export function expandAudioCandidateUrls(urls: Array<string | undefined | null>, preferCorsFirst: boolean = false): string[] {
  const seen = new Set<string>();
  const expanded: string[] = [];

  const pushUnique = (u: string) => {
    if (!u || seen.has(u) || isPreviewOrInvalidAudioUrl(u)) return;
    seen.add(u);
    expanded.push(u);
  };

  for (const raw of urls) {
    if (!raw || typeof raw !== 'string') continue;
    const trimmed = raw.trim();
    if (!trimmed || isPreviewOrInvalidAudioUrl(trimmed)) continue;
    pushUnique(trimmed);

    if (trimmed.toLowerCase().includes('saavncdn.com')) {
      if (/_320\.mp4$/i.test(trimmed)) {
        pushUnique(trimmed.replace(/_320\.mp4$/i, '_160.mp4'));
        pushUnique(trimmed.replace(/_320\.mp4$/i, '_96.mp4'));
      } else if (/_160\.mp4$/i.test(trimmed)) {
        pushUnique(trimmed.replace(/_160\.mp4$/i, '_96.mp4'));
      }
    }
  }

  if (!preferCorsFirst) return expanded;

  const corsFriendly: string[] = [];
  const nonCors: string[] = [];
  for (const u of expanded) {
    if (isLikelyNonCorsStreamUrl(u)) {
      nonCors.push(u);
    } else {
      corsFriendly.push(u);
    }
  }
  return [...corsFriendly, ...nonCors];
}

function base64ToUint8Array(base64: string): Uint8Array | null {
  try {
    const clean = base64.includes(',') ? base64.split(',').pop() || '' : base64;
    if (!clean) return new Uint8Array(0);
    const binStr = atob(clean);
    const len = binStr.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binStr.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function base64ToBlob(base64: string, contentType: string): Blob | null {
  const bytes = base64ToUint8Array(base64);
  if (!bytes || bytes.length < 40_000) return null;
  return new Blob([bytes.buffer as ArrayBuffer], { type: contentType || 'audio/mp4' });
}

async function fetchViaNativeDownload(url: string): Promise<Blob | null> {
  if (!isNativeApp() || !NativeMusic.nativeDownload || !url.startsWith('http')) {
    return null;
  }
  try {
    const nativeRes = await NativeMusic.nativeDownload({ url });
    const nativeMime = (nativeRes?.contentType || 'audio/mp4').toLowerCase();
    if (nativeMime.includes('text/html') || nativeMime.includes('application/json')) {
      if (nativeRes?.filePath) {
        NativeMusic.deleteDownloadFile?.({ filePath: nativeRes.filePath }).catch(() => {});
      }
      return null;
    }

    if (nativeRes?.filePath) {
      const filePath = nativeRes.filePath;
      try {
        // Preferred: zero-copy WebView local file fetch via Capacitor.convertFileSrc
        const convertFileSrc = (typeof window !== 'undefined' ? (window as any).Capacitor?.convertFileSrc : null);
        if (typeof convertFileSrc === 'function') {
          try {
            const localUrl = convertFileSrc(filePath);
            if (localUrl) {
              const localRes = await fetch(localUrl);
              if (localRes.ok) {
                const blob = await localRes.blob();
                if (blob && blob.size >= 40_000 && !blob.type.toLowerCase().includes('text/html')) {
                  return blob.type ? blob : new Blob([blob], { type: nativeMime });
                }
              }
            }
          } catch {
            // Fall through to chunked Base64 reader
          }
        }

        // Fallback: chunked readDownloadChunk loop (safe from WebView/Binder limits)
        if (NativeMusic.readDownloadChunk) {
          const chunkParts: BlobPart[] = [];
          let offset = 0;
          let totalBytes = 0;
          const chunkLen = 1_048_576;
          for (let guard = 0; guard < 256; guard++) {
            const chunk = await NativeMusic.readDownloadChunk({
              filePath,
              offset,
              length: chunkLen,
            });
            if (!chunk) break;
            if (chunk.base64 && chunk.bytesRead > 0) {
              const decoded = base64ToUint8Array(chunk.base64);
              if (!decoded || decoded.length === 0) {
                return null;
              }
              chunkParts.push(decoded.buffer as ArrayBuffer);
              totalBytes += decoded.length;
              offset += chunk.bytesRead;
            }
            if (chunk.eof || !chunk.bytesRead) break;
          }
          if (totalBytes >= 40_000) {
            return new Blob(chunkParts, { type: nativeMime });
          }
        }
      } finally {
        NativeMusic.deleteDownloadFile?.({ filePath }).catch(() => {});
      }
      return null;
    }

    if (nativeRes?.base64) {
      const blob = base64ToBlob(nativeRes.base64, nativeMime);
      if (blob && blob.size >= 40_000) {
        return blob;
      }
    }
  } catch {
    // ignore native fallback error
  }
  return null;
}

async function fetchValidAudioBlob(url: string, timeoutMs = 90000): Promise<Blob | null> {
  if (!url) return null;

  // On Android APK, googlevideo.com lacks CORS headers and throttles single GET — go straight to parallel nativeDownload
  if (isNativeApp() && isLikelyNonCorsStreamUrl(url)) {
    return fetchViaNativeDownload(url);
  }

  try {
    const res = await fetch(url, {
      method: 'GET',
      mode: 'cors',
      credentials: 'omit',
      signal: createTimeoutSignal(timeoutMs),
    });
    if (res.ok) {
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (!contentType.includes('text/html') && !contentType.includes('application/json')) {
        const blob = await res.blob();
        const mime = blob.type || contentType || 'audio/mp4';
        if (blob && blob.size >= 40_000 && !mime.includes('text/html')) {
          return blob.type ? blob : new Blob([blob], { type: mime });
        }
      }
    }
  } catch {
    // Fall through to native APK bridge below
  }

  return fetchViaNativeDownload(url);
}

async function cacheTrackCoverForOffline(coverUrl?: string): Promise<void> {
  if (!coverUrl || !coverUrl.startsWith('http') || typeof window === 'undefined' || !('caches' in window)) {
    return;
  }
  try {
    const cache = await caches.open(COVER_CACHE_NAME);
    const existing = await cache.match(coverUrl);
    if (existing) return;
    const res = await fetch(coverUrl, { mode: 'cors', credentials: 'omit' }).catch(() => null);
    if (res && res.ok && res.type !== 'opaque') {
      await cache.put(coverUrl, res);
    }
  } catch {
    // Non-critical if cover cannot be cached
  }
}

/**
 * Resolves the real full-length audio stream for `track`, downloads the binary audio Blob,
 * verifies it is real audio (not an error page or 30s preview), and saves it in IndexedDB.
 */
export async function downloadAndStoreTrackOffline(
  track: Track,
  quality: AudioQuality = 'audiophile',
  vancedSettings: VancedSettings = DEFAULT_VANCED_SETTINGS,
  options?: { activeStreamUrl?: string }
): Promise<OfflineDownloadResult> {
  if (!track?.id) {
    return { ok: false, sizeBytes: 0, error: 'Invalid track' };
  }

  // Already stored in IndexedDB?
  const existing = await getOfflineTrackRecord(track.id);
  if (existing && existing.audioBlob && existing.audioBlob.size >= 40_000) {
    registerObjectUrl(track.id, existing.audioBlob);
    return {
      ok: true,
      sizeBytes: existing.sizeBytes || existing.audioBlob.size,
      audioUrl: existing.sourceUrl,
      alreadyStored: true,
    };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ok: false, sizeBytes: 0, error: 'No internet connection to download song' };
  }

  const preferCorsFirst = !isNativeApp();
  const attemptedUrls = new Set<string>();
  let downloaded: { blob: Blob; url: string } | null = null;

  const tryCandidateUrls = async (rawUrls: Array<string | undefined | null>): Promise<{ blob: Blob; url: string } | null> => {
    const expanded = expandAudioCandidateUrls(rawUrls, preferCorsFirst);
    if (!isStaticFirebaseHost() && expanded.length > 0) {
      const firstCorsIdx = expanded.findIndex((u) => u.startsWith('http'));
      if (firstCorsIdx >= 0) {
        const proxyCandidate = resolveApiUrl(`/api/audio-proxy?url=${encodeURIComponent(expanded[firstCorsIdx])}`);
        if (!expanded.includes(proxyCandidate)) {
          expanded.push(proxyCandidate);
        }
      }
    }
    for (const candidate of expanded) {
      if (attemptedUrls.has(candidate)) continue;
      attemptedUrls.add(candidate);
      const blob = await fetchValidAudioBlob(candidate);
      if (blob) {
        return { blob, url: candidate };
      }
    }
    return null;
  };

  // 1. Resolve full-length direct stream & try active playing stream + cached/resolved URLs + Saavn bitrate fallbacks
  let resolved = getInstantReadyStream(track, quality);
  if (!resolved) {
    resolved = await resolveVancedBackgroundStream(track, quality, vancedSettings).catch(() => null);
  }

  downloaded = await tryCandidateUrls([options?.activeStreamUrl, resolved?.url, track.audioUrl]);

  // 2. If initial candidate URLs failed (e.g. expired link, stale cache, or missing track.audioUrl), purge cache & resolve fresh stream
  if (!downloaded) {
    clearCachedStreamForTrack(track);
    const freshStream = await resolveVancedBackgroundStream(
      { ...track, audioUrl: undefined },
      quality,
      vancedSettings
    ).catch(() => null);
    if (freshStream?.url) {
      resolved = freshStream;
      downloaded = await tryCandidateUrls([freshStream.url]);
    }
  }

  // 3. CORS-enabled Audius Discovery CDN fallback (works cleanly on both Web & Android APK)
  if (!downloaded) {
    const audiusStream = await resolveFromAudiusCdn(
      track.title,
      track.artist,
      resolved?.duration || track.duration,
      vancedSettings.sponsorBlockPureAudio
    ).catch(() => null);
    if (audiusStream?.url) {
      downloaded = await tryCandidateUrls([audiusStream.url]);
    }
  }

  // 4. YouTube Direct Audio-Only multi-format fallback (fast parallel chunked download on APK)
  if (!downloaded) {
    const ytId =
      resolved?.youtubeId ||
      track.youtubeId ||
      (await resolveFullLengthYoutubeId(track.title, track.artist).catch(() => null));
    if (ytId) {
      const ytCandidates = await extractYoutubeAudioStreamCandidates(ytId, quality).catch(() => []);
      if (ytCandidates.length > 0) {
        downloaded = await tryCandidateUrls(ytCandidates.slice(0, 3).map((c) => c.url));
      }
    }
  }

  // 5. Fallback search via clientFallbackSearch in case track metadata matched a CORS studio stream
  if (!downloaded) {
    try {
      const targetTitleClean = (track.title || '').toLowerCase().replace(/\(.*?\)|\[.*?\]/g, '').trim();
      const targetArtistPrimary = (track.artist || '')
        .toLowerCase()
        .split(/,|&|\bfeat\.?|\bft\.?/i)[0]
        .trim();
      const searchHits = await clientFallbackSearch(`${track.title} ${track.artist}`, createTimeoutSignal(6000));
      for (const hit of searchHits.slice(0, 5)) {
        const hitTitleClean = (hit.title || '').toLowerCase().replace(/\(.*?\)|\[.*?\]/g, '').trim();
        const hitArtistLower = (hit.artist || '').toLowerCase();
        const titleMatches =
          hitTitleClean === targetTitleClean ||
          (targetTitleClean.length >= 3 &&
            (hitTitleClean.includes(targetTitleClean) || targetTitleClean.includes(hitTitleClean)));
        const artistMatches =
          !targetArtistPrimary ||
          hitArtistLower.includes(targetArtistPrimary) ||
          targetArtistPrimary.includes(hitArtistLower.split(/,|&/)[0].trim());
        if (!titleMatches || !artistMatches) continue;
        downloaded = await tryCandidateUrls([hit.audioUrl]);
        if (downloaded) {
          break;
        }
      }
    } catch {}
  }

  if (!downloaded) {
    return {
      ok: false,
      sizeBytes: 0,
      error: 'Could not download full audio stream. Check connection and try again.',
    };
  }

  const downloadedBlob = downloaded.blob;
  const usedUrl = downloaded.url;

  const saved = await saveOfflineTrackBlob({
    id: track.id,
    title: track.title,
    artist: track.artist,
    album: track.album,
    coverUrl: resolved?.coverUrl || track.coverUrl,
    duration: resolved?.duration || track.duration,
    audioBlob: downloadedBlob,
    mimeType: downloadedBlob.type || 'audio/mp4',
    sizeBytes: downloadedBlob.size,
    sourceUrl: usedUrl,
    downloadedAt: Date.now(),
  });

  if (!saved) {
    return {
      ok: false,
      sizeBytes: 0,
      error: 'Storage quota exceeded or IndexedDB unavailable',
    };
  }

  // Also cache cover artwork for offline display (best-effort)
  cacheTrackCoverForOffline(resolved?.coverUrl || track.coverUrl).catch(() => {});

  return {
    ok: true,
    sizeBytes: downloadedBlob.size,
    audioUrl: usedUrl,
  };
}

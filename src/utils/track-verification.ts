import { AudioQuality, Track } from '../types/music';
import { createTimeoutSignal, isStaticFirebaseHost, apiFetch } from './api-client';
import { getCanonicalTitleKey, getTrackCover, isKnownBrokenCoverUrl } from './player-logic';
import { extractYoutubeAudioOnlyStream, isPreviewOrInvalidAudioUrl } from './vanced-audio-engine';

export type TrackReportReason = 'mismatched' | 'fake';

export interface TrackVersionCandidate {
  candidateKey: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  coverUrl: string;
  audioUrl?: string;
  youtubeId?: string;
  source: 'studio' | 'youtube' | 'custom';
  votes?: number;
}

export interface VerifiedOriginalRecord {
  songKey: string;
  normalizedQuery: string;
  reportedTitle: string;
  reportedArtist: string;
  winningVersionKey: string;
  winningVersion: TrackVersionCandidate;
  versions: TrackVersionCandidate[];
  totalVotes: number;
  updatedAtMs: number;
}

const VERIFIED_ORIGINALS_STORAGE_KEY = 'spootify_verified_originals_v1';
const verifiedOriginalsMap = new Map<string, VerifiedOriginalRecord>();

function fnv1aHex(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function normalizeTextToken(raw: string): string {
  return (raw || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ø/g, 'o')
    .replace(/\(.*?\)|\[.*?\]/g, ' ')
    .replace(/\s*-\s*(single|remastered|remaster|deluxe|explicit|live|version|audio)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizePrimaryArtistKey(artist: string): string {
  const first = (artist || '').split(/,|&|\bfeat\.?|\bft\.?|\bwith\b|\bx\b/i)[0] || '';
  return normalizeTextToken(first);
}

/**
 * Deterministic ASCII-safe Firestore document ID (1..128 chars matching ^[a-zA-Z0-9_\-]+$).
 */
export function buildConsensusSongKey(title: string, artist: string): string {
  const cleanTitle = getCanonicalTitleKey(title || '') || normalizeTextToken(title || '');
  const cleanArtist = normalizePrimaryArtistKey(artist || '');
  const rawComposite = `${cleanTitle}::${cleanArtist}`.trim();
  const asciiSlug = rawComposite
    .replace(/[^a-z0-9]+/gi, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 72);
  const hash = fnv1aHex(rawComposite || 'track');
  return asciiSlug ? `${asciiSlug}_${hash}` : `track_${hash}`;
}

export function buildCandidateKey(
  candidate: Pick<TrackVersionCandidate, 'youtubeId' | 'audioUrl' | 'title' | 'artist'>
): string {
  if (candidate.youtubeId && /^[a-zA-Z0-9_-]{8,16}$/.test(candidate.youtubeId.trim())) {
    return `yt_${candidate.youtubeId.trim()}`;
  }
  if (candidate.audioUrl && candidate.audioUrl.trim()) {
    return `cdn_${fnv1aHex(candidate.audioUrl.trim())}`;
  }
  const slug = `${normalizeTextToken(candidate.title)}::${normalizePrimaryArtistKey(candidate.artist)}`;
  return `ver_${fnv1aHex(slug || 'candidate')}`;
}

/**
 * Extracts an 11-character YouTube video ID from standard watch, youtu.be, shorts, music.youtube, or embed URLs.
 */
export function extractYoutubeIdFromInput(input: string): string | null {
  const raw = (input || '').trim();
  if (!raw) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) {
    return raw;
  }
  const patterns = [
    /(?:youtube\.com|music\.youtube\.com)\/watch\?(?:[^#]*&)?v=([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com|youtube-nocookie\.com)\/embed\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
  ];
  for (const re of patterns) {
    const m = raw.match(re);
    if (m?.[1]) return m[1];
  }
  return null;
}

export interface RawTrackVote {
  voterId: string;
  candidateKey: string;
  candidate: TrackVersionCandidate;
  updatedAtMs: number;
}

/**
 * Deduplicates votes by voterId (latest vote wins per user) and picks the candidate chosen by the most users.
 * Breaks ties by most recent vote timestamp.
 */
export function tallyVersionVotes(votes: RawTrackVote[]): {
  winningVersion: TrackVersionCandidate;
  winningVersionKey: string;
  versions: TrackVersionCandidate[];
  totalVotes: number;
} | null {
  if (!Array.isArray(votes) || votes.length === 0) return null;

  const latestByVoter = new Map<string, RawTrackVote>();
  for (const v of votes) {
    if (!v?.voterId || !v?.candidateKey || !v?.candidate) continue;
    const prev = latestByVoter.get(v.voterId);
    if (!prev || v.updatedAtMs >= prev.updatedAtMs) {
      latestByVoter.set(v.voterId, v);
    }
  }
  if (latestByVoter.size === 0) return null;

  const buckets = new Map<
    string,
    { candidate: TrackVersionCandidate; count: number; latestMs: number }
  >();

  for (const vote of latestByVoter.values()) {
    const key = vote.candidateKey;
    const existing = buckets.get(key);
    if (!existing) {
      buckets.set(key, {
        candidate: { ...vote.candidate, candidateKey: key, votes: 1 },
        count: 1,
        latestMs: vote.updatedAtMs,
      });
    } else {
      existing.count += 1;
      if (vote.updatedAtMs >= existing.latestMs) {
        existing.latestMs = vote.updatedAtMs;
        existing.candidate = { ...vote.candidate, candidateKey: key, votes: existing.count };
      } else {
        existing.candidate.votes = existing.count;
      }
    }
  }

  const ranked = Array.from(buckets.values()).sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return b.latestMs - a.latestMs;
  });

  const winner = ranked[0];
  return {
    winningVersion: { ...winner.candidate, votes: winner.count },
    winningVersionKey: winner.candidate.candidateKey,
    versions: ranked.map((r) => ({ ...r.candidate, votes: r.count })),
    totalVotes: latestByVoter.size,
  };
}

function hydrateVerifiedOriginalsFromStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(VERIFIED_ORIGINALS_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      for (const rec of parsed) {
        if (rec?.songKey && rec?.winningVersion) {
          verifiedOriginalsMap.set(rec.songKey, rec);
        }
      }
    }
  } catch {}
}

hydrateVerifiedOriginalsFromStorage();

function persistVerifiedOriginalsToStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    const list = Array.from(verifiedOriginalsMap.values())
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
      .slice(0, 120);
    localStorage.setItem(VERIFIED_ORIGINALS_STORAGE_KEY, JSON.stringify(list));
  } catch {}
}

export function loadCachedVerifiedOriginals(): Map<string, VerifiedOriginalRecord> {
  if (verifiedOriginalsMap.size === 0) {
    hydrateVerifiedOriginalsFromStorage();
  }
  return new Map(verifiedOriginalsMap);
}

export function getAllVerifiedOriginals(): Map<string, VerifiedOriginalRecord> {
  return verifiedOriginalsMap;
}

export function setCommunityVerifiedOriginals(records: VerifiedOriginalRecord[]): void {
  if (!Array.isArray(records)) return;
  for (const rec of records) {
    if (!rec?.songKey || !rec?.winningVersion) continue;
    const existing = verifiedOriginalsMap.get(rec.songKey);
    if (!existing || rec.updatedAtMs >= existing.updatedAtMs || rec.totalVotes >= existing.totalVotes) {
      verifiedOriginalsMap.set(rec.songKey, rec);
    }
  }
  persistVerifiedOriginalsToStorage();
}

export function upsertLocalVerifiedOriginal(record: VerifiedOriginalRecord): void {
  if (!record?.songKey || !record?.winningVersion) return;
  verifiedOriginalsMap.set(record.songKey, record);
  persistVerifiedOriginalsToStorage();
}

export function getVerifiedOriginalForTrack(
  track?: Pick<Track, 'title' | 'artist'> | null
): VerifiedOriginalRecord | null {
  if (!track?.title) return null;
  const exactKey = buildConsensusSongKey(track.title, track.artist || '');
  const exactHit = verifiedOriginalsMap.get(exactKey);
  if (exactHit) return exactHit;

  const targetTitleKey = getCanonicalTitleKey(track.title);
  if (targetTitleKey.length < 2) return null;
  const targetArtistKey = normalizePrimaryArtistKey(track.artist || '');

  for (const rec of verifiedOriginalsMap.values()) {
    const repTitleKey = getCanonicalTitleKey(rec.reportedTitle || '');
    const winTitleKey = getCanonicalTitleKey(rec.winningVersion?.title || '');
    const titleMatches = repTitleKey === targetTitleKey || winTitleKey === targetTitleKey;
    if (!titleMatches) continue;
    if (!targetArtistKey) return rec;
    const repArtistKey = normalizePrimaryArtistKey(rec.reportedArtist || '');
    const winArtistKey = normalizePrimaryArtistKey(rec.winningVersion?.artist || '');
    if (
      (repArtistKey && (repArtistKey.includes(targetArtistKey) || targetArtistKey.includes(repArtistKey))) ||
      (winArtistKey && (winArtistKey.includes(targetArtistKey) || targetArtistKey.includes(winArtistKey)))
    ) {
      return rec;
    }
  }

  return null;
}

/**
 * Applies community-verified original audio, video, duration, and artwork cleanly onto a track
 * with zero extra text or tags added to title/artist.
 */
export function applyVerifiedOriginalsToTrack(
  track: Track,
  records: Map<string, VerifiedOriginalRecord> = verifiedOriginalsMap
): Track {
  if (!track || !track.title || records.size === 0) return track;

  const exactKey = buildConsensusSongKey(track.title, track.artist || '');
  let rec = records.get(exactKey);
  if (!rec) {
    const tKey = getCanonicalTitleKey(track.title);
    const aKey = normalizePrimaryArtistKey(track.artist || '');
    for (const candidateRec of records.values()) {
      const repT = getCanonicalTitleKey(candidateRec.reportedTitle || '');
      const winT = getCanonicalTitleKey(candidateRec.winningVersion?.title || '');
      if (repT !== tKey && winT !== tKey) continue;
      if (!aKey) {
        rec = candidateRec;
        break;
      }
      const repA = normalizePrimaryArtistKey(candidateRec.reportedArtist || '');
      const winA = normalizePrimaryArtistKey(candidateRec.winningVersion?.artist || '');
      if (
        (repA && (repA.includes(aKey) || aKey.includes(repA))) ||
        (winA && (winA.includes(aKey) || aKey.includes(winA)))
      ) {
        rec = candidateRec;
        break;
      }
    }
  }

  if (!rec?.winningVersion) return track;
  const win = rec.winningVersion;
  const hasGoodCover = Boolean(win.coverUrl && !isKnownBrokenCoverUrl(win.coverUrl));

  return {
    ...track,
    title: win.title?.trim() || track.title,
    artist: win.artist?.trim() || track.artist,
    album: win.album?.trim() || track.album,
    duration: win.duration > 30 ? win.duration : track.duration,
    coverUrl: hasGoodCover ? getTrackCover(win.coverUrl, win.artist || track.artist, win.title || track.title) : track.coverUrl,
    audioUrl: win.audioUrl || (win.youtubeId ? undefined : track.audioUrl),
    youtubeId: win.youtubeId || track.youtubeId,
    isLossless: true,
    bitrate: win.source === 'studio' ? '24-bit / 96kHz FLAC' : '320 kbps AAC',
  };
}

/**
 * Ensures search results reflect the community-chosen original song cleanly when searched,
 * with no unnecessary text or tags.
 */
export function mergeVerifiedOriginalsIntoSearch(
  query: string,
  tracks: Track[],
  records: Map<string, VerifiedOriginalRecord> = verifiedOriginalsMap
): Track[] {
  const qNorm = normalizeTextToken(query || '');
  const updated = (tracks || []).map((t) => applyVerifiedOriginalsToTrack(t, records));
  if (!qNorm || qNorm.length < 2 || records.size === 0) {
    return updated;
  }

  const additions: Track[] = [];
  for (const rec of records.values()) {
    const win = rec.winningVersion;
    if (!win) continue;
    const haystack = [
      rec.normalizedQuery,
      normalizeTextToken(rec.reportedTitle),
      normalizeTextToken(rec.reportedArtist),
      normalizeTextToken(win.title),
      normalizeTextToken(win.artist),
    ].join(' ');
    if (!haystack.includes(qNorm) && !qNorm.includes(normalizeTextToken(win.title))) {
      continue;
    }

    const winTitleKey = getCanonicalTitleKey(win.title || rec.reportedTitle);
    const winArtistKey = normalizePrimaryArtistKey(win.artist || rec.reportedArtist);
    const alreadyPresent = updated.some((t) => {
      if (win.youtubeId && t.youtubeId === win.youtubeId) return true;
      if (win.audioUrl && t.audioUrl === win.audioUrl) return true;
      return (
        getCanonicalTitleKey(t.title) === winTitleKey &&
        (!winArtistKey || normalizePrimaryArtistKey(t.artist) === winArtistKey)
      );
    });

    if (!alreadyPresent) {
      additions.push({
        id: `verified-${rec.songKey}`,
        title: win.title || rec.reportedTitle,
        artist: win.artist || rec.reportedArtist || 'Original Artist',
        album: win.album || `${win.title || rec.reportedTitle}`,
        duration: win.duration > 30 ? win.duration : 210,
        coverUrl: getTrackCover(win.coverUrl, win.artist || rec.reportedArtist, win.title || rec.reportedTitle),
        audioUrl: win.audioUrl,
        youtubeId: win.youtubeId,
        genre: 'Music',
        bpm: 120,
        year: new Date().getFullYear(),
        isLossless: true,
        bitrate: win.source === 'studio' ? '24-bit / 96kHz FLAC' : '320 kbps AAC',
      });
    }
  }

  return [...additions, ...updated];
}

function decodeHtmlEntities(str: string): string {
  return (str || '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#039;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

/**
 * Fetches all available playable versions of a song across Studio CDNs, YouTube Piped, and Invidious
 * so users reporting a mismatched or fake song can preview and pick the authentic original.
 */
export async function fetchAllTrackVersions(
  track: Track,
  customQuery?: string,
  signal?: AbortSignal
): Promise<TrackVersionCandidate[]> {
  const cleanTitle = (track.title || '').replace(/\(.*?\)|\[.*?\]/g, '').trim();
  const cleanArtist = (track.artist || '').split(/,|&|\bfeat\.?|\bft\.?/i)[0].trim();
  const primaryQuery = (customQuery && customQuery.trim()) || `${cleanTitle} ${cleanArtist}`.trim();
  if (!primaryQuery) return [];

  const titleOnlyQuery = cleanTitle && cleanTitle.toLowerCase() !== primaryQuery.toLowerCase() ? cleanTitle : '';

  const parseSaavnItems = (list: any[]): TrackVersionCandidate[] => {
    const out: TrackVersionCandidate[] = [];
    for (const item of list || []) {
      const rawName = decodeHtmlEntities(String(item.name || item.title || ''));
      if (!rawName) continue;
      const dlArr = Array.isArray(item.downloadUrl) ? item.downloadUrl : [];
      const rawAudioUrl =
        dlArr.length > 0
          ? dlArr[dlArr.length - 1]?.url || dlArr[dlArr.length - 1]?.link || ''
          : item.media_url || '';
      if (!rawAudioUrl || isPreviewOrInvalidAudioUrl(rawAudioUrl)) continue;
      const dur = Number(item.duration || 0);
      if (dur > 0 && dur < 45) continue;

      const artists = decodeHtmlEntities(
        Array.isArray(item.artists?.primary)
          ? item.artists.primary.map((a: any) => String(a.name || '')).join(', ')
          : String(item.primaryArtists || item.more_info?.singers || cleanArtist || 'Unknown Artist')
      );
      const album = decodeHtmlEntities(String(item.album?.name || item.album || rawName));
      const imgs = Array.isArray(item.image) ? item.image : [];
      const cover =
        imgs.length > 0
          ? imgs[imgs.length - 1]?.url || imgs[imgs.length - 1]?.link
          : typeof item.image === 'string'
          ? item.image.replace('150x150', '500x500')
          : track.coverUrl;

      const cand: TrackVersionCandidate = {
        candidateKey: '',
        title: rawName,
        artist: artists || cleanArtist || 'Unknown Artist',
        album: album || rawName,
        duration: dur > 0 ? dur : track.duration || 210,
        coverUrl: getTrackCover(cover, artists, rawName),
        audioUrl: rawAudioUrl.replace(/_(?:96|160)\.mp4$/i, '_320.mp4'),
        source: 'studio',
      };
      cand.candidateKey = buildCandidateKey(cand);
      out.push(cand);
    }
    return out;
  };

  const fetchSaavn = async (q: string): Promise<TrackVersionCandidate[]> => {
    const urls = [
      `https://jiosaavn-api-sigma-two.vercel.app/api/search/songs?query=${encodeURIComponent(q)}&limit=12`,
      `https://jiosaavn-api-v3.vercel.app/search?query=${encodeURIComponent(q)}`,
    ];
    const results = await Promise.allSettled(
      urls.map(async (u) => {
        const res = await fetch(u, { signal: createTimeoutSignal(5500, signal) });
        if (!res.ok) return [];
        const json = await res.json();
        return parseSaavnItems(json?.data?.results || json?.results || []);
      })
    );
    return results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
  };

  const fetchPiped = async (q: string): Promise<TrackVersionCandidate[]> => {
    try {
      const res = await fetch(
        `https://api.piped.private.coffee/search?filter=all&q=${encodeURIComponent(q)}`,
        { signal: createTimeoutSignal(5500, signal) }
      );
      if (!res.ok) return [];
      const json = await res.json();
      const out: TrackVersionCandidate[] = [];
      for (const item of json?.items || []) {
        if (!item?.url || !item.url.startsWith('/watch?v=')) continue;
        if (item.type && item.type !== 'stream') continue;
        const vid = item.url.replace('/watch?v=', '').split('&')[0];
        if (!vid || vid.length < 8) continue;
        const dur = Number(item.duration || 0);
        if (dur > 0 && (dur < 45 || dur > 1200)) continue;
        const rawTitle = decodeHtmlEntities(String(item.title || cleanTitle));
        const rawUploader = decodeHtmlEntities(
          String(item.uploaderName || cleanArtist || 'Unknown Artist').replace(/\s*-\s*Topic$/i, '')
        );
        const cand: TrackVersionCandidate = {
          candidateKey: `yt_${vid}`,
          title: rawTitle,
          artist: rawUploader,
          album: rawTitle,
          duration: dur > 0 ? dur : track.duration || 210,
          coverUrl: item.thumbnail || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
          youtubeId: vid,
          source: 'youtube',
        };
        out.push(cand);
      }
      return out;
    } catch {
      return [];
    }
  };

  const fetchInvidious = async (q: string): Promise<TrackVersionCandidate[]> => {
    try {
      const res = await fetch(
        `https://yt.chocolatemoo53.com/api/v1/search?q=${encodeURIComponent(q)}`,
        { signal: createTimeoutSignal(5500, signal) }
      );
      if (!res.ok) return [];
      const arr = await res.json();
      if (!Array.isArray(arr)) return [];
      const out: TrackVersionCandidate[] = [];
      for (const item of arr) {
        if (item?.type !== 'video' || !item?.videoId) continue;
        const vid = String(item.videoId).trim();
        const dur = Number(item.lengthSeconds || 0);
        if (dur > 0 && (dur < 45 || dur > 1200)) continue;
        const rawTitle = decodeHtmlEntities(String(item.title || cleanTitle));
        const rawAuthor = decodeHtmlEntities(
          String(item.author || cleanArtist || 'Unknown Artist').replace(/\s*-\s*Topic$/i, '')
        );
        const thumb = Array.isArray(item.videoThumbnails) ? item.videoThumbnails[0]?.url : '';
        out.push({
          candidateKey: `yt_${vid}`,
          title: rawTitle,
          artist: rawAuthor,
          album: rawTitle,
          duration: dur > 0 ? dur : track.duration || 210,
          coverUrl: thumb || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
          youtubeId: vid,
          source: 'youtube',
        });
      }
      return out;
    } catch {
      return [];
    }
  };

  const fetchBackendSearch = async (q: string): Promise<TrackVersionCandidate[]> => {
    if (isStaticFirebaseHost()) return [];
    try {
      const res = await apiFetch(`/api/search?q=${encodeURIComponent(q)}`, {
        signal: createTimeoutSignal(4500, signal),
      });
      if (!res.ok) return [];
      const data = await res.json();
      const tracks: Track[] = Array.isArray(data?.tracks) ? data.tracks : [];
      return tracks
        .filter((t) => t.youtubeId || (t.audioUrl && !isPreviewOrInvalidAudioUrl(t.audioUrl)))
        .map((t) => {
          const cand: TrackVersionCandidate = {
            candidateKey: '',
            title: t.title,
            artist: t.artist,
            album: t.album || t.title,
            duration: t.duration || 210,
            coverUrl: getTrackCover(t.coverUrl, t.artist, t.title),
            audioUrl: t.audioUrl && !isPreviewOrInvalidAudioUrl(t.audioUrl) ? t.audioUrl : undefined,
            youtubeId: t.youtubeId,
            source: t.audioUrl ? 'studio' : 'youtube',
          };
          cand.candidateKey = buildCandidateKey(cand);
          return cand;
        });
    } catch {
      return [];
    }
  };

  const tasks: Promise<TrackVersionCandidate[]>[] = [
    fetchSaavn(primaryQuery),
    fetchPiped(primaryQuery),
    fetchInvidious(primaryQuery),
    fetchBackendSearch(primaryQuery),
  ];
  if (titleOnlyQuery && !customQuery) {
    tasks.push(fetchSaavn(titleOnlyQuery), fetchPiped(`${titleOnlyQuery} original audio`));
  }

  const settled = await Promise.allSettled(tasks);
  const existingRecord = getVerifiedOriginalForTrack(track);
  const combined: TrackVersionCandidate[] = [
    ...(existingRecord?.versions || []),
    ...settled.flatMap((r) => (r.status === 'fulfilled' ? r.value : [])),
  ];

  const deduped = new Map<string, TrackVersionCandidate>();
  for (const cand of combined) {
    if (!cand?.candidateKey) continue;
    const prev = deduped.get(cand.candidateKey);
    if (!prev) {
      deduped.set(cand.candidateKey, cand);
    } else if ((cand.votes || 0) > (prev.votes || 0)) {
      deduped.set(cand.candidateKey, { ...prev, ...cand });
    }
  }

  return Array.from(deduped.values());
}

/**
 * Resolves metadata and duration for a user-pasted YouTube / YouTube Music link.
 */
export async function resolveCustomYoutubeCandidate(
  urlOrId: string,
  fallbackTrack: Track
): Promise<TrackVersionCandidate | null> {
  const vid = extractYoutubeIdFromInput(urlOrId);
  if (!vid) return null;

  let title = fallbackTrack.title;
  let artist = fallbackTrack.artist;
  let duration = fallbackTrack.duration || 210;
  let coverUrl = `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;

  const [noembedRes, pipedRes] = await Promise.allSettled([
    fetch(`https://noembed.com/embed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${vid}`)}`, {
      signal: createTimeoutSignal(4500),
    }).then((r) => (r.ok ? r.json() : null)),
    fetch(`https://api.piped.private.coffee/streams/${encodeURIComponent(vid)}`, {
      signal: createTimeoutSignal(5000),
    }).then((r) => (r.ok ? r.json() : null)),
  ]);

  if (pipedRes.status === 'fulfilled' && pipedRes.value) {
    const p = pipedRes.value;
    if (p.title) title = decodeHtmlEntities(String(p.title));
    if (p.uploader) artist = decodeHtmlEntities(String(p.uploader).replace(/\s*-\s*Topic$/i, ''));
    if (Number(p.duration) > 30) duration = Number(p.duration);
    if (p.thumbnailUrl) coverUrl = String(p.thumbnailUrl);
  } else if (noembedRes.status === 'fulfilled' && noembedRes.value) {
    const n = noembedRes.value;
    if (n.title) title = decodeHtmlEntities(String(n.title));
    if (n.author_name) artist = decodeHtmlEntities(String(n.author_name).replace(/\s*-\s*Topic$/i, ''));
    if (n.thumbnail_url) coverUrl = String(n.thumbnail_url);
  }

  return {
    candidateKey: `yt_${vid}`,
    title,
    artist,
    album: fallbackTrack.album || title,
    duration,
    coverUrl,
    youtubeId: vid,
    source: 'custom',
  };
}

/**
 * Resolves a playable HTML5 audio stream URL for previewing a version candidate inside the report popup.
 */
export async function resolvePreviewStreamUrl(
  candidate: TrackVersionCandidate,
  quality: AudioQuality = 'high'
): Promise<string | null> {
  if (candidate.audioUrl && !isPreviewOrInvalidAudioUrl(candidate.audioUrl)) {
    return candidate.audioUrl;
  }
  if (candidate.youtubeId) {
    const stream = await extractYoutubeAudioOnlyStream(candidate.youtubeId, quality).catch(() => null);
    if (stream?.url) return stream.url;
  }
  return null;
}

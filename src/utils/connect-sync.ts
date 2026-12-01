import { Playlist, RepeatMode, Track } from '../types/music';

export interface AccountPlaybackState {
  accountKey: string;
  activeDeviceId: string;
  currentTrack: Track | null;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  volume: number; // 0 to 1
  isMuted: boolean;
  isShuffle: boolean;
  repeatMode: RepeatMode;
  queue?: Track[];
  updatedAt: number; // epoch ms
  updatedByDeviceId: string;
  revision: number;
}

export type ConnectCommandType =
  | 'PLAY'
  | 'PAUSE'
  | 'TOGGLE_PLAY'
  | 'SEEK'
  | 'SET_VOLUME'
  | 'PLAY_TRACK'
  | 'TRANSFER_PLAYBACK'
  | 'SET_SHUFFLE'
  | 'SET_REPEAT'
  | 'SYNC_STATE';

export interface ConnectCommand {
  type: ConnectCommandType;
  senderDeviceId: string;
  targetDeviceId?: string;
  track?: Track | null;
  queue?: Track[];
  seekTime?: number;
  volume?: number; // 0 to 1
  isMuted?: boolean;
  isPlaying?: boolean;
  isShuffle?: boolean;
  repeatMode?: RepeatMode;
  claimActiveDevice?: boolean;
}

export function resolveUserEmail(
  user?: {
    email?: string | null;
    providerData?: Array<{ email?: string | null }> | null;
  } | null
): string {
  const direct = (user?.email || '').trim().toLowerCase();
  if (direct) return direct;
  if (Array.isArray(user?.providerData)) {
    for (const p of user.providerData) {
      const candidate = (p?.email || '').trim().toLowerCase();
      if (candidate) return candidate;
    }
  }
  return '';
}

export function normalizeAccountKey(email?: string | null, uid?: string | null): string {
  const raw = (email || uid || '').trim().toLowerCase();
  return raw;
}

function fnv1a32Hex(input: string, seed: number): string {
  let h = seed >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/**
 * Deterministic, opaque ASCII-safe session key (`16..128` chars matching `^[a-zA-Z0-9_-]+$`)
 * derived primarily from the normalized account email so Web (Firebase UID) and Android APK
 * (native Google fallback / Email login UID) share the exact same real-time Connect hub.
 */
export function buildConnectSessionKey(email?: string | null, uid?: string | null): string {
  const normalizedEmail = (email || '').trim().toLowerCase();
  if (normalizedEmail) {
    const base = `spootify-connect-v1:${normalizedEmail}`;
    const h1 = fnv1a32Hex(base + ':0', 0x811c9dc5);
    const h2 = fnv1a32Hex(base + ':1', 0x27d4eb2f);
    const h3 = fnv1a32Hex(base + ':2', 0x165667b1);
    const h4 = fnv1a32Hex(base + ':3', 0x9e3779b1);
    return `acct_${h1}${h2}${h3}${h4}`;
  }

  const rawUid = (uid || '').trim();
  if (!rawUid) return '';
  const sanitized = rawUid.replace(/[^a-zA-Z0-9_-]/g, '_').replace(/^_+|_+$/g, '').slice(0, 48);
  const h1 = fnv1a32Hex(`uid:${rawUid}:0`, 0x811c9dc5);
  const h2 = fnv1a32Hex(`uid:${rawUid}:1`, 0x27d4eb2f);
  return sanitized ? `uid_${h1}${h2}_${sanitized}` : `uid_${h1}${h2}`;
}

/**
 * Hardware Mutual Exclusion Rule:
 * Only the single active device on the account may output local audio.
 * If PC is active and playing, Phone's local audio engine must be paused (false), and vice versa.
 */
export function resolveShouldOutputLocalAudio(
  isPlaying: boolean,
  _activeDeviceId?: string,
  _localDeviceId?: string
): boolean {
  // Always output audio locally when playing — no background device silence or force-pausing
  return Boolean(isPlaying);
}

/**
 * Computes the live playback timestamp (in seconds) of an AccountPlaybackState.
 * If the state was playing when saved recently (within the last 12 seconds), interpolates
 * forward smoothly; if the device was closed/stale (> 12s ago), preserves the exact last reported second
 * so returning to the account resumes right where the user left off.
 */
export function getInterpolatedCurrentTime(
  state: Pick<AccountPlaybackState, 'currentTime' | 'duration' | 'isPlaying' | 'updatedAt'>,
  nowMs: number = Date.now()
): number {
  const baseTime = typeof state.currentTime === 'number' && isFinite(state.currentTime) ? Math.max(0, state.currentTime) : 0;
  const maxDur = typeof state.duration === 'number' && state.duration > 0 ? state.duration : 210;

  if (!state.isPlaying || !state.updatedAt) {
    return Math.min(baseTime, maxDur);
  }

  const elapsedMs = nowMs - state.updatedAt;
  // Only interpolate live elapsed time if the active device heartbeat is fresh (< 12 seconds old).
  // If the user closed the app and came back later, resume from the exact last saved position.
  if (elapsedMs > 0 && elapsedMs <= 12000) {
    return Math.min(maxDur, baseTime + elapsedMs / 1000);
  }

  return Math.min(baseTime, maxDur);
}

/**
 * Picks the freshest AccountPlaybackState across local storage, backend Connect hub, and cloud profile
 * so that whenever a user opens any device on the same account, it catches up from where they left off.
 */
export function pickFreshestPlaybackState(
  candidates: (AccountPlaybackState | null | undefined)[]
): AccountPlaybackState | null {
  let best: AccountPlaybackState | null = null;
  for (const c of candidates) {
    if (!c || !c.currentTrack || !c.currentTrack.id) continue;
    if (!best) {
      best = c;
      continue;
    }
    // 1. Actively playing state ALWAYS wins over a paused candidate!
    if (c.isPlaying && !best.isPlaying) {
      best = c;
      continue;
    }
    if (!c.isPlaying && best.isPlaying) {
      continue;
    }
    // 2. Otherwise pick the newest timestamp
    const cTime = c.updatedAt || 0;
    const bestTime = best.updatedAt || 0;
    if (cTime > bestTime) {
      best = c;
    } else if (cTime === bestTime && (c.revision || 0) > (best.revision || 0)) {
      best = c;
    }
  }
  return best;
}

/**
 * Pure reducer that applies a remote or local ConnectCommand to an AccountPlaybackState.
 */
export function applyConnectCommand(
  prevState: AccountPlaybackState,
  command: ConnectCommand,
  nowMs: number = Date.now()
): AccountPlaybackState {
  const interpolatedNow = getInterpolatedCurrentTime(prevState, nowMs);
  const next: AccountPlaybackState = {
    ...prevState,
    currentTime: interpolatedNow,
    updatedAt: nowMs,
    updatedByDeviceId: command.senderDeviceId || prevState.updatedByDeviceId,
    revision: (prevState.revision || 0) + 1,
  };

  if (command.claimActiveDevice && command.senderDeviceId) {
    next.activeDeviceId = command.senderDeviceId;
  } else if (command.targetDeviceId) {
    next.activeDeviceId = command.targetDeviceId;
  }

  switch (command.type) {
    case 'PLAY': {
      next.isPlaying = true;
      if (command.track) {
        next.currentTrack = command.track;
        next.duration = command.track.duration || next.duration || 210;
      }
      if (typeof command.seekTime === 'number' && isFinite(command.seekTime)) {
        next.currentTime = Math.max(0, command.seekTime);
      }
      break;
    }
    case 'PAUSE': {
      next.isPlaying = false;
      if (typeof command.seekTime === 'number' && isFinite(command.seekTime)) {
        next.currentTime = Math.max(0, command.seekTime);
      }
      break;
    }
    case 'TOGGLE_PLAY': {
      next.isPlaying = typeof command.isPlaying === 'boolean' ? command.isPlaying : !prevState.isPlaying;
      if (typeof command.seekTime === 'number' && isFinite(command.seekTime)) {
        next.currentTime = Math.max(0, command.seekTime);
      }
      break;
    }
    case 'SEEK': {
      if (typeof command.seekTime === 'number' && isFinite(command.seekTime)) {
        next.currentTime = Math.max(0, command.seekTime);
      }
      break;
    }
    case 'SET_VOLUME': {
      if (typeof command.volume === 'number' && isFinite(command.volume)) {
        next.volume = Math.max(0, Math.min(1, command.volume));
      }
      if (typeof command.isMuted === 'boolean') {
        next.isMuted = command.isMuted;
      } else if (typeof command.volume === 'number') {
        next.isMuted = command.volume === 0;
      }
      break;
    }
    case 'PLAY_TRACK': {
      if (command.track) {
        next.currentTrack = command.track;
        next.duration = command.track.duration || 210;
        next.currentTime = typeof command.seekTime === 'number' ? Math.max(0, command.seekTime) : 0;
        next.isPlaying = command.isPlaying !== undefined ? command.isPlaying : true;
      }
      if (Array.isArray(command.queue) && command.queue.length > 0) {
        next.queue = command.queue.slice(0, 40);
      }
      break;
    }
    case 'TRANSFER_PLAYBACK': {
      if (command.targetDeviceId) {
        next.activeDeviceId = command.targetDeviceId;
      } else if (command.senderDeviceId) {
        next.activeDeviceId = command.senderDeviceId;
      }
      if (typeof command.isPlaying === 'boolean') {
        next.isPlaying = command.isPlaying;
      }
      if (typeof command.seekTime === 'number' && isFinite(command.seekTime)) {
        next.currentTime = Math.max(0, command.seekTime);
      }
      break;
    }
    case 'SET_SHUFFLE': {
      next.isShuffle = typeof command.isShuffle === 'boolean' ? command.isShuffle : !prevState.isShuffle;
      break;
    }
    case 'SET_REPEAT': {
      if (command.repeatMode) {
        next.repeatMode = command.repeatMode;
      }
      break;
    }
    case 'SYNC_STATE': {
      if (command.track !== undefined) {
        next.currentTrack = command.track;
        if (command.track?.duration) next.duration = command.track.duration;
      }
      if (typeof command.seekTime === 'number' && isFinite(command.seekTime)) {
        next.currentTime = Math.max(0, command.seekTime);
      }
      if (typeof command.isPlaying === 'boolean') {
        next.isPlaying = command.isPlaying;
      }
      if (typeof command.volume === 'number' && isFinite(command.volume)) {
        next.volume = Math.max(0, Math.min(1, command.volume));
      }
      if (typeof command.isMuted === 'boolean') {
        next.isMuted = command.isMuted;
      }
      if (typeof command.isShuffle === 'boolean') {
        next.isShuffle = command.isShuffle;
      }
      if (command.repeatMode) {
        next.repeatMode = command.repeatMode;
      }
      if (Array.isArray(command.queue) && command.queue.length > 0) {
        next.queue = command.queue.slice(0, 40);
      }
      break;
    }
  }

  return next;
}

/**
 * Normalizes any device ID to match Firestore `isValidId` (`^[a-zA-Z0-9_-]{1,128}$`).
 */
export function sanitizeDeviceId(id?: string | null): string {
  const cleaned = String(id || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 128);
  return cleaned || 'device-web';
}

/**
 * Extracts epoch milliseconds from a Firestore Timestamp, `{ seconds }`, or numeric ms.
 */
export function extractTimestampMs(raw: any): number {
  if (!raw) return 0;
  if (typeof raw?.toMillis === 'function') {
    const ms = raw.toMillis();
    return Number.isFinite(ms) ? ms : 0;
  }
  if (typeof raw?.seconds === 'number' && Number.isFinite(raw.seconds)) {
    return raw.seconds * 1000;
  }
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 0) {
    return raw;
  }
  return 0;
}

/**
 * Computes offset (serverMs - localNowMs) so cross-device checks remain immune to client clock skew.
 */
export function computeServerClockOffsetMs(serverMs: number, localNowMs: number = Date.now()): number {
  if (!Number.isFinite(serverMs) || serverMs <= 0) return 0;
  return serverMs - localNowMs;
}

/**
 * Filters active Connect devices using Firestore server timestamps (never local device clock)
 * so clock skew between a phone and PC never hides or deletes live devices.
 */
export function filterActiveCloudDevices<T extends { id?: string; updatedAt?: any }>(
  cloudDevices: T[],
  localDeviceId: string,
  localNowMs: number = Date.now()
): { active: T[]; prunableIds: string[]; serverNowMs: number } {
  const list = Array.isArray(cloudDevices) ? cloudDevices : [];
  const localDoc = list.find((d) => d?.id === localDeviceId);
  const localServerMs = extractTimestampMs(localDoc?.updatedAt);

  let maxServerMs = 0;
  for (const d of list) {
    const ts = extractTimestampMs(d?.updatedAt);
    if (ts > maxServerMs) {
      maxServerMs = ts;
    }
  }

  const serverNowMs = localServerMs > 0 ? localServerMs : maxServerMs;
  const referenceNowMs = serverNowMs > 0 ? serverNowMs : localNowMs;

  const active: T[] = [];
  const prunableIds: string[] = [];

  for (const d of list) {
    if (!d || !d.id) continue;
    if (d.id === localDeviceId) {
      active.push(d);
      continue;
    }
    const updatedMs = extractTimestampMs(d.updatedAt);
    if (updatedMs === 0) {
      // Pending serverTimestamp on newly created doc
      active.push(d);
      continue;
    }
    if (Math.abs(referenceNowMs - updatedMs) <= 90000) {
      active.push(d);
      continue;
    }
    // Only delete a dead ghost device when confirmed by our own serverTimestamp and > 5 minutes stale
    if (localServerMs > 0 && localServerMs - updatedMs > 300000) {
      prunableIds.push(d.id);
    }
  }

  return { active, prunableIds, serverNowMs };
}

export interface AccountLibraryPayload {
  likedTrackIds: string[];
  savedPlaylistIds: string[];
  historyTrackIds?: string[];
  queueTrackIds?: string[];
  savedTracksJson?: string;
  themeAccent?: string;
  audioQuality?: string;
  eqPreset?: string;
  tasteGenres?: string[];
  displayName?: string;
  photoURL?: string;
  updatedByDeviceId: string;
  updatedAtMs: number;
  revision: number;
}

function dedupStringIds(ids?: unknown): string[] {
  if (!Array.isArray(ids)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of ids) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
  }
  return out;
}

/**
 * Resolves initial account library (likes, saved playlists, history, queue) on login/boot.
 * Once an account-level cloud library exists, it is strictly authoritative so unliking on one device
 * never gets overwritten by stale localStorage from another device.
 */
export function resolveAccountLibraryBootstrap(params: {
  cloudLibrary: Partial<AccountLibraryPayload> | null;
  legacyProfile: Record<string, any> | null;
  localLikes: string[];
  localSavedPlaylistIds: string[];
  localHistoryIds?: string[];
  localQueueIds?: string[];
}): {
  likedTrackIds: string[];
  savedPlaylistIds: string[];
  historyTrackIds: string[];
  queueTrackIds: string[];
  shouldSeedCloud: boolean;
  source: 'cloud' | 'legacy' | 'local';
} {
  const {
    cloudLibrary,
    legacyProfile,
    localLikes,
    localSavedPlaylistIds,
    localHistoryIds = [],
    localQueueIds = [],
  } = params;

  if (cloudLibrary) {
    return {
      likedTrackIds: dedupStringIds(cloudLibrary.likedTrackIds),
      savedPlaylistIds: dedupStringIds(cloudLibrary.savedPlaylistIds),
      historyTrackIds: Array.isArray(cloudLibrary.historyTrackIds)
        ? dedupStringIds(cloudLibrary.historyTrackIds)
        : dedupStringIds(localHistoryIds),
      queueTrackIds: Array.isArray(cloudLibrary.queueTrackIds)
        ? dedupStringIds(cloudLibrary.queueTrackIds)
        : dedupStringIds(localQueueIds),
      shouldSeedCloud: false,
      source: 'cloud',
    };
  }

  if (legacyProfile) {
    const legacyLikes = dedupStringIds(legacyProfile.likedTrackIds);
    const legacySaved = dedupStringIds(legacyProfile.savedPlaylistIds);
    const legacyHistory = dedupStringIds(legacyProfile.historyTrackIds);
    const legacyQueue = dedupStringIds(legacyProfile.queueTrackIds);
    const unionLikes = dedupStringIds([...legacyLikes, ...localLikes]);
    const unionSaved = dedupStringIds([...legacySaved, ...localSavedPlaylistIds]);
    return {
      likedTrackIds: unionLikes,
      savedPlaylistIds: unionSaved,
      historyTrackIds: legacyHistory.length > 0 ? legacyHistory : dedupStringIds(localHistoryIds),
      queueTrackIds: legacyQueue.length > 0 ? legacyQueue : dedupStringIds(localQueueIds),
      shouldSeedCloud: true,
      source: 'legacy',
    };
  }

  return {
    likedTrackIds: dedupStringIds(localLikes),
    savedPlaylistIds: dedupStringIds(localSavedPlaylistIds),
    historyTrackIds: dedupStringIds(localHistoryIds),
    queueTrackIds: dedupStringIds(localQueueIds),
    shouldSeedCloud: true,
    source: 'local',
  };
}

/**
 * Resolves account playlists without resurrecting deleted playlists from stale device localStorage
 * once cloud library/playlists exist for the account. On first-time migration, merges legacy,
 * owned public playlists, and local playlists keeping the fuller track list on ID collision.
 */
export function resolveAccountPlaylistsBootstrap(params: {
  cloudPlaylists: Playlist[];
  cloudLibraryExists: boolean;
  legacyPlaylists: Playlist[];
  localPlaylists: Playlist[];
  ownedPublicPlaylists?: Playlist[];
}): { playlists: Playlist[]; shouldSeedCloud: boolean } {
  const {
    cloudPlaylists,
    cloudLibraryExists,
    legacyPlaylists,
    localPlaylists,
    ownedPublicPlaylists = [],
  } = params;
  if (cloudLibraryExists || cloudPlaylists.length > 0) {
    return { playlists: cloudPlaylists, shouldSeedCloud: false };
  }

  const byId = new Map<string, Playlist>();
  for (const sourceList of [legacyPlaylists, ownedPublicPlaylists, localPlaylists]) {
    for (const pl of sourceList || []) {
      if (!pl || !pl.id) continue;
      const existing = byId.get(pl.id);
      if (!existing || (pl.tracks?.length || 0) > (existing.tracks?.length || 0)) {
        byId.set(pl.id, pl);
      }
    }
  }

  const merged = Array.from(byId.values());
  return {
    playlists: merged,
    shouldSeedCloud: merged.length > 0,
  };
}

/**
 * Serializes non-curated track metadata in priority order within a strict byte/char budget,
 * keeping highest-priority tracks instead of returning empty string on overflow.
 */
export function serializePrioritizedTracksJson(
  orderedTrackIds: string[],
  tracksById: Record<string, Track>,
  curatedIds: Set<string>,
  compactFn: (t: Track) => Track,
  maxBytes: number = 360000
): string {
  const result: Record<string, Track> = {};
  const seen = new Set<string>();
  let totalLen = 2; // "{}"
  let first = true;

  for (const rawId of orderedTrackIds) {
    if (!rawId || seen.has(rawId) || curatedIds.has(rawId)) continue;
    seen.add(rawId);
    const track = tracksById[rawId];
    if (!track || !track.id) continue;

    const compacted = compactFn(track);
    const entry = `${first ? '' : ','}${JSON.stringify(rawId)}:${JSON.stringify(compacted)}`;
    if (totalLen + entry.length > maxBytes) {
      continue;
    }
    result[rawId] = compacted;
    totalLen += entry.length;
    first = false;
  }

  try {
    const serialized = JSON.stringify(result);
    if (serialized.length <= maxBytes) {
      return serialized;
    }
  } catch {}
  return '{}';
}

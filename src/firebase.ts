import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithCredential,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  initializeFirestore,
  getFirestore,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  collection,
  getDocs,
  onSnapshot,
  serverTimestamp,
  increment,
  query,
  orderBy,
  limit,
  setLogLevel,
} from 'firebase/firestore';
import {
  getDatabase,
  ref,
  set,
  get,
  remove,
  onValue,
  onDisconnect,
  serverTimestamp as rtdbServerTimestamp,
} from 'firebase/database';
import { Track } from './types/music';
import {
  buildCandidateKey,
  buildConsensusSongKey,
  normalizePrimaryArtistKey,
  RawTrackVote,
  tallyVersionVotes,
  TrackReportReason,
  TrackVersionCandidate,
  upsertLocalVerifiedOriginal,
  VerifiedOriginalRecord,
} from './utils/track-verification';
import firebaseConfig from '../firebase-applet-config.json';
import { apiFetch, isFirebaseHostingLive, setFirebaseHostingLive } from './utils/api-client';
import { sanitizeDeviceId } from './utils/connect-sync';

// Prefer the primary custom domain spootify.web.app for Google OAuth so users see "Spootify"
const resolvedAuthDomain =
  typeof window !== 'undefined' && window.location.hostname === 'localhost'
    ? 'spootify.web.app'
    : 'spootify.web.app';

const app = initializeApp({
  ...firebaseConfig,
  authDomain: resolvedAuthDomain,
});

const isCapacitorNativeWebView =
  typeof window !== 'undefined' &&
  Boolean(
    (window as any).Capacitor?.isNativePlatform?.() ||
      (window as any).Capacitor?.Plugins?.NativeMusic ||
      window.location.protocol === 'capacitor:'
  );

setLogLevel('silent');
export const db = initializeFirestore(
  app,
  {
    ignoreUndefinedProperties: true,
    ...(isCapacitorNativeWebView
      ? { experimentalForceLongPolling: true }
      : { experimentalAutoDetectLongPolling: true }),
  },
  firebaseConfig.firestoreDatabaseId
);
const resolvedDatabaseUrl =
  (firebaseConfig as any).databaseURL || 'https://spootify-v2-default-rtdb.firebaseio.com';
export const rtdb = getDatabase(app, resolvedDatabaseUrl);

let rtdbServerTimeOffsetMs = 0;
if (typeof window !== 'undefined') {
  try {
    onValue(ref(rtdb, '.info/serverTimeOffset'), (snap) => {
      const val = snap.val();
      if (typeof val === 'number' && Number.isFinite(val)) {
        rtdbServerTimeOffsetMs = val;
      }
    });
  } catch {}
}

export function getRtdbServerTimeOffsetMs(): number {
  return rtdbServerTimeOffsetMs;
}

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function verifyCloudAuthToken(user: User | null): Promise<boolean> {
  if (!user || typeof (user as any).getIdToken !== 'function') return false;
  try {
    const token = await user.getIdToken();
    return Boolean(token);
  } catch (err) {
    console.warn('verifyCloudAuthToken check failed:', err);
    return false;
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: boolean | string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function isTransientOrTokenError(errMsg: string): boolean {
  const lower = errMsg.toLowerCase();
  return (
    lower.includes('client is offline') ||
    lower.includes('unavailable') ||
    lower.includes('token-service-api') ||
    lower.includes('securetoken') ||
    lower.includes('fetching auth token failed') ||
    lower.includes('network-request-failed')
  );
}

let lastCloudSyncErrorMsg: string | null = null;
const cloudSyncErrorListeners = new Set<(msg: string | null) => void>();

export function reportCloudSyncError(operation: string, path: string | null, error: unknown): void {
  const errMsg = error instanceof Error ? error.message : String(error);
  if (isTransientOrTokenError(errMsg)) {
    return;
  }
  const formatted = `${operation}${path ? ` (${path})` : ''}: ${errMsg}`.slice(0, 240);
  lastCloudSyncErrorMsg = formatted;
  for (const listener of cloudSyncErrorListeners) {
    try {
      listener(formatted);
    } catch {}
  }
}

export function clearLastFirestoreError(): void {
  if (lastCloudSyncErrorMsg === null) return;
  lastCloudSyncErrorMsg = null;
  for (const listener of cloudSyncErrorListeners) {
    try {
      listener(null);
    } catch {}
  }
}

export function subscribeToFirestoreErrors(cb: (msg: string | null) => void): () => void {
  cloudSyncErrorListeners.add(cb);
  try {
    cb(lastCloudSyncErrorMsg);
  } catch {}
  return () => {
    cloudSyncErrorListeners.delete(cb);
  };
}

function stripUndefinedDeep<T>(value: T): T {
  if (value === undefined) {
    return null as any;
  }
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.filter((item) => item !== undefined).map((item) => stripUndefinedDeep(item)) as any;
  }
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(value as Record<string, any>)) {
    if (v === undefined) continue;
    out[k] = stripUndefinedDeep(v);
  }
  return out as T;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
) {
  const errMsg = error instanceof Error ? error.message : String(error);
  if (isTransientOrTokenError(errMsg)) {
    return;
  }

  reportCloudSyncError(operationType, path, error);

  const errInfo: FirestoreErrorInfo = {
    error: errMsg,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.warn('Firestore Operation Notice: ', JSON.stringify(errInfo));
}

export async function deployWithAccessToken(accessToken: string): Promise<{
  success: boolean;
  url?: string;
  error?: string;
}> {
  try {
    const res = await apiFetch('/api/deploy-hosting', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accessToken }),
    });
    const data = await res.json();
    if (res.ok && data?.success) {
      setFirebaseHostingLive(true);
      return { success: true, url: data.url || 'https://spootify.web.app' };
    }
    return {
      success: false,
      error: data?.error || 'Could not publish to Firebase Hosting.',
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Network error while publishing to Firebase Hosting.',
    };
  }
}

export async function deployToFirebaseHosting(): Promise<{
  success: boolean;
  url?: string;
  error?: string;
}> {
  try {
    const deployProvider = new GoogleAuthProvider();
    deployProvider.addScope('https://www.googleapis.com/auth/firebase');
    deployProvider.addScope('https://www.googleapis.com/auth/cloud-platform');
    deployProvider.setCustomParameters({
      prompt: 'consent',
      login_hint: auth.currentUser?.email || '',
    });

    const result = await signInWithPopup(auth, deployProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    const accessToken = credential?.accessToken;
    if (!accessToken) {
      return {
        success: false,
        error: 'Google OAuth did not return an access token. Please grant permission in the popup.',
      };
    }
    return await deployWithAccessToken(accessToken);
  } catch (err: any) {
    return {
      success: false,
      error: err?.message?.includes('popup-closed-by-user')
        ? 'Google authorization popup was closed before completing deployment.'
        : err?.message || 'Authorization failed.',
    };
  }
}

export async function signInWithGoogleCredentialToken(idToken: string): Promise<User> {
  const credential = GoogleAuthProvider.credential(idToken);
  const result = await signInWithCredential(auth, credential);
  return result.user;
}

export async function consumePendingGoogleRedirectResult(): Promise<User | null> {
  try {
    const res = await getRedirectResult(auth);
    return res?.user || null;
  } catch {
    return null;
  }
}

export async function signInWithGoogle(): Promise<User | null> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (err: any) {
    const code = String(err?.code || err?.message || '');
    if (
      code.includes('popup-blocked') ||
      code.includes('cancelled-popup-request') ||
      code.includes('operation-not-supported-in-this-environment') ||
      code.includes('missing-initial-state')
    ) {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    if (code.includes('popup-closed-by-user')) {
      throw new Error('Sign-in popup was closed before completing.');
    }
    if (code.includes('sessionStorage') || code.includes('redirect_uri_mismatch')) {
      throw new Error('Browser storage restriction detected. Please ensure third-party cookies are allowed or click the Google Sign-in button below.');
    }
    throw err;
  }
}

export async function signOutGoogle(): Promise<void> {
  await signOut(auth);
}

export async function updateFirebaseUserProfile(updates: {
  displayName?: string;
  photoURL?: string | null;
}): Promise<boolean> {
  if (!auth.currentUser) return false;
  try {
    const payload: { displayName?: string; photoURL?: string | null } = {};
    if (typeof updates.displayName === 'string' && updates.displayName.trim()) {
      payload.displayName = updates.displayName.trim().slice(0, 100);
    }
    if (
      typeof updates.photoURL === 'string' &&
      updates.photoURL.startsWith('https://') &&
      updates.photoURL.length <= 1000
    ) {
      payload.photoURL = updates.photoURL;
    } else if (updates.photoURL === '') {
      payload.photoURL = '';
    }
    if (Object.keys(payload).length === 0) return false;
    await updateProfile(auth.currentUser, payload);
    return true;
  } catch (err) {
    console.warn('updateFirebaseUserProfile notice:', err);
    return false;
  }
}

export async function fetchUserProfileFromCloud(userId: string) {
  const path = `users/${userId}`;
  try {
    if (auth.currentUser) {
      await auth.currentUser.getIdToken().catch(() => {});
    }
    const snap = await getDoc(doc(db, 'users', userId));
    return snap.exists() ? snap.data() : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    // Retry after 500ms in case token was refreshing
    try {
      await new Promise((r) => setTimeout(r, 500));
      const retrySnap = await getDoc(doc(db, 'users', userId));
      return retrySnap.exists() ? retrySnap.data() : null;
    } catch {
      return null;
    }
  }
}

export async function syncUserProfileToCloud(
  user: User,
  payload: {
    likedTrackIds: string[];
    savedPlaylistIds?: string[];
    historyTrackIds?: string[];
    queueTrackIds?: string[];
    themeAccent: string;
    audioQuality: string;
    lastPlayedTrackId?: string | null;
    lastPlaybackPosition?: number | null;
    volume?: number;
    isShuffle?: boolean;
    repeatMode?: string;
    eqPreset?: string;
    tasteGenres?: string[];
    savedTracksJson?: string;
  }
) {
  const ok = await verifyCloudAuthToken(user);
  if (!ok) return;

  const path = `users/${user.uid}`;
  const cleanDisplayName = (user.displayName || user.email?.split('@')[0] || 'Spootify User').slice(0, 100);
  const cleanPhotoUrl = (user.photoURL || '').slice(0, 1000);
  const boundedLiked = payload.likedTrackIds.slice(0, 500).map((id) => String(id).slice(0, 128));

  const docData: Record<string, any> = {
    uid: user.uid,
    displayName: cleanDisplayName,
    likedTrackIds: boundedLiked,
    themeAccent: payload.themeAccent,
    audioQuality: payload.audioQuality,
    updatedAt: serverTimestamp(),
  };
  if (user.email) {
    docData.email = user.email.slice(0, 200);
  }
  if (cleanPhotoUrl) {
    docData.photoURL = cleanPhotoUrl;
  }
  if (Array.isArray(payload.savedPlaylistIds)) {
    docData.savedPlaylistIds = payload.savedPlaylistIds.slice(0, 500).map((id) => String(id).slice(0, 128));
  }
  if (Array.isArray(payload.historyTrackIds)) {
    docData.historyTrackIds = payload.historyTrackIds.slice(0, 500).map((id) => String(id).slice(0, 128));
  }
  if (Array.isArray(payload.queueTrackIds)) {
    docData.queueTrackIds = payload.queueTrackIds.slice(0, 500).map((id) => String(id).slice(0, 128));
  }
  if (payload.lastPlayedTrackId) {
    docData.lastPlayedTrackId = String(payload.lastPlayedTrackId).slice(0, 128);
  }
  if (typeof payload.lastPlaybackPosition === 'number' && !isNaN(payload.lastPlaybackPosition)) {
    docData.lastPlaybackPosition = Math.max(0, Math.round(payload.lastPlaybackPosition * 10) / 10);
  }
  if (typeof payload.volume === 'number' && !isNaN(payload.volume)) {
    docData.volume = Math.max(0, Math.min(1, Math.round(payload.volume * 100) / 100));
  }
  if (typeof payload.isShuffle === 'boolean') {
    docData.isShuffle = payload.isShuffle;
  }
  if (payload.repeatMode && ['off', 'all', 'one'].includes(payload.repeatMode)) {
    docData.repeatMode = payload.repeatMode;
  }
  if (payload.eqPreset && typeof payload.eqPreset === 'string') {
    docData.eqPreset = payload.eqPreset.slice(0, 64);
  }
  if (Array.isArray(payload.tasteGenres) && payload.tasteGenres.length > 0) {
    docData.tasteGenres = payload.tasteGenres.slice(0, 20).map((g) => String(g).slice(0, 64));
  }
  if (payload.savedTracksJson && payload.savedTracksJson.length <= 195000) {
    docData.savedTracksJson = payload.savedTracksJson;
  }

  try {
    await setDoc(doc(db, 'users', user.uid), docData, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchUserPlaylistsFromCloud(userId: string) {
  const path = `users/${userId}/playlists`;
  try {
    if (auth.currentUser) {
      await auth.currentUser.getIdToken().catch(() => {});
    }
    const snap = await getDocs(collection(db, 'users', userId, 'playlists'));
    return snap.docs.map((d) => d.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    try {
      await new Promise((r) => setTimeout(r, 500));
      const retrySnap = await getDocs(collection(db, 'users', userId, 'playlists'));
      return retrySnap.docs.map((d) => d.data());
    } catch {
      return [];
    }
  }
}

export async function syncUserPlaylistToCloud(
  userId: string,
  playlist: {
    id: string;
    ownerId: string;
    name: string;
    description: string;
    coverUrl: string;
    trackIds: string[];
    tracksJson?: string;
  }
) {
  if (auth.currentUser) {
    const ok = await verifyCloudAuthToken(auth.currentUser);
    if (!ok) return;
  }
  const path = `users/${userId}/playlists/${playlist.id}`;
  const docData: Record<string, any> = {
    id: playlist.id,
    ownerId: userId,
    name: playlist.name.slice(0, 120),
    description: (playlist.description || '').slice(0, 500),
    coverUrl: (playlist.coverUrl || '').slice(0, 1000),
    trackIds: (playlist.trackIds || []).slice(0, 500),
    updatedAt: serverTimestamp(),
  };
  if (playlist.tracksJson && playlist.tracksJson.length <= 195000) {
    docData.tracksJson = playlist.tracksJson;
  }
  try {
    await setDoc(doc(db, 'users', userId, 'playlists', playlist.id), docData, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteUserPlaylistFromCloud(userId: string, playlistId: string) {
  if (auth.currentUser) {
    const ok = await verifyCloudAuthToken(auth.currentUser);
    if (!ok) return;
  }
  const path = `users/${userId}/playlists/${playlistId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'playlists', playlistId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// Public User Playlists ("Created by users" community collection)
// ============================================================================

export async function syncPublicPlaylistToCloud(
  userId: string,
  playlist: {
    id: string;
    ownerId: string;
    ownerName?: string;
    name: string;
    description?: string;
    coverUrl?: string;
    trackIds: string[];
    tracksJson?: string;
    accentColor?: string;
    isPrivate?: boolean;
  }
) {
  if (playlist.isPrivate) {
    return removePublicPlaylistFromCloud(playlist.id);
  }
  if (auth.currentUser) {
    const ok = await verifyCloudAuthToken(auth.currentUser);
    if (!ok) return;
  }
  const path = `public_playlists/${playlist.id}`;
  const docData: Record<string, any> = {
    id: playlist.id,
    ownerId: userId,
    ownerName: (playlist.ownerName || auth.currentUser?.displayName || 'Spootify User').slice(0, 100),
    name: playlist.name.slice(0, 120),
    description: (playlist.description || '').slice(0, 500),
    coverUrl: (playlist.coverUrl || '').slice(0, 1000),
    trackIds: (playlist.trackIds || []).slice(0, 500),
    accentColor: (playlist.accentColor || '#1ed760').slice(0, 64),
    isPrivate: false,
    updatedAt: serverTimestamp(),
  };
  if (playlist.tracksJson && playlist.tracksJson.length <= 195000) {
    docData.tracksJson = playlist.tracksJson;
  }
  try {
    await setDoc(doc(db, 'public_playlists', playlist.id), docData, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removePublicPlaylistFromCloud(playlistId: string) {
  if (auth.currentUser) {
    const ok = await verifyCloudAuthToken(auth.currentUser);
    if (!ok) return;
  }
  const path = `public_playlists/${playlistId}`;
  try {
    await deleteDoc(doc(db, 'public_playlists', playlistId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToPublicPlaylists(
  onUpdate: (playlists: any[]) => void
): () => void {
  const path = 'public_playlists';
  try {
    const q = collection(db, 'public_playlists');
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const publicLists = snapshot.docs.map((d) => d.data());
        onUpdate(publicLists);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );
    return unsubscribe;
  } catch (err) {
    console.warn('subscribeToPublicPlaylists error:', err);
    return () => {};
  }
}

// ============================================================================
// Real-Time Spootify Connect (Cross-Device Connection & Remote Playback Control via RTDB)
// ============================================================================

const registeredDisconnectKeys = new Set<string>();

function normalizeRtdbLibraryDoc(raw: any): AccountLibraryCloudDoc | null {
  if (!raw || typeof raw !== 'object') return null;
  return {
    ...raw,
    likedTrackIds: Array.isArray(raw.likedTrackIds) ? raw.likedTrackIds : [],
    savedPlaylistIds: Array.isArray(raw.savedPlaylistIds) ? raw.savedPlaylistIds : [],
    historyTrackIds: Array.isArray(raw.historyTrackIds) ? raw.historyTrackIds : undefined,
    queueTrackIds: Array.isArray(raw.queueTrackIds) ? raw.queueTrackIds : undefined,
    tasteGenres: Array.isArray(raw.tasteGenres) ? raw.tasteGenres : undefined,
  };
}

function normalizeRtdbPlaylistDoc(raw: any): AccountPlaylistCloudDoc | null {
  if (!raw || typeof raw !== 'object' || !raw.id) return null;
  return {
    ...raw,
    description: typeof raw.description === 'string' ? raw.description : '',
    coverUrl: typeof raw.coverUrl === 'string' ? raw.coverUrl : '',
    trackIds: Array.isArray(raw.trackIds) ? raw.trackIds : [],
  };
}

export function subscribeToAccountDevices(
  sessionKey: string,
  onUpdate: (devices: any[]) => void
): () => void {
  if (!sessionKey) return () => {};
  const path = `connect_sessions/${sessionKey}/devices`;
  try {
    const devRef = ref(rtdb, path);
    return onValue(
      devRef,
      (snapshot) => {
        const val = snapshot.val();
        const devices = val && typeof val === 'object' ? Object.values(val).filter(Boolean) : [];
        onUpdate(devices);
      },
      (error) => {
        reportCloudSyncError('GET', path, error);
      }
    );
  } catch (error) {
    reportCloudSyncError('GET', path, error);
    return () => {};
  }
}

export async function publishDeviceHeartbeatToCloud(
  sessionKey: string,
  device: {
    id: string;
    name: string;
    type: string;
    volume: number;
    currentTrackId?: string | null;
    currentTime?: number;
    isPlaying?: boolean;
    isOnline: boolean;
  }
): Promise<boolean> {
  if (!sessionKey || !device.id) return false;
  const cleanId = sanitizeDeviceId(device.id);
  const path = `connect_sessions/${sessionKey}/devices/${cleanId}`;
  const safeVolume = Number.isFinite(device.volume) ? Math.max(0, Math.min(100, device.volume)) : 80;
  const safeTime =
    typeof device.currentTime === 'number' && Number.isFinite(device.currentTime)
      ? Math.max(0, Math.round(device.currentTime * 10) / 10)
      : 0;
  const docData = stripUndefinedDeep({
    id: cleanId,
    name: (device.name || 'Device').slice(0, 100),
    type: device.type || 'browser',
    volume: safeVolume,
    currentTrackId: device.currentTrackId ? String(device.currentTrackId).slice(0, 128) : null,
    currentTime: safeTime,
    isPlaying: Boolean(device.isPlaying),
    isOnline: Boolean(device.isOnline),
    updatedAt: rtdbServerTimestamp(),
  });
  try {
    const devRef = ref(rtdb, path);
    const disconnectKey = `${sessionKey}:${cleanId}`;
    if (!registeredDisconnectKeys.has(disconnectKey)) {
      registeredDisconnectKeys.add(disconnectKey);
      onDisconnect(devRef)
        .remove()
        .catch(() => {
          registeredDisconnectKeys.delete(disconnectKey);
        });
    }
    await set(devRef, docData);
    clearLastFirestoreError();
    return true;
  } catch (error) {
    reportCloudSyncError('WRITE', path, error);
    return false;
  }
}

export async function fetchAccountDevicesFromCloud(sessionKey: string): Promise<any[]> {
  if (!sessionKey) return [];
  const path = `connect_sessions/${sessionKey}/devices`;
  try {
    const snap = await get(ref(rtdb, path));
    const val = snap.val();
    return val && typeof val === 'object' ? Object.values(val).filter(Boolean) : [];
  } catch (error) {
    reportCloudSyncError('GET', path, error);
    return [];
  }
}

export async function fetchConnectPlaybackStateFromCloud(sessionKey: string): Promise<any | null> {
  if (!sessionKey) return null;
  const path = `connect_sessions/${sessionKey}/state/current`;
  try {
    const snap = await get(ref(rtdb, path));
    return snap.exists() ? snap.val() : null;
  } catch (error) {
    reportCloudSyncError('GET', path, error);
    return null;
  }
}

// ============================================================================
// Real-Time Account-Wide Library & Playlists (Keyed by Account Session Key via RTDB)
// ============================================================================

export interface AccountLibraryCloudDoc {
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
  updatedAt?: any;
}

export interface AccountPlaylistCloudDoc {
  id: string;
  name: string;
  description: string;
  coverUrl: string;
  trackIds: string[];
  tracksJson?: string;
  ownerName?: string;
  accentColor?: string;
  isPrivate?: boolean;
  updatedByDeviceId?: string;
  updatedAtMs: number;
  updatedAt?: any;
}

export async function fetchAccountLibraryFromCloud(
  sessionKey: string
): Promise<AccountLibraryCloudDoc | null> {
  if (!sessionKey) return null;
  const path = `connect_sessions/${sessionKey}/state/library`;
  try {
    const snap = await get(ref(rtdb, path));
    return snap.exists() ? normalizeRtdbLibraryDoc(snap.val()) : null;
  } catch (error) {
    reportCloudSyncError('GET', path, error);
    return null;
  }
}

export function subscribeToAccountLibrary(
  sessionKey: string,
  onUpdate: (data: AccountLibraryCloudDoc | null) => void,
  onError?: (err: unknown) => void
): () => void {
  if (!sessionKey) return () => {};
  const path = `connect_sessions/${sessionKey}/state/library`;
  try {
    return onValue(
      ref(rtdb, path),
      (snap) => {
        onUpdate(snap.exists() ? normalizeRtdbLibraryDoc(snap.val()) : null);
      },
      (error) => {
        reportCloudSyncError('GET', path, error);
        onError?.(error);
      }
    );
  } catch (error) {
    reportCloudSyncError('GET', path, error);
    onError?.(error);
    return () => {};
  }
}

const VALID_THEME_ACCENTS = new Set(['emerald', 'purple', 'cyan', 'amber', 'rose', 'crimson']);
const VALID_AUDIO_QUALITIES = new Set(['normal', 'high', 'audiophile']);

export async function saveAccountLibraryToCloud(
  sessionKey: string,
  payload: {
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
): Promise<boolean> {
  if (!sessionKey) return false;
  const path = `connect_sessions/${sessionKey}/state/library`;
  const docData: Record<string, any> = {
    likedTrackIds: (payload.likedTrackIds || []).slice(0, 1000).map((id) => String(id).slice(0, 128)),
    savedPlaylistIds: (payload.savedPlaylistIds || []).slice(0, 500).map((id) => String(id).slice(0, 128)),
    updatedByDeviceId: sanitizeDeviceId(payload.updatedByDeviceId),
    updatedAtMs: Number.isFinite(payload.updatedAtMs) ? Math.max(0, payload.updatedAtMs) : Date.now(),
    revision: Number.isFinite(payload.revision) ? Math.max(0, Math.round(payload.revision)) : 1,
    updatedAt: rtdbServerTimestamp(),
  };

  if (Array.isArray(payload.historyTrackIds)) {
    docData.historyTrackIds = payload.historyTrackIds.slice(0, 100).map((id) => String(id).slice(0, 128));
  }
  if (Array.isArray(payload.queueTrackIds)) {
    docData.queueTrackIds = payload.queueTrackIds.slice(0, 100).map((id) => String(id).slice(0, 128));
  }
  if (typeof payload.savedTracksJson === 'string' && payload.savedTracksJson.length <= 395000) {
    docData.savedTracksJson = payload.savedTracksJson;
  }
  if (payload.themeAccent && VALID_THEME_ACCENTS.has(payload.themeAccent)) {
    docData.themeAccent = payload.themeAccent;
  }
  if (payload.audioQuality && VALID_AUDIO_QUALITIES.has(payload.audioQuality)) {
    docData.audioQuality = payload.audioQuality;
  }
  if (payload.eqPreset && typeof payload.eqPreset === 'string') {
    docData.eqPreset = payload.eqPreset.slice(0, 64);
  }
  if (Array.isArray(payload.tasteGenres)) {
    docData.tasteGenres = payload.tasteGenres.slice(0, 20).map((g) => String(g).slice(0, 64));
  }
  if (typeof payload.displayName === 'string' && payload.displayName.trim()) {
    docData.displayName = payload.displayName.trim().slice(0, 100);
  }
  if (typeof payload.photoURL === 'string') {
    docData.photoURL = payload.photoURL.startsWith('data:') ? '' : payload.photoURL.slice(0, 1000);
  }

  try {
    await set(ref(rtdb, path), stripUndefinedDeep(docData));
    clearLastFirestoreError();
    return true;
  } catch (error) {
    reportCloudSyncError('WRITE', path, error);
    return false;
  }
}

export async function fetchAccountPlaylistsFromCloud(
  sessionKey: string
): Promise<AccountPlaylistCloudDoc[]> {
  if (!sessionKey) return [];
  const path = `connect_sessions/${sessionKey}/playlists`;
  try {
    const snap = await get(ref(rtdb, path));
    const val = snap.val();
    if (!val || typeof val !== 'object') return [];
    return Object.values(val)
      .map(normalizeRtdbPlaylistDoc)
      .filter((p): p is AccountPlaylistCloudDoc => Boolean(p));
  } catch (error) {
    reportCloudSyncError('GET', path, error);
    return [];
  }
}

export function subscribeToAccountPlaylists(
  sessionKey: string,
  onUpdate: (playlists: AccountPlaylistCloudDoc[]) => void,
  onError?: (err: unknown) => void
): () => void {
  if (!sessionKey) return () => {};
  const path = `connect_sessions/${sessionKey}/playlists`;
  try {
    return onValue(
      ref(rtdb, path),
      (snap) => {
        const val = snap.val();
        const list =
          val && typeof val === 'object'
            ? Object.values(val)
                .map(normalizeRtdbPlaylistDoc)
                .filter((p): p is AccountPlaylistCloudDoc => Boolean(p))
            : [];
        onUpdate(list);
      },
      (error) => {
        reportCloudSyncError('GET', path, error);
        onError?.(error);
      }
    );
  } catch (error) {
    reportCloudSyncError('GET', path, error);
    onError?.(error);
    return () => {};
  }
}

export async function saveAccountPlaylistToCloud(
  sessionKey: string,
  playlist: {
    id: string;
    name: string;
    description?: string;
    coverUrl?: string;
    trackIds: string[];
    tracksJson?: string;
    ownerName?: string;
    accentColor?: string;
    isPrivate?: boolean;
    updatedByDeviceId?: string;
    updatedAtMs?: number;
  }
): Promise<boolean> {
  if (!sessionKey || !playlist?.id) return false;
  const cleanId = sanitizeDeviceId(playlist.id);
  const path = `connect_sessions/${sessionKey}/playlists/${cleanId}`;
  const rawCover = playlist.coverUrl || '';
  const safeCover = rawCover.startsWith('data:') ? '' : rawCover.slice(0, 1000);
  const docData: Record<string, any> = {
    id: cleanId,
    name: (playlist.name || 'My Playlist').slice(0, 120) || 'My Playlist',
    description: (playlist.description || '').slice(0, 500),
    coverUrl: safeCover,
    trackIds: (playlist.trackIds || []).slice(0, 500).map((id) => String(id).slice(0, 128)),
    updatedAtMs:
      typeof playlist.updatedAtMs === 'number' && Number.isFinite(playlist.updatedAtMs)
        ? Math.max(0, playlist.updatedAtMs)
        : Date.now(),
    updatedAt: rtdbServerTimestamp(),
  };

  if (typeof playlist.tracksJson === 'string' && playlist.tracksJson.length <= 195000) {
    docData.tracksJson = playlist.tracksJson;
  }
  if (typeof playlist.ownerName === 'string' && playlist.ownerName.trim()) {
    docData.ownerName = playlist.ownerName.trim().slice(0, 100);
  }
  if (typeof playlist.accentColor === 'string' && playlist.accentColor) {
    docData.accentColor = playlist.accentColor.slice(0, 64);
  }
  if (typeof playlist.isPrivate === 'boolean') {
    docData.isPrivate = playlist.isPrivate;
  }
  if (playlist.updatedByDeviceId) {
    docData.updatedByDeviceId = sanitizeDeviceId(playlist.updatedByDeviceId);
  }

  try {
    await set(ref(rtdb, path), stripUndefinedDeep(docData));
    clearLastFirestoreError();
    return true;
  } catch (error) {
    reportCloudSyncError('WRITE', path, error);
    return false;
  }
}

export async function deleteAccountPlaylistFromCloud(
  sessionKey: string,
  playlistId: string
): Promise<boolean> {
  if (!sessionKey || !playlistId) return false;
  const cleanId = sanitizeDeviceId(playlistId);
  const path = `connect_sessions/${sessionKey}/playlists/${cleanId}`;
  try {
    await remove(ref(rtdb, path));
    clearLastFirestoreError();
    return true;
  } catch (error) {
    reportCloudSyncError('DELETE', path, error);
    return false;
  }
}

// ============================================================================
// Real-Time Account Live Playback State (Remembers Where User Left Off Live Across Devices)
// ============================================================================

export interface LiveAccountPlayback {
  track: Track;
  position: number;
  duration: number;
  queue?: Track[];
  queueIndex?: number;
  isPlaying?: boolean;
  volume?: number;
  repeatMode?: string;
  isShuffle?: boolean;
  updatedAtMs?: number;
}

export async function saveLiveAccountPlayback(sessionKey: string, data: Partial<LiveAccountPlayback>) {
  if (!sessionKey) return;
  const path = `connect_sessions/${sessionKey}/state/playback`;
  const cleanTrack = data.track
    ? {
        id: String(data.track.id || ''),
        title: String(data.track.title || ''),
        artist: String(data.track.artist || ''),
        album: String(data.track.album || 'Single'),
        duration: typeof data.track.duration === 'number' ? data.track.duration : 210,
        coverUrl: String(data.track.coverUrl || ''),
        audioUrl: data.track.audioUrl || null,
        youtubeId: data.track.youtubeId || null,
        isLossless: Boolean(data.track.isLossless),
        bitrate: data.track.bitrate || '320 kbps',
      }
    : null;

  const docData: Record<string, any> = {
    position:
      typeof data.position === 'number' && Number.isFinite(data.position)
        ? Math.max(0, Math.round(data.position * 10) / 10)
        : 0,
    duration:
      typeof data.duration === 'number' && Number.isFinite(data.duration) && data.duration >= 0
        ? Math.round(data.duration)
        : 210,
    isPlaying: Boolean(data.isPlaying),
    volume:
      typeof data.volume === 'number' && Number.isFinite(data.volume)
        ? Math.max(0, Math.min(1, data.volume))
        : 0.8,
    repeatMode: ['off', 'all', 'one'].includes(data.repeatMode || '') ? data.repeatMode : 'off',
    isShuffle: Boolean(data.isShuffle),
    updatedAt: rtdbServerTimestamp(),
    updatedAtMs: Date.now(),
  };

  if (cleanTrack) {
    docData.track = cleanTrack;
  }
  if (Array.isArray(data.queue) && data.queue.length > 0) {
    docData.queue = data.queue.slice(0, 30).map((t) => ({
      id: String(t.id || ''),
      title: String(t.title || ''),
      artist: String(t.artist || ''),
      album: String(t.album || 'Single'),
      duration: typeof t.duration === 'number' ? t.duration : 210,
      coverUrl: String(t.coverUrl || ''),
      audioUrl: t.audioUrl || null,
      youtubeId: t.youtubeId || null,
      bitrate: t.bitrate || '320 kbps',
    }));
  }

  try {
    await set(ref(rtdb, path), stripUndefinedDeep(docData));
  } catch (error) {
    reportCloudSyncError('WRITE', path, error);
  }
}

export function subscribeToLiveAccountPlayback(
  sessionKey: string,
  onUpdate: (state: LiveAccountPlayback | null) => void
): () => void {
  if (!sessionKey) return () => {};
  const path = `connect_sessions/${sessionKey}/state/playback`;
  try {
    return onValue(
      ref(rtdb, path),
      (snap) => {
        onUpdate(snap.exists() ? (snap.val() as LiveAccountPlayback) : null);
      },
      (error) => {
        reportCloudSyncError('GET', path, error);
      }
    );
  } catch (error) {
    reportCloudSyncError('GET', path, error);
    return () => {};
  }
}

export function subscribeToConnectPlaybackState(
  sessionKey: string,
  onUpdate: (data: any) => void
): () => void {
  if (!sessionKey) return () => {};
  const path = `connect_sessions/${sessionKey}/state/current`;
  try {
    return onValue(
      ref(rtdb, path),
      (snap) => {
        if (snap.exists()) {
          onUpdate(snap.val());
        }
      },
      (error) => {
        reportCloudSyncError('GET', path, error);
      }
    );
  } catch (error) {
    reportCloudSyncError('GET', path, error);
    return () => {};
  }
}

// ============================================================================
// CROWDSOURCED TRACK VERIFICATION (Report Mismatched / Fake Song & Vote Consensus)
// ============================================================================

export function subscribeToTrackOriginals(
  onUpdate: (records: VerifiedOriginalRecord[]) => void
): () => void {
  const path = 'track_originals';
  try {
    const q = query(collection(db, 'track_originals'), orderBy('updatedAt', 'desc'), limit(250));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const parsed: VerifiedOriginalRecord[] = [];
        for (const docSnap of snap.docs) {
          const d: any = docSnap.data();
          if (!d?.songKey || !d?.winningVersionJson) continue;
          try {
            const winningVersion = JSON.parse(d.winningVersionJson) as TrackVersionCandidate;
            const versions = d.versionsJson ? (JSON.parse(d.versionsJson) as TrackVersionCandidate[]) : [winningVersion];
            const updatedAtMs =
              typeof d.updatedAt?.toMillis === 'function' ? d.updatedAt.toMillis() : Date.now();
            parsed.push({
              songKey: String(d.songKey),
              normalizedQuery: String(d.normalizedQuery || ''),
              reportedTitle: String(d.reportedTitle || winningVersion.title || ''),
              reportedArtist: String(d.reportedArtist || winningVersion.artist || ''),
              winningVersionKey: String(d.winningVersionKey || winningVersion.candidateKey),
              winningVersion,
              versions: Array.isArray(versions) ? versions : [winningVersion],
              totalVotes: typeof d.totalVotes === 'number' ? d.totalVotes : 1,
              updatedAtMs,
            });
          } catch {
            // skip malformed record
          }
        }
        onUpdate(parsed);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );
    return unsub;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return () => {};
  }
}

export async function submitTrackOriginalVote(
  track: Track,
  chosenCandidate: TrackVersionCandidate,
  reason: TrackReportReason
): Promise<{ syncedToCloud: boolean; consensus: VerifiedOriginalRecord }> {
  const songKey = buildConsensusSongKey(track.title || chosenCandidate.title, track.artist || chosenCandidate.artist || '');
  const candidateKey = chosenCandidate.candidateKey || buildCandidateKey(chosenCandidate);
  const cleanCandidate: TrackVersionCandidate = {
    candidateKey,
    title: (chosenCandidate.title || track.title || 'Unknown Title').slice(0, 180),
    artist: (chosenCandidate.artist || track.artist || 'Unknown Artist').slice(0, 180),
    album: (chosenCandidate.album || track.album || 'Single').slice(0, 180),
    duration: typeof chosenCandidate.duration === 'number' && chosenCandidate.duration > 0 ? Math.round(chosenCandidate.duration) : 210,
    coverUrl: (chosenCandidate.coverUrl || track.coverUrl || '').slice(0, 600),
    ...(chosenCandidate.audioUrl ? { audioUrl: chosenCandidate.audioUrl.slice(0, 600) } : {}),
    ...(chosenCandidate.youtubeId ? { youtubeId: chosenCandidate.youtubeId.slice(0, 32) } : {}),
    source: chosenCandidate.source || (chosenCandidate.audioUrl ? 'studio' : 'youtube'),
  };

  const normalizedQuery = `${cleanCandidate.title.toLowerCase()} ${normalizePrimaryArtistKey(track.artist || cleanCandidate.artist)}`.trim().slice(0, 240);
  const localConsensus: VerifiedOriginalRecord = {
    songKey,
    normalizedQuery: normalizedQuery || 'song',
    reportedTitle: (track.title || cleanCandidate.title).slice(0, 200),
    reportedArtist: (track.artist || cleanCandidate.artist || '').slice(0, 200),
    winningVersionKey: candidateKey,
    winningVersion: { ...cleanCandidate, votes: 1 },
    versions: [{ ...cleanCandidate, votes: 1 }],
    totalVotes: 1,
    updatedAtMs: Date.now(),
  };

  const user = auth.currentUser;
  if (!user) {
    upsertLocalVerifiedOriginal(localConsensus);
    return { syncedToCloud: false, consensus: localConsensus };
  }

  try {
    const ok = await verifyCloudAuthToken(user);
    if (!ok) {
      upsertLocalVerifiedOriginal(localConsensus);
      return { syncedToCloud: false, consensus: localConsensus };
    }

    const voterId = String(user.uid).replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
    const votePayload = {
      voterId,
      candidateKey: candidateKey.slice(0, 128),
      reason,
      candidateJson: JSON.stringify(cleanCandidate).slice(0, 2900),
      updatedAt: serverTimestamp(),
    };

    await setDoc(doc(db, 'track_originals', songKey, 'votes', voterId), votePayload);

    const votesSnap = await getDocs(collection(db, 'track_originals', songKey, 'votes'));
    const rawVotes: RawTrackVote[] = [];
    for (const vDoc of votesSnap.docs) {
      const vd: any = vDoc.data();
      if (!vd?.voterId || !vd?.candidateKey || !vd?.candidateJson) continue;
      try {
        const parsedCand = JSON.parse(vd.candidateJson) as TrackVersionCandidate;
        const tsMs = typeof vd.updatedAt?.toMillis === 'function' ? vd.updatedAt.toMillis() : Date.now();
        rawVotes.push({
          voterId: String(vd.voterId),
          candidateKey: String(vd.candidateKey),
          candidate: parsedCand,
          updatedAtMs: tsMs,
        });
      } catch {
        // skip malformed vote
      }
    }

    const tally = tallyVersionVotes(rawVotes);
    if (!tally) {
      upsertLocalVerifiedOriginal(localConsensus);
      return { syncedToCloud: false, consensus: localConsensus };
    }

    const boundedVersions = tally.versions.slice(0, 12);
    let versionsJson = JSON.stringify(boundedVersions);
    if (versionsJson.length > 15500) {
      versionsJson = JSON.stringify(boundedVersions.slice(0, 6));
    }

    const summaryDoc = {
      songKey,
      normalizedQuery: normalizedQuery || 'song',
      reportedTitle: (track.title || tally.winningVersion.title).slice(0, 200),
      reportedArtist: (track.artist || tally.winningVersion.artist || '').slice(0, 200),
      winningVersionKey: tally.winningVersionKey.slice(0, 128),
      winningVersionJson: JSON.stringify(tally.winningVersion).slice(0, 3900),
      versionsJson,
      totalVotes: tally.totalVotes,
      updatedAt: serverTimestamp(),
    };

    await setDoc(doc(db, 'track_originals', songKey), summaryDoc);

    const cloudConsensus: VerifiedOriginalRecord = {
      songKey,
      normalizedQuery: summaryDoc.normalizedQuery,
      reportedTitle: summaryDoc.reportedTitle,
      reportedArtist: summaryDoc.reportedArtist,
      winningVersionKey: tally.winningVersionKey,
      winningVersion: tally.winningVersion,
      versions: boundedVersions,
      totalVotes: tally.totalVotes,
      updatedAtMs: Date.now(),
    };
    upsertLocalVerifiedOriginal(cloudConsensus);
    return { syncedToCloud: true, consensus: cloudConsensus };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `track_originals/${songKey}`);
    upsertLocalVerifiedOriginal(localConsensus);
    return { syncedToCloud: false, consensus: localConsensus };
  }
}

export async function publishConnectPlaybackStateToCloud(
  sessionKey: string,
  state: {
    activeDeviceId: string;
    updatedByDeviceId?: string | null;
    currentTrack?: any;
    currentTime?: number;
    duration?: number;
    isPlaying?: boolean;
    volume?: number;
    isMuted?: boolean;
    isShuffle?: boolean;
    repeatMode?: string;
    command?: any;
    revision?: number;
  }
): Promise<boolean> {
  if (!sessionKey) return false;
  const path = `connect_sessions/${sessionKey}/state/current`;
  const cleanTrack = state.currentTrack
    ? {
        id: state.currentTrack.id,
        title: state.currentTrack.title,
        artist: state.currentTrack.artist,
        album: state.currentTrack.album || 'Single',
        duration:
          typeof state.currentTrack.duration === 'number' && Number.isFinite(state.currentTrack.duration)
            ? Math.max(0, state.currentTrack.duration)
            : 210,
        coverUrl: state.currentTrack.coverUrl || '',
        audioUrl: state.currentTrack.audioUrl || null,
        youtubeId: state.currentTrack.youtubeId || null,
      }
    : null;

  const docData: Record<string, any> = {
    activeDeviceId: sanitizeDeviceId(state.activeDeviceId),
    updatedByDeviceId: state.updatedByDeviceId
      ? sanitizeDeviceId(state.updatedByDeviceId)
      : state.command?.senderDeviceId
      ? sanitizeDeviceId(state.command.senderDeviceId)
      : null,
    currentTime:
      typeof state.currentTime === 'number' && Number.isFinite(state.currentTime)
        ? Math.max(0, Math.round(state.currentTime * 10) / 10)
        : 0,
    duration:
      typeof state.duration === 'number' && Number.isFinite(state.duration) && state.duration >= 0
        ? state.duration
        : 210,
    isPlaying: Boolean(state.isPlaying),
    volume:
      typeof state.volume === 'number' && Number.isFinite(state.volume)
        ? Math.max(0, Math.min(1, state.volume))
        : 0.8,
    isMuted: Boolean(state.isMuted),
    isShuffle: Boolean(state.isShuffle),
    repeatMode: ['off', 'all', 'one'].includes(state.repeatMode || '') ? state.repeatMode : 'off',
    revision:
      typeof state.revision === 'number' && Number.isFinite(state.revision) && state.revision >= 0
        ? Math.round(state.revision) + 1
        : 1,
    updatedAt: rtdbServerTimestamp(),
  };

  if (cleanTrack) {
    docData.currentTrack = cleanTrack;
  }
  if (state.command) {
    docData.command = {
      type: state.command.type || 'SYNC_STATE',
      senderDeviceId: state.command.senderDeviceId ? sanitizeDeviceId(state.command.senderDeviceId) : null,
      targetDeviceId: state.command.targetDeviceId ? sanitizeDeviceId(state.command.targetDeviceId) : null,
      seekTime:
        typeof state.command.seekTime === 'number' && Number.isFinite(state.command.seekTime)
          ? Math.max(0, state.command.seekTime)
          : 0,
      isPlaying: Boolean(state.command.isPlaying),
    };
    if (state.command.track) {
      (docData.command as any).track = {
        id: String(state.command.track.id || ''),
        title: String(state.command.track.title || ''),
        artist: String(state.command.track.artist || ''),
        duration:
          typeof state.command.track.duration === 'number' && Number.isFinite(state.command.track.duration)
            ? Math.max(0, state.command.track.duration)
            : 210,
        coverUrl: String(state.command.track.coverUrl || ''),
        audioUrl: state.command.track.audioUrl || null,
        youtubeId: state.command.track.youtubeId || null,
      };
    }
  }

  try {
    await set(ref(rtdb, path), stripUndefinedDeep(docData));
    clearLastFirestoreError();
    return true;
  } catch (error) {
    reportCloudSyncError('WRITE', path, error);
    return false;
  }
}

export async function removeDeviceFromCloud(sessionKey: string, deviceId: string) {
  if (!sessionKey || !deviceId) return;
  const cleanId = sanitizeDeviceId(deviceId);
  const path = `connect_sessions/${sessionKey}/devices/${cleanId}`;
  try {
    await remove(ref(rtdb, path));
  } catch (error) {
    reportCloudSyncError('DELETE', path, error);
  }
}

// ============================================================================
// CENTRAL COMMUNITY CHARTS & FAVORITES/PLAY STATS
// ============================================================================

export async function recordGlobalTrackStat(
  track: Track,
  type: 'play' | 'repeat' | 'fav',
  isFavPositive: boolean = true
): Promise<void> {
  if (!track || !track.id) return;
  const path = `global_charts/${track.id}`;
  try {
    const cleanId = String(track.id).replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
    const ref = doc(db, 'global_charts', cleanId);
    const payload: any = {
      id: cleanId,
      title: (track.title || 'Unknown Title').slice(0, 200),
      artist: (track.artist || 'Unknown Artist').slice(0, 200),
      album: (track.album || 'Single').slice(0, 200),
      duration: typeof track.duration === 'number' && !isNaN(track.duration) ? track.duration : 210,
      coverUrl: track.coverUrl ? String(track.coverUrl).slice(0, 1000) : '',
      audioUrl: track.audioUrl ? String(track.audioUrl).slice(0, 1000) : '',
      isLossless: Boolean(track.isLossless),
      updatedAt: serverTimestamp(),
    };

    if (type === 'play') {
      payload.playCount = increment(1);
      payload.lastPlayedAt = serverTimestamp();
    } else if (type === 'repeat') {
      payload.repeatCount = increment(1);
      payload.lastPlayedAt = serverTimestamp();
    } else if (type === 'fav') {
      payload.favoriteCount = increment(isFavPositive ? 1 : -1);
    }

    await setDoc(ref, payload, { merge: true });
  } catch (error) {
    // Non-blocking for offline / network hiccups
    console.warn(`[Firestore] Global stat recording skipped:`, error);
  }
}

export function subscribeToGlobalTopCharts(
  onUpdate: (tracks: Track[]) => void
): () => void {
  const path = 'global_charts';
  try {
    const q = query(
      collection(db, 'global_charts'),
      orderBy('updatedAt', 'desc'),
      limit(100)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const rawTracks: any[] = snap.docs.map((d) => d.data());
        // Rank dynamically by: playCount * 1 + repeatCount * 2 + favoriteCount * 3
        rawTracks.sort((a, b) => {
          const scoreA = (a.playCount || 0) + (a.repeatCount || 0) * 2 + (a.favoriteCount || 0) * 3;
          const scoreB = (b.playCount || 0) + (b.repeatCount || 0) * 2 + (b.favoriteCount || 0) * 3;
          return scoreB - scoreA;
        });
        const mappedTracks: Track[] = rawTracks.map((d) => ({
          id: d.id,
          title: d.title,
          artist: d.artist,
          album: d.album || 'Single',
          duration: d.duration || 210,
          coverUrl: d.coverUrl || '',
          audioUrl: d.audioUrl || undefined,
          isLossless: Boolean(d.isLossless),
          bitrate: d.bitrate || '320 kbps',
          genre: 'Top Chart',
          bpm: 120,
          year: 2025,
        }));
        onUpdate(mappedTracks);
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, path);
      }
    );
    return unsub;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return () => {};
  }
}

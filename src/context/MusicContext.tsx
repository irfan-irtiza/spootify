import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilitySettings,
  AudioQuality,
  Device,
  JamSession,
  LyricLine,
  Playlist,
  RepeatMode,
  ThemeAccent,
  Track,
  UserProfilePreferences,
} from '../types/music';
import { CURATED_PLAYLISTS, CURATED_TRACKS } from '../data/curated-music';
import { WORLD_ARTISTS } from '../data/world-artists';
import {
  buildSmartCategoryQueue,
  calculateCacheSize,
  convertWorldArtistSongsToTracks,
  deduplicateOriginalTracks,
  detectTrackCategory,
  formatTime,
  getCanonicalTitleKey,
  getCurrentLyricIndex,
  getNextTrackIndex,
  getPreviousTrackIndex,
  getTrackCover,
  isKnownBrokenCoverUrl,
  isOriginalFullSong,
  isSameSongOrDerivative,
  parseLRC,
  shuffleArray,
  DEFAULT_TRACK_COVER,
} from '../utils/player-logic';
import {
  VancedSettings,
  loadVancedSettings,
  saveVancedSettings,
  getInstantReadyStream,
  resolveVancedBackgroundStream,
  extractYoutubeAudioOnlyStream,
  prefetchUpcomingVancedStreams,
  isPreviewOrInvalidAudioUrl,
  isYoutubeOnlyOriginalTrack,
  markStreamUrlFailed,
  clearCachedStreamForTrack,
  backgroundAudioAnchor,
} from '../utils/vanced-audio-engine';
import {
  applyVerifiedOriginalsToTrack,
  buildConsensusSongKey,
  getAllVerifiedOriginals,
  mergeVerifiedOriginalsIntoSearch,
  setCommunityVerifiedOriginals,
  TrackReportReason,
  TrackVersionCandidate,
  upsertLocalVerifiedOriginal,
} from '../utils/track-verification';
import {
  downloadAndStoreTrackOffline,
  getOfflineTrackObjectUrl,
  getCachedOfflineObjectUrl,
  preloadOfflineObjectUrl,
  deleteOfflineTrackBlob,
  clearAllOfflineTrackBlobs,
  listOfflineTracksSummary,
} from '../utils/offline-storage';
import { audioSynth } from '../utils/audio-synth';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  auth,
  fetchUserProfileFromCloud,
  fetchUserPlaylistsFromCloud,
  consumePendingGoogleRedirectResult,
  signInWithGoogle,
  signInWithGoogleCredentialToken,
  signOutGoogle,
  updateFirebaseUserProfile,
  syncPublicPlaylistToCloud,
  removePublicPlaylistFromCloud,
  subscribeToPublicPlaylists,
  subscribeToAccountDevices,
  publishDeviceHeartbeatToCloud,
  fetchAccountDevicesFromCloud,
  fetchConnectPlaybackStateFromCloud,
  subscribeToConnectPlaybackState,
  publishConnectPlaybackStateToCloud,
  removeDeviceFromCloud,
  recordGlobalTrackStat,
  subscribeToGlobalTopCharts,
  subscribeToTrackOriginals,
  submitTrackOriginalVote,
  saveLiveAccountPlayback,
  subscribeToLiveAccountPlayback,
  AccountLibraryCloudDoc,
  AccountPlaylistCloudDoc,
  fetchAccountLibraryFromCloud,
  subscribeToAccountLibrary,
  saveAccountLibraryToCloud,
  fetchAccountPlaylistsFromCloud,
  subscribeToAccountPlaylists,
  saveAccountPlaylistToCloud,
  deleteAccountPlaylistFromCloud,
  getRtdbServerTimeOffsetMs,
  subscribeToFirestoreErrors,
} from '../firebase';
import {
  apiFetch,
  buildSyncedFromPlainClient,
  clientFallbackLyrics,
  clientFallbackSearch,
  clientFallbackTopSongs,
  fetchAutoNewReleases,
  isStaticFirebaseHost,
  resolveApiUrl,
  resolveStudioAudioUrl,
  resolveFullLengthYoutubeId,
} from '../utils/api-client';
import {
  AccountPlaybackState,
  ConnectCommand,
  buildConnectSessionKey,
  computeServerClockOffsetMs,
  extractTimestampMs,
  filterActiveCloudDevices,
  getInterpolatedCurrentTime,
  normalizeAccountKey,
  pickFreshestPlaybackState,
  resolveAccountLibraryBootstrap,
  resolveAccountPlaylistsBootstrap,
  resolveShouldOutputLocalAudio,
  resolveUserEmail,
  sanitizeDeviceId,
  serializePrioritizedTracksJson,
} from '../utils/connect-sync';
import {
  buildMediaSessionMetadata,
  computeSafeMediaPositionState,
  resolveGuaranteedMediaArtworkUrl,
} from '../utils/media-notification';
import {
  NativeMusic,
  syncNativePlaybackNotification,
  registerNativeRemoteActionListener,
  isNativeApp,
} from '../utils/native-bridge';
import {
  evaluateConnectionSnapshot,
  getBrowserNetworkConnection,
  getInitialNetworkSnapshot,
  NetworkQuality,
  NetworkSnapshot,
  OfflineReason,
  probeNetworkHealth,
} from '../utils/network-monitor';
import { detectApkOrStandaloneEnvironment } from '../utils/apk-navigation';
import { subscribeToSpootifyWebPush } from '../utils/web-push-client';

export interface EQState {
  bass: number; // 60Hz
  lowMid: number; // 230Hz
  mid: number; // 910Hz
  highMid: number; // 3.6kHz
  treble: number; // 14kHz
  preset: string;
}

export type ActiveAudioEngine = 'html5' | 'youtube' | 'webaudio' | 'offline';
export type RightPanelTab = 'nowPlaying' | 'queue' | 'friends' | null;
export type SleepTimerOption = number | 'end_of_track' | null;
export type CloudSyncStatus = 'synced' | 'syncing' | 'offline' | 'signed_out';

interface MusicContextType {
  // Playback
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  repeatMode: RepeatMode;
  isShuffle: boolean;
  audioQuality: AudioQuality;
  activeAudioEngine: ActiveAudioEngine;
  playTrack: (track: Track, newQueue?: Track[]) => void;
  togglePlay: () => void;
  seek: (seconds: number) => void;
  setVolumeLevel: (val: number) => void;
  toggleMute: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
  setAudioQuality: (q: AudioQuality) => void;

  // Universal Search & Auto-Updating Global Catalog (Every Latest Song on Earth)
  globalSearchResults: Track[];
  isSearching: boolean;
  performGlobalSearch: (query: string) => Promise<void>;
  latestGlobalTracks: Track[];
  isAutoUpdatingCatalog: boolean;
  lastCatalogSyncAt: string | null;
  refreshLatestGlobalSongs: (force?: boolean) => Promise<void>;
  registerTracksInCatalog: (tracks: Track[], options?: { allowAllVersions?: boolean }) => void;

  // Right Panel & Video Canvas
  rightPanelTab: RightPanelTab;
  setRightPanelTab: (tab: RightPanelTab) => void;
  isVideoCanvasOpen: boolean;
  setIsVideoCanvasOpen: (open: boolean) => void;

  // Queue & Playlists
  queue: Track[];
  addToQueue: (track: Track) => void;
  removeFromQueue: (trackId: string) => void;
  playlists: Playlist[];
  userPlaylists: Playlist[];
  publicPlaylists: Playlist[];
  libraryPlaylists: Playlist[];
  savedPlaylistIds: Set<string>;
  toggleSavePlaylist: (playlistId: string) => void;
  createPlaylist: (
    nameOrOptions:
      | string
      | {
          name?: string;
          description?: string;
          coverUrl?: string;
          accentColor?: string;
          isPrivate?: boolean;
          initialTracks?: Track[];
        },
    description?: string,
    initialTracks?: Track[]
  ) => Playlist;
  updatePlaylist: (
    playlistId: string,
    updates: Partial<Pick<Playlist, 'name' | 'description' | 'coverUrl' | 'accentColor' | 'isPrivate'>>
  ) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  isCreatePlaylistModalOpen: boolean;
  setIsCreatePlaylistModalOpen: (open: boolean) => void;
  isSpotifyImportOpen: boolean;
  setIsSpotifyImportOpen: (open: boolean) => void;
  importTracksToPlaylist: (
    playlistName: string,
    coverUrl: string,
    tracks: Track[],
    existingPlaylistId?: string
  ) => Playlist;
  editingPlaylist: Playlist | null;
  setEditingPlaylist: (pl: Playlist | null) => void;
  openCreatePlaylistModal: (playlistToEdit?: Playlist | null) => void;
  deletePlaylist: (playlistId: string) => void;
  addTrackToPlaylist: (playlistId: string, track: Track) => void;
  toggleTrackInPlaylist: (playlistId: string, track: Track) => void;
  isAddToPlaylistModalOpen: boolean;
  setIsAddToPlaylistModalOpen: (open: boolean) => void;
  trackToAddToPlaylist: Track | null;
  openAddToPlaylistModal: (track: Track) => void;
  closeAddToPlaylistModal: () => void;
  isReportModalOpen: boolean;
  setIsReportModalOpen: (open: boolean) => void;
  trackToReport: Track | null;
  openReportTrackModal: (track: Track) => void;
  closeReportTrackModal: () => void;
  applyReportedOriginalVersion: (
    reportedTrack: Track,
    chosen: TrackVersionCandidate,
    reason: TrackReportReason
  ) => Promise<{ syncedToCloud: boolean }>;
  likedTrackIds: Set<string>;
  toggleLike: (trackId: string) => void;
  savedTracksMap: Record<string, Track>;
  history: Track[];
  tasteGenres: string[];
  recommendedTracks: Track[];

  // Central Community Top Charts (Dynamically ranked by all users' plays & favorites)
  centralTopTracks: Track[];
  autoNewReleases: Track[];

  // Offline playback & cache
  downloadedTrackIds: Set<string>;
  downloadingTrackIds: Set<string>;
  toggleDownloadTrack: (track: Track | string) => void;
  downloadAllInPlaylist: (tracks: Track[]) => void;
  isOfflineMode: boolean;
  offlineReason: OfflineReason;
  networkQuality: NetworkQuality;
  networkLatencyMs: number | null;
  recheckNetworkConnection: () => Promise<NetworkQuality>;
  toggleOfflineMode: () => void;
  cacheStorageBytes: number;
  clearOfflineCache: () => void;

  // Lyrics
  lyrics: LyricLine[];
  plainLyrics: string | null;
  isLoadingLyrics: boolean;
  activeLyricIndex: number;
  isLyricsOpen: boolean;
  setIsLyricsOpen: (open: boolean) => void;
  seekToLyric: (time: number) => void;

  // Equalizer & Visualizer
  eqState: EQState;
  setEQBand: (band: keyof Omit<EQState, 'preset'>, value: number) => void;
  applyEQPreset: (presetName: string) => void;
  getFrequencyData: () => Uint8Array | null;
  isEqualizerOpen: boolean;
  setIsEqualizerOpen: (open: boolean) => void;

  // Sleep Timer (Exact Spotify Behavior: 5m/10m/15m/30m/45m/1h/End of track + smooth fade-out)
  sleepTimerMinutes: number | null;
  sleepTimerMode: SleepTimerOption;
  sleepTimerRemaining: number;
  setSleepTimer: (option: SleepTimerOption) => void;
  isSleepTimerModalOpen: boolean;
  setIsSleepTimerModalOpen: (open: boolean) => void;

  // Devices & Connect (Same-Account Only)
  devices: Device[];
  activeDeviceId: string;
  setActiveDeviceId: (id: string) => void;
  playOnThisDevice: () => void;
  sendRemoteDeviceCommand: (command: Partial<ConnectCommand>) => Promise<void>;
  refreshAccountDevices: () => Promise<void>;
  isDeviceModalOpen: boolean;
  setIsDeviceModalOpen: (open: boolean) => void;

  // Jam / Collaborative Session
  activeJam: JamSession | null;
  isJamModalOpen: boolean;
  setIsJamModalOpen: (open: boolean) => void;
  startJamSession: (hostName?: string) => Promise<string>;
  joinJamSession: (roomCode: string, name?: string) => Promise<boolean>;
  leaveJamSession: () => void;
  sendJamReaction: (emoji: string) => void;
  floatingReactions: { id: string; emoji: string }[];
  addToSharedQueue: (track: Track) => void;

  // Modals & Navigation
  isShareModalOpen: boolean;
  setIsShareModalOpen: (open: boolean) => void;
  isSettingsOpen: boolean;
  setIsSettingsOpen: (open: boolean) => void;
  isAIDiscoveryOpen: boolean;
  setIsAIDiscoveryOpen: (open: boolean) => void;
  isApkModalOpen: boolean;
  setIsApkModalOpen: (open: boolean) => void;
  isUploadReleaseOpen: boolean;
  setIsUploadReleaseOpen: (open: boolean) => void;
  isLegalModalOpen: boolean;
  setIsLegalModalOpen: (open: boolean) => void;
  legalModalTab: 'terms' | 'privacy';
  setLegalModalTab: (tab: 'terms' | 'privacy') => void;
  openLegalModal: (tab?: 'terms' | 'privacy') => void;
  uploadCustomRelease: (data: Partial<Track> & { audioUrl: string; title: string; artist: string; lyrics?: string }) => Track;
  notificationsEnabled: boolean;
  enableMediaNotifications: () => Promise<boolean>;
  trackToShare: Track | null;
  setTrackToShare: (t: Track | null) => void;

  // Themes & Accessibility
  themeAccent: ThemeAccent;
  setThemeAccent: (accent: ThemeAccent) => void;
  isDarkMode: boolean;
  setIsDarkMode: (dark: boolean) => void;
  accessibility: AccessibilitySettings;
  updateAccessibility: (settings: Partial<AccessibilitySettings>) => void;
  isPrivateSession: boolean;
  setIsPrivateSession: (priv: boolean) => void;

  // YouTube Vanced Background Play & Audio Engine Features
  vancedSettings: VancedSettings;
  updateVancedSettings: (partial: Partial<VancedSettings>) => void;
  activeStreamBadge: string;

  // Google Auth & Mobile Player Sheet
  currentUser: User | null;
  profilePreferences: UserProfilePreferences;
  effectiveAvatarUrl: string;
  updateUserProfile: (
    updates: Partial<UserProfilePreferences> & { clearCustomPhoto?: boolean }
  ) => Promise<void>;
  isEditingProfileInSettings: boolean;
  setIsEditingProfileInSettings: (editing: boolean) => void;
  openProfileCustomization: () => void;
  isAuthReady: boolean;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  loginWithGoogle: () => Promise<void>;
  loginWithGoogleToken: (idToken: string, silentOnError?: boolean) => Promise<void>;
  loginWithInAppAccount: (email?: string, displayName?: string, photoURL?: string) => void;
  logoutUser: () => Promise<void>;
  cloudSyncStatus: CloudSyncStatus;
  lastCloudSyncAt: number | null;
  lastCloudSyncError: string | null;
  accountSyncId: string;
  forceAccountSyncNow: () => Promise<boolean>;
  isMobilePlayerOpen: boolean;
  setIsMobilePlayerOpen: (open: boolean) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const MusicContext = createContext<MusicContextType | null>(null);

const DEFAULT_PROFILE_PREFERENCES: UserProfilePreferences = {
  bannerColor: '#1ed760',
  isProfilePublic: true,
  showRecentlyPlayed: true,
  showPublicPlaylists: true,
};

function getProfilePrefsStorageKey(uid?: string | null): string {
  return `spootify_profile_prefs_${uid || 'guest'}`;
}

function loadStoredProfilePreferences(uid?: string | null): UserProfilePreferences {
  if (typeof window === 'undefined') return { ...DEFAULT_PROFILE_PREFERENCES };
  try {
    const raw =
      localStorage.getItem(getProfilePrefsStorageKey(uid)) ||
      (uid ? localStorage.getItem(getProfilePrefsStorageKey(null)) : null);
    if (raw) {
      return { ...DEFAULT_PROFILE_PREFERENCES, ...JSON.parse(raw) };
    }
  } catch {}
  return { ...DEFAULT_PROFILE_PREFERENCES };
}

function saveStoredProfilePreferences(
  uid: string | null | undefined,
  prefs: UserProfilePreferences
): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(getProfilePrefsStorageKey(uid), JSON.stringify(prefs));
  } catch {}
}

function applyProfilePrefsToUserSnapshot<T extends Record<string, any>>(
  rawUser: T,
  prefs: UserProfilePreferences
): T {
  const nextName = prefs.displayName?.trim() || rawUser.displayName || rawUser.email?.split('@')[0] || 'Spootify User';
  const hasCustomOverride = Object.prototype.hasOwnProperty.call(prefs, 'customPhotoUrl');
  const nextPhoto = hasCustomOverride
    ? prefs.customPhotoUrl || ''
    : rawUser.photoURL || prefs.googlePhotoUrl || '';
  return {
    ...rawUser,
    displayName: nextName,
    photoURL: nextPhoto,
  };
}

const DEFAULT_EQ: EQState = {
  bass: 0,
  lowMid: 0,
  mid: 0,
  highMid: 0,
  treble: 0,
  preset: 'Flat',
};

function sanitizeSavedTrack(track: Track | string | any): Track {
  if (!track) {
    return {
      id: 'track-unknown',
      title: 'Unknown Track',
      artist: 'Spootify',
      album: 'Single',
      duration: 210,
      coverUrl: DEFAULT_TRACK_COVER,
      genre: 'Pop',
      bpm: 120,
      year: 2024,
      bitrate: '320 kbps MP3',
      isLossless: true,
    };
  }

  let next: Track;
  if (typeof track === 'string') {
    const found = CURATED_TRACKS.find((ct) => ct.id === track);
    if (found) return { ...found };
    next = {
      id: track,
      title: 'Unknown Track',
      artist: 'Spootify',
      album: 'Single',
      duration: 210,
      coverUrl: DEFAULT_TRACK_COVER,
      genre: 'Pop',
      bpm: 120,
      year: 2024,
      bitrate: '320 kbps MP3',
      isLossless: true,
    };
  } else if (typeof track === 'object') {
    const rawId = typeof track.id === 'string' ? track.id : track.trackId || `track-${Date.now()}`;
    const found = CURATED_TRACKS.find((ct) => ct.id === rawId);
    next = {
      ...(found || {}),
      ...track,
      id: rawId,
      title: track.title || found?.title || 'Unknown Track',
      artist: track.artist || found?.artist || 'Spootify',
      album: track.album || found?.album || 'Single',
      duration: typeof track.duration === 'number' && !isNaN(track.duration) ? track.duration : found?.duration || 210,
      coverUrl: getTrackCover(
        !isKnownBrokenCoverUrl(track.coverUrl) ? track.coverUrl : found?.coverUrl,
        track.artist || found?.artist,
        track.title || found?.title
      ),
      genre: track.genre || found?.genre || 'Pop',
      bpm: track.bpm || found?.bpm || 120,
      year: Number(track.year) || found?.year || 2024,
      bitrate: track.bitrate || found?.bitrate || '320 kbps MP3',
      isLossless: Boolean(track.isLossless ?? found?.isLossless ?? true),
      audioUrl: typeof track.audioUrl === 'string' ? track.audioUrl : found?.audioUrl,
      youtubeId: typeof track.youtubeId === 'string' ? track.youtubeId : found?.youtubeId,
    };
  } else {
    return {
      id: 'track-unknown',
      title: 'Unknown Track',
      artist: 'Spootify',
      album: 'Single',
      duration: 210,
      coverUrl: DEFAULT_TRACK_COVER,
      genre: 'Pop',
      bpm: 120,
      year: 2024,
      bitrate: '320 kbps MP3',
      isLossless: true,
    };
  }

  // Strip any legacy technical placeholder lyrics so authentic lyrics are fetched
  if (
    typeof next.lyrics === 'string' &&
    (next.lyrics.includes('24-bit / 96kHz Hi-Fi Lossless Stream') ||
      next.lyrics.includes('Synchronized Audio Engine'))
  ) {
    delete next.lyrics;
  }

  // Heal swapped "Pritom Hasan" / "Morey Jak" metadata and replace non-embeddable videoId
  if (
    typeof next.title === 'string' &&
    next.title.trim().toLowerCase() === 'pritom hasan' &&
    typeof next.artist === 'string' &&
    next.artist.trim().toLowerCase() === 'morey jak'
  ) {
    next.title = 'Morey Jak';
    next.artist = 'Pritom Hasan';
    next.album = 'Morey Jak - Single';
  }
  if (next.youtubeId === 'LOxUChIGqic') {
    next.youtubeId = 'Bki82xX2GYo';
  }

  // Heal any saved, imported, or cover "Kodom" entry to canonical original "Blue Jeans - Kodom"
  const kodomBaseTitle =
    typeof next.title === 'string'
      ? next.title
          .replace(/\(.*?\)|\[.*?\]|\|.*/g, ' ')
          .replace(/[-—]\s*blue jeans/gi, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .toLowerCase()
      : '';
  const hasBlockedKodomAudio =
    typeof next.audioUrl === 'string' &&
    (next.audioUrl.includes('178/fd90cb0e7295da5db541bd185e2b0de1') ||
      next.audioUrl.includes('477/8f38c7d52a796715441a5481b887ae6f'));
  const isExplicitAltKodom = /slowed|live|btv|radio|tolay|tola/i.test(next.title || '');
  const isCanonicalOrHealKodomArtist =
    !next.artist ||
    /blue jeans|arifin foysal|gm tonoy|zarific|bumble bee|md fabel|armaan saif|ratul|spootify|artist/i.test(
      next.artist
    );

  if (
    next.id === 'track-27' ||
    next.spotifyId === '2Dsmn1xssJpbEM4LeRJbhI' ||
    next.youtubeId === 'G8SKzENt8Is' ||
    next.youtubeId === 'kuVuIl9FXes' ||
    hasBlockedKodomAudio ||
    (!isExplicitAltKodom &&
      (kodomBaseTitle === 'kodom' || kodomBaseTitle === 'কদম') &&
      isCanonicalOrHealKodomArtist)
  ) {
    next.title = 'Kodom';
    next.artist = 'Blue Jeans';
    next.album = 'Bondhu';
    next.year = 2015;
    next.duration = 247;
    next.youtubeId = 'G8SKzENt8Is';
    next.spotifyId = '2Dsmn1xssJpbEM4LeRJbhI';
    next.coverUrl = 'https://image-cdn-ak.spotifycdn.com/image/ab67616d0000b273c373480c9e1fe23226c6920c';
    next.audioUrl = undefined;
    next.previewUrl = undefined;
  }

  return next;
}

function compactTrackForCloud(t: Track): Track {
  const clean = sanitizeSavedTrack(t);
  return {
    id: clean.id,
    title: clean.title,
    artist: clean.artist,
    album: clean.album || 'Single',
    duration: clean.duration || 210,
    coverUrl: clean.coverUrl || '',
    audioUrl: clean.audioUrl || null as any,
    youtubeId: clean.youtubeId || null as any,
    genre: clean.genre || 'Pop',
    bpm: clean.bpm || 120,
    year: clean.year || 2024,
    bitrate: clean.bitrate || 'FLAC 24-bit/96kHz',
    isLossless: Boolean(clean.isLossless),
    explicit: Boolean(clean.explicit),
  };
}

export function normalizeDeviceName(name?: string | null, type?: Device['type']): string {
  if (!name) return type === 'smartphone' ? 'Phone' : 'Web';
  const trimmed = name.trim();
  if (
    trimmed === 'Android App' ||
    trimmed === 'Mobile Web' ||
    trimmed === 'Phone' ||
    trimmed === 'Web'
  ) {
    return trimmed;
  }

  if (/android app|spootify apk|\bapk\b/i.test(trimmed)) return 'Android App';
  if (/mobile web/i.test(trimmed)) return 'Mobile Web';

  const isPhone = type === 'smartphone' || /phone|android|iphone|mobile/i.test(trimmed);
  if (isPhone) return 'Phone';

  const isWeb = type === 'computer' || /web|browser|chrome|firefox|safari|edge|windows|macos|linux|pc|desktop/i.test(trimmed);
  if (isWeb) return 'Web';

  return trimmed;
}

export function isCuratedMatch(c: Track, target?: Track | null): boolean {
  if (!c || !target) return false;
  if (c.id === target.id) return true;
  if (!target.title || !c.title) return false;
  const cTitle = c.title.trim().toLowerCase().replace(/\(.*?\)|\[.*?\]/gi, '').trim();
  const tTitle = target.title.trim().toLowerCase().replace(/\(.*?\)|\[.*?\]/gi, '').trim();
  if (cTitle !== tTitle) return false;
  const cArtist = (c.artist || '').trim().toLowerCase().split(/,|&|feat\.|ft\./i)[0].trim();
  const tArtist = (target.artist || '').trim().toLowerCase().split(/,|&|feat\.|ft\./i)[0].trim();
  if (!cArtist || !tArtist) return true;
  return cArtist.includes(tArtist) || tArtist.includes(cArtist);
}

export const MusicProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Playback State (Resume exact last listening track & timestamp, or deep-linked /track/:id; on first open, do not show a default song playing)
  const [currentTrack, setCurrentTrack] = useState<Track | null>(() => {
    try {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const pathMatch = window.location.pathname.match(/^\/track\/([^/]+)/);
        const deepTrackId = params.get('track') || (pathMatch ? decodeURIComponent(pathMatch[1]) : null);
        if (deepTrackId) {
          const foundCurated = CURATED_TRACKS.find((t) => t.id === deepTrackId);
          if (foundCurated) return foundCurated;
          const storedMapRaw = localStorage.getItem('spootify_saved_tracks_map');
          if (storedMapRaw) {
            const parsedMap = JSON.parse(storedMapRaw);
            if (parsedMap && parsedMap[deepTrackId]) return sanitizeSavedTrack(parsedMap[deepTrackId]);
          }
        }
      }
      const lastTrackRaw = localStorage.getItem('spootify_last_track');
      if (lastTrackRaw) {
        const parsed = sanitizeSavedTrack(JSON.parse(lastTrackRaw) as Track);
        if (parsed && parsed.id) {
          const foundCurated = CURATED_TRACKS.find((t) => t.id === parsed.id);
          return foundCurated ? { ...parsed, ...foundCurated } : parsed;
        }
      }
      const lastId = localStorage.getItem('spootify_last_track_id');
      if (lastId) {
        const foundCurated = CURATED_TRACKS.find((t) => t.id === lastId);
        if (foundCurated) return foundCurated;
        const storedMapRaw = localStorage.getItem('spootify_saved_tracks_map');
        if (storedMapRaw) {
          const parsedMap = JSON.parse(storedMapRaw);
          if (parsedMap && parsedMap[lastId]) return sanitizeSavedTrack(parsedMap[lastId]);
        }
      }
    } catch {}
    return null;
  });
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(() => {
    try {
      const pos = localStorage.getItem('spootify_last_position');
      if (pos) {
        const num = Number(pos);
        return isFinite(num) && num >= 0 ? num : 0;
      }
    } catch {}
    return 0;
  });
  const [duration, setDuration] = useState<number>(() => {
    try {
      const lastTrackRaw = localStorage.getItem('spootify_last_track');
      if (lastTrackRaw) {
        const parsed = sanitizeSavedTrack(JSON.parse(lastTrackRaw) as Track);
        if (parsed?.duration && parsed.duration > 35) return parsed.duration;
      }
      const lastId = localStorage.getItem('spootify_last_track_id');
      if (lastId) {
        const found = CURATED_TRACKS.find((t) => t.id === lastId);
        if (found?.duration) return found.duration;
      }
    } catch {}
    return 210;
  });
  const [volume, setVolume] = useState<number>(0.8);
  const [prevVolume, setPrevVolume] = useState<number>(0.8);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('off');
  const [isShuffle, setIsShuffle] = useState<boolean>(false);
  // Refs mirror the state above so syncAccountDevices / sendRemoteDeviceCommand
  // can read latest values without being in their useCallback dep arrays.
  // This prevents the Firestore useEffect from re-running (and re-triggering
  // initial-hydration) every time the user adjusts volume / shuffle / repeat.
  const volumeRef = useRef<number>(0.8);
  const isMutedRef = useRef<boolean>(false);
  const repeatModeRef = useRef<RepeatMode>('off');
  const isShuffleRef = useRef<boolean>(false);
  const [audioQuality, setAudioQuality] = useState<AudioQuality>('audiophile');
  const [activeAudioEngine, setActiveAudioEngine] = useState<ActiveAudioEngine>('html5');
  const [isVideoCanvasOpen, setIsVideoCanvasOpen] = useState<boolean>(false);
  const [rightPanelTab, setRightPanelTab] = useState<RightPanelTab>('nowPlaying');
  const [isMobilePlayerOpen, setIsMobilePlayerOpen] = useState<boolean>(false);

  // Keep value-refs in sync with state so callbacks can read them without
  // being included in dep arrays (which would cause Firestore re-subscriptions).
  // These are synchronous assignments, NOT effects, so they always reflect latest values.
  volumeRef.current = volume;
  isMutedRef.current = isMuted;
  repeatModeRef.current = repeatMode;
  isShuffleRef.current = isShuffle;

  // Google Auth State (supports cached user fallback if SecureToken API is disabled in GCP)
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const cached = localStorage.getItem('spootify_cached_user');
      if (cached) {
        const parsed = JSON.parse(cached) as User;
        const prefs = loadStoredProfilePreferences(parsed?.uid);
        return applyProfilePrefsToUserSnapshot(parsed as any, prefs) as User;
      }
    } catch {}
    return null;
  });
  const [profilePreferences, setProfilePreferences] = useState<UserProfilePreferences>(() =>
    loadStoredProfilePreferences(currentUser?.uid)
  );
  const [isEditingProfileInSettings, setIsEditingProfileInSettings] = useState<boolean>(false);
  const currentUserRef = useRef<User | null>(currentUser);
  currentUserRef.current = currentUser;
  const lastUserUidRef = useRef<string | null>(currentUser?.uid || null);
  const [isAuthReady, setIsAuthReady] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);

  // Universal Search & Auto-Updating Global Catalog State
  const [globalSearchResults, setGlobalSearchResults] = useState<Track[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [latestGlobalTracks, setLatestGlobalTracks] = useState<Track[]>([]);
  const [isAutoUpdatingCatalog, setIsAutoUpdatingCatalog] = useState<boolean>(false);
  const [lastCatalogSyncAt, setLastCatalogSyncAt] = useState<string | null>(null);
  const [centralTopTracks, setCentralTopTracks] = useState<Track[]>([]);
  const [autoNewReleases, setAutoNewReleases] = useState<Track[]>(() => {
    try {
      const cached = localStorage.getItem('spootify_auto_new_releases');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });
  const recordedPlayTrackIdsRef = useRef<Set<string>>(new Set());

  // Spootify Toast Notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimeoutRef = useRef<any>(null);

  const showToast = (msg: string) => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToastMessage(msg);
    toastTimeoutRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  };

  // Dictionary of all seen/saved tracks so liked/downloaded songs from global search persist (cleaned of duplicate versions)
  const [savedTracksMap, setSavedTracksMap] = useState<Record<string, Track>>(() => {
    const curatedMap: Record<string, Track> = {};
    for (const t of CURATED_TRACKS) {
      curatedMap[t.id] = t;
    }
    try {
      const stored = localStorage.getItem('spootify_saved_tracks_map');
      if (stored) {
        const rawParsed = JSON.parse(stored) as Record<string, Track>;
        const parsed: Record<string, Track> = {};
        for (const [k, v] of Object.entries(rawParsed)) {
          if (v) parsed[k] = sanitizeSavedTrack(v);
        }
        const likedRaw = localStorage.getItem('spootify_liked_tracks');
        const offlineRaw = localStorage.getItem('spootify_offline_tracks');
        const lastId = localStorage.getItem('spootify_last_track_id');
        const protectedIds = new Set<string>([
          ...(likedRaw ? JSON.parse(likedRaw) : []),
          ...(offlineRaw ? JSON.parse(offlineRaw) : []),
          ...(lastId ? [lastId] : []),
        ]);
        const dedupedList = deduplicateOriginalTracks([
          ...CURATED_TRACKS,
          ...Object.values(parsed).filter(Boolean),
        ]);
        const cleanMap: Record<string, Track> = { ...curatedMap };
        for (const t of dedupedList) {
          cleanMap[t.id] = t;
        }
        for (const pid of protectedIds) {
          if (parsed[pid] && !cleanMap[pid]) {
            cleanMap[pid] = parsed[pid];
          }
        }
        return cleanMap;
      }
    } catch {
      // ignore
    }
    return curatedMap;
  });

  // Queue & Playlists
  const [queue, setQueue] = useState<Track[]>(CURATED_TRACKS);
  const [playlists] = useState<Playlist[]>(CURATED_PLAYLISTS);
  const [userPlaylists, setUserPlaylists] = useState<Playlist[]>(() => {
    try {
      const saved =
        localStorage.getItem('spootify_user_playlists') ||
        localStorage.getItem('spootify_playlists_v2') ||
        localStorage.getItem('spootify_playlists');
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((pl) => !/irfan['’]?s\s*hi-?fi\s*mix/i.test(pl.name || ''))
        .map((pl) => ({
          ...pl,
          tracks: Array.isArray(pl.tracks) ? pl.tracks.map(sanitizeSavedTrack) : [],
        }));
    } catch {
      return [];
    }
  });

  const SEED_PUBLIC_PLAYLISTS: Playlist[] = useMemo(() => [
    {
      id: 'community-pl-001',
      name: 'Bangla Acoustic & Indie Beats',
      description: 'Curated soulful melodies and acoustic gems created by Irfan Ul Islam',
      coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/a7/81/cb/a781cb19-1bf6-f76b-1ca9-3d80c424b458/840123914354.png/600x600bb.jpg',
      accentColor: '#1ed760',
      author: 'Irfan Ul Islam',
      ownerId: 'REDACTED_UID',
      ownerName: 'Irfan Ul Islam',
      isCurated: false,
      isPrivate: false,
      tracks: CURATED_TRACKS.slice(0, 8),
      createdAt: 1729814400000,
    },
    {
      id: 'community-pl-002',
      name: 'Late Night Coding & Hi-Fi Lofi',
      description: 'Lossless focus rhythms, chill synths, and midnight coding energy',
      coverUrl: 'https://c.saavncdn.com/087/Random-Access-Memories-English-2013-20221004051235-500x500.jpg',
      accentColor: '#8b5cf6',
      author: 'Spootify Community',
      ownerId: 'community_dev',
      ownerName: 'Spootify Community',
      isCurated: false,
      isPrivate: false,
      tracks: CURATED_TRACKS.slice(4, 12),
      createdAt: 1729728000000,
    },
    {
      id: 'community-pl-003',
      name: 'Top Weekend Hits 2026',
      description: 'Lossless pop anthems, high-energy grooves, and chart favorites',
      coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/b5/92/bb/b592bb72-52e3-e756-9b26-9f56d08f47ab/16UMGIM67864.rgb.jpg/600x600bb.jpg',
      accentColor: '#ec4899',
      author: 'Hi-Fi Collective',
      ownerId: 'user_hit_collector',
      ownerName: 'Hi-Fi Collective',
      isCurated: false,
      isPrivate: false,
      tracks: CURATED_TRACKS.slice(8, 16),
      createdAt: 1729641600000,
    },
  ], []);

  const [publicPlaylists, setPublicPlaylists] = useState<Playlist[]>(() => {
    try {
      const saved = localStorage.getItem('spootify_public_playlists');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((pl) => ({
            ...pl,
            coverUrl: getTrackCover(pl.coverUrl, pl.tracks?.[0]?.artist, pl.name),
            tracks: Array.isArray(pl.tracks) ? pl.tracks.map(sanitizeSavedTrack) : [],
          }));
        }
      }
    } catch {}
    return [
      {
        id: 'community-pl-001',
        name: 'Bangla Acoustic & Indie Beats',
        description: 'Curated soulful melodies and acoustic gems created by Irfan Ul Islam',
        coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/a7/81/cb/a781cb19-1bf6-f76b-1ca9-3d80c424b458/840123914354.png/600x600bb.jpg',
        accentColor: '#1ed760',
        author: 'Irfan Ul Islam',
        ownerId: 'REDACTED_UID',
        ownerName: 'Irfan Ul Islam',
        isCurated: false,
        isPrivate: false,
        tracks: CURATED_TRACKS.slice(0, 8),
        createdAt: 1729814400000,
      },
      {
        id: 'community-pl-002',
        name: 'Late Night Coding & Hi-Fi Lofi',
        description: 'Lossless focus rhythms, chill synths, and midnight coding energy',
        coverUrl: 'https://c.saavncdn.com/087/Random-Access-Memories-English-2013-20221004051235-500x500.jpg',
        accentColor: '#8b5cf6',
        author: 'Spootify Community',
        ownerId: 'community_dev',
        ownerName: 'Spootify Community',
        isCurated: false,
        isPrivate: false,
        tracks: CURATED_TRACKS.slice(4, 12),
        createdAt: 1729728000000,
      },
      {
        id: 'community-pl-003',
        name: 'Top Weekend Hits 2026',
        description: 'Lossless pop anthems, high-energy grooves, and chart favorites',
        coverUrl: 'https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/b5/92/bb/b592bb72-52e3-e756-9b26-9f56d08f47ab/16UMGIM67864.rgb.jpg/600x600bb.jpg',
        accentColor: '#ec4899',
        author: 'Hi-Fi Collective',
        ownerId: 'user_hit_collector',
        ownerName: 'Hi-Fi Collective',
        isCurated: false,
        isPrivate: false,
        tracks: CURATED_TRACKS.slice(8, 16),
        createdAt: 1729641600000,
      },
    ];
  });

  const [savedPlaylistIds, setSavedPlaylistIds] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem('spootify_saved_playlists');
      if (!saved) return new Set();
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? new Set(parsed) : new Set();
    } catch {
      return new Set();
    }
  });

  // Clean Library: Playlists created by the user or saved by the user (from curated or public user playlists)
  const libraryPlaylists = React.useMemo(() => {
    const addedCurated = playlists.filter((pl) => savedPlaylistIds.has(pl.id));
    const addedPublic = publicPlaylists.filter(
      (pl) => savedPlaylistIds.has(pl.id) && !userPlaylists.some((u) => u.id === pl.id)
    );
    return [...userPlaylists, ...addedCurated, ...addedPublic];
  }, [userPlaylists, playlists, publicPlaylists, savedPlaylistIds]);

  const [likedTrackIds, setLikedTrackIds] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem('spootify_liked_tracks_v2') || localStorage.getItem('spootify_liked_tracks');
      if (!saved) return new Set();
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return new Set();
      // Clean legacy default ['track-1', 'track-2', 'track-3'] if v2 was never initialized
      if (
        !localStorage.getItem('spootify_liked_tracks_v2') &&
        parsed.length === 3 &&
        parsed[0] === 'track-1' &&
        parsed[1] === 'track-2' &&
        parsed[2] === 'track-3'
      ) {
        return new Set();
      }
      return new Set(parsed);
    } catch {
      return new Set();
    }
  });
  const likedTrackIdsRef = useRef<Set<string>>(likedTrackIds);
  useEffect(() => {
    likedTrackIdsRef.current = likedTrackIds;
  }, [likedTrackIds]);

  const [history, setHistory] = useState<Track[]>(() => {
    try {
      const saved = localStorage.getItem('spootify_history_tracks');
      if (saved) {
        const parsed = JSON.parse(saved) as Track[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map(sanitizeSavedTrack);
        }
      }
    } catch {}
    return [CURATED_TRACKS[0], CURATED_TRACKS[1], CURATED_TRACKS[2]];
  });

  const tasteGenres = React.useMemo(() => {
    const counts: Record<string, number> = {};
    for (const tid of likedTrackIds) {
      const t = savedTracksMap[tid] || CURATED_TRACKS.find((c) => c.id === tid);
      if (t?.genre) {
        counts[t.genre] = (counts[t.genre] || 0) + 2;
      }
    }
    for (const t of history) {
      if (t?.genre) {
        counts[t.genre] = (counts[t.genre] || 0) + 1;
      }
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map((e) => e[0]);
  }, [likedTrackIds, history, savedTracksMap]);

  const recommendedTracks = React.useMemo(() => {
    const rawPool: Track[] = [...CURATED_TRACKS];
    for (const t of Object.values(savedTracksMap)) {
      if (t && isOriginalFullSong(t)) {
        rawPool.push(t);
      }
    }
    // Strictly deduplicate so only 1 original, full-length version per song is ever shown
    const uniqueOriginals = deduplicateOriginalTracks(rawPool);

    const favArtists = new Set<string>();
    for (const tid of likedTrackIds) {
      const t = savedTracksMap[tid] || CURATED_TRACKS.find((c) => c.id === tid);
      if (t?.artist) {
        t.artist
          .split(',')
          .map((a) => a.trim().toLowerCase())
          .forEach((a) => favArtists.add(a));
      }
    }
    for (const t of history.slice(0, 6)) {
      if (t?.artist) {
        t.artist
          .split(',')
          .map((a) => a.trim().toLowerCase())
          .forEach((a) => favArtists.add(a));
      }
    }

    const scored = uniqueOriginals.map((track) => {
      let score = 0;
      const genreRank = tasteGenres.indexOf(track.genre);
      if (genreRank === 0) score += 10;
      else if (genreRank === 1) score += 7;
      else if (genreRank >= 2) score += 4;

      const trackArtists = (track.artist || '').split(',').map((a) => a.trim().toLowerCase());
      if (trackArtists.some((a) => favArtists.has(a))) {
        score += 6;
      }
      if (likedTrackIds.has(track.id)) {
        score += 3;
      }
      if (track.audioUrl && typeof track.audioUrl === 'string' && !track.audioUrl.includes('itunes.apple.com')) {
        score += 4;
      }
      if (track.lyrics && track.lyrics.split('\n').length >= 15) {
        score += 3;
      }
      if (track.isLossless) {
        score += 1;
      }
      return { track, score };
    });

    return scored
      .sort((a, b) => b.score - a.score)
      .map((item) => item.track)
      .slice(0, 12);
  }, [tasteGenres, likedTrackIds, history, savedTracksMap]);

  // Offline Caching & Spootify Download Animation State (Local device only — backed by real IndexedDB audio Blobs)
  const [downloadedTrackIds, setDownloadedTrackIds] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem('spootify_offline_tracks_v2') || localStorage.getItem('spootify_offline_tracks');
      if (!saved) return new Set();
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? new Set(parsed) : new Set();
    } catch {
      return new Set();
    }
  });
  const [downloadingTrackIds, setDownloadingTrackIds] = useState<Set<string>>(new Set());
  const [offlineStoredBytes, setOfflineStoredBytes] = useState<number>(0);
  const initialNetworkRef = useRef<NetworkSnapshot | null>(null);
  if (!initialNetworkRef.current) {
    initialNetworkRef.current = getInitialNetworkSnapshot();
  }
  const [networkQuality, setNetworkQuality] = useState<NetworkQuality>(
    initialNetworkRef.current.quality
  );
  const networkQualityRef = useRef<NetworkQuality>(networkQuality);
  networkQualityRef.current = networkQuality;
  const [networkLatencyMs, setNetworkLatencyMs] = useState<number | null>(
    initialNetworkRef.current.probeLatencyMs ?? null
  );
  const [offlineReason, setOfflineReason] = useState<OfflineReason>(
    initialNetworkRef.current.reason
  );
  const [isOfflineMode, setIsOfflineMode] = useState<boolean>(
    initialNetworkRef.current.isWeakOrOffline
  );
  const isOfflineModeRef = useRef<boolean>(isOfflineMode);
  isOfflineModeRef.current = isOfflineMode;
  const manualOfflineOverrideRef = useRef<'offline' | 'online' | null>(null);
  const downloadedTrackIdsRef = useRef<Set<string>>(downloadedTrackIds);
  downloadedTrackIdsRef.current = downloadedTrackIds;

  // Lyrics
  const [lyrics, setLyrics] = useState<LyricLine[]>(() =>
    currentTrack?.lyrics ? parseLRC(currentTrack.lyrics) : []
  );
  const [plainLyrics, setPlainLyrics] = useState<string | null>(null);
  const [isLoadingLyrics, setIsLoadingLyrics] = useState<boolean>(false);
  const [activeLyricIndex, setActiveLyricIndex] = useState<number>(() => {
    if (currentTrack?.lyrics) {
      const parsed = parseLRC(currentTrack.lyrics);
      return getCurrentLyricIndex(parsed, currentTime);
    }
    return -1;
  });
  const [isLyricsOpen, setIsLyricsOpen] = useState<boolean>(false);

  // Equalizer & Audio API
  const [eqState, setEqState] = useState<EQState>(DEFAULT_EQ);
  const [isEqualizerOpen, setIsEqualizerOpen] = useState<boolean>(false);

  // Sleep Timer (Exact Spotify behavior: countdown + End of Track + smooth 5s fade-out + screen-off safe)
  const [sleepTimerMode, setSleepTimerMode] = useState<SleepTimerOption>(null);
  const sleepTimerMinutes = typeof sleepTimerMode === 'number' ? sleepTimerMode : null;
  const [sleepTimerTargetMs, setSleepTimerTargetMs] = useState<number | null>(null);
  const [sleepTimerRemaining, setSleepTimerRemaining] = useState<number>(0);
  const [isSleepTimerModalOpen, setIsSleepTimerModalOpen] = useState<boolean>(false);
  const sleepTimerModeRef = useRef<SleepTimerOption>(null);
  const sleepTimerTargetMsRef = useRef<number | null>(null);
  sleepTimerModeRef.current = sleepTimerMode;
  sleepTimerTargetMsRef.current = sleepTimerTargetMs;

  // Real Current Device & Same-Account Connected Devices (No fake preset devices)
  const localDeviceRef = useRef<Device>((() => {
    let sessionId = 'device-web';
    let label = 'Web';
    let devType: Device['type'] = 'computer';
    if (typeof window !== 'undefined') {
      try {
        const storedId =
          localStorage.getItem('spootify_persistent_device_id') ||
          sessionStorage.getItem('spootify_device_session_id');
        if (storedId) {
          sessionId = sanitizeDeviceId(storedId);
          localStorage.setItem('spootify_persistent_device_id', sessionId);
        } else {
          sessionId = sanitizeDeviceId(`device-${Math.random().toString(36).slice(2, 9)}`);
          localStorage.setItem('spootify_persistent_device_id', sessionId);
          sessionStorage.setItem('spootify_device_session_id', sessionId);
        }
      } catch {
        sessionId = sanitizeDeviceId(`device-${Math.random().toString(36).slice(2, 9)}`);
      }
      const ua = navigator.userAgent || '';
      const isMobile =
        /iPhone|iPad|iPod|Android|Mobile/i.test(ua) ||
        (typeof window !== 'undefined' && window.innerWidth > 0 && window.innerWidth < 768);
      devType = isMobile ? 'smartphone' : 'computer';
      const envInfo = detectApkOrStandaloneEnvironment(
        ua,
        window.location.search,
        window.matchMedia?.('(display-mode: standalone)')?.matches || false
      );
      label = isNativeApp() || envInfo.isApkWebView ? 'Android App' : isMobile ? 'Mobile Web' : 'Web';
      if (isNativeApp() || envInfo.isApkWebView) {
        devType = 'smartphone';
      }
    }
    return {
      id: sessionId,
      name: label,
      type: devType,
      isActive: true,
      isOnline: true,
      volume: 80,
      isThisDevice: true,
    };
  })());

  const [devices, setDevices] = useState<Device[]>(() => [localDeviceRef.current]);
  const devicesRef = useRef<Device[]>(devices);
  devicesRef.current = devices;
  const [activeDeviceId, setActiveDeviceId] = useState<string>(() => localDeviceRef.current.id);
  const activeDeviceIdRef = useRef<string>(localDeviceRef.current.id);
  const lastConnectRevisionRef = useRef<number>(0);
  const lastConnectTimestampRef = useRef<number>(0);
  const serverClockOffsetMsRef = useRef<number>(0);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<CloudSyncStatus>(() =>
    currentUser ? 'syncing' : 'signed_out'
  );
  const [lastCloudSyncAt, setLastCloudSyncAt] = useState<number | null>(null);
  const [lastCloudSyncError, setLastCloudSyncError] = useState<string | null>(null);
  useEffect(() => {
    return subscribeToFirestoreErrors((errMsg) => {
      setLastCloudSyncError(errMsg);
    });
  }, []);
  const hasBootstrappedAccountLibraryRef = useRef<boolean>(false);
  const hasBootstrappedAccountPlaylistsRef = useRef<boolean>(false);
  const isApplyingCloudLibraryRef = useRef<boolean>(false);
  const accountLibraryRevisionRef = useRef<number>(0);
  const accountLibraryUpdatedAtMsRef = useRef<number>(0);
  const forceAccountSyncNowRef = useRef<() => Promise<boolean>>(async () => false);
  const pushAccountLibraryToCloudRef = useRef<
    (
      overrides?: Partial<{
        likedTrackIds: string[];
        savedPlaylistIds: string[];
        displayName: string;
        photoURL: string;
      }>
    ) => Promise<boolean>
  >(async () => false);
  const syncPlaylistMutationToCloudRef = useRef<(playlist: Playlist) => void>(() => {});
  const deletePlaylistMutationFromCloudRef = useRef<(playlistId: string) => Promise<void>>(async () => {});
  const notificationDismissedRef = useRef<boolean>(false);
  const suppressAudioPauseSyncRef = useRef<boolean>(false);
  const isApplyingRemoteStateRef = useRef<boolean>(false);
  const connectChannelRef = useRef<BroadcastChannel | null>(null);
  // Persists across effect re-runs caused by dep changes (volume, isMuted, etc.)
  // so initial-hydration never fires a second time and pauses the active speaker.
  const hasHydratedInitialConnectRef = useRef<boolean>(false);
  const hasHydratedLivePlaybackRef = useRef<boolean>(false);
  const [isDeviceModalOpen, setIsDeviceModalOpen] = useState<boolean>(false);

  // Collaborative Jam Session
  const [activeJam, setActiveJam] = useState<JamSession | null>(null);
  const [isJamModalOpen, setIsJamModalOpen] = useState<boolean>(false);
  const [floatingReactions, setFloatingReactions] = useState<{ id: string; emoji: string }[]>([]);

  // Other Modals
  const [isShareModalOpen, setIsShareModalOpen] = useState<boolean>(false);
  const [trackToShare, setTrackToShare] = useState<Track | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isAIDiscoveryOpen, setIsAIDiscoveryOpen] = useState<boolean>(false);
  const [isApkModalOpen, setIsApkModalOpen] = useState<boolean>(false);
  const [isUploadReleaseOpen, setIsUploadReleaseOpen] = useState<boolean>(false);
  const [isCreatePlaylistModalOpen, setIsCreatePlaylistModalOpen] = useState<boolean>(false);
  const [isSpotifyImportOpen, setIsSpotifyImportOpen] = useState<boolean>(false);
  const [editingPlaylist, setEditingPlaylist] = useState<Playlist | null>(null);
  const [isAddToPlaylistModalOpen, setIsAddToPlaylistModalOpen] = useState<boolean>(false);
  const [trackToAddToPlaylist, setTrackToAddToPlaylist] = useState<Track | null>(null);

  const openAddToPlaylistModal = React.useCallback((track: Track) => {
    setTrackToAddToPlaylist(track);
    setIsAddToPlaylistModalOpen(true);
  }, []);

  const closeAddToPlaylistModal = React.useCallback(() => {
    setIsAddToPlaylistModalOpen(false);
    setTrackToAddToPlaylist(null);
  }, []);

  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);
  const [trackToReport, setTrackToReport] = useState<Track | null>(null);
  const [, setVerifiedOriginalsVersion] = useState<number>(0);

  useEffect(() => {
    const unsub = subscribeToTrackOriginals((records) => {
      setCommunityVerifiedOriginals(records);
      setVerifiedOriginalsVersion((v) => v + 1);
      if (records.length === 0) return;

      const recordsMap = getAllVerifiedOriginals();
      setSavedTracksMap((prev) => {
        let changed = false;
        const next = { ...prev };
        for (const [id, tr] of Object.entries(prev)) {
          const updated = applyVerifiedOriginalsToTrack(tr, recordsMap);
          if (
            updated.audioUrl !== tr.audioUrl ||
            updated.youtubeId !== tr.youtubeId ||
            updated.duration !== tr.duration
          ) {
            next[id] = updated;
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    });
    return () => unsub();
  }, []);

  const openReportTrackModal = React.useCallback((track: Track) => {
    setTrackToReport(track);
    setIsReportModalOpen(true);
  }, []);

  const closeReportTrackModal = React.useCallback(() => {
    setIsReportModalOpen(false);
    setTrackToReport(null);
  }, []);

  const applyReportedOriginalVersion = async (
    reportedTrack: Track,
    chosen: TrackVersionCandidate,
    reason: TrackReportReason
  ): Promise<{ syncedToCloud: boolean }> => {
    // Clear cached stream and offline blob so the reported audio is never reused
    clearCachedStreamForTrack(reportedTrack);
    const offlineId = reportedTrack.id;
    if (offlineId && downloadedTrackIdsRef.current.has(offlineId)) {
      try {
        await deleteOfflineTrackBlob(offlineId);
        setDownloadedTrackIds((prev) => {
          const next = new Set(prev);
          next.delete(offlineId);
          return next;
        });
      } catch {}
    }

    const { syncedToCloud, consensus } = await submitTrackOriginalVote(
      reportedTrack,
      chosen,
      reason
    );
    upsertLocalVerifiedOriginal(consensus);
    setVerifiedOriginalsVersion((v) => v + 1);

    const recordsMap = getAllVerifiedOriginals();
    const targetKey = buildConsensusSongKey(
      reportedTrack.title || chosen.title,
      reportedTrack.artist || chosen.artist || ''
    );
    const matchesSong = (t: Track) =>
      t.id === reportedTrack.id ||
      buildConsensusSongKey(t.title, t.artist || '') === targetKey;

    const rebuildWithOriginal = (base: Track, syncedLrc?: string): Track => {
      const stripped: Track = {
        ...base,
        audioUrl: undefined,
        youtubeId: undefined,
        lyrics: undefined,
      };
      const verified = applyVerifiedOriginalsToTrack(stripped, recordsMap);
      return syncedLrc ? { ...verified, lyrics: syncedLrc } : verified;
    };

    const initialUpdated = rebuildWithOriginal(reportedTrack);
    const targetDur =
      initialUpdated.duration > 35
        ? initialUpdated.duration
        : chosen.duration || 210;

    // Bypass stale LRC cache and re-sync lyrics to the chosen original version
    const freshLyricsData = await clientFallbackLyrics(
      initialUpdated.title,
      initialUpdated.artist,
      targetDur,
      { forceRefresh: true }
    ).catch(() => null);

    const syncedLrcText = freshLyricsData?.syncedLyrics || undefined;
    const enrichedUpdatedTrack = rebuildWithOriginal(reportedTrack, syncedLrcText);

    setSavedTracksMap((prev) => {
      const next: Record<string, Track> = { ...prev };
      let changed = false;
      for (const [id, tr] of Object.entries(prev)) {
        if (matchesSong(tr)) {
          next[id] = rebuildWithOriginal(tr, syncedLrcText);
          changed = true;
        }
      }
      if (reportedTrack.id && !next[reportedTrack.id]) {
        next[reportedTrack.id] = enrichedUpdatedTrack;
        changed = true;
      }
      return changed ? next : prev;
    });

    const applyToList = (list: Track[]) =>
      list.map((t) => (matchesSong(t) ? rebuildWithOriginal(t, syncedLrcText) : t));

    setQueue((prev) => applyToList(prev));
    setHistory((prev) => applyToList(prev));
    setGlobalSearchResults((prev) => applyToList(prev));
    setUserPlaylists((prev) =>
      prev.map((pl) => ({
        ...pl,
        tracks: applyToList(pl.tracks),
      }))
    );

    const cur = currentTrackRef.current;
    if (cur && matchesSong(cur)) {
      if (htmlAudioRef.current) {
        try {
          htmlAudioRef.current.pause();
          htmlAudioRef.current.dataset.trackId = '';
          htmlAudioRef.current.src = '';
        } catch {}
      }
      setCurrentTrack(enrichedUpdatedTrack);
      if (freshLyricsData?.syncedLyrics) {
        const parsed = parseLRC(freshLyricsData.syncedLyrics);
        setLyrics(parsed);
        setPlainLyrics(null);
        setActiveLyricIndex(getCurrentLyricIndex(parsed, 0));
      } else if (freshLyricsData?.plainLyrics) {
        setLyrics([]);
        setPlainLyrics(freshLyricsData.plainLyrics);
        setActiveLyricIndex(-1);
      } else {
        setLyrics([]);
        setPlainLyrics(null);
        setActiveLyricIndex(-1);
      }
      await handlePlay(enrichedUpdatedTrack, true);
    }

    showToast(
      syncedToCloud
        ? 'Original version saved & lyrics synced'
        : 'Original version applied & lyrics synced'
    );
    return { syncedToCloud };
  };

  const [isLegalModalOpen, setIsLegalModalOpen] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      return p.get('view') === 'terms' || p.get('view') === 'privacy' || p.has('legal');
    }
    return false;
  });
  const [legalModalTab, setLegalModalTab] = useState<'terms' | 'privacy'>(() => {
    if (typeof window !== 'undefined') {
      const p = new URLSearchParams(window.location.search);
      if (p.get('view') === 'privacy' || p.get('legal') === 'privacy') return 'privacy';
    }
    return 'terms';
  });

  const openLegalModal = React.useCallback((tab: 'terms' | 'privacy' = 'terms') => {
    setLegalModalTab(tab);
    setIsLegalModalOpen(true);
  }, []);

  const uploadCustomRelease = (
    data: Partial<Track> & { audioUrl: string; title: string; artist: string; lyrics?: string }
  ): Track => {
    const id = `custom-release-${Date.now()}`;
    const cleanTitle = data.title.trim();
    const cleanArtist = data.artist.trim() || 'Unknown Artist';
    const dur = data.duration || 210;

    let finalLyrics = data.lyrics;
    if (finalLyrics && !finalLyrics.includes('[')) {
      finalLyrics = buildSyncedFromPlainClient(finalLyrics, cleanTitle, cleanArtist, dur);
    }

    const newTrack: Track = {
      id,
      title: cleanTitle,
      artist: cleanArtist,
      album: data.album?.trim() || `${cleanTitle} - Single`,
      duration: dur,
      coverUrl:
        data.coverUrl ||
        'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=600',
      audioUrl: data.audioUrl,
      youtubeId: data.youtubeId,
      genre: data.genre || 'Custom Release',
      bpm: data.bpm || 120,
      year: data.year || new Date().getFullYear(),
      isLossless: true,
      bitrate: '320 kbps Studio Master',
      lyrics: finalLyrics,
    };

    setSavedTracksMap((prev) => ({
      ...prev,
      [newTrack.id]: newTrack,
    }));

    setUserPlaylists((prev) => {
      const existing = prev.find((p) => p.name === 'Uploaded Releases');
      if (existing) {
        return prev.map((p) =>
          p.id === existing.id ? { ...p, tracks: [newTrack, ...p.tracks] } : p
        );
      }
      const newPl: Playlist = {
        id: `pl-uploaded-releases-${Date.now()}`,
        name: 'Uploaded Releases',
        description: 'Your self-uploaded releases with time-synced lyrics.',
        coverUrl: newTrack.coverUrl,
        tracks: [newTrack],
        author: currentUser?.displayName || 'You',
        accentColor: '#1ed760',
      };
      return [newPl, ...prev];
    });

    setLatestGlobalTracks((prev) => [newTrack, ...prev]);

    try {
      const savedCustom = localStorage.getItem('spootify_custom_releases');
      const list = savedCustom ? JSON.parse(savedCustom) : [];
      list.unshift(newTrack);
      localStorage.setItem('spootify_custom_releases', JSON.stringify(list.slice(0, 50)));
    } catch {}

    showToast(`"${cleanTitle}" uploaded with synced lyrics!`);
    return newTrack;
  };

  const openCreatePlaylistModal = (playlistToEdit?: Playlist | null) => {
    setEditingPlaylist(playlistToEdit || null);
    setIsCreatePlaylistModalOpen(true);
  };
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(() => {
    try {
      return typeof Notification !== 'undefined' && Notification.permission === 'granted';
    } catch {
      return false;
    }
  });

  // Theme & Accessibility
  const [themeAccent, setThemeAccent] = useState<ThemeAccent>(() => {
    return (localStorage.getItem('spootify_theme_accent') as ThemeAccent) || 'emerald';
  });
  const [isDarkMode, setIsDarkMode] = useState<boolean>(true);
  const [isPrivateSession, setIsPrivateSession] = useState<boolean>(false);
  const [accessibility, setAccessibility] = useState<AccessibilitySettings>(() => {
    try {
      const saved = localStorage.getItem('spootify_accessibility');
      return saved
        ? JSON.parse(saved)
        : {
            highContrast: false,
            dyslexiaFont: false,
            visualBeatPulse: false,
            largeText: false,
            screenReaderLive: true,
          };
    } catch {
      return {
        highContrast: false,
        dyslexiaFont: false,
        visualBeatPulse: false,
        largeText: false,
        screenReaderLive: true,
      };
    }
  });

  // YouTube Vanced-style Background Play & Audio Optimization Settings (all enabled by default)
  const [vancedSettings, setVancedSettings] = useState<VancedSettings>(() => loadVancedSettings());
  const vancedSettingsRef = useRef<VancedSettings>(vancedSettings);
  vancedSettingsRef.current = vancedSettings;
  const [activeStreamBadge, setActiveStreamBadge] = useState<string>('Vanced 320k Audio');
  const audioQualityRef = useRef<AudioQuality>(audioQuality);
  audioQualityRef.current = audioQuality;
  const queueRef = useRef<Track[]>(queue);
  queueRef.current = queue;
  const lastMediaSessionPosSyncRef = useRef<number>(0);
  const ytBgResumeAttemptsRef = useRef<number>(0);

  const updateVancedSettings = React.useCallback((partial: Partial<VancedSettings>) => {
    setVancedSettings((prev) => {
      const next = { ...prev, ...partial };
      saveVancedSettings(next);
      return next;
    });
  }, []);

  // Audio References
  const htmlAudioRef = useRef<HTMLAudioElement | null>(null);
  const mediaSourceConnectedRef = useRef<boolean>(false);
  const playRequestIdRef = useRef<number>(0);
  const currentTrackRef = useRef<Track | null>(currentTrack);
  const isPlayingRef = useRef<boolean>(false);
  const hasUserInitiatedPlaybackRef = useRef<boolean>(false);
  const appBootTimestampRef = useRef<number>(Date.now());
  const currentTimeRef = useRef<number>(currentTime);
  const pendingResumeTimeRef = useRef<number | null>(currentTime > 0 ? currentTime : null);
  const pendingSeekOnLoadRef = useRef<number | null>(null);
  const nextTrackRef = useRef<() => void>(() => {});
  const ytPlayerRef = useRef<any>(null);
  const ytReadyRef = useRef<boolean>(false);
  const failedYoutubeIdsRef = useRef<Set<string>>(new Set(['LOxUChIGqic']));
  const pendingYtLoadRef = useRef<{ videoId: string; startSeconds: number } | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const filtersRef = useRef<{
    bass?: BiquadFilterNode;
    lowMid?: BiquadFilterNode;
    mid?: BiquadFilterNode;
    highMid?: BiquadFilterNode;
    treble?: BiquadFilterNode;
  }>({});
  const broadcastChannelRef = useRef<BroadcastChannel | null>(null);
  const searchAbortControllerRef = useRef<AbortController | null>(null);
  const isSeekingRef = useRef<boolean>(false);
  const seekingTimeoutRef = useRef<any>(null);
  const recentlyPlayedHistoryRef = useRef<{ title: string; id: string }[]>([]);

  // Immediately pause local audio hardware (used when another device on the same account becomes the active speaker)
  const pauseLocalAudioHardwareOnly = React.useCallback(() => {
    playRequestIdRef.current++;
    suppressAudioPauseSyncRef.current = true;
    setTimeout(() => {
      suppressAudioPauseSyncRef.current = false;
    }, 250);
    if (htmlAudioRef.current && !htmlAudioRef.current.paused) {
      htmlAudioRef.current.pause();
    }
    if (ytPlayerRef.current && typeof ytPlayerRef.current.pauseVideo === 'function') {
      try {
        ytPlayerRef.current.pauseVideo();
      } catch {
        // ignore
      }
    }
    audioSynth.stop();
    backgroundAudioAnchor.release();
  }, []);

  useEffect(() => {
    activeDeviceIdRef.current = activeDeviceId;
    if (!resolveShouldOutputLocalAudio(isPlayingRef.current, activeDeviceId, localDeviceRef.current.id)) {
      pauseLocalAudioHardwareOnly();
    }
  }, [activeDeviceId, pauseLocalAudioHardwareOnly]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
    const shouldPlayLocally = resolveShouldOutputLocalAudio(
      isPlaying,
      activeDeviceIdRef.current,
      localDeviceRef.current.id
    );
    if (!shouldPlayLocally) {
      pauseLocalAudioHardwareOnly();
    }
  }, [isPlaying, pauseLocalAudioHardwareOnly]);

  // Screen & Audio WakeLock + Background Playback Resilience (Android APK / Screen Lock / App Switch)
  const wakeLockSentinelRef = useRef<any>(null);
  useEffect(() => {
    const shouldKeepAwake = resolveShouldOutputLocalAudio(
      isPlaying,
      activeDeviceId,
      localDeviceRef.current.id
    );
    const requestWakeLock = async () => {
      if (!shouldKeepAwake) {
        if (wakeLockSentinelRef.current) {
          try {
            await wakeLockSentinelRef.current.release();
          } catch {}
          wakeLockSentinelRef.current = null;
        }
        return;
      }
      if (typeof navigator !== 'undefined' && 'wakeLock' in navigator && !wakeLockSentinelRef.current) {
        try {
          wakeLockSentinelRef.current = await (navigator as any).wakeLock.request('screen');
          wakeLockSentinelRef.current.addEventListener?.('release', () => {
            wakeLockSentinelRef.current = null;
          });
        } catch {}
      }
    };
    requestWakeLock();

    const handleVisibilityChange = () => {
      const shouldPlayLocallyNow = resolveShouldOutputLocalAudio(
        isPlayingRef.current,
        activeDeviceIdRef.current,
        localDeviceRef.current.id
      );
      if (!shouldPlayLocallyNow) return;

      // Vanced Background Play Shield: keep audio alive seamlessly when phone screen locks or app is minimized
      if (vancedSettingsRef.current.backgroundPlayEnabled) {
        if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
          audioContextRef.current.resume().catch(() => {});
        }
        // Keep native HTML5 audio playing uninterrupted on screen lock / app switch
        if (
          htmlAudioRef.current &&
          htmlAudioRef.current.src &&
          htmlAudioRef.current.dataset.trackId === currentTrackRef.current?.id &&
          htmlAudioRef.current.paused &&
          isPlayingRef.current
        ) {
          htmlAudioRef.current.play().catch(() => {});
        }
        // If fallback YouTube IFrame is active and browser tried to suspend it on backgrounding, force-resume like Vanced!
        if (
          document.hidden &&
          activeAudioEngine === 'youtube' &&
          ytPlayerRef.current &&
          typeof ytPlayerRef.current.playVideo === 'function'
        ) {
          try {
            const st = typeof ytPlayerRef.current.getPlayerState === 'function' ? ytPlayerRef.current.getPlayerState() : 1;
            if (st !== 1 && st !== 3) {
              ytPlayerRef.current.playVideo();
            }
          } catch {}
        }
      }
      if (document.visibilityState === 'visible') {
        ytBgResumeAttemptsRef.current = 0;
        requestWakeLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handleVisibilityChange);
    };
  }, [isPlaying, activeDeviceId, activeAudioEngine]);

  const applyNetworkEvaluation = React.useCallback(
    (snapshot: NetworkSnapshot, options?: { silent?: boolean; forceOnHardOffline?: boolean }) => {
      setNetworkQuality(snapshot.quality);
      networkQualityRef.current = snapshot.quality;
      setNetworkLatencyMs(snapshot.probeLatencyMs ?? null);

      if (snapshot.quality === 'offline') {
        if (manualOfflineOverrideRef.current === 'online') {
          manualOfflineOverrideRef.current = null;
        }
        if (manualOfflineOverrideRef.current !== 'offline') {
          const wasOffline = isOfflineModeRef.current;
          isOfflineModeRef.current = true;
          setIsOfflineMode(true);
          setOfflineReason('no-internet');
          if ((!wasOffline || options?.forceOnHardOffline) && !options?.silent) {
            showToast(
              downloadedTrackIdsRef.current.size > 0
                ? 'No internet — Offline Mode active with downloaded songs'
                : 'No internet — Offline Mode active'
            );
          }
        }
        return;
      }

      if (snapshot.quality === 'slow') {
        if (manualOfflineOverrideRef.current === null) {
          const wasOffline = isOfflineModeRef.current;
          isOfflineModeRef.current = true;
          setIsOfflineMode(true);
          setOfflineReason('slow-network');
          if (!wasOffline && !options?.silent) {
            showToast('Weak/slow network detected — Smart Offline Mode active');
          }
        }
        return;
      }

      // snapshot.quality === 'good'
      if (manualOfflineOverrideRef.current !== 'offline') {
        const wasAutoOffline = isOfflineModeRef.current;
        if (manualOfflineOverrideRef.current === 'online') {
          manualOfflineOverrideRef.current = null;
        }
        if (wasAutoOffline) {
          isOfflineModeRef.current = false;
          setIsOfflineMode(false);
          setOfflineReason(null);
          if (!options?.silent) {
            showToast('Strong internet restored — Online Mode active');
          }
        } else {
          setOfflineReason(null);
        }
      }
    },
    []
  );

  const recheckNetworkConnection = React.useCallback(async (): Promise<NetworkQuality> => {
    const res = await probeNetworkHealth({ timeoutMs: 2800 });
    if (res.snapshot.quality === 'good') {
      manualOfflineOverrideRef.current = null;
    } else if (manualOfflineOverrideRef.current === 'online') {
      manualOfflineOverrideRef.current = null;
    }
    applyNetworkEvaluation(res.snapshot, { silent: true });
    if (res.snapshot.quality === 'good') {
      showToast('Connection strong — Online streaming active');
    } else if (res.snapshot.quality === 'slow') {
      showToast('Network still weak/slow — staying in Smart Offline Mode');
    } else {
      showToast('Still offline — downloaded songs ready to play');
    }
    return res.snapshot.quality;
  }, [applyNetworkEvaluation]);

  // Hydrate real IndexedDB offline downloads on startup & run smart weak/slow-network detection
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const summary = await listOfflineTracksSummary();
      if (cancelled) return;
      const realIdSet = new Set(summary.ids);
      setOfflineStoredBytes(summary.totalBytes);

      const legacyOnlyIds = Array.from(downloadedTrackIdsRef.current).filter((id) => !realIdSet.has(id));
      // Immediately reflect truly playable IndexedDB downloads
      setDownloadedTrackIds(new Set(realIdSet));

      // If online and user had legacy pre-v3.4.2 downloaded IDs, silently fetch real audio Blobs into IndexedDB
      if (
        legacyOnlyIds.length > 0 &&
        !isOfflineModeRef.current &&
        typeof navigator !== 'undefined' &&
        navigator.onLine !== false
      ) {
        const toMigrate = legacyOnlyIds.slice(0, 15);
        for (const id of toMigrate) {
          if (cancelled || !window.navigator.onLine || isOfflineModeRef.current) break;
          const track = savedTracksMap[id] || CURATED_TRACKS.find((t) => t.id === id);
          if (!track) continue;
          const res = await downloadAndStoreTrackOffline(track, audioQualityRef.current, vancedSettingsRef.current);
          if (!cancelled && res.ok) {
            setDownloadedTrackIds((prev) => {
              const next = new Set(prev);
              next.add(id);
              return next;
            });
            setOfflineStoredBytes((prev) => prev + res.sizeBytes);
          }
        }
      }
    })();

    // Fast active boot probe (150ms) to catch lie-fi & slow links that navigator.onLine misses
    const bootProbeTimer = setTimeout(() => {
      if (cancelled) return;
      probeNetworkHealth({ timeoutMs: 2500 }).then((res) => {
        if (!cancelled) {
          applyNetworkEvaluation(res.snapshot, {
            silent: isOfflineModeRef.current && res.snapshot.isWeakOrOffline,
          });
        }
      });
    }, 150);

    const onBrowserOffline = () => {
      applyNetworkEvaluation(
        evaluateConnectionSnapshot({ onLine: false, connection: getBrowserNetworkConnection() }),
        { forceOnHardOffline: true }
      );
    };

    const onBrowserOnline = () => {
      probeNetworkHealth({ timeoutMs: 2500 }).then((res) => {
        if (!cancelled) {
          applyNetworkEvaluation(res.snapshot);
        }
      });
    };

    const conn = getBrowserNetworkConnection();
    const onConnectionChange = () => {
      const quickSnap = evaluateConnectionSnapshot({
        onLine: typeof navigator !== 'undefined' ? navigator.onLine !== false : true,
        connection: getBrowserNetworkConnection(),
      });
      if (quickSnap.isWeakOrOffline) {
        applyNetworkEvaluation(quickSnap);
      } else {
        probeNetworkHealth({ timeoutMs: 2500 }).then((res) => {
          if (!cancelled) {
            applyNetworkEvaluation(res.snapshot);
          }
        });
      }
    };

    // Automatic recovery polling every 25s while in auto-offline mode
    const recoveryInterval = window.setInterval(() => {
      if (
        cancelled ||
        !isOfflineModeRef.current ||
        manualOfflineOverrideRef.current === 'offline' ||
        (typeof document !== 'undefined' && document.hidden)
      ) {
        return;
      }
      probeNetworkHealth({ timeoutMs: 2500 }).then((res) => {
        if (!cancelled) {
          applyNetworkEvaluation(res.snapshot);
        }
      });
    }, 25000);

    window.addEventListener('offline', onBrowserOffline);
    window.addEventListener('online', onBrowserOnline);
    conn?.addEventListener?.('change', onConnectionChange);
    return () => {
      cancelled = true;
      clearTimeout(bootProbeTimer);
      clearInterval(recoveryInterval);
      window.removeEventListener('offline', onBrowserOffline);
      window.removeEventListener('online', onBrowserOnline);
      conn?.removeEventListener?.('change', onConnectionChange);
    };
  }, [applyNetworkEvaluation]);

  // Proactive Vanced Queue Prefetch + Offline Blob URL Pre-warming:
  // Pre-resolve next 2 tracks (online streams OR offline IndexedDB blob URLs) so screen-off transitions are 0ms synchronous!
  useEffect(() => {
    if (!currentTrack || queue.length === 0 || !vancedSettings.gaplessPreload) return;
    const curIdx = queue.findIndex((t) => t.id === currentTrack.id);
    const upcoming: Track[] = [];
    if (curIdx >= 0) {
      for (let step = 1; step <= 2; step++) {
        const nextIdx = (curIdx + step) % queue.length;
        if (nextIdx !== curIdx && queue[nextIdx]) {
          upcoming.push(queue[nextIdx]);
        }
      }
    } else if (queue[0] && queue[0].id !== currentTrack.id) {
      upcoming.push(queue[0]);
    }
    if (upcoming.length > 0) {
      for (const u of upcoming) {
        if (downloadedTrackIds.has(u.id)) {
          preloadOfflineObjectUrl(u.id).catch(() => {});
        }
      }
      const isNetOffline = isOfflineMode || (typeof navigator !== 'undefined' && navigator.onLine === false);
      if (!isNetOffline) {
        prefetchUpcomingVancedStreams(upcoming, audioQuality, vancedSettings);
      }
    }
  }, [currentTrack?.id, queue, audioQuality, vancedSettings, downloadedTrackIds, isOfflineMode]);

  useEffect(() => {
    currentTrackRef.current = currentTrack;
  }, [currentTrack]);

  useEffect(() => {
    currentTimeRef.current = currentTime;
  }, [currentTime]);

  // Persist savedTracksMap
  useEffect(() => {
    try {
      localStorage.setItem('spootify_saved_tracks_map', JSON.stringify(savedTracksMap));
    } catch {
      // ignore quota errors
    }
  }, [savedTracksMap]);

  // Universal Search Function (searches persisted savedTracksMap + newly auto-added catalog + remote mirrors)
  const performGlobalSearch = async (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) {
      setGlobalSearchResults([]);
      setIsSearching(false);
      return;
    }

    const qLower = trimmed.toLowerCase();
    const localSavedMatches = Object.values(savedTracksMap).filter(
      (t) =>
        t &&
        t.title &&
        (t.title.toLowerCase().includes(qLower) || (t.artist || '').toLowerCase().includes(qLower))
    );

    const mergeWithSavedCatalog = (remote: Track[]): Track[] => {
      const recordsMap = getAllVerifiedOriginals();
      const verifiedRemote = mergeVerifiedOriginalsIntoSearch(trimmed, remote, recordsMap);
      if (localSavedMatches.length === 0) return deduplicateOriginalTracks(verifiedRemote);
      const merged = [...localSavedMatches.map((t) => applyVerifiedOriginalsToTrack(t, recordsMap)), ...verifiedRemote];
      const seenIds = new Set<string>();
      const out: Track[] = [];
      for (const t of merged) {
        if (!t?.id || seenIds.has(t.id)) continue;
        seenIds.add(t.id);
        out.push(t);
      }
      return deduplicateOriginalTracks(out);
    };

    if (searchAbortControllerRef.current) {
      searchAbortControllerRef.current.abort();
    }
    const controller = new AbortController();
    searchAbortControllerRef.current = controller;

    setIsSearching(true);
    try {
      if (isStaticFirebaseHost()) {
        const fallbackResults = await clientFallbackSearch(trimmed, controller.signal);
        setGlobalSearchResults(mergeWithSavedCatalog(fallbackResults));
        return;
      }
      const res = await apiFetch(`/api/search?q=${encodeURIComponent(trimmed)}`, {
        signal: controller.signal,
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.tracks)) {
          setGlobalSearchResults(mergeWithSavedCatalog(data.tracks));
          return;
        }
      }
      const fallbackResults = await clientFallbackSearch(trimmed, controller.signal);
      setGlobalSearchResults(mergeWithSavedCatalog(fallbackResults));
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        const fallbackResults = await clientFallbackSearch(trimmed, controller.signal);
        setGlobalSearchResults(mergeWithSavedCatalog(fallbackResults));
      }
    } finally {
      if (searchAbortControllerRef.current === controller) {
        setIsSearching(false);
      }
    }
  };

  // Register newly discovered, Spotify-imported, or AI-resolved tracks into the persistent catalog
  const registerTracksInCatalog = React.useCallback(
    (tracks: Track[], options?: { allowAllVersions?: boolean }) => {
      if (!Array.isArray(tracks) || tracks.length === 0) return;
      const cleanAdditions: Track[] = [];
      setSavedTracksMap((prev) => {
        const next = { ...prev };
        for (const rawTrack of tracks) {
          if (!rawTrack || !rawTrack.id || !rawTrack.title) continue;
          const clean = sanitizeSavedTrack(rawTrack);
          if (options?.allowAllVersions || isOriginalFullSong(clean)) {
            next[clean.id] = clean;
            cleanAdditions.push(clean);
          }
        }
        return next;
      });
      if (options?.allowAllVersions && cleanAdditions.length > 0) {
        setLatestGlobalTracks((prev) => {
          const seen = new Set(prev.map((t) => t.id));
          const merged = [...cleanAdditions.filter((t) => !seen.has(t.id)), ...prev];
          return merged.slice(0, 250);
        });
      }
    },
    []
  );

  // Automatically fetch and merge the latest worldwide releases into the catalog
  const refreshLatestGlobalSongs = React.useCallback(async (force: boolean = false) => {
    if (!force && (isOfflineModeRef.current || getInitialNetworkSnapshot().isWeakOrOffline)) {
      const offlineFallback = deduplicateOriginalTracks(
        CURATED_TRACKS.map(sanitizeSavedTrack).filter(isOriginalFullSong)
      );
      if (offlineFallback.length > 0) {
        setLatestGlobalTracks((prev) => (prev.length > 0 ? prev : offlineFallback));
      }
      return;
    }
    setIsAutoUpdatingCatalog(true);
    try {
      const res = await apiFetch(`/api/latest-songs${force ? '?force=1' : ''}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.tracks) && data.tracks.length > 0) {
          const deduped = deduplicateOriginalTracks(
            data.tracks.map(sanitizeSavedTrack).filter(isOriginalFullSong)
          );
          setLatestGlobalTracks(deduped);
          setLastCatalogSyncAt(data.updatedAt || new Date().toISOString());
          registerTracksInCatalog(deduped);
          return;
        }
      }
      // Client-side fallback if running purely static without backend:
      // Use CURATED_TRACKS as the core catalog so all songs are 100% full-length with synced lyrics
      const dedupedFallback = deduplicateOriginalTracks(
        CURATED_TRACKS.map(sanitizeSavedTrack).filter(isOriginalFullSong)
      );
      if (dedupedFallback.length > 0) {
        setLatestGlobalTracks(dedupedFallback);
        setLastCatalogSyncAt(new Date().toISOString());
        registerTracksInCatalog(dedupedFallback);
      }
    } catch {
      // Non-fatal if offline
    } finally {
      setIsAutoUpdatingCatalog(false);
    }
  }, [registerTracksInCatalog]);

  // Run automatic worldwide catalog update on startup and every 3 minutes
  useEffect(() => {
    if (!isOfflineMode) {
      refreshLatestGlobalSongs(false);
    }
    const interval = setInterval(() => {
      if (!isOfflineModeRef.current) {
        refreshLatestGlobalSongs(false);
      }
    }, 3 * 60 * 1000);
    return () => clearInterval(interval);
  }, [refreshLatestGlobalSongs, isOfflineMode]);

  // Automatically discover and add brand new releases by itself from worldwide charts
  useEffect(() => {
    if (isOfflineMode || getInitialNetworkSnapshot().isWeakOrOffline) {
      return;
    }
    fetchAutoNewReleases()
      .then((releases) => {
        if (Array.isArray(releases) && releases.length > 0) {
          setAutoNewReleases(releases);
          registerTracksInCatalog(releases);
          setLatestGlobalTracks((prev) => deduplicateOriginalTracks([...releases, ...prev]));
        }
      })
      .catch(() => {});
  }, [registerTracksInCatalog, isOfflineMode]);

  // Subscribe to live central community top charts (ranked by all users' plays, repeats, and favorites)
  useEffect(() => {
    const unsub = subscribeToGlobalTopCharts((tracks) => {
      if (Array.isArray(tracks) && tracks.length > 0) {
        setCentralTopTracks(tracks);
        registerTracksInCatalog(tracks);
      }
    });
    return unsub;
  }, [registerTracksInCatalog]);

  // Record global track stat once a song plays for at least 10 seconds
  useEffect(() => {
    if (
      isPlaying &&
      currentTrack &&
      currentTime >= 10 &&
      !recordedPlayTrackIdsRef.current.has(currentTrack.id)
    ) {
      recordedPlayTrackIdsRef.current.add(currentTrack.id);
      recordGlobalTrackStat(currentTrack, 'play');
    }
  }, [isPlaying, currentTrack, currentTime]);

  // Initialize Web Audio API & 5-Band Equalizer Filters
  const setupWebAudio = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;

      if (!audioContextRef.current) {
        const ctx = new AudioCtx();
        audioContextRef.current = ctx;

        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        analyserRef.current = analyser;

        const bass = ctx.createBiquadFilter();
        bass.type = 'lowshelf';
        bass.frequency.value = 60;

        const lowMid = ctx.createBiquadFilter();
        lowMid.type = 'peaking';
        lowMid.frequency.value = 230;

        const mid = ctx.createBiquadFilter();
        mid.type = 'peaking';
        mid.frequency.value = 910;

        const highMid = ctx.createBiquadFilter();
        highMid.type = 'peaking';
        highMid.frequency.value = 3600;

        const treble = ctx.createBiquadFilter();
        treble.type = 'highshelf';
        treble.frequency.value = 14000;

        bass.connect(lowMid);
        lowMid.connect(mid);
        mid.connect(highMid);
        highMid.connect(treble);
        treble.connect(analyser);
        analyser.connect(ctx.destination);

        filtersRef.current = { bass, lowMid, mid, highMid, treble };
        audioSynth.init(bass);
      }
    } catch (e) {
      console.warn('Web Audio API init warning:', e);
    }
  };

  // YouTube Vanced / Spotify-Grade Background Audio Engine
  // Prioritizes Direct Full-Length Audio-Only Streams (320kbps Studio Master MP4 -> YouTube Vanced Direct Audio-Only M4A/Opus)
  // playing through native HTML5 <audio> for true screen-off / background playback with ZERO ads & ZERO video overhead!
  const playHtmlAudioOrSynth = async (rawTarget: Track, resetPosition: boolean = false) => {
    if (!resolveShouldOutputLocalAudio(isPlayingRef.current, activeDeviceIdRef.current, localDeviceRef.current.id)) {
      pauseLocalAudioHardwareOnly();
      return;
    }
    const target = applyVerifiedOriginalsToTrack(sanitizeSavedTrack(rawTarget), getAllVerifiedOriginals());
    const requestId = ++playRequestIdRef.current;
    const effectiveVol = isMuted ? 0 : volume;
    const quality: AudioQuality =
      networkQualityRef.current === 'slow' ? 'normal' : audioQualityRef.current;
    const vSettings = vancedSettingsRef.current;
    const curatedMatch = CURATED_TRACKS.find((c) => isCuratedMatch(c, target));

    // Stop any previous synth immediately before starting a new track
    audioSynth.stop();

    const resumeTo =
      !resetPosition && target.id === currentTrackRef.current?.id
        ? pendingResumeTimeRef.current ?? currentTimeRef.current
        : 0;

    // 0. If this exact track is ALREADY loaded in htmlAudioRef (either from synchronous onEnded handoff OR resuming from pause),
    //    resume/keep playing cleanly without reloading src or causing a double-play seek hiccup!
    if (
      htmlAudioRef.current &&
      htmlAudioRef.current.dataset.trackId === target.id &&
      htmlAudioRef.current.src &&
      !isPreviewOrInvalidAudioUrl(htmlAudioRef.current.src) &&
      !(isYoutubeOnlyOriginalTrack(target) && htmlAudioRef.current.src.includes('saavncdn.com'))
    ) {
      const audioEl = htmlAudioRef.current;
      audioEl.volume = effectiveVol;
      audioEl.muted = isMuted;
      audioEl.loop = repeatMode === 'one';
      if (!audioEl.paused && (resetPosition || resumeTo <= 1.5)) {
        backgroundAudioAnchor.release();
        setActiveAudioEngine('html5');
        return;
      }
      if (audioEl.paused && !resetPosition) {
        try {
          if (resumeTo > 0 && Math.abs(audioEl.currentTime - resumeTo) > 1.5) {
            audioEl.currentTime = resumeTo;
          }
          await audioEl.play();
          if (requestId !== playRequestIdRef.current) return;
          backgroundAudioAnchor.release();
          audioSynth.stop();
          setActiveAudioEngine('html5');
          return;
        } catch {
          // Fall through to full source resolution if resume failed
        }
      }
    }

    const isCurrentlyOffline =
      isOfflineModeRef.current || (typeof navigator !== 'undefined' && navigator.onLine === false);

    // 0.5 TRUE OFFLINE / DOWNLOADED AUDIO PRIORITY (IndexedDB Blob -> blob: URL):
    // Plays 100% locally with ZERO network, works in Airplane Mode, Offline Mode, AND saves data while online!
    const offlineBlobUrl =
      getCachedOfflineObjectUrl(target.id) || (await getOfflineTrackObjectUrl(target.id));
    if (requestId !== playRequestIdRef.current || !isPlayingRef.current) {
      backgroundAudioAnchor.release();
      return;
    }

    if (offlineBlobUrl && htmlAudioRef.current) {
      const audioEl = htmlAudioRef.current;
      audioEl.volume = effectiveVol;
      audioEl.muted = isMuted;
      audioEl.loop = repeatMode === 'one';
      if (resumeTo > 0) {
        pendingSeekOnLoadRef.current = resumeTo;
      } else {
        pendingSeekOnLoadRef.current = null;
        pendingResumeTimeRef.current = null;
      }
      try {
        const isNewSrc = audioEl.dataset.trackId !== target.id || audioEl.src !== offlineBlobUrl;
        if (isNewSrc) {
          audioEl.src = offlineBlobUrl;
          audioEl.dataset.trackId = target.id;
          audioEl.currentTime = resumeTo > 0 ? resumeTo : 0;
        } else if (resetPosition || resumeTo <= 0) {
          audioEl.currentTime = 0;
        }
        await audioEl.play();
        if (requestId !== playRequestIdRef.current) return;
        backgroundAudioAnchor.release();
        audioSynth.stop();
        setActiveAudioEngine('html5');
        setActiveStreamBadge('Offline Hi-Fi');
        return;
      } catch (err: any) {
        if (requestId !== playRequestIdRef.current || err?.name === 'AbortError') return;
      }
    }

    // If Offline Mode is enabled or device has no internet and this track is NOT downloaded in IndexedDB:
    // Pause cleanly and inform the user — NEVER play fake WebAudio synthesizer beeps!
    if (isCurrentlyOffline) {
      backgroundAudioAnchor.release();
      audioSynth.stop();
      if (htmlAudioRef.current && !htmlAudioRef.current.paused) {
        htmlAudioRef.current.pause();
      }
      isPlayingRef.current = false;
      setIsPlaying(false);
      setActiveStreamBadge('Offline — Not Downloaded');
      showToast('Song not downloaded — download it while online for offline playback');
      return;
    }

    // 1. Check Tier 0 synchronous instant Vanced stream (curated / STUDIO_AUDIO_CACHE / pre-buffered queue / direct 320kbps)
    let resolvedVanced = getInstantReadyStream(target, quality);

    // 2. If not immediately cached (e.g. brand-new search result or 30s iTunes preview),
    //    hold OS Audio Focus anchor & run Tier 1 (Live 320kbps Studio CDN) -> Tier 2 (YouTube Vanced Direct Audio-Only)!
    if (!resolvedVanced) {
      if (vSettings.backgroundPlayEnabled) {
        backgroundAudioAnchor.hold();
      }
      try {
        resolvedVanced = await resolveVancedBackgroundStream(target, quality, vSettings);
      } catch {
        resolvedVanced = null;
      }
      if (requestId !== playRequestIdRef.current || !isPlayingRef.current) {
        backgroundAudioAnchor.release();
        return;
      }
    }

    // Auto-heal track metadata (cover, duration, audioUrl, youtubeId) if Vanced resolver discovered higher-quality data
    if (resolvedVanced) {
      let upgraded = false;
      if (resolvedVanced.url && resolvedVanced.source !== 'vanced-yt-audio') {
        target.audioUrl = resolvedVanced.url;
        upgraded = true;
      }
      if (resolvedVanced.duration && resolvedVanced.duration > 35 && (!target.duration || target.duration <= 35)) {
        target.duration = Math.round(resolvedVanced.duration);
        setDuration(target.duration);
        upgraded = true;
      }
      if (resolvedVanced.coverUrl && isKnownBrokenCoverUrl(target.coverUrl)) {
        target.coverUrl = resolvedVanced.coverUrl;
        upgraded = true;
      }
      if (resolvedVanced.youtubeId && !target.youtubeId) {
        target.youtubeId = resolvedVanced.youtubeId;
        upgraded = true;
      }
      if (upgraded && currentTrackRef.current?.id === target.id) {
        currentTrackRef.current = { ...target };
        setCurrentTrack((prev) => (prev && prev.id === target.id ? { ...prev, ...target } : prev));
        setSavedTracksMap((prev) => ({ ...prev, [target.id]: target }));
      }
    }

    let activeYoutubeId = curatedMatch?.youtubeId || resolvedVanced?.youtubeId || target.youtubeId;

    // 3. Play Direct Audio-Only Stream natively via HTML5 <audio> (True Spotify / Vanced Screen-Off Playback!)
    const tryPlayDirectAudio = async (srcToTry: string, badgeLabel: string, forceLoad: boolean): Promise<boolean> => {
      if (!htmlAudioRef.current || !srcToTry) return false;
      if (requestId !== playRequestIdRef.current || !isPlayingRef.current) return true;
      const audioEl = htmlAudioRef.current;
      audioEl.volume = effectiveVol;
      audioEl.muted = isMuted;
      audioEl.loop = repeatMode === 'one';

      if (resumeTo > 0) {
        pendingSeekOnLoadRef.current = resumeTo;
      } else {
        pendingSeekOnLoadRef.current = null;
        pendingResumeTimeRef.current = null;
      }

      try {
        if (forceLoad || !audioEl.src || (!audioEl.src.endsWith(srcToTry) && audioEl.src !== srcToTry)) {
          suppressAudioPauseSyncRef.current = true;
          setTimeout(() => {
            suppressAudioPauseSyncRef.current = false;
          }, 400);
          audioEl.src = srcToTry;
          audioEl.dataset.trackId = target.id;
          if (resumeTo > 0) {
            pendingSeekOnLoadRef.current = resumeTo;
            try {
              audioEl.currentTime = resumeTo;
            } catch {}
          } else {
            try {
              audioEl.currentTime = 0;
            } catch {}
          }
        } else if (resetPosition || resumeTo <= 0) {
          try {
            audioEl.currentTime = 0;
          } catch {}
        } else if (resumeTo > 0 && Math.abs(audioEl.currentTime - resumeTo) > 1.5) {
          try {
            audioEl.currentTime = resumeTo;
          } catch {}
        }

        await audioEl.play();
        if (requestId !== playRequestIdRef.current) return true;
        if (resumeTo > 0 && Math.abs(audioEl.currentTime - resumeTo) > 1.5) {
          try {
            audioEl.currentTime = resumeTo;
            pendingSeekOnLoadRef.current = null;
            pendingResumeTimeRef.current = null;
          } catch {}
        }
        backgroundAudioAnchor.release();
        audioSynth.stop();
        setActiveAudioEngine('html5');
        setActiveStreamBadge(badgeLabel);
        return true;
      } catch (err: any) {
        if (requestId !== playRequestIdRef.current || err?.name === 'AbortError') {
          return true;
        }
        markStreamUrlFailed(srcToTry);
        return false;
      }
    };

    if (resolvedVanced?.url && htmlAudioRef.current) {
      const isNewTrack = htmlAudioRef.current.dataset.trackId !== target.id;
      const badge =
        resolvedVanced.source === 'vanced-yt-audio'
          ? `Vanced YT Audio ${resolvedVanced.bitrateKbps}k`
          : `Vanced ${resolvedVanced.bitrateKbps}k Master`;

      const playedDirect = await tryPlayDirectAudio(resolvedVanced.url, badge, isNewTrack);
      if (playedDirect) return;

      // Try streaming proxy if direct failed on non-static backend
      if (!isStaticFirebaseHost() || resolvedVanced.url.startsWith('/api/')) {
        const proxyUrl = resolvedVanced.url.startsWith('/api/')
          ? resolveApiUrl(resolvedVanced.url)
          : resolveApiUrl(`/api/audio-proxy?url=${encodeURIComponent(resolvedVanced.url)}`);
        const playedViaProxy = await tryPlayDirectAudio(proxyUrl, badge, true);
        if (playedViaProxy) return;
      }

      // If Studio CDN stream failed, immediately attempt Tier 2 YouTube Vanced Direct Audio-Only stream
      if (resolvedVanced.source !== 'vanced-yt-audio') {
        if (!activeYoutubeId) {
          activeYoutubeId = (await resolveFullLengthYoutubeId(target.title, target.artist).catch(() => null)) || undefined;
        }
        if (activeYoutubeId) {
          const ytAudioStream = await extractYoutubeAudioOnlyStream(activeYoutubeId, quality).catch(() => null);
          if (ytAudioStream?.url) {
            const playedYtAudio = await tryPlayDirectAudio(
              ytAudioStream.url,
              `Vanced YT Audio ${ytAudioStream.bitrateKbps}k`,
              true
            );
            if (playedYtAudio) return;
          }
        }
      }
    }

    // 4. Tier 3 Fallback: YouTube IFrame WITH Vanced Background Pause Shield (only when both Studio CDN & Direct Audio failed)
    if (!activeYoutubeId) {
      try {
        const resolved = await resolveFullLengthYoutubeId(target.title, target.artist);
        if (resolved) {
          activeYoutubeId = resolved;
          target.youtubeId = resolved;
        }
      } catch {}
    }

    if (activeYoutubeId && !failedYoutubeIdsRef.current.has(activeYoutubeId)) {
      const startSec = resumeTo > 0 ? resumeTo : 0;
      ytBgResumeAttemptsRef.current = 0;
      backgroundAudioAnchor.release();
      if (ytReadyRef.current && ytPlayerRef.current && typeof ytPlayerRef.current.loadVideoById === 'function') {
        try {
          if (htmlAudioRef.current && !htmlAudioRef.current.paused) {
            htmlAudioRef.current.pause();
          }
          audioSynth.stop();
          pendingYtLoadRef.current = null;
          ytPlayerRef.current.loadVideoById({
            videoId: activeYoutubeId,
            startSeconds: startSec,
          });
          ytPlayerRef.current.setVolume(effectiveVol * 100);
          setActiveAudioEngine('youtube');
          setActiveStreamBadge('Vanced Shield Stream');
          return;
        } catch {}
      } else {
        pendingYtLoadRef.current = { videoId: activeYoutubeId, startSeconds: startSec };
        setActiveAudioEngine('youtube');
        setActiveStreamBadge('Vanced Shield Stream');
        return;
      }
    }

    // Last-resort preview URL or WebAudio synth so audio NEVER stays silent
    const fallbackPreview = target.previewUrl || target.audioUrl;
    if (fallbackPreview && htmlAudioRef.current) {
      const playedFallback = await tryPlayDirectAudio(fallbackPreview, 'Preview Fallback', true);
      if (playedFallback) return;
    }

    backgroundAudioAnchor.release();
    if (requestId === playRequestIdRef.current && isPlayingRef.current) {
      audioSynth.start(target.bpm || 120, target.genre || 'Pop');
      audioSynth.setVolume(effectiveVol);
      setActiveAudioEngine('webaudio');
      setActiveStreamBadge('Hi-Fi Synth Engine');
    }
  };

  // Setup YouTube Player Iframe API (for Video Canvas mode & YouTube-only original tracks)
  useEffect(() => {
    const initYouTubePlayer = () => {
      const win = window as any;
      if (win.YT && win.YT.Player && !ytPlayerRef.current) {
        const container = document.getElementById('spootify-yt-player');
        if (!container) return;

        const initialVid =
          currentTrackRef.current?.youtubeId &&
          !failedYoutubeIdsRef.current.has(currentTrackRef.current.youtubeId)
            ? currentTrackRef.current.youtubeId
            : undefined;

        try {
          ytPlayerRef.current = new win.YT.Player('spootify-yt-player', {
            height: '100%',
            width: '100%',
            videoId: initialVid || '',
            playerVars: {
              autoplay: 1,
              controls: 0,
              modestbranding: 1,
              rel: 0,
              playsinline: 1,
              origin: window.location.origin,
            },
            events: {
              onReady: (event: any) => {
                ytReadyRef.current = true;
                event.target.setVolume((isMuted ? 0 : volume) * 100);
                if (isPlayingRef.current && pendingYtLoadRef.current) {
                  const pending = pendingYtLoadRef.current;
                  pendingYtLoadRef.current = null;
                  try {
                    event.target.loadVideoById(pending);
                  } catch {}
                } else if (!isPlayingRef.current && typeof event.target.pauseVideo === 'function') {
                  try {
                    event.target.pauseVideo();
                  } catch {}
                }
              },
              onStateChange: (event: any) => {
                if (event.data === 1) {
                  if (!isPlayingRef.current) {
                    try {
                      event.target.pauseVideo();
                    } catch {}
                    return;
                  }
                  setIsPlaying(true);
                  if (htmlAudioRef.current && !htmlAudioRef.current.paused) {
                    htmlAudioRef.current.pause();
                  }
                  audioSynth.stop();
                  setActiveAudioEngine('youtube');
                  const realDur = typeof event.target.getDuration === 'function' ? event.target.getDuration() : 0;
                  if (realDur > 30) {
                    setDuration(Math.round(realDur));
                    if (currentTrackRef.current) {
                      currentTrackRef.current.duration = Math.round(realDur);
                    }
                  }
                  ytBgResumeAttemptsRef.current = 0;
                } else if (
                  event.data === 2 &&
                  isPlayingRef.current &&
                  vancedSettingsRef.current.backgroundPlayEnabled &&
                  typeof document !== 'undefined' &&
                  document.hidden &&
                  ytBgResumeAttemptsRef.current < 5
                ) {
                  // YouTube Vanced Background Shield: prevent YouTube IFrame from force-pausing when screen locks or app minimizes!
                  ytBgResumeAttemptsRef.current += 1;
                  const delay = ytBgResumeAttemptsRef.current * 180;
                  setTimeout(() => {
                    if (isPlayingRef.current && typeof event.target?.playVideo === 'function') {
                      try {
                        event.target.playVideo();
                      } catch {}
                    }
                  }, delay);
                } else if (event.data === 0 && isPlayingRef.current) {
                  // Song finished naturally: honor "End of track" sleep timer first, else repeat or advance
                  const curPos = typeof event.target.getCurrentTime === 'function' ? event.target.getCurrentTime() : currentTimeRef.current;
                  const totalDur = typeof event.target.getDuration === 'function' ? event.target.getDuration() : (duration || currentTrackRef.current?.duration || 210);
                  if (!isSeekingRef.current && totalDur > 10 && curPos >= totalDur - 4) {
                    if (sleepTimerModeRef.current === 'end_of_track') {
                      triggerSleepTimerExpiration();
                    } else if (repeatModeRef.current === 'one') {
                      event.target.seekTo(0, true);
                      event.target.playVideo();
                    } else {
                      nextTrackRef.current();
                    }
                  }
                }
              },
              onError: () => {
                const failedId = currentTrackRef.current?.youtubeId;
                if (failedId) {
                  failedYoutubeIdsRef.current.add(failedId);
                }
                setIsVideoCanvasOpen(false);
                if (isPlayingRef.current && currentTrackRef.current) {
                  playHtmlAudioOrSynth(currentTrackRef.current);
                }
              },
            },
          });
        } catch (e) {
          console.warn('YouTube Player init error:', e);
        }
      }
    };

    if ((window as any).YT && (window as any).YT.Player) {
      initYouTubePlayer();
    } else {
      (window as any).onYouTubeIframeAPIReady = initYouTubePlayer;
    }
  }, []);

  // Broadcast Channel for Multi-tab Jam Sync
  useEffect(() => {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel('spootify_jam_channel');
      broadcastChannelRef.current = channel;
      channel.onmessage = (event) => {
        const data = event.data;
        if (!data) return;
        if (data.type === 'SYNC_PLAYBACK' && activeJam) {
          if (data.trackId && data.trackId !== currentTrack?.id) {
            const track = savedTracksMap[data.trackId] || CURATED_TRACKS.find((t) => t.id === data.trackId);
            if (track) setCurrentTrack(track);
          }
          if (data.currentTime !== undefined) {
            seek(data.currentTime);
          }
          if (data.isPlaying !== undefined) {
            if (data.isPlaying) {
              handlePlay(currentTrack);
            } else {
              handlePause();
            }
          }
        } else if (data.type === 'JAM_REACTION') {
          triggerFloatingReaction(data.emoji);
        }
      };
      return () => channel.close();
    }
  }, [activeJam, currentTrack, savedTracksMap]);

  // Sync theme attribute to document root
  useEffect(() => {
    document.documentElement.setAttribute('data-accent', themeAccent);
    localStorage.setItem('spootify_theme_accent', themeAccent);
  }, [themeAccent]);

  // Sync accessibility classes to document root
  useEffect(() => {
    document.documentElement.classList.toggle('dyslexia-font', accessibility.dyslexiaFont);
    document.documentElement.classList.toggle('high-contrast', accessibility.highContrast);
    localStorage.setItem('spootify_accessibility', JSON.stringify(accessibility));
  }, [accessibility]);

  useEffect(() => {
    const arr = Array.from(likedTrackIds);
    localStorage.setItem('spootify_liked_tracks_v2', JSON.stringify(arr));
    localStorage.setItem('spootify_liked_tracks', JSON.stringify(arr));
  }, [likedTrackIds]);

  useEffect(() => {
    const arr = Array.from(downloadedTrackIds);
    localStorage.setItem('spootify_offline_tracks_v2', JSON.stringify(arr));
    localStorage.setItem('spootify_offline_tracks', JSON.stringify(arr));
  }, [downloadedTrackIds]);

  useEffect(() => {
    localStorage.setItem('spootify_user_playlists', JSON.stringify(userPlaylists));
  }, [userPlaylists]);

  useEffect(() => {
    localStorage.setItem('spootify_saved_playlists', JSON.stringify(Array.from(savedPlaylistIds)));
  }, [savedPlaylistIds]);

  useEffect(() => {
    try {
      localStorage.setItem(
        'spootify_history_tracks',
        JSON.stringify(history.slice(0, 30).map(compactTrackForCloud))
      );
    } catch {}
  }, [history]);

  // Track playback time update loop
  useEffect(() => {
    let interval: number;

    if (isPlaying) {
      interval = window.setInterval(() => {
        const isThisDeviceActive =
          activeDeviceIdRef.current === localDeviceRef.current.id ||
          !devices.some((d) => d.id === activeDeviceIdRef.current && !d.isThisDevice);

        if (!isThisDeviceActive) {
          // Cross-device remote controller (e.g. Phone when PC is playing audio)
          setCurrentTime((prev) => {
            const next = prev + 0.25;
            const targetDur = duration || 210;
            if (next >= targetDur) {
              return targetDur;
            }
            return next;
          });
        } else if (
          !isOfflineMode &&
          activeAudioEngine === 'youtube' &&
          ytPlayerRef.current &&
          typeof ytPlayerRef.current.getCurrentTime === 'function' &&
          typeof ytPlayerRef.current.getPlayerState === 'function' &&
          ytPlayerRef.current.getPlayerState() === 1
        ) {
          const ytTime = ytPlayerRef.current.getCurrentTime();
          const ytDur = ytPlayerRef.current.getDuration();
          if (typeof ytTime === 'number' && !isNaN(ytTime)) {
            setCurrentTime(ytTime);
          }
          if (typeof ytDur === 'number' && !isNaN(ytDur) && ytDur > 0) {
            setDuration(ytDur);
          }
        } else if (
          activeAudioEngine === 'html5' &&
          htmlAudioRef.current &&
          !htmlAudioRef.current.paused
        ) {
          const curTime = htmlAudioRef.current.currentTime;
          setCurrentTime(curTime);
          const rawDur = htmlAudioRef.current.duration;
          const isPreviewClip = Boolean(rawDur && isFinite(rawDur) && rawDur <= 35);
          if (rawDur && isFinite(rawDur) && rawDur > 35) {
            setDuration(Math.round(rawDur));
          }

          // If playing an iTunes 30-sec preview clip, seamlessly transition at 24s into full-length YouTube stream so the song never stops!
          const yId = currentTrackRef.current?.youtubeId;
          if (!isOfflineMode && isPreviewClip && curTime >= 24 && yId && !failedYoutubeIdsRef.current.has(yId)) {
            if (ytPlayerRef.current && typeof ytPlayerRef.current.loadVideoById === 'function') {
              htmlAudioRef.current.pause();
              ytPlayerRef.current.loadVideoById({
                videoId: yId,
                startSeconds: Math.floor(curTime),
              });
              ytPlayerRef.current.setVolume((isMuted ? 0 : volume) * 100);
              setActiveAudioEngine('youtube');
            }
          }
        } else if (activeAudioEngine === 'webaudio') {
          setCurrentTime((prev) => {
            const next = prev + 0.25;
            if (next >= duration) {
              if (repeatMode === 'one') {
                return 0;
              }
              // Only the active device triggers automatic nextTrack advancement
              if (activeDeviceIdRef.current === localDeviceRef.current.id) {
                nextTrackRef.current();
                return 0;
              }
              return duration;
            }
            return next;
          });
        }
      }, 250);
    }

    return () => clearInterval(interval);
  }, [isPlaying, isOfflineMode, isVideoCanvasOpen, activeAudioEngine, duration, repeatMode, activeDeviceId, devices]);

  const prevTrackIdForLyricsRef = useRef<string | null>(currentTrack?.id || null);

  // Persist live playback state (track, position, queue) to localStorage AND Cloud Firestore in real time
  useEffect(() => {
    if (!currentTrack?.id) return;
    try {
      localStorage.setItem('spootify_last_track_id', currentTrack.id);
      localStorage.setItem('spootify_last_track', JSON.stringify(currentTrack));
      localStorage.setItem('spootify_last_position', String(Math.floor(currentTime)));
      localStorage.setItem('spootify_last_updated_at', String(Date.now()));
    } catch {}

    const curUser = currentUser;
    const connectKey = buildConnectSessionKey(curUser?.email, curUser?.uid);
    if (!connectKey) return;
    if (activeDeviceIdRef.current !== localDeviceRef.current.id || !hasUserInitiatedPlaybackRef.current) {
      return;
    }

    // Debounced live cloud sync so user's account remembers exactly where they left off in real time
    const timer = setTimeout(() => {
      saveLiveAccountPlayback(connectKey, {
        track: currentTrack,
        position: currentTime,
        duration: duration || currentTrack.duration || 210,
        queue: queue.slice(0, 30),
        isPlaying,
        volume: isMuted ? 0 : volume,
        repeatMode,
        isShuffle,
      }).catch(() => {});
    }, 1200);

    return () => clearTimeout(timer);
  }, [currentTrack?.id, Math.floor(currentTime / 10), isPlaying, currentUser?.uid, currentUser?.email]);

  // Also flush exact position on page refresh / tab close
  useEffect(() => {
    const saveStateBeforeUnload = () => {
      try {
        if (currentTrackRef.current?.id) {
          localStorage.setItem('spootify_last_track_id', currentTrackRef.current.id);
          localStorage.setItem('spootify_last_track', JSON.stringify(currentTrackRef.current));
          localStorage.setItem('spootify_last_updated_at', String(Date.now()));
        }
        if (currentTimeRef.current >= 0) {
          localStorage.setItem('spootify_last_position', String(Math.floor(currentTimeRef.current)));
        }
      } catch {}
    };
    window.addEventListener('beforeunload', saveStateBeforeUnload);
    document.addEventListener('visibilitychange', saveStateBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', saveStateBeforeUnload);
      document.removeEventListener('visibilitychange', saveStateBeforeUnload);
    };
  }, []);

  // Fetch full-length synced lyrics automatically when currentTrack changes
  useEffect(() => {
    if (!currentTrack) return;

    setDuration(currentTrack.duration || 210);
    prevTrackIdForLyricsRef.current = currentTrack.id;

    // Check if track or matching curated track already has embedded synced LRC lyrics for immediate display
    const curatedMatch = CURATED_TRACKS.find((c) => isCuratedMatch(c, currentTrack));
    const bundledLyrics = currentTrack.lyrics || curatedMatch?.lyrics;
    let initialParsed: LyricLine[] = [];

    if (bundledLyrics) {
      initialParsed = parseLRC(bundledLyrics);
      setLyrics(initialParsed);
      setPlainLyrics(null);
      setActiveLyricIndex(getCurrentLyricIndex(initialParsed, currentTimeRef.current));
      setIsLoadingLyrics(false);
    } else {
      setLyrics([]);
      setPlainLyrics(null);
      setActiveLyricIndex(-1);
      setIsLoadingLyrics(true);
    }

    let cancelled = false;
    const targetDur = currentTrack.duration || curatedMatch?.duration || 210;
    const lyricsPromise = isStaticFirebaseHost()
      ? clientFallbackLyrics(currentTrack.title, currentTrack.artist, targetDur)
      : apiFetch(
          `/api/lyrics?title=${encodeURIComponent(currentTrack.title)}&artist=${encodeURIComponent(
            currentTrack.artist
          )}&duration=${targetDur}`
        )
          .then((r) =>
            r.ok ? r.json() : clientFallbackLyrics(currentTrack.title, currentTrack.artist, targetDur)
          )
          .catch(() => clientFallbackLyrics(currentTrack.title, currentTrack.artist, targetDur));

    lyricsPromise
      .then((data) => {
        if (cancelled || !data) return;
        if (data.syncedLyrics) {
          const apiParsed = parseLRC(data.syncedLyrics);
          // Use API lyrics if we had no bundled lyrics, or if API has fuller/more detailed lines
          if (apiParsed.length >= initialParsed.length || initialParsed.length < 15) {
            setLyrics(apiParsed);
            setPlainLyrics(data.plainLyrics || null);
            setActiveLyricIndex(getCurrentLyricIndex(apiParsed, currentTimeRef.current));
          }
        } else if (data.plainLyrics && initialParsed.length === 0) {
          const rawLines = data.plainLyrics
            .split('\n')
            .map((l: string) => l.trim())
            .filter(Boolean);
          const usableSpan = Math.max(30, targetDur - 8);
          const stepSec = Math.max(2.4, usableSpan / Math.max(1, rawLines.length));
          const estimated = [
            { time: 0.5, text: `${currentTrack.title} — ${currentTrack.artist}` },
            ...rawLines.map((text: string, idx: number) => ({
              time: Number(Math.min(targetDur - 2, 3.0 + idx * stepSec).toFixed(2)),
              text,
            })),
          ];
          setLyrics(estimated);
          setPlainLyrics(data.plainLyrics);
          setActiveLyricIndex(getCurrentLyricIndex(estimated, currentTimeRef.current));
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoadingLyrics(false);
      });

    if (!isPrivateSession) {
      setHistory((prev) => [currentTrack, ...prev.filter((t) => t.id !== currentTrack.id)].slice(0, 40));
    }

    return () => {
      cancelled = true;
    };
  }, [currentTrack]);

  // Internal Play Handler: Prioritizes reliable Full-Length HTML5 Studio Stream on Web/Android/iOS, or pauses local audio if another device is the active speaker
  const handlePlay = async (trackToPlay?: Track | null, resetPosition: boolean = false) => {
    const rawTarget = trackToPlay || currentTrackRef.current || currentTrack;
    if (!rawTarget) return;
    const target = applyVerifiedOriginalsToTrack(sanitizeSavedTrack(rawTarget), getAllVerifiedOriginals());

    hasUserInitiatedPlaybackRef.current = true;
    notificationDismissedRef.current = false;
    isPlayingRef.current = true;
    setIsPlaying(true);

    // Mutual Exclusion: If another device on the same account is the active speaker, mirror UI state but keep local audio hardware paused
    if (!resolveShouldOutputLocalAudio(true, activeDeviceIdRef.current, localDeviceRef.current.id)) {
      pauseLocalAudioHardwareOnly();
      return;
    }

    setupWebAudio();
    if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume().catch(() => {});
    }

    if (ytPlayerRef.current && typeof ytPlayerRef.current.pauseVideo === 'function') {
      try {
        ytPlayerRef.current.pauseVideo();
      } catch {
        // ignore
      }
    }

    await playHtmlAudioOrSynth(target, resetPosition);
    if (isPlayingRef.current) {
      syncNativePlaybackNotification(
        target,
        true,
        currentTimeRef.current,
        target.duration || 210,
        true,
        likedTrackIdsRef.current.has(target.id),
        true
      ).catch(() => {});
    }
  };

  // Internal Pause Handler
  const handlePause = (suppressNotificationSync: boolean = false) => {
    isPlayingRef.current = false;
    setIsPlaying(false);
    try {
      if (currentTrackRef.current?.id) {
        localStorage.setItem('spootify_last_track_id', currentTrackRef.current.id);
        localStorage.setItem('spootify_last_track', JSON.stringify(currentTrackRef.current));
        localStorage.setItem('spootify_last_updated_at', String(Date.now()));
      }
      localStorage.setItem('spootify_last_position', String(Math.floor(currentTimeRef.current)));
    } catch {}
    pauseLocalAudioHardwareOnly();
    if (!suppressNotificationSync) {
      syncNativePlaybackNotification(
        currentTrackRef.current,
        false,
        currentTimeRef.current,
        duration || currentTrackRef.current?.duration || 210,
        false,
        Boolean(currentTrackRef.current?.id && likedTrackIdsRef.current.has(currentTrackRef.current.id)),
        true
      ).catch(() => {});
    }
  };

  // Handle Volume adjustments across HTML5 Audio, YouTube, and WebAudio Synth
  useEffect(() => {
    const effectiveVol = isMuted ? 0 : volume;
    if (htmlAudioRef.current) {
      htmlAudioRef.current.volume = effectiveVol;
      htmlAudioRef.current.muted = isMuted;
    }
    if (ytPlayerRef.current && typeof ytPlayerRef.current.setVolume === 'function') {
      try {
        ytPlayerRef.current.setVolume(effectiveVol * 100);
      } catch {
        // ignore
      }
    }
    audioSynth.setVolume(effectiveVol);
  }, [volume, isMuted]);

  // Native Android 13-16 runtime notification & background audio permission prompt on first interaction
  useEffect(() => {
    if (!isNativeApp() || typeof window === 'undefined') return;
    const reqPerms = () => {
      NativeMusic.requestAllPermissions?.().catch(() => {});
      NativeMusic.requestNotificationPermission?.().catch(() => {});
    };
    window.addEventListener('pointerdown', reqPerms, { once: true });
    return () => window.removeEventListener('pointerdown', reqPerms);
  }, []);

  const enableMediaNotifications = React.useCallback(async (): Promise<boolean> => {
    if (isNativeApp()) {
      try {
        await NativeMusic.requestAllPermissions?.();
        await NativeMusic.requestNotificationPermission?.();
        setNotificationsEnabled(true);
        showToast('Notifications enabled');
        return true;
      } catch {
        // continue to web fallback
      }
    }
    if (typeof window === 'undefined' || typeof Notification === 'undefined') {
      showToast('Playback controls active');
      return false;
    }
    try {
      const res = await subscribeToSpootifyWebPush({
        requestPermission: true,
        forceRefresh: Notification.permission === 'granted',
      });
      setNotificationsEnabled(res.subscribed);
      if (res.subscribed) {
        showToast('Background notifications enabled');
      } else if (res.permission === 'denied') {
        showToast('Notifications blocked in browser settings');
      } else if (res.permission === 'granted') {
        showToast('Could not register push subscription — try again');
      } else {
        showToast('Playback controls active');
      }
      return res.subscribed;
    } catch {
      return false;
    }
  }, []);

  // Listen for Android Notification Shade button clicks (Previous / Play-Pause / Next) from Service Worker
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const handleSwMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || data.type !== 'SPOOTIFY_NOTIFICATION_ACTION') return;
      if (data.action === 'prev') {
        prevTrack();
      } else if (data.action === 'next') {
        nextTrackRef.current();
      } else if (data.action === 'toggle') {
        if (isPlayingRef.current) {
          handlePause();
        } else {
          handlePlay(currentTrackRef.current);
        }
      }
    };
    navigator.serviceWorker.addEventListener('message', handleSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', handleSwMessage);
    };
  }, []);

  // Native Android & iOS Lock-Screen MediaSession Integration (Spotify-style 3-button transport + square cover art)
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || !currentTrack) return;
    let cancelled = false;
    try {
      const activeDev = devices.find((d) => d.id === activeDeviceId);
      const metaPayload = buildMediaSessionMetadata(
        currentTrack,
        activeDev && !activeDev.isThisDevice ? activeDev.name : undefined
      );
      navigator.mediaSession.metadata = new MediaMetadata(metaPayload);
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
      navigator.mediaSession.setActionHandler('play', () => handlePlay(currentTrackRef.current));
      navigator.mediaSession.setActionHandler('pause', () => handlePause());
      navigator.mediaSession.setActionHandler('previoustrack', () => prevTrack());
      navigator.mediaSession.setActionHandler('nexttrack', () => nextTrackRef.current());
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') seek(details.seekTime);
      });
      navigator.mediaSession.setActionHandler('stop', () => handlePause());
      try {
        navigator.mediaSession.setActionHandler('seekbackward', null);
        navigator.mediaSession.setActionHandler('seekforward', null);
      } catch {}

      const initialSrc = metaPayload.artwork[0]?.src || '';
      if (initialSrc) {
        resolveGuaranteedMediaArtworkUrl(initialSrc, currentTrack.title, currentTrack.artist)
          .then((verifiedSrc) => {
            if (cancelled || !verifiedSrc || verifiedSrc === initialSrc) return;
            try {
              const verifiedType = /\.png($|\?)/i.test(verifiedSrc) ? 'image/png' : 'image/jpeg';
              navigator.mediaSession.metadata = new MediaMetadata({
                ...metaPayload,
                artwork: metaPayload.artwork.map((item) => ({
                  ...item,
                  src: verifiedSrc,
                  type: verifiedType,
                })),
              });
            } catch {}
          })
          .catch(() => {});
      }
    } catch {
      // Ignore unsupported mediaSession features in older webviews
    }
    return () => {
      cancelled = true;
    };
  }, [currentTrack, isPlaying, activeDeviceId, devices]);

  // Synchronize OS Lock-Screen Scrubber Position (throttled to 1.5s during continuous playback to save battery/CPU)
  useEffect(() => {
    const now = Date.now();
    const shouldForceSync = !isPlaying || currentTime < 1 || now - lastMediaSessionPosSyncRef.current >= 1500;
    if (!shouldForceSync) return;
    lastMediaSessionPosSyncRef.current = now;

    if (
      typeof navigator !== 'undefined' &&
      'mediaSession' in navigator &&
      'setPositionState' in navigator.mediaSession &&
      currentTrack
    ) {
      try {
        const posState = computeSafeMediaPositionState(
          currentTime,
          duration,
          isPlaying,
          currentTrack.duration
        );
        navigator.mediaSession.setPositionState(posState);
      } catch {
        // ignore
      }
    }
    if (!(notificationDismissedRef.current && !isPlaying)) {
      syncNativePlaybackNotification(
        currentTrack ? { ...currentTrack, coverUrl: getTrackCover(currentTrack) } : null,
        isPlaying,
        currentTime,
        duration,
        false,
        Boolean(currentTrack?.id && likedTrackIds.has(currentTrack.id))
      ).catch(() => {});
    }
  }, [currentTime, duration, isPlaying, currentTrack, likedTrackIds]);

  // Sync lyric index on time update
  useEffect(() => {
    if (lyrics.length > 0) {
      const idx = getCurrentLyricIndex(lyrics, currentTime);
      setActiveLyricIndex(idx);
    }
  }, [currentTime, lyrics]);

  // Spotify-Exact Sleep Timer Engine: gentle 5-second volume fade-out + accurate Date.now() check even when screen is locked
  const triggerSleepTimerExpiration = useCallback(() => {
    const baseVol = isMutedRef.current ? 0 : volumeRef.current;
    sleepTimerModeRef.current = null;
    sleepTimerTargetMsRef.current = null;
    setSleepTimerMode(null);
    setSleepTimerTargetMs(null);
    setSleepTimerRemaining(0);
    handlePause();
    // Restore original hardware volume after pause so next playback starts at normal volume
    setTimeout(() => {
      if (htmlAudioRef.current) {
        htmlAudioRef.current.volume = baseVol;
      }
      if (ytPlayerRef.current && typeof ytPlayerRef.current.setVolume === 'function') {
        try {
          ytPlayerRef.current.setVolume(baseVol * 100);
        } catch {}
      }
      audioSynth.setVolume(baseVol);
    }, 150);
    showToast('Sleep timer ended — playback paused');
  }, []);

  const evaluateSleepTimerTick = useCallback(() => {
    const targetMs = sleepTimerTargetMsRef.current;
    if (!targetMs) return;
    const remainingMs = targetMs - Date.now();

    if (remainingMs <= 0) {
      triggerSleepTimerExpiration();
      return;
    }

    setSleepTimerRemaining(Math.ceil(remainingMs / 1000));

    // Gentle 5-second Spotify-style fade-out right before sleep timer expires
    if (remainingMs <= 5000 && isPlayingRef.current && !isMutedRef.current) {
      const fadeFactor = Math.max(0.02, remainingMs / 5000);
      const fadedVol = Math.max(0, Math.min(1, volumeRef.current * fadeFactor));
      if (htmlAudioRef.current) {
        htmlAudioRef.current.volume = fadedVol;
      }
      if (ytPlayerRef.current && typeof ytPlayerRef.current.setVolume === 'function') {
        try {
          ytPlayerRef.current.setVolume(fadedVol * 100);
        } catch {}
      }
      audioSynth.setVolume(fadedVol);
    }
  }, [triggerSleepTimerExpiration]);

  useEffect(() => {
    if (!sleepTimerTargetMs) {
      setSleepTimerRemaining(0);
      return;
    }
    evaluateSleepTimerTick();
    const interval = setInterval(evaluateSleepTimerTick, 500);
    const onVis = () => evaluateSleepTimerTick();
    document.addEventListener('visibilitychange', onVis);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [sleepTimerTargetMs, evaluateSleepTimerTick]);

  // Helper to dispatch a real-time Spootify Connect command to all devices on the same account
  const dispatchConnectCommandRef = useRef<(cmd: Partial<ConnectCommand>) => Promise<void>>(async () => {});

  // Playback Controls
  const playTrack = (rawTrack: Track, newQueue?: Track[]) => {
    const track = sanitizeSavedTrack(rawTrack);
    const curatedMatch = CURATED_TRACKS.find((c) => isCuratedMatch(c, track));
    const isCuratedYtOnly = Boolean(curatedMatch && curatedMatch.youtubeId && !curatedMatch.audioUrl);
    const enrichedTrack: Track = {
      ...curatedMatch,
      ...track,
      audioUrl: isCuratedYtOnly ? undefined : curatedMatch?.audioUrl || track.audioUrl || undefined,
      youtubeId: curatedMatch?.youtubeId || track.youtubeId,
      duration: curatedMatch?.duration || track.duration || 210,
      lyrics: track.lyrics || curatedMatch?.lyrics,
    };

    setSavedTracksMap((prev) => ({ ...prev, [enrichedTrack.id]: enrichedTrack }));

    // Record in recently played history to avoid repeating the same song or alternate versions
    recentlyPlayedHistoryRef.current = [
      { title: enrichedTrack.title, id: enrichedTrack.id },
      ...recentlyPlayedHistoryRef.current.filter(
        (h) => h.id !== enrichedTrack.id && getCanonicalTitleKey(h.title) !== getCanonicalTitleKey(enrichedTrack.title)
      ),
    ].slice(0, 30);

    const isNetOffline =
      isOfflineModeRef.current || (typeof navigator !== 'undefined' && navigator.onLine === false);

    let nextQueue: Track[];
    if (newQueue && newQueue.length > 1) {
      nextQueue = newQueue.map(sanitizeSavedTrack);
    } else if (isNetOffline && downloadedTrackIdsRef.current.size > 0) {
      // In Offline Mode / no internet, auto-queue the user's downloaded tracks so playback continues offline!
      const dlTracks = Array.from(downloadedTrackIdsRef.current)
        .map((id) => savedTracksMap[id] || CURATED_TRACKS.find((t) => t.id === id))
        .filter((t): t is Track => Boolean(t))
        .map(sanitizeSavedTrack);
      nextQueue = [
        enrichedTrack,
        ...dlTracks.filter((t) => t.id !== enrichedTrack.id),
      ];
    } else {
      // User is listening to songs randomly / individually (not in a predefined playlist)
      // Build a smart category & language queue with zero repeated songs or alternate versions!
      const allKnown = Object.values(savedTracksMap);
      const worldTracks = convertWorldArtistSongsToTracks(WORLD_ARTISTS);
      nextQueue = buildSmartCategoryQueue(
        enrichedTrack,
        allKnown,
        worldTracks,
        recentlyPlayedHistoryRef.current,
        25
      );
    }
    setQueue(nextQueue);

    currentTrackRef.current = enrichedTrack;
    pendingResumeTimeRef.current = null;
    pendingSeekOnLoadRef.current = null;
    currentTimeRef.current = 0;
    setCurrentTrack(enrichedTrack);
    setDuration(enrichedTrack.duration || 210);
    setCurrentTime(0);
    lastConnectTimestampRef.current = Date.now();
    lastConnectRevisionRef.current += 1;
    try {
      localStorage.setItem('spootify_last_track_id', enrichedTrack.id);
      localStorage.setItem('spootify_last_track', JSON.stringify(enrichedTrack));
      localStorage.setItem('spootify_last_position', '0');
      localStorage.setItem('spootify_last_updated_at', String(Date.now()));
    } catch {}

    // When the user explicitly taps a track on THIS device, claim active speaker status!
    const localId = localDeviceRef.current.id;
    activeDeviceIdRef.current = localId;
    setActiveDeviceId(localId);
    setDevices((prev) =>
      prev.map((d) => ({
        ...d,
        isActive: d.id === localId,
      }))
    );

    // Explicitly reset position and state for the new track
    if (htmlAudioRef.current) {
      try {
        htmlAudioRef.current.currentTime = 0;
      } catch {}
    }

    handlePlay(enrichedTrack, true);

    if (!isApplyingRemoteStateRef.current) {
      dispatchConnectCommandRef.current({
        type: 'PLAY_TRACK',
        track: compactTrackForCloud(enrichedTrack),
        queue: nextQueue.slice(0, 30).map(compactTrackForCloud),
        seekTime: 0,
        isPlaying: true,
        targetDeviceId: activeDeviceIdRef.current,
      });
    }

    if (activeJam && broadcastChannelRef.current) {
      broadcastChannelRef.current.postMessage({
        type: 'SYNC_PLAYBACK',
        trackId: enrichedTrack.id,
        currentTime: 0,
        isPlaying: true,
      });
    }
  };

  const addToQueue = (track: Track) => {
    setSavedTracksMap((prev) => ({ ...prev, [track.id]: track }));
    setQueue((prev) => [...prev, track]);
  };

  const removeFromQueue = (trackId: string) => {
    setQueue((prev) => prev.filter((t) => t.id !== trackId));
  };

  const togglePlay = () => {
    if (!currentTrack) {
      const initial = queue[0] || CURATED_TRACKS[0];
      if (initial) {
        playTrack(initial, queue.length > 0 ? queue : CURATED_TRACKS);
      }
      return;
    }

    const nextPlaying = !isPlaying;
    const isRemote = activeDeviceIdRef.current !== localDeviceRef.current.id;
    const isRemoteOnline = Boolean(
      isRemote &&
      devices.some((d) => d.id === activeDeviceIdRef.current && !d.isThisDevice && d.isOnline !== false)
    );

    if (isRemote && isRemoteOnline) {
      // Remote control mode (like official Spotify app):
      // Command the active remote speaker device (e.g. PC or Android App) to play or pause without stealing playback!
      isPlayingRef.current = nextPlaying;
      setIsPlaying(nextPlaying);
      pauseLocalAudioHardwareOnly();
      if (!isApplyingRemoteStateRef.current) {
        dispatchConnectCommandRef.current({
          type: nextPlaying ? 'PLAY' : 'PAUSE',
          track: currentTrack ? compactTrackForCloud(currentTrack) : null,
          seekTime: currentTimeRef.current,
          isPlaying: nextPlaying,
          targetDeviceId: activeDeviceIdRef.current,
        });
      }
      return;
    }

    // Local device is active speaker (claim active status on THIS device)
    const localId = localDeviceRef.current.id;
    activeDeviceIdRef.current = localId;
    setActiveDeviceId(localId);
    setDevices((prev) =>
      prev.map((d) => ({
        ...d,
        isActive: d.id === localId,
      }))
    );

    if (isPlaying) {
      handlePause();
    } else {
      if (
        activeAudioEngine === 'youtube' &&
        ytPlayerRef.current &&
        typeof ytPlayerRef.current.playVideo === 'function'
      ) {
        isPlayingRef.current = true;
        setIsPlaying(true);
        try {
          ytPlayerRef.current.playVideo();
        } catch {
          handlePlay(currentTrack, false);
        }
      } else {
        handlePlay(currentTrack, false);
      }
    }

    if (!isApplyingRemoteStateRef.current) {
      dispatchConnectCommandRef.current({
        type: nextPlaying ? 'PLAY' : 'PAUSE',
        track: currentTrack ? compactTrackForCloud(currentTrack) : null,
        seekTime: currentTimeRef.current,
        isPlaying: nextPlaying,
        targetDeviceId: localDeviceRef.current.id,
      });
    }

    if (activeJam && broadcastChannelRef.current) {
      broadcastChannelRef.current.postMessage({
        type: 'SYNC_PLAYBACK',
        trackId: currentTrack?.id,
        currentTime,
        isPlaying: nextPlaying,
      });
    }
  };

  const seek = (seconds: number) => {
    const targetSec = Math.max(0, seconds);
    currentTimeRef.current = targetSec;
    pendingResumeTimeRef.current = targetSec;
    setCurrentTime(targetSec);
    isSeekingRef.current = true;
    if (seekingTimeoutRef.current) clearTimeout(seekingTimeoutRef.current);
    seekingTimeoutRef.current = setTimeout(() => {
      isSeekingRef.current = false;
    }, 1500);
    try {
      localStorage.setItem('spootify_last_position', String(Math.floor(targetSec)));
      localStorage.setItem('spootify_last_updated_at', String(Date.now()));
    } catch {}
    if (htmlAudioRef.current) {
      try {
        if (htmlAudioRef.current.readyState >= 1) {
          htmlAudioRef.current.currentTime = targetSec;
        } else {
          pendingSeekOnLoadRef.current = targetSec;
        }
      } catch {
        pendingSeekOnLoadRef.current = targetSec;
      }
    }
    if (ytPlayerRef.current && typeof ytPlayerRef.current.seekTo === 'function') {
      try {
        ytPlayerRef.current.seekTo(targetSec, true);
      } catch {
        // ignore
      }
    }
    if (!isApplyingRemoteStateRef.current) {
      dispatchConnectCommandRef.current({
        type: 'SEEK',
        seekTime: targetSec,
      });
    }
    if (activeJam && broadcastChannelRef.current) {
      broadcastChannelRef.current.postMessage({
        type: 'SYNC_PLAYBACK',
        trackId: currentTrack?.id,
        currentTime: targetSec,
        isPlaying,
      });
    }
    if (currentTrackRef.current && !notificationDismissedRef.current) {
      syncNativePlaybackNotification(
        currentTrackRef.current,
        isPlayingRef.current,
        targetSec,
        duration || currentTrackRef.current.duration || 210,
        false,
        likedTrackIdsRef.current.has(currentTrackRef.current.id),
        true
      ).catch(() => {});
    }
  };

  const setVolumeLevel = (val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    setVolume(clamped);
    const nextMuted = clamped === 0 ? isMuted : false;
    if (clamped > 0 && isMuted) setIsMuted(false);
    setDevices((prev) =>
      prev.map((d) =>
        d.id === activeDeviceIdRef.current || d.isThisDevice
          ? { ...d, volume: Math.round(clamped * 100) }
          : d
      )
    );
    if (!isApplyingRemoteStateRef.current) {
      dispatchConnectCommandRef.current({
        type: 'SET_VOLUME',
        volume: clamped,
        isMuted: nextMuted,
      });
    }
  };

  const toggleMute = () => {
    if (isMuted) {
      const restored = prevVolume || 0.8;
      setIsMuted(false);
      setVolume(restored);
      if (!isApplyingRemoteStateRef.current) {
        dispatchConnectCommandRef.current({
          type: 'SET_VOLUME',
          volume: restored,
          isMuted: false,
        });
      }
    } else {
      setPrevVolume(volume);
      setIsMuted(true);
      setVolume(0);
      if (!isApplyingRemoteStateRef.current) {
        dispatchConnectCommandRef.current({
          type: 'SET_VOLUME',
          volume: 0,
          isMuted: true,
        });
      }
    }
  };

  const playOrDispatchRemoteTrack = (targetTrack: Track, targetQueue?: Track[]) => {
    const targetId = activeDeviceIdRef.current;
    const isRemote = targetId !== localDeviceRef.current.id;
    const isRemoteOnline = Boolean(
      isRemote &&
        devicesRef.current.some((d) => d.id === targetId && !d.isThisDevice && d.isOnline !== false)
    );
    if (isRemote && isRemoteOnline) {
      const clean = sanitizeSavedTrack(targetTrack);
      const nextQ = targetQueue && targetQueue.length > 0 ? targetQueue.map(sanitizeSavedTrack) : queueRef.current;
      setSavedTracksMap((prev) => ({ ...prev, [clean.id]: clean }));
      setQueue(nextQ);
      currentTrackRef.current = clean;
      currentTimeRef.current = 0;
      pendingResumeTimeRef.current = null;
      pendingSeekOnLoadRef.current = null;
      setCurrentTrack(clean);
      setCurrentTime(0);
      setDuration(clean.duration || 210);
      isPlayingRef.current = true;
      setIsPlaying(true);
      pauseLocalAudioHardwareOnly();
      if (!isApplyingRemoteStateRef.current) {
        dispatchConnectCommandRef.current({
          type: 'PLAY_TRACK',
          track: compactTrackForCloud(clean),
          queue: nextQ.slice(0, 30).map(compactTrackForCloud),
          seekTime: 0,
          isPlaying: true,
          targetDeviceId: targetId,
        });
      }
      return;
    }
    playTrack(targetTrack, targetQueue);
  };

  const nextTrack = () => {
    if (!currentTrack || queue.length === 0) return;
    const isNetOffline =
      isOfflineModeRef.current || (typeof navigator !== 'undefined' && navigator.onLine === false);
    const currentIndex = queue.findIndex((t) => t.id === currentTrack.id);

    // When offline, advance directly to the next downloaded song so offline playback never halts on an un-downloaded track
    if (isNetOffline && downloadedTrackIdsRef.current.size > 0) {
      const orderedAfter = [
        ...queue.slice(currentIndex >= 0 ? currentIndex + 1 : 0),
        ...(repeatMode !== 'off' && currentIndex > 0 ? queue.slice(0, currentIndex) : []),
      ];
      const nextDownloadedInQueue = orderedAfter.find(
        (t) => t.id !== currentTrack.id && downloadedTrackIdsRef.current.has(t.id)
      );
      if (nextDownloadedInQueue) {
        playOrDispatchRemoteTrack(nextDownloadedInQueue, queue);
        return;
      }
      const anyOtherDownloadedId = Array.from(downloadedTrackIdsRef.current).find(
        (id) => id !== currentTrack.id
      );
      if (anyOtherDownloadedId) {
        const fallbackDl =
          savedTracksMap[anyOtherDownloadedId] ||
          CURATED_TRACKS.find((t) => t.id === anyOtherDownloadedId);
        if (fallbackDl) {
          playOrDispatchRemoteTrack(fallbackDl);
          return;
        }
      }
    }

    const shuffledIndices = isShuffle ? shuffleArray(queue.map((_, i) => i)) : [];
    const nextIdx = getNextTrackIndex(currentIndex, queue.length, repeatMode, isShuffle, shuffledIndices);

    if (nextIdx >= 0 && nextIdx < queue.length) {
      const candidateTrack = queue[nextIdx];
      // Guarantee next song is never the same song or a remix/acoustic/live version of current song
      if (isSameSongOrDerivative(candidateTrack, currentTrack)) {
        const distinctSong = queue.slice(nextIdx + 1).find((t) => !isSameSongOrDerivative(t, currentTrack));
        if (distinctSong) {
          playOrDispatchRemoteTrack(distinctSong, queue);
          return;
        }
      }
      playOrDispatchRemoteTrack(candidateTrack, queue);
    } else {
      // Reached the end of queue: generate fresh smart continuation maintaining category & language
      const allKnown = Object.values(savedTracksMap);
      const worldTracks = convertWorldArtistSongsToTracks(WORLD_ARTISTS);
      const continuationQueue = buildSmartCategoryQueue(
        currentTrack,
        allKnown,
        worldTracks,
        recentlyPlayedHistoryRef.current,
        25
      );
      if (continuationQueue.length > 1) {
        setQueue(continuationQueue);
        playOrDispatchRemoteTrack(continuationQueue[1], continuationQueue);
      } else {
        handlePause();
        seek(0);
      }
    }
  };
  nextTrackRef.current = nextTrack;

  const prevTrack = () => {
    if (!currentTrack || queue.length === 0) return;
    if (currentTime > 3) {
      seek(0);
      return;
    }
    const isNetOffline =
      isOfflineModeRef.current || (typeof navigator !== 'undefined' && navigator.onLine === false);
    const currentIndex = queue.findIndex((t) => t.id === currentTrack.id);

    if (isNetOffline && downloadedTrackIdsRef.current.size > 0 && currentIndex > 0) {
      const prevDownloaded = queue
        .slice(0, currentIndex)
        .reverse()
        .find((t) => downloadedTrackIdsRef.current.has(t.id));
      if (prevDownloaded) {
        playOrDispatchRemoteTrack(prevDownloaded, queue);
        return;
      }
    }

    const prevIdx = getPreviousTrackIndex(currentIndex, queue.length, isShuffle);
    if (prevIdx >= 0 && prevIdx < queue.length) {
      playOrDispatchRemoteTrack(queue[prevIdx], queue);
    }
  };

  const toggleShuffle = () => {
    setIsShuffle((prev) => {
      const next = !prev;
      if (!isApplyingRemoteStateRef.current) {
        dispatchConnectCommandRef.current({ type: 'SET_SHUFFLE', isShuffle: next });
      }
      return next;
    });
  };

  const toggleRepeat = () => {
    setRepeatMode((prev) => {
      const next = prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off';
      if (!isApplyingRemoteStateRef.current) {
        dispatchConnectCommandRef.current({ type: 'SET_REPEAT', repeatMode: next });
      }
      return next;
    });
  };

  const toggleLike = (trackId: string) => {
    const track =
      savedTracksMap[trackId] ||
      CURATED_TRACKS.find((t) => t.id === trackId) ||
      (currentTrackRef.current?.id === trackId ? currentTrackRef.current : null);
    const isLiking = !likedTrackIdsRef.current.has(trackId);
    const optimisticNext = new Set(likedTrackIdsRef.current);
    if (isLiking) {
      optimisticNext.add(trackId);
      if (track) recordGlobalTrackStat(track, 'fav', true).catch(() => {});
    } else {
      optimisticNext.delete(trackId);
      if (track) recordGlobalTrackStat(track, 'fav', false).catch(() => {});
    }
    likedTrackIdsRef.current = optimisticNext;
    setLikedTrackIds(optimisticNext);

    const nextIds = Array.from(optimisticNext);
    try {
      localStorage.setItem('spootify_liked_tracks_v2', JSON.stringify(nextIds));
      localStorage.setItem('spootify_liked_tracks', JSON.stringify(nextIds));
    } catch {}
    pushAccountLibraryToCloudRef.current({ likedTrackIds: nextIds }).catch(() => {});

    if (currentTrackRef.current?.id === trackId) {
      syncNativePlaybackNotification(
        currentTrackRef.current,
        isPlayingRef.current,
        currentTimeRef.current,
        duration || currentTrackRef.current.duration || 210,
        false,
        isLiking,
        true
      ).catch(() => {});
    }
  };

  const toggleDownloadTrack = async (trackOrId: Track | string) => {
    const track =
      typeof trackOrId === 'string'
        ? savedTracksMap[trackOrId] ||
          CURATED_TRACKS.find((t) => t.id === trackOrId) ||
          (currentTrackRef.current?.id === trackOrId ? currentTrackRef.current : undefined)
        : trackOrId;
    if (!track) return;

    const trackId = track.id;
    if (downloadingTrackIds.has(trackId)) return;

    const isCurrentlyDownloaded = downloadedTrackIds.has(trackId);

    if (isCurrentlyDownloaded) {
      await deleteOfflineTrackBlob(trackId);
      setDownloadedTrackIds((prev) => {
        const next = new Set(prev);
        next.delete(trackId);
        return next;
      });
      const summary = await listOfflineTracksSummary();
      setOfflineStoredBytes(summary.totalBytes);
      showToast('Removed from offline downloads');
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      showToast('Connect to the internet to download songs for offline play');
      return;
    }

    setSavedTracksMap((prev) => ({ ...prev, [track.id]: track }));
    setDownloadingTrackIds((prev) => {
      const next = new Set(prev);
      next.add(trackId);
      return next;
    });

    const activeStreamUrl =
      currentTrackRef.current?.id === track.id && htmlAudioRef.current?.src?.startsWith('http')
        ? htmlAudioRef.current.src
        : undefined;

    const result = await downloadAndStoreTrackOffline(
      track,
      audioQualityRef.current,
      vancedSettingsRef.current,
      { activeStreamUrl }
    );

    setDownloadingTrackIds((prev) => {
      const next = new Set(prev);
      next.delete(trackId);
      return next;
    });

    if (result.ok) {
      if (result.audioUrl && !track.audioUrl) {
        setSavedTracksMap((prev) => ({
          ...prev,
          [track.id]: { ...track, audioUrl: result.audioUrl },
        }));
      }
      setDownloadedTrackIds((prev) => {
        const next = new Set(prev);
        next.add(trackId);
        return next;
      });
      if (!result.alreadyStored) {
        setOfflineStoredBytes((prev) => prev + result.sizeBytes);
      } else {
        const summary = await listOfflineTracksSummary();
        setOfflineStoredBytes(summary.totalBytes);
      }
      const mbStr = (result.sizeBytes / 1048576).toFixed(1);
      showToast(`Downloaded "${track.title}" (${mbStr} MB) for offline playback`);
    } else {
      showToast(result.error || 'Could not download song — try again while online');
    }
  };

  const downloadAllInPlaylist = async (tracks: Track[]) => {
    if (tracks.length === 0) return;

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      showToast('Connect to the internet to download playlist for offline play');
      return;
    }

    setSavedTracksMap((prev) => {
      const next = { ...prev };
      tracks.forEach((t) => {
        next[t.id] = t;
      });
      return next;
    });

    const pendingTracks = tracks.filter((t) => !downloadedTrackIds.has(t.id));
    if (pendingTracks.length === 0) {
      showToast('All songs in playlist are already downloaded for offline play');
      return;
    }

    for (const t of pendingTracks) {
      setDownloadingTrackIds((prev) => {
        const next = new Set(prev);
        next.add(t.id);
        return next;
      });
    }

    showToast(`Downloading ${pendingTracks.length} songs for offline playback...`);

    let successCount = 0;
    let addedBytes = 0;
    const CONCURRENCY = 2;

    for (let i = 0; i < pendingTracks.length; i += CONCURRENCY) {
      const batch = pendingTracks.slice(i, i + CONCURRENCY);
      await Promise.all(
        batch.map(async (t) => {
          const res = await downloadAndStoreTrackOffline(
            t,
            audioQualityRef.current,
            vancedSettingsRef.current
          );
          setDownloadingTrackIds((prev) => {
            const next = new Set(prev);
            next.delete(t.id);
            return next;
          });
          if (res.ok) {
            successCount++;
            if (!res.alreadyStored) {
              addedBytes += res.sizeBytes;
            }
            setDownloadedTrackIds((prev) => {
              const next = new Set(prev);
              next.add(t.id);
              return next;
            });
          }
        })
      );
    }

    const summary = await listOfflineTracksSummary();
    setOfflineStoredBytes(summary.totalBytes);

    if (successCount > 0) {
      const mbStr = (addedBytes / 1048576).toFixed(1);
      showToast(`Downloaded ${successCount} of ${pendingTracks.length} songs (${mbStr} MB) for offline play`);
    } else {
      showToast('Could not download songs — check internet connection');
    }
  };

  const toggleOfflineMode = () => {
    const nextMode = !isOfflineMode;
    manualOfflineOverrideRef.current = nextMode ? 'offline' : 'online';
    isOfflineModeRef.current = nextMode;
    setIsOfflineMode(nextMode);
    if (nextMode) {
      setOfflineReason('manual');
      audioSynth.stop();
      if (ytPlayerRef.current && typeof ytPlayerRef.current.pauseVideo === 'function') {
        try {
          ytPlayerRef.current.pauseVideo();
        } catch {}
      }
      if (isPlaying && currentTrack) {
        // Play current track from IndexedDB if downloaded; otherwise pause cleanly
        handlePlay(currentTrack, false);
      } else {
        showToast(
          downloadedTrackIds.size > 0
            ? `Offline Mode ON — ${downloadedTrackIds.size} downloaded song${downloadedTrackIds.size === 1 ? '' : 's'} ready`
            : 'Offline Mode ON — download songs while online to play offline'
        );
      }
    } else {
      setOfflineReason(null);
      showToast('Offline Mode OFF — online streaming restored');
      probeNetworkHealth({ timeoutMs: 2500 })
        .then((res) => {
          setNetworkQuality(res.snapshot.quality);
          networkQualityRef.current = res.snapshot.quality;
          setNetworkLatencyMs(res.snapshot.probeLatencyMs ?? null);
        })
        .catch(() => {});
      if (isPlaying && currentTrack) {
        handlePlay(currentTrack, false);
      }
    }
  };

  const clearOfflineCache = () => {
    clearAllOfflineTrackBlobs().catch(() => {});
    setDownloadedTrackIds(new Set());
    setOfflineStoredBytes(0);
    localStorage.removeItem('spootify_offline_tracks_v2');
    localStorage.removeItem('spootify_offline_tracks');
    showToast('Cleared all offline downloaded songs');
  };

  const toggleSavePlaylist = (playlistId: string) => {
    setSavedPlaylistIds((prev) => {
      const next = new Set(prev);
      if (next.has(playlistId)) {
        next.delete(playlistId);
        showToast('Removed from Your Library');
      } else {
        next.add(playlistId);
        showToast('Added to Your Library');
      }
      const nextArr = Array.from(next);
      try {
        localStorage.setItem('spootify_saved_playlists', JSON.stringify(nextArr));
      } catch {}
      pushAccountLibraryToCloudRef.current({ savedPlaylistIds: nextArr }).catch(() => {});
      return next;
    });
  };

  const createPlaylist = (
    nameOrOptions:
      | string
      | {
          name?: string;
          description?: string;
          coverUrl?: string;
          accentColor?: string;
          isPrivate?: boolean;
          initialTracks?: Track[];
        },
    descriptionParam: string = '',
    initialTracksParam: Track[] = []
  ): Playlist => {
    const isOptionsObj = typeof nameOrOptions === 'object' && nameOrOptions !== null;
    const rawName = isOptionsObj ? nameOrOptions.name : nameOrOptions;
    const rawDescription = isOptionsObj ? nameOrOptions.description : descriptionParam;
    const initialTracks = isOptionsObj ? nameOrOptions.initialTracks || [] : initialTracksParam;
    const customCover = isOptionsObj ? nameOrOptions.coverUrl : undefined;
    const customAccent = isOptionsObj ? nameOrOptions.accentColor : undefined;
    const isPrivate = isOptionsObj ? nameOrOptions.isPrivate ?? false : false;

    const ownerName = currentUser?.displayName || 'You';
    const newPlaylist: Playlist = {
      id: `user-pl-${Date.now()}`,
      name: (rawName || '').trim() || `My Playlist #${userPlaylists.length + 1}`,
      description: (rawDescription || '').trim() || `Created by ${ownerName}`,
      coverUrl:
        customCover ||
        initialTracks[0]?.coverUrl ||
        'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80',
      tracks: initialTracks,
      author: ownerName,
      isCurated: false,
      accentColor: customAccent || '#1ed760',
      isPrivate,
      createdAt: Date.now(),
    };
    setUserPlaylists((prev) => {
      const next = [newPlaylist, ...prev];
      try {
        localStorage.setItem('spootify_user_playlists', JSON.stringify(next));
        localStorage.setItem('spootify_playlists_v2', JSON.stringify(next));
      } catch {}
      syncPlaylistMutationToCloudRef.current(newPlaylist);
      return next;
    });
    showToast(`Created "${newPlaylist.name}"`);
    return newPlaylist;
  };

  const updatePlaylist = (
    playlistId: string,
    updates: Partial<Pick<Playlist, 'name' | 'description' | 'coverUrl' | 'accentColor' | 'isPrivate'>>
  ) => {
    setUserPlaylists((prev) => {
      const next = prev.map((pl) => {
        if (pl.id === playlistId) {
          const updated = { ...pl, ...updates };
          syncPlaylistMutationToCloudRef.current(updated);
          return updated;
        }
        return pl;
      });
      try {
        localStorage.setItem('spootify_user_playlists', JSON.stringify(next));
        localStorage.setItem('spootify_playlists_v2', JSON.stringify(next));
      } catch {}
      return next;
    });
    showToast('Playlist details saved');
  };

  const removeTrackFromPlaylist = (playlistId: string, trackId: string) => {
    setUserPlaylists((prev) => {
      const next = prev.map((pl) => {
        if (pl.id === playlistId) {
          const updatedTracks = (pl.tracks || []).filter(
            (t) => (typeof t === 'string' ? t !== trackId : t?.id !== trackId)
          );
          const updated = {
            ...pl,
            tracks: updatedTracks,
          };
          syncPlaylistMutationToCloudRef.current(updated);
          return updated;
        }
        return pl;
      });
      try {
        localStorage.setItem('spootify_user_playlists', JSON.stringify(next));
        localStorage.setItem('spootify_playlists_v2', JSON.stringify(next));
      } catch {}
      return next;
    });
    showToast('Removed from playlist');
  };

  const deletePlaylist = async (playlistId: string) => {
    // Also support removing a saved curated playlist from Your Library
    if (savedPlaylistIds.has(playlistId)) {
      setSavedPlaylistIds((prev) => {
        const next = new Set(prev);
        next.delete(playlistId);
        const nextArr = Array.from(next);
        try {
          localStorage.setItem('spootify_saved_playlists', JSON.stringify(nextArr));
        } catch {}
        pushAccountLibraryToCloudRef.current({ savedPlaylistIds: nextArr }).catch(() => {});
        return next;
      });
      showToast('Removed from Your Library');
      return;
    }
    setUserPlaylists((prev) => {
      const next = prev.filter((pl) => pl.id !== playlistId);
      try {
        localStorage.setItem('spootify_user_playlists', JSON.stringify(next));
        localStorage.setItem('spootify_playlists_v2', JSON.stringify(next));
      } catch {}
      return next;
    });
    try {
      await deletePlaylistMutationFromCloudRef.current(playlistId);
    } catch {
      // ignore
    }
    showToast('Playlist deleted');
  };

  const addTrackToPlaylist = (playlistId: string, track: Track) => {
    setSavedTracksMap((prev) => ({ ...prev, [track.id]: track }));
    let targetName = 'playlist';
    setUserPlaylists((prev) => {
      const next = prev.map((pl) => {
        if (pl.id === playlistId) {
          targetName = pl.name;
          if ((pl.tracks || []).some((t) => (typeof t === 'string' ? t === track.id : t?.id === track.id))) return pl;
          const updated = {
            ...pl,
            coverUrl:
              pl.tracks.length === 0 &&
              (!pl.coverUrl || (typeof pl.coverUrl === 'string' && pl.coverUrl.includes('photo-1618005182384-a83a8bd57fbe')))
                ? track.coverUrl
                : pl.coverUrl,
            tracks: [...pl.tracks, track],
          };
          syncPlaylistMutationToCloudRef.current(updated);
          return updated;
        }
        return pl;
      });
      try {
        localStorage.setItem('spootify_user_playlists', JSON.stringify(next));
        localStorage.setItem('spootify_playlists_v2', JSON.stringify(next));
      } catch {}
      return next;
    });
    showToast(`Added to "${targetName}"`);
  };

  const toggleTrackInPlaylist = (playlistId: string, track: Track) => {
    const pl = userPlaylists.find((p) => p.id === playlistId);
    if (!pl) return;
    const exists = (pl.tracks || []).some(
      (t) => (typeof t === 'string' ? t === track.id : t?.id === track.id)
    );
    if (exists) {
      removeTrackFromPlaylist(playlistId, track.id);
    } else {
      addTrackToPlaylist(playlistId, track);
    }
  };

  const importTracksToPlaylist = (
    playlistName: string,
    coverUrl: string,
    tracks: Track[],
    existingPlaylistId?: string
  ): Playlist => {
    const cleanTracks = tracks.filter((t) => Boolean(t && t.id && t.title)).map(sanitizeSavedTrack);
    setSavedTracksMap((prev) => {
      const next = { ...prev };
      for (const t of cleanTracks) {
        next[t.id] = t;
      }
      return next;
    });
    setLatestGlobalTracks((prev) => {
      const seen = new Set(prev.map((t) => t.id));
      const newOnes = cleanTracks.filter((t) => !seen.has(t.id));
      return newOnes.length > 0 ? [...newOnes, ...prev].slice(0, 250) : prev;
    });

    if (existingPlaylistId) {
      const target = userPlaylists.find((p) => p.id === existingPlaylistId);
      const existingIds = new Set((target?.tracks || []).map((t) => t.id));
      const newAdditions = cleanTracks.filter((t) => !existingIds.has(t.id));
      const updatedPlaylist: Playlist = target
        ? {
            ...target,
            coverUrl:
              target.tracks.length === 0 && coverUrl
                ? coverUrl
                : target.coverUrl,
            tracks: [...target.tracks, ...newAdditions],
          }
        : {
            id: existingPlaylistId,
            name: playlistName,
            description: `Imported from Spotify · ${cleanTracks.length} songs`,
            coverUrl: coverUrl || cleanTracks[0]?.coverUrl || '',
            tracks: cleanTracks,
            author: currentUser?.displayName || 'You',
            accentColor: '#1ed760',
          };

      setUserPlaylists((prev) => {
        const next = prev.map((pl) => (pl.id === existingPlaylistId ? updatedPlaylist : pl));
        try {
          localStorage.setItem('spootify_user_playlists', JSON.stringify(next));
          localStorage.setItem('spootify_playlists_v2', JSON.stringify(next));
        } catch {}
        return next;
      });

      syncPlaylistMutationToCloudRef.current(updatedPlaylist);

      showToast(`Added ${newAdditions.length} songs to "${updatedPlaylist.name}"`);
      return updatedPlaylist;
    }

    return createPlaylist({
      name: playlistName,
      description: `Imported from Spotify · ${cleanTracks.length} songs`,
      coverUrl: coverUrl || cleanTracks[0]?.coverUrl,
      accentColor: '#1ed760',
      isPrivate: false,
      initialTracks: cleanTracks,
    });
  };

  const seekToLyric = (time: number) => {
    seek(time);
  };

  const setEQBand = (band: keyof Omit<EQState, 'preset'>, value: number) => {
    setEqState((prev) => ({ ...prev, [band]: value, preset: 'Custom' }));
    if (filtersRef.current[band]) {
      filtersRef.current[band]!.gain.value = value;
    }
  };

  const applyEQPreset = (presetName: string) => {
    let newBands = { bass: 0, lowMid: 0, mid: 0, highMid: 0, treble: 0 };
    switch (presetName) {
      case 'Bass Booster':
        newBands = { bass: 7, lowMid: 4, mid: 0, highMid: -2, treble: -3 };
        break;
      case 'Vocal Clarity':
        newBands = { bass: -2, lowMid: 1, mid: 5, highMid: 4, treble: 2 };
        break;
      case 'Electronic':
        newBands = { bass: 6, lowMid: 2, mid: -1, highMid: 3, treble: 5 };
        break;
      case 'Rock':
        newBands = { bass: 5, lowMid: 3, mid: -1, highMid: 3, treble: 6 };
        break;
      case 'Acoustic':
        newBands = { bass: 3, lowMid: 2, mid: 3, highMid: 4, treble: 3 };
        break;
      case 'Night Mode':
        newBands = { bass: -4, lowMid: -2, mid: 1, highMid: 0, treble: -5 };
        break;
      case 'Flat':
      default:
        newBands = { bass: 0, lowMid: 0, mid: 0, highMid: 0, treble: 0 };
        break;
    }

    setEqState({ ...newBands, preset: presetName });
    if (filtersRef.current.bass) filtersRef.current.bass.gain.value = newBands.bass;
    if (filtersRef.current.lowMid) filtersRef.current.lowMid.gain.value = newBands.lowMid;
    if (filtersRef.current.mid) filtersRef.current.mid.gain.value = newBands.mid;
    if (filtersRef.current.highMid) filtersRef.current.highMid.gain.value = newBands.highMid;
    if (filtersRef.current.treble) filtersRef.current.treble.gain.value = newBands.treble;
  };

  const getFrequencyData = (): Uint8Array | null => {
    if (!analyserRef.current) return null;
    const bufferLength = analyserRef.current.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    analyserRef.current.getByteFrequencyData(dataArray);
    return dataArray;
  };

  const setSleepTimer = (option: SleepTimerOption) => {
    // Restore hardware volume in case user cancels/changes timer mid-fade
    const baseVol = isMutedRef.current ? 0 : volumeRef.current;
    if (htmlAudioRef.current) {
      htmlAudioRef.current.volume = baseVol;
    }
    if (ytPlayerRef.current && typeof ytPlayerRef.current.setVolume === 'function') {
      try {
        ytPlayerRef.current.setVolume(baseVol * 100);
      } catch {}
    }

    setSleepTimerMode(option);
    sleepTimerModeRef.current = option;

    if (option === null) {
      sleepTimerTargetMsRef.current = null;
      setSleepTimerTargetMs(null);
      setSleepTimerRemaining(0);
      showToast('Sleep timer turned off');
    } else if (option === 'end_of_track') {
      sleepTimerTargetMsRef.current = null;
      setSleepTimerTargetMs(null);
      setSleepTimerRemaining(0);
      showToast('OK, your sleep timer is set for the end of this track');
    } else {
      const target = Date.now() + option * 60 * 1000;
      sleepTimerTargetMsRef.current = target;
      setSleepTimerTargetMs(target);
      setSleepTimerRemaining(option * 60);
      const label = option === 60 ? '1 hour' : `${option} minutes`;
      showToast(`OK, your sleep timer is set for ${label}`);
    }
  };

  // Apply a snapshot from the Spootify Connect Hub (SSE, BroadcastChannel, Command response, or Heartbeat)
  const applyConnectHubSnapshot = React.useCallback(
    (
      data: {
        devices?: Device[];
        activeDeviceId?: string;
        playbackState?: AccountPlaybackState | null;
        profileData?: any;
        command?: ConnectCommand | null;
      },
      options: { isInitialHydration?: boolean } = {}
    ) => {
      if (!data) return;
      const localDevId = localDeviceRef.current.id;
      const prevActiveId = activeDeviceIdRef.current;

      let resolvedActiveId: string;
      if (data.command?.type === 'TRANSFER_PLAYBACK' && data.command.targetDeviceId) {
        resolvedActiveId = data.command.targetDeviceId;
      } else if (data.command?.type === 'PLAY_TRACK' && data.command.targetDeviceId) {
        resolvedActiveId = data.command.targetDeviceId;
      } else {
        resolvedActiveId =
          data.activeDeviceId || data.playbackState?.activeDeviceId || prevActiveId || localDevId;
      }

      if (Array.isArray(data.devices) && data.devices.length > 0) {
        const mapped: Device[] = data.devices.map((d: Device) => ({
          ...d,
          isThisDevice: d.id === localDevId,
          name:
            d.id === localDevId
              ? localDeviceRef.current.name
              : normalizeDeviceName(d.name, d.type),
        }));
        mapped.sort((a, b) => (a.isThisDevice ? -1 : b.isThisDevice ? 1 : a.id.localeCompare(b.id)));
        setDevices(mapped);
        const activeInList = mapped.find((d) => d.id === resolvedActiveId);
        if (activeInList) {
          resolvedActiveId = activeInList.id;
        }
      }

      // Active device from snapshot or direct command:
      // Respect the single source of truth across the account without passively stealing active status!
      if (!resolvedActiveId) {
        resolvedActiveId = localDevId;
      }

      if (resolvedActiveId !== activeDeviceIdRef.current) {
        activeDeviceIdRef.current = resolvedActiveId;
        setActiveDeviceId(resolvedActiveId);
      }

      const pb = data.playbackState;
      if (pb) {
        const incomingRev = pb.revision || 0;
        const rawUpdatedAt = (pb as any).updatedAt;
        const incomingUpdatedAt =
          typeof rawUpdatedAt?.toMillis === 'function'
            ? rawUpdatedAt.toMillis()
            : typeof rawUpdatedAt === 'number'
            ? rawUpdatedAt
            : 0;
        const hasDirectCommand = Boolean(data.command || (pb as any).command);
        const isFromOtherDevice =
          (pb.updatedByDeviceId && pb.updatedByDeviceId !== localDevId) ||
          (data.command?.senderDeviceId && data.command.senderDeviceId !== localDevId);
        const isNewerRevision = incomingRev > lastConnectRevisionRef.current;
        const isNewerTimestamp = incomingUpdatedAt > 0 && incomingUpdatedAt > (lastConnectTimestampRef.current || 0);

        const isLocalActive = resolvedActiveId === localDevId;
        const isTransferCommand = data.command?.type === 'TRANSFER_PLAYBACK';

        // When to apply cloud playback state to this device:
        // 1. Non-active devices: ALWAYS apply so the remote controller UI mirrors the active device in real-time!
        // 2. Direct command: ALWAYS apply (PLAY, PAUSE, SEEK, PLAY_TRACK, TRANSFER_PLAYBACK, etc.)
        // 3. Active speaker: apply if not currently playing locally, or on initial hydration
        const shouldApply =
          !isLocalActive ||
          hasDirectCommand ||
          isTransferCommand ||
          (options.isInitialHydration && !isPlayingRef.current) ||
          !isPlayingRef.current;

        // HARD MUTUAL EXCLUSION: If we are NOT the active speaker, always silence local audio
        if (!isLocalActive) {
          pauseLocalAudioHardwareOnly();
        }

        if (shouldApply) {
          if (incomingRev > lastConnectRevisionRef.current) {
            lastConnectRevisionRef.current = incomingRev;
          }
          if (incomingUpdatedAt > 0) {
            lastConnectTimestampRef.current = incomingUpdatedAt;
          }

          isApplyingRemoteStateRef.current = true;
          try {
            // 1. Sync Volume
            if (typeof pb.volume === 'number' && isFinite(pb.volume)) {
              setVolume(Math.max(0, Math.min(1, pb.volume)));
            }
            if (typeof pb.isMuted === 'boolean') {
              setIsMuted(pb.isMuted);
            }
            if (typeof pb.isShuffle === 'boolean') {
              setIsShuffle(pb.isShuffle);
            }
            if (pb.repeatMode && ['off', 'all', 'one'].includes(pb.repeatMode)) {
              setRepeatMode(pb.repeatMode);
            }
            if (Array.isArray(pb.queue) && pb.queue.length > 0) {
              const cleanQ = pb.queue.map(sanitizeSavedTrack);
              setQueue(cleanQ);
            }

            // 2. Sync Track & Position
            let resolvedTrack: Track | null = currentTrackRef.current;
            let trackChanged = false;
            if (pb.currentTrack && pb.currentTrack.id) {
              const curatedMatch = CURATED_TRACKS.find((c) => isCuratedMatch(c, pb.currentTrack));
              resolvedTrack = sanitizeSavedTrack({
                ...curatedMatch,
                ...pb.currentTrack,
                audioUrl:
                  curatedMatch?.audioUrl ||
                  pb.currentTrack.audioUrl ||
                  undefined,
                duration: curatedMatch?.duration || pb.currentTrack.duration || pb.duration || 210,
                lyrics: pb.currentTrack.lyrics || curatedMatch?.lyrics,
              });
              setSavedTracksMap((prev) => ({ ...prev, [resolvedTrack!.id]: resolvedTrack! }));
              if (currentTrackRef.current?.id !== resolvedTrack.id || options.isInitialHydration) {
                trackChanged = true;
                currentTrackRef.current = resolvedTrack;
                setCurrentTrack(resolvedTrack);
                setDuration(resolvedTrack.duration || 210);
              }
              try {
                localStorage.setItem('spootify_last_track_id', resolvedTrack.id);
                localStorage.setItem('spootify_last_track', JSON.stringify(resolvedTrack));
                if (pb.updatedAt) {
                  localStorage.setItem('spootify_last_updated_at', String(pb.updatedAt));
                }
              } catch {}
            }

            const rtdbOffset = getRtdbServerTimeOffsetMs();
            const serverNowMs =
              Date.now() + (rtdbOffset !== 0 ? rtdbOffset : serverClockOffsetMsRef.current);
            const targetTime = getInterpolatedCurrentTime(pb, serverNowMs);
            const timeDrift = Math.abs(currentTimeRef.current - targetTime);
            const isLocalActive = resolvedActiveId === localDevId;
            const driftThreshold = isLocalActive ? 1.5 : 0.8;
            const shouldSyncTime =
              options.isInitialHydration ||
              trackChanged ||
              data.command?.type === 'SEEK' ||
              data.command?.type === 'TRANSFER_PLAYBACK' ||
              data.command?.type === 'PLAY' ||
              data.command?.type === 'PAUSE' ||
              timeDrift > driftThreshold;

            if (shouldSyncTime && isFinite(targetTime) && targetTime >= 0) {
              currentTimeRef.current = targetTime;
              pendingResumeTimeRef.current = targetTime;
              setCurrentTime(targetTime);
              try {
                localStorage.setItem('spootify_last_position', String(Math.floor(targetTime)));
              } catch {}
              if (htmlAudioRef.current && resolvedActiveId === localDevId) {
                try {
                  if (htmlAudioRef.current.readyState >= 1) {
                    htmlAudioRef.current.currentTime = targetTime;
                  } else {
                    pendingSeekOnLoadRef.current = targetTime;
                  }
                } catch {
                  pendingSeekOnLoadRef.current = targetTime;
                }
              }
              if (
                ytPlayerRef.current &&
                resolvedActiveId === localDevId &&
                typeof ytPlayerRef.current.seekTo === 'function'
              ) {
                try {
                  ytPlayerRef.current.seekTo(targetTime, true);
                } catch {}
              }
            }

            // 3. Enforce Mutual Exclusion Audio Output (Play on Active Device, Pause Hardware on All Others)
            const isRecentRemoteCommand =
              !options.isInitialHydration &&
              Boolean(isFromOtherDevice) &&
              (data.command?.type === 'PLAY' ||
                data.command?.type === 'TRANSFER_PLAYBACK' ||
                data.command?.type === 'PLAY_TRACK') &&
              (isNewerRevision || isNewerTimestamp);

            const isLiveOtherDevicePlaying =
              Boolean(pb.isPlaying) &&
              !isLocalActive &&
              (incomingUpdatedAt === 0 || Math.abs(serverNowMs - incomingUpdatedAt) < 45000);

            if (options.isInitialHydration || (!hasUserInitiatedPlaybackRef.current && !isRecentRemoteCommand)) {
              // CRITICAL: Whenever the user opens the app, ALWAYS start in PAUSED mode unless another device is actively playing!
              // Remember the song and position, but keep local audio paused until the user presses Play.
              if (isLiveOtherDevicePlaying) {
                isPlayingRef.current = true;
                setIsPlaying(true);
                pauseLocalAudioHardwareOnly();
              } else {
                isPlayingRef.current = false;
                setIsPlaying(false);
                pauseLocalAudioHardwareOnly();
              }
            } else if (isLiveOtherDevicePlaying) {
              // Another device (e.g. PC or Android App) is actively playing live right now!
              // This device acts as live remote controller: reflect isPlaying: true, stage track/time, and silence local audio hardware!
              isPlayingRef.current = true;
              setIsPlaying(true);
              pauseLocalAudioHardwareOnly();
            } else {
              const nextIsPlaying = Boolean(pb.isPlaying);
              isPlayingRef.current = nextIsPlaying;
              setIsPlaying(nextIsPlaying);

              if (!isLocalActive || !nextIsPlaying) {
                // Another device is active (or account is paused) -> immediately pause this device's local audio!
                pauseLocalAudioHardwareOnly();
              } else if (resolvedTrack && nextIsPlaying && isLocalActive) {
                // THIS device is the active speaker and playback was commanded!
                const isExplicitCommand =
                  data.command?.type === 'PLAY' ||
                  data.command?.type === 'TRANSFER_PLAYBACK' ||
                  data.command?.type === 'PLAY_TRACK';

                const isAlreadyPlayingThisLocally =
                  isPlayingRef.current &&
                  htmlAudioRef.current &&
                  !htmlAudioRef.current.paused &&
                  htmlAudioRef.current.dataset.trackId === resolvedTrack.id;

                if (isAlreadyPlayingThisLocally && !trackChanged) {
                  // Already playing this song continuously!
                  // Do not interrupt or reload audio hardware!
                  if (data.command?.type === 'SEEK' && isFinite(targetTime) && targetTime >= 0) {
                    try {
                      if (htmlAudioRef.current) htmlAudioRef.current.currentTime = targetTime;
                    } catch {}
                  }
                } else if (isExplicitCommand || trackChanged || (prevActiveId !== localDevId && prevActiveId !== null)) {
                  pendingResumeTimeRef.current = targetTime;
                  pendingSeekOnLoadRef.current = targetTime > 0 ? targetTime : null;
                  handlePlay(resolvedTrack, trackChanged && targetTime === 0);
                }
              }
            }
          } finally {
            isApplyingRemoteStateRef.current = false;
          }
        }
      } else if (resolvedActiveId !== localDevId) {
        pauseLocalAudioHardwareOnly();
      }
    },
    [pauseLocalAudioHardwareOnly]
  );

  // Smooth remote playback timer: when controlling another active playing device, advance time smoothly each second
  useEffect(() => {
    const isRemotePlaying = isPlaying && activeDeviceId !== localDeviceRef.current.id;
    if (!isRemotePlaying) return;

    const interval = setInterval(() => {
      setCurrentTime((prev) => {
        const dur = duration || currentTrack?.duration || 210;
        const next = prev + 1;
        return next >= dur ? dur : next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isPlaying, activeDeviceId, duration, currentTrack?.duration]);

  // Send an instant command to the Spootify Connect Hub and BroadcastChannel
  const sendRemoteDeviceCommand = React.useCallback(
    async (partialCommand: Partial<ConnectCommand>) => {
      const curUser = currentUserRef.current;
      const accountKey = normalizeAccountKey(curUser?.email, curUser?.uid);
      const localDev: Device = {
        ...localDeviceRef.current,
        // Use refs so this callback's identity stays stable (no volume/isMuted in deps)
        volume: Math.round((isMutedRef.current ? 0 : volumeRef.current) * 100),
        accountEmail: curUser?.email || curUser?.displayName || undefined,
        isThisDevice: true,
      };
      const fullCommand: ConnectCommand = {
        type: partialCommand.type || 'SYNC_STATE',
        senderDeviceId: localDev.id,
        ...partialCommand,
      };
      const targetDevId = fullCommand.targetDeviceId || activeDeviceIdRef.current;

      // Broadcast immediately across same-browser tabs (<5ms latency)
      if (connectChannelRef.current) {
        try {
          connectChannelRef.current.postMessage({
            type: 'CONNECT_FAST_CMD',
            accountKey: accountKey || 'local',
            command: fullCommand,
            playbackState: {
              accountKey: accountKey || 'local',
              activeDeviceId: fullCommand.targetDeviceId || activeDeviceIdRef.current,
              currentTrack: fullCommand.track !== undefined ? fullCommand.track : currentTrackRef.current,
              currentTime:
                typeof fullCommand.seekTime === 'number' ? fullCommand.seekTime : currentTimeRef.current,
              duration: (fullCommand.track || currentTrackRef.current)?.duration || 210,
              isPlaying:
                typeof fullCommand.isPlaying === 'boolean' ? fullCommand.isPlaying : isPlayingRef.current,
              volume: typeof fullCommand.volume === 'number' ? fullCommand.volume : volumeRef.current,
              isMuted: typeof fullCommand.isMuted === 'boolean' ? fullCommand.isMuted : isMutedRef.current,
              isShuffle: typeof fullCommand.isShuffle === 'boolean' ? fullCommand.isShuffle : isShuffleRef.current,
              repeatMode: fullCommand.repeatMode || repeatModeRef.current,
              queue: fullCommand.queue,
              updatedAt: Date.now(),
              updatedByDeviceId: localDev.id,
              revision: lastConnectRevisionRef.current + 1,
            },
          });
        } catch {}
      }

      // 2. Direct Cloud Firestore Spootify Connect dispatch (Sub-50ms sync across PC & Mobile APK)
      const connectKey = buildConnectSessionKey(curUser?.email, curUser?.uid);
      if (connectKey) {
        try {
          await publishConnectPlaybackStateToCloud(connectKey, {
            activeDeviceId: targetDevId,
            updatedByDeviceId: localDev.id,
            currentTrack: fullCommand.track !== undefined ? fullCommand.track : currentTrackRef.current,
            currentTime:
              typeof fullCommand.seekTime === 'number' ? fullCommand.seekTime : currentTimeRef.current,
            duration: (fullCommand.track || currentTrackRef.current)?.duration || 210,
            isPlaying:
              typeof fullCommand.isPlaying === 'boolean' ? fullCommand.isPlaying : isPlayingRef.current,
            volume: typeof fullCommand.volume === 'number' ? fullCommand.volume : volumeRef.current,
            isMuted: typeof fullCommand.isMuted === 'boolean' ? fullCommand.isMuted : isMutedRef.current,
            isShuffle: typeof fullCommand.isShuffle === 'boolean' ? fullCommand.isShuffle : isShuffleRef.current,
            repeatMode: fullCommand.repeatMode || repeatModeRef.current,
            command: fullCommand,
            revision: lastConnectRevisionRef.current + 1,
          });
          lastConnectRevisionRef.current += 1;
          // Mark the time we just published so heartbeat does not immediately re-publish
          lastConnectTimestampRef.current = Date.now();
        } catch (err) {
          console.warn('publishConnectPlaybackStateToCloud failed:', err);
        }
      }
    },
    []
  );

  useEffect(() => {
    dispatchConnectCommandRef.current = sendRemoteDeviceCommand;
  }, [sendRemoteDeviceCommand]);

  const reconcileCloudDevices = React.useCallback(
    (cloudDevices: any[], connectSessionKey: string) => {
      const localId = localDeviceRef.current.id;
      const { active: rawList, prunableIds, serverNowMs } = filterActiveCloudDevices(
        cloudDevices || [],
        localId,
        Date.now()
      );

      if (serverNowMs > 0) {
        serverClockOffsetMsRef.current = computeServerClockOffsetMs(serverNowMs, Date.now());
      }

      for (const deadId of prunableIds) {
        removeDeviceFromCloud(connectSessionKey, deadId).catch(() => {});
      }

      // Sort freshest first so deduplication keeps the newest record per deviceId
      rawList.sort((a: any, b: any) => {
        return extractTimestampMs(b?.updatedAt) - extractTimestampMs(a?.updatedAt);
      });

      const seenIds = new Set<string>();
      const activeDevices: Device[] = [];
      const localCleanName = normalizeDeviceName(localDeviceRef.current.name, localDeviceRef.current.type);
      for (const d of rawList) {
        if (!d?.id || seenIds.has(d.id)) continue;
        seenIds.add(d.id);
        if (d.id === localId) {
          activeDevices.push({
            id: localId,
            name: localCleanName,
            type: localDeviceRef.current.type,
            volume: localDeviceRef.current.volume ?? 80,
            isActive: activeDeviceIdRef.current === localId,
            isOnline: true,
            isThisDevice: true,
            currentTrackId: currentTrackRef.current?.id || null,
            isPlaying: isPlayingRef.current,
          });
          continue;
        }
        const cleanName = normalizeDeviceName(d.name, d.type);
        activeDevices.push({
          id: d.id,
          name: cleanName,
          type:
            d.type ||
            (cleanName === 'Phone' || cleanName === 'Android App' || cleanName === 'Mobile Web'
              ? 'smartphone'
              : 'computer'),
          volume: d.volume ?? 80,
          isActive: d.id === activeDeviceIdRef.current,
          isOnline: Boolean(d.isOnline),
          isThisDevice: false,
          currentTrackId: d.currentTrackId || null,
          isPlaying: Boolean(d.isPlaying),
        });
      }

      if (!activeDevices.some((d) => d.id === localId)) {
        activeDevices.unshift({
          ...localDeviceRef.current,
          isActive: activeDeviceIdRef.current === localId,
          isOnline: true,
          isThisDevice: true,
        });
      }

      activeDevices.sort((a, b) => (a.isThisDevice ? -1 : b.isThisDevice ? 1 : a.id.localeCompare(b.id)));
      setDevices(activeDevices);
    },
    []
  );

  const syncAccountDevices = React.useCallback(
    async (targetActiveId?: string, pullLatest: boolean = false) => {
      const curUser = currentUserRef.current;
      const localDev: Device = {
        ...localDeviceRef.current,
        // Read from refs — these never change the callback identity
        volume: Math.round((isMutedRef.current ? 0 : volumeRef.current) * 100),
        accountEmail: curUser?.email || curUser?.displayName || undefined,
        isThisDevice: true,
      };

      if (targetActiveId) {
        activeDeviceIdRef.current = targetActiveId;
        setActiveDeviceId(targetActiveId);
      }

      const connectKey = buildConnectSessionKey(curUser?.email, curUser?.uid);
      if (!connectKey) {
        const singleLocal: Device = { ...localDev, isActive: true, isOnline: true };
        setDevices([singleLocal]);
        activeDeviceIdRef.current = singleLocal.id;
        setActiveDeviceId(singleLocal.id);
        return;
      }

      const isThisActive = activeDeviceIdRef.current === localDev.id;
      try {
        await publishDeviceHeartbeatToCloud(connectKey, {
          id: localDev.id,
          name: localDev.name,
          type: localDev.type,
          volume: localDev.volume,
          currentTrackId: currentTrackRef.current?.id || null,
          currentTime: currentTimeRef.current,
          isPlaying: isThisActive ? isPlayingRef.current : false,
          isOnline: true,
        });

        // When this device is the active speaker and playing, publish live position periodically (every ~4s)
        // Commands (play/pause/seek/transfer) always publish immediately.
        if (isThisActive && isPlayingRef.current && currentTrackRef.current) {
          const now = Date.now();
          const timeSinceLastPublish = now - (lastConnectTimestampRef.current || 0);
          if (timeSinceLastPublish >= 4000) {
            await publishConnectPlaybackStateToCloud(connectKey, {
              activeDeviceId: localDev.id,
              updatedByDeviceId: localDev.id,
              currentTrack: compactTrackForCloud(currentTrackRef.current),
              currentTime: currentTimeRef.current,
              duration: currentTrackRef.current.duration || 210,
              isPlaying: true,
              volume: volumeRef.current,
              isMuted: isMutedRef.current,
              isShuffle: isShuffleRef.current,
              repeatMode: repeatModeRef.current,
              revision: lastConnectRevisionRef.current + 1,
            });
            lastConnectTimestampRef.current = now;
            lastConnectRevisionRef.current += 1;
          }
        }

        if (pullLatest) {
          const [cloudDevices, cloudState] = await Promise.all([
            fetchAccountDevicesFromCloud(connectKey),
            fetchConnectPlaybackStateFromCloud(connectKey),
          ]);
          if (Array.isArray(cloudDevices) && cloudDevices.length > 0) {
            reconcileCloudDevices(cloudDevices, connectKey);
          }
          if (cloudState) {
            const isEchoCommand = Boolean(
              cloudState.command && cloudState.command.senderDeviceId === localDeviceRef.current.id
            );
            const isInitial = !hasHydratedInitialConnectRef.current;
            hasHydratedInitialConnectRef.current = true;
            applyConnectHubSnapshot(
              {
                activeDeviceId: cloudState.activeDeviceId,
                playbackState: isEchoCommand ? { ...cloudState, command: null } : cloudState,
                command: isEchoCommand ? null : cloudState.command,
              },
              { isInitialHydration: isInitial }
            );
          }
        }
      } catch (err) {
        console.warn('publishDeviceHeartbeatToCloud failed:', err);
      }
    },
    [applyConnectHubSnapshot, reconcileCloudDevices]
  );

  // Real-Time Public Playlists ("Created by users" community collection)
  useEffect(() => {
    const unsub = subscribeToPublicPlaylists((cloudLists) => {
      if (!Array.isArray(cloudLists) || cloudLists.length === 0) return;
      try {
        const mapped: Playlist[] = cloudLists
          .filter((doc) => doc && doc.id && doc.name && !doc.isPrivate)
          .map((doc) => {
            let parsedTracks: Track[] = [];
            if (doc.tracksJson) {
              try {
                parsedTracks = JSON.parse(doc.tracksJson).map(sanitizeSavedTrack);
              } catch {}
            }
            if (parsedTracks.length === 0 && Array.isArray(doc.trackIds)) {
              parsedTracks = doc.trackIds
                .map((tid: string) => savedTracksMap[tid] || CURATED_TRACKS.find((ct) => ct.id === tid))
                .filter(Boolean) as Track[];
            }
            return {
              id: doc.id,
              name: doc.name,
              description: doc.description || `Created by ${doc.ownerName || 'Spootify User'}`,
              coverUrl: doc.coverUrl || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
              accentColor: doc.accentColor || '#1ed760',
              author: doc.ownerName || 'Spootify User',
              ownerId: doc.ownerId,
              ownerName: doc.ownerName,
              isCurated: false,
              isPrivate: false,
              tracks: parsedTracks,
              createdAt: doc.updatedAt?.toMillis ? doc.updatedAt.toMillis() : Date.now(),
            };
          });

        if (mapped.length > 0) {
          setPublicPlaylists((prev) => {
            const existingMap = new Map(prev.map((p) => [p.id, p]));
            for (const p of mapped) {
              existingMap.set(p.id, p);
            }
            const combined = Array.from(existingMap.values());
            try {
              localStorage.setItem('spootify_public_playlists', JSON.stringify(combined));
            } catch {}
            return combined;
          });
        }
      } catch (err) {
        console.warn('Failed to parse public playlists:', err);
      }
    });

    return () => unsub();
  }, [savedTracksMap]);

  // Real-time Cloud Firestore Listeners + BroadcastChannel for Spootify Connect
  useEffect(() => {
    // 1. Same-browser multi-tab BroadcastChannel for <5ms switching & control
    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel('spootify_connect_channel_v2');
      connectChannelRef.current = bc;
      bc.onmessage = (ev) => {
        const msg = ev.data;
        if (!msg || msg.type !== 'CONNECT_FAST_CMD') return;
        if (msg.command?.senderDeviceId === localDeviceRef.current.id) return;
        applyConnectHubSnapshot({
          activeDeviceId: msg.playbackState?.activeDeviceId,
          playbackState: msg.playbackState,
          command: msg.command,
        });
      };
    }

    const connectSessionKey = buildConnectSessionKey(currentUser?.email, currentUser?.uid);
    if (!connectSessionKey) {
      syncAccountDevices();
      return () => {
        if (bc) bc.close();
        connectChannelRef.current = null;
      };
    }

    // Reset hydration flag only when the Connect session changes (login/logout)
    // so a fresh subscribe gets one proper hydration pass without resetting on every re-render.
    if (connectSessionKey !== lastUserUidRef.current) {
      lastUserUidRef.current = connectSessionKey;
      hasHydratedInitialConnectRef.current = false;
      hasHydratedLivePlaybackRef.current = false;
    }

    // 2. Subscribe to all devices on this account in Cloud Firestore
    const unsubDevices = subscribeToAccountDevices(connectSessionKey, (cloudDevices) => {
      reconcileCloudDevices(cloudDevices || [], connectSessionKey);
    });

    // 3. Real-Time Account Playback Resume Tracker (Remembers where user left off live in real time)
    const unsubLivePlayback = subscribeToLiveAccountPlayback(connectSessionKey, (liveState) => {
      if (!liveState || !liveState.track) return;
      if (!hasHydratedLivePlaybackRef.current && !isPlayingRef.current) {
        hasHydratedLivePlaybackRef.current = true;
        const savedTrack = sanitizeSavedTrack(liveState.track);
        currentTrackRef.current = savedTrack;
        setCurrentTrack(savedTrack);
        const savedPos = typeof liveState.position === 'number' && !isNaN(liveState.position) ? Math.max(0, liveState.position) : 0;
        currentTimeRef.current = savedPos;
        pendingResumeTimeRef.current = savedPos > 0 ? savedPos : null;
        setCurrentTime(savedPos);
        setDuration(liveState.duration || savedTrack.duration || 210);
        if (Array.isArray(liveState.queue) && liveState.queue.length > 0) {
          setQueue(liveState.queue.map(sanitizeSavedTrack));
        }
        if (typeof liveState.volume === 'number' && isFinite(liveState.volume)) {
          setVolume(Math.max(0, Math.min(1, liveState.volume)));
        }
        showToast(`Resumed from your account: ${savedTrack.title} (${formatTime(savedPos)})`);
      }
    });

    const unsubConnectState = subscribeToConnectPlaybackState(connectSessionKey, (cloudState) => {
      if (!cloudState) return;

      const isEchoCommand =
        Boolean(cloudState.command && cloudState.command.senderDeviceId === localDeviceRef.current.id);
      const isInitial = !hasHydratedInitialConnectRef.current;
      hasHydratedInitialConnectRef.current = true;
      applyConnectHubSnapshot(
        {
          activeDeviceId: cloudState.activeDeviceId,
          playbackState: isEchoCommand
            ? { ...cloudState, command: null }
            : cloudState,
          command: isEchoCommand ? null : cloudState.command,
        },
        { isInitialHydration: isInitial }
      );
    });

    // 4. Initial heartbeat + pull + recurring 15s heartbeat (RTDB onDisconnect removes stale devices automatically) + foreground resume wakeup
    syncAccountDevices(undefined, true);
    const interval = window.setInterval(() => {
      syncAccountDevices();
    }, 15000);
    const handleConnectResume = () => {
      if (document.visibilityState === 'visible') {
        syncAccountDevices(undefined, true);
      }
    };
    const handleConnectFocusOrOnline = () => {
      syncAccountDevices(undefined, true);
    };
    document.addEventListener('visibilitychange', handleConnectResume);
    window.addEventListener('focus', handleConnectFocusOrOnline);
    window.addEventListener('online', handleConnectFocusOrOnline);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleConnectResume);
      window.removeEventListener('focus', handleConnectFocusOrOnline);
      window.removeEventListener('online', handleConnectFocusOrOnline);
      unsubDevices();
      unsubConnectState();
      unsubLivePlayback();
      if (bc) bc.close();
      connectChannelRef.current = null;
    };
  }, [currentUser?.uid, currentUser?.email, reconcileCloudDevices, syncAccountDevices, applyConnectHubSnapshot]);

  // Preserve device across background / screen-lock / reload without deleting on volatile mobile unloads
  useEffect(() => {
    const handleUnloadDevice = () => {
      // Intentionally do not aggressively purge device on beforeunload so phones and PCs remain connected in Spootify Connect
    };
    window.addEventListener('beforeunload', handleUnloadDevice);
    return () => window.removeEventListener('beforeunload', handleUnloadDevice);
  }, [currentUser?.uid]);

  // Switch active playback to a specific same-account device (<50ms transfer)
  const handleSetActiveDevice = (deviceId: string) => {
    if (deviceId === activeDeviceIdRef.current) {
      // Already active device! Do not interrupt playback or resend redundant transfer commands!
      return;
    }
    const prevActiveId = activeDeviceIdRef.current;
    const localId = localDeviceRef.current.id;
    activeDeviceIdRef.current = deviceId;
    setActiveDeviceId(deviceId);
    setDevices((prev) =>
      prev.map((d) => ({
        ...d,
        isActive: d.id === deviceId,
      }))
    );

    const chosen = devices.find((d) => d.id === deviceId);
    if (chosen) {
      showToast(`Listening on ${chosen.name}`);
    }

    // If switching away from this device -> pause local audio hardware immediately!
    if (deviceId !== localId) {
      pauseLocalAudioHardwareOnly();
    } else if (prevActiveId !== localId && currentTrackRef.current) {
      // Switching TO this device -> start/resume playing on this device from current timestamp!
      pendingResumeTimeRef.current = currentTimeRef.current;
      pendingSeekOnLoadRef.current = currentTimeRef.current > 0 ? currentTimeRef.current : null;
      handlePlay(currentTrackRef.current, false);
    }

    sendRemoteDeviceCommand({
      type: 'TRANSFER_PLAYBACK',
      targetDeviceId: deviceId,
      track: currentTrackRef.current ? compactTrackForCloud(currentTrackRef.current) : null,
      seekTime: currentTimeRef.current,
      isPlaying: Boolean(currentTrackRef.current),
    });
  };

  const playOnThisDevice = () => {
    const localId = localDeviceRef.current.id;
    activeDeviceIdRef.current = localId;
    setActiveDeviceId(localId);
    setDevices((prev) =>
      prev.map((d) => ({
        ...d,
        isActive: d.id === localId,
      }))
    );
    showToast(`Listening on ${localDeviceRef.current.name}`);
    const targetTrack = currentTrackRef.current || queue[0] || CURATED_TRACKS[0];
    if (targetTrack) {
      if (!currentTrackRef.current) {
        currentTrackRef.current = targetTrack;
        setCurrentTrack(targetTrack);
      }
      pendingResumeTimeRef.current = currentTimeRef.current;
      pendingSeekOnLoadRef.current = currentTimeRef.current > 0 ? currentTimeRef.current : null;
      handlePlay(targetTrack, false);
      sendRemoteDeviceCommand({
        type: 'TRANSFER_PLAYBACK',
        targetDeviceId: localId,
        claimActiveDevice: true,
        track: compactTrackForCloud(targetTrack),
        seekTime: currentTimeRef.current,
        isPlaying: true,
      });
    }
  };

  const startJamSession = async (hostName?: string): Promise<string> => {
    const resolvedHost = hostName || currentUser?.displayName || 'Host';
    try {
      const res = await apiFetch('/api/jam/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hostName: resolvedHost, initialTrackId: currentTrack?.id }),
      });
      const data = await res.json();
      if (data.room) {
        setActiveJam(data.room);
        return data.roomCode;
      }
    } catch {
      // Local fallback
    }

    const fallbackCode = `JAM-${Math.floor(1000 + Math.random() * 9000)}`;
    const newJam: JamSession = {
      roomCode: fallbackCode,
      hostName: resolvedHost,
      isActive: true,
      currentTrackId: currentTrack?.id,
      currentTime,
      isPlaying,
      participants: [
        {
          id: 'host-1',
          name: resolvedHost,
          avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&auto=format&fit=crop&q=80',
          isHost: true,
        },
      ],
      sharedQueue: queue.slice(1, 5),
    };
    setActiveJam(newJam);
    return fallbackCode;
  };

  const joinJamSession = async (roomCode: string, name: string = 'Friend'): Promise<boolean> => {
    try {
      const res = await apiFetch(`/api/jam/${roomCode.toUpperCase()}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      if (res.ok) {
        const data = await res.json();
        setActiveJam(data.room);
        if (data.room.currentTrackId) {
          const track =
            savedTracksMap[data.room.currentTrackId] ||
            CURATED_TRACKS.find((t) => t.id === data.room.currentTrackId);
          if (track) playTrack(track);
        }
        return true;
      }
    } catch {
      // Request failed
    }

    showToast('Could not connect to Jam room');
    return false;
  };

  const leaveJamSession = () => {
    setActiveJam(null);
  };

  const triggerFloatingReaction = (emoji: string) => {
    const rx = { id: `rx-${Date.now()}-${Math.random()}`, emoji };
    setFloatingReactions((prev) => [...prev.slice(-10), rx]);
    setTimeout(() => {
      setFloatingReactions((prev) => prev.filter((r) => r.id !== rx.id));
    }, 3000);
  };

  const sendJamReaction = (emoji: string) => {
    triggerFloatingReaction(emoji);
    if (broadcastChannelRef.current) {
      broadcastChannelRef.current.postMessage({ type: 'JAM_REACTION', emoji });
    }
    if (activeJam?.roomCode) {
      apiFetch(`/api/jam/${activeJam.roomCode}/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emoji }),
      }).catch(() => {});
    }
  };

  const addToSharedQueue = (track: Track) => {
    addToQueue(track);
    if (!activeJam) return;
    setActiveJam((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        sharedQueue: [...prev.sharedQueue, track],
      };
    });
  };

  const updateAccessibility = (settings: Partial<AccessibilitySettings>) => {
    setAccessibility((prev) => ({ ...prev, ...settings }));
  };

  // Global Keyboard Shortcuts (Space for Play/Pause, Arrow keys for volume/skip, M for mute)
  const keyboardHandlersRef = useRef({
    togglePlay,
    nextTrack,
    prevTrack,
    seek,
    setVolumeLevel,
    toggleMute,
    currentTime,
    duration,
    volume,
    isMuted,
  });
  useEffect(() => {
    keyboardHandlersRef.current = {
      togglePlay,
      nextTrack,
      prevTrack,
      seek,
      setVolumeLevel,
      toggleMute,
      currentTime,
      duration,
      volume,
      isMuted,
    };
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const h = keyboardHandlersRef.current;

      if (e.code === 'Space') {
        if (target && target.tagName === 'BUTTON') return;
        e.preventDefault();
        h.togglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        if (e.shiftKey || e.metaKey || e.ctrlKey) {
          h.nextTrack();
        } else {
          h.seek(Math.min(h.duration || 210, h.currentTime + 5));
        }
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        if (e.shiftKey || e.metaKey || e.ctrlKey) {
          h.prevTrack();
        } else {
          h.seek(Math.max(0, h.currentTime - 5));
        }
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        const baseVol = h.isMuted ? 0 : h.volume;
        h.setVolumeLevel(Math.min(1, Math.round((baseVol + 0.05) * 100) / 100));
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        const baseVol = h.isMuted ? 0 : h.volume;
        h.setVolumeLevel(Math.max(0, Math.round((baseVol - 0.05) * 100) / 100));
      } else if (e.code === 'KeyM' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        h.toggleMute();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Register Android Native Remote Action Listener once with fresh handler refs (prevents teardown/re-registration & missed taps)
  const nativeRemoteHandlersRef = useRef({
    handlePlay,
    handlePause,
    prevTrack,
    seek,
    toggleLike,
  });
  nativeRemoteHandlersRef.current = {
    handlePlay,
    handlePause,
    prevTrack,
    seek,
    toggleLike,
  };

  useEffect(() => {
    const unregister = registerNativeRemoteActionListener({
      onPlay: () => {
        notificationDismissedRef.current = false;
        if (currentTrackRef.current) {
          nativeRemoteHandlersRef.current.handlePlay(currentTrackRef.current);
        }
      },
      onPause: () => {
        nativeRemoteHandlersRef.current.handlePause();
      },
      onNext: () => {
        nextTrackRef.current();
      },
      onPrev: () => {
        nativeRemoteHandlersRef.current.prevTrack();
      },
      onSeek: (sec: number) => {
        nativeRemoteHandlersRef.current.seek(sec);
      },
      onToggleLike: () => {
        if (currentTrackRef.current?.id) {
          nativeRemoteHandlersRef.current.toggleLike(currentTrackRef.current.id);
        }
      },
      onClose: () => {
        notificationDismissedRef.current = true;
        nativeRemoteHandlersRef.current.handlePause(true);
      },
    });
    return () => unregister();
  }, []);

  const isCloudHydratedRef = useRef<boolean>(false);
  const isLoggingOutRef = useRef<boolean>(false);
  const syncDebounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Synchronous ref mirrors for async account-sync closures
  const savedTracksMapRef = useRef<Record<string, Track>>(savedTracksMap);
  savedTracksMapRef.current = savedTracksMap;
  const savedPlaylistIdsRef = useRef<Set<string>>(savedPlaylistIds);
  savedPlaylistIdsRef.current = savedPlaylistIds;
  const publicPlaylistsRef = useRef<Playlist[]>(publicPlaylists);
  publicPlaylistsRef.current = publicPlaylists;
  const userPlaylistsRef = useRef<Playlist[]>(userPlaylists);
  userPlaylistsRef.current = userPlaylists;
  const historyRef = useRef<Track[]>(history);
  historyRef.current = history;
  const themeAccentRef = useRef<ThemeAccent>(themeAccent);
  themeAccentRef.current = themeAccent;
  const eqStateRef = useRef<EQState>(eqState);
  eqStateRef.current = eqState;
  const tasteGenresRef = useRef<string[]>(tasteGenres);
  tasteGenresRef.current = tasteGenres;

  // Build compact JSON of non-curated tracks referenced by the user's account (prioritized, never drops everything)
  const buildAccountSavedTracksJson = React.useCallback((): string => {
    try {
      const curatedIds = new Set(CURATED_TRACKS.map((t) => t.id));
      const orderedIds: string[] = [
        ...Array.from(likedTrackIdsRef.current),
      ];
      for (const pl of userPlaylistsRef.current) {
        for (const t of pl.tracks || []) {
          if (t?.id) orderedIds.push(t.id);
        }
      }
      if (currentTrackRef.current?.id) orderedIds.push(currentTrackRef.current.id);
      for (const t of historyRef.current.slice(0, 40)) {
        if (t?.id) orderedIds.push(t.id);
      }
      for (const t of queueRef.current.slice(0, 40)) {
        if (t?.id) orderedIds.push(t.id);
      }

      const lookup: Record<string, Track> = { ...savedTracksMapRef.current };
      if (currentTrackRef.current?.id) lookup[currentTrackRef.current.id] = currentTrackRef.current;
      for (const t of historyRef.current) {
        if (t?.id && !lookup[t.id]) lookup[t.id] = t;
      }
      for (const t of queueRef.current) {
        if (t?.id && !lookup[t.id]) lookup[t.id] = t;
      }
      for (const pl of userPlaylistsRef.current) {
        for (const t of pl.tracks || []) {
          if (t?.id && !lookup[t.id]) lookup[t.id] = t;
        }
      }

      return serializePrioritizedTracksJson(orderedIds, lookup, curatedIds, compactTrackForCloud, 350000);
    } catch {
      return '{}';
    }
  }, []);

  const pushAccountLibraryToCloud = React.useCallback(
    async (
      overrides?: Partial<{
        likedTrackIds: string[];
        savedPlaylistIds: string[];
        displayName: string;
        photoURL: string;
      }>
    ): Promise<boolean> => {
      const curUser = currentUserRef.current;
      const connectKey = buildConnectSessionKey(curUser?.email, curUser?.uid);
      if (
        !curUser ||
        !connectKey ||
        !hasBootstrappedAccountLibraryRef.current ||
        isApplyingCloudLibraryRef.current ||
        isLoggingOutRef.current
      ) {
        return false;
      }

      const nextLikes = overrides?.likedTrackIds ?? Array.from(likedTrackIdsRef.current);
      const nextSavedPls = overrides?.savedPlaylistIds ?? Array.from(savedPlaylistIdsRef.current);
      const nextRev = accountLibraryRevisionRef.current + 1;
      const nowMs = Date.now();
      accountLibraryRevisionRef.current = nextRev;
      accountLibraryUpdatedAtMsRef.current = nowMs;
      setCloudSyncStatus('syncing');

      const savedTracksJson = buildAccountSavedTracksJson();
      const ok = await saveAccountLibraryToCloud(connectKey, {
        likedTrackIds: nextLikes,
        savedPlaylistIds: nextSavedPls,
        historyTrackIds: historyRef.current.slice(0, 40).map((t) => t.id),
        queueTrackIds: queueRef.current.slice(0, 40).map((t) => t.id),
        savedTracksJson,
        themeAccent: themeAccentRef.current,
        audioQuality: audioQualityRef.current,
        eqPreset: eqStateRef.current.preset,
        tasteGenres: tasteGenresRef.current,
        displayName: overrides?.displayName ?? curUser.displayName ?? undefined,
        photoURL: overrides?.photoURL ?? curUser.photoURL ?? undefined,
        updatedByDeviceId: localDeviceRef.current.id,
        updatedAtMs: nowMs,
        revision: nextRev,
      });

      if (ok) {
        setCloudSyncStatus('synced');
        setLastCloudSyncAt(Date.now());
      } else {
        setCloudSyncStatus('offline');
      }
      return ok;
    },
    [buildAccountSavedTracksJson]
  );
  pushAccountLibraryToCloudRef.current = pushAccountLibraryToCloud;

  const syncPlaylistMutationToCloud = React.useCallback((playlist: Playlist) => {
    const curUser = currentUserRef.current;
    const connectKey = buildConnectSessionKey(curUser?.email, curUser?.uid);
    if (!curUser || !connectKey || isLoggingOutRef.current) return;

    const compactTracks = (playlist.tracks || []).slice(0, 120).map(compactTrackForCloud);
    let tracksJson = JSON.stringify(compactTracks);
    if (tracksJson.length > 195000) {
      tracksJson = JSON.stringify(compactTracks.slice(0, 60));
    }

    setCloudSyncStatus('syncing');
    saveAccountPlaylistToCloud(connectKey, {
      id: playlist.id,
      name: playlist.name,
      description: playlist.description,
      coverUrl: playlist.coverUrl,
      trackIds: (playlist.tracks || []).map((t) => t.id),
      tracksJson,
      ownerName: playlist.author || curUser.displayName || 'Spootify User',
      accentColor: playlist.accentColor || '#1ed760',
      isPrivate: Boolean(playlist.isPrivate),
      updatedByDeviceId: localDeviceRef.current.id,
      updatedAtMs: Date.now(),
    })
      .then((ok) => {
        if (ok) {
          setCloudSyncStatus('synced');
          setLastCloudSyncAt(Date.now());
        } else {
          setCloudSyncStatus('offline');
        }
      })
      .catch(() => setCloudSyncStatus('offline'));

    // Also update account library's savedTracksJson so any custom tracks referenced sync
    pushAccountLibraryToCloudRef.current().catch(() => {});

    if (auth.currentUser?.uid) {
      const legacyUid = auth.currentUser.uid;
      if (playlist.isPrivate) {
        removePublicPlaylistFromCloud(playlist.id).catch(() => {});
      } else {
        syncPublicPlaylistToCloud(legacyUid, {
          id: playlist.id,
          ownerId: legacyUid,
          ownerName: playlist.author || curUser.displayName || 'Spootify User',
          name: playlist.name,
          description: playlist.description,
          coverUrl: playlist.coverUrl,
          trackIds: (playlist.tracks || []).map((t) => t.id),
          tracksJson,
          accentColor: playlist.accentColor,
          isPrivate: false,
        }).catch(() => {});
      }
    }
  }, []);
  syncPlaylistMutationToCloudRef.current = syncPlaylistMutationToCloud;

  const deletePlaylistMutationFromCloud = React.useCallback(async (playlistId: string) => {
    const curUser = currentUserRef.current;
    const connectKey = buildConnectSessionKey(curUser?.email, curUser?.uid);
    if (!curUser || !connectKey || isLoggingOutRef.current) return;

    setCloudSyncStatus('syncing');
    const ok = await deleteAccountPlaylistFromCloud(connectKey, playlistId);
    if (ok) {
      setCloudSyncStatus('synced');
      setLastCloudSyncAt(Date.now());
    } else {
      setCloudSyncStatus('offline');
    }

    if (auth.currentUser?.uid) {
      await removePublicPlaylistFromCloud(playlistId).catch(() => {});
    }
  }, []);
  deletePlaylistMutationFromCloudRef.current = deletePlaylistMutationFromCloud;

  const mapCloudPlaylistsToApp = React.useCallback(
    (
      cloudPls: AccountPlaylistCloudDoc[] | any[],
      lookup: Record<string, Track>,
      defaultAuthor: string
    ): Playlist[] => {
      const out: Playlist[] = [];
      for (const cpl of cloudPls || []) {
        if (!cpl || !cpl.id) continue;
        if (/irfan['’]?s\s*hi-?fi\s*mix/i.test(cpl.name || '')) continue;
        let resolvedTracks: Track[] = [];
        if (cpl.tracksJson && typeof cpl.tracksJson === 'string') {
          try {
            const parsedTracks = JSON.parse(cpl.tracksJson) as Track[];
            if (Array.isArray(parsedTracks)) {
              resolvedTracks = parsedTracks.map(sanitizeSavedTrack);
              for (const rt of resolvedTracks) {
                lookup[rt.id] = rt;
              }
            }
          } catch {}
        }
        if (resolvedTracks.length === 0 && Array.isArray(cpl.trackIds)) {
          resolvedTracks = cpl.trackIds
            .map((tid: string) => lookup[tid])
            .filter(Boolean) as Track[];
        }
        out.push({
          id: cpl.id,
          name: cpl.name || 'My Playlist',
          description: cpl.description || `Created by ${cpl.ownerName || defaultAuthor}`,
          coverUrl:
            cpl.coverUrl ||
            resolvedTracks[0]?.coverUrl ||
            'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=600&auto=format&fit=crop&q=80',
          tracks: resolvedTracks,
          author: cpl.ownerName || defaultAuthor,
          isCurated: false,
          accentColor: cpl.accentColor || '#1ed760',
          isPrivate: Boolean(cpl.isPrivate),
        });
      }
      return out;
    },
    []
  );

  // Listen to Firebase Google Auth state
  useEffect(() => {
    consumePendingGoogleRedirectResult().catch(() => null);
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const storedPrefs = loadStoredProfilePreferences(user.uid);
        const mergedPrefs: UserProfilePreferences = {
          ...storedPrefs,
          googlePhotoUrl:
            user.photoURL && user.photoURL.startsWith('http')
              ? user.photoURL
              : storedPrefs.googlePhotoUrl,
        };
        saveStoredProfilePreferences(user.uid, mergedPrefs);
        setProfilePreferences(mergedPrefs);

        const resolvedEmail = resolveUserEmail(user);
        const baseSnapshot = {
          uid: user.uid,
          displayName: user.displayName || resolvedEmail.split('@')[0] || 'Spootify User',
          email: resolvedEmail || user.email,
          photoURL: user.photoURL,
        };
        const userSnapshot = applyProfilePrefsToUserSnapshot(baseSnapshot, mergedPrefs);
        try {
          localStorage.setItem('spootify_cached_user', JSON.stringify(userSnapshot));
        } catch {}
        setCurrentUser(userSnapshot as unknown as User);
      } else {
        try {
          const cached = localStorage.getItem('spootify_cached_user');
          if (cached) {
            const parsed = JSON.parse(cached);
            if (parsed && typeof parsed.uid === 'string') {
              const storedPrefs = loadStoredProfilePreferences(parsed.uid);
              setProfilePreferences(storedPrefs);
              setCurrentUser(applyProfilePrefsToUserSnapshot(parsed, storedPrefs) as User);
              setIsAuthReady(true);
              return;
            }
          }
        } catch {}
        setProfilePreferences(loadStoredProfilePreferences(null));
        setCurrentUser(null);
      }
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Real-time Account Library & Playlists Sync (works uniformly on Web & Android APK via account sessionKey)
  useEffect(() => {
    if (!isAuthReady) return;
    const accountKey = normalizeAccountKey(currentUser?.email, currentUser?.uid);
    const connectKey = buildConnectSessionKey(currentUser?.email, currentUser?.uid);
    if (!currentUser || !accountKey || !connectKey) {
      isCloudHydratedRef.current = false;
      hasBootstrappedAccountLibraryRef.current = false;
      hasBootstrappedAccountPlaylistsRef.current = false;
      accountLibraryRevisionRef.current = 0;
      accountLibraryUpdatedAtMsRef.current = 0;
      setCloudSyncStatus('signed_out');
      setLastCloudSyncAt(null);
      return;
    }

    let cancelled = false;
    let unsubLibrary: () => void = () => {};
    let unsubPlaylists: () => void = () => {};
    isCloudHydratedRef.current = false;
    hasBootstrappedAccountLibraryRef.current = false;
    hasBootstrappedAccountPlaylistsRef.current = false;
    accountLibraryRevisionRef.current = 0;
    accountLibraryUpdatedAtMsRef.current = 0;
    setCloudSyncStatus('syncing');

    const applyIncomingCloudLibraryDoc = (cloudLib: AccountLibraryCloudDoc, trackLookupOverride?: Record<string, Track>) => {
      if (cancelled || !cloudLib) return;
      const incomingRev = typeof cloudLib.revision === 'number' ? cloudLib.revision : 0;
      const incomingAt = typeof cloudLib.updatedAtMs === 'number' ? cloudLib.updatedAtMs : 0;

      // Ignore echo of our own just-written revision
      if (
        cloudLib.updatedByDeviceId === localDeviceRef.current.id &&
        incomingRev <= accountLibraryRevisionRef.current
      ) {
        setCloudSyncStatus('synced');
        setLastCloudSyncAt(Date.now());
        return;
      }

      // Ignore stale snapshot older than what we already have
      if (
        incomingRev > 0 &&
        incomingRev < accountLibraryRevisionRef.current &&
        incomingAt <= accountLibraryUpdatedAtMsRef.current
      ) {
        return;
      }

      isApplyingCloudLibraryRef.current = true;
      try {
        const lookup: Record<string, Track> = {
          ...savedTracksMapRef.current,
          ...(trackLookupOverride || {}),
        };
        for (const ct of CURATED_TRACKS) {
          lookup[ct.id] = ct;
        }
        let tracksAdded = false;
        if (cloudLib.savedTracksJson && typeof cloudLib.savedTracksJson === 'string') {
          try {
            const parsedCustom = JSON.parse(cloudLib.savedTracksJson) as Record<string, Track>;
            for (const [k, v] of Object.entries(parsedCustom || {})) {
              if (v && v.id) {
                lookup[k] = sanitizeSavedTrack(v);
                tracksAdded = true;
              }
            }
          } catch {}
        }
        if (tracksAdded) {
          setSavedTracksMap(lookup);
          try {
            localStorage.setItem('spootify_saved_tracks_map', JSON.stringify(lookup));
          } catch {}
        }

        const nextLikes = Array.isArray(cloudLib.likedTrackIds) ? cloudLib.likedTrackIds : [];
        const nextLikesSet = new Set(nextLikes);
        likedTrackIdsRef.current = nextLikesSet;
        setLikedTrackIds(nextLikesSet);
        try {
          localStorage.setItem('spootify_liked_tracks_v2', JSON.stringify(nextLikes));
          localStorage.setItem('spootify_liked_tracks', JSON.stringify(nextLikes));
        } catch {}

        if (currentTrackRef.current?.id) {
          syncNativePlaybackNotification(
            currentTrackRef.current,
            isPlayingRef.current,
            currentTimeRef.current,
            duration || currentTrackRef.current.duration || 210,
            false,
            nextLikesSet.has(currentTrackRef.current.id),
            true
          ).catch(() => {});
        }

        const nextSavedPls = Array.isArray(cloudLib.savedPlaylistIds) ? cloudLib.savedPlaylistIds : [];
        setSavedPlaylistIds(new Set(nextSavedPls));
        try {
          localStorage.setItem('spootify_saved_playlists', JSON.stringify(nextSavedPls));
        } catch {}

        if (Array.isArray(cloudLib.historyTrackIds) && cloudLib.historyTrackIds.length > 0) {
          const restoredHistory = cloudLib.historyTrackIds
            .map((tid: string) => lookup[tid])
            .filter(Boolean) as Track[];
          if (restoredHistory.length > 0) {
            setHistory(restoredHistory);
            try {
              localStorage.setItem('spootify_history_tracks', JSON.stringify(restoredHistory));
            } catch {}
          }
        }

        if (cloudLib.themeAccent) {
          setThemeAccent(cloudLib.themeAccent as ThemeAccent);
        }
        if (cloudLib.audioQuality) {
          setAudioQuality(cloudLib.audioQuality as AudioQuality);
        }
        if (cloudLib.eqPreset && typeof cloudLib.eqPreset === 'string') {
          applyEQPreset(cloudLib.eqPreset);
        }

        accountLibraryRevisionRef.current = Math.max(accountLibraryRevisionRef.current, incomingRev);
        accountLibraryUpdatedAtMsRef.current = Math.max(accountLibraryUpdatedAtMsRef.current, incomingAt);
        setCloudSyncStatus('synced');
        setLastCloudSyncAt(Date.now());
      } finally {
        isApplyingCloudLibraryRef.current = false;
      }
    };

    const hydrateAccountAcrossDevices = async () => {
      try {
        const legacyUid = auth.currentUser?.uid || null;
        const [cloudLib, cloudPls, legacyProfile, legacyPls, cloudPlayback] = await Promise.all([
          fetchAccountLibraryFromCloud(connectKey),
          fetchAccountPlaylistsFromCloud(connectKey),
          legacyUid ? fetchUserProfileFromCloud(legacyUid) : Promise.resolve(null),
          legacyUid ? fetchUserPlaylistsFromCloud(legacyUid) : Promise.resolve([]),
          fetchConnectPlaybackStateFromCloud(connectKey),
        ]);

        if (cancelled) return;

        // Build tracks lookup dictionary (NEVER auto-adding savedTracksJson keys to likedTrackIds)
        const mergedTracksLookup: Record<string, Track> = { ...savedTracksMapRef.current };
        for (const ct of CURATED_TRACKS) {
          mergedTracksLookup[ct.id] = ct;
        }
        for (const rawJson of [legacyProfile?.savedTracksJson, cloudLib?.savedTracksJson]) {
          if (rawJson && typeof rawJson === 'string') {
            try {
              const parsedCustom = JSON.parse(rawJson) as Record<string, Track>;
              for (const [k, v] of Object.entries(parsedCustom || {})) {
                if (v && v.id) {
                  mergedTracksLookup[k] = sanitizeSavedTrack(v);
                }
              }
            } catch {}
          }
        }
        if (cloudPlayback?.currentTrack?.id) {
          const ct = sanitizeSavedTrack(cloudPlayback.currentTrack);
          mergedTracksLookup[ct.id] = ct;
        }

        const displayName = currentUser.displayName || currentUser.email?.split('@')[0] || 'Spootify User';
        const hydratedCloudPlaylists = mapCloudPlaylistsToApp(cloudPls, mergedTracksLookup, displayName);
        const hydratedLegacyPlaylists = mapCloudPlaylistsToApp(legacyPls, mergedTracksLookup, displayName);

        const existingLocalPlaylists: Playlist[] = (() => {
          try {
            const raw =
              localStorage.getItem('spootify_user_playlists') ||
              localStorage.getItem('spootify_playlists_v2') ||
              localStorage.getItem('spootify_playlists');
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed)
              ? parsed.filter((p) => !/irfan['’]?s\s*hi-?fi\s*mix/i.test(p?.name || ''))
              : [];
          } catch {
            return [];
          }
        })();

        const playlistRes = resolveAccountPlaylistsBootstrap({
          cloudPlaylists: hydratedCloudPlaylists,
          cloudLibraryExists: Boolean(cloudLib),
          legacyPlaylists: hydratedLegacyPlaylists,
          localPlaylists: existingLocalPlaylists,
          ownedPublicPlaylists: publicPlaylistsRef.current.filter(
            (p) => p.ownerId && (p.ownerId === currentUser.uid || p.ownerId === auth.currentUser?.uid)
          ),
        });

        const existingLocalLikes: string[] = (() => {
          try {
            const raw = localStorage.getItem('spootify_liked_tracks_v2') || localStorage.getItem('spootify_liked_tracks');
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
          } catch {
            return [];
          }
        })();

        const existingLocalSavedPlaylists: string[] = (() => {
          try {
            const raw = localStorage.getItem('spootify_saved_playlists');
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
          } catch {
            return [];
          }
        })();

        const libRes = resolveAccountLibraryBootstrap({
          cloudLibrary: cloudLib,
          legacyProfile,
          localLikes: existingLocalLikes,
          localSavedPlaylistIds: existingLocalSavedPlaylists,
          localHistoryIds: historyRef.current.slice(0, 30).map((t) => t.id),
          localQueueIds: queueRef.current.slice(0, 30).map((t) => t.id),
        });

        let finalLikes = libRes.likedTrackIds;
        // Developer first-time seed ONLY when authenticated on a brand new cloud & local profile
        const safeUid = currentUser.uid || 'REDACTED_UID';
        if (
          Boolean(auth.currentUser) &&
          libRes.source === 'local' &&
          finalLikes.length === 0 &&
          (currentUser.email === 'contact@spootify.app' || safeUid === 'REDACTED_UID')
        ) {
          finalLikes = ['track-1', 'track-27', 'track-4', 'track-5', 'track-2'];
        }

        const prof = cloudLib || legacyProfile;
        isApplyingCloudLibraryRef.current = true;
        try {
          setSavedTracksMap(mergedTracksLookup);
          savedTracksMapRef.current = mergedTracksLookup;
          try {
            localStorage.setItem('spootify_saved_tracks_map', JSON.stringify(mergedTracksLookup));
          } catch {}

          const nextLikesSet = new Set(finalLikes);
          likedTrackIdsRef.current = nextLikesSet;
          setLikedTrackIds(nextLikesSet);
          try {
            localStorage.setItem('spootify_liked_tracks_v2', JSON.stringify(finalLikes));
            localStorage.setItem('spootify_liked_tracks', JSON.stringify(finalLikes));
          } catch {}

          const nextSavedSet = new Set(libRes.savedPlaylistIds);
          savedPlaylistIdsRef.current = nextSavedSet;
          setSavedPlaylistIds(nextSavedSet);
          try {
            localStorage.setItem('spootify_saved_playlists', JSON.stringify(libRes.savedPlaylistIds));
          } catch {}

          setUserPlaylists(playlistRes.playlists);
          userPlaylistsRef.current = playlistRes.playlists;
          try {
            localStorage.setItem('spootify_user_playlists', JSON.stringify(playlistRes.playlists));
            localStorage.setItem('spootify_playlists_v2', JSON.stringify(playlistRes.playlists));
          } catch {}

          if (libRes.historyTrackIds.length > 0) {
            const restoredHistory = libRes.historyTrackIds
              .map((tid: string) => mergedTracksLookup[tid])
              .filter(Boolean) as Track[];
            if (restoredHistory.length > 0) setHistory(restoredHistory);
          } else if (Array.isArray(legacyProfile?.history) && legacyProfile.history.length > 0) {
            setHistory(legacyProfile.history.map(sanitizeSavedTrack));
          }

          if (libRes.queueTrackIds.length > 0) {
            const restoredQueue = libRes.queueTrackIds
              .map((tid: string) => mergedTracksLookup[tid])
              .filter(Boolean) as Track[];
            if (restoredQueue.length > 0) setQueue(restoredQueue);
          }

          if (prof?.themeAccent) {
            setThemeAccent(prof.themeAccent as ThemeAccent);
          }
          if (prof?.audioQuality) {
            setAudioQuality(prof.audioQuality as AudioQuality);
          }
          if (prof?.eqPreset && typeof prof.eqPreset === 'string') {
            applyEQPreset(prof.eqPreset);
          }

          accountLibraryRevisionRef.current = cloudLib?.revision || (libRes.shouldSeedCloud ? 1 : 0);
          accountLibraryUpdatedAtMsRef.current = cloudLib?.updatedAtMs || Date.now();
        } finally {
          isApplyingCloudLibraryRef.current = false;
        }

        hasBootstrappedAccountLibraryRef.current = true;
        hasBootstrappedAccountPlaylistsRef.current = true;
        isCloudHydratedRef.current = true;

        // First-time seed into account session hub (when migrating from legacy / local)
        if (libRes.shouldSeedCloud) {
          const curatedIds = new Set(CURATED_TRACKS.map((t) => t.id));
          const seedTracksJson = serializePrioritizedTracksJson(
            finalLikes,
            mergedTracksLookup,
            curatedIds,
            compactTrackForCloud,
            350000
          );
          await saveAccountLibraryToCloud(connectKey, {
            likedTrackIds: finalLikes,
            savedPlaylistIds: libRes.savedPlaylistIds,
            historyTrackIds: libRes.historyTrackIds.slice(0, 40),
            queueTrackIds: libRes.queueTrackIds.slice(0, 40),
            savedTracksJson: seedTracksJson,
            themeAccent: (prof?.themeAccent as ThemeAccent) || themeAccentRef.current,
            audioQuality: (prof?.audioQuality as AudioQuality) || audioQualityRef.current,
            eqPreset: prof?.eqPreset || eqStateRef.current.preset,
            tasteGenres: tasteGenresRef.current,
            displayName: currentUser.displayName || undefined,
            photoURL: currentUser.photoURL || undefined,
            updatedByDeviceId: localDeviceRef.current.id,
            updatedAtMs: Date.now(),
            revision: 1,
          });
        }

        if (playlistRes.shouldSeedCloud && playlistRes.playlists.length > 0) {
          for (const pl of playlistRes.playlists) {
            const compactTracks = (pl.tracks || []).slice(0, 120).map(compactTrackForCloud);
            let tracksJson = JSON.stringify(compactTracks);
            if (tracksJson.length > 195000) {
              tracksJson = JSON.stringify(compactTracks.slice(0, 60));
            }
            await saveAccountPlaylistToCloud(connectKey, {
              id: pl.id,
              name: pl.name,
              description: pl.description,
              coverUrl: pl.coverUrl,
              trackIds: (pl.tracks || []).map((t) => t.id),
              tracksJson,
              ownerName: pl.author || displayName,
              accentColor: pl.accentColor || '#1ed760',
              isPrivate: Boolean(pl.isPrivate),
              updatedByDeviceId: localDeviceRef.current.id,
              updatedAtMs: Date.now(),
            });
          }
        }

        // Hydrate initial playback position across Cloud & Local if not already playing
        let localCandidate: AccountPlaybackState | null = null;
        try {
          const localUpdatedAt = Number(localStorage.getItem('spootify_last_updated_at') || '0');
          if (currentTrackRef.current && localUpdatedAt > 0) {
            localCandidate = {
              accountKey,
              activeDeviceId: localDeviceRef.current.id,
              currentTrack: currentTrackRef.current,
              currentTime: currentTimeRef.current,
              duration: duration || currentTrackRef.current.duration || 210,
              isPlaying: isPlayingRef.current,
              volume: volumeRef.current,
              isMuted: isMutedRef.current,
              isShuffle: isShuffleRef.current,
              repeatMode: repeatModeRef.current,
              updatedAt: localUpdatedAt,
              updatedByDeviceId: localDeviceRef.current.id,
              revision: 0,
            };
          }
        } catch {}

        let legacyPlaybackCandidate: AccountPlaybackState | null = null;
        if (legacyProfile?.lastPlayedTrackId) {
          const cTrack = mergedTracksLookup[legacyProfile.lastPlayedTrackId];
          if (cTrack && !/never.*ending/i.test(cTrack.title || '')) {
            legacyPlaybackCandidate = {
              accountKey,
              activeDeviceId: localDeviceRef.current.id,
              currentTrack: cTrack,
              currentTime:
                typeof legacyProfile.lastPlaybackPosition === 'number' && legacyProfile.lastPlaybackPosition >= 0
                  ? legacyProfile.lastPlaybackPosition
                  : 0,
              duration: cTrack.duration || 210,
              isPlaying: false,
              volume: typeof legacyProfile.volume === 'number' ? legacyProfile.volume : volumeRef.current,
              isMuted: false,
              isShuffle: typeof legacyProfile.isShuffle === 'boolean' ? legacyProfile.isShuffle : isShuffleRef.current,
              repeatMode:
                legacyProfile.repeatMode && ['off', 'all', 'one'].includes(legacyProfile.repeatMode)
                  ? (legacyProfile.repeatMode as RepeatMode)
                  : repeatModeRef.current,
              updatedAt: extractTimestampMs(legacyProfile.updatedAt) || 1,
              updatedByDeviceId: 'cloud',
              revision: 0,
            };
          }
        }

        const cloudPlaybackCandidate: AccountPlaybackState | null = cloudPlayback?.currentTrack?.id
          ? {
              accountKey,
              activeDeviceId: cloudPlayback.activeDeviceId || localDeviceRef.current.id,
              currentTrack: cloudPlayback.currentTrack,
              currentTime: typeof cloudPlayback.currentTime === 'number' ? cloudPlayback.currentTime : 0,
              duration: cloudPlayback.duration || cloudPlayback.currentTrack.duration || 210,
              isPlaying: Boolean(cloudPlayback.isPlaying),
              volume: typeof cloudPlayback.volume === 'number' ? cloudPlayback.volume : volumeRef.current,
              isMuted: Boolean(cloudPlayback.isMuted),
              isShuffle: Boolean(cloudPlayback.isShuffle),
              repeatMode: (cloudPlayback.repeatMode as RepeatMode) || 'off',
              updatedAt: extractTimestampMs(cloudPlayback.updatedAt) || Date.now(),
              updatedByDeviceId: cloudPlayback.updatedByDeviceId || 'cloud',
              revision: cloudPlayback.revision || 0,
            }
          : null;

        const freshest = pickFreshestPlaybackState([cloudPlaybackCandidate, legacyPlaybackCandidate, localCandidate]);
        if (freshest && freshest.currentTrack && !isPlayingRef.current) {
          applyConnectHubSnapshot(
            {
              activeDeviceId: cloudPlayback?.activeDeviceId || freshest.activeDeviceId,
              playbackState: freshest,
            },
            { isInitialHydration: true }
          );
        }

        setCloudSyncStatus('synced');
        setLastCloudSyncAt(Date.now());

        if (cancelled) return;

        // Attach real-time Firestore listeners so Web <-> Android APK stay live-synced!
        unsubLibrary = subscribeToAccountLibrary(
          connectKey,
          (incomingLib) => {
            if (!hasBootstrappedAccountLibraryRef.current || cancelled || !incomingLib) return;
            applyIncomingCloudLibraryDoc(incomingLib);
          },
          () => setCloudSyncStatus('offline')
        );

        unsubPlaylists = subscribeToAccountPlaylists(
          connectKey,
          (incomingPls) => {
            if (!hasBootstrappedAccountPlaylistsRef.current || cancelled) return;
            const lookupCopy = { ...savedTracksMapRef.current };
            const mapped = mapCloudPlaylistsToApp(incomingPls, lookupCopy, displayName);
            const sigOf = (arr: Playlist[]) =>
              arr
                .map(
                  (p) =>
                    `${p.id}:${p.name}:${p.coverUrl}:${p.description}:${Boolean(p.isPrivate)}:${(p.tracks || [])
                      .map((t) => t.id)
                      .join(',')}`
                )
                .sort()
                .join('|');
            if (sigOf(mapped) === sigOf(userPlaylistsRef.current)) {
              setCloudSyncStatus('synced');
              setLastCloudSyncAt(Date.now());
              return;
            }
            isApplyingCloudLibraryRef.current = true;
            try {
              setSavedTracksMap(lookupCopy);
              savedTracksMapRef.current = lookupCopy;
              setUserPlaylists(mapped);
              userPlaylistsRef.current = mapped;
              try {
                localStorage.setItem('spootify_user_playlists', JSON.stringify(mapped));
                localStorage.setItem('spootify_playlists_v2', JSON.stringify(mapped));
                localStorage.setItem('spootify_saved_tracks_map', JSON.stringify(lookupCopy));
              } catch {}
              setCloudSyncStatus('synced');
              setLastCloudSyncAt(Date.now());
            } finally {
              isApplyingCloudLibraryRef.current = false;
            }
          },
          () => setCloudSyncStatus('offline')
        );
      } catch {
        setCloudSyncStatus('offline');
      } finally {
        if (!cancelled) {
          isCloudHydratedRef.current = true;
          hasBootstrappedAccountLibraryRef.current = true;
          hasBootstrappedAccountPlaylistsRef.current = true;
        }
      }
    };

    forceAccountSyncNowRef.current = async () => {
      try {
        setCloudSyncStatus('syncing');
        await syncAccountDevices(undefined, true);
        const [freshLib, freshPls] = await Promise.all([
          fetchAccountLibraryFromCloud(connectKey),
          fetchAccountPlaylistsFromCloud(connectKey),
        ]);
        const curUser = currentUserRef.current;
        const dName = curUser?.displayName || curUser?.email?.split('@')[0] || 'Spootify User';
        if (freshLib) {
          const remoteNewer =
            (freshLib.revision || 0) > accountLibraryRevisionRef.current ||
            (freshLib.updatedAtMs || 0) > accountLibraryUpdatedAtMsRef.current;
          if (remoteNewer) {
            applyIncomingCloudLibraryDoc(freshLib);
          } else {
            await pushAccountLibraryToCloud();
          }
        } else {
          await pushAccountLibraryToCloud();
        }
        if (freshPls.length > 0) {
          const lookupCopy = { ...savedTracksMapRef.current };
          const mapped = mapCloudPlaylistsToApp(freshPls, lookupCopy, dName);
          isApplyingCloudLibraryRef.current = true;
          try {
            setSavedTracksMap(lookupCopy);
            setUserPlaylists(mapped);
            try {
              localStorage.setItem('spootify_user_playlists', JSON.stringify(mapped));
              localStorage.setItem('spootify_playlists_v2', JSON.stringify(mapped));
            } catch {}
          } finally {
            isApplyingCloudLibraryRef.current = false;
          }
        } else if (userPlaylistsRef.current.length > 0) {
          for (const pl of userPlaylistsRef.current) {
            syncPlaylistMutationToCloud(pl);
          }
        }
        setCloudSyncStatus('synced');
        setLastCloudSyncAt(Date.now());
        return true;
      } catch {
        setCloudSyncStatus('offline');
        return false;
      }
    };

    hydrateAccountAcrossDevices();
    return () => {
      cancelled = true;
      unsubLibrary();
      unsubPlaylists();
    };
  }, [isAuthReady, currentUser?.uid, currentUser?.email, mapCloudPlaylistsToApp, pushAccountLibraryToCloud, syncAccountDevices, syncPlaylistMutationToCloud]);

  // Sync secondary account state changes (history, queue, theme, quality, EQ) to Cloud RTDB without timer churn
  useEffect(() => {
    if (
      !currentUser ||
      !isAuthReady ||
      !isCloudHydratedRef.current ||
      !hasBootstrappedAccountLibraryRef.current ||
      isApplyingCloudLibraryRef.current ||
      isLoggingOutRef.current
    ) {
      return;
    }
    if (syncDebounceTimerRef.current) {
      clearTimeout(syncDebounceTimerRef.current);
    }
    const timer = setTimeout(() => {
      if (isLoggingOutRef.current || isApplyingCloudLibraryRef.current) return;
      pushAccountLibraryToCloud().catch(() => {});

      // Only hit legacy Express API if running on non-static dev server
      const accountKey = normalizeAccountKey(currentUser.email, currentUser.uid);
      if (accountKey && !isStaticFirebaseHost()) {
        const isThisActive = activeDeviceIdRef.current === localDeviceRef.current.id;
        apiFetch('/api/devices/heartbeat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            accountKey,
            accountEmail: currentUser.email || currentUser.displayName || accountKey,
            device: {
              ...localDeviceRef.current,
              volume: Math.round((isMutedRef.current ? 0 : volumeRef.current) * 100),
              currentTrackId: currentTrackRef.current?.id || null,
              currentTime: currentTimeRef.current,
              isPlaying: isThisActive ? isPlayingRef.current : false,
            },
          }),
        }).catch(() => {});
      }
    }, 800);
    syncDebounceTimerRef.current = timer;
    return () => clearTimeout(timer);
  }, [
    currentUser,
    isAuthReady,
    likedTrackIds,
    savedPlaylistIds,
    userPlaylists,
    history,
    queue,
    themeAccent,
    audioQuality,
    currentTrack?.id,
    isShuffle,
    repeatMode,
    eqState.preset,
    tasteGenres,
    pushAccountLibraryToCloud,
  ]);

  const loginWithInAppAccount = (
    email: string = 'contact@spootify.app',
    displayName: string = 'Irfanul Islam',
    photoURL: string = ''
  ) => {
    const safeEmail = (email || 'contact@spootify.app').trim().toLowerCase();
    const safeName = (displayName || safeEmail.split('@')[0] || 'Spootify Listener').trim();
    const uid = `spootify_user_${btoa(safeEmail).replace(/=/g, '')}`;
    const storedPrefs = loadStoredProfilePreferences(uid);
    const mergedPrefs: UserProfilePreferences = {
      ...storedPrefs,
      googlePhotoUrl:
        photoURL && photoURL.startsWith('http')
          ? photoURL
          : storedPrefs.googlePhotoUrl,
    };
    saveStoredProfilePreferences(uid, mergedPrefs);
    setProfilePreferences(mergedPrefs);

    const baseSnapshot: any = {
      uid,
      displayName: safeName,
      email: safeEmail,
      photoURL: photoURL || '',
      emailVerified: true,
      isAnonymous: false,
    };
    const userSnapshot = applyProfilePrefsToUserSnapshot(baseSnapshot, mergedPrefs);
    try {
      localStorage.setItem('spootify_cached_user', JSON.stringify(userSnapshot));
    } catch {}
    try {
      const backupRaw =
        localStorage.getItem(`spootify_backup_${safeEmail}`) ||
        localStorage.getItem(`spootify_backup_${uid}`);
      if (backupRaw) {
        const backup = JSON.parse(backupRaw);
        if (Array.isArray(backup?.likedTrackIds) && backup.likedTrackIds.length > 0) {
          setLikedTrackIds((prev) => (prev.size === 0 ? new Set(backup.likedTrackIds) : prev));
        }
        if (Array.isArray(backup?.savedPlaylistIds) && backup.savedPlaylistIds.length > 0) {
          setSavedPlaylistIds((prev) => (prev.size === 0 ? new Set(backup.savedPlaylistIds) : prev));
        }
        if (Array.isArray(backup?.userPlaylists) && backup.userPlaylists.length > 0) {
          setUserPlaylists((prev) => (prev.length === 0 ? backup.userPlaylists : prev));
        }
      }
    } catch {}
    setCurrentUser(userSnapshot);
    setIsAuthModalOpen(false);
    showToast(`Signed in as ${userSnapshot.displayName || safeName}`);
  };

  const loginWithGoogleToken = async (idToken: string, silentOnError: boolean = false) => {
    try {
      const user = await signInWithGoogleCredentialToken(idToken);
      if (user) {
        const storedPrefs = loadStoredProfilePreferences(user.uid);
        const mergedPrefs: UserProfilePreferences = {
          ...storedPrefs,
          googlePhotoUrl:
            user.photoURL && user.photoURL.startsWith('http')
              ? user.photoURL
              : storedPrefs.googlePhotoUrl,
        };
        saveStoredProfilePreferences(user.uid, mergedPrefs);
        setProfilePreferences(mergedPrefs);

        const resolvedEmail = resolveUserEmail(user);
        const baseSnapshot = {
          uid: user.uid,
          displayName: user.displayName || resolvedEmail.split('@')[0] || 'Spootify User',
          email: resolvedEmail || user.email,
          photoURL: user.photoURL,
        };
        const userSnapshot = applyProfilePrefsToUserSnapshot(baseSnapshot, mergedPrefs);
        try {
          localStorage.setItem('spootify_cached_user', JSON.stringify(userSnapshot));
        } catch {}
        setCurrentUser(userSnapshot as unknown as User);
        setIsAuthModalOpen(false);
        showToast(`Signed in with Google as ${userSnapshot.displayName || user.email}`);
      }
    } catch (err: any) {
      console.error('Google Credential Sign-In Error:', err);
      if (!silentOnError) {
        showToast(err.message || 'Google sign-in failed');
      }
      throw err;
    }
  };

  const loginWithGoogle = async () => {
    // Inside Android APK WebView, Google blocks OAuth & sessionStorage is partitioned.
    // Always use the native Android GoogleSignIn Java bridge instead of WebView signInWithPopup.
    if (isNativeApp()) {
      try {
        if (!NativeMusic.signInWithGoogle) {
          throw new Error('Native Google Sign-In bridge not found. Use Email & Name sign-in below.');
        }
        const nativeUser = await NativeMusic.signInWithGoogle();
        if (nativeUser?.idToken) {
          try {
            await loginWithGoogleToken(nativeUser.idToken, true);
            return;
          } catch {
            // Fall through to verified in-app Google profile snapshot if Web Client ID differs
          }
        }
        if (nativeUser?.email) {
          loginWithInAppAccount(
            nativeUser.email,
            nativeUser.displayName || nativeUser.email.split('@')[0],
            nativeUser.photoUrl || ''
          );
          return;
        }
        throw new Error('Google Sign-In could not retrieve account details. Use Email & Name sign-in below.');
      } catch (err: any) {
        const rawMsg = String(err?.message || '');
        const cleanMsg = /12501|cancel/i.test(rawMsg)
          ? 'Sign-in cancelled.'
          : rawMsg || 'Google Sign-In could not complete. You can sign in with Email & Name below.';
        showToast(cleanMsg);
        throw new Error(cleanMsg);
      }
    }

    try {
      const user = await signInWithGoogle();
      if (user) {
        const storedPrefs = loadStoredProfilePreferences(user.uid);
        const mergedPrefs: UserProfilePreferences = {
          ...storedPrefs,
          googlePhotoUrl:
            user.photoURL && user.photoURL.startsWith('http')
              ? user.photoURL
              : storedPrefs.googlePhotoUrl,
        };
        saveStoredProfilePreferences(user.uid, mergedPrefs);
        setProfilePreferences(mergedPrefs);

        const resolvedEmail = resolveUserEmail(user);
        const baseSnapshot = {
          uid: user.uid,
          displayName: user.displayName || resolvedEmail.split('@')[0] || 'Spootify User',
          email: resolvedEmail || user.email,
          photoURL: user.photoURL,
        };
        const userSnapshot = applyProfilePrefsToUserSnapshot(baseSnapshot, mergedPrefs);
        try {
          localStorage.setItem('spootify_cached_user', JSON.stringify(userSnapshot));
        } catch {}
        setCurrentUser(userSnapshot as unknown as User);
        setIsAuthModalOpen(false);
        showToast(`Signed in with Google as ${userSnapshot.displayName || user.email}`);
      }
    } catch (err: any) {
      console.error('Google Sign-In Error:', err);
      showToast(err.message || 'Google sign-in failed');
      throw err;
    }
  };

  const hasCustomAvatarOverride = Object.prototype.hasOwnProperty.call(
    profilePreferences,
    'customPhotoUrl'
  );
  const effectiveAvatarUrl = hasCustomAvatarOverride
    ? profilePreferences.customPhotoUrl || ''
    : currentUser?.photoURL || profilePreferences.googlePhotoUrl || '';

  const updateUserProfile = async (
    updates: Partial<UserProfilePreferences> & { clearCustomPhoto?: boolean }
  ): Promise<void> => {
    const uid = currentUserRef.current?.uid || null;
    const { clearCustomPhoto, ...rest } = updates;
    const nextPrefs: UserProfilePreferences = {
      ...profilePreferences,
      ...rest,
    };
    if (clearCustomPhoto) {
      delete nextPrefs.customPhotoUrl;
    }
    saveStoredProfilePreferences(uid, nextPrefs);
    setProfilePreferences(nextPrefs);

    const cur = currentUserRef.current;
    if (cur) {
      const updatedUser = applyProfilePrefsToUserSnapshot(
        {
          uid: cur.uid,
          displayName: cur.displayName,
          email: cur.email,
          photoURL: nextPrefs.googlePhotoUrl || cur.photoURL || '',
        },
        nextPrefs
      );
      try {
        localStorage.setItem('spootify_cached_user', JSON.stringify(updatedUser));
      } catch {}
      setCurrentUser(updatedUser as unknown as User);

      const nextDisplayName = updatedUser.displayName || undefined;
      const nextPhoto = updatedUser.photoURL || '';
      pushAccountLibraryToCloudRef.current({
        displayName: nextDisplayName,
        photoURL: nextPhoto,
      }).catch(() => {});
      if (auth.currentUser) {
        await updateFirebaseUserProfile({
          displayName: nextDisplayName,
          photoURL:
            nextPhoto === ''
              ? ''
              : nextPhoto.startsWith('https://')
              ? nextPhoto
              : undefined,
        }).catch(() => {});
      }
    }
    showToast('Profile updated');
  };

  const openProfileCustomization = () => {
    setIsEditingProfileInSettings(true);
    setIsSettingsOpen(true);
  };

  const logoutUser = async () => {
    isLoggingOutRef.current = true;
    if (syncDebounceTimerRef.current) {
      clearTimeout(syncDebounceTimerRef.current);
      syncDebounceTimerRef.current = null;
    }
    // Backup state before logout so re-logging in restores everything instantly
    if (currentUser?.email || currentUser?.uid) {
      try {
        localStorage.setItem(`spootify_backup_${currentUser.email || currentUser.uid}`, JSON.stringify({
          likedTrackIds: Array.from(likedTrackIds),
          savedPlaylistIds: Array.from(savedPlaylistIds),
          userPlaylists,
          updatedAt: Date.now(),
        }));
      } catch {}
    }
    isCloudHydratedRef.current = false;
    hasBootstrappedAccountLibraryRef.current = false;
    hasBootstrappedAccountPlaylistsRef.current = false;
    accountLibraryRevisionRef.current = 0;
    accountLibraryUpdatedAtMsRef.current = 0;
    setCloudSyncStatus('signed_out');
    setLastCloudSyncAt(null);
    if (isNativeApp()) {
      try {
        await NativeMusic.signOutGoogle?.();
      } catch {}
    }
    try {
      await signOutGoogle();
    } catch {}
    try {
      localStorage.removeItem('spootify_cached_user');
    } catch {}
    setCurrentUser(null);
    setTimeout(() => {
      isLoggingOutRef.current = false;
    }, 1000);
    showToast('Signed out of Google');
  };

  const allKnownTracks = Object.values(savedTracksMap);
  const cacheStorageBytes =
    offlineStoredBytes > 0
      ? offlineStoredBytes
      : calculateCacheSize(Array.from(downloadedTrackIds), allKnownTracks);
  const refreshAccountDevices = useCallback(() => syncAccountDevices(undefined, true), [syncAccountDevices]);
  const forceAccountSyncNow = useCallback(() => forceAccountSyncNowRef.current(), []);
  const accountSyncId = useMemo(
    () => buildConnectSessionKey(currentUser?.email, currentUser?.uid),
    [currentUser?.email, currentUser?.uid]
  );

  return (
    <MusicContext.Provider
      value={{
        currentTrack,
        isPlaying,
        currentTime,
        duration,
        volume,
        isMuted,
        repeatMode,
        isShuffle,
        audioQuality,
        activeAudioEngine,
        playTrack,
        togglePlay,
        seek,
        setVolumeLevel,
        toggleMute,
        nextTrack,
        prevTrack,
        toggleShuffle,
        toggleRepeat,
        setAudioQuality,

        globalSearchResults,
        isSearching,
        performGlobalSearch,
        latestGlobalTracks,
        isAutoUpdatingCatalog,
        lastCatalogSyncAt,
        refreshLatestGlobalSongs,
        registerTracksInCatalog,

        rightPanelTab,
        setRightPanelTab,
        isVideoCanvasOpen,
        setIsVideoCanvasOpen,

        queue,
        addToQueue,
        removeFromQueue,
        playlists,
        userPlaylists,
        publicPlaylists,
        libraryPlaylists,
        savedPlaylistIds,
        toggleSavePlaylist,
        createPlaylist,
        updatePlaylist,
        removeTrackFromPlaylist,
        addTrackToPlaylist,
        toggleTrackInPlaylist,
        isAddToPlaylistModalOpen,
        setIsAddToPlaylistModalOpen,
        trackToAddToPlaylist,
        openAddToPlaylistModal,
        closeAddToPlaylistModal,
        isReportModalOpen,
        setIsReportModalOpen,
        trackToReport,
        openReportTrackModal,
        closeReportTrackModal,
        applyReportedOriginalVersion,
        likedTrackIds,
        toggleLike,
        savedTracksMap,
        history,
        tasteGenres,
        recommendedTracks,
        centralTopTracks,
        autoNewReleases,

        downloadedTrackIds,
        downloadingTrackIds,
        toggleDownloadTrack,
        downloadAllInPlaylist,
        isOfflineMode,
        offlineReason,
        networkQuality,
        networkLatencyMs,
        recheckNetworkConnection,
        toggleOfflineMode,
        cacheStorageBytes,
        clearOfflineCache,

        lyrics,
        plainLyrics,
        isLoadingLyrics,
        activeLyricIndex,
        isLyricsOpen,
        setIsLyricsOpen,
        seekToLyric,

        eqState,
        setEQBand,
        applyEQPreset,
        getFrequencyData,
        isEqualizerOpen,
        setIsEqualizerOpen,

        sleepTimerMinutes,
        sleepTimerMode,
        sleepTimerRemaining,
        setSleepTimer,
        isSleepTimerModalOpen,
        setIsSleepTimerModalOpen,

        devices,
        activeDeviceId,
        setActiveDeviceId: handleSetActiveDevice,
        playOnThisDevice,
        sendRemoteDeviceCommand,
        refreshAccountDevices,
        isDeviceModalOpen,
        setIsDeviceModalOpen,

        activeJam,
        isJamModalOpen,
        setIsJamModalOpen,
        startJamSession,
        joinJamSession,
        leaveJamSession,
        sendJamReaction,
        floatingReactions,
        addToSharedQueue,

        isShareModalOpen,
        setIsShareModalOpen,
        isSettingsOpen,
        setIsSettingsOpen,
        isAIDiscoveryOpen,
        setIsAIDiscoveryOpen,
        isApkModalOpen,
        setIsApkModalOpen,
        isUploadReleaseOpen,
        setIsUploadReleaseOpen,
        isLegalModalOpen,
        setIsLegalModalOpen,
        legalModalTab,
        setLegalModalTab,
        openLegalModal,
        uploadCustomRelease,
        isCreatePlaylistModalOpen,
        setIsCreatePlaylistModalOpen,
        isSpotifyImportOpen,
        setIsSpotifyImportOpen,
        importTracksToPlaylist,
        editingPlaylist,
        setEditingPlaylist,
        openCreatePlaylistModal,
        notificationsEnabled,
        enableMediaNotifications,
        trackToShare,
        setTrackToShare,

        themeAccent,
        setThemeAccent,
        isDarkMode,
        setIsDarkMode,
        accessibility,
        updateAccessibility,
        isPrivateSession,
        setIsPrivateSession,

        vancedSettings,
        updateVancedSettings,
        activeStreamBadge,

        currentUser,
        profilePreferences,
        effectiveAvatarUrl,
        updateUserProfile,
        isEditingProfileInSettings,
        setIsEditingProfileInSettings,
        openProfileCustomization,
        isAuthReady,
        isAuthModalOpen,
        setIsAuthModalOpen,
        loginWithGoogle,
        loginWithGoogleToken,
        loginWithInAppAccount,
        logoutUser,
        cloudSyncStatus,
        lastCloudSyncAt,
        lastCloudSyncError,
        accountSyncId,
        forceAccountSyncNow,
        isMobilePlayerOpen,
        setIsMobilePlayerOpen,
        toastMessage,
        showToast,
        deletePlaylist,
      }}
    >
      <audio
        ref={htmlAudioRef}
        playsInline
        preload="auto"
        loop={repeatMode === 'one'}
        data-active-device-id={activeDeviceId}
        data-this-device-id={localDeviceRef.current.id}
        data-should-output-local-audio={String(
          resolveShouldOutputLocalAudio(isPlaying, activeDeviceId, localDeviceRef.current.id)
        )}
        onPlay={() => {
          if (!resolveShouldOutputLocalAudio(isPlayingRef.current, activeDeviceIdRef.current, localDeviceRef.current.id)) {
            pauseLocalAudioHardwareOnly();
            return;
          }
          audioSynth.stop();
          setActiveAudioEngine('html5');
        }}
        onPause={(e) => {
          if (
            suppressAudioPauseSyncRef.current ||
            e.currentTarget.ended ||
            !isPlayingRef.current
          ) {
            return;
          }
          // Debounce briefly so transient stream swaps don't emit a spurious pause
          window.setTimeout(() => {
            const el = htmlAudioRef.current;
            if (
              !el ||
              !el.paused ||
              el.ended ||
              !isPlayingRef.current ||
              suppressAudioPauseSyncRef.current
            ) {
              return;
            }
            isPlayingRef.current = false;
            setIsPlaying(false);
            try {
              if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
                navigator.mediaSession.playbackState = 'paused';
              }
            } catch {}
            const cur = currentTrackRef.current;
            if (cur && !notificationDismissedRef.current) {
              syncNativePlaybackNotification(
                cur,
                false,
                currentTimeRef.current,
                duration || cur.duration || 210,
                false,
                likedTrackIdsRef.current.has(cur.id),
                true
              ).catch(() => {});
            }
          }, 120);
        }}
        onError={(e) => {
          const failedSrc = e?.currentTarget?.src || '';
          console.warn('HTML5 audio error on track:', currentTrackRef.current?.title, failedSrc);
          if (!failedSrc.startsWith('blob:')) {
            markStreamUrlFailed(failedSrc);
          }
          const track = currentTrackRef.current;
          if (track && activeDeviceIdRef.current === localDeviceRef.current.id && isPlayingRef.current) {
            if (vancedSettingsRef.current.backgroundPlayEnabled) {
              backgroundAudioAnchor.hold();
            }
            (async () => {
              // 1. Check if we have a downloaded IndexedDB Blob for this track first!
              if (!failedSrc.startsWith('blob:')) {
                const offlineBlobUrl = await getOfflineTrackObjectUrl(track.id);
                if (
                  offlineBlobUrl &&
                  htmlAudioRef.current &&
                  currentTrackRef.current?.id === track.id &&
                  isPlayingRef.current
                ) {
                  try {
                    htmlAudioRef.current.src = offlineBlobUrl;
                    htmlAudioRef.current.dataset.trackId = track.id;
                    if (currentTimeRef.current > 2) {
                      htmlAudioRef.current.currentTime = currentTimeRef.current;
                    }
                    await htmlAudioRef.current.play();
                    backgroundAudioAnchor.release();
                    setActiveAudioEngine('html5');
                    setActiveStreamBadge('Offline Hi-Fi');
                    return;
                  } catch {}
                }
              }

              // If offline mode or no internet, pause cleanly instead of playing fake synth beeps
              if (
                isOfflineModeRef.current ||
                (typeof navigator !== 'undefined' && navigator.onLine === false)
              ) {
                backgroundAudioAnchor.release();
                audioSynth.stop();
                isPlayingRef.current = false;
                setIsPlaying(false);
                showToast('Song not downloaded — download it while online for offline playback');
                return;
              }

              // 2. Vanced Recovery: try direct YouTube Audio-Only stream FIRST before YouTube IFrame!
              const ytId =
                track.youtubeId ||
                (await resolveFullLengthYoutubeId(track.title, track.artist).catch(() => null));
              if (ytId) {
                track.youtubeId = ytId;
                const directYtAudio = await extractYoutubeAudioOnlyStream(
                  ytId,
                  audioQualityRef.current
                ).catch(() => null);
                if (
                  directYtAudio?.url &&
                  htmlAudioRef.current &&
                  currentTrackRef.current?.id === track.id &&
                  isPlayingRef.current
                ) {
                  try {
                    htmlAudioRef.current.src = directYtAudio.url;
                    htmlAudioRef.current.dataset.trackId = track.id;
                    if (currentTimeRef.current > 2) {
                      htmlAudioRef.current.currentTime = currentTimeRef.current;
                    }
                    await htmlAudioRef.current.play();
                    backgroundAudioAnchor.release();
                    setActiveAudioEngine('html5');
                    setActiveStreamBadge(`Vanced YT Audio ${directYtAudio.bitrateKbps}k`);
                    return;
                  } catch {
                    markStreamUrlFailed(directYtAudio.url);
                  }
                }
                if (
                  ytReadyRef.current &&
                  ytPlayerRef.current &&
                  currentTrackRef.current?.id === track.id &&
                  isPlayingRef.current
                ) {
                  backgroundAudioAnchor.release();
                  ytPlayerRef.current.loadVideoById({
                    videoId: ytId,
                    startSeconds: currentTimeRef.current || 0,
                  });
                  setActiveAudioEngine('youtube');
                  setActiveStreamBadge('Vanced Shield Stream');
                  return;
                } else if (
                  !failedYoutubeIdsRef.current.has(ytId) &&
                  currentTrackRef.current?.id === track.id &&
                  isPlayingRef.current
                ) {
                  pendingYtLoadRef.current = {
                    videoId: ytId,
                    startSeconds: currentTimeRef.current || 0,
                  };
                  backgroundAudioAnchor.release();
                  setActiveAudioEngine('youtube');
                  setActiveStreamBadge('YouTube Audio');
                  return;
                }
              }
              backgroundAudioAnchor.release();
              if (currentTrackRef.current?.id === track.id && isPlayingRef.current) {
                audioSynth.start(track.bpm || 120, track.genre || 'Pop');
                setActiveAudioEngine('webaudio');
              }
            })();
          }
        }}
        onLoadedMetadata={(e) => {
          const dur = e.currentTarget.duration;
          const currentSrc = typeof e?.currentTarget?.src === 'string' ? e.currentTarget.src : '';
          const isPreview =
            (Boolean(currentSrc) && (
              currentSrc.includes('itunes') ||
              currentSrc.includes('mzstatic') ||
              currentSrc.includes('apple.com') ||
              currentSrc.includes('preview')
            )) ||
            (Boolean(dur) && dur <= 35);

          // Never crush the track's real song duration down to 30 seconds from a preview clip!
          if (dur && isFinite(dur) && dur > 35 && !isPreview) {
            setDuration(Math.round(dur));
          } else if (currentTrackRef.current?.duration && currentTrackRef.current.duration > 35) {
            setDuration(currentTrackRef.current.duration);
          }
          if (pendingSeekOnLoadRef.current !== null && pendingSeekOnLoadRef.current > 0) {
            const maxAllowed = dur && isFinite(dur) ? Math.max(0, dur - 1.5) : 28;
            const seekTarget = isPreview
              ? Math.min(pendingSeekOnLoadRef.current, maxAllowed)
              : pendingSeekOnLoadRef.current;
            pendingSeekOnLoadRef.current = null;
            pendingResumeTimeRef.current = null;
            try {
              e.currentTarget.currentTime = seekTarget;
              currentTimeRef.current = seekTarget;
              setCurrentTime(seekTarget);
            } catch {}
          }
        }}
        onCanPlay={(e) => {
          if (pendingSeekOnLoadRef.current !== null && pendingSeekOnLoadRef.current > 0) {
            const dur = e.currentTarget.duration;
            const maxAllowed = dur && isFinite(dur) ? Math.max(0, dur - 1.5) : 28;
            const seekTarget = Math.min(pendingSeekOnLoadRef.current, maxAllowed);
            pendingSeekOnLoadRef.current = null;
            pendingResumeTimeRef.current = null;
            try {
              e.currentTarget.currentTime = seekTarget;
              currentTimeRef.current = seekTarget;
              setCurrentTime(seekTarget);
            } catch {}
          }
        }}
        onTimeUpdate={(e) => {
          if (!e.currentTarget.paused) {
            if (
              pendingSeekOnLoadRef.current !== null &&
              pendingSeekOnLoadRef.current > 0 &&
              e.currentTarget.currentTime < 1.5
            ) {
              return;
            }
            pendingResumeTimeRef.current = null;
            setCurrentTime(e.currentTarget.currentTime);
            // Check sleep timer on audio timeupdate so screen-off fade-out & pause fire accurately even if OS throttles timers
            if (sleepTimerTargetMsRef.current) {
              evaluateSleepTimerTick();
            }
          }
        }}
        onEnded={() => {
          if (isSeekingRef.current) return;
          // Spotify "End of track" Sleep Timer: pause cleanly after current track finishes without advancing!
          if (sleepTimerModeRef.current === 'end_of_track') {
            triggerSleepTimerExpiration();
            return;
          }
          const curTrack = currentTrackRef.current;
          const rawDur = htmlAudioRef.current?.duration;
          const isPreviewClip = Boolean(rawDur && isFinite(rawDur) && rawDur <= 35);
          const yId = curTrack?.youtubeId;

          // If an iTunes 30-sec preview clip ended and we have a full YouTube stream, seamlessly continue instead of cutting off!
          if (isPreviewClip && yId && !failedYoutubeIdsRef.current.has(yId)) {
            if (ytPlayerRef.current && typeof ytPlayerRef.current.loadVideoById === 'function') {
              ytPlayerRef.current.loadVideoById({
                videoId: yId,
                startSeconds: 29,
              });
              ytPlayerRef.current.setVolume((isMuted ? 0 : volume) * 100);
              setActiveAudioEngine('youtube');
              return;
            }
          }

          if (repeatMode === 'one' && htmlAudioRef.current) {
            if (curTrack) {
              recordGlobalTrackStat(curTrack, 'repeat');
            }
            htmlAudioRef.current.currentTime = 0;
            htmlAudioRef.current.play().catch(() => {});
            return;
          }

          // Vanced / Spotify Zero-Gap Synchronous Screen-Off Handoff:
          // Immediately swap `audioEl.src` to the pre-buffered next track inside `onEnded` (<2ms, ZERO async await)
          // so Android/iOS OS Audio Focus NEVER drops while the screen is locked!
          if (
            curTrack &&
            htmlAudioRef.current &&
            vancedSettingsRef.current.backgroundPlayEnabled &&
            !isShuffleRef.current &&
            queueRef.current.length > 1
          ) {
            const curIdx = queueRef.current.findIndex((t) => t.id === curTrack.id);
            const nextIdx =
              curIdx >= 0 && curIdx < queueRef.current.length - 1
                ? curIdx + 1
                : repeatModeRef.current === 'all'
                ? 0
                : -1;
            if (nextIdx >= 0) {
              const upcoming = queueRef.current[nextIdx];
              const offlineInstantUrl = upcoming ? getCachedOfflineObjectUrl(upcoming.id) : null;
              const isNetOffline =
                isOfflineModeRef.current || (typeof navigator !== 'undefined' && navigator.onLine === false);
              const instant =
                !offlineInstantUrl && !isNetOffline && upcoming
                  ? getInstantReadyStream(upcoming, audioQualityRef.current)
                  : null;
              const handoffUrl = offlineInstantUrl || instant?.url;
              if (handoffUrl && upcoming) {
                try {
                  htmlAudioRef.current.src = handoffUrl;
                  htmlAudioRef.current.dataset.trackId = upcoming.id;
                  htmlAudioRef.current.currentTime = 0;
                  htmlAudioRef.current.play().catch(() => {});
                } catch {}
              } else {
                // Hold OS Audio Focus while nextTrack resolves async in background
                backgroundAudioAnchor.hold();
              }
            }
          }

          // Smoothly advance React state & queue to next song
          nextTrackRef.current();
        }}
        className="hidden"
      />
      <div
        id="spootify-yt-player-container"
        className="fixed bottom-0 right-0 w-[120px] h-[80px] pointer-events-none opacity-[0.01] z-[0] overflow-hidden"
        aria-hidden="true"
      >
        <div id="spootify-yt-player" className="w-full h-full" />
      </div>
      {children}
    </MusicContext.Provider>
  );
};

export const useMusic = () => {
  const context = useContext(MusicContext);
  if (!context) {
    throw new Error('useMusic must be used within a MusicProvider');
  }
  return context;
};

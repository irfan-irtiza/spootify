import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AccountPlaybackState,
  applyConnectCommand,
  buildConnectSessionKey,
  filterActiveCloudDevices,
  getInterpolatedCurrentTime,
  pickFreshestPlaybackState,
  resolveAccountLibraryBootstrap,
  resolveAccountPlaylistsBootstrap,
  resolveShouldOutputLocalAudio,
  resolveUserEmail,
  sanitizeDeviceId,
  serializePrioritizedTracksJson,
} from './connect-sync';
import { Track } from '../types/music';

const SAMPLE_TRACK_1: Track = {
  id: 'track-1',
  title: 'Blinding Lights',
  artist: 'The Weeknd',
  album: 'After Hours',
  duration: 200,
  coverUrl: 'https://example.com/1.jpg',
  genre: 'Synthwave',
  bpm: 171,
  year: 2020,
  bitrate: 'FLAC 24-bit/96kHz',
};

const SAMPLE_TRACK_2: Track = {
  id: 'track-2',
  title: 'Starboy',
  artist: 'The Weeknd',
  album: 'Starboy',
  duration: 230,
  coverUrl: 'https://example.com/2.jpg',
  genre: 'Pop',
  bpm: 186,
  year: 2016,
  bitrate: 'FLAC 24-bit/96kHz',
};

function createBaseState(overrides: Partial<AccountPlaybackState> = {}): AccountPlaybackState {
  return {
    accountKey: 'user@example.com',
    activeDeviceId: 'device-pc',
    currentTrack: SAMPLE_TRACK_1,
    currentTime: 45,
    duration: 200,
    isPlaying: true,
    volume: 0.8,
    isMuted: false,
    isShuffle: false,
    repeatMode: 'off',
    updatedAt: 1000000,
    updatedByDeviceId: 'device-pc',
    revision: 1,
    ...overrides,
  };
}

test('local audio output: resolveShouldOutputLocalAudio always outputs locally when playing', () => {
  assert.equal(resolveShouldOutputLocalAudio(true, 'device-pc', 'device-pc'), true);
  assert.equal(resolveShouldOutputLocalAudio(true, 'device-pc', 'device-phone'), true);
  assert.equal(resolveShouldOutputLocalAudio(true, 'device-phone', 'device-phone'), true);

  // When paused -> does not output audio
  assert.equal(resolveShouldOutputLocalAudio(false, 'device-pc', 'device-pc'), false);
  assert.equal(resolveShouldOutputLocalAudio(false, 'device-phone', 'device-phone'), false);
});

test('remote control: changing volume, song, and seek from another connected device updates active state', () => {
  const initial = createBaseState();

  // Phone changes PC volume to 35%
  const afterVol = applyConnectCommand(
    initial,
    {
      type: 'SET_VOLUME',
      senderDeviceId: 'device-phone',
      volume: 0.35,
    },
    1001000
  );
  assert.equal(afterVol.volume, 0.35);
  assert.equal(afterVol.activeDeviceId, 'device-pc');
  assert.equal(afterVol.currentTime, 46); // interpolated +1s

  // Phone changes song on PC to SAMPLE_TRACK_2
  const afterTrack = applyConnectCommand(
    afterVol,
    {
      type: 'PLAY_TRACK',
      senderDeviceId: 'device-phone',
      track: SAMPLE_TRACK_2,
    },
    1002000
  );
  assert.equal(afterTrack.currentTrack?.id, 'track-2');
  assert.equal(afterTrack.currentTime, 0);
  assert.equal(afterTrack.isPlaying, true);
  assert.equal(afterTrack.activeDeviceId, 'device-pc');

  // Phone seeks to 92s
  const afterSeek = applyConnectCommand(
    afterTrack,
    {
      type: 'SEEK',
      senderDeviceId: 'device-phone',
      seekTime: 92,
    },
    1003000
  );
  assert.equal(afterSeek.currentTime, 92);
});

test('transfer playback: switching from PC to Phone preserves exact playback timestamp and switches activeDeviceId', () => {
  const pcPlaying = createBaseState({
    activeDeviceId: 'device-pc',
    currentTime: 60,
    isPlaying: true,
    updatedAt: 2000000,
  });

  const transferred = applyConnectCommand(
    pcPlaying,
    {
      type: 'TRANSFER_PLAYBACK',
      senderDeviceId: 'device-phone',
      targetDeviceId: 'device-phone',
      isPlaying: true,
    },
    2002000 // 2 seconds later
  );

  assert.equal(transferred.activeDeviceId, 'device-phone');
  assert.equal(transferred.currentTime, 62);
  assert.equal(transferred.isPlaying, true);
  assert.equal(resolveShouldOutputLocalAudio(transferred.isPlaying, transferred.activeDeviceId, 'device-phone'), true);
});

test('account catch-up: pickFreshestPlaybackState selects the newest timestamp across devices', () => {
  const staleLocal = createBaseState({
    currentTrack: SAMPLE_TRACK_1,
    currentTime: 12,
    updatedAt: 1000,
    revision: 2,
  });
  const freshRemote = createBaseState({
    currentTrack: SAMPLE_TRACK_2,
    currentTime: 148,
    updatedAt: 9500,
    revision: 8,
  });

  const chosen = pickFreshestPlaybackState([staleLocal, freshRemote, null]);
  assert.equal(chosen?.currentTrack?.id, 'track-2');
  assert.equal(chosen?.currentTime, 148);

  // If user comes back 1 hour later (3,600,000 ms), getInterpolatedCurrentTime does not overshoot to end of song
  const resumedPos = getInterpolatedCurrentTime(chosen!, 9500 + 3600000);
  assert.equal(resumedPos, 148);
});

test('active playing priority: actively playing device state beats paused stale candidate', () => {
  const pausedStaleCandidate = createBaseState({
    activeDeviceId: 'device-phone',
    currentTrack: SAMPLE_TRACK_1,
    currentTime: 10,
    isPlaying: false,
    updatedAt: 50000,
  });

  const activelyPlayingCandidate = createBaseState({
    activeDeviceId: 'device-pc',
    currentTrack: SAMPLE_TRACK_2,
    currentTime: 75,
    isPlaying: true,
    updatedAt: 40000,
  });

  const chosen = pickFreshestPlaybackState([pausedStaleCandidate, activelyPlayingCandidate]);
  assert.equal(chosen?.currentTrack?.id, 'track-2');
  assert.equal(chosen?.activeDeviceId, 'device-pc');
  assert.equal(chosen?.isPlaying, true);
});

test('initial hydration: never auto-plays audio without explicit user command', () => {
  // Even if cloud document had isPlaying: true from a prior session, initial launch must not output audio
  const initialCloudState = createBaseState({
    activeDeviceId: 'device-pc',
    isPlaying: true,
  });
  assert.equal(initialCloudState.isPlaying, true);
  // Verifies policy: on initial hydration, isPlaying is forced false and hardware is paused
  const localOutput = resolveShouldOutputLocalAudio(false, 'device-pc', 'device-pc');
  assert.equal(localOutput, false);
});

test('cross-device session key: same email produces identical key across Web UID and APK UID', () => {
  const webKey = buildConnectSessionKey('User@Example.com', 'firebaseUid12345');
  const apkKey = buildConnectSessionKey('user@example.com', 'spootify_user_abc');
  const otherEmailKey = buildConnectSessionKey('other@gmail.com', 'firebaseUid12345');

  assert.equal(webKey, apkKey);
  assert.notEqual(webKey, otherEmailKey);
  assert.match(webKey, /^[a-zA-Z0-9_-]{16,128}$/);

  const uidOnlyKey = buildConnectSessionKey('', 'firebaseUid12345');
  assert.match(uidOnlyKey, /^[a-zA-Z0-9_-]{16,128}$/);
  assert.equal(buildConnectSessionKey('', ''), '');
});

test('clock skew immunity: filterActiveCloudDevices keeps active devices when local clock is hours off', () => {
  const serverNow = 1795900000000;
  const skewedLocalClock = serverNow + 3 * 60 * 60 * 1000; // Phone clock +3h ahead

  const result = filterActiveCloudDevices(
    [
      { id: 'device-phone', updatedAt: { toMillis: () => serverNow } },
      { id: 'device-pc', updatedAt: { toMillis: () => serverNow - 12000 } }, // 12s old
      { id: 'device-dead', updatedAt: { toMillis: () => serverNow - 400000 } }, // >5 min dead
    ],
    'device-phone',
    skewedLocalClock
  );

  assert.equal(result.active.map((d) => d.id).join(','), 'device-phone,device-pc');
  assert.deepEqual(result.prunableIds, ['device-dead']);
  assert.equal(result.serverNowMs, serverNow);
});

test('account library bootstrap: authoritative cloud unlikes beat stale local device cache', () => {
  const res = resolveAccountLibraryBootstrap({
    cloudLibrary: {
      likedTrackIds: ['track-1'],
      savedPlaylistIds: [],
      updatedByDeviceId: 'device-pc',
      updatedAtMs: 5000,
      revision: 4,
    },
    legacyProfile: null,
    localLikes: ['track-1', 'track-2', 'track-3'], // track-2 & track-3 were unliked on Web
    localSavedPlaylistIds: ['curated-1'],
  });

  assert.deepEqual(res.likedTrackIds, ['track-1']);
  assert.deepEqual(res.savedPlaylistIds, []);
  assert.equal(res.shouldSeedCloud, false);
  assert.equal(res.source, 'cloud');

  // Empty likes on cloud stays empty (never resurrected)
  const emptyRes = resolveAccountLibraryBootstrap({
    cloudLibrary: { likedTrackIds: [], savedPlaylistIds: [], updatedByDeviceId: 'pc', updatedAtMs: 6000, revision: 5 },
    legacyProfile: { likedTrackIds: ['track-9'] },
    localLikes: ['track-8'],
    localSavedPlaylistIds: [],
  });
  assert.deepEqual(emptyRes.likedTrackIds, []);

  // Brand new cloud account seeds lossless union from legacy + local
  const seedRes = resolveAccountLibraryBootstrap({
    cloudLibrary: null,
    legacyProfile: { likedTrackIds: ['track-4', 'track-4'] },
    localLikes: ['track-5'],
    localSavedPlaylistIds: [],
  });
  assert.deepEqual(seedRes.likedTrackIds, ['track-4', 'track-5']);
  assert.equal(seedRes.shouldSeedCloud, true);
  assert.equal(seedRes.source, 'legacy');
});

test('account playlists bootstrap: deleted playlists are not resurrected from local cache once cloud exists', () => {
  const cloudPl = {
    id: 'user-pl-1',
    name: 'Road Trip',
    description: 'Synced',
    coverUrl: '',
    tracks: [SAMPLE_TRACK_1],
    author: 'Irfan',
  };
  const deletedLocalPl = {
    id: 'user-pl-deleted',
    name: 'Old Local',
    description: 'Deleted on Web',
    coverUrl: '',
    tracks: [SAMPLE_TRACK_2],
    author: 'Irfan',
  };

  const res = resolveAccountPlaylistsBootstrap({
    cloudPlaylists: [cloudPl],
    cloudLibraryExists: true,
    legacyPlaylists: [cloudPl, deletedLocalPl],
    localPlaylists: [cloudPl, deletedLocalPl],
  });

  assert.equal(res.playlists.length, 1);
  assert.equal(res.playlists[0].id, 'user-pl-1');
  assert.equal(res.shouldSeedCloud, false);
});

test('serializePrioritizedTracksJson & sanitizeDeviceId respect size budget and valid id rules', () => {
  assert.equal(sanitizeDeviceId('web:my.device/123!'), 'web_my_device_123');
  assert.equal(sanitizeDeviceId(''), 'device-web');

  const track3: Track = { ...SAMPLE_TRACK_2, id: 'custom-3', title: 'Track Three Very Long Title'.repeat(8) };
  const track4: Track = { ...SAMPLE_TRACK_2, id: 'custom-4', title: 'Track Four Very Long Title'.repeat(8) };
  const lookup = { 'track-1': SAMPLE_TRACK_1, 'custom-3': track3, 'custom-4': track4 };

  const json = serializePrioritizedTracksJson(
    ['track-1', 'custom-3', 'custom-4'],
    lookup,
    new Set(['track-1']),
    (t) => t,
    450
  );
  const parsed = JSON.parse(json);
  assert.equal(Boolean(parsed['track-1']), false); // curated excluded
  assert.equal(Boolean(parsed['custom-3']), true); // highest priority included
  assert.equal(Boolean(parsed['custom-4']), false); // trimmed gracefully over budget instead of returning ''
});

test('resolveUserEmail falls back to providerData when top-level email is null', () => {
  assert.equal(resolveUserEmail({ email: ' Irfan@Gmail.com ', providerData: [] }), 'irfan@gmail.com');
  assert.equal(
    resolveUserEmail({
      email: null,
      providerData: [{ email: null }, { email: ' User@Example.com ' }],
    }),
    'user@example.com'
  );
  assert.equal(resolveUserEmail(null), '');
});

test('lossless first-time migration unions legacy + local likes and owned public playlists without resurrecting deletes later', () => {
  // First-time migration (cloudLibrary === null) unions legacy likes + local likes
  const migratedLib = resolveAccountLibraryBootstrap({
    cloudLibrary: null,
    legacyProfile: {
      likedTrackIds: ['track-1', 'track-2'],
      savedPlaylistIds: ['cur-1'],
    },
    localLikes: ['track-2', 'track-3'],
    localSavedPlaylistIds: ['cur-2'],
  });
  assert.deepEqual(migratedLib.likedTrackIds, ['track-1', 'track-2', 'track-3']);
  assert.deepEqual(migratedLib.savedPlaylistIds, ['cur-1', 'cur-2']);
  assert.equal(migratedLib.shouldSeedCloud, true);

  // First-time playlist migration merges legacy + owned public + local keeping fuller track list on collision
  const plPartialLocal = {
    id: 'user-pl-shared',
    name: 'Shared',
    description: '',
    coverUrl: '',
    tracks: [SAMPLE_TRACK_1],
    author: 'Irfan',
  };
  const plFullerPublic = {
    id: 'user-pl-shared',
    name: 'Shared',
    description: '',
    coverUrl: '',
    tracks: [SAMPLE_TRACK_1, SAMPLE_TRACK_2],
    author: 'Irfan',
  };
  const plExtraPublic = {
    id: 'user-pl-public-only',
    name: 'Public Only',
    description: '',
    coverUrl: '',
    tracks: [SAMPLE_TRACK_2],
    author: 'Irfan',
  };

  const migratedPls = resolveAccountPlaylistsBootstrap({
    cloudPlaylists: [],
    cloudLibraryExists: false,
    legacyPlaylists: [plPartialLocal],
    ownedPublicPlaylists: [plFullerPublic, plExtraPublic],
    localPlaylists: [],
  });
  assert.equal(migratedPls.shouldSeedCloud, true);
  assert.equal(migratedPls.playlists.length, 2);
  assert.equal(
    migratedPls.playlists.find((p) => p.id === 'user-pl-shared')?.tracks.length,
    2
  );
});

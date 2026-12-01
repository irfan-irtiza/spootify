import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyTouchSwipe,
  detectApkOrStandaloneEnvironment,
  getTopOpenOverlay,
  NavigationRouteState,
  OverlayStateSnapshot,
  pushNavigationRoute,
  resolveBackButtonAction,
} from './apk-navigation';
import {
  buildMediaSessionMetadata,
  buildServiceWorkerNotificationPayload,
  computeSafeMediaPositionState,
} from './media-notification';
import { registerNativeRemoteActionListener } from './native-bridge';
import { Track } from '../types/music';

const EMPTY_OVERLAYS: OverlayStateSnapshot = {
  isAddToPlaylistModalOpen: false,
  isShareModalOpen: false,
  isAuthModalOpen: false,
  isApkModalOpen: false,
  isCreatePlaylistModalOpen: false,
  isSleepTimerModalOpen: false,
  isDeviceModalOpen: false,
  isJamModalOpen: false,
  isEqualizerOpen: false,
  isSettingsOpen: false,
  isAIDiscoveryOpen: false,
  isLyricsOpen: false,
  isVideoCanvasOpen: false,
  isMobileDrawerOpen: false,
  isMobilePlayerOpen: false,
};

test('Android hardware back button closes SleepTimerModal before MobileNowPlayingSheet', () => {
  const overlays: OverlayStateSnapshot = {
    ...EMPTY_OVERLAYS,
    isMobilePlayerOpen: true,
    isSleepTimerModalOpen: true,
  };
  const step1 = resolveBackButtonAction(overlays, [{ view: 'home', playlistId: null }]);
  assert.deepEqual(step1, { action: 'CLOSE_OVERLAY', overlay: 'isSleepTimerModalOpen' });
});

test('Android hardware back button closes open modals before collapsing MobileNowPlayingSheet', () => {
  const overlays: OverlayStateSnapshot = {
    ...EMPTY_OVERLAYS,
    isMobilePlayerOpen: true,
    isLyricsOpen: true,
    isDeviceModalOpen: true,
  };

  // 1st Back press: closes DeviceModal
  const step1 = resolveBackButtonAction(overlays, [{ view: 'home', playlistId: null }]);
  assert.deepEqual(step1, { action: 'CLOSE_OVERLAY', overlay: 'isDeviceModalOpen' });

  // 2nd Back press: closes LyricsModal
  const step2 = resolveBackButtonAction(
    { ...overlays, isDeviceModalOpen: false },
    [{ view: 'home', playlistId: null }]
  );
  assert.deepEqual(step2, { action: 'CLOSE_OVERLAY', overlay: 'isLyricsOpen' });

  // 3rd Back press: minimizes Fullscreen MobileNowPlayingSheet
  const step3 = resolveBackButtonAction(
    { ...overlays, isDeviceModalOpen: false, isLyricsOpen: false },
    [{ view: 'home', playlistId: null }]
  );
  assert.deepEqual(step3, { action: 'CLOSE_OVERLAY', overlay: 'isMobilePlayerOpen' });
});

test('Android hardware back button navigates back through view history stack like Spootify', () => {
  let stack: NavigationRouteState[] = [{ view: 'home', playlistId: null }];
  stack = pushNavigationRoute(stack, { view: 'search', playlistId: null });
  stack = pushNavigationRoute(stack, { view: 'library', playlistId: null });
  stack = pushNavigationRoute(stack, { view: 'playlist', playlistId: 'pl-chill' });
  // Duplicate consecutive push should be ignored
  stack = pushNavigationRoute(stack, { view: 'playlist', playlistId: 'pl-chill' });
  assert.equal(stack.length, 4);

  // Back from playlist -> library
  const back1 = resolveBackButtonAction(EMPTY_OVERLAYS, stack);
  assert.equal(back1.action, 'NAVIGATE_VIEW');
  if (back1.action === 'NAVIGATE_VIEW') {
    assert.deepEqual(back1.target, { view: 'library', playlistId: null });
    stack = back1.nextStack;
  }

  // Back from library -> search
  const back2 = resolveBackButtonAction(EMPTY_OVERLAYS, stack);
  assert.equal(back2.action, 'NAVIGATE_VIEW');
  if (back2.action === 'NAVIGATE_VIEW') {
    assert.deepEqual(back2.target, { view: 'search', playlistId: null });
    stack = back2.nextStack;
  }

  // Back from search -> home
  const back3 = resolveBackButtonAction(EMPTY_OVERLAYS, stack);
  assert.equal(back3.action, 'NAVIGATE_VIEW');
  if (back3.action === 'NAVIGATE_VIEW') {
    assert.deepEqual(back3.target, { view: 'home', playlistId: null });
    stack = back3.nextStack;
  }

  // Back at root 'home' -> AT_ROOT_GUARD
  const backRoot = resolveBackButtonAction(EMPTY_OVERLAYS, stack);
  assert.deepEqual(backRoot, {
    action: 'AT_ROOT_GUARD',
    target: { view: 'home', playlistId: null },
  });
});

test('classifyTouchSwipe detects vertical sheet collapse/expand and horizontal track skips', () => {
  assert.equal(classifyTouchSwipe(0, 95, 220), 'SWIPE_DOWN');
  assert.equal(classifyTouchSwipe(0, -85, 200), 'SWIPE_UP');
  assert.equal(classifyTouchSwipe(-90, 10, 180), 'SWIPE_LEFT');
  assert.equal(classifyTouchSwipe(90, -5, 180), 'SWIPE_RIGHT');
  assert.equal(classifyTouchSwipe(10, 12, 180), 'NONE');
  assert.equal(classifyTouchSwipe(0, 120, 1200), 'NONE'); // too slow (drag, not swipe)
});

test('detectApkOrStandaloneEnvironment identifies SpootifyAPK WebView and standalone mode', () => {
  const apkEnv = detectApkOrStandaloneEnvironment(
    'Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 SpootifyAPK/3.0',
    '?apk=1',
    false
  );
  assert.equal(apkEnv.isApkWebView, true);
  assert.equal(apkEnv.isStandaloneApp, true);
  assert.equal(apkEnv.isAndroidDevice, true);

  const webEnv = detectApkOrStandaloneEnvironment(
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    '',
    false
  );
  assert.equal(webEnv.isApkWebView, false);
  assert.equal(webEnv.isStandaloneApp, false);
  assert.equal(webEnv.isAndroidDevice, false);
});

test('MediaSession and ServiceWorker notification builders produce valid Android metadata & clamped position state', () => {
  const sampleTrack: Track = {
    id: 'track-test-1',
    title: 'Blinding Lights',
    artist: 'The Weeknd',
    album: 'After Hours',
    duration: 200,
    coverUrl: 'https://example.com/cover.jpg',
    genre: 'Synthwave',
    bpm: 171,
    year: 2020,
    bitrate: '24-bit/96kHz FLAC',
    isLossless: true,
  };

  const meta = buildMediaSessionMetadata(sampleTrack, 'This Phone (Android)');
  assert.equal(meta.title, 'Blinding Lights');
  assert.equal(meta.artist, 'The Weeknd');
  assert.equal(meta.album, 'After Hours · This Phone (Android)');
  assert.equal(meta.artwork.length, 6);
  assert.equal(meta.artwork[5].sizes, '512x512');
  assert.ok(meta.artwork.every((a) => a.src === 'https://example.com/cover.jpg'));

  // Position state clamps out-of-range position so Android MediaSession never throws
  const clampedPos = computeSafeMediaPositionState(245, 200, true);
  assert.deepEqual(clampedPos, {
    duration: 200,
    playbackRate: 1,
    position: 200,
  });

  const swPayload = buildServiceWorkerNotificationPayload(sampleTrack, true, 42.6, 200, 'This Phone');
  assert.equal(swPayload.type, 'SPOOTIFY_NOW_PLAYING_NOTIFICATION');
  assert.equal(swPayload.currentTime, 43);
  assert.equal(swPayload.duration, 200);

  const fallbackMeta = buildMediaSessionMetadata({ ...sampleTrack, album: '' });
  assert.equal(fallbackMeta.album, 'Spootify');

  const liveCoverTrack: Track = {
    ...sampleTrack,
    id: 'track-4',
    title: 'Die With A Smile',
    artist: 'Lady Gaga, Bruno Mars',
    album: 'Die With A Smile - Single',
    coverUrl:
      'https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/11/ae/f2/11aef294-f57c-bab9-c9fc-529162984e62/24UMGIM85348.rgb.jpg/600x600bb.jpg',
  };
  const liveMeta = buildMediaSessionMetadata(liveCoverTrack);
  assert.equal(liveMeta.artwork[0].src, liveCoverTrack.coverUrl);
  assert.equal(liveMeta.artwork[0].type, 'image/jpeg');
  assert.ok(!liveMeta.artwork[0].src.includes('pwa-512x512.png'));
});

test('registerNativeRemoteActionListener dispatches toggleLike, close, and transport actions via __spootifyRemoteAction', () => {
  const prevWindow = (globalThis as any).window;
  const mockWindow: any = {};
  (globalThis as any).window = mockWindow;

  const events: string[] = [];
  const unregister = registerNativeRemoteActionListener({
    onPlay: () => events.push('play'),
    onPause: () => events.push('pause'),
    onNext: () => events.push('next'),
    onPrev: () => events.push('prev'),
    onSeek: (sec) => events.push(`seek:${sec}`),
    onToggleLike: () => events.push('toggleLike'),
    onClose: () => events.push('close'),
  });

  try {
    mockWindow.__spootifyRemoteAction('toggleLike');
    mockWindow.__spootifyRemoteAction('prev');
    mockWindow.__spootifyRemoteAction('play');
    mockWindow.__spootifyRemoteAction('pause');
    mockWindow.__spootifyRemoteAction('next');
    mockWindow.__spootifyRemoteAction('seek:42');
    mockWindow.__spootifyRemoteAction('close');

    assert.deepEqual(events, [
      'toggleLike',
      'prev',
      'play',
      'pause',
      'next',
      'seek:42',
      'close',
    ]);

    events.length = 0;
    mockWindow.__spootifyRemoteAction('toggleLike', 101);
    mockWindow.__spootifyRemoteAction('toggleLike', 101);
    mockWindow.__spootifyRemoteAction('next', 102);
    mockWindow.__spootifyRemoteAction('next', 102);
    mockWindow.__spootifyRemoteAction('pause', 103);
    assert.deepEqual(events, ['toggleLike', 'next', 'pause']);
  } finally {
    unregister();
    assert.equal(mockWindow.__spootifyRemoteAction, undefined);
    (globalThis as any).window = prevWindow;
  }
});

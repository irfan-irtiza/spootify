/**
 * Pure state machine and helpers for Spootify-style Android APK & Mobile navigation:
 * - Layered modal/sheet dismissal on Android hardware Back button (popstate)
 * - View history stack navigation (Home <-> Search <-> Liked <-> Library <-> Playlist)
 * - Touch swipe gesture detection (swipe down to collapse Now Playing sheet, swipe left/right to skip tracks)
 */

export interface NavigationRouteState {
  view: string;
  playlistId: string | null;
}

export interface OverlayStateSnapshot {
  isReportModalOpen?: boolean;
  isAddToPlaylistModalOpen: boolean;
  isShareModalOpen: boolean;
  isAuthModalOpen: boolean;
  isApkModalOpen: boolean;
  isCreatePlaylistModalOpen: boolean;
  isSpotifyImportOpen?: boolean;
  isSleepTimerModalOpen?: boolean;
  isDeviceModalOpen: boolean;
  isJamModalOpen: boolean;
  isEqualizerOpen: boolean;
  isSettingsOpen: boolean;
  isAIDiscoveryOpen: boolean;
  isLyricsOpen: boolean;
  isVideoCanvasOpen: boolean;
  isMobileDrawerOpen: boolean;
  isMobilePlayerOpen: boolean;
}

export type BackNavigationDecision =
  | { action: 'CLOSE_OVERLAY'; overlay: keyof OverlayStateSnapshot }
  | { action: 'NAVIGATE_VIEW'; target: NavigationRouteState; nextStack: NavigationRouteState[] }
  | { action: 'AT_ROOT_GUARD'; target: NavigationRouteState };

const OVERLAY_PRIORITY_ORDER: (keyof OverlayStateSnapshot)[] = [
  'isReportModalOpen',
  'isAddToPlaylistModalOpen',
  'isShareModalOpen',
  'isAuthModalOpen',
  'isApkModalOpen',
  'isCreatePlaylistModalOpen',
  'isSpotifyImportOpen',
  'isSleepTimerModalOpen',
  'isDeviceModalOpen',
  'isJamModalOpen',
  'isEqualizerOpen',
  'isSettingsOpen',
  'isAIDiscoveryOpen',
  'isLyricsOpen',
  'isVideoCanvasOpen',
  'isMobileDrawerOpen',
  'isMobilePlayerOpen',
];

/**
 * Returns the highest-priority open overlay or modal that should be closed first
 * when the user presses the Android hardware Back button.
 */
export function getTopOpenOverlay(overlays: OverlayStateSnapshot): keyof OverlayStateSnapshot | null {
  for (const key of OVERLAY_PRIORITY_ORDER) {
    if (overlays[key]) {
      return key;
    }
  }
  return null;
}

/**
 * Pushes a new route onto the navigation history stack, avoiding consecutive duplicates.
 */
export function pushNavigationRoute(
  stack: NavigationRouteState[],
  nextRoute: NavigationRouteState,
  maxDepth: number = 25
): NavigationRouteState[] {
  const current = stack[stack.length - 1];
  if (
    current &&
    current.view === nextRoute.view &&
    (current.playlistId || null) === (nextRoute.playlistId || null)
  ) {
    return stack;
  }
  const updated = [...stack, { view: nextRoute.view, playlistId: nextRoute.playlistId || null }];
  if (updated.length > maxDepth) {
    return updated.slice(updated.length - maxDepth);
  }
  return updated;
}

/**
 * Resolves what should happen when the Android hardware Back button (or browser back) is pressed.
 * Follows exact Spootify Android behavior:
 * 1. If any modal, drawer, lyrics view, or Full-Screen Now Playing sheet is open, close the top one.
 * 2. Otherwise, pop the view navigation stack to return to the previous tab/playlist.
 * 3. If already at the root ('home') with no previous history, stay on 'home' (AT_ROOT_GUARD).
 */
export function resolveBackButtonAction(
  overlays: OverlayStateSnapshot,
  historyStack: NavigationRouteState[]
): BackNavigationDecision {
  const topOverlay = getTopOpenOverlay(overlays);
  if (topOverlay) {
    return {
      action: 'CLOSE_OVERLAY',
      overlay: topOverlay,
    };
  }

  if (historyStack.length > 1) {
    const nextStack = historyStack.slice(0, -1);
    const target = nextStack[nextStack.length - 1];
    return {
      action: 'NAVIGATE_VIEW',
      target,
      nextStack,
    };
  }

  const current = historyStack[0] || { view: 'home', playlistId: null };
  if (current.view !== 'home' || current.playlistId !== null) {
    const homeRoute: NavigationRouteState = { view: 'home', playlistId: null };
    return {
      action: 'NAVIGATE_VIEW',
      target: homeRoute,
      nextStack: [homeRoute],
    };
  }

  return {
    action: 'AT_ROOT_GUARD',
    target: { view: 'home', playlistId: null },
  };
}

export type SwipeGestureResult = 'SWIPE_DOWN' | 'SWIPE_UP' | 'SWIPE_LEFT' | 'SWIPE_RIGHT' | 'NONE';

/**
 * Evaluates a touch gesture delta (dx, dy) for Spootify mobile player interactions:
 * - SWIPE_DOWN: minimizes the full-screen Now Playing sheet
 * - SWIPE_UP: expands the floating mini-player into full-screen Now Playing
 * - SWIPE_LEFT: skips to next track
 * - SWIPE_RIGHT: skips to previous track
 */
export function classifyTouchSwipe(
  deltaX: number,
  deltaY: number,
  elapsedMs: number = 250
): SwipeGestureResult {
  if (elapsedMs > 900) return 'NONE';

  const absX = Math.abs(deltaX);
  const absY = Math.abs(deltaY);

  // Horizontal swipe (track skip on mini-player or album artwork)
  if (absX >= 52 && absX > absY * 1.25) {
    return deltaX < 0 ? 'SWIPE_LEFT' : 'SWIPE_RIGHT';
  }

  // Vertical swipe (expand mini-player or collapse full-screen Now Playing sheet)
  if (absY >= 56 && absY > absX * 1.25) {
    return deltaY > 0 ? 'SWIPE_DOWN' : 'SWIPE_UP';
  }

  return 'NONE';
}

/**
 * Detects whether the app is currently running inside the Spootify Android APK WebView
 * or as an installed standalone PWA/WebAPK.
 */
export function detectApkOrStandaloneEnvironment(
  userAgent: string = '',
  searchParams: string = '',
  isStandaloneDisplayMode: boolean = false
): {
  isApkWebView: boolean;
  isStandaloneApp: boolean;
  isAndroidDevice: boolean;
} {
  const ua = userAgent || '';
  const params = new URLSearchParams(searchParams || '');
  const isAndroidDevice = /Android/i.test(ua);
  const isApkWebView =
    params.get('apk') === '1' ||
    /SpootifyAPK|; wv\)/i.test(ua);
  const isStandaloneApp = isApkWebView || isStandaloneDisplayMode;

  return {
    isApkWebView,
    isStandaloneApp,
    isAndroidDevice,
  };
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { MusicProvider, useMusic } from './context/MusicContext';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { MainViews } from './components/MainViews';
import { RightPanel } from './components/RightPanel';
import { PlayerBar } from './components/PlayerBar';
import { DeviceModal } from './components/DeviceModal';
import { GoogleAuthModal } from './components/GoogleAuthModal';
import { AppUpdateModal } from './components/AppUpdateModal';
import { MobileNowPlayingSheet } from './components/MobileNowPlayingSheet';
import { SleepTimerModal } from './components/SleepTimerModal';
import { SpootifyLogo } from './components/SpootifyLogo';
import { LyricsModal } from './components/LyricsModal';
import { EqualizerModal } from './components/EqualizerModal';
import { JamModal } from './components/JamModal';
import { AIDiscoveryModal } from './components/AIDiscoveryModal';
import { SettingsModal } from './components/SettingsModal';
import { ShareModal } from './components/ShareModal';
import { LegalModal } from './components/LegalModal';
import { ApkDownloadModal } from './components/ApkDownloadModal';
import { UploadReleaseModal } from './components/UploadReleaseModal';
import { PlaylistCustomizationModal } from './components/PlaylistCustomizationModal';
import { AddToPlaylistModal } from './components/AddToPlaylistModal';
import { SpotifyImportModal } from './components/SpotifyImportModal';
import { ReportTrackModal } from './components/ReportTrackModal';
import { Playlist } from './types/music';
import {
  checkForAppUpdate,
  AppVersionInfo,
  performHardRefresh,
  sendUpdatePushNotification,
} from './utils/apk-updater';
import {
  subscribeToSpootifyWebPush,
  isWebPushSupported,
  getNotificationPermissionState,
} from './utils/web-push-client';
import {
  NavigationRouteState,
  OverlayStateSnapshot,
  pushNavigationRoute,
  resolveBackButtonAction,
} from './utils/apk-navigation';
import { handleImageFallback, getTrackCover } from './utils/player-logic';
import { getInitialNetworkSnapshot } from './utils/network-monitor';
import { Tv, X, Play, Pause, Maximize2, Minimize2, ArrowLeft } from 'lucide-react';

function SpootifyShell() {
  const [currentView, setCurrentView] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const initialView = params.get('view');
      if (initialView && ['home', 'search', 'liked', 'library', 'downloaded'].includes(initialView)) {
        return initialView;
      }
      try {
        if (getInitialNetworkSnapshot().isWeakOrOffline) {
          const savedDl =
            localStorage.getItem('spootify_offline_tracks_v2') ||
            localStorage.getItem('spootify_offline_tracks');
          const parsed = savedDl ? JSON.parse(savedDl) : [];
          if (Array.isArray(parsed) && parsed.length > 0) {
            return 'downloaded';
          }
        }
      } catch {}
    }
    return 'home';
  });
  const [selectedPlaylist, setSelectedPlaylist] = useState<Playlist | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState<boolean>(false);
  const [isVideoExpanded, setIsVideoExpanded] = useState<boolean>(false);

  const {
    currentTrack,
    isPlaying,
    togglePlay,
    currentTime,
    duration,
    lyrics,
    activeLyricIndex,
    accessibility,
    isVideoCanvasOpen,
    setIsVideoCanvasOpen,
    isLyricsOpen,
    setIsLyricsOpen,
    isEqualizerOpen,
    setIsEqualizerOpen,
    isJamModalOpen,
    setIsJamModalOpen,
    isDeviceModalOpen,
    setIsDeviceModalOpen,
    isAIDiscoveryOpen,
    setIsAIDiscoveryOpen,
    isSettingsOpen,
    setIsSettingsOpen,
    isShareModalOpen,
    setIsShareModalOpen,
    isAuthModalOpen,
    setIsAuthModalOpen,
    isApkModalOpen,
    setIsApkModalOpen,
    isUploadReleaseOpen,
    isCreatePlaylistModalOpen,
    setIsCreatePlaylistModalOpen,
    isSpotifyImportOpen,
    setIsSpotifyImportOpen,
    isAddToPlaylistModalOpen,
    setIsAddToPlaylistModalOpen,
    isReportModalOpen,
    setIsReportModalOpen,
    isSleepTimerModalOpen,
    setIsSleepTimerModalOpen,
    isLegalModalOpen,
    setIsLegalModalOpen,
    isMobilePlayerOpen,
    setIsMobilePlayerOpen,
    isOfflineMode,
    playlists,
    userPlaylists,
    publicPlaylists,
    setRightPanelTab,
    toastMessage,
    showToast,
  } = useMusic();

  // Keep selectedPlaylist updated in sync with userPlaylists and publicPlaylists
  useEffect(() => {
    if (selectedPlaylist) {
      if (/irfan['’]?s\s*hi-?fi\s*mix/i.test(selectedPlaylist.name || '')) {
        setSelectedPlaylist(null);
        setCurrentView('home');
        return;
      }
      const live =
        userPlaylists.find((p) => p.id === selectedPlaylist.id) ||
        publicPlaylists.find((p) => p.id === selectedPlaylist.id) ||
        playlists.find((p) => p.id === selectedPlaylist.id);
      if (live) {
        const liveLen = (live.tracks || []).length;
        const selLen = (selectedPlaylist.tracks || []).length;
        if (
          liveLen !== selLen ||
          live.name !== selectedPlaylist.name ||
          live.description !== selectedPlaylist.description ||
          live.coverUrl !== selectedPlaylist.coverUrl ||
          live.accentColor !== selectedPlaylist.accentColor
        ) {
          setSelectedPlaylist(live);
        }
      }
    }
  }, [userPlaylists, publicPlaylists, playlists, selectedPlaylist]);

  // App Update State (checks version.json on startup & live polling, surfaces subtle Spotify-style update pill)
  const [updateInfo, setUpdateInfo] = useState<AppVersionInfo | null>(null);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState<boolean>(false);
  const [showUpdatePushBanner, setShowUpdatePushBanner] = useState<boolean>(false);
  const [showPushOptInPill, setShowPushOptInPill] = useState<boolean>(() => {
    try {
      if (!isWebPushSupported() || getNotificationPermissionState() !== 'default') return false;
      return localStorage.getItem('spootify_notif_optin_dismissed') !== '1';
    } catch {
      return false;
    }
  });
  const latestUpdateInfoRef = useRef<AppVersionInfo | null>(null);

  // Silently heal/sync background Web Push subscription on boot, auth restore, & foreground
  useEffect(() => {
    const syncIfGranted = () => {
      if (isWebPushSupported() && getNotificationPermissionState() === 'granted') {
        subscribeToSpootifyWebPush({ requestPermission: false }).catch(() => {});
      }
    };
    syncIfGranted();
    const authSyncTimer = window.setTimeout(syncIfGranted, 2500);
    const onVis = () => {
      if (typeof document === 'undefined' || !document.hidden) {
        syncIfGranted();
      }
    };
    window.addEventListener('focus', syncIfGranted);
    window.addEventListener('online', syncIfGranted);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearTimeout(authSyncTimer);
      window.removeEventListener('focus', syncIfGranted);
      window.removeEventListener('online', syncIfGranted);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const isOfflineModeRef = useRef<boolean>(isOfflineMode);
  isOfflineModeRef.current = isOfflineMode;

  useEffect(() => {
    const runLiveUpdateCheck = async (ignoreDismissed = false) => {
      if (
        !ignoreDismissed &&
        (isOfflineModeRef.current || (typeof navigator !== 'undefined' && navigator.onLine === false))
      ) {
        return;
      }
      try {
        if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
          navigator.serviceWorker
            .getRegistration()
            .then((reg) => reg?.update().catch(() => {}))
            .catch(() => {});
        }
        const res = await checkForAppUpdate({ ignoreDismissed });
        if (res.latestVersion) {
          latestUpdateInfoRef.current = res.latestVersion;
        }
        if (res.updateAvailable && res.latestVersion) {
          setUpdateInfo(res.latestVersion);
          setShowUpdatePushBanner(true);
          sendUpdatePushNotification(res.latestVersion).catch(() => {});
        }
      } catch {}
    };

    const timer = setTimeout(() => {
      runLiveUpdateCheck(false);
    }, 1500);

    const pollInterval = window.setInterval(() => {
      if (typeof document === 'undefined' || !document.hidden) {
        runLiveUpdateCheck(false);
      }
    }, 30000);

    const handleVisibilityOrFocus = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      runLiveUpdateCheck(false);
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    window.addEventListener('online', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    const handleSwUpdate = () => {
      runLiveUpdateCheck(false);
    };
    window.addEventListener('spootify-sw-update', handleSwUpdate);

    const handleSwMessage = (ev: MessageEvent) => {
      if (ev.data?.type === 'SPOOTIFY_OPEN_UPDATE_MODAL') {
        runLiveUpdateCheck(true);
        setIsUpdateModalOpen(true);
      }
    };
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
    }

    const handleManualCheck = async () => {
      try {
        const res = await checkForAppUpdate({ ignoreDismissed: true });
        if (res.updateAvailable && res.latestVersion) {
          setUpdateInfo(res.latestVersion);
          setIsUpdateModalOpen(true);
        } else {
          showToast('Up to date');
        }
      } catch {}
    };
    window.addEventListener('spootify-check-update', handleManualCheck);

    return () => {
      if (timer) clearTimeout(timer);
      clearInterval(pollInterval);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      window.removeEventListener('online', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('spootify-sw-update', handleSwUpdate);
      window.removeEventListener('spootify-check-update', handleManualCheck);
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
    };
  }, [showToast]);

  // Spootify-style Android Hardware Back-Button & History Stack Navigation
  const navStackRef = useRef<NavigationRouteState[]>([
    { view: currentView, playlistId: null },
  ]);
  const isHandlingPopStateRef = useRef<boolean>(false);
  const allPlaylistsRef = useRef<Playlist[]>([...userPlaylists, ...playlists]);
  useEffect(() => {
    allPlaylistsRef.current = [...userPlaylists, ...playlists];
  }, [userPlaylists, playlists]);

  const overlaysSnapshot: OverlayStateSnapshot = {
    isReportModalOpen,
    isAddToPlaylistModalOpen,
    isShareModalOpen,
    isAuthModalOpen,
    isApkModalOpen,
    isCreatePlaylistModalOpen,
    isSpotifyImportOpen,
    isSleepTimerModalOpen,
    isDeviceModalOpen,
    isJamModalOpen,
    isEqualizerOpen,
    isSettingsOpen,
    isAIDiscoveryOpen,
    isLyricsOpen,
    isVideoCanvasOpen,
    isMobileDrawerOpen,
    isMobilePlayerOpen,
  };
  const overlaysRef = useRef<OverlayStateSnapshot>(overlaysSnapshot);
  overlaysRef.current = overlaysSnapshot;

  // Record view/playlist transitions onto the navigation stack and browser History API
  useEffect(() => {
    if (isHandlingPopStateRef.current) {
      isHandlingPopStateRef.current = false;
      return;
    }
    const prevTop = navStackRef.current[navStackRef.current.length - 1];
    const nextRoute: NavigationRouteState = {
      view: currentView,
      playlistId: currentView === 'playlist' ? selectedPlaylist?.id || null : null,
    };
    if (
      !prevTop ||
      prevTop.view !== nextRoute.view ||
      (prevTop.playlistId || null) !== (nextRoute.playlistId || null)
    ) {
      navStackRef.current = pushNavigationRoute(navStackRef.current, nextRoute);
      try {
        window.history.pushState({ spootifyNav: true, route: nextRoute }, '');
      } catch {}
    }
  }, [currentView, selectedPlaylist?.id]);

  // Also push a history entry when opening full-screen sheets/modals so Android Back button closes them cleanly
  const anyOverlayOpen = Object.values(overlaysSnapshot).some(Boolean);
  const prevAnyOverlayOpenRef = useRef<boolean>(false);
  useEffect(() => {
    if (anyOverlayOpen && !prevAnyOverlayOpenRef.current && !isHandlingPopStateRef.current) {
      try {
        window.history.pushState({ spootifyOverlay: true }, '');
      } catch {}
    }
    prevAnyOverlayOpenRef.current = anyOverlayOpen;
  }, [anyOverlayOpen]);

  useEffect(() => {
    try {
      window.history.replaceState({ spootifyRoot: true }, '');
    } catch {}

    const handlePopState = () => {
      const decision = resolveBackButtonAction(overlaysRef.current, navStackRef.current);

      if (decision.action === 'CLOSE_OVERLAY') {
        isHandlingPopStateRef.current = true;
        switch (decision.overlay) {
          case 'isReportModalOpen':
            setIsReportModalOpen(false);
            break;
          case 'isAddToPlaylistModalOpen':
            setIsAddToPlaylistModalOpen(false);
            break;
          case 'isShareModalOpen':
            setIsShareModalOpen(false);
            break;
          case 'isAuthModalOpen':
            setIsAuthModalOpen(false);
            break;
          case 'isApkModalOpen':
            setIsApkModalOpen(false);
            break;
          case 'isCreatePlaylistModalOpen':
            setIsCreatePlaylistModalOpen(false);
            break;
          case 'isSpotifyImportOpen':
            setIsSpotifyImportOpen(false);
            break;
          case 'isSleepTimerModalOpen':
            setIsSleepTimerModalOpen(false);
            break;
          case 'isDeviceModalOpen':
            setIsDeviceModalOpen(false);
            break;
          case 'isJamModalOpen':
            setIsJamModalOpen(false);
            break;
          case 'isEqualizerOpen':
            setIsEqualizerOpen(false);
            break;
          case 'isSettingsOpen':
            setIsSettingsOpen(false);
            break;
          case 'isAIDiscoveryOpen':
            setIsAIDiscoveryOpen(false);
            break;
          case 'isLyricsOpen':
            setIsLyricsOpen(false);
            break;
          case 'isVideoCanvasOpen':
            setIsVideoCanvasOpen(false);
            break;
          case 'isMobileDrawerOpen':
            setIsMobileDrawerOpen(false);
            break;
          case 'isMobilePlayerOpen':
            setIsMobilePlayerOpen(false);
            break;
        }
        setTimeout(() => {
          isHandlingPopStateRef.current = false;
        }, 0);
        return;
      }

      if (decision.action === 'NAVIGATE_VIEW') {
        isHandlingPopStateRef.current = true;
        navStackRef.current = decision.nextStack;
        setCurrentView(decision.target.view);
        if (decision.target.view === 'playlist' && decision.target.playlistId) {
          const found = allPlaylistsRef.current.find((p) => p.id === decision.target.playlistId);
          setSelectedPlaylist(found || null);
        } else {
          setSelectedPlaylist(null);
        }
        return;
      }
    };

    const handleNativeOrPopBack = (): boolean => {
      const decision = resolveBackButtonAction(overlaysRef.current, navStackRef.current);
      if (decision.action === 'CLOSE_OVERLAY' || decision.action === 'NAVIGATE_VIEW') {
        handlePopState();
        return true;
      }
      return false; // at root view: allow native minimize (moveTaskToBack)
    };

    (window as any).__spootifyHandleBack = handleNativeOrPopBack;

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      delete (window as any).__spootifyHandleBack;
    };
  }, []);

  const activeLyricText =
    Array.isArray(lyrics) && lyrics.length > 0 && activeLyricIndex >= 0 && lyrics[activeLyricIndex]
      ? lyrics[activeLyricIndex].text
      : currentTrack
      ? `${currentTrack.title} — ${currentTrack.artist}`
      : '';

  const videoProgress =
    currentTrack && duration > 0
      ? Math.min(100, Math.max(0, (currentTime / duration) * 100))
      : 0;

  return (
    <div
      className={`h-[100dvh] w-full overflow-hidden flex flex-col select-none bg-black text-white pt-[env(safe-area-inset-top)] ${
        accessibility.highContrast ? 'contrast-125' : ''
      } ${accessibility.dyslexiaFont ? 'dyslexia-font' : 'font-sans'} ${
        accessibility.largeText ? 'text-lg' : ''
      }`}
    >
      {/* 1. Spootify Global Top Bar (Desktop) & Mobile Profile Drawer */}
      <Header
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        currentView={currentView}
        setCurrentView={setCurrentView}
        onResetPlaylist={() => setSelectedPlaylist(null)}
        isMobileDrawerOpen={isMobileDrawerOpen}
        setIsMobileDrawerOpen={setIsMobileDrawerOpen}
      />

      {/* 2. Detached 3-Column Workspace (Left Library, Center Viewport, Right Panel) */}
      <div className="flex-1 flex overflow-hidden md:px-2 gap-2 min-h-0 relative">
        {/* Dynamic Mobile Ambient Color Mesh & Album Art Refraction Layer (< md) */}
        <div className="md:hidden fixed inset-0 pointer-events-none z-0 overflow-hidden">
          {currentTrack?.coverUrl && (
            <img
              src={currentTrack.coverUrl}
              alt=""
              aria-hidden="true"
              className="absolute -top-12 inset-x-0 w-full h-[75%] object-cover blur-[80px] opacity-55 scale-125 saturate-150 transition-all duration-700"
            />
          )}
          <div className="absolute top-[18%] -left-16 w-72 h-72 rounded-full bg-[#1ed760]/25 blur-[90px]" />
          <div className="absolute top-[46%] -right-16 w-72 h-72 rounded-full bg-[#450af5]/30 blur-[95px]" />
          <div className="absolute bottom-0 inset-x-0 h-1/2 bg-gradient-to-t from-[#07090e]/85 via-[#0b0e14]/55 to-transparent" />
        </div>

        <Sidebar
          currentView={currentView}
          setCurrentView={setCurrentView}
          selectedPlaylist={selectedPlaylist}
          setSelectedPlaylist={setSelectedPlaylist}
        />

        <main className="flex-1 bg-transparent md:bg-[#121212] md:rounded-lg overflow-y-auto overflow-x-hidden no-scrollbar md:custom-scrollbar relative z-10 min-w-0">
          {currentTrack?.coverUrl && (
            <div className="hidden md:block absolute top-0 inset-x-0 h-72 pointer-events-none overflow-hidden rounded-t-lg opacity-25">
              <img
                src={currentTrack.coverUrl}
                alt=""
                aria-hidden="true"
                className="w-full h-full object-cover blur-[90px] scale-125 saturate-150 transition-all duration-700"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-[#121212]/70 to-[#121212]" />
            </div>
          )}
          <div
            key={`${currentView}-${selectedPlaylist?.id || ''}`}
            className="animate-view-enter relative z-10 min-h-full"
          >
            <MainViews
              currentView={currentView}
              setCurrentView={setCurrentView}
              selectedPlaylist={selectedPlaylist}
              setSelectedPlaylist={setSelectedPlaylist}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              onOpenMobileDrawer={() => setIsMobileDrawerOpen(true)}
            />
          </div>
        </main>

        <RightPanel />
      </div>

      {/* 3. Persistent Spootify Video Canvas & Studio Visualizer Dock (Never blocked by third-party embeds) */}
      {isVideoCanvasOpen && currentTrack && (
        <div
          role="dialog"
          aria-label="Spootify Video Canvas"
          className={`fixed z-[70] transition-all duration-300 bg-[#121212] border border-white/15 rounded-2xl overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.9)] ${
            isVideoExpanded
              ? 'inset-4 md:inset-12 flex flex-col'
              : 'top-16 inset-x-4 sm:left-auto sm:right-4 sm:w-88 md:top-auto md:bottom-24'
          }`}
        >
          <div className="flex items-center justify-between px-3.5 py-2.5 bg-black/95 border-b border-white/10 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <Tv className="w-3.5 h-3.5 text-[#1ed760] shrink-0" />
              <span className="text-xs font-bold text-white truncate">
                {currentTrack.title}
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => setIsVideoExpanded((v) => !v)}
                aria-label={isVideoExpanded ? 'Minimize Video Canvas' : 'Expand Video Canvas'}
                className="p-1 text-zinc-400 hover:text-white rounded-lg cursor-pointer"
              >
                {isVideoExpanded ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                onClick={() => {
                  setIsVideoCanvasOpen(false);
                  setIsVideoExpanded(false);
                }}
                aria-label="Hide Video Canvas"
                className="p-1 text-zinc-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div
            className={`w-full bg-black relative overflow-hidden flex flex-col justify-between p-4 ${
              isVideoExpanded ? 'flex-1' : 'aspect-video'
            }`}
          >
            {/* Animated Cinema Backdrop */}
            <img
              src={getTrackCover(currentTrack)}
              alt=""
              aria-hidden="true"
              data-artist={currentTrack.artist}
              data-title={currentTrack.title}
              onError={handleImageFallback}
              className={`absolute inset-0 w-full h-full object-cover blur-xl opacity-55 saturate-150 transition-transform duration-1000 ${
                isPlaying ? 'scale-125' : 'scale-105'
              }`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/60" />

            {/* Top Badge & Controls */}
            <div className="relative z-10 flex items-center justify-end">
              <button
                onClick={() => setIsLyricsOpen(true)}
                className="px-2.5 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-[10px] font-bold text-white transition-colors cursor-pointer"
              >
                Full Lyrics
              </button>
            </div>

            {/* Center Artwork & Animated Visualizer */}
            <div className="relative z-10 flex items-center gap-3.5 my-auto">
              <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden shadow-2xl border border-white/15 shrink-0">
                <img
                  src={getTrackCover(currentTrack)}
                  alt={currentTrack.title}
                  data-artist={currentTrack.artist}
                  data-title={currentTrack.title}
                  onError={handleImageFallback}
                  className="w-full h-full object-cover"
                />
                <button
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="absolute inset-0 bg-black/35 hover:bg-black/50 flex items-center justify-center text-white transition-colors cursor-pointer"
                >
                  {isPlaying ? (
                    <Pause className="w-6 h-6 fill-current" />
                  ) : (
                    <Play className="w-6 h-6 fill-current ml-0.5" />
                  )}
                </button>
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-xs sm:text-sm font-extrabold text-white line-clamp-2 leading-snug drop-shadow">
                  {activeLyricText}
                </p>
                <p className="text-[11px] text-zinc-300 truncate">
                  {currentTrack.artist} · {currentTrack.album}
                </p>
                {/* Live Equalizer Bars */}
                <div className="flex items-end gap-1 h-4 pt-1">
                  {[0.55, 0.9, 0.4, 0.8, 1.0, 0.65, 0.85, 0.5, 0.95, 0.6, 0.75, 0.45].map(
                    (mult, idx) => (
                      <span
                        key={idx}
                        className="w-1 rounded-full bg-[#1ed760] transition-all duration-300"
                        style={{
                          height: isPlaying
                            ? `${Math.max(25, Math.round((( (Math.floor(currentTime * 4) + idx) % 5 ) + 1) * 20 * mult))}%`
                            : '22%',
                        }}
                      />
                    )
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Progress Scrubber */}
            <div className="relative z-10 w-full h-1 bg-white/20 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#1ed760] rounded-full transition-all duration-200"
                style={{ width: `${videoProgress}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* 4. Spootify Bottom Now Playing Bar & Mobile Floating Mini-Player + Tabs */}
      <PlayerBar
        currentView={currentView}
        setCurrentView={setCurrentView}
      />

      {/* 5. Spootify Mobile Full-Screen Now Playing Sheet */}
      <MobileNowPlayingSheet
        onOpenQueue={() => {
          setRightPanelTab('queue');
          setCurrentView('library');
        }}
      />

      {/* 6. Modals & Drawers (Statically bundled for instant 0ms open & 100% offline reliability without dynamic chunk fetch errors) */}
      <GoogleAuthModal />
      <AppUpdateModal
        updateInfo={updateInfo}
        isOpen={isUpdateModalOpen}
        onClose={() => setIsUpdateModalOpen(false)}
      />
      <DeviceModal />
      <SleepTimerModal />
      {isApkModalOpen && <ApkDownloadModal />}
      {isReportModalOpen && <ReportTrackModal />}
      {isAddToPlaylistModalOpen && <AddToPlaylistModal />}
      {isUploadReleaseOpen && <UploadReleaseModal />}
      {isCreatePlaylistModalOpen && (
        <PlaylistCustomizationModal
          onPlaylistCreated={(newPl) => {
            setSelectedPlaylist(newPl);
            setCurrentView('playlist');
          }}
        />
      )}
      {isSpotifyImportOpen && (
        <SpotifyImportModal
          onPlaylistImported={(newPl) => {
            setSelectedPlaylist(newPl);
            setCurrentView('playlist');
          }}
        />
      )}
      {isLyricsOpen && <LyricsModal />}
      {isEqualizerOpen && <EqualizerModal />}
      {isJamModalOpen && <JamModal />}
      {isAIDiscoveryOpen && <AIDiscoveryModal />}
      {isSettingsOpen && <SettingsModal />}
      {isShareModalOpen && <ShareModal />}
      {isLegalModalOpen && <LegalModal />}

      {/* 7. Subtle Update Pill */}
      {showUpdatePushBanner && updateInfo && !isUpdateModalOpen ? (
        <div
          role="status"
          className="fixed bottom-[128px] md:bottom-[98px] right-4 z-[115] bg-[#282828] border border-white/10 rounded-xl px-3.5 py-2.5 shadow-[0_14px_40px_rgba(0,0,0,0.75)] flex items-center gap-3 animate-fadeIn"
        >
          <span className="text-xs font-medium text-white">
            Update v{updateInfo.version} available
          </span>
          <button
            onClick={() => {
              setShowUpdatePushBanner(false);
              setIsUpdateModalOpen(true);
            }}
            className="px-3 py-1 rounded-full bg-[#1ed760] hover:bg-[#1fdf64] text-black font-bold text-[11px] cursor-pointer transition-transform active:scale-95"
          >
            Update
          </button>
          <button
            onClick={() => setShowUpdatePushBanner(false)}
            aria-label="Dismiss update notification"
            className="p-1 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : showPushOptInPill && !isUpdateModalOpen ? (
        <div
          role="status"
          className="fixed bottom-[128px] md:bottom-[98px] right-4 z-[115] bg-[#282828] border border-white/10 rounded-xl px-3.5 py-2.5 shadow-[0_14px_40px_rgba(0,0,0,0.75)] flex items-center gap-3 animate-fadeIn"
        >
          <span className="text-xs font-medium text-white">
            Turn on notifications
          </span>
          <button
            onClick={async () => {
              const res = await subscribeToSpootifyWebPush({ requestPermission: true });
              setShowPushOptInPill(false);
              if (res.subscribed) {
                showToast('Background notifications enabled');
              } else if (res.permission === 'denied') {
                showToast('Allow notifications in browser settings');
              }
            }}
            className="px-3 py-1 rounded-full bg-[#1ed760] hover:bg-[#1fdf64] text-black font-bold text-[11px] cursor-pointer transition-transform active:scale-95"
          >
            Enable
          </button>
          <button
            onClick={() => {
              setShowPushOptInPill(false);
              try {
                localStorage.setItem('spootify_notif_optin_dismissed', '1');
              } catch {}
            }}
            aria-label="Dismiss notifications prompt"
            className="p-1 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : null}

      {/* 8. Spotify-Style Bottom Snackbar Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[126px] md:bottom-[98px] left-1/2 z-[120] px-4 py-2.5 bg-white text-black font-semibold text-xs rounded-lg shadow-[0_12px_36px_rgba(0,0,0,0.65)] pointer-events-none max-w-[calc(100vw-2rem)] truncate animate-toast-in"
        >
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Spootify App Crash:', error, errorInfo);
    const msg = String(error?.message || error || '');
    if (/dynamically imported module|importing a module script failed|preload|chunk/i.test(msg)) {
      try {
        const lastReload = Number(sessionStorage.getItem('spootify_chunk_reload_ts') || '0');
        if (Date.now() - lastReload > 15000) {
          sessionStorage.setItem('spootify_chunk_reload_ts', String(Date.now()));
          performHardRefresh();
        }
      } catch {}
    }
  }

  render() {
    if (this.state.hasError) {
      const handleGoBack = () => {
        this.setState({ hasError: false, error: null });
        try {
          if (window.history.length > 1) {
            window.history.back();
          } else {
            window.location.href = '/';
          }
        } catch {
          window.location.href = '/';
        }
      };

      return (
        <div
          onClick={(e) => {
            // Tapping/clicking the blank backdrop recovers and goes back to home
            if (e.target === e.currentTarget) {
              handleGoBack();
            }
          }}
          style={{ width: '100%', maxWidth: '100vw', overflowX: 'hidden', boxSizing: 'border-box' }}
          className="min-h-[100dvh] w-full flex flex-col items-center justify-center bg-[#121212] text-white px-4 py-6 overflow-x-hidden overflow-y-auto text-center select-none cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ width: '100%', maxWidth: '22rem', minWidth: 0, overflow: 'hidden', boxSizing: 'border-box' }}
            className="flex flex-col items-center max-w-sm w-full min-w-0 overflow-hidden box-border bg-[#181818] border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl cursor-default animate-in zoom-in-95 duration-150"
          >
            <SpootifyLogo className="w-16 h-16 mb-4 shrink-0 shadow-xl" />
            <h1 className="text-xl font-bold mb-2 text-white w-full break-words">Something went wrong</h1>
            <p className="text-xs text-zinc-400 w-full max-w-full mb-4 leading-relaxed break-words">
              Spootify encountered an unexpected state. Tap go back or reload to resume your music.
            </p>
            {this.state.error && (
              <div
                style={{ width: '100%', maxWidth: '100%', minWidth: 0, overflow: 'hidden', boxSizing: 'border-box' }}
                className="w-full max-w-full min-w-0 mb-6 bg-white/5 px-3.5 py-2.5 rounded-xl border border-white/10 overflow-hidden"
              >
                <p
                  style={{
                    width: '100%',
                    maxWidth: '100%',
                    minWidth: 0,
                    whiteSpace: 'normal',
                    wordBreak: 'break-word',
                    overflowWrap: 'anywhere',
                    overflow: 'hidden',
                    margin: 0,
                  }}
                  className="w-full max-w-full text-[11px] leading-relaxed font-mono text-zinc-400 break-all whitespace-normal line-clamp-3 overflow-hidden text-center"
                >
                  {this.state.error.message || 'Unknown runtime error'}
                </p>
              </div>
            )}
            <div className="flex flex-col gap-2.5 w-full justify-center">
              <button
                onClick={handleGoBack}
                className="w-full px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-transform active:scale-95 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span>Go Back</span>
              </button>
              <button
                onClick={async () => {
                  this.setState({ hasError: false, error: null });
                  await performHardRefresh();
                }}
                className="w-full px-6 py-2.5 rounded-full bg-[#1ed760] text-black font-bold text-xs hover:bg-[#1fdf64] transition-transform active:scale-95 cursor-pointer shadow-lg"
              >
                Reload Spootify
              </button>
              <button
                onClick={async () => {
                  try {
                    localStorage.removeItem('spootify_last_track');
                    localStorage.removeItem('spootify_last_track_id');
                    localStorage.removeItem('spootify_saved_tracks_custom');
                    localStorage.removeItem('spootify_saved_tracks_map');
                    localStorage.removeItem('spootify_history_tracks');
                    const allKeys = Object.keys(localStorage);
                    for (const k of allKeys) {
                      if (
                        k.startsWith('spootify_yt_') ||
                        k.startsWith('spootify_offline_') ||
                        k.startsWith('spootify_vanced_stream_')
                      ) {
                        localStorage.removeItem(k);
                      }
                    }
                  } catch {}
                  this.setState({ hasError: false, error: null });
                  await performHardRefresh();
                }}
                className="w-full px-4 py-2.5 rounded-full bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white font-semibold text-xs transition-colors cursor-pointer"
              >
                Reset Cache & Recover
              </button>
            </div>
            <p className="text-[10px] text-zinc-500 mt-4 w-full">
              Tap anywhere outside this box to go back
            </p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <MusicProvider>
        <SpootifyShell />
      </MusicProvider>
    </ErrorBoundary>
  );
}

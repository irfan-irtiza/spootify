import React, { useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  VolumeX,
  Heart,
  Mic2,
  Sliders,
  Speaker,
  Share2,
  Timer,
  CheckCircle2,
  PlusCircle,
  Flag,
  Download,
  Tv,
  ListMusic,
  PanelRight,
  Home,
  Search,
  Library,
  Disc3,
  Loader2,
} from 'lucide-react';
import { useMusic, normalizeDeviceName } from '../context/MusicContext';
import { formatTime, handleImageFallback, getTrackCover } from '../utils/player-logic';
import { classifyTouchSwipe } from '../utils/apk-navigation';

interface PlayerBarProps {
  currentView?: string;
  setCurrentView?: (v: string) => void;
}

export const PlayerBar: React.FC<PlayerBarProps> = ({
  currentView = 'home',
  setCurrentView,
}) => {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    isShuffle,
    repeatMode,
    likedTrackIds,
    downloadedTrackIds,
    downloadingTrackIds,
    togglePlay,
    nextTrack,
    prevTrack,
    seek,
    setVolumeLevel,
    toggleMute,
    toggleShuffle,
    toggleRepeat,
    toggleLike,
    toggleDownloadTrack,
    sleepTimerMode,
    sleepTimerRemaining,
    setIsSleepTimerModalOpen,
    devices,
    activeDeviceId,
    playOnThisDevice,
    isVideoCanvasOpen,
    setIsVideoCanvasOpen,
    rightPanelTab,
    setRightPanelTab,
    isLyricsOpen,
    setIsLyricsOpen,
    setIsEqualizerOpen,
    setIsDeviceModalOpen,
    isAIDiscoveryOpen,
    setIsAIDiscoveryOpen,
    setTrackToShare,
    setIsShareModalOpen,
    setIsMobilePlayerOpen,
    openAddToPlaylistModal,
    openReportTrackModal,
  } = useMusic();

  const miniTouchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);

  const isLiked = currentTrack ? likedTrackIds.has(currentTrack.id) : false;
  const isDownloaded = currentTrack ? downloadedTrackIds.has(currentTrack.id) : false;
  const isDownloading = currentTrack ? downloadingTrackIds.has(currentTrack.id) : false;
  const effectiveDuration =
    duration > 35
      ? duration
      : currentTrack?.duration && currentTrack.duration > 35
      ? currentTrack.duration
      : 210;
  const progressPercent = currentTrack
    ? Math.min(100, Math.max(0, (currentTime / effectiveDuration) * 100))
    : 0;
  const activeDevice =
    devices.find((d) => d.id === activeDeviceId) || devices[0];

  return (
    <>
      {/* ================= 1 & 2. EXACT SPOOTIFY MOBILE MINI-PLAYER & TRANSPARENT GRADIENT TAB BAR (< md) ================= */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 pointer-events-none flex flex-col justify-end select-none bg-gradient-to-t from-black via-black/90 to-transparent pt-3">
        {/* Exact Spootify Mobile Floating Mini-Player Bar (only shown when a track has been selected/resumed) */}
        {currentTrack && (
        <div className="pointer-events-auto px-2 pb-1">
          <div
            onClick={() => setIsMobilePlayerOpen(true)}
            onTouchStart={(e) => {
              const t = e.touches[0];
              if (t) {
                miniTouchStartRef.current = { x: t.clientX, y: t.clientY, time: Date.now() };
              }
            }}
            onTouchEnd={(e) => {
              const start = miniTouchStartRef.current;
              const t = e.changedTouches[0];
              miniTouchStartRef.current = null;
              if (!start || !t) return;
              const gesture = classifyTouchSwipe(
                t.clientX - start.x,
                t.clientY - start.y,
                Date.now() - start.time
              );
              if (gesture === 'SWIPE_UP') {
                setIsMobilePlayerOpen(true);
              } else if (gesture === 'SWIPE_LEFT') {
                nextTrack();
              } else if (gesture === 'SWIPE_RIGHT') {
                prevTrack();
              }
            }}
            role="button"
            tabIndex={0}
            aria-label={`Open Now Playing: ${currentTrack.title} by ${currentTrack.artist}`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') setIsMobilePlayerOpen(true);
            }}
            className="h-[56px] rounded-[6px] bg-[#282828]/90 backdrop-blur-xl border border-white/[0.08] px-2 flex items-center justify-between gap-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.6)] relative overflow-hidden cursor-pointer active:scale-[0.985] transition-all duration-200"
          >
            {/* Dynamic Album Art Color Tint */}
            <img
              src={getTrackCover(currentTrack)}
              alt=""
              aria-hidden="true"
              data-artist={currentTrack.artist}
              data-title={currentTrack.title}
              onError={handleImageFallback}
              className="absolute inset-0 w-full h-full object-cover blur-2xl opacity-35 scale-150 pointer-events-none"
            />
            <div className="absolute inset-0 bg-black/45 pointer-events-none" />

            {/* Left: 40x40 Rounded-[4px] Square Cover + Title & Artist */}
            <div className="relative z-10 flex items-center gap-2.5 min-w-0 flex-1">
              <img
                src={getTrackCover(currentTrack)}
                alt={currentTrack.title}
                data-artist={currentTrack.artist}
                data-title={currentTrack.title}
                onError={handleImageFallback}
                className="w-10 h-10 rounded-[4px] object-cover shrink-0 shadow-sm"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-bold text-white truncate leading-snug">
                  {currentTrack.title}
                </p>
                <p className="text-[12px] text-[#b3b3b3] truncate leading-tight">
                  {activeDevice && !activeDevice.isThisDevice ? (
                    <span className="text-[#1ed760] font-medium">
                      {normalizeDeviceName(activeDevice.name, activeDevice.type)}
                    </span>
                  ) : (
                    currentTrack.artist
                  )}
                </p>
              </div>
            </div>

            {/* Right: Exact Spootify Mobile Mini-Player Controls (Device | Add/Liked | Play/Pause) */}
            <div
              className="relative z-10 flex items-center gap-0.5 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setIsDeviceModalOpen(true)}
                aria-label="Connect to a device"
                className={`w-9 h-9 flex items-center justify-center transition-colors cursor-pointer ${
                  activeDevice && !activeDevice.isThisDevice
                    ? 'text-[#1ed760]'
                    : 'text-[#b3b3b3] hover:text-white'
                }`}
              >
                <Speaker className="w-5 h-5" />
              </button>

              <button
                onClick={() => toggleLike(currentTrack.id)}
                aria-label={isLiked ? 'Remove from Liked Songs' : 'Add to Liked Songs'}
                className="w-9 h-9 flex items-center justify-center transition-transform active:scale-110 cursor-pointer"
              >
                {isLiked ? (
                  <CheckCircle2 className="w-5 h-5 fill-[#1ed760] text-black" />
                ) : (
                  <PlusCircle className="w-5 h-5 text-white" />
                )}
              </button>

              <button
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="w-10 h-10 flex items-center justify-center text-white cursor-pointer"
              >
                {isPlaying ? (
                  <Pause className="w-6 h-6 fill-current" />
                ) : (
                  <Play className="w-6 h-6 fill-current ml-0.5" />
                )}
              </button>
            </div>

            {/* Exact Spootify Bottom Edge 2px White Progress Line */}
            <div className="absolute bottom-0 left-2 right-2 h-[2px] bg-white/25 rounded-full overflow-hidden z-10">
              <div
                className="h-full bg-white rounded-full transition-all duration-150"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
          {activeDevice && !activeDevice.isThisDevice && (
            <div className="mt-1 rounded-[5px] bg-[#1ed760] text-black px-2.5 py-1 flex items-center justify-between text-[11px] font-bold shadow-md">
              <span className="flex items-center gap-1.5 truncate">
                <Speaker className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Listening on {normalizeDeviceName(activeDevice.name, activeDevice.type)}</span>
              </span>
              <button
                onClick={playOnThisDevice}
                className="px-2 py-0.5 rounded-full bg-black text-[#1ed760] text-[10px] font-bold shrink-0 cursor-pointer"
              >
                Play Here
              </button>
            </div>
          )}
        </div>
        )}

        {/* Exact Spootify Mobile Transparent Bottom Navigation Bar (Full-Width, Clean Icons, Liked in Middle) */}
        {setCurrentView && (
          <nav
            aria-label="Mobile Navigation"
            className="pointer-events-auto w-full pt-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))] px-2 grid grid-cols-5 items-center"
          >
            <button
              onClick={() => {
                setIsAIDiscoveryOpen(false);
                setCurrentView('home');
              }}
              className={`flex flex-col items-center justify-center gap-1 py-1 cursor-pointer transition-colors ${
                currentView === 'home' && !isAIDiscoveryOpen
                  ? 'text-white'
                  : 'text-[#b3b3b3] hover:text-white'
              }`}
            >
              <Home className="w-6 h-6" strokeWidth={currentView === 'home' && !isAIDiscoveryOpen ? 2.5 : 1.8} />
              <span className="text-[10px] font-medium tracking-tight">Home</span>
            </button>

            <button
              onClick={() => {
                setIsAIDiscoveryOpen(false);
                setCurrentView('search');
              }}
              className={`flex flex-col items-center justify-center gap-1 py-1 cursor-pointer transition-colors ${
                currentView === 'search' && !isAIDiscoveryOpen
                  ? 'text-white'
                  : 'text-[#b3b3b3] hover:text-white'
              }`}
            >
              <Search className="w-6 h-6" strokeWidth={currentView === 'search' && !isAIDiscoveryOpen ? 2.5 : 1.8} />
              <span className="text-[10px] font-medium tracking-tight">Search</span>
            </button>

            {/* MIDDLE TAB: LIKED SONGS SHORTCUT */}
            <button
              onClick={() => {
                setIsAIDiscoveryOpen(false);
                setCurrentView('liked');
              }}
              aria-label="Liked Songs"
              className={`flex flex-col items-center justify-center gap-1 py-1 cursor-pointer transition-colors ${
                currentView === 'liked' && !isAIDiscoveryOpen
                  ? 'text-white'
                  : 'text-[#b3b3b3] hover:text-white'
              }`}
            >
              <Heart
                className={`w-6 h-6 ${
                  currentView === 'liked' && !isAIDiscoveryOpen
                    ? 'fill-[#1ed760] text-[#1ed760]'
                    : ''
                }`}
                strokeWidth={currentView === 'liked' && !isAIDiscoveryOpen ? 2.2 : 1.8}
              />
              <span className="text-[10px] font-medium tracking-tight">Liked</span>
            </button>

            <button
              onClick={() => {
                setIsAIDiscoveryOpen(false);
                setCurrentView('library');
              }}
              className={`flex flex-col items-center justify-center gap-1 py-1 cursor-pointer transition-colors ${
                (currentView === 'library' ||
                  currentView === 'downloaded' ||
                  currentView === 'playlist') &&
                !isAIDiscoveryOpen
                  ? 'text-white'
                  : 'text-[#b3b3b3] hover:text-white'
              }`}
            >
              <Library
                className="w-6 h-6"
                strokeWidth={
                  (currentView === 'library' ||
                    currentView === 'downloaded' ||
                    currentView === 'playlist') &&
                  !isAIDiscoveryOpen
                    ? 2.5
                    : 1.8
                }
              />
              <span className="text-[10px] font-medium tracking-tight">
                Your Library
              </span>
            </button>

            <button
              onClick={() => setIsAIDiscoveryOpen(true)}
              className={`flex flex-col items-center justify-center gap-1 py-1 cursor-pointer transition-colors ${
                isAIDiscoveryOpen
                  ? 'text-white'
                  : 'text-[#b3b3b3] hover:text-white'
              }`}
            >
              <Disc3 className="w-6 h-6" strokeWidth={isAIDiscoveryOpen ? 2.5 : 1.8} />
              <span className="text-[10px] font-medium tracking-tight">Discover</span>
            </button>
          </nav>
        )}
      </div>

      {/* ================= 3. SPOOTIFY DESKTOP BOTTOM BAR (md+) ================= */}
      <footer
        aria-label="Music Player Controls"
        className="hidden md:flex flex-col bg-black z-50 shrink-0 select-none"
      >
        <div className="h-[84px] px-4 flex items-center justify-between gap-4 w-full">
        {/* LEFT: Track Cover, Title, Artist, Like & Download */}
        <div className="flex items-center gap-3.5 w-[30%] min-w-0">
          {currentTrack ? (
            <>
              <div
                onClick={() =>
                  setRightPanelTab(
                    rightPanelTab === 'nowPlaying' ? null : 'nowPlaying'
                  )
                }
                className="relative w-14 h-14 rounded overflow-hidden shrink-0 bg-[#181818] cursor-pointer group shadow-md"
              >
                <img
                  src={getTrackCover(currentTrack)}
                  alt={currentTrack.title}
                  data-artist={currentTrack.artist}
                  data-title={currentTrack.title}
                  onError={handleImageFallback}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="min-w-0 flex-1">
                <p
                  onClick={() => setRightPanelTab('nowPlaying')}
                  className="text-sm font-medium text-white truncate hover:underline cursor-pointer"
                >
                  {currentTrack.title}
                </p>
                <p className="text-xs text-[#b3b3b3] truncate hover:text-white hover:underline cursor-pointer">
                  {currentTrack.artist}
                </p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => toggleLike(currentTrack.id)}
                  aria-label={
                    isLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'
                  }
                  className={`p-1.5 transition-colors cursor-pointer ${
                    isLiked
                      ? 'text-[var(--accent-color)]'
                      : 'text-[#b3b3b3] hover:text-white'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
                </button>

                <button
                  onClick={() => openAddToPlaylistModal(currentTrack)}
                  aria-label="Add to playlist"
                  title="Add to playlist"
                  className="p-1.5 text-[#b3b3b3] hover:text-white transition-colors cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" />
                </button>
                <button
                  onClick={() => openReportTrackModal(currentTrack)}
                  aria-label="Report song"
                  title="Report mismatched or fake song"
                  className="p-1.5 text-[#b3b3b3] hover:text-white transition-colors cursor-pointer"
                >
                  <Flag className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={() => toggleDownloadTrack(currentTrack)}
                  title={
                    isDownloading
                      ? 'Downloading...'
                      : isDownloaded
                      ? 'Available Offline'
                      : 'Download for Offline'
                  }
                  className={`p-1.5 transition-colors cursor-pointer ${
                    isDownloaded || isDownloading
                      ? 'text-[var(--accent-color)]'
                      : 'text-[#b3b3b3] hover:text-white'
                  }`}
                >
                  {isDownloading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#1ed760]" />
                  ) : isDownloaded ? (
                    <CheckCircle2 className="w-4 h-4 fill-[var(--accent-color)] text-black" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-14 h-14 rounded bg-[#181818] border border-white/10 flex items-center justify-center shrink-0">
                <Disc3 className="w-6 h-6 text-[#7f7f7f]" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-white truncate">
                  Ready to play
                </p>
                <p className="text-xs text-[#b3b3b3] truncate">
                  Select any song or press Space
                </p>
              </div>
            </div>
          )}
        </div>

        {/* CENTER: Transport Controls + Progress Bar */}
        <div className="flex flex-col items-center justify-center flex-1 max-w-[620px]">
          <div className="flex items-center gap-5 mb-1.5">
            <button
              onClick={toggleShuffle}
              aria-label="Toggle Shuffle"
              title="Shuffle"
              className={`relative p-1 transition-colors cursor-pointer ${
                isShuffle
                  ? 'text-[var(--accent-color)]'
                  : 'text-[#b3b3b3] hover:text-white'
              }`}
            >
              <Shuffle className="w-4 h-4" />
              {isShuffle && (
                <span className="w-1 h-1 rounded-full bg-[var(--accent-color)] absolute -bottom-1 left-1/2 -translate-x-1/2" />
              )}
            </button>

            <button
              onClick={prevTrack}
              aria-label="Previous Track"
              title="Previous"
              className="p-1 text-[#b3b3b3] hover:text-white transition-colors cursor-pointer"
            >
              <SkipBack className="w-4 h-4 fill-current" />
            </button>

            <button
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-8 h-8 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>

            <button
              onClick={nextTrack}
              aria-label="Next Track"
              title="Next"
              className="p-1 text-[#b3b3b3] hover:text-white transition-colors cursor-pointer"
            >
              <SkipForward className="w-4 h-4 fill-current" />
            </button>

            <button
              onClick={toggleRepeat}
              aria-label="Toggle Repeat"
              title={`Repeat: ${repeatMode}`}
              className={`relative p-1 transition-colors cursor-pointer ${
                repeatMode !== 'off'
                  ? 'text-[var(--accent-color)]'
                  : 'text-[#b3b3b3] hover:text-white'
              }`}
            >
              {repeatMode === 'one' ? (
                <Repeat1 className="w-4 h-4" />
              ) : (
                <Repeat className="w-4 h-4" />
              )}
              {repeatMode !== 'off' && (
                <span className="w-1 h-1 rounded-full bg-[var(--accent-color)] absolute -bottom-1 left-1/2 -translate-x-1/2" />
              )}
            </button>
          </div>

          {/* Scrubber Bar */}
          <div className="w-full flex items-center gap-2">
            <span className="text-[11px] font-normal text-[#a7a7a7] w-9 text-right tabular-nums">
              {formatTime(currentTime)}
            </span>
            <div className="relative flex-1 h-1 bg-[#4d4d4d] rounded-full group cursor-pointer flex items-center">
              <input
                type="range"
                min={0}
                max={effectiveDuration}
                step={0.1}
                value={currentTime}
                onChange={(e) => seek(Number(e.target.value))}
                aria-label="Seek audio timeline"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <div
                className="h-full rounded-full bg-white group-hover:bg-[var(--accent-color)] transition-colors relative"
                style={{ width: `${progressPercent}%` }}
              >
                <div className="w-3 h-3 rounded-full bg-white shadow opacity-0 group-hover:opacity-100 absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 transition-opacity" />
              </div>
            </div>
            <span className="text-[11px] font-normal text-[#a7a7a7] w-9 tabular-nums">
              {formatTime(effectiveDuration)}
            </span>
          </div>
        </div>

        {/* RIGHT: Spootify Utility Controls & Volume */}
        <div className="flex items-center justify-end gap-1.5 w-[30%]">
          <button
            onClick={() =>
              setRightPanelTab(
                rightPanelTab === 'nowPlaying' ? null : 'nowPlaying'
              )
            }
            aria-label="Now Playing view"
            title="Now Playing view"
            className={`relative p-2 transition-colors cursor-pointer ${
              rightPanelTab === 'nowPlaying'
                ? 'text-[var(--accent-color)]'
                : 'text-[#b3b3b3] hover:text-white'
            }`}
          >
            <PanelRight className="w-4 h-4" />
            {rightPanelTab === 'nowPlaying' && (
              <span className="w-1 h-1 rounded-full bg-[var(--accent-color)] absolute bottom-0.5 left-1/2 -translate-x-1/2" />
            )}
          </button>

          {currentTrack && (
            <button
              onClick={() => setIsVideoCanvasOpen(!isVideoCanvasOpen)}
              aria-label="Toggle Music Video Canvas"
              title="Toggle Music Video Canvas"
              className={`relative p-2 transition-colors cursor-pointer ${
                isVideoCanvasOpen
                  ? 'text-[var(--accent-color)]'
                  : 'text-[#b3b3b3] hover:text-white'
              }`}
            >
              <Tv className="w-4 h-4" />
              {isVideoCanvasOpen && (
                <span className="w-1 h-1 rounded-full bg-[var(--accent-color)] absolute bottom-0.5 left-1/2 -translate-x-1/2" />
              )}
            </button>
          )}

          <button
            onClick={() => setIsLyricsOpen(!isLyricsOpen)}
            aria-label="Lyrics"
            title="Lyrics"
            className={`relative p-2 transition-colors cursor-pointer ${
              isLyricsOpen
                ? 'text-[var(--accent-color)]'
                : 'text-[#b3b3b3] hover:text-white'
            }`}
          >
            <Mic2 className="w-4 h-4" />
            {isLyricsOpen && (
              <span className="w-1 h-1 rounded-full bg-[var(--accent-color)] absolute bottom-0.5 left-1/2 -translate-x-1/2" />
            )}
          </button>

          <button
            onClick={() =>
              setRightPanelTab(rightPanelTab === 'queue' ? null : 'queue')
            }
            aria-label="Queue"
            title="Queue"
            className={`relative p-2 transition-colors cursor-pointer ${
              rightPanelTab === 'queue'
                ? 'text-[var(--accent-color)]'
                : 'text-[#b3b3b3] hover:text-white'
            }`}
          >
            <ListMusic className="w-4 h-4" />
            {rightPanelTab === 'queue' && (
              <span className="w-1 h-1 rounded-full bg-[var(--accent-color)] absolute bottom-0.5 left-1/2 -translate-x-1/2" />
            )}
          </button>

          <button
            onClick={() => setIsDeviceModalOpen(true)}
            aria-label="Connect to a device"
            title={`Connect to a device (${activeDevice ? normalizeDeviceName(activeDevice.name, activeDevice.type) : 'Web'})`}
            className={`relative p-2 transition-colors cursor-pointer ${
              activeDevice && !activeDevice.isThisDevice
                ? 'text-[var(--accent-color)]'
                : 'text-[#b3b3b3] hover:text-white'
            }`}
          >
            <Speaker className="w-4 h-4" />
          </button>

          <button
            onClick={() => setIsEqualizerOpen(true)}
            aria-label="Equalizer"
            title="Equalizer"
            className="p-2 text-[#b3b3b3] hover:text-white transition-colors cursor-pointer"
          >
            <Sliders className="w-4 h-4" />
          </button>

          <button
            onClick={() => setIsSleepTimerModalOpen(true)}
            aria-label="Sleep Timer"
            title={
              sleepTimerMode === 'end_of_track'
                ? 'Sleep Timer: End of track'
                : sleepTimerRemaining > 0
                ? `Sleep Timer: ${formatTime(sleepTimerRemaining)} remaining`
                : 'Sleep Timer'
            }
            className={`p-2 transition-colors flex items-center gap-1 cursor-pointer rounded-full ${
              sleepTimerMode !== null
                ? 'text-[var(--accent-color)] bg-[var(--accent-color)]/10'
                : 'text-[#b3b3b3] hover:text-white'
            }`}
          >
            <Timer className="w-4 h-4" />
            {sleepTimerMode === 'end_of_track' ? (
              <span className="text-[10px] font-mono font-bold">End</span>
            ) : sleepTimerRemaining > 0 ? (
              <span className="text-[10px] font-mono font-bold tabular-nums">
                {formatTime(sleepTimerRemaining)}
              </span>
            ) : null}
          </button>

          <button
            onClick={() => {
              setTrackToShare(currentTrack);
              setIsShareModalOpen(true);
            }}
            aria-label="Share track"
            title="Share track"
            className="p-2 text-[#b3b3b3] hover:text-white transition-colors cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 pl-1">
            <button
              onClick={toggleMute}
              aria-label={isMuted ? 'Unmute' : 'Mute'}
              className="text-[#b3b3b3] hover:text-white transition-colors cursor-pointer"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <div className="relative w-24 h-1 bg-[#4d4d4d] rounded-full group flex items-center">
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={isMuted ? 0 : volume}
                onChange={(e) => setVolumeLevel(Number(e.target.value))}
                aria-label="Volume"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              <div
                className="h-full rounded-full bg-white group-hover:bg-[var(--accent-color)] transition-colors relative"
                style={{ width: `${(isMuted ? 0 : volume) * 100}%` }}
              >
                <div className="w-3 h-3 rounded-full bg-white shadow opacity-0 group-hover:opacity-100 absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 transition-opacity" />
              </div>
            </div>
          </div>
        </div>
        </div>

        {/* Authentic Spootify Connect Green Strip when another same-account device is the active speaker */}
        {activeDevice && !activeDevice.isThisDevice && (
          <div className="h-6 bg-[#1ed760] text-black px-4 flex items-center justify-end gap-4 text-xs font-bold">
            <span className="flex items-center gap-1.5">
              <Speaker className="w-3.5 h-3.5" />
              Listening on {normalizeDeviceName(activeDevice.name, activeDevice.type)}
            </span>
            <button
              onClick={playOnThisDevice}
              className="px-2.5 py-0.5 rounded-full bg-black/90 hover:bg-black text-[#1ed760] text-[11px] font-bold transition-colors cursor-pointer"
            >
              Play on This Device
            </button>
          </div>
        )}
      </footer>
    </>
  );
};

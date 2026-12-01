import React, { useRef } from 'react';
import {
  ChevronDown,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Speaker,
  Share2,
  ListMusic,
  MoreHorizontal,
  Tv,
  CheckCircle2,
  PlusCircle,
  Flag,
  Heart,
  Download,
  Maximize2,
  Timer,
} from 'lucide-react';
import { useMusic, normalizeDeviceName } from '../context/MusicContext';
import { formatTime, handleImageFallback, getTrackCover } from '../utils/player-logic';
import { classifyTouchSwipe } from '../utils/apk-navigation';

interface MobileNowPlayingSheetProps {
  onOpenQueue: () => void;
}

export const MobileNowPlayingSheet: React.FC<MobileNowPlayingSheetProps> = ({
  onOpenQueue,
}) => {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    isShuffle,
    repeatMode,
    likedTrackIds,
    downloadedTrackIds,
    togglePlay,
    nextTrack,
    prevTrack,
    seek,
    toggleShuffle,
    toggleRepeat,
    toggleLike,
    toggleDownloadTrack,
    isMobilePlayerOpen,
    setIsMobilePlayerOpen,
    isVideoCanvasOpen,
    setIsVideoCanvasOpen,
    setIsEqualizerOpen,
    setIsDeviceModalOpen,
    setIsLyricsOpen,
    setTrackToShare,
    setIsShareModalOpen,
    lyrics,
    plainLyrics,
    activeLyricIndex,
    seekToLyric,
    devices,
    activeDeviceId,
    sleepTimerMode,
    sleepTimerRemaining,
    setIsSleepTimerModalOpen,
    openAddToPlaylistModal,
    openReportTrackModal,
  } = useMusic();

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number; time: number; scrollTop: number } | null>(null);
  const coverTouchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);

  if (!isMobilePlayerOpen || !currentTrack) return null;

  const isLiked = likedTrackIds.has(currentTrack.id);
  const isDownloaded = downloadedTrackIds.has(currentTrack.id);
  const effectiveDuration =
    duration > 35
      ? duration
      : currentTrack.duration && currentTrack.duration > 35
      ? currentTrack.duration
      : 210;
  const progressPercent = Math.min(
    100,
    Math.max(0, (currentTime / effectiveDuration) * 100)
  );
  const activeDevice =
    devices.find((d) => d.id === activeDeviceId) || devices[0];

  const displayLyricStart = Math.max(0, activeLyricIndex <= 0 ? 0 : activeLyricIndex - 1);
  const visibleLyrics = lyrics.slice(displayLyricStart, displayLyricStart + 4);

  return (
    <div
      role="dialog"
      aria-label="Now Playing Full Screen Player"
      className="fixed inset-0 z-[65] bg-[#121212] text-white overflow-hidden animate-sheet-up select-none"
    >
      {/* Dynamic Album Art Translucent Ambient Glass Backdrop */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <img
          src={getTrackCover(currentTrack)}
          alt=""
          aria-hidden="true"
          data-artist={currentTrack.artist}
          data-title={currentTrack.title}
          onError={handleImageFallback}
          className="w-full h-full object-cover blur-[72px] scale-125 opacity-60 transition-opacity duration-700"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-[#121212]/70 to-[#0a0a0a] backdrop-blur-2xl" />
      </div>

      <div
        ref={sheetRef}
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (!t) return;
          touchStartRef.current = {
            x: t.clientX,
            y: t.clientY,
            time: Date.now(),
            scrollTop: sheetRef.current?.scrollTop || 0,
          };
        }}
        onTouchEnd={(e) => {
          const start = touchStartRef.current;
          const t = e.changedTouches[0];
          touchStartRef.current = null;
          if (!start || !t) return;
          if (start.scrollTop > 10) return;
          const gesture = classifyTouchSwipe(
            t.clientX - start.x,
            t.clientY - start.y,
            Date.now() - start.time
          );
          if (gesture === 'SWIPE_DOWN') {
            setIsMobilePlayerOpen(false);
          }
        }}
        className="relative z-10 w-full h-full overflow-y-auto overflow-x-hidden overscroll-contain no-scrollbar flex flex-col pt-[max(2.25rem,calc(env(safe-area-inset-top,0px)+0.5rem))] pb-[max(1.5rem,env(safe-area-inset-bottom,0px))]"
      >
        <div className="w-full max-w-md mx-auto flex flex-col min-h-full">
        {/* 1. Top Mobile Navigation Bar (Exact Spootify Mobile Placement: Down Chevron | Playing From | More Options) */}
        <div className="flex items-center justify-between px-5 pt-3 pb-2 shrink-0">
          <button
            onClick={() => setIsMobilePlayerOpen(false)}
            aria-label="Minimize Now Playing"
            className="w-11 h-11 -ml-2 flex items-center justify-center text-white/90 hover:text-white cursor-pointer"
          >
            <ChevronDown className="w-7 h-7" />
          </button>

          <div className="text-center min-w-0 px-2 flex flex-col items-center">
            <p className="text-[10px] font-semibold tracking-[0.12em] uppercase text-white/75">
              Playing from
            </p>
            <p className="text-xs font-bold text-white truncate max-w-[210px]">
              {currentTrack.album}
            </p>
          </div>

          <button
            onClick={() => openAddToPlaylistModal(currentTrack)}
            aria-label="Add to playlist and track options"
            className="w-11 h-11 -mr-2 flex items-center justify-center text-white/90 hover:text-white cursor-pointer"
          >
            <MoreHorizontal className="w-6 h-6" />
          </button>
        </div>

        {/* 2. Main Square Album Cover with Horizontal Swipe Track Skip & Translucent "Switch to video" Pill */}
        <div className="px-6 py-2 flex flex-col items-center justify-center shrink-0">
          <div
            onTouchStart={(e) => {
              const t = e.touches[0];
              if (t) {
                coverTouchStartRef.current = { x: t.clientX, y: t.clientY, time: Date.now() };
              }
            }}
            onTouchEnd={(e) => {
              const start = coverTouchStartRef.current;
              const t = e.changedTouches[0];
              coverTouchStartRef.current = null;
              if (!start || !t) return;
              const gesture = classifyTouchSwipe(
                t.clientX - start.x,
                t.clientY - start.y,
                Date.now() - start.time
              );
              if (gesture === 'SWIPE_LEFT') {
                e.stopPropagation();
                nextTrack();
              } else if (gesture === 'SWIPE_RIGHT') {
                e.stopPropagation();
                prevTrack();
              }
            }}
            className={`relative w-full max-w-[295px] sm:max-w-[330px] aspect-square rounded-[8px] overflow-hidden bg-[#181818] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isPlaying
                ? 'scale-100 shadow-[0_24px_60px_rgba(0,0,0,0.75)]'
                : 'scale-[0.94] shadow-[0_12px_32px_rgba(0,0,0,0.5)]'
            }`}
          >
            <img
              src={getTrackCover(currentTrack)}
              alt={currentTrack.title}
              data-artist={currentTrack.artist}
              data-title={currentTrack.title}
              onError={handleImageFallback}
              className="w-full h-full object-cover"
            />
            <button
              onClick={() => setIsVideoCanvasOpen(!isVideoCanvasOpen)}
              className={`absolute bottom-3 right-3 px-3 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1.5 backdrop-blur-xl border shadow-lg transition-transform active:scale-95 cursor-pointer ${
                isVideoCanvasOpen
                  ? 'bg-[#1ed760] text-black border-[#1ed760] font-bold'
                  : 'bg-black/55 text-white border-white/15'
              }`}
            >
              <Tv className="w-3.5 h-3.5" />
              <span>{isVideoCanvasOpen ? 'Video Active' : 'Switch to video'}</span>
            </button>
          </div>
        </div>

        {/* 3. Track Title, Artist, Offline & Spootify Plus/Check Button Row */}
        <div className="px-6 pt-3 pb-1.5 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0 flex-1">
            <h2 className="text-[22px] font-bold text-white tracking-tight truncate leading-tight">
              {currentTrack.title}
            </h2>
            <p className="text-[15px] font-medium text-white/75 truncate mt-0.5">
              {currentTrack.artist}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => toggleLike(currentTrack.id)}
              aria-label={isLiked ? 'Remove from Liked Songs' : 'Add to Liked Songs'}
              className="w-10 h-10 flex items-center justify-center transition-transform active:scale-125 cursor-pointer text-white/80 hover:text-white"
            >
              <Heart
                className={`w-6 h-6 transition-colors ${
                  isLiked ? 'fill-[#1ed760] text-[#1ed760]' : 'text-white/80'
                }`}
              />
            </button>

            <button
              onClick={() => openAddToPlaylistModal(currentTrack)}
              aria-label="Add to playlist"
              title="Add to playlist"
              className="w-10 h-10 flex items-center justify-center transition-transform active:scale-125 cursor-pointer text-white/80 hover:text-white"
            >
              <PlusCircle className="w-6 h-6 text-white" />
            </button>

            <button
              onClick={() => openReportTrackModal(currentTrack)}
              aria-label="Report song"
              title="Report mismatched or fake song"
              className="w-10 h-10 flex items-center justify-center transition-transform active:scale-125 cursor-pointer text-white/75 hover:text-white"
            >
              <Flag className="w-5 h-5" />
            </button>

            <button
              onClick={() => toggleDownloadTrack(currentTrack)}
              aria-label="Download for offline"
              className={`w-10 h-10 flex items-center justify-center transition-colors cursor-pointer ${
                isDownloaded ? 'text-[#1ed760]' : 'text-white/70 hover:text-white'
              }`}
            >
              <Download className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 4. Progress Scrubber Bar + Timestamps */}
        <div className="px-6 pt-2 pb-1 shrink-0">
          <div className="relative w-full h-1 bg-white/25 rounded-full flex items-center">
            <input
              type="range"
              min={0}
              max={effectiveDuration}
              step={0.1}
              value={currentTime}
              onChange={(e) => seek(Number(e.target.value))}
              aria-label="Seek timeline"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
            <div
              className="h-full rounded-full bg-white relative"
              style={{ width: `${progressPercent}%` }}
            >
              <div className="w-3 h-3 rounded-full bg-white shadow-md absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2" />
            </div>
          </div>
          <div className="flex items-center justify-between text-[11px] text-white/70 font-medium tabular-nums mt-2">
            <span>{formatTime(currentTime)}</span>
            <span>-{formatTime(Math.max(0, effectiveDuration - currentTime))}</span>
          </div>
        </div>

        {/* 5. Spootify Mobile Primary Transport Controls (Shuffle | Prev | Play/Pause | Next | Repeat) */}
        <div className="px-6 py-1.5 flex items-center justify-between shrink-0">
          <button
            onClick={toggleShuffle}
            aria-label="Toggle Shuffle"
            className={`relative w-11 h-11 flex items-center justify-center transition-colors cursor-pointer ${
              isShuffle ? 'text-[#1ed760]' : 'text-white/85 hover:text-white'
            }`}
          >
            <Shuffle className="w-6 h-6" />
            {isShuffle && (
              <span className="w-1 h-1 rounded-full bg-[#1ed760] absolute bottom-1 left-1/2 -translate-x-1/2" />
            )}
          </button>

          <button
            onClick={prevTrack}
            aria-label="Previous Track"
            className="w-12 h-12 flex items-center justify-center text-white active:scale-90 transition-transform cursor-pointer"
          >
            <SkipBack className="w-8 h-8 fill-current" />
          </button>

          <button
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="w-16 h-16 rounded-full bg-white text-black flex items-center justify-center shadow-2xl active:scale-95 transition-transform cursor-pointer"
          >
            {isPlaying ? (
              <Pause className="w-7 h-7 fill-current" />
            ) : (
              <Play className="w-7 h-7 fill-current ml-1" />
            )}
          </button>

          <button
            onClick={nextTrack}
            aria-label="Next Track"
            className="w-12 h-12 flex items-center justify-center text-white active:scale-90 transition-transform cursor-pointer"
          >
            <SkipForward className="w-8 h-8 fill-current" />
          </button>

          <button
            onClick={toggleRepeat}
            aria-label="Toggle Repeat"
            className={`relative w-11 h-11 flex items-center justify-center transition-colors cursor-pointer ${
              repeatMode !== 'off'
                ? 'text-[#1ed760]'
                : 'text-white/85 hover:text-white'
            }`}
          >
            {repeatMode === 'one' ? (
              <Repeat1 className="w-6 h-6" />
            ) : (
              <Repeat className="w-6 h-6" />
            )}
            {repeatMode !== 'off' && (
              <span className="w-1 h-1 rounded-full bg-[#1ed760] absolute bottom-1 left-1/2 -translate-x-1/2" />
            )}
          </button>
        </div>

        {/* 6. Spootify Mobile Bottom Utility Row (Device Connect Left | Sleep, Share, Queue Right) */}
        <div className="px-6 py-1 flex items-center justify-between shrink-0">
          <button
            onClick={() => setIsDeviceModalOpen(true)}
            className={`flex items-center gap-2 text-xs font-semibold py-2 cursor-pointer ${
              activeDevice && !activeDevice.isThisDevice ? 'text-[#1ed760]' : 'text-white/85'
            }`}
          >
            <Speaker className="w-5 h-5" />
            <span className="truncate max-w-[140px]">
              {activeDevice && !activeDevice.isThisDevice
                ? normalizeDeviceName(activeDevice.name, activeDevice.type)
                : 'Devices'}
            </span>
          </button>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsSleepTimerModalOpen(true)}
              aria-label="Sleep Timer"
              className={`h-10 px-2 rounded-full flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                sleepTimerMode !== null
                  ? 'text-[#1ed760] bg-[#1ed760]/15 border border-[#1ed760]/30'
                  : 'text-white/85 hover:text-white'
              }`}
            >
              <Timer className="w-5 h-5 shrink-0" />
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
              aria-label="Share Track"
              className="w-10 h-10 flex items-center justify-center text-white/85 hover:text-white cursor-pointer"
            >
              <Share2 className="w-5 h-5" />
            </button>

            <button
              onClick={() => {
                setIsMobilePlayerOpen(false);
                onOpenQueue();
              }}
              aria-label="Open Queue"
              className="w-10 h-10 flex items-center justify-center text-white/85 hover:text-white cursor-pointer"
            >
              <ListMusic className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 7. Spootify Mobile Translucent Synced Lyrics Card */}
        <div className="px-5 pt-3 pb-8 space-y-4">
          <div className="rounded-2xl bg-white/[0.1] backdrop-blur-2xl border border-white/10 p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-white">Lyrics</span>
              <button
                onClick={() => {
                  setIsMobilePlayerOpen(false);
                  setIsLyricsOpen(true);
                }}
                className="px-3 py-1 rounded-full bg-black/35 hover:bg-black/55 border border-white/10 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
              >
                <span>Show more</span>
                <Maximize2 className="w-3 h-3" />
              </button>
            </div>

            <div className="space-y-2 py-0.5">
              {visibleLyrics.length > 0 ? (
                visibleLyrics.map((line, idx) => {
                  const realIdx = displayLyricStart + idx;
                  const isActive =
                    realIdx === activeLyricIndex ||
                    (activeLyricIndex === -1 && realIdx === 0);
                  return (
                    <p
                      key={`${line.time}-${realIdx}`}
                      onClick={() => seekToLyric(line.time)}
                      className={`text-lg font-extrabold leading-snug transition-colors cursor-pointer ${
                        isActive ? 'text-white' : 'text-white/45'
                      }`}
                    >
                      {line.text}
                    </p>
                  );
                })
              ) : plainLyrics ? (
                <p className="text-base font-bold text-white/90 line-clamp-4 whitespace-pre-line">
                  {plainLyrics}
                </p>
              ) : (
                <p className="text-base font-bold text-white">
                  {currentTrack.title} — {currentTrack.artist}
                </p>
              )}
            </div>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};

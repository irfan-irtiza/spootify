import React, { useEffect, useRef } from 'react';
import { X, Mic2, Loader2, Play, Pause } from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { formatTime, handleImageFallback, getTrackCover } from '../utils/player-logic';
import { SpootifyLogo } from './SpootifyLogo';

export const LyricsModal: React.FC = () => {
  const {
    currentTrack,
    isPlaying,
    togglePlay,
    currentTime,
    lyrics,
    plainLyrics,
    isLoadingLyrics,
    activeLyricIndex,
    isLyricsOpen,
    setIsLyricsOpen,
    seekToLyric,
  } = useMusic();

  const activeLineRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (isLyricsOpen && activeLineRef.current) {
      activeLineRef.current.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [activeLyricIndex, isLyricsOpen]);

  if (!isLyricsOpen || !currentTrack) return null;

  return (
    <div
      role="dialog"
      aria-label="Time-Synced Lyrics"
      onClick={() => setIsLyricsOpen(false)}
      className="fixed inset-0 md:bottom-[88px] z-[75] bg-black/95 backdrop-blur-3xl flex flex-col items-center justify-center p-0 sm:p-4 md:p-6 animate-fadeIn select-none cursor-pointer overflow-hidden"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl bg-gradient-to-br from-[#1b3b3a] via-[#122329] to-[#121212] border-0 sm:border border-white/15 rounded-none sm:rounded-2xl px-4 sm:p-7 md:p-9 pt-[max(2.75rem,calc(env(safe-area-inset-top,0px)+1rem))] pb-[max(1.25rem,calc(env(safe-area-inset-bottom,0px)+0.75rem))] shadow-2xl relative overflow-hidden flex flex-col h-full sm:max-h-[88dvh] cursor-default"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/15 pb-3.5 mb-3 shrink-0 z-10 gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src={getTrackCover(currentTrack)}
              alt={currentTrack.title}
              data-artist={currentTrack.artist}
              data-title={currentTrack.title}
              onError={handleImageFallback}
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg object-cover shadow-lg shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <SpootifyLogo className="w-4 h-4" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#1ed760]">
                  Live Lyrics · {formatTime(currentTime)}
                </span>
              </div>
              <h2 className="text-base sm:text-xl font-bold text-white truncate">
                {currentTrack.title}
              </h2>
              <p className="text-xs sm:text-sm text-white/75 truncate">
                {currentTrack.artist} · {currentTrack.album}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-9 h-9 rounded-full bg-[#1ed760] text-black flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>
            <button
              onClick={() => setIsLyricsOpen(false)}
              aria-label="Close Lyrics"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Lyrics Scroll Area */}
        <div className="flex-1 overflow-y-auto space-y-3 sm:space-y-4 py-4 px-2 sm:px-6 z-10 no-scrollbar md:custom-scrollbar">
          {isLoadingLyrics ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-white/80">
              <Loader2 className="w-7 h-7 animate-spin text-[#1ed760]" />
              <p className="text-sm font-medium text-white">
                Syncing lyrics for "{currentTrack.title}"...
              </p>
            </div>
          ) : lyrics.length > 0 ? (
            lyrics.map((line, idx) => {
              const isActive = idx === activeLyricIndex || (activeLyricIndex === -1 && idx === 0);
              const isPast = activeLyricIndex > idx;

              return (
                <button
                  key={`${line.time}-${idx}`}
                  ref={isActive ? activeLineRef : null}
                  onClick={() => seekToLyric(line.time)}
                  className={`group flex items-baseline justify-between gap-4 w-full text-left transition-all duration-300 rounded-xl p-2.5 -mx-2 cursor-pointer ${
                    isActive
                      ? 'bg-white/10 text-xl sm:text-3xl md:text-4xl font-black text-white scale-[1.01] shadow-sm'
                      : isPast
                      ? 'text-base sm:text-xl md:text-2xl font-bold text-white/40 hover:text-white/80 hover:bg-white/5'
                      : 'text-base sm:text-xl md:text-2xl font-bold text-white/60 hover:text-white/90 hover:bg-white/5'
                  }`}
                >
                  <span className="leading-snug">{line.text}</span>
                  <span
                    className={`text-xs font-mono shrink-0 px-2 py-0.5 rounded-full transition-opacity ${
                      isActive
                        ? 'bg-[#1ed760] text-black font-bold opacity-100'
                        : 'text-white/50 opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    {formatTime(line.time)}
                  </span>
                </button>
              );
            })
          ) : plainLyrics ? (
            <div className="whitespace-pre-line text-lg md:text-xl font-semibold text-white/90 leading-relaxed">
              {plainLyrics}
            </div>
          ) : (
            <div className="py-16 text-center text-white/75">
              <p className="text-lg font-bold text-white mb-1">
                {currentTrack.title} — {currentTrack.artist}
              </p>
              <p className="text-sm">
                Lyrics are not available for this track.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-white/15 flex items-center justify-between text-xs text-white/75 shrink-0 z-10">
          <span>Tap any lyric line to seek to that timestamp</span>
        </div>
      </div>
    </div>
  );
};

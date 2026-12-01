import React from 'react';
import { Check, Moon, Timer, X } from 'lucide-react';
import { useMusic, SleepTimerOption } from '../context/MusicContext';
import { formatTime } from '../utils/player-logic';
import { SpootifyLogo } from './SpootifyLogo';

const SPOTIFY_SLEEP_OPTIONS: { label: string; value: Exclude<SleepTimerOption, null>; sublabel?: string }[] = [
  { label: '5 minutes', value: 5 },
  { label: '10 minutes', value: 10 },
  { label: '15 minutes', value: 15 },
  { label: '30 minutes', value: 30 },
  { label: '45 minutes', value: 45 },
  { label: '1 hour', value: 60 },
  { label: 'End of track', value: 'end_of_track', sublabel: 'Stops when the current song finishes' },
];

export const SleepTimerModal: React.FC = () => {
  const {
    isSleepTimerModalOpen,
    setIsSleepTimerModalOpen,
    sleepTimerMode,
    sleepTimerRemaining,
    setSleepTimer,
    currentTrack,
  } = useMusic();

  if (!isSleepTimerModalOpen) return null;

  const isTimerActive = sleepTimerMode !== null;

  const handleSelect = (val: SleepTimerOption) => {
    setSleepTimer(val);
    setIsSleepTimerModalOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-[95] bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center pt-[max(3rem,calc(env(safe-area-inset-top,0px)+1rem))] sm:p-4 animate-in fade-in duration-150 cursor-pointer overflow-hidden"
      role="dialog"
      aria-label="Sleep timer"
      onClick={() => setIsSleepTimerModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-sm max-h-[calc(100dvh-3.25rem)] sm:max-h-[88dvh] bg-[#1f1f1f] border-t sm:border border-white/10 rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-4 sm:zoom-in-95 duration-200 pb-[max(1rem,env(safe-area-inset-bottom,0px))] cursor-default"
      >
        {/* Mobile Drag Handle */}
        <div className="sm:hidden flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-white/25" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <SpootifyLogo className="w-8 h-8" />
            <div>
              <h2 className="text-base font-bold text-white leading-tight">Stop audio in</h2>
              <p className="text-[11px] text-zinc-400">
                {sleepTimerMode === 'end_of_track'
                  ? `Stopping after "${currentTrack?.title || 'current track'}"`
                  : sleepTimerRemaining > 0
                  ? `Audio fades out in ${formatTime(sleepTimerRemaining)}`
                  : 'Spotify Sleep Timer'}
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsSleepTimerModalOpen(false)}
            aria-label="Close Sleep Timer"
            className="p-2 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Active Countdown Banner */}
        {isTimerActive && (
          <div className="mx-4 mt-3 px-3.5 py-2.5 rounded-xl bg-[#1ed760]/12 border border-[#1ed760]/30 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Timer className="w-4 h-4 text-[#1ed760] shrink-0 animate-pulse" />
              <span className="text-xs font-bold text-[#1ed760] truncate">
                {sleepTimerMode === 'end_of_track'
                  ? 'Ends after current track'
                  : `${formatTime(sleepTimerRemaining)} remaining`}
              </span>
            </div>
            <button
              onClick={() => handleSelect(null)}
              className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-rose-500/25 text-[11px] font-bold text-white hover:text-rose-300 transition-colors shrink-0 cursor-pointer"
            >
              Turn off
            </button>
          </div>
        )}

        {/* Official Spotify Sleep Timer Options */}
        <div className="p-2 sm:p-3 space-y-0.5 max-h-[65vh] overflow-y-auto">
          {SPOTIFY_SLEEP_OPTIONS.map((opt) => {
            const isSelected = sleepTimerMode === opt.value;
            return (
              <button
                key={String(opt.value)}
                onClick={() => handleSelect(opt.value)}
                className={`w-full flex items-center justify-between px-4 py-3.5 rounded-xl text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-white/10 text-[#1ed760]'
                    : 'text-white hover:bg-white/[0.06] active:bg-white/10'
                }`}
              >
                <div>
                  <span className={`text-sm font-semibold block ${isSelected ? 'text-[#1ed760]' : 'text-white'}`}>
                    {opt.label}
                  </span>
                  {opt.sublabel && (
                    <span className="text-[11px] text-zinc-400 block mt-0.5">{opt.sublabel}</span>
                  )}
                </div>
                {isSelected && <Check className="w-5 h-5 text-[#1ed760] shrink-0 stroke-[2.5]" />}
              </button>
            );
          })}

          {isTimerActive && (
            <button
              onClick={() => handleSelect(null)}
              className="w-full mt-1 px-4 py-3.5 rounded-xl text-left text-sm font-bold text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              Turn off timer
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

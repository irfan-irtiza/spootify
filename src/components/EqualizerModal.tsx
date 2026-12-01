import React, { useEffect, useRef } from 'react';
import { Check, Sliders, X, Plus, Minus } from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { AudioQuality } from '../types/music';
import { SpootifyLogo } from './SpootifyLogo';

export const EqualizerModal: React.FC = () => {
  const {
    isEqualizerOpen,
    setIsEqualizerOpen,
    eqState,
    setEQBand,
    applyEQPreset,
    audioQuality,
    setAudioQuality,
    getFrequencyData,
    isPlaying,
    themeAccent,
  } = useMusic();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const ACCENT_COLORS: Record<string, string> = {
    emerald: '#1ed760',
    purple: '#a855f7',
    cyan: '#06b6d4',
    amber: '#f59e0b',
    rose: '#f43f5e',
    crimson: '#ef4444',
  };
  const hexColor = ACCENT_COLORS[themeAccent] || '#1ed760';

  // Live visualizer spectrum in modal
  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas || !isEqualizerOpen) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      animId = requestAnimationFrame(render);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const freqData = getFrequencyData();
      const numBars = 32;
      const barWidth = canvas.width / numBars - 2;

      for (let i = 0; i < numBars; i++) {
        let barHeight = 6;
        if (isPlaying && freqData && freqData.length > i) {
          barHeight = Math.max(6, (freqData[i] / 255) * canvas.height * 0.95);
        } else if (isPlaying) {
          barHeight = Math.max(
            6,
            Math.sin(Date.now() / 250 + i * 0.4) * (canvas.height / 3) + canvas.height / 2.5
          );
        }

        const x = i * (barWidth + 2);
        const y = canvas.height - barHeight;

        // Gradient bar
        const gradient = ctx.createLinearGradient(0, y, 0, canvas.height);
        gradient.addColorStop(0, hexColor);
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0.1)');

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 3);
        ctx.fill();
      }
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [isEqualizerOpen, isPlaying, getFrequencyData, hexColor]);

  if (!isEqualizerOpen) return null;

  const eqBands = [
    { key: 'bass' as const, label: '60 Hz', sub: 'Sub-Bass', val: eqState.bass },
    { key: 'lowMid' as const, label: '230 Hz', sub: 'Bass Punch', val: eqState.lowMid },
    { key: 'mid' as const, label: '910 Hz', sub: 'Mids', val: eqState.mid },
    { key: 'highMid' as const, label: '3.6 kHz', sub: 'Presence', val: eqState.highMid },
    { key: 'treble' as const, label: '14 kHz', sub: 'Brilliance', val: eqState.treble },
  ];

  const presets = [
    'Flat',
    'Bass Booster',
    'Vocal Clarity',
    'Electronic',
    'Rock',
    'Acoustic',
    'Night Mode',
  ];

  const qualities: { id: AudioQuality; title: string; desc: string }[] = [
    {
      id: 'normal',
      title: 'Standard',
      desc: '128 kbps AAC · Low data',
    },
    {
      id: 'high',
      title: 'High Quality',
      desc: '320 kbps · High stereo',
    },
    {
      id: 'audiophile',
      title: 'Lossless',
      desc: 'FLAC 24-bit / 96kHz',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-xl flex items-end sm:items-center justify-center px-0 sm:px-4 pt-[max(3rem,calc(env(safe-area-inset-top,0px)+1rem))] sm:pb-4 select-none overflow-hidden"
      role="dialog"
      aria-label="Equalizer and Audio Quality"
      onClick={() => setIsEqualizerOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#121212] border-t sm:border border-white/10 rounded-t-[28px] sm:rounded-2xl max-w-2xl w-full max-h-[calc(100dvh-3.25rem)] sm:max-h-[88dvh] overflow-y-auto overscroll-contain no-scrollbar p-5 sm:p-7 pb-[max(1.5rem,calc(env(safe-area-inset-bottom,0px)+1.25rem))] shadow-[0_30px_90px_rgba(0,0,0,0.9)] space-y-5 animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200"
      >
        {/* Mobile Drag Indicator */}
        <div className="sm:hidden w-12 h-1.5 bg-white/20 rounded-full mx-auto -mt-1 mb-1" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <SpootifyLogo className="w-9 h-9" />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-white truncate">
                Equalizer &amp; Audio Quality
              </h2>
              <p className="text-xs text-zinc-400 truncate">
                5-band equalizer &amp; stream settings
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsEqualizerOpen(false)}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label="Close Equalizer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Real-time Spectrum Visualizer */}
        <div className="p-3 sm:p-4 rounded-xl bg-black/60 border border-white/5 flex flex-col items-center">
          <canvas
            ref={canvasRef}
            width={500}
            height={64}
            className="w-full h-16 rounded"
          />
          <div className="w-full flex justify-between text-[10px] text-zinc-500 font-mono mt-1.5 px-1">
            <span>60 Hz</span>
            <span>230 Hz</span>
            <span>1 kHz</span>
            <span>3.6 kHz</span>
            <span>14 kHz</span>
          </div>
        </div>

        {/* 5-Band Vertical Equalizer Track Consoles (Clean, zero horizontal overlap) */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
              5-Band Graphic Equalizer
            </span>
            <span className="text-xs font-medium text-zinc-500">
              Range: -12 dB to +12 dB
            </span>
          </div>

          <div className="grid grid-cols-5 gap-1.5 sm:gap-4 py-1 bg-black/40 rounded-xl border border-white/5 p-3 sm:p-4">
            {eqBands.map((band) => {
              // Value range: -12 to +12 dB (25 steps)
              // Center (0 dB) is 50%
              const percent = ((band.val + 12) / 24) * 100;
              const isPositive = band.val > 0;
              const isZero = band.val === 0;

              const handleTrackPointer = (e: React.PointerEvent<HTMLDivElement>) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const offsetY = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
                const ratio = 1 - offsetY / rect.height; // 0 at bottom, 1 at top
                const rawVal = Math.round(ratio * 24 - 12);
                const clamped = Math.max(-12, Math.min(12, rawVal));
                setEQBand(band.key, clamped);
              };

              return (
                <div key={band.key} className="flex flex-col items-center select-none">
                  {/* Gain Label */}
                  <span className="text-[11px] sm:text-xs font-mono font-bold text-[var(--accent-color)] h-5 flex items-center">
                    {band.val > 0 ? `+${band.val}` : band.val} dB
                  </span>

                  {/* Vertical Track Area (Non-overlapping, pure native vertical interaction) */}
                  <div
                    onPointerDown={(e) => {
                      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
                      handleTrackPointer(e);
                    }}
                    onPointerMove={(e) => {
                      if (e.buttons > 0) handleTrackPointer(e);
                    }}
                    className="relative w-full max-w-[48px] h-32 sm:h-36 flex items-center justify-center my-1 cursor-pointer touch-none group"
                    role="slider"
                    aria-label={`${band.label} (${band.sub}) Equalizer Band`}
                    aria-valuemin={-12}
                    aria-valuemax={12}
                    aria-valuenow={band.val}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
                        setEQBand(band.key, Math.min(12, band.val + 1));
                      } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
                        setEQBand(band.key, Math.max(-12, band.val - 1));
                      }
                    }}
                  >
                    {/* Background Groove */}
                    <div className="w-1.5 sm:w-2 h-full bg-zinc-800 rounded-full relative overflow-hidden">
                      {/* Zero Center Line */}
                      <div className="absolute top-1/2 left-0 right-0 h-[1.5px] bg-white/30 -translate-y-1/2 z-10" />

                      {/* Active Fill from Center */}
                      {isPositive && (
                        <div
                          className="absolute left-0 right-0 bg-[var(--accent-color)] rounded-t-full transition-all duration-75"
                          style={{
                            bottom: '50%',
                            height: `${(band.val / 12) * 50}%`,
                          }}
                        />
                      )}
                      {!isPositive && !isZero && (
                        <div
                          className="absolute left-0 right-0 bg-[var(--accent-color)] rounded-b-full transition-all duration-75"
                          style={{
                            top: '50%',
                            height: `${(Math.abs(band.val) / 12) * 50}%`,
                          }}
                        />
                      )}
                    </div>

                    {/* Draggable Knob Thumb */}
                    <div
                      className="absolute left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-white shadow-lg border-2 border-[var(--accent-color)] group-hover:scale-110 active:scale-125 transition-transform flex items-center justify-center pointer-events-none"
                      style={{
                        bottom: `calc(${percent}% - 10px)`,
                      }}
                    >
                      <div className="w-1.5 h-1.5 rounded-full bg-black" />
                    </div>
                  </div>

                  {/* Micro Stepper Buttons for Touch Precision */}
                  <div className="flex items-center gap-1 my-0.5">
                    <button
                      onClick={() => setEQBand(band.key, Math.max(-12, band.val - 1))}
                      aria-label={`Decrease ${band.label}`}
                      className="w-5 h-5 rounded bg-white/10 hover:bg-white/20 active:scale-95 text-zinc-300 flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-2.5 h-2.5" />
                    </button>
                    <button
                      onClick={() => setEQBand(band.key, Math.min(12, band.val + 1))}
                      aria-label={`Increase ${band.label}`}
                      className="w-5 h-5 rounded bg-white/10 hover:bg-white/20 active:scale-95 text-zinc-300 flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-2.5 h-2.5" />
                    </button>
                  </div>

                  {/* Frequency Labels */}
                  <div className="text-center mt-1">
                    <p className="text-[11px] sm:text-xs font-bold text-white tracking-tight leading-none">
                      {band.label}
                    </p>
                    <p className="text-[9px] sm:text-[10px] text-zinc-400 truncate max-w-[55px] mt-0.5">
                      {band.sub}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Acoustic Presets */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block">
              Acoustic Presets
            </label>
            <span className="text-xs font-semibold text-[var(--accent-color)]">
              Active: {eqState.preset}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 sm:gap-2">
            {presets.map((preset) => (
              <button
                key={preset}
                onClick={() => applyEQPreset(preset)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  eqState.preset === preset
                    ? 'bg-[var(--accent-color)] text-black font-extrabold shadow-md shadow-[var(--accent-glow)]'
                    : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-200'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* High-Fidelity Streaming Mode */}
        <div className="border-t border-white/10 pt-4">
          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block mb-2">
            Streaming Audio Quality
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {qualities.map((q) => {
              const isSelected = audioQuality === q.id;
              return (
                <button
                  key={q.id}
                  onClick={() => setAudioQuality(q.id)}
                  className={`p-3 rounded-xl border text-left transition-all relative cursor-pointer ${
                    isSelected
                      ? 'border-[var(--accent-color)] bg-[var(--accent-color)]/10'
                      : 'border-white/5 bg-zinc-900 hover:bg-zinc-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-xs font-bold text-white">{q.title}</span>
                    {isSelected && <Check className="w-4 h-4 text-[var(--accent-color)]" />}
                  </div>
                  <p className="text-[11px] text-zinc-400">{q.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

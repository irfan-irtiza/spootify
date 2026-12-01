import React, { useState, useEffect } from 'react';
import {
  Cast,
  Check,
  Headphones,
  Laptop,
  LogIn,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Smartphone,
  Speaker,
  Tv,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useMusic, normalizeDeviceName } from '../context/MusicContext';
import { Device } from '../types/music';
import { formatTime, handleImageFallback, getTrackCover } from '../utils/player-logic';
import { SpootifyLogo } from './SpootifyLogo';
import { CURRENT_APP_VERSION } from '../utils/apk-updater';

export const DeviceModal: React.FC = () => {
  const {
    isDeviceModalOpen,
    setIsDeviceModalOpen,
    devices,
    activeDeviceId,
    setActiveDeviceId,
    playOnThisDevice,
    refreshAccountDevices,
    currentUser,
    setIsAuthModalOpen,
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    setVolumeLevel,
    toggleMute,
    togglePlay,
    nextTrack,
    prevTrack,
    seek,
    showToast,
    cloudSyncStatus,
    lastCloudSyncError,
    accountSyncId,
  } = useMusic();

  const [isScanning, setIsScanning] = useState(false);

  useEffect(() => {
    if (!isDeviceModalOpen) return;
    refreshAccountDevices();
    const interval = setInterval(() => {
      refreshAccountDevices();
    }, 2500);
    return () => clearInterval(interval);
  }, [isDeviceModalOpen, refreshAccountDevices]);

  const thisDevice = devices.find((d) => d.isThisDevice) || devices[0];
  const isThisDeviceActive = Boolean(
    thisDevice &&
      (thisDevice.id === activeDeviceId ||
        !devices.some((d) => d.id === activeDeviceId && !d.isThisDevice))
  );
  const activeDevice = (isThisDeviceActive ? thisDevice : devices.find((d) => d.id === activeDeviceId)) || thisDevice;

  const thisDeviceNormalizedName = thisDevice
    ? normalizeDeviceName(thisDevice.name, thisDevice.type)
    : '';

  // Clean, ID-deduplicated list of other active devices on this account (preserve distinct Mobile Web & Android App sessions)
  const sameAccountOtherDevices = React.useMemo(() => {
    if (!currentUser) return [];
    const seenIds = new Set<string>();
    if (thisDevice?.id) {
      seenIds.add(thisDevice.id);
    }
    const result: Device[] = [];
    const now = Date.now();
    for (const d of devices) {
      if (!d.id || d.isThisDevice || seenIds.has(d.id) || d.isOnline === false) continue;
      // Filter out stale ghost sessions that haven't sent a heartbeat in over 60 seconds
      if (d.lastSeen && (now - d.lastSeen > 60000)) continue;
      seenIds.add(d.id);
      const normName = normalizeDeviceName(d.name, d.type);
      result.push({
        ...d,
        name: normName,
      });
    }
    return result;
  }, [currentUser, devices, thisDevice?.id]);

  // Modal open guard (strictly placed AFTER all React hooks have run)
  if (!isDeviceModalOpen) return null;

  const getDeviceIcon = (type: Device['type']) => {
    switch (type) {
      case 'computer':
        return <Laptop className="w-5 h-5" />;
      case 'smartphone':
        return <Smartphone className="w-5 h-5" />;
      case 'smart_speaker':
        return <Speaker className="w-5 h-5" />;
      case 'tv':
        return <Tv className="w-5 h-5" />;
      case 'headphones':
      default:
        return <Headphones className="w-5 h-5" />;
    }
  };

  const handleScanDevices = async () => {
    setIsScanning(true);
    try {
      await refreshAccountDevices();
      showToast(
        sameAccountOtherDevices.length > 0
          ? `Synced ${sameAccountOtherDevices.length + 1} devices on your account`
          : 'Synced with your account — only this device is online'
      );
    } finally {
      setTimeout(() => setIsScanning(false), 300);
    }
  };

  const accountLabel = currentUser?.email || currentUser?.displayName || null;
  const shortSyncId = accountSyncId
    ? `${accountSyncId.slice(0, 9)}...${accountSyncId.slice(-4)}`
    : 'None';
  const effectiveVolPct = Math.round((isMuted ? 0 : volume) * 100);
  const effectiveDuration = duration || currentTrack?.duration || 210;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xl flex items-center justify-center px-3 sm:px-4 pt-[max(3rem,calc(env(safe-area-inset-top,0px)+1rem))] pb-[max(1.5rem,calc(env(safe-area-inset-bottom,0px)+1rem))] overflow-hidden cursor-pointer"
      role="dialog"
      aria-label="Connect to a Device"
      onClick={() => setIsDeviceModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#141414] border border-white/10 rounded-2xl max-w-md w-full max-h-[calc(100dvh-4.5rem)] sm:max-h-[88dvh] overflow-y-auto overscroll-contain p-5 sm:p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150 cursor-default"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
          <div className="flex items-center gap-3">
            <SpootifyLogo className="w-9 h-9" />
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                Connect to a device
              </h2>
              <p className="text-xs text-zinc-400">
                {accountLabel
                  ? `Signed in as ${accountLabel} · ${shortSyncId} · v${CURRENT_APP_VERSION}`
                  : `v${CURRENT_APP_VERSION} · Select a device to stream or control playback remotely`}
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsDeviceModalOpen(false)}
            className="p-2 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
            aria-label="Close Device Menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Playback State */}
        <div className="p-3.5 rounded-xl bg-zinc-900 border border-white/10 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-white tracking-tight">
              Playback Sync
            </span>
            {currentUser && (
              <span
                className={`text-[11px] font-semibold ${
                  cloudSyncStatus === 'offline'
                    ? 'text-zinc-400'
                    : cloudSyncStatus === 'syncing'
                    ? 'text-amber-400'
                    : 'text-[#1ed760]'
                }`}
              >
                {cloudSyncStatus === 'offline'
                  ? 'Offline'
                  : cloudSyncStatus === 'syncing'
                  ? 'Syncing...'
                  : 'Live Sync Active'}
              </span>
            )}
          </div>
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            Your current track, queue, and playback position stay in sync on your account.
          </p>
          {lastCloudSyncError && (
            <div className="p-2 rounded-lg bg-rose-950/60 border border-rose-500/40 text-[11px] text-rose-200 leading-snug break-words">
              Sync Notice: {lastCloudSyncError}
            </div>
          )}
          {currentTrack && (
            <div className="flex items-center justify-between pt-1.5 border-t border-white/10 text-xs">
              <span className="text-zinc-400 truncate max-w-[220px]">
                {currentTrack.title} &bull; {currentTrack.artist}
              </span>
              <span className="font-mono text-[#1ed760] font-bold shrink-0">
                {formatTime(currentTime)} / {formatTime(effectiveDuration)}
              </span>
            </div>
          )}
        </div>

        {/* Live Remote Controller Card (Controls whichever device is currently active) */}
        {currentTrack && activeDevice && (
          <div className="p-3.5 rounded-xl bg-zinc-900/90 border border-[#1ed760]/30 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={getTrackCover(currentTrack)}
                  alt={currentTrack.title}
                  data-artist={currentTrack.artist}
                  data-title={currentTrack.title}
                  onError={handleImageFallback}
                  className="w-10 h-10 rounded-lg object-cover shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">
                    {currentTrack.title}
                  </p>
                  <p className="text-[11px] text-[#1ed760] font-medium truncate">
                    {activeDevice.isThisDevice
                      ? `Playing on this device (${normalizeDeviceName(activeDevice.name, activeDevice.type)})`
                      : `Controlling ${normalizeDeviceName(activeDevice.name, activeDevice.type)}`}
                  </p>
                </div>
              </div>

              {/* Remote Transport Controls (Prev / Play-Pause / Next) */}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={prevTrack}
                  aria-label="Remote Previous Track"
                  className="p-1.5 rounded-full hover:bg-white/10 text-zinc-300 hover:text-white transition-colors cursor-pointer"
                >
                  <SkipBack className="w-4 h-4 fill-current" />
                </button>
                <button
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Remote Pause' : 'Remote Play'}
                  className="w-8 h-8 rounded-full bg-[#1ed760] hover:bg-[#1fdf64] text-black flex items-center justify-center transition-transform active:scale-95 cursor-pointer"
                >
                  {isPlaying ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  )}
                </button>
                <button
                  onClick={nextTrack}
                  aria-label="Remote Next Track"
                  className="p-1.5 rounded-full hover:bg-white/10 text-zinc-300 hover:text-white transition-colors cursor-pointer"
                >
                  <SkipForward className="w-4 h-4 fill-current" />
                </button>
              </div>
            </div>

            {/* Remote Scrubber Timeline */}
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-zinc-400 w-8 text-right tabular-nums">
                {formatTime(currentTime)}
              </span>
              <input
                type="range"
                min={0}
                max={effectiveDuration}
                step={0.5}
                value={Math.min(currentTime, effectiveDuration)}
                onChange={(e) => seek(Number(e.target.value))}
                aria-label="Remote Seek Timeline"
                className="flex-1 h-1.5 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-[#1ed760]"
              />
              <span className="text-[10px] font-mono text-zinc-400 w-8 tabular-nums">
                {formatTime(effectiveDuration)}
              </span>
            </div>

            {/* Remote Device Volume Control */}
            <div className="flex items-center gap-2.5 pt-2 border-t border-white/10">
              <button
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute Device' : 'Mute Device'}
                className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                {isMuted || effectiveVolPct === 0 ? (
                  <VolumeX className="w-4 h-4 text-rose-400" />
                ) : (
                  <Volume2 className="w-4 h-4 text-[#1ed760]" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={effectiveVolPct}
                onChange={(e) => setVolumeLevel(Number(e.target.value) / 100)}
                aria-label="Device Volume"
                className="flex-1 h-1.5 bg-zinc-700 rounded-lg appearance-none cursor-pointer accent-[#1ed760]"
              />
              <span className="text-[11px] font-mono text-zinc-300 w-9 text-right tabular-nums">
                {effectiveVolPct}%
              </span>
            </div>
          </div>
        )}

        {/* Active This Device Card */}
        {thisDevice && (
          <div
            onClick={() => {
              if (!isThisDeviceActive) {
                playOnThisDevice();
              }
            }}
            className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
              isThisDeviceActive
                ? 'bg-[#1ed760]/10 border-[#1ed760] shadow-md'
                : 'bg-zinc-900 border-white/10 hover:bg-zinc-800'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isThisDeviceActive
                      ? 'bg-[#1ed760] text-black'
                      : 'bg-zinc-800 text-zinc-300'
                  }`}
                >
                  {getDeviceIcon(thisDevice.type)}
                </div>
                <div className="min-w-0">
                  <p
                    className={`text-xs sm:text-sm font-bold truncate ${
                      isThisDeviceActive
                        ? 'text-[#1ed760]'
                        : 'text-white'
                    }`}
                  >
                    {normalizeDeviceName(thisDevice.name, thisDevice.type)}
                  </p>
                  <p className="text-[11px] text-zinc-400 flex items-center gap-1.5 mt-0.5 truncate">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                    {isThisDeviceActive
                      ? isPlaying
                        ? 'Playing audio on this device'
                        : 'Active audio output on this device'
                      : 'Switch audio output here'}
                  </p>
                </div>
              </div>
              {isThisDeviceActive ? (
                <div className="flex items-center gap-1.5 shrink-0 text-[#1ed760]">
                  <span className="text-[11px] font-bold">Active</span>
                  <Check className="w-5 h-5 text-[#1ed760] shrink-0" />
                </div>
              ) : (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    playOnThisDevice();
                  }}
                  className="px-3 py-1.5 rounded-full bg-[#1ed760] hover:bg-[#1fdf64] text-black text-xs font-bold shrink-0 cursor-pointer transition-colors"
                >
                  Play Here
                </button>
              )}
            </div>
          </div>
        )}

        {/* Same-Account Connected Devices Section */}
        {currentUser ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Cast className="w-3.5 h-3.5 text-[#1ed760]" />
                Available Devices ({sameAccountOtherDevices.length})
              </span>
              <button
                onClick={handleScanDevices}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/10 text-[11px] font-semibold text-zinc-300 hover:text-white transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${isScanning ? 'animate-spin text-[#1ed760]' : ''}`} />
                Scan
              </button>
            </div>

            {sameAccountOtherDevices.length > 0 ? (
              <div className="space-y-2">
                {sameAccountOtherDevices.map((device) => {
                  const isActive = device.id === activeDeviceId;
                  return (
                    <div
                      key={device.id}
                      onClick={() => {
                        if (!isActive) {
                          setActiveDeviceId(device.id);
                        }
                      }}
                      className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-3 ${
                        isActive
                          ? 'bg-[#1ed760]/10 border-[#1ed760] shadow-md'
                          : 'bg-zinc-900 border-white/5 hover:bg-zinc-800'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                            isActive
                              ? 'bg-[#1ed760] text-black'
                              : 'bg-zinc-800 text-zinc-400'
                          }`}
                        >
                          {getDeviceIcon(device.type)}
                        </div>
                        <div className="min-w-0">
                          <p
                            className={`text-xs sm:text-sm font-bold truncate ${
                              isActive ? 'text-[#1ed760]' : 'text-white'
                            }`}
                          >
                            {normalizeDeviceName(device.name, device.type)}
                          </p>
                          <p className="text-[10px] text-zinc-400 flex items-center gap-1.5 mt-0.5 truncate">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                            {isActive
                              ? isPlaying
                                ? 'Playing audio now (this device paused)'
                                : 'Active speaker on your account'
                              : 'Tap to transfer playback to this device'}
                          </p>
                        </div>
                      </div>

                      {isActive ? (
                        <Check className="w-5 h-5 text-[#1ed760] shrink-0" />
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveDeviceId(device.id);
                          }}
                          className="px-3 py-1 rounded-full bg-white/10 hover:bg-[#1ed760] hover:text-black text-xs text-white font-semibold shrink-0 transition-colors cursor-pointer"
                        >
                          Switch
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-zinc-900/60 border border-white/5 text-xs text-zinc-400 space-y-1">
                <p className="font-semibold text-zinc-200">
                  Only this device is active on your account
                </p>
                <p className="text-[11px] leading-relaxed">
                  Open Spootify on another phone or computer signed into{' '}
                  <span className="text-white font-medium">{accountLabel}</span> to see it here, control volume and songs remotely, and switch playback seamlessly.
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-zinc-900/70 border border-white/10 space-y-3">
            <div className="space-y-1">
              <p className="text-xs font-bold text-white">
                Sync Devices with Your Account
              </p>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                Sign in with your Google account so only your own devices signed into the same account appear here.
              </p>
            </div>
            <button
              onClick={() => {
                setIsDeviceModalOpen(false);
                setIsAuthModalOpen(true);
              }}
              className="w-full py-2.5 px-4 rounded-full bg-[#1ed760] hover:bg-[#1fdf64] text-black font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              Sign in to Connect Account Devices
            </button>
          </div>
        )}

        <button
          onClick={() => setIsDeviceModalOpen(false)}
          className="w-full py-2.5 rounded-full border border-white/10 hover:border-white/20 text-[#b3b3b3] hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <span>Done / Close</span>
        </button>
      </div>
    </div>
  );
};

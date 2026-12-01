/**
 * Pure builders and runtime helpers for Spootify-style Background Playback,
 * Android MediaSession Lock-Screen Controls, and System Notification Shade integration.
 */

import { Track } from '../types/music';
import { getTrackCover, isKnownBrokenCoverUrl, resolveLiveCoverArt } from './player-logic';

export interface MediaArtworkItem {
  src: string;
  sizes: string;
  type: string;
}

export interface MediaSessionMetadataPayload {
  title: string;
  artist: string;
  album: string;
  artwork: MediaArtworkItem[];
}

export interface SafeMediaPositionState {
  duration: number;
  playbackRate: number;
  position: number;
}

export interface ServiceWorkerNotificationPayload {
  type: 'SPOOTIFY_NOW_PLAYING_NOTIFICATION';
  trackId: string;
  title: string;
  artist: string;
  album: string;
  coverUrl: string;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  deviceName?: string;
}

const DEFAULT_ARTWORK_FALLBACK = '/pwa-512x512.png';

/**
 * Builds a complete, multi-resolution MediaMetadata payload for Android Lock-Screen
 * and System Notification Shade media controls.
 */
export function buildMediaSessionMetadata(
  track: Track,
  activeDeviceName?: string
): MediaSessionMetadataPayload {
  const resolved = getTrackCover(track);
  const rawCover =
    resolved && !resolved.startsWith('data:image/svg') && !isKnownBrokenCoverUrl(resolved)
      ? resolved
      : DEFAULT_ARTWORK_FALLBACK;
  let coverSrc = rawCover;
  try {
    if (typeof window !== 'undefined' && !rawCover.startsWith('http')) {
      coverSrc = new URL(rawCover, window.location.origin).href;
    }
  } catch {}
  const isPng = /\.png($|\?)/i.test(coverSrc);
  const mimeType = isPng ? 'image/png' : 'image/jpeg';

  const albumLabel = activeDeviceName
    ? `${track.album || 'Spootify'} · ${activeDeviceName}`
    : track.album || 'Spootify';

  const sizes = ['96x96', '128x128', '192x192', '256x256', '384x384', '512x512'];
  const artwork: MediaArtworkItem[] = sizes.map((s) => ({
    src: coverSrc,
    sizes: s,
    type: mimeType,
  }));

  return {
    title: track.title || 'Unknown Track',
    artist: track.artist || 'Unknown Artist',
    album: albumLabel,
    artwork,
  };
}

function probeImageLoad(url: string): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };
    const timer = setTimeout(() => finish(true), 3500);
    try {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.onload = () => {
        clearTimeout(timer);
        finish(img.naturalWidth > 0 || img.complete);
      };
      img.onerror = () => {
        clearTimeout(timer);
        finish(false);
      };
      img.src = url;
    } catch {
      clearTimeout(timer);
      finish(true);
    }
  });
}

/**
 * Verifies a cover artwork URL loads reliably without crossOrigin/opaque SW cache mismatches;
 * retries via resolveLiveCoverArt before falling back to app icon.
 */
export async function resolveGuaranteedMediaArtworkUrl(
  coverSrc: string,
  title?: string,
  artist?: string
): Promise<string> {
  const fallback =
    typeof window !== 'undefined'
      ? new URL(DEFAULT_ARTWORK_FALLBACK, window.location.origin).href
      : 'https://spootify.web.app/pwa-512x512.png';

  if (typeof window === 'undefined') {
    return coverSrc || fallback;
  }

  if (coverSrc && !coverSrc.startsWith('data:image/svg') && !isKnownBrokenCoverUrl(coverSrc)) {
    const ok = await probeImageLoad(coverSrc);
    if (ok) return coverSrc;
  }

  if (title || artist) {
    try {
      const liveUrl = await resolveLiveCoverArt(title, artist);
      if (liveUrl && liveUrl !== coverSrc && !isKnownBrokenCoverUrl(liveUrl)) {
        const liveOk = await probeImageLoad(liveUrl);
        if (liveOk) return liveUrl;
      }
    } catch {}
  }

  return fallback;
}

/**
 * Computes a guaranteed valid MediaPositionState for navigator.mediaSession.setPositionState().
 * Prevents Android Chrome/WebView exceptions when position > duration or values are NaN/negative.
 */
export function computeSafeMediaPositionState(
  currentTime: number,
  duration: number,
  isPlaying: boolean,
  fallbackDuration: number = 210
): SafeMediaPositionState {
  const rawDur =
    typeof duration === 'number' && isFinite(duration) && duration > 0
      ? duration
      : typeof fallbackDuration === 'number' && isFinite(fallbackDuration) && fallbackDuration > 0
      ? fallbackDuration
      : 210;

  const safeDuration = Math.max(1, Math.round(rawDur));
  const rawPos = typeof currentTime === 'number' && isFinite(currentTime) ? currentTime : 0;
  const safePosition = Math.min(safeDuration, Math.max(0, Math.round(rawPos)));

  return {
    duration: safeDuration,
    playbackRate: isPlaying ? 1.0 : 0.0,
    position: safePosition,
  };
}

/**
 * Builds the message payload sent to the Service Worker (sw.js) so Android/Desktop
 * can display or update rich system playback notifications.
 */
export function buildServiceWorkerNotificationPayload(
  track: Track,
  isPlaying: boolean,
  currentTime: number,
  duration: number,
  deviceName?: string
): ServiceWorkerNotificationPayload {
  const posState = computeSafeMediaPositionState(currentTime, duration, isPlaying, track.duration);
  return {
    type: 'SPOOTIFY_NOW_PLAYING_NOTIFICATION',
    trackId: track.id,
    title: track.title || 'Spootify',
    artist: track.artist || 'Artist',
    album: track.album || 'Spootify',
    coverUrl:
      !isKnownBrokenCoverUrl(track.coverUrl) && track.coverUrl
        ? track.coverUrl
        : getTrackCover(track).startsWith('http')
        ? getTrackCover(track)
        : DEFAULT_ARTWORK_FALLBACK,
    isPlaying,
    currentTime: posState.position,
    duration: posState.duration,
    deviceName,
  };
}

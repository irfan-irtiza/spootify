import { Capacitor, registerPlugin } from '@capacitor/core';
import { Track } from '../types/music';
import { getTrackCover } from './player-logic';

export interface NativeMusicPlugin {
  startForeground(options: {
    title: string;
    artist: string;
    album: string;
    thumbnail: string;
    duration: number;
    position: number;
    isPlaying: boolean;
    isLiked?: boolean;
  }): Promise<void>;
  updateNotification(options: {
    title: string;
    artist: string;
    album: string;
    thumbnail: string;
    duration: number;
    position: number;
    isPlaying: boolean;
    isLiked?: boolean;
  }): Promise<void>;
  stopForeground(): Promise<void>;
  requestBackgroundPermission?(): Promise<any>;
  requestAllPermissions?(): Promise<any>;
  requestNotificationPermission?(): Promise<any>;
  signInWithGoogle?(): Promise<{
    idToken?: string;
    email?: string;
    displayName?: string;
    photoUrl?: string;
  }>;
  signOutGoogle?(): Promise<void>;
  nativeDownload?(options: { url: string }): Promise<{
    base64?: string;
    filePath?: string;
    contentType?: string;
    size?: number;
  }>;
  readDownloadChunk?(options: { filePath: string; offset: number; length: number }): Promise<{
    base64: string;
    bytesRead: number;
    eof: boolean;
  }>;
  deleteDownloadFile?(options: { filePath: string }): Promise<{
    deleted?: boolean;
  }>;
  nativeGet?(options: { url: string }): Promise<{
    data: string;
    status?: number;
  }>;
  showSystemNotification?(options: { title: string; message: string }): Promise<void>;
}

export const isNativeApp = (): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    return (
      Capacitor.isNativePlatform() ||
      Boolean((window as any).Capacitor?.isNativePlatform?.()) ||
      Boolean((window as any)._capacitorAndroid)
    );
  } catch {
    return false;
  }
};

export const NativeMusic = registerPlugin<NativeMusicPlugin>('NativeMusic');

export interface NativeRemoteHandlers {
  onPlay: () => void;
  onPause: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (sec: number) => void;
  onToggleLike?: () => void;
  onClose?: () => void;
}

let activeHandlers: NativeRemoteHandlers | null = null;

export function registerNativeRemoteActionListener(handlers: NativeRemoteHandlers): () => void {
  activeHandlers = handlers;
  let lastHandledSeq = 0;
  let lastActionKey = '';
  let lastActionAt = 0;

  // 1. Direct UI-thread evaluation hook used by MusicPlugin.java
  if (typeof window !== 'undefined') {
    (window as any).__spootifyRemoteAction = (action: string, seq?: number) => {
      if (!activeHandlers || !action) return;
      if (typeof seq === 'number' && seq > 0) {
        if (seq === lastHandledSeq) return;
        lastHandledSeq = seq;
      } else {
        const now = Date.now();
        if (!action.startsWith('seek:') && action === lastActionKey && now - lastActionAt < 220) {
          return;
        }
        lastActionKey = action;
        lastActionAt = now;
      }

      if (action === 'play') {
        activeHandlers.onPlay();
      } else if (action === 'pause') {
        activeHandlers.onPause();
      } else if (action === 'next') {
        activeHandlers.onNext();
      } else if (action === 'prev') {
        activeHandlers.onPrev();
      } else if (action === 'toggleLike') {
        activeHandlers.onToggleLike?.();
      } else if (action === 'close' || action === 'stop') {
        activeHandlers.onClose?.();
      } else if (action.startsWith('seek:')) {
        const sec = Number(action.split(':')[1]);
        if (isFinite(sec)) {
          activeHandlers.onSeek(sec);
        }
      }
    };
  }

  // 2. Capacitor Plugin Listener hook
  let pluginListenerRemover: (() => void) | null = null;
  if (isNativeApp() && typeof (NativeMusic as any)?.addListener === 'function') {
    try {
      const listenerPromise = (NativeMusic as any).addListener('remoteAction', (info: { action: string; seq?: number }) => {
        if (!activeHandlers || !info?.action) return;
        (window as any).__spootifyRemoteAction?.(info.action, info.seq);
      });
      pluginListenerRemover = () => {
        listenerPromise.then((handle: any) => handle?.remove?.()).catch(() => {});
      };
    } catch {
      // ignore
    }
  }

  return () => {
    activeHandlers = null;
    if (pluginListenerRemover) {
      pluginListenerRemover();
    }
    if (typeof window !== 'undefined') {
      delete (window as any).__spootifyRemoteAction;
    }
  };
}

let lastNotificationSyncTime = 0;
let lastSyncedTrackId: string | null = null;
let lastSyncedIsPlaying: boolean | null = null;
let lastSyncedIsLiked: boolean | undefined = undefined;

export async function syncNativePlaybackNotification(
  track: Track | null,
  isPlaying: boolean,
  currentTime: number,
  duration: number,
  forceStart: boolean = false,
  isLiked?: boolean,
  forceUpdate: boolean = false
): Promise<void> {
  if (!isNativeApp()) return;

  if (!track) {
    lastSyncedTrackId = null;
    lastSyncedIsPlaying = null;
    lastSyncedIsLiked = undefined;
    try {
      await NativeMusic.stopForeground();
    } catch {}
    return;
  }

  const verifiedCover = getTrackCover(track);
  const payload = {
    title: track.title || 'Spootify',
    artist: track.artist || 'Playing Music',
    album: track.album || 'Spootify',
    thumbnail: verifiedCover.startsWith('http') ? verifiedCover : 'https://spootify.web.app/spootify-logo.png',
    duration: duration || track.duration || 210,
    position: currentTime || 0,
    isPlaying: Boolean(isPlaying),
    ...(typeof isLiked === 'boolean' ? { isLiked } : {}),
  };

  const stateChanged =
    track.id !== lastSyncedTrackId ||
    Boolean(isPlaying) !== lastSyncedIsPlaying ||
    (typeof isLiked === 'boolean' && isLiked !== lastSyncedIsLiked);

  const now = Date.now();
  try {
    if (forceStart || forceUpdate || stateChanged || now - lastNotificationSyncTime > 1500) {
      lastNotificationSyncTime = now;
      lastSyncedTrackId = track.id;
      lastSyncedIsPlaying = Boolean(isPlaying);
      if (typeof isLiked === 'boolean') {
        lastSyncedIsLiked = isLiked;
      }
      if (forceStart) {
        await NativeMusic.startForeground(payload);
      } else {
        await NativeMusic.updateNotification(payload);
      }
    }
  } catch {
    // fallback
  }
}

export type AudioQuality = 'normal' | 'high' | 'audiophile';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number; // in seconds
  coverUrl: string;
  youtubeId?: string;
  spotifyId?: string;
  audioUrl?: string;
  previewUrl?: string;
  audioStartOffset?: number; // start offset in seconds for preview stream
  genre: string;
  bpm: number;
  year: number;
  bitrate: string; // e.g. "FLAC 24-bit/96kHz" or "320 kbps MP3"
  isLossless?: boolean;
  lyrics?: string; // synced LRC format or plain text
  explicit?: boolean;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  coverUrl: string;
  tracks: Track[];
  author: string;
  ownerId?: string;
  ownerName?: string;
  isCurated?: boolean;
  accentColor?: string;
  isPrivate?: boolean;
  createdAt?: number;
}

export interface LyricLine {
  time: number; // seconds
  text: string;
}

export type RepeatMode = 'off' | 'all' | 'one';

export interface Device {
  id: string;
  name: string;
  type: 'computer' | 'smartphone' | 'smart_speaker' | 'tv' | 'headphones';
  isActive: boolean;
  isOnline: boolean;
  volume: number;
  isThisDevice?: boolean;
  accountEmail?: string;
  lastSeen?: number;
  currentTrackId?: string | null;
  isPlaying?: boolean;
}

export interface JamSession {
  roomCode: string;
  hostName: string;
  isActive: boolean;
  currentTrackId?: string;
  currentTime: number;
  isPlaying: boolean;
  participants: {
    id: string;
    name: string;
    avatar: string;
    isHost: boolean;
  }[];
  sharedQueue: Track[];
}

export type ThemeAccent = 'emerald' | 'purple' | 'cyan' | 'amber' | 'rose' | 'crimson';

export interface AccessibilitySettings {
  highContrast: boolean;
  dyslexiaFont: boolean;
  visualBeatPulse: boolean;
  largeText: boolean;
  screenReaderLive: boolean;
}

export interface OfflineCacheStats {
  trackCount: number;
  sizeBytes: number;
  maxSizeBytes: number;
}

export interface UserProfilePreferences {
  displayName?: string;
  username?: string;
  bio?: string;
  customPhotoUrl?: string;
  googlePhotoUrl?: string;
  bannerColor: string;
  isProfilePublic: boolean;
  showRecentlyPlayed: boolean;
  showPublicPlaylists: boolean;
}

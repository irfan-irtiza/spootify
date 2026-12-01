import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Camera,
  Check,
  Download,
  DownloadCloud,
  Eye,
  Headphones,
  Lock,
  Moon,
  Palette,
  Pencil,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
  X,
  Scale,
  ChevronRight,
  Zap,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { ThemeAccent } from '../types/music';
import { formatBytes } from '../utils/player-logic';
import { isNativeApp, NativeMusic } from '../utils/native-bridge';
import { CURRENT_APP_VERSION } from '../utils/apk-updater';
import { getWebPushStatus, WebPushStatus } from '../utils/web-push-client';
import { SpootifyLogo } from './SpootifyLogo';
import { UserAvatar } from './UserAvatar';

export const SettingsModal: React.FC = () => {
  const {
    isSettingsOpen,
    setIsSettingsOpen,
    setIsApkModalOpen,
    openLegalModal,
    themeAccent,
    setThemeAccent,
    accessibility,
    updateAccessibility,
    downloadedTrackIds,
    cacheStorageBytes,
    clearOfflineCache,
    isPrivateSession,
    setIsPrivateSession,
    currentUser,
    setIsAuthModalOpen,
    profilePreferences,
    effectiveAvatarUrl,
    updateUserProfile,
    isEditingProfileInSettings,
    setIsEditingProfileInSettings,
    likedTrackIds,
    libraryPlaylists,
    vancedSettings,
    updateVancedSettings,
    notificationsEnabled,
    enableMediaNotifications,
    showToast,
  } = useMusic();

  const [pushStatus, setPushStatus] = useState<WebPushStatus>('permission_default');
  const nativeApk = isNativeApp();
  const photoFileInputRef = useRef<HTMLInputElement>(null);

  const [draftDisplayName, setDraftDisplayName] = useState('');
  const [draftUsername, setDraftUsername] = useState('');
  const [draftBio, setDraftBio] = useState('');
  const [draftPhotoUrl, setDraftPhotoUrl] = useState('');
  const [draftBannerColor, setDraftBannerColor] = useState('#1ed760');
  const [draftPublicProfile, setDraftPublicProfile] = useState(true);
  const [draftShowRecent, setDraftShowRecent] = useState(true);
  const [draftShowPlaylists, setDraftShowPlaylists] = useState(true);
  const [photoActionMode, setPhotoActionMode] = useState<'keep' | 'custom' | 'google' | 'remove'>('keep');

  useEffect(() => {
    if (!isSettingsOpen) return;
    if (!nativeApk) {
      getWebPushStatus().then(setPushStatus).catch(() => {});
    }
    setDraftDisplayName(currentUser?.displayName || profilePreferences.displayName || '');
    setDraftUsername(profilePreferences.username || '');
    setDraftBio(profilePreferences.bio || '');
    setDraftPhotoUrl(effectiveAvatarUrl || '');
    setDraftBannerColor(profilePreferences.bannerColor || '#1ed760');
    setDraftPublicProfile(profilePreferences.isProfilePublic ?? true);
    setDraftShowRecent(profilePreferences.showRecentlyPlayed ?? true);
    setDraftShowPlaylists(profilePreferences.showPublicPlaylists ?? true);
    setPhotoActionMode('keep');
  }, [isSettingsOpen, nativeApk, notificationsEnabled]);

  if (!isSettingsOpen) return null;

  const PROFILE_BANNER_COLORS = [
    { label: 'Emerald', value: '#1ed760' },
    { label: 'Ocean Blue', value: '#3b82f6' },
    { label: 'Royal Violet', value: '#8b5cf6' },
    { label: 'Rose Pink', value: '#ec4899' },
    { label: 'Warm Amber', value: '#f59e0b' },
    { label: 'Slate', value: '#64748b' },
  ];

  const handleCloseSettings = () => {
    setIsEditingProfileInSettings(false);
    setIsSettingsOpen(false);
  };

  const handleProfileImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const resized = canvas.toDataURL('image/jpeg', 0.82);
        setDraftPhotoUrl(resized);
        setPhotoActionMode('custom');
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = draftDisplayName.trim().slice(0, 60);
    const cleanHandle = draftUsername
      .trim()
      .toLowerCase()
      .replace(/^@+/, '')
      .replace(/[^a-z0-9._]/g, '')
      .slice(0, 30);
    const cleanBio = draftBio.trim().slice(0, 160);
    const trimmedPhoto = draftPhotoUrl.trim();

    const payload: any = {
      displayName: cleanName || undefined,
      username: cleanHandle || undefined,
      bio: cleanBio || undefined,
      bannerColor: draftBannerColor,
      isProfilePublic: draftPublicProfile,
      showRecentlyPlayed: draftShowRecent,
      showPublicPlaylists: draftShowPlaylists,
    };

    if (photoActionMode === 'google') {
      payload.clearCustomPhoto = true;
    } else if (photoActionMode === 'remove') {
      payload.customPhotoUrl = '';
    } else if (photoActionMode === 'custom' || (trimmedPhoto && trimmedPhoto !== effectiveAvatarUrl)) {
      payload.customPhotoUrl = trimmedPhoto;
    }

    await updateUserProfile(payload);
    setIsEditingProfileInSettings(false);
  };

  const accentOptions: { id: ThemeAccent; label: string; color: string }[] = [
    { id: 'emerald', label: 'Spootify Emerald', color: '#1ed760' },
    { id: 'purple', label: 'Cyber Violet', color: '#a855f7' },
    { id: 'cyan', label: 'Electric Cyan', color: '#06b6d4' },
    { id: 'amber', label: 'Warm Amber', color: '#f59e0b' },
    { id: 'rose', label: 'Rose Gold', color: '#f43f5e' },
    { id: 'crimson', label: 'Crimson Red', color: '#ef4444' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-center justify-center px-3 sm:px-4 pt-[max(3rem,calc(env(safe-area-inset-top,0px)+1rem))] pb-[max(1.5rem,calc(env(safe-area-inset-bottom,0px)+1rem))] overflow-hidden cursor-pointer"
      role="dialog"
      aria-label="Settings, Themes and Accessibility"
      onClick={handleCloseSettings}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#141414] border border-white/10 rounded-2xl max-w-2xl w-full max-h-[calc(100dvh-4.5rem)] sm:max-h-[88dvh] overflow-y-auto overscroll-contain p-5 sm:p-8 shadow-2xl space-y-6 animate-scaleUp cursor-default"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <SpootifyLogo className="w-9 h-9" />
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                Settings
              </h2>
              <p className="text-xs text-zinc-400">
                Profile, themes, audio, downloads, and privacy
              </p>
            </div>
          </div>
          <button
            onClick={handleCloseSettings}
            className="p-2 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors"
            aria-label="Close Settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Spotify-Style Profile Card & Inline Customization Editor */}
        <div
          className="rounded-2xl border border-white/10 overflow-hidden shadow-lg"
          style={{
            background: `linear-gradient(135deg, ${(isEditingProfileInSettings ? draftBannerColor : profilePreferences.bannerColor) || '#1ed760'}26 0%, #181818 65%)`,
          }}
        >
          <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              {isEditingProfileInSettings ? (
                <button
                  type="button"
                  onClick={() => photoFileInputRef.current?.click()}
                  className="relative group shrink-0 cursor-pointer rounded-full focus:outline-none focus:ring-2 focus:ring-[#1ed760]"
                  title="Change profile photo"
                  aria-label="Change profile photo"
                >
                  <UserAvatar
                    src={draftPhotoUrl}
                    name={draftDisplayName || currentUser?.displayName || profilePreferences.displayName || 'Guest Listener'}
                    sizeClass="w-16 h-16"
                    textClass="text-xl"
                    accentColor={draftBannerColor}
                    showGuestIcon={!currentUser && !draftPhotoUrl}
                    className="ring-2 ring-white/15 shadow-lg"
                  />
                  <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#1ed760] text-black flex items-center justify-center shadow-md ring-2 ring-[#181818]">
                    <Camera className="w-3.5 h-3.5" />
                  </span>
                </button>
              ) : (
                <UserAvatar
                  src={effectiveAvatarUrl}
                  name={currentUser?.displayName || profilePreferences.displayName || currentUser?.email || 'Guest Listener'}
                  sizeClass="w-16 h-16"
                  textClass="text-xl"
                  accentColor={profilePreferences.bannerColor}
                  showGuestIcon={!currentUser && !effectiveAvatarUrl}
                  className="ring-2 ring-white/15 shadow-lg shrink-0"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 whitespace-nowrap">
                  {profilePreferences.isProfilePublic ? 'Public Profile' : 'Private Profile'}
                </p>
                <p className="text-base sm:text-lg font-black text-white truncate">
                  {(isEditingProfileInSettings && draftDisplayName.trim()) ||
                    currentUser?.displayName ||
                    profilePreferences.displayName ||
                    'Guest Listener'}
                </p>
                <p className="text-xs text-zinc-300 truncate">
                  {profilePreferences.username
                    ? `@${profilePreferences.username}`
                    : currentUser?.email || 'Sign in with Google to sync across devices'}
                </p>
                {profilePreferences.bio && (
                  <p className="text-[11px] text-zinc-400 mt-1 line-clamp-2">{profilePreferences.bio}</p>
                )}
                <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 mt-2 text-xs text-zinc-400 tabular-nums">
                  <span className="whitespace-nowrap"><strong className="text-white">{likedTrackIds.size}</strong> Liked</span>
                  <span className="whitespace-nowrap"><strong className="text-white">{libraryPlaylists.length}</strong> Playlists</span>
                  <span className="whitespace-nowrap"><strong className="text-white">{downloadedTrackIds.size}</strong> Offline</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
              {!currentUser && (
                <button
                  type="button"
                  onClick={() => {
                    handleCloseSettings();
                    setIsAuthModalOpen(true);
                  }}
                  className="flex-1 sm:flex-initial justify-center px-3.5 py-2 sm:py-1.5 rounded-full bg-white text-black font-bold text-xs hover:scale-105 transition-transform cursor-pointer text-center"
                >
                  Sign in
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsEditingProfileInSettings(!isEditingProfileInSettings)}
                className="flex-1 sm:flex-initial justify-center px-3.5 py-2 sm:py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Pencil className="w-3.5 h-3.5 text-[#1ed760]" />
                <span>{isEditingProfileInSettings ? 'Close editor' : 'Edit profile'}</span>
              </button>
            </div>
          </div>

          {isEditingProfileInSettings && (
            <form
              onSubmit={handleSaveProfile}
              className="border-t border-white/10 bg-[#121212]/90 p-4 sm:p-5 space-y-4 animate-fadeIn"
            >
              {/* Photo Upload & Controls */}
              <div className="space-y-2.5">
                <input
                  ref={photoFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleProfileImageUpload}
                  className="hidden"
                />
                <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block">
                  Profile Photo
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => photoFileInputRef.current?.click()}
                    className="px-3.5 py-1.5 rounded-full bg-[#1ed760] text-black font-bold text-xs flex items-center gap-1.5 hover:brightness-105 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload photo</span>
                  </button>
                  {profilePreferences.googlePhotoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraftPhotoUrl(profilePreferences.googlePhotoUrl || '');
                        setPhotoActionMode('google');
                      }}
                      className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-white font-semibold text-xs cursor-pointer"
                    >
                      Use Google photo
                    </button>
                  )}
                  {draftPhotoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraftPhotoUrl('');
                        setPhotoActionMode('remove');
                      }}
                      className="px-3.5 py-1.5 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold text-xs cursor-pointer"
                    >
                      Remove photo
                    </button>
                  )}
                </div>
                <input
                  type="url"
                  value={
                    draftPhotoUrl.startsWith('data:') ||
                    draftPhotoUrl === (profilePreferences.googlePhotoUrl || '')
                      ? ''
                      : draftPhotoUrl
                  }
                  onChange={(e) => {
                    setDraftPhotoUrl(e.target.value);
                    setPhotoActionMode('custom');
                  }}
                  placeholder="Or paste custom image URL (https://...)"
                  className="w-full bg-black/60 border border-white/15 focus:border-[#1ed760] rounded-lg px-3 py-2 text-xs text-white placeholder:text-zinc-500 outline-none"
                />
              </div>

              {/* Name & @Handle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
                    Display Name
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={draftDisplayName}
                    onChange={(e) => setDraftDisplayName(e.target.value)}
                    placeholder="Your display name"
                    className="w-full bg-black/60 border border-white/15 focus:border-[#1ed760] rounded-lg px-3 py-2 text-xs text-white placeholder:text-zinc-500 outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
                    Username Handle
                  </label>
                  <div className="relative">
                    <span className="text-xs font-bold text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2">@</span>
                    <input
                      type="text"
                      maxLength={30}
                      value={draftUsername}
                      onChange={(e) =>
                        setDraftUsername(e.target.value.toLowerCase().replace(/[^a-z0-9._]/g, ''))
                      }
                      placeholder="username"
                      className="w-full bg-black/60 border border-white/15 focus:border-[#1ed760] rounded-lg pl-7 pr-3 py-2 text-xs text-white placeholder:text-zinc-500 outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Bio */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                    Bio
                  </label>
                  <span className="text-[10px] text-zinc-500 tabular-nums">{draftBio.length}/160</span>
                </div>
                <textarea
                  rows={2}
                  maxLength={160}
                  value={draftBio}
                  onChange={(e) => setDraftBio(e.target.value)}
                  placeholder="Tell listeners about your music taste..."
                  className="w-full bg-black/60 border border-white/15 focus:border-[#1ed760] rounded-lg px-3 py-2 text-xs text-white placeholder:text-zinc-500 outline-none resize-none"
                />
              </div>

              {/* Banner Accent Swatches */}
              <div>
                <label className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider block mb-2">
                  Profile Banner Color
                </label>
                <div className="flex flex-wrap items-center gap-2.5">
                  {PROFILE_BANNER_COLORS.map((swatch) => {
                    const selected = draftBannerColor === swatch.value;
                    return (
                      <button
                        key={swatch.value}
                        type="button"
                        onClick={() => setDraftBannerColor(swatch.value)}
                        title={swatch.label}
                        className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                          selected ? 'ring-2 ring-white scale-110' : 'opacity-80 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: swatch.value }}
                      >
                        {selected && <Check className="w-4 h-4 text-black" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Spotify Profile Social & Privacy Toggles */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  role="switch"
                  aria-checked={draftPublicProfile}
                  onClick={() => setDraftPublicProfile(!draftPublicProfile)}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-zinc-900 border border-white/10 text-left cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-white">Public Profile</p>
                    <p className="text-[10px] text-zinc-400">Allow others to view your profile</p>
                  </div>
                  <div className={`inline-flex items-center w-11 h-6 min-w-[44px] rounded-full p-0.5 transition-colors shrink-0 ${draftPublicProfile ? 'bg-[#1ed760]' : 'bg-zinc-700'}`}>
                    <span className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${draftPublicProfile ? 'translate-x-5' : 'translate-x-0'}`} />
                  </div>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={draftShowRecent}
                  onClick={() => setDraftShowRecent(!draftShowRecent)}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-zinc-900 border border-white/10 text-left cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-white">Recently Played Artists</p>
                    <p className="text-[10px] text-zinc-400">Display recent artists on profile</p>
                  </div>
                  <div className={`inline-flex items-center w-11 h-6 min-w-[44px] rounded-full p-0.5 transition-colors shrink-0 ${draftShowRecent ? 'bg-[#1ed760]' : 'bg-zinc-700'}`}>
                    <span className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${draftShowRecent ? 'translate-x-5' : 'translate-x-0'}`} />
                  </div>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={draftShowPlaylists}
                  onClick={() => setDraftShowPlaylists(!draftShowPlaylists)}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-zinc-900 border border-white/10 text-left cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-white">Public Playlists</p>
                    <p className="text-[10px] text-zinc-400">Feature your public playlists</p>
                  </div>
                  <div className={`inline-flex items-center w-11 h-6 min-w-[44px] rounded-full p-0.5 transition-colors shrink-0 ${draftShowPlaylists ? 'bg-[#1ed760]' : 'bg-zinc-700'}`}>
                    <span className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${draftShowPlaylists ? 'translate-x-5' : 'translate-x-0'}`} />
                  </div>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isPrivateSession}
                  onClick={() => setIsPrivateSession(!isPrivateSession)}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-zinc-900 border border-white/10 text-left cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-white">Private Session</p>
                    <p className="text-[10px] text-zinc-400">Hide live listening activity</p>
                  </div>
                  <div className={`inline-flex items-center w-11 h-6 min-w-[44px] rounded-full p-0.5 transition-colors shrink-0 ${isPrivateSession ? 'bg-[#1ed760]' : 'bg-zinc-700'}`}>
                    <span className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${isPrivateSession ? 'translate-x-5' : 'translate-x-0'}`} />
                  </div>
                </button>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditingProfileInSettings(false)}
                  className="px-4 py-2 rounded-full bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#1ed760] hover:bg-[#1fdf64] text-black text-xs font-extrabold cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Background Playback & Audio */}
        <div className="p-4 rounded-2xl bg-zinc-900 border border-white/10 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Headphones className="w-4 h-4 text-[#1ed760]" />
              Background Playback
            </label>
          </div>
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            Audio-only playback with lock-screen continuity and gapless queue transitions.
          </p>

          <div className="space-y-2 pt-1">
            {/* Background Play Toggle */}
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-black/40 border border-white/5">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-[#1ed760] shrink-0" />
                  Background Play
                </p>
                <p className="text-[11px] text-zinc-400">
                  Keep music playing when screen is locked or switching apps.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const nextVal = !vancedSettings.backgroundPlayEnabled;
                  updateVancedSettings({ backgroundPlayEnabled: nextVal });
                  showToast(nextVal ? 'Background Play enabled' : 'Background Play disabled');
                }}
                role="switch"
                aria-checked={vancedSettings.backgroundPlayEnabled}
                className={`inline-flex items-center w-11 h-6 min-w-[44px] rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
                  vancedSettings.backgroundPlayEnabled ? 'bg-[#1ed760]' : 'bg-zinc-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    vancedSettings.backgroundPlayEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Skip Non-Music Intros */}
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-black/40 border border-white/5">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white">
                  Prefer Official Audio
                </p>
                <p className="text-[11px] text-zinc-400">
                  Prefer official audio tracks over music videos.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateVancedSettings({ sponsorBlockPureAudio: !vancedSettings.sponsorBlockPureAudio })
                }
                role="switch"
                aria-checked={vancedSettings.sponsorBlockPureAudio}
                className={`inline-flex items-center w-11 h-6 min-w-[44px] rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
                  vancedSettings.sponsorBlockPureAudio ? 'bg-[#1ed760]' : 'bg-zinc-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    vancedSettings.sponsorBlockPureAudio ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Gapless Zero-Drop Queue Preload */}
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-black/40 border border-white/5">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white">Gapless Queue Pre-Buffering</p>
                <p className="text-[11px] text-zinc-400">
                  Pre-resolves upcoming tracks so songs switch instantly even with screen locked.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateVancedSettings({ gaplessPreload: !vancedSettings.gaplessPreload })
                }
                role="switch"
                aria-checked={vancedSettings.gaplessPreload}
                className={`inline-flex items-center w-11 h-6 min-w-[44px] rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
                  vancedSettings.gaplessPreload ? 'bg-[#1ed760]' : 'bg-zinc-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    vancedSettings.gaplessPreload ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Native Android APK Battery Optimization Exemption */}
            {isNativeApp() && (
              <button
                onClick={async () => {
                  try {
                    await NativeMusic.requestBackgroundPermission?.();
                    showToast('Android Background Battery exemption requested');
                  } catch {
                    showToast('Allow Unrestricted Battery in Android App Info for 24/7 playback');
                  }
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-[#1ed760]/15 hover:bg-[#1ed760]/25 border border-[#1ed760]/40 text-[#1ed760] font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                Allow Unrestricted Android Background Battery
              </button>
            )}
          </div>
        </div>

        {/* Section 1: Dark Mode Theme & Custom Accents */}
        <div>
          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5 mb-3">
            <Moon className="w-4 h-4 text-purple-400" />
            Dark Mode Accent Colors
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {accentOptions.map((opt) => {
              const isSelected = themeAccent === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => setThemeAccent(opt.id)}
                  className={`p-3 rounded-xl border flex items-center justify-between text-left transition-all ${
                    isSelected
                      ? 'border-[var(--accent-color)] bg-[var(--accent-color)]/10'
                      : 'border-white/5 bg-zinc-900 hover:bg-zinc-800'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-4 h-4 rounded-full shadow-sm"
                      style={{ backgroundColor: opt.color }}
                    />
                    <span className="text-xs font-bold text-white">{opt.label}</span>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-[var(--accent-color)]" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Section 2: Accessibility Suite (Visual & Hearing Impairments) */}
        <div className="border-t border-white/10 pt-4">
          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5 mb-3">
            <Eye className="w-4 h-4 text-blue-400" />
            Accessibility Suite (Visual & Hearing Impairments)
          </label>
          <div className="space-y-2.5">
            {/* High-Contrast Mode */}
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-zinc-900 border border-white/5">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white">High-Contrast Mode</p>
                <p className="text-[11px] text-zinc-400">
                  Increases border definition and text contrast for visual clarity.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateAccessibility({ highContrast: !accessibility.highContrast })
                }
                role="switch"
                aria-checked={accessibility.highContrast}
                className={`inline-flex items-center w-11 h-6 min-w-[44px] rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
                  accessibility.highContrast ? 'bg-[var(--accent-color)]' : 'bg-zinc-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    accessibility.highContrast ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Dyslexia-Friendly Font */}
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-zinc-900 border border-white/5">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white">Dyslexia-Friendly Font</p>
                <p className="text-[11px] text-zinc-400">
                  Switches UI typography to weighted, easily distinguishable letterforms.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateAccessibility({ dyslexiaFont: !accessibility.dyslexiaFont })
                }
                role="switch"
                aria-checked={accessibility.dyslexiaFont}
                className={`inline-flex items-center w-11 h-6 min-w-[44px] rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
                  accessibility.dyslexiaFont ? 'bg-[var(--accent-color)]' : 'bg-zinc-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    accessibility.dyslexiaFont ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Visual Beat Pulse for Hearing Impairments */}
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-zinc-900 border border-white/5">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white">
                  Visual Beat Pulse
                </p>
                <p className="text-[11px] text-zinc-400">
                  Rhythmically flashes gentle visual boundary glow in sync with audio bass beats.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateAccessibility({ visualBeatPulse: !accessibility.visualBeatPulse })
                }
                role="switch"
                aria-checked={accessibility.visualBeatPulse}
                className={`inline-flex items-center w-11 h-6 min-w-[44px] rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
                  accessibility.visualBeatPulse ? 'bg-[var(--accent-color)]' : 'bg-zinc-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    accessibility.visualBeatPulse ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Section 3: Offline Storage & Cache Manager */}
        <div className="border-t border-white/10 pt-4">
          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5 mb-3">
            <DownloadCloud className="w-4 h-4 text-emerald-400" />
            Local Device Offline Storage (Not Synced to Cloud)
          </label>
          <div className="p-4 rounded-xl bg-zinc-900 border border-white/5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-white">Cached Audio Storage (This Device Only)</p>
                <p className="text-[11px] text-zinc-400">
                  {downloadedTrackIds.size} tracks saved locally for offline listening
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-[var(--accent-color)]">
                {formatBytes(cacheStorageBytes)} / 5.0 GB
              </span>
            </div>

            {/* Storage Progress Bar */}
            <div className="w-full h-2 rounded-full bg-zinc-800 overflow-hidden">
              <div
                className="h-full bg-[var(--accent-color)] rounded-full transition-all"
                style={{
                  width: `${Math.min(
                    100,
                    Math.max(2, (cacheStorageBytes / (5 * 1024 * 1024 * 1024)) * 100)
                  )}%`,
                }}
              />
            </div>

            <div className="flex justify-end pt-1">
              <button
                onClick={clearOfflineCache}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 text-red-400" />
                <span>Clear Cache Storage</span>
              </button>
            </div>
          </div>
        </div>

        {/* Section 4: Privacy & Cloud Security */}
        <div className="border-t border-white/10 pt-4">
          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5 mb-3">
            <Lock className="w-4 h-4 text-amber-400" />
            Privacy &amp; Security
          </label>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-zinc-900 border border-white/5">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white">Private Listening Session</p>
                <p className="text-[11px] text-zinc-400">
                  Temporarily hide your listening activity from Friend Activity.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPrivateSession(!isPrivateSession)}
                role="switch"
                aria-checked={isPrivateSession}
                className={`inline-flex items-center w-11 h-6 min-w-[44px] rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
                  isPrivateSession ? 'bg-[var(--accent-color)]' : 'bg-zinc-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    isPrivateSession ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-zinc-900 border border-white/5">
              <div className="flex items-center gap-2.5 min-w-0">
                <Bell className="w-4 h-4 text-[#1ed760] shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white">Notifications</p>
                  <p className="text-[11px] text-zinc-400">
                    {nativeApk
                      ? 'In-app alerts active. Install Spootify PWA in Chrome for closed-app push.'
                      : pushStatus === 'active'
                      ? 'Background push active on this device'
                      : pushStatus === 'permission_denied'
                      ? 'Blocked in browser site settings'
                      : 'Receive alerts even when Spootify is closed'}
                  </p>
                </div>
              </div>
              <button
                onClick={async () => {
                  await enableMediaNotifications();
                  if (!nativeApk) {
                    const next = await getWebPushStatus().catch(() => 'not_subscribed' as WebPushStatus);
                    setPushStatus(next);
                  }
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 transition-colors cursor-pointer ${
                  (nativeApk ? notificationsEnabled : pushStatus === 'active')
                    ? 'bg-[#1ed760]/15 text-[#1ed760] border border-[#1ed760]/40 hover:bg-[#1ed760]/25'
                    : 'bg-[#1ed760] text-black hover:bg-[#1fdf64]'
                }`}
              >
                {(nativeApk ? notificationsEnabled : pushStatus === 'active') ? 'Active' : 'Enable'}
              </button>
            </div>
          </div>
        </div>

        {/* Section 4.5: Android APK Card */}
        <div className="border-t border-white/10 pt-4">
          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5 mb-3">
            <Smartphone className="w-4 h-4 text-[#1ed760]" />
            Spootify for Android
          </label>
          <div className="p-3.5 rounded-xl bg-zinc-900 border border-white/5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#1ed760]/15 text-[#1ed760] flex items-center justify-center shrink-0">
                <Download className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Spootify Android APK (v{CURRENT_APP_VERSION})</p>
                <p className="text-[11px] text-zinc-400">
                  Genuine Android package with native Back button and background playback.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('spootify-check-update'));
                }}
                className="px-3 py-1.5 rounded-lg border border-white/10 hover:border-white/20 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#1ed760]" />
                <span>Check updates</span>
              </button>
              <button
                onClick={() => {
                  setIsSettingsOpen(false);
                  setIsApkModalOpen(true);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-[#1ed760] text-black text-xs font-bold hover:scale-105 transition-transform cursor-pointer"
              >
                Get APK
              </button>
            </div>
          </div>
        </div>

        {/* Section 5: Legal & Public Policies */}
        <div className="border-t border-white/10 pt-4">
          <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5 mb-3">
            <Scale className="w-4 h-4 text-emerald-400" />
            Legal, Terms &amp; Privacy Policies
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              onClick={() => {
                setIsSettingsOpen(false);
                openLegalModal('terms');
              }}
              className="p-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/5 flex items-center justify-between text-left transition-colors cursor-pointer"
            >
              <div>
                <p className="text-xs font-bold text-white">Terms of Service</p>
                <p className="text-[11px] text-zinc-400">Streaming license, DMCA &amp; acceptable use</p>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-500" />
            </button>
            <button
              onClick={() => {
                setIsSettingsOpen(false);
                openLegalModal('privacy');
              }}
              className="p-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-white/5 flex items-center justify-between text-left transition-colors cursor-pointer"
            >
              <div>
                <p className="text-xs font-bold text-white">Privacy Policy</p>
                <p className="text-[11px] text-zinc-400">Zero data sale, GDPR &amp; encryption details</p>
              </div>
              <ChevronRight className="w-4 h-4 text-zinc-500" />
            </button>
          </div>
        </div>

        {/* Section 6: Version */}
        <div className="border-t border-white/10 pt-4 text-center text-xs">
          <p className="text-zinc-400 font-medium">Spootify · v{CURRENT_APP_VERSION}</p>
        </div>
      </div>
    </div>
  );
};

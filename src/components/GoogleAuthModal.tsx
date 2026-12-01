import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, Cloud, LogOut, ShieldCheck, AlertCircle, Loader2, Mail, User as UserIcon, RefreshCw } from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { SpootifyLogo } from './SpootifyLogo';
import { UserAvatar } from './UserAvatar';
import { isNativeApp } from '../utils/native-bridge';
import { CURRENT_APP_VERSION } from '../utils/apk-updater';

const GoogleIcon = () => (
  <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
    />
  </svg>
);

export const GoogleAuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    setIsAuthModalOpen,
    currentUser,
    loginWithGoogle,
    loginWithInAppAccount,
    logoutUser,
    likedTrackIds,
    libraryPlaylists,
    downloadedTrackIds,
    profilePreferences,
    effectiveAvatarUrl,
    openProfileCustomization,
    cloudSyncStatus,
    lastCloudSyncError,
    accountSyncId,
    forceAccountSyncNow,
    showToast,
  } = useMusic();

  const shortSyncId = accountSyncId
    ? `${accountSyncId.slice(0, 9)}...${accountSyncId.slice(-4)}`
    : 'None';

  const nativeApk = isNativeApp();
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncingNow, setIsSyncingNow] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [nameInput, setNameInput] = useState('');

  useEffect(() => {
    if (isAuthModalOpen) {
      setErrorMessage(null);
    }
  }, [isAuthModalOpen]);

  if (!isAuthModalOpen) return null;

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      await loginWithGoogle();
    } catch (err: any) {
      const msg = err?.message || 'Google sign-in could not be completed. Please try again.';
      setErrorMessage(msg);
      if (nativeApk) {
        setShowEmailForm(true);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleInAppEmailLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = emailInput.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    const cleanName = nameInput.trim() || cleanEmail.split('@')[0];
    setErrorMessage(null);
    loginWithInAppAccount(cleanEmail, cleanName, '');
  };

  const handleForceSync = async () => {
    if (isSyncingNow) return;
    setIsSyncingNow(true);
    try {
      const ok = await forceAccountSyncNow();
      showToast(ok ? 'Account songs & playlists synced!' : 'Offline — saved locally until back online');
    } finally {
      setIsSyncingNow(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Google Account Login"
      onClick={() => setIsAuthModalOpen(false)}
      className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-md flex items-center justify-center px-3 sm:px-4 pt-[max(3rem,calc(env(safe-area-inset-top,0px)+1rem))] pb-[max(1.5rem,calc(env(safe-area-inset-bottom,0px)+1rem))] overflow-hidden animate-fadeIn cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[calc(100dvh-4.5rem)] sm:max-h-[88dvh] overflow-y-auto overscroll-contain bg-[#121212] border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl relative text-center cursor-default"
      >
        <button
          onClick={() => setIsAuthModalOpen(false)}
          aria-label="Close authentication modal"
          className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#b3b3b3] hover:text-white absolute top-4 right-4 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex justify-center mb-4">
          <SpootifyLogo className="w-14 h-14" />
        </div>

        {currentUser ? (
          <div className="space-y-5">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1ed760] mb-2">
                <CheckCircle2 className="w-4 h-4" />
                Google Account Active
              </span>
              <h2 className="text-2xl font-black text-white tracking-tight flex items-center justify-center gap-2">
                <span>{currentUser.displayName || 'Google User'}</span>
              </h2>
              <p className="text-xs text-[#b3b3b3] mt-0.5">
                {currentUser.email}
              </p>
            </div>

            <div className="flex flex-col items-center gap-2">
              <UserAvatar
                src={effectiveAvatarUrl || currentUser.photoURL}
                name={currentUser.displayName || currentUser.email}
                sizeClass="w-20 h-20"
                textClass="text-2xl"
                accentColor={profilePreferences.bannerColor}
                className="ring-2 ring-[#1ed760] shadow-xl"
              />
              {profilePreferences.username && (
                <span className="text-xs font-semibold text-zinc-400">
                  @{profilePreferences.username}
                </span>
              )}
            </div>

            <div className="bg-[#1f1f1f] rounded-xl p-4 text-left space-y-2.5">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="text-[#b3b3b3] flex items-center gap-1.5">
                  <Cloud
                    className={`w-4 h-4 ${
                      cloudSyncStatus === 'offline'
                        ? 'text-zinc-400'
                        : cloudSyncStatus === 'syncing' || isSyncingNow
                        ? 'text-amber-400 animate-pulse'
                        : 'text-[#1ed760]'
                    }`}
                  />
                  Cloud Sync
                </span>
                <div className="flex items-center gap-2">
                  <span
                    className={`font-medium ${
                      cloudSyncStatus === 'offline'
                        ? 'text-zinc-400'
                        : cloudSyncStatus === 'syncing' || isSyncingNow
                        ? 'text-amber-400'
                        : 'text-[#1ed760]'
                    }`}
                  >
                    {isSyncingNow || cloudSyncStatus === 'syncing'
                      ? 'Syncing...'
                      : cloudSyncStatus === 'offline'
                      ? 'Offline'
                      : 'Live Sync Active'}
                  </span>
                  <button
                    type="button"
                    onClick={handleForceSync}
                    disabled={isSyncingNow}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 hover:bg-white/15 text-[11px] font-semibold text-white transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3 h-3 ${isSyncingNow ? 'animate-spin text-[#1ed760]' : ''}`} />
                    Sync now
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#b3b3b3]">Liked Songs</span>
                <span className="font-bold text-white tabular-nums">
                  {likedTrackIds.size} tracks
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#b3b3b3]">Library Playlists</span>
                <span className="font-bold text-white tabular-nums">
                  {libraryPlaylists.length} playlists
                </span>
              </div>
              <div className="flex items-center justify-between text-xs pt-1 border-t border-white/10">
                <span className="text-[#b3b3b3]">Local Downloads</span>
                <span className="font-bold text-zinc-300 tabular-nums">
                  {downloadedTrackIds.size} tracks
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] pt-1 border-t border-white/10 text-zinc-400">
                <span>Sync ID &bull; v{CURRENT_APP_VERSION}</span>
                <span className="font-mono text-zinc-300">{shortSyncId}</span>
              </div>
              {lastCloudSyncError && (
                <div className="mt-2 p-2.5 rounded-lg bg-rose-950/60 border border-rose-500/40 text-[11px] text-rose-200 leading-snug break-words">
                  Sync Notice: {lastCloudSyncError}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2.5 pt-2">
              <button
                onClick={() => setIsAuthModalOpen(false)}
                className="w-full py-3 rounded-full bg-[#1ed760] hover:bg-[#1fdf64] text-black font-bold text-sm transition-transform hover:scale-[1.02] cursor-pointer"
              >
                Continue Listening
              </button>
              <button
                onClick={() => {
                  setIsAuthModalOpen(false);
                  openProfileCustomization();
                }}
                className="w-full py-2.5 rounded-full bg-white/10 hover:bg-white/15 text-white font-bold text-xs transition-colors cursor-pointer"
              >
                Edit Profile
              </button>
              <button
                onClick={async () => {
                  await logoutUser();
                  setIsAuthModalOpen(false);
                }}
                className="w-full py-2.5 rounded-full border border-[#727272] hover:border-white text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Sign out of Google
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                Log in to Spootify
              </h2>
              <p className="text-sm text-[#b3b3b3] mt-2">
                Sign in with Google to sync your playlists, liked tracks, and audio settings across all devices.
              </p>
            </div>

            {errorMessage && (
              <div className="bg-rose-950/50 border border-rose-500/30 rounded-xl p-3.5 text-left text-xs text-rose-300 flex items-start gap-2.5 animate-fadeIn">
                <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-400 mt-0.5" />
                <div className="flex-1">
                  <p className="font-semibold text-rose-200">Sign-in Notice</p>
                  <p className="mt-0.5 text-rose-300/90 leading-relaxed">{errorMessage}</p>
                </div>
              </div>
            )}

            <div className="space-y-3 pt-2">
              <button
                onClick={handleGoogleLogin}
                disabled={isLoading}
                className="w-full py-3.5 px-4 rounded-full bg-white hover:bg-zinc-100 disabled:opacity-75 disabled:cursor-wait text-black font-bold text-sm flex items-center justify-center gap-3 transition-transform hover:scale-[1.02] shadow-xl cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin text-zinc-600" />
                    <span>Connecting to Google...</span>
                  </>
                ) : (
                  <>
                    <GoogleIcon />
                    <span>Continue with Google</span>
                  </>
                )}
              </button>

              {nativeApk && (
                <div className="pt-2 space-y-3">
                  {!showEmailForm ? (
                    <button
                      type="button"
                      onClick={() => setShowEmailForm(true)}
                      className="w-full py-2.5 px-4 rounded-full bg-white/10 hover:bg-white/15 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Mail className="w-4 h-4 text-[#1ed760]" />
                      <span>Sign in with Email &amp; Name</span>
                    </button>
                  ) : (
                    <form
                      onSubmit={handleInAppEmailLogin}
                      className="p-4 rounded-xl bg-[#1a1a1a] border border-white/10 text-left space-y-3 animate-fadeIn"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-white flex items-center gap-1.5">
                          <Mail className="w-3.5 h-3.5 text-[#1ed760]" />
                          Sign in with Email
                        </p>
                      </div>
                      <div className="space-y-2">
                        <div className="relative">
                          <Mail className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="email"
                            required
                            value={emailInput}
                            onChange={(e) => setEmailInput(e.target.value)}
                            placeholder="your@gmail.com"
                            className="w-full bg-black/50 border border-white/15 focus:border-[#1ed760] rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500 outline-none"
                          />
                        </div>
                        <div className="relative">
                          <UserIcon className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={nameInput}
                            onChange={(e) => setNameInput(e.target.value)}
                            placeholder="Display Name (optional)"
                            className="w-full bg-black/50 border border-white/15 focus:border-[#1ed760] rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500 outline-none"
                          />
                        </div>
                      </div>
                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-full bg-[#1ed760] hover:bg-[#1fdf64] text-black font-extrabold text-xs transition-transform active:scale-95 cursor-pointer"
                      >
                        Sign In &amp; Sync Library
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-white/10 flex items-center justify-center gap-2 text-xs text-[#a7a7a7]">
              <ShieldCheck className="w-4 h-4 text-[#1ed760]" />
              <span>Google Sign-In</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

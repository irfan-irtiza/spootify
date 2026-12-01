import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Disc3,
  Download,
  Home,
  ListMusic,
  LogOut,
  Search,
  Settings,
  Shield,
  Sliders,
  Smartphone,
  Upload,
  User,
  Users,
  WifiOff,
  X,
  FileText,
  Scale,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { SpootifyLogo } from './SpootifyLogo';
import { UserAvatar } from './UserAvatar';

interface HeaderProps {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  currentView: string;
  setCurrentView: (view: string) => void;
  onResetPlaylist: () => void;
  isMobileDrawerOpen?: boolean;
  setIsMobileDrawerOpen?: (open: boolean) => void;
}

export const Header: React.FC<HeaderProps> = ({
  searchQuery,
  setSearchQuery,
  currentView,
  setCurrentView,
  onResetPlaylist,
  isMobileDrawerOpen = false,
  setIsMobileDrawerOpen,
}) => {
  const {
    performGlobalSearch,
    activeJam,
    setIsJamModalOpen,
    setIsSettingsOpen,
    setIsEqualizerOpen,
    setIsAIDiscoveryOpen,
    setIsApkModalOpen,
    setIsUploadReleaseOpen,
    setIsSpotifyImportOpen,
    rightPanelTab,
    setRightPanelTab,
    isOfflineMode,
    offlineReason,
    toggleOfflineMode,
    isPrivateSession,
    setIsPrivateSession,
    currentUser,
    setIsAuthModalOpen,
    openLegalModal,
    logoutUser,
    profilePreferences,
    effectiveAvatarUrl,
    openProfileCustomization,
  } = useMusic();

  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  // Debounce universal search when user types
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery.trim().length >= 2) {
        performGlobalSearch(searchQuery);
      }
    }, 320);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const displayName = currentUser?.displayName || 'Guest Listener';
  const avatarInitial = currentUser?.displayName
    ? currentUser.displayName.charAt(0).toUpperCase()
    : '';

  return (
    <>
      {/* ================= 1. SPOOTIFY DESKTOP GLOBAL TOP BAR (md+) ================= */}
      <header className="hidden md:flex h-16 bg-black px-4 items-center justify-between gap-4 select-none shrink-0 z-30">
        {/* Left Zone: Circular Spootify Logo + History Navigation */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => {
              setCurrentView('home');
              onResetPlaylist();
            }}
            className="flex items-center gap-2.5 group focus:outline-none cursor-pointer"
            title="Spootify"
          >
            <SpootifyLogo className="w-9 h-9 group-hover:scale-105 transition-transform" />
            <span className="font-extrabold text-lg tracking-tight text-white">
              Spootify
            </span>
          </button>

          {/* Desktop Back / Forward Buttons */}
          <div className="flex items-center gap-1.5 ml-2">
            <button
              onClick={() => {
                if (window.history.length > 1) {
                  window.history.back();
                } else {
                  setCurrentView('home');
                  onResetPlaylist();
                }
              }}
              className="w-8 h-8 rounded-full bg-[#1f1f1f] hover:bg-[#2a2a2a] flex items-center justify-center text-[#b3b3b3] hover:text-white transition-colors cursor-pointer"
              title="Go back"
              aria-label="Go back"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => {
                if (window.history.length > 1) {
                  window.history.forward();
                } else {
                  setCurrentView('search');
                }
              }}
              className="w-8 h-8 rounded-full bg-[#1f1f1f] hover:bg-[#2a2a2a] flex items-center justify-center text-[#b3b3b3] hover:text-white transition-colors cursor-pointer"
              title="Go forward"
              aria-label="Go forward"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Center Zone: Home Button + Universal Pill Search Bar */}
        <div className="flex items-center justify-center gap-2 flex-1 max-w-[540px]">
          <button
            onClick={() => {
              setCurrentView('home');
              onResetPlaylist();
            }}
            className={`w-12 h-12 rounded-full bg-[#1f1f1f] hover:bg-[#2a2a2a] flex items-center justify-center transition-transform hover:scale-105 shrink-0 cursor-pointer ${
              currentView === 'home' ? 'text-white' : 'text-[#b3b3b3] hover:text-white'
            }`}
            title="Home"
            aria-label="Home"
          >
            <Home className="w-5 h-5" />
          </button>

          <div className="relative flex-1 flex items-center h-12 rounded-full bg-[#1f1f1f] hover:bg-[#2a2a2a] focus-within:bg-[#242424] focus-within:ring-2 focus-within:ring-white/90 px-3.5 gap-2.5 transition-all group">
            <Search className="w-5 h-5 text-[#b3b3b3] group-focus-within:text-white shrink-0" />
            <input
              type="text"
              placeholder="What do you want to play?"
              value={searchQuery}
              onChange={(e) => {
                const val = e.target.value;
                setSearchQuery(val);
                if (currentView !== 'search' && val) {
                  setCurrentView('search');
                }
              }}
              onFocus={() => {
                if (currentView !== 'search') setCurrentView('search');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery.trim()) {
                  performGlobalSearch(searchQuery);
                  setCurrentView('search');
                }
              }}
              className="w-full bg-transparent text-sm text-white placeholder-[#b3b3b3] outline-none truncate"
              aria-label="What do you want to play?"
            />

            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="text-[#b3b3b3] hover:text-white p-1 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}

            <div className="flex items-center pl-3 border-l border-[#3e3e3e]">
              <button
                onClick={() => {
                  setSearchQuery('');
                  setCurrentView('search');
                }}
                className={`text-[#b3b3b3] hover:text-white transition-colors cursor-pointer ${
                  currentView === 'search' && !searchQuery ? 'text-white' : ''
                }`}
                title="Browse all genres"
                aria-label="Browse categories"
              >
                <Compass className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Zone: Utility Actions + Google Login / Profile Menu */}
        <div className="flex items-center gap-2 shrink-0">
          {isOfflineMode && (
            <button
              onClick={toggleOfflineMode}
              className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1ed760]/15 text-[#1ed760] text-xs font-bold hover:bg-[#1ed760]/25 transition-colors cursor-pointer"
              title={
                offlineReason === 'slow-network'
                  ? 'Weak or slow connection detected — Smart Offline Mode active (click to go online)'
                  : 'Offline mode active (click to switch back online)'
              }
            >
              <WifiOff className="w-3.5 h-3.5" />
              <span>{offlineReason === 'slow-network' ? 'Slow Net · Offline' : 'Offline'}</span>
            </button>
          )}

          {/* Download Android APK */}
          <button
            onClick={() => setIsApkModalOpen(true)}
            className="h-8 px-3 rounded-full bg-[#1ed760]/15 hover:bg-[#1ed760]/25 border border-[#1ed760]/30 flex items-center gap-1.5 text-xs font-bold text-[#1ed760] transition-colors cursor-pointer"
            title="Download Spootify Android APK"
            aria-label="Download APK"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Download APK</span>
          </button>

          {/* Import from Spotify */}
          <button
            onClick={() => setIsSpotifyImportOpen(true)}
            className="h-8 px-3 rounded-full bg-[#1f1f1f] hover:bg-[#2a2a2a] flex items-center gap-1.5 text-xs font-bold text-white transition-colors cursor-pointer"
            title="Import Playlist from Spotify Link"
            aria-label="Import from Spotify"
          >
            <ListMusic className="w-4 h-4 text-[#1ed760]" />
            <span>Import Spotify</span>
          </button>

          {/* Upload New Release */}
          <button
            onClick={() => setIsUploadReleaseOpen(true)}
            className="h-8 px-3 rounded-full bg-[#1f1f1f] hover:bg-[#2a2a2a] flex items-center gap-1.5 text-xs font-bold text-white transition-colors cursor-pointer"
            title="Upload New Release with Synced Lyrics"
            aria-label="Upload Release"
          >
            <Upload className="w-4 h-4 text-[#1ed760]" />
            <span>Upload</span>
          </button>

          {/* Discover */}
          <button
            onClick={() => setIsAIDiscoveryOpen(true)}
            className="h-8 px-3 rounded-full bg-[#1f1f1f] hover:bg-[#2a2a2a] flex items-center gap-1.5 text-xs font-bold text-white transition-colors cursor-pointer"
            title="Discover Songs & Artists"
            aria-label="Discover"
          >
            <Disc3 className="w-4 h-4 text-[var(--accent-color)]" />
            <span>Discover</span>
          </button>

          {/* Collaborative Jam */}
          <button
            onClick={() => setIsJamModalOpen(true)}
            className={`h-8 px-2.5 rounded-full flex items-center gap-1.5 text-xs font-bold transition-colors cursor-pointer ${
              activeJam
                ? 'bg-[#1ed760] text-black'
                : 'hover:bg-[#1f1f1f] text-[#b3b3b3] hover:text-white'
            }`}
            title="Start or Join a Jam Session"
            aria-label="Start a Jam"
          >
            <Users className="w-4 h-4" />
            {activeJam && <span>Jam ({activeJam.participants.length})</span>}
          </button>

          {/* Settings */}
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="w-9 h-9 rounded-full hover:bg-[#1f1f1f] flex items-center justify-center text-[#b3b3b3] hover:text-white transition-colors cursor-pointer"
            title="Settings & Accessibility"
            aria-label="Settings"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* User Profile / Guest Menu Button */}
          <div className="relative">
            <button
              onClick={() => setIsProfileMenuOpen((v) => !v)}
              className="w-8 h-8 rounded-full bg-[#1f1f1f] hover:bg-[#2a2a2a] p-1 flex items-center justify-center hover:scale-105 transition-transform cursor-pointer relative"
              title={currentUser ? `${displayName}'s Profile` : 'Account & Menu'}
              aria-label="User Profile Menu"
            >
              {currentUser?.photoURL || currentUser ? (
                <UserAvatar
                  src={effectiveAvatarUrl || currentUser?.photoURL}
                  name={displayName}
                  sizeClass="w-full h-full"
                  textClass="text-xs"
                  accentColor={profilePreferences.bannerColor}
                />
              ) : (
                <User className="w-4 h-4 text-[#b3b3b3]" />
              )}
            </button>

            {isProfileMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setIsProfileMenuOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-60 rounded-md bg-[#282828] shadow-2xl py-1.5 z-50 text-sm text-[#e5e5e5] border border-white/5 animate-scaleUp origin-top-right">
                  <div className="px-4 py-2.5 border-b border-[#3e3e3e]">
                    <div className="flex items-center justify-between gap-1.5">
                      <p className="font-bold text-white truncate">{displayName}</p>
                    </div>
                    <p className="text-xs text-[#b3b3b3] truncate mt-0.5">
                      {currentUser?.email || 'Not signed in · Guest session'}
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      setIsAuthModalOpen(true);
                      setIsProfileMenuOpen(false);
                    }}
                    className="w-full px-4 py-2.5 text-left hover:bg-[#3e3e3e] flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span>
                      {currentUser ? 'Google Account & Sync' : 'Sign in with Google'}
                    </span>
                    <span className="w-2 h-2 rounded-full bg-[#1ed760]" />
                  </button>

                  <button
                    onClick={() => {
                      openProfileCustomization();
                      setIsProfileMenuOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-[#3e3e3e] flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span>Edit Profile</span>
                    <User className="w-4 h-4 text-[#b3b3b3]" />
                  </button>

                  <button
                    onClick={() => {
                      setIsApkModalOpen(true);
                      setIsProfileMenuOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-[#3e3e3e] flex items-center justify-between text-[#1ed760] font-semibold transition-colors cursor-pointer"
                  >
                    <span>Download Android APK</span>
                    <Download className="w-4 h-4 text-[#1ed760]" />
                  </button>

                  <button
                    onClick={() => {
                      setRightPanelTab(
                        rightPanelTab === 'friends' ? null : 'friends'
                      );
                      setIsProfileMenuOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-[#3e3e3e] flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span>Jam Panel</span>
                    <Users className="w-4 h-4 text-[#b3b3b3]" />
                  </button>

                  <button
                    onClick={() => {
                      setIsEqualizerOpen(true);
                      setIsProfileMenuOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-[#3e3e3e] flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span>Equalizer</span>
                    <Sliders className="w-4 h-4 text-[#b3b3b3]" />
                  </button>

                  <button
                    onClick={() => {
                      setIsPrivateSession(!isPrivateSession);
                      setIsProfileMenuOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-[#3e3e3e] flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span>Private Session</span>
                    <Shield
                      className={`w-4 h-4 ${
                        isPrivateSession ? 'text-[#1ed760]' : 'text-[#b3b3b3]'
                      }`}
                    />
                  </button>

                  <button
                    onClick={() => {
                      toggleOfflineMode();
                      setIsProfileMenuOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-[#3e3e3e] flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span>Offline Mode</span>
                    <WifiOff
                      className={`w-4 h-4 ${
                        isOfflineMode ? 'text-[#1ed760]' : 'text-[#b3b3b3]'
                      }`}
                    />
                  </button>

                  <div className="my-1 border-t border-[#3e3e3e]" />

                  <button
                    onClick={() => {
                      setIsSettingsOpen(true);
                      setIsProfileMenuOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-[#3e3e3e] flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span>Settings & Themes</span>
                    <Settings className="w-4 h-4 text-[#b3b3b3]" />
                  </button>

                  <button
                    onClick={() => {
                      openLegalModal('terms');
                      setIsProfileMenuOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-[#3e3e3e] flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span>Terms of Service</span>
                    <Scale className="w-4 h-4 text-[#b3b3b3]" />
                  </button>

                  <button
                    onClick={() => {
                      openLegalModal('privacy');
                      setIsProfileMenuOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-[#3e3e3e] flex items-center justify-between transition-colors cursor-pointer"
                  >
                    <span>Privacy Policy</span>
                    <FileText className="w-4 h-4 text-[#b3b3b3]" />
                  </button>

                  {currentUser && (
                    <button
                      onClick={async () => {
                        await logoutUser();
                        setIsProfileMenuOpen(false);
                      }}
                      className="w-full px-4 py-2 text-left hover:bg-[#3e3e3e] flex items-center justify-between text-rose-400 transition-colors cursor-pointer"
                    >
                      <span>Log out</span>
                      <LogOut className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ================= 2. SPOOTIFY MOBILE LEFT PROFILE & ACCOUNT DRAWER (< md) ================= */}
      {isMobileDrawerOpen && setIsMobileDrawerOpen && (
        <div
          className="md:hidden fixed inset-0 z-[80] flex select-none"
          role="dialog"
          aria-label="Account and Settings Drawer"
        >
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm animate-fadeIn"
            onClick={() => setIsMobileDrawerOpen?.(false)}
          />
          <div className="relative z-10 w-[82%] max-w-[320px] h-full bg-[#121212] border-r border-white/10 flex flex-col justify-between pt-[max(2.5rem,calc(env(safe-area-inset-top,0px)+1rem))] pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] px-5 shadow-2xl overflow-y-auto overscroll-contain animate-drawer-in">
            <div className="space-y-5">
              {/* Profile Header */}
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div
                  onClick={() => {
                    if (currentUser) {
                      setIsMobileDrawerOpen?.(false);
                      setIsAuthModalOpen(true);
                    }
                  }}
                  className={`flex items-start gap-3 min-w-0 flex-1 ${
                    currentUser ? 'cursor-pointer hover:opacity-90 transition-opacity' : ''
                  }`}
                  title={currentUser ? 'Tap to view Cloud Sync & Verification Status' : undefined}
                >
                  <UserAvatar
                    src={currentUser ? effectiveAvatarUrl || currentUser.photoURL : ''}
                    name={currentUser ? displayName : undefined}
                    sizeClass="w-12 h-12"
                    textClass="text-base"
                    accentColor={profilePreferences.bannerColor}
                    showGuestIcon={!currentUser}
                  />
                  <div className="min-w-0 flex-1 pr-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-base font-bold text-white truncate">
                        {displayName}
                      </p>
                    </div>
                    <p className="text-xs text-[#b3b3b3] truncate mt-0.5">
                      {currentUser?.email || 'View profile · Guest'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsMobileDrawerOpen(false)}
                  aria-label="Close profile drawer"
                  className="p-2 text-[#b3b3b3] hover:text-white cursor-pointer self-start"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Google Sign-In CTA if logged out */}
              {!currentUser && (
                <button
                  onClick={() => {
                    setIsMobileDrawerOpen(false);
                    setIsAuthModalOpen(true);
                  }}
                  className="w-full h-11 rounded-full bg-white text-black font-bold text-xs flex items-center justify-center gap-2.5 shadow-lg active:scale-95 transition-transform cursor-pointer"
                >
                  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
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
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </button>
              )}

              {/* Spootify Mobile Drawer Menu Items */}
              <div className="space-y-1">
                <button
                  onClick={() => {
                    setIsMobileDrawerOpen(false);
                    setIsApkModalOpen(true);
                  }}
                  className="w-full py-3 px-2 rounded-lg bg-[#1ed760]/10 hover:bg-[#1ed760]/20 border border-[#1ed760]/25 flex items-center justify-between text-sm font-bold text-[#1ed760] cursor-pointer mb-1"
                >
                  <div className="flex items-center gap-3.5">
                    <Smartphone className="w-5 h-5 text-[#1ed760]" />
                    <span>Download Android APK</span>
                  </div>
                  <Download className="w-4 h-4 text-[#1ed760]" />
                </button>

                <button
                  onClick={() => {
                    setIsMobileDrawerOpen(false);
                    setIsSpotifyImportOpen(true);
                  }}
                  className="w-full py-3 px-2 rounded-lg hover:bg-white/5 flex items-center gap-3.5 text-sm font-semibold text-white cursor-pointer"
                >
                  <ListMusic className="w-5 h-5 text-[#1ed760]" />
                  <span>Import from Spotify</span>
                </button>

                <button
                  onClick={() => {
                    setIsMobileDrawerOpen(false);
                    setIsUploadReleaseOpen(true);
                  }}
                  className="w-full py-3 px-2 rounded-lg hover:bg-white/5 flex items-center gap-3.5 text-sm font-semibold text-white cursor-pointer"
                >
                  <Upload className="w-5 h-5 text-[#1ed760]" />
                  <span>Upload New Release</span>
                </button>

                <button
                  onClick={() => {
                    setIsMobileDrawerOpen(false);
                    setIsAIDiscoveryOpen(true);
                  }}
                  className="w-full py-3 px-2 rounded-lg hover:bg-white/5 flex items-center gap-3.5 text-sm font-semibold text-white cursor-pointer"
                >
                  <Disc3 className="w-5 h-5 text-[var(--accent-color)]" />
                  <span>Discover</span>
                </button>

                <button
                  onClick={() => {
                    setIsMobileDrawerOpen(false);
                    setIsJamModalOpen(true);
                  }}
                  className="w-full py-3 px-2 rounded-lg hover:bg-white/5 flex items-center gap-3.5 text-sm font-semibold text-white cursor-pointer"
                >
                  <Users className="w-5 h-5 text-[#b3b3b3]" />
                  <span>Start a Jam Session</span>
                </button>

                <button
                  onClick={() => {
                    setIsMobileDrawerOpen(false);
                    setIsEqualizerOpen(true);
                  }}
                  className="w-full py-3 px-2 rounded-lg hover:bg-white/5 flex items-center gap-3.5 text-sm font-semibold text-white cursor-pointer"
                >
                  <Sliders className="w-5 h-5 text-[#b3b3b3]" />
                  <span>Equalizer</span>
                </button>

                <button
                  onClick={() => {
                    toggleOfflineMode();
                    setIsMobileDrawerOpen(false);
                  }}
                  className="w-full py-3 px-2 rounded-lg hover:bg-white/5 flex items-center justify-between text-sm font-semibold text-white cursor-pointer"
                >
                  <div className="flex items-center gap-3.5">
                    <WifiOff className="w-5 h-5 text-[#b3b3b3]" />
                    <span>Offline Mode</span>
                  </div>
                  <span
                    className={`text-xs font-bold ${
                      isOfflineMode ? 'text-[#1ed760]' : 'text-[#b3b3b3]'
                    }`}
                  >
                    {isOfflineMode ? 'On' : 'Off'}
                  </span>
                </button>

                <button
                  onClick={() => {
                    setIsPrivateSession(!isPrivateSession);
                    setIsMobileDrawerOpen(false);
                  }}
                  className="w-full py-3 px-2 rounded-lg hover:bg-white/5 flex items-center justify-between text-sm font-semibold text-white cursor-pointer"
                >
                  <div className="flex items-center gap-3.5">
                    <Shield className="w-5 h-5 text-[#b3b3b3]" />
                    <span>Private Session</span>
                  </div>
                  <span
                    className={`text-xs font-bold ${
                      isPrivateSession ? 'text-[#1ed760]' : 'text-[#b3b3b3]'
                    }`}
                  >
                    {isPrivateSession ? 'On' : 'Off'}
                  </span>
                </button>

                <button
                  onClick={() => {
                    setIsMobileDrawerOpen(false);
                    setIsSettingsOpen(true);
                  }}
                  className="w-full py-3 px-2 rounded-lg hover:bg-white/5 flex items-center gap-3.5 text-sm font-semibold text-white cursor-pointer"
                >
                  <Settings className="w-5 h-5 text-[#b3b3b3]" />
                  <span>Settings and privacy</span>
                </button>

                <button
                  onClick={() => {
                    setIsMobileDrawerOpen(false);
                    openLegalModal('terms');
                  }}
                  className="w-full py-3 px-2 rounded-lg hover:bg-white/5 flex items-center gap-3.5 text-sm font-semibold text-white cursor-pointer"
                >
                  <Scale className="w-5 h-5 text-[#b3b3b3]" />
                  <span>Terms of Service & Privacy</span>
                </button>

                {currentUser && (
                  <button
                    onClick={async () => {
                      await logoutUser();
                      setIsMobileDrawerOpen(false);
                    }}
                    className="w-full py-3 px-2 rounded-lg hover:bg-white/5 flex items-center gap-3.5 text-sm font-semibold text-rose-400 cursor-pointer"
                  >
                    <LogOut className="w-5 h-5" />
                    <span>Log out</span>
                  </button>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 text-[11px] text-[#727272]">
              <span>Spootify</span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

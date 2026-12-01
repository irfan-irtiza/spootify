import React, { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  Download,
  Headphones,
  Navigation,
  ShieldCheck,
  Smartphone,
  Speaker,
  X,
} from 'lucide-react';
import { useMusic } from '../context/MusicContext';
import { CURRENT_APP_VERSION } from '../utils/apk-updater';
import { SpootifyLogo } from './SpootifyLogo';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export const ApkDownloadModal: React.FC = () => {
  const {
    isApkModalOpen,
    setIsApkModalOpen,
    notificationsEnabled,
    enableMediaNotifications,
    showToast,
  } = useMusic();

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isDownloadingApk, setIsDownloadingApk] = useState(false);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  if (!isApkModalOpen) return null;

  const apkDownloadHref = '/spootify.apk';

  const handleDownloadApkClick = () => {
    setIsDownloadingApk(true);
    showToast('Starting Spootify.apk download (~16.2 MB)...');
    setTimeout(() => {
      setIsDownloadingApk(false);
    }, 2500);
  };

  const handleInstantWebApkInstall = async () => {
    if (!deferredPrompt) return;
    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        showToast('Spootify installed on your device');
        setDeferredPrompt(null);
      }
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] bg-black/85 backdrop-blur-xl flex items-center justify-center px-3 sm:px-4 pt-[max(3rem,calc(env(safe-area-inset-top,0px)+1rem))] pb-[max(1.5rem,calc(env(safe-area-inset-bottom,0px)+1rem))] overflow-hidden select-none"
      role="dialog"
      aria-label="Download Spootify Android APK"
    >
      <div
        className="fixed inset-0"
        onClick={() => setIsApkModalOpen(false)}
      />
      <div className="relative z-10 bg-[#141414] border border-white/15 rounded-2xl max-w-lg w-full max-h-[calc(100dvh-4.5rem)] sm:max-h-[88dvh] overflow-y-auto overscroll-contain p-5 sm:p-7 shadow-[0_24px_80px_rgba(0,0,0,0.9)] space-y-5 animate-scaleUp">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3.5">
            <SpootifyLogo className="w-10 h-10" />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold text-white tracking-tight">
                  Spootify for Android
                </h2>
                <span className="text-xs font-medium text-[#b3b3b3]">
                  v{CURRENT_APP_VERSION}
                </span>
              </div>
              <p className="text-xs text-[#b3b3b3] mt-0.5">
                Android app with background playback and lock-screen controls
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsApkModalOpen(false)}
            aria-label="Close APK Download Modal"
            className="p-2 rounded-full hover:bg-white/10 text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Primary Download APK Action Card */}
        <div className="p-4 rounded-xl bg-gradient-to-br from-[#1ed760]/15 via-[#181818] to-[#121212] border border-[#1ed760]/30 space-y-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-white flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#1ed760]" />
              Package: <code className="text-[#1ed760] font-mono">com.spootify.music</code>
            </span>
            <span className="text-[11px] text-zinc-400 font-semibold">
              ~16.2 MB APK
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <a
              href={apkDownloadHref}
              download="Spootify.apk"
              onClick={handleDownloadApkClick}
              className="flex-1 h-12 rounded-full bg-[#1ed760] hover:bg-[#1fdf64] text-black font-extrabold text-sm flex items-center justify-center gap-2 shadow-[0_8px_25px_rgba(30,215,96,0.35)] hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
            >
              <Download className="w-4 h-4 stroke-[2.5]" />
              <span>{isDownloadingApk ? 'Downloading Spootify.apk...' : 'Download Spootify.apk'}</span>
            </a>

            {deferredPrompt && (
              <button
                onClick={handleInstantWebApkInstall}
                className="h-12 px-4 rounded-full bg-white hover:bg-zinc-200 text-black font-bold text-xs flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer"
              >
                <span>Instant Install</span>
              </button>
            )}
          </div>

          <div className="bg-black/40 rounded-lg p-2.5 border border-white/5 space-y-1">
            <p className="text-[11px] text-white font-semibold">How to install on your phone:</p>
            <ol className="text-[11px] text-[#b3b3b3] list-decimal list-inside space-y-0.5">
              <li>Tap <strong>Download Spootify.apk</strong> above</li>
              <li>When download finishes, tap the notification or open your Downloads folder</li>
              <li>Tap <strong>Install</strong> (if prompted, enable &quot;Install unknown apps&quot; for your browser)</li>
              <li className="text-amber-400/90">If it says <em>&quot;Installation failed&quot;</em>, uninstall any previous version of Spootify or Web shortcut first, then tap Install.</li>
            </ol>
          </div>
        </div>

        {/* Built-in Spootify Android Capabilities */}
        <div className="space-y-2.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#b3b3b3]">
            Included Features
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex items-start gap-2.5">
              <Headphones className="w-4 h-4 text-[#1ed760] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-white">Background Play</p>
                <p className="text-[11px] text-[#b3b3b3]">
                  Continues playing with screen off or while switching apps.
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex items-start gap-2.5">
              <Navigation className="w-4 h-4 text-[#1ed760] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-white">Navigation</p>
                <p className="text-[11px] text-[#b3b3b3]">
                  Android Back button and swipe-down player gestures.
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex items-start gap-2.5">
              <Bell className="w-4 h-4 text-[#1ed760] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-white">Lock-Screen Controls</p>
                <p className="text-[11px] text-[#b3b3b3]">
                  Artwork, progress bar, and playback controls.
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10 flex items-start gap-2.5">
              <Speaker className="w-4 h-4 text-[#1ed760] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-white">Connect</p>
                <p className="text-[11px] text-[#b3b3b3]">
                  Control playback across your signed-in devices.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Media Notification Permission Toggle */}
        <div className="p-3.5 rounded-xl bg-white/[0.05] border border-white/10 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-white">
              Notifications
            </p>
            <p className="text-[11px] text-[#b3b3b3] truncate">
              {notificationsEnabled
                ? 'Playback and update alerts enabled'
                : 'Enable playback and update alerts'}
            </p>
          </div>

          <button
            onClick={enableMediaNotifications}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 transition-colors cursor-pointer ${
              notificationsEnabled
                ? 'bg-[#1ed760]/20 text-[#1ed760] border border-[#1ed760]/40'
                : 'bg-white text-black hover:bg-zinc-200'
            }`}
          >
            {notificationsEnabled ? 'Enabled' : 'Enable'}
          </button>
        </div>
      </div>
    </div>
  );
};

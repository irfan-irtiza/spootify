import React, { useState } from 'react';
import {
  Download,
  X,
  Smartphone,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowLeft,
  RotateCcw,
} from 'lucide-react';
import { SpootifyLogo } from './SpootifyLogo';
import {
  AppVersionInfo,
  triggerApkDownloadAndInstall,
  dismissAppUpdate,
  performHardRefresh,
  acknowledgeDeployedVersion,
  CURRENT_APP_VERSION,
  CURRENT_APP_VERSION_CODE,
} from '../utils/apk-updater';
import { subscribeToSpootifyWebPush } from '../utils/web-push-client';

interface AppUpdateModalProps {
  updateInfo: AppVersionInfo | null;
  isOpen: boolean;
  onClose: () => void;
  onDownloaded?: () => void;
}

export const AppUpdateModal: React.FC<AppUpdateModalProps> = ({
  updateInfo,
  isOpen,
  onClose,
  onDownloaded,
}) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasTriggeredInstall, setHasTriggeredInstall] = useState(false);

  const isNativeAndroidApk =
    typeof window !== 'undefined' &&
    (Boolean((window as any).Capacitor?.isNativePlatform?.()) ||
      /SpootifyAPK/i.test(navigator.userAgent));

  if (!isOpen || !updateInfo) {
    return null;
  }

  const handleHardRefreshClick = async () => {
    setIsRefreshing(true);
    try {
      await subscribeToSpootifyWebPush({ requestPermission: false });
    } catch {}
    await performHardRefresh(updateInfo.versionCode);
  };

  const handleInstallClick = () => {
    setIsDownloading(true);
    acknowledgeDeployedVersion(updateInfo.versionCode);
    triggerApkDownloadAndInstall(updateInfo.downloadUrl || updateInfo.apkUrl);

    setTimeout(() => {
      setIsDownloading(false);
      setHasTriggeredInstall(true);
      if (onDownloaded) onDownloaded();
    }, 2200);
  };

  const handleDismiss = () => {
    if (updateInfo?.versionCode) {
      dismissAppUpdate(updateInfo.versionCode);
    }
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-label="App Update Available"
      onClick={handleDismiss}
      className="fixed inset-0 z-[95] bg-black/85 backdrop-blur-md flex items-center justify-center px-3 sm:px-4 pt-[max(3rem,calc(env(safe-area-inset-top,0px)+1rem))] pb-[max(1.5rem,calc(env(safe-area-inset-bottom,0px)+1rem))] overflow-hidden animate-fadeIn cursor-pointer"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[calc(100dvh-4.5rem)] sm:max-h-[88dvh] overflow-y-auto overscroll-contain no-scrollbar bg-[#121212] border border-white/15 rounded-2xl p-5 sm:p-7 shadow-2xl relative text-left space-y-4 sm:space-y-5 animate-in zoom-in-95 duration-150 cursor-default"
      >
        <div className="flex items-center justify-between pb-1">
          <button
            onClick={handleDismiss}
            aria-label="Go back and dismiss"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[#b3b3b3] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Go Back</span>
          </button>
          <button
            onClick={handleDismiss}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-[#b3b3b3] hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Header Icon + Title */}
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#1ed760]/15 border border-[#1ed760]/40 flex items-center justify-center shrink-0 shadow-lg">
            <SpootifyLogo className="w-9 h-9" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-extrabold text-white tracking-tight">
                Update Available
              </h2>
              <span className="text-xs font-medium text-[#b3b3b3]">
                v{updateInfo.version}
              </span>
            </div>
            <p className="text-xs text-[#b3b3b3] mt-0.5">
              {isNativeAndroidApk ? updateInfo.formattedSize || '15.5 MB' : 'Refresh to apply update'}
            </p>
          </div>
        </div>

        {/* Release Notes */}
        <div className="p-4 rounded-xl bg-zinc-900/90 border border-white/10 space-y-2.5">
          <p className="text-xs font-bold text-white">
            What&apos;s New in v{updateInfo.version}
          </p>
          <ul className="space-y-2 text-xs text-[#b3b3b3]">
            {updateInfo.releaseNotes?.map((note, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#1ed760] shrink-0 mt-0.5" />
                <span className="leading-relaxed">{note}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Status prompt */}
        {hasTriggeredInstall ? (
          <div className="p-3 rounded-xl bg-[#1ed760]/10 border border-[#1ed760]/30 text-xs text-white space-y-1">
            <p className="font-bold text-[#1ed760] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              APK Download Started!
            </p>
            <p className="text-zinc-300 text-[11px] leading-relaxed">
              Tap the downloaded <code className="text-[#1ed760]">Spootify.apk</code> in your notification bar if the installer does not open automatically.
            </p>
          </div>
        ) : null}

        {/* Actions */}
        <div className="flex flex-col gap-2.5 pt-1">
          {!isNativeAndroidApk ? (
            <button
              onClick={handleHardRefreshClick}
              disabled={isRefreshing}
              className="w-full py-3.5 px-4 rounded-full bg-[#1ed760] hover:bg-[#1fdf64] disabled:opacity-75 disabled:cursor-wait text-black font-extrabold text-sm flex items-center justify-center gap-2.5 shadow-[0_8px_25px_rgba(30,215,96,0.35)] transition-all hover:scale-[1.02] cursor-pointer"
            >
              {isRefreshing ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin text-black" />
                  <span>Updating...</span>
                </>
              ) : (
                <>
                  <RotateCcw className="w-5 h-5 stroke-[2.5]" />
                  <span>Update Now</span>
                </>
              )}
            </button>
          ) : (
            <button
              onClick={handleInstallClick}
              disabled={isDownloading}
              className="w-full py-3.5 px-4 rounded-full bg-[#1ed760] hover:bg-[#1fdf64] disabled:opacity-75 disabled:cursor-wait text-black font-extrabold text-sm flex items-center justify-center gap-2.5 shadow-[0_8px_25px_rgba(30,215,96,0.35)] transition-all hover:scale-[1.02] cursor-pointer"
            >
              {isDownloading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin text-black" />
                  <span>Downloading APK...</span>
                </>
              ) : hasTriggeredInstall ? (
                <>
                  <Download className="w-5 h-5 stroke-[2.5]" />
                  <span>Download Again</span>
                </>
              ) : (
                <>
                  <Download className="w-5 h-5 stroke-[2.5]" />
                  <span>Download &amp; Install APK</span>
                </>
              )}
            </button>
          )}

          <button
            onClick={handleDismiss}
            className="w-full py-2.5 rounded-full border border-white/10 hover:border-white/20 text-[#b3b3b3] hover:text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{hasTriggeredInstall ? 'Done / Go Back' : 'Later / Go Back'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

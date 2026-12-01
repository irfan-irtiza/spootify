/**
 * Spootify Android APK Automatic Version Checker & Package Installer Trigger
 * Reads version.json hosted alongside the APK, compares version codes,
 * and seamlessly initiates the APK download to trigger Android's system Package Installer prompt.
 */

import { createTimeoutSignal } from './api-client';

export interface AppVersionInfo {
  version: string;
  versionCode: number;
  minSupportedVersion: string;
  releaseDate: string;
  apkUrl: string;
  downloadUrl: string;
  directApkUrl?: string;
  apkFileName: string;
  fileSizeBytes: number;
  formattedSize: string;
  packageName: string;
  mandatory?: boolean;
  releaseNotes: string[];
}

export interface VersionCheckResult {
  updateAvailable: boolean;
  currentVersion: string;
  currentVersionCode: number;
  latestVersion: AppVersionInfo | null;
  error?: string;
}

// Current client runtime version
export const CURRENT_APP_VERSION = '3.7.9';
export const CURRENT_APP_VERSION_CODE = 379;

const UPDATE_DISMISSED_STORAGE_KEY = 'spootify_dismissed_update_version';
const UPDATE_SESSION_DISMISSED_KEY = 'spootify_dismissed_update_session';
const UPDATE_ACKNOWLEDGED_STORAGE_KEY = 'spootify_acknowledged_deploy_version';
const UPDATE_PUSH_NOTIFIED_STORAGE_KEY = 'spootify_push_notified_deploy_version';

/**
 * Marks a deployed version as acknowledged so the refresh popup doesn't loop after refreshing.
 */
export function acknowledgeDeployedVersion(versionCode: number): void {
  try {
    localStorage.setItem(UPDATE_ACKNOWLEDGED_STORAGE_KEY, String(versionCode));
    localStorage.setItem(UPDATE_DISMISSED_STORAGE_KEY, String(versionCode));
  } catch {}
}

/**
 * Dispatches a Spotify-grade system Push Notification with the Spootify logo & monochrome status-bar badge
 * notifying the user that Spootify got new updates; pressing it opens https://spootify.web.app/
 */
export async function sendUpdatePushNotification(
  versionInfo: AppVersionInfo,
  options: { force?: boolean } = {}
): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  try {
    const notifiedVer = localStorage.getItem(UPDATE_PUSH_NOTIFIED_STORAGE_KEY);
    if (!options.force && notifiedVer === String(versionInfo.versionCode)) {
      return false;
    }

    const bodyText = `Update v${versionInfo.version} is available. Open to update.`;

    // 1. Native Android APK Notification Bridge
    const isNative =
      Boolean((window as any).Capacitor?.isNativePlatform?.()) ||
      /SpootifyAPK/i.test(navigator?.userAgent || '');

    if (isNative) {
      try {
        const { NativeMusic } = await import('./native-bridge');
        if (NativeMusic.showSystemNotification) {
          await NativeMusic.showSystemNotification({
            title: 'Spootify',
            message: bodyText,
          });
          localStorage.setItem(UPDATE_PUSH_NOTIFIED_STORAGE_KEY, String(versionInfo.versionCode));
        }
      } catch {}
    }

    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
      return isNative;
    }

    localStorage.setItem(UPDATE_PUSH_NOTIFIED_STORAGE_KEY, String(versionInfo.versionCode));

    const payload = {
      type: 'SPOOTIFY_SHOW_UPDATE_NOTIFICATION',
      version: versionInfo.version,
      versionCode: versionInfo.versionCode,
      highlight: bodyText,
    };

    if ('serviceWorker' in navigator) {
      try {
        const reg =
          (await navigator.serviceWorker.getRegistration()) ||
          (await Promise.race([
            navigator.serviceWorker.ready,
            new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 2500)),
          ]));

        if (reg && typeof reg.showNotification === 'function') {
          await reg.showNotification('Spootify', {
            body: bodyText,
            icon: 'https://spootify.web.app/pwa-192x192.png',
            badge: 'https://spootify.web.app/notification-badge.png',
            tag: `spootify-update-${versionInfo.version}`,
            renotify: false,
            data: {
              isUpdateNotification: true,
              version: versionInfo.version,
              url: `https://spootify.web.app/?updated=${encodeURIComponent(versionInfo.version)}`,
            },
            actions: [{ action: 'open_update', title: 'Open' }],
          } as any);
          return true;
        }
        if (reg?.active) {
          reg.active.postMessage(payload);
          return true;
        }
      } catch {}
    }

    const n = new Notification('Spootify', {
      body: bodyText,
      icon: 'https://spootify.web.app/pwa-192x192.png',
      badge: 'https://spootify.web.app/notification-badge.png',
      tag: `spootify-update-${versionInfo.version}`,
    });
    n.onclick = () => {
      window.focus();
      window.location.href = 'https://spootify.web.app/';
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}

/**
 * Purges non-offline shell caches and triggers Service Worker update check without unregistering
 * active Web Push subscriptions, then forces a clean cache-busting reload.
 */
export async function performHardRefresh(versionCodeToAcknowledge?: number): Promise<void> {
  try {
    acknowledgeDeployedVersion(versionCodeToAcknowledge || CURRENT_APP_VERSION_CODE);
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((reg) => reg.update().catch(() => {})));
    }
    if (typeof window !== 'undefined' && 'caches' in window) {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k !== 'spootify_offline_audio_v1' && k !== 'spootify_covers_v1')
          .map((k) => caches.delete(k).catch(() => {}))
      );
    }
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.clear();
    }
  } catch {}

  if (typeof window !== 'undefined') {
    const cleanUrl = window.location.origin + window.location.pathname;
    window.location.replace(`${cleanUrl}?_hardRefresh=${Date.now()}`);
  }
}

/**
 * Fetches version.json hosted alongside the APK with cache-busting timestamp
 */
export async function fetchRemoteVersionInfo(signal?: AbortSignal): Promise<AppVersionInfo | null> {
  const isNative =
    typeof window !== 'undefined' &&
    (Boolean((window as any).Capacitor?.isNativePlatform?.()) ||
      /SpootifyAPK/i.test(navigator?.userAgent || ''));

  const endpoints = isNative
    ? [
        'https://spootify.web.app/version.json',
        'https://spootify-v2.web.app/version.json',
        'https://spootify.web.app/downloads/version.json',
      ]
    : [
        '/version.json',
        '/downloads/version.json',
        'https://spootify.web.app/version.json',
      ];

  for (const endpoint of endpoints) {
    try {
      const url = `${endpoint}?_t=${Date.now()}`;
      const res = await fetch(url, {
        headers: {
          'Cache-Control': 'no-cache',
          Accept: 'application/json',
        },
        signal: createTimeoutSignal(4000, signal),
      });

      if (res.ok) {
        const data = (await res.json()) as AppVersionInfo;
        if (data && data.version && typeof data.versionCode === 'number') {
          return data;
        }
      }
    } catch {
      // try next endpoint
    }
  }

  return null;
}

/**
 * Checks if a newer version is available on the hosting server
 */
export async function checkForAppUpdate(options: {
  ignoreDismissed?: boolean;
  signal?: AbortSignal;
} = {}): Promise<VersionCheckResult> {
  try {
    const remote = await fetchRemoteVersionInfo(options.signal);
    if (!remote) {
      return {
        updateAvailable: false,
        currentVersion: CURRENT_APP_VERSION,
        currentVersionCode: CURRENT_APP_VERSION_CODE,
        latestVersion: null,
      };
    }

    const isNewer =
      remote.versionCode > CURRENT_APP_VERSION_CODE &&
      remote.version !== CURRENT_APP_VERSION;

    if (!isNewer) {
      return {
        updateAvailable: false,
        currentVersion: CURRENT_APP_VERSION,
        currentVersionCode: CURRENT_APP_VERSION_CODE,
        latestVersion: remote,
      };
    }

    if (!options.ignoreDismissed && !remote.mandatory) {
      try {
        const dismissed = localStorage.getItem(UPDATE_DISMISSED_STORAGE_KEY);
        if (dismissed === String(remote.versionCode)) {
          return {
            updateAvailable: false,
            currentVersion: CURRENT_APP_VERSION,
            currentVersionCode: CURRENT_APP_VERSION_CODE,
            latestVersion: remote,
          };
        }
      } catch {}
    }

    return {
      updateAvailable: true,
      currentVersion: CURRENT_APP_VERSION,
      currentVersionCode: CURRENT_APP_VERSION_CODE,
      latestVersion: remote,
    };
  } catch (err: any) {
    return {
      updateAvailable: false,
      currentVersion: CURRENT_APP_VERSION,
      currentVersionCode: CURRENT_APP_VERSION_CODE,
      latestVersion: null,
      error: err?.message || 'Check failed',
    };
  }
}

/**
 * Remembers that the user chose to postpone this specific update version
 */
export function dismissAppUpdate(versionCode: number): void {
  try {
    acknowledgeDeployedVersion(versionCode);
    sessionStorage.setItem(UPDATE_SESSION_DISMISSED_KEY, 'true');
  } catch {}
}

/**
 * Triggers APK download and signals Android OS to launch the Package Installer prompt
 */
export function triggerApkDownloadAndInstall(
  apkUrl: string = '/downloads/spootify-android.bin'
): void {
  const isAndroid =
    typeof navigator !== 'undefined' &&
    (/Android/i.test(navigator.userAgent) || /SpootifyAPK/i.test(navigator.userAgent));
  const isNativeOrLocalhost =
    typeof window !== 'undefined' &&
    (Boolean((window as any).Capacitor?.isNativePlatform?.()) ||
      window.location.hostname === 'localhost' ||
      window.location.protocol === 'capacitor:');

  const baseOrigin =
    typeof window !== 'undefined' && !isNativeOrLocalhost
      ? window.location.origin
      : 'https://spootify.web.app';

  // 1. Direct browser download with Android Package Archive content-type header
  const cleanUrl = apkUrl.startsWith('http') ? apkUrl : `${baseOrigin}${apkUrl}`;

  if (isNativeOrLocalhost && typeof window !== 'undefined') {
    try {
      window.open(cleanUrl, '_system');
    } catch {}
  }

  const downloadAnchor = document.createElement('a');
  downloadAnchor.href = cleanUrl;
  downloadAnchor.setAttribute('download', 'Spootify.apk');
  downloadAnchor.setAttribute('target', '_blank');
  downloadAnchor.setAttribute('rel', 'noopener noreferrer');
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();

  setTimeout(() => {
    downloadAnchor.remove();
  }, 300);

  // 2. On Android devices, also trigger the system package installer intent via public HTTPS domain (never localhost)
  if (isAndroid && typeof window !== 'undefined') {
    setTimeout(() => {
      try {
        const intentTarget = 'spootify.web.app/downloads/Spootify.apk';
        const intentUrl = `intent://${intentTarget}#Intent;scheme=https;type=application/vnd.android.package-archive;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;launchFlags=0x10000000;end`;
        window.location.href = intentUrl;
      } catch {
        // fallback to standard browser download
      }
    }, 900);
  }
}

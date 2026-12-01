import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../firebase';

export const SPOOTIFY_VAPID_PUBLIC_KEY =
  'BICc67-ywjo9oF4AhQd85D8C8y_d6n_jJkKTIzSkhTCnUL683GDoXKzFQYsRytXpZ8i3Kf-iD8Rdw7VWzJS2qsE';

const PUSH_SUB_SAVED_KEY = 'spootify_web_push_subscribed_v1';

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function hashEndpointToId(endpoint: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x1000193;
  for (let i = 0; i < endpoint.length; i++) {
    const ch = endpoint.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `sub_${(h1 >>> 0).toString(36)}_${(h2 >>> 0).toString(36)}`;
}

export function isWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    typeof Notification !== 'undefined'
  );
}

export function getNotificationPermissionState(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  return Notification.permission;
}

/**
 * Persists a browser PushSubscription to Firestore `push_subscriptions/{subId}`
 * so every visitor who opts in once receives all future Spootify broadcasts
 * even when their browser or app is completely closed.
 */
async function saveSubscriptionToFirestore(sub: PushSubscription): Promise<boolean> {
  try {
    const json = sub.toJSON();
    const endpoint = json.endpoint || sub.endpoint;
    const p256dh = json.keys?.p256dh || '';
    const authKey = json.keys?.auth || '';
    if (!endpoint || !endpoint.startsWith('https://') || !p256dh || !authKey) {
      return false;
    }

    const subId = hashEndpointToId(endpoint);
    const payload: Record<string, any> = {
      endpoint: endpoint.slice(0, 1500),
      p256dh: p256dh.slice(0, 300),
      auth: authKey.slice(0, 300),
      userAgent: (navigator.userAgent || 'unknown').slice(0, 400),
      updatedAt: serverTimestamp(),
    };

    const currentUid = auth.currentUser?.uid;
    if (currentUid && currentUid.length <= 128) {
      payload.uid = currentUid;
    }

    await setDoc(doc(db, 'push_subscriptions', subId), payload);
    try {
      localStorage.setItem(PUSH_SUB_SAVED_KEY, subId);
    } catch {}
    return true;
  } catch (err) {
    console.warn('saveSubscriptionToFirestore failed:', err);
    return false;
  }
}

function applicationServerKeyMatches(sub: PushSubscription, expectedPublicKey: string): boolean {
  try {
    const keyBuf = sub.options?.applicationServerKey;
    if (!keyBuf) return false;
    const expected = urlBase64ToUint8Array(expectedPublicKey);
    const actual = new Uint8Array(keyBuf);
    if (actual.length !== expected.length) return false;
    for (let i = 0; i < expected.length; i++) {
      if (actual[i] !== expected[i]) return false;
    }
    return true;
  } catch {
    return false;
  }
}

export type WebPushStatus =
  | 'active'
  | 'permission_default'
  | 'permission_denied'
  | 'not_subscribed'
  | 'unsupported';

/**
 * Inspects whether THIS browser currently holds an active VAPID push subscription matching Spootify's key.
 */
export async function getWebPushStatus(): Promise<WebPushStatus> {
  if (!isWebPushSupported()) return 'unsupported';
  const perm = Notification.permission;
  if (perm === 'denied') return 'permission_denied';
  if (perm === 'default') return 'permission_default';
  try {
    const reg = await navigator.serviceWorker.getRegistration('/');
    if (!reg?.pushManager) return 'not_subscribed';
    const sub = await reg.pushManager.getSubscription();
    if (!sub || !applicationServerKeyMatches(sub, SPOOTIFY_VAPID_PUBLIC_KEY)) {
      return 'not_subscribed';
    }
    return 'active';
  } catch {
    return 'not_subscribed';
  }
}

/**
 * Subscribes the visitor's browser to free VAPID Web Push and saves the subscription to Firestore.
 * If `requestPermission` is false, only subscribes silently when permission is already 'granted'.
 */
export async function subscribeToSpootifyWebPush(options: {
  requestPermission?: boolean;
  forceRefresh?: boolean;
} = {}): Promise<{ subscribed: boolean; permission: NotificationPermission | 'unsupported'; reason?: string }> {
  if (!isWebPushSupported()) {
    return { subscribed: false, permission: 'unsupported', reason: 'unsupported' };
  }

  let perm: NotificationPermission = Notification.permission;
  if (perm === 'default' && options.requestPermission) {
    try {
      perm = await Notification.requestPermission();
    } catch {
      perm = Notification.permission;
    }
  }

  if (perm !== 'granted') {
    return { subscribed: false, permission: perm, reason: `permission_${perm}` };
  }

  try {
    const reg =
      (await navigator.serviceWorker.getRegistration('/')) ||
      (await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }));

    const readyReg = (await navigator.serviceWorker.ready) || reg;
    const pushMgr = readyReg.pushManager;

    let sub = await pushMgr.getSubscription();
    if (sub && (options.forceRefresh || !applicationServerKeyMatches(sub, SPOOTIFY_VAPID_PUBLIC_KEY))) {
      await sub.unsubscribe().catch(() => {});
      sub = null;
    }

    if (!sub) {
      try {
        sub = await pushMgr.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(SPOOTIFY_VAPID_PUBLIC_KEY),
        });
      } catch (subErr: any) {
        if (subErr?.name === 'InvalidStateError') {
          const oldSub = await pushMgr.getSubscription();
          await oldSub?.unsubscribe().catch(() => {});
          sub = await pushMgr.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(SPOOTIFY_VAPID_PUBLIC_KEY),
          });
        } else {
          throw subErr;
        }
      }
    }

    const saved = await saveSubscriptionToFirestore(sub);
    if (!saved) {
      return { subscribed: false, permission: perm, reason: 'sync_failed' };
    }
    return { subscribed: true, permission: perm };
  } catch (err) {
    console.warn('subscribeToSpootifyWebPush failed:', err);
    return { subscribed: false, permission: perm, reason: 'subscribe_error' };
  }
}

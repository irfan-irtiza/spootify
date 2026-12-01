const CACHE_NAME = 'spootify-shell-v41';
const AUDIO_CACHE_NAME = 'spootify_offline_audio_v1';
const COVER_CACHE_NAME = 'spootify_covers_v2';
const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/spootify-logo.png',
  '/notification-badge.png',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.all(
        SHELL_ASSETS.map(async (assetUrl) => {
          try {
            const res = await fetch(assetUrl, { cache: 'reload' });
            if (res && res.status === 200) {
              await cache.put(assetUrl, res);
            }
          } catch {}
        })
      );
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      const deletedOldShell = keys.some(
        (k) => k !== CACHE_NAME && k !== AUDIO_CACHE_NAME && k !== COVER_CACHE_NAME
      );
      await Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== AUDIO_CACHE_NAME && k !== COVER_CACHE_NAME)
          .map((k) => caches.delete(k))
      );
      try {
        const audioCache = await caches.open(AUDIO_CACHE_NAME);
        const audioReqs = await audioCache.keys();
        await Promise.all(
          audioReqs
            .filter(
              (r) =>
                r.url.includes('178/fd90cb0e7295da5db541bd185e2b0de1') ||
                r.url.includes('477/8f38c7d52a796715441a5481b887ae6f')
            )
            .map((r) => audioCache.delete(r))
        );
      } catch {}
      await self.clients.claim();
      if (deletedOldShell) {
        const clientList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        for (const client of clientList) {
          try {
            client.postMessage({ type: 'SPOOTIFY_SW_FORCE_RELOAD', version: CACHE_NAME });
          } catch {}
        }
      }
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Never intercept SSE streams, API mutations, version manifests, service worker itself, or APK binary downloads
  if (
    url.pathname === '/sw.js' ||
    url.pathname === '/version.json' ||
    url.pathname === '/downloads/version.json' ||
    url.pathname.startsWith('/api/devices/') ||
    url.pathname.startsWith('/api/apk') ||
    url.pathname.startsWith('/downloads/') ||
    url.pathname.endsWith('.apk') ||
    url.pathname.endsWith('.bin')
  ) {
    return;
  }

  // Fast Cache-First Artwork Cache for verified album covers (CORS-clean so MediaSession never gets opaque responses)
  if (
    url.hostname.endsWith('mzstatic.com') ||
    url.hostname.endsWith('spotifycdn.com') ||
    url.hostname.endsWith('i.scdn.co') ||
    url.hostname.endsWith('i.ytimg.com') ||
    (url.hostname.endsWith('saavncdn.com') && /\.(jpg|jpeg|png|webp)(\?|$)/i.test(url.pathname))
  ) {
    event.respondWith(
      caches.open(COVER_CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached && (cached.type !== 'opaque' || req.mode !== 'cors')) {
          return cached;
        }
        try {
          const networkRes = await fetch(req.url, { mode: 'cors', credentials: 'omit' }).catch(() => fetch(req));
          if (networkRes && networkRes.status === 200 && networkRes.type !== 'opaque') {
            cache.put(req, networkRes.clone()).catch(() => {});
          }
          return networkRes;
        } catch {
          return cached || new Response('', { status: 404 });
        }
      })
    );
    return;
  }

  // Check offline audio cache first for cached audio streams
  if (url.pathname.startsWith('/api/audio-proxy') || /\.(mp4|mp3|m4a|flac|wav)(\?|$)/i.test(url.pathname)) {
    event.respondWith(
      caches.open(AUDIO_CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        return fetch(req);
      })
    );
    return;
  }

  // Cache-first for immutable Vite hashed assets (/assets/*.js, /assets/*.css) so offline boot & lazy modals never fail
  // Guard against SPA fallback returning index.html (text/html) for obsolete chunk hashes!
  if (url.origin === self.location.origin && url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) {
          const cachedType = (cached.headers.get('content-type') || '').toLowerCase();
          if (!cachedType.includes('text/html')) {
            return cached;
          }
          await cache.delete(req);
        }
        const res = await fetch(req, { cache: 'no-cache' });
        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        if (res && res.status === 200 && !contentType.includes('text/html')) {
          cache.put(req, res.clone()).catch(() => {});
          return res;
        }
        if (contentType.includes('text/html')) {
          return new Response('', { status: 404, statusText: 'Chunk Outdated' });
        }
        return res;
      })
    );
    return;
  }

  // Network-first with a smart 2.2s weak-network race for HTML navigations so offline/slow net boots instantaneously
  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached =
          (await cache.match(req)) ||
          (await cache.match('/index.html')) ||
          (await cache.match('/'));

        const networkFetch = fetch(req, { cache: 'no-cache' }).then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            cache.put(req, res.clone()).catch(() => {});
          }
          return res;
        });

        if (!cached) {
          return networkFetch.catch(() => new Response('Offline', { status: 503 }));
        }

        const timeoutPromise = new Promise((resolve) =>
          setTimeout(() => resolve(cached), 2200)
        );
        return Promise.race([networkFetch.catch(() => cached), timeoutPromise]);
      })()
    );
    return;
  }

  // Same-origin non-navigation assets: Network-first with cache fallback
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          if (res && res.status === 200 && res.type === 'basic') {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match(req);
          if (cached) return cached;
          return new Response('', { status: 503 });
        })
    );
  }
});

// Listen for Now Playing updates from the app to render rich Android / OS media notifications
self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data) return;

  // Firebase Auth internal service-worker ping and keyChanged compatibility handler
  if (data && (data.eventType === 'ping' || data.type === 'ping')) {
    if (event.ports && event.ports[0]) {
      const port = event.ports[0];
      try {
        port.postMessage({
          status: 'ack',
          eventId: data.eventId,
          eventType: data.eventType || 'ping',
        });
        port.postMessage({
          status: 'done',
          eventId: data.eventId,
          eventType: data.eventType || 'ping',
          response: [{ fulfilled: true, status: 'fulfilled', value: ['keyChanged', 'ping'] }],
        });
      } catch {}
    }
    return;
  }

  if (data && (data.eventType === 'keyChanged' || data.type === 'keyChanged')) {
    if (event.ports && event.ports[0]) {
      const port = event.ports[0];
      try {
        port.postMessage({
          status: 'ack',
          eventId: data.eventId,
          eventType: data.eventType || 'keyChanged',
        });
        port.postMessage({
          status: 'done',
          eventId: data.eventId,
          eventType: data.eventType || 'keyChanged',
          response: [{ fulfilled: true, status: 'fulfilled', value: ['keyChanged'] }],
        });
      } catch {}
    }
    return;
  }

  if (data.type === 'SPOOTIFY_SHOW_UPDATE_NOTIFICATION') {
    if (typeof self.registration?.showNotification !== 'function') return;
    if (typeof Notification !== 'undefined' && Notification.permission !== 'granted') return;

    const ver = data.version || '3.6.3';
    const bodyText = data.highlight || `Version ${ver} is available.`;

    self.registration
      .showNotification('Spootify', {
        body: bodyText,
        icon: 'https://spootify.web.app/pwa-192x192.png',
        badge: 'https://spootify.web.app/notification-badge.png',
        tag: `spootify-update-${ver}`,
        renotify: false,
        data: {
          isUpdateNotification: true,
          version: ver,
          url: `https://spootify.web.app/?updated=${encodeURIComponent(ver)}`,
        },
        actions: [
          { action: 'open_update', title: 'Open' },
        ],
      })
      .catch(() => {});
  } else if (data.type === 'SPOOTIFY_NOW_PLAYING_NOTIFICATION') {
    if (typeof self.registration?.showNotification !== 'function') return;
    if (typeof Notification !== 'undefined' && Notification.permission !== 'granted') return;

    const bodyText = data.artist || 'Spootify';
    const coverIcon =
      data.coverUrl && data.coverUrl.startsWith('http')
        ? data.coverUrl
        : 'https://spootify.web.app/pwa-192x192.png';

    self.registration
      .showNotification(data.title || 'Spootify', {
        body: bodyText,
        icon: coverIcon,
        badge: 'https://spootify.web.app/notification-badge.png',
        tag: 'spootify-now-playing',
        renotify: false,
        silent: true,
        data: {
          trackId: data.trackId,
          isPlaying: data.isPlaying,
          url: 'https://spootify.web.app/',
        },
        actions: [
          { action: 'prev', title: 'Previous' },
          { action: 'toggle', title: data.isPlaying ? 'Pause' : 'Play' },
          { action: 'next', title: 'Next' },
        ],
      })
      .catch(() => {});
  } else if (data.type === 'SPOOTIFY_CLEAR_NOTIFICATION') {
    if (typeof self.registration?.getNotifications === 'function') {
      self.registration
        .getNotifications({ tag: 'spootify-now-playing' })
        .then((list) => list.forEach((n) => n.close()))
        .catch(() => {});
    }
  }
});

self.addEventListener('push', (event) => {
  let payload = {};
  try {
    if (event.data) {
      payload = event.data.json();
    }
  } catch {
    try {
      payload = { body: event.data?.text() || '' };
    } catch {}
  }

  const version = payload.version || '3.6.6';
  const title = payload.title || 'Spootify';
  const body =
    payload.body ||
    `Version ${version} is available.`;
  const url = payload.url || `https://spootify.web.app/?updated=${encodeURIComponent(version)}`;
  const tag = payload.tag || `spootify-push-${Date.now()}`;

  event.waitUntil(
    self.registration
      .showNotification(title, {
        body,
        icon: payload.icon || '/pwa-192x192.png',
        badge: payload.badge || '/notification-badge.png',
        tag,
        renotify: true,
        silent: false,
        requireInteraction: false,
        vibrate: [200, 100, 200],
        timestamp: Date.now(),
        data: {
          isUpdateNotification: true,
          version,
          url,
        },
        actions: [
          { action: 'open_update', title: 'Open' },
        ],
      })
      .catch(() =>
        self.registration.showNotification(title, {
          body,
          tag: `spootify-push-fallback-${Date.now()}`,
        })
      )
  );
});

const SPOOTIFY_VAPID_PUBLIC_KEY =
  'BICc67-ywjo9oF4AhQd85D8C8y_d6n_jJkKTIzSkhTCnUL683GDoXKzFQYsRytXpZ8i3Kf-iD8Rdw7VWzJS2qsE';
const SPOOTIFY_FIRESTORE_DB_PATH =
  'projects/spootify-v2/databases/ai-studio-spootifyhifimusi-53b1893c-6171-42dc-9edf-e4112912ce04';

function urlBase64ToUint8ArraySw(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function hashEndpointToIdSw(endpoint) {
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

async function persistSubscriptionFromSw(sub) {
  if (!sub) return;
  const json = typeof sub.toJSON === 'function' ? sub.toJSON() : {};
  const endpoint = json.endpoint || sub.endpoint;
  const p256dh = json.keys?.p256dh || '';
  const authKey = json.keys?.auth || '';
  if (!endpoint || !endpoint.startsWith('https://') || !p256dh || !authKey) return;

  const subId = hashEndpointToIdSw(endpoint);
  const docName = `${SPOOTIFY_FIRESTORE_DB_PATH}/documents/push_subscriptions/${subId}`;
  await fetch(`https://firestore.googleapis.com/v1/${SPOOTIFY_FIRESTORE_DB_PATH}/documents:commit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      writes: [
        {
          update: {
            name: docName,
            fields: {
              endpoint: { stringValue: endpoint.slice(0, 1500) },
              p256dh: { stringValue: p256dh.slice(0, 300) },
              auth: { stringValue: authKey.slice(0, 300) },
              userAgent: { stringValue: (self.navigator?.userAgent || 'sw').slice(0, 400) },
            },
          },
          updateTransforms: [
            { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
          ],
        },
      ],
    }),
  });
}

self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    self.registration.pushManager
      .subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8ArraySw(SPOOTIFY_VAPID_PUBLIC_KEY),
      })
      .then((newSub) => persistSubscriptionFromSw(newSub))
      .catch(() => {})
  );
});

self.addEventListener('notificationclick', (event) => {
  const action = event.action || 'open';
  const notifData = event.notification.data || {};
  event.notification.close();

  if (action === 'dismiss_update') {
    return;
  }

  if (notifData.isUpdateNotification || action === 'open_update') {
    const targetUrl = notifData.url || 'https://spootify.web.app/';
    event.waitUntil(
      self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (clientList) => {
        for (const client of clientList) {
          try {
            client.postMessage({
              type: 'SPOOTIFY_OPEN_UPDATE_MODAL',
              version: notifData.version,
            });
          } catch {}
          if ('focus' in client) {
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
      })
    );
    return;
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        client.postMessage({
          type: 'SPOOTIFY_NOTIFICATION_ACTION',
          action,
        });
        if (action === 'open' && 'focus' in client) {
          return client.focus();
        }
      }
      if (action === 'open' && self.clients.openWindow) {
        return self.clients.openWindow('https://spootify.web.app/');
      }
    })
  );
});

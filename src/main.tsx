import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Prevent transient third-party/SDK network stream teardowns from crashing the app
if (typeof window !== 'undefined') {
  try {
    (window as any).Capacitor?.Plugins?.SplashScreen?.hide?.();
  } catch {}

  const triggerChunkRecoveryReload = () => {
    try {
      const lastReload = Number(sessionStorage.getItem('spootify_chunk_reload_ts') || '0');
      if (Date.now() - lastReload > 15000) {
        sessionStorage.setItem('spootify_chunk_reload_ts', String(Date.now()));
        if (typeof window.caches !== 'undefined') {
          window.caches
            .keys()
            .then((keys) =>
              Promise.all(
                keys
                  .filter((k) => k.startsWith('spootify-shell-'))
                  .map((k) => caches.delete(k))
              )
            )
            .finally(() => window.location.reload());
          return;
        }
        window.location.reload();
      }
    } catch {
      window.location.reload();
    }
  };

  window.addEventListener('unhandledrejection', (event) => {
    const reason = (event as any)?.reason;
    const msg = typeof reason === 'string' ? reason : reason?.message || '';
    if (/dynamically imported module|importing a module script failed/i.test(msg)) {
      event.preventDefault();
      triggerChunkRecoveryReload();
      return;
    }
    if (
      msg.includes("reading 'includes'") ||
      msg.includes('token-service-api') ||
      msg.includes('client is offline') ||
      msg.includes('unavailable')
    ) {
      event.preventDefault();
    }
  });

  // Auto-recover from stale Vite dynamic import chunk errors after a fresh deployment
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    triggerChunkRecoveryReload();
  });

  window.addEventListener('error', (event) => {
    const msg = event?.message || '';
    if (/dynamically imported module|importing a module script failed/i.test(msg)) {
      event.preventDefault();
      triggerChunkRecoveryReload();
      return;
    }
    if (
      msg.includes("reading 'includes'") ||
      msg.includes('token-service-api') ||
      msg.includes('client is offline')
    ) {
      event.preventDefault();
    }
  });
}

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (event) => {
    if (event.data?.type === 'SPOOTIFY_SW_FORCE_RELOAD') {
      try {
        const lastReload = Number(sessionStorage.getItem('spootify_sw_reload_ts') || '0');
        if (Date.now() - lastReload > 10000) {
          sessionStorage.setItem('spootify_sw_reload_ts', String(Date.now()));
          window.location.reload();
        }
      } catch {
        window.location.reload();
      }
    }
  });

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/', updateViaCache: 'none' })
      .then((reg) => {
        reg.update().catch(() => {});
        reg.addEventListener('updatefound', () => {
          const newWorker = reg.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                window.dispatchEvent(new CustomEvent('spootify-sw-update'));
              }
            });
          }
        });
      })
      .catch(() => {});
  });
}

createRoot(document.getElementById('root')!).render(<App />);


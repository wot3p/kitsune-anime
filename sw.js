const KITSUNE_SHELL_CACHE = 'kitsune-shell-v2026-30';
const SHELL_ASSETS = [
  './',
  './index.html',
  './css/styles.css?v=2026.30',
  './js/themes.js?v=2026.30',
  './js/app.js?v=2026.30',
  './js/cinema-pro.js?v=2026.30',
  './js/upscaler.js?v=2026.30',
  './js/player-pro.js?v=2026.30',
  './assets/kitsune-kamon.png?v=2026.8',
  './assets/favicon-64.png?v=2026.8',
  './assets/icon-192.png',
  './assets/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(KITSUNE_SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== KITSUNE_SHELL_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (/\.(m3u8|ts|mp4|webm|mp3)$/i.test(url.pathname)) return;

  // Network-first for HTML/CSS/JS so updates always land cleanly; cache fallback offline
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(KITSUNE_SHELL_CACHE).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
});

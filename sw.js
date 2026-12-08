// 輕量級 Service Worker：支援離線快取與快速載入（僅正式上線網域使用）
const CACHE_NAME = 'puzzle-arcade-v34';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './css/theme.css',
  './css/layout.css',
  './css/games.css',
  './js/app.js',
  './js/audio.js',
  './js/storage.js',
  './js/registry.js',
  './js/games/bubble-merge.js',
  './js/games/klotski.js',
  './js/games/fruit-link.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});

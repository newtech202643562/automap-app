/* AutoMap service worker — shell precache, data cache, offline navigation. */
const VER = 'am-v1';
const SHELL = [
  './',
  'index.html',
  'manifest.json',
  'assets/app.css',
  'assets/fonts.css',
  'assets/i18n.js',
  'assets/data.js',
  'assets/ui.js',
  'assets/views.js',
  'assets/views2.js',
  'assets/app.js',
  'assets/fonts/plex-ar-400-arabic.woff2',
  'assets/fonts/plex-ar-500-arabic.woff2',
  'assets/fonts/plex-ar-600-arabic.woff2',
  'assets/fonts/plex-ar-700-arabic.woff2',
  'assets/fonts/plex-ar-400-latin.woff2',
  'assets/fonts/plex-ar-600-latin.woff2',
  'data/core.js',
  'data/videos.js',
  'data/vseg.js',
  'data/vinfo.js',
  'data/files.json',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
  'icons/apple-touch-icon.png',
  'icons/favicon-32.png',
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(VER);
    await Promise.all(SHELL.map(u => cache.add(new Request(u, { cache: 'reload' })).catch(() => null)));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== VER).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', e => {
  if (e.data === 'skip-waiting') self.skipWaiting();
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  /* navigations: network first, fall back to the cached shell (hash routing) */
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        const cache = await caches.open(VER);
        cache.put('index.html', fresh.clone());
        return fresh;
      } catch (err) {
        const cache = await caches.open(VER);
        return (await cache.match('index.html')) || (await cache.match('./')) || Response.error();
      }
    })());
    return;
  }

  /* everything else: cache first, then network, then store */
  e.respondWith((async () => {
    const cache = await caches.open(VER);
    const hit = await cache.match(req);
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
      return res;
    } catch (err) {
      return hit || Response.error();
    }
  })());
});

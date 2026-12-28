// AAIDA service worker: lets the app open without internet after one online visit.
// It stores only the app's own files. Patient records are never read or cached here.
// This file must sit at the site root, next to the HTML file.
const CACHE = 'aaida-v4';
const PAGE = '/';
const LIBRARIES = [
  'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',
  'https://fonts.googleapis.com/css2?family=Noto+Serif:wght@400;600&family=Noto+Sans:wght@300;400;500&display=swap',
  'https://fonts.googleapis.com/css2?family=Noto+Serif:ital,wght@0,400;0,600;1,400&family=Noto+Sans:wght@300;400;500;600&display=swap'
];
const LIBRARY_HOSTS = ['cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.add(new Request(PAGE, { cache: 'reload' }));
    // A blocked font or library must not stop the app itself from being stored.
    await Promise.allSettled(LIBRARIES.map(url => cache.add(url)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(n => n.startsWith('aaida-') && n !== CACHE).map(n => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Pages: use the network first so updates arrive, and the stored copy when offline.
  if (request.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(request);
        if (response.ok && url.pathname === PAGE) await cache.put(PAGE, response.clone());
        return response;
      } catch (error) {
        return (await cache.match(PAGE)) || Response.error();
      }
    })());
    return;
  }

  // Fonts and the Excel library: use the stored copy first.
  if (LIBRARY_HOSTS.includes(url.hostname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const stored = await cache.match(request);
      if (stored) return stored;
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    })());
  }
});

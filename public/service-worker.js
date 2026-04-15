const CACHE_NAME = 'expensetrack-v2';
const urlsToCache = [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.svg',
];

// Install event - cache static shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(urlsToCache))
  );
  self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames.map((name) => {
          if (name !== CACHE_NAME) return caches.delete(name);
        })
      )
    ).then(() => self.clients.claim())
  );
});

// Treat anything that looks like an API call as non-cacheable.
// The backend lives on a different origin (or /api path); never cache-first those.
function isApiRequest(request) {
  const url = new URL(request.url);
  if (url.pathname.startsWith('/api/')) return true;
  if (url.origin !== self.location.origin) return true; // cross-origin → backend
  return false;
}

// Fetch strategy:
//  - API requests: network-only (never cache, never serve stale)
//  - Navigation / HTML: network-first, fall back to cached shell when offline
//  - Static assets: cache-first with background revalidation
self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') return;

  if (isApiRequest(request)) {
    // Pass straight through to the network. No caching.
    event.respondWith(fetch(request));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match('/index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (!response || response.status !== 200 || response.type === 'error') {
          return response;
        }
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        return response;
      });
    })
  );
});

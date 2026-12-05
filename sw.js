// Service Worker for 每日说 PWA
const CACHE = 'meirishuo-v17';
const PRECACHE = [
  '.',
  'app.html',
  'manifest.json',
  'prompts.js',
  'topics.js',
  'arguments.js',
  'words.js',
  'study_bank.js',
  'icons/icon.svg',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png'
];

// Install: precache core files
self.addEventListener('install', function(e) {
  e.waitUntil(
    caches.open(CACHE).then(function(cache) {
      return Promise.allSettled(
        PRECACHE.map(function(url) {
          return fetch(url, { cache: 'no-cache' }).then(function(res) {
            if (res.ok) cache.put(url, res.clone());
          }).catch(function() {
            // Silently skip failed precache items (offline install)
          });
        })
      );
    })
  );
  self.skipWaiting();
});

// Activate: clean old caches, take control
self.addEventListener('activate', function(e) {
  e.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys.filter(function(k) { return k !== CACHE; })
          .map(function(k) { return caches.delete(k); })
      );
    })
  );
  self.clients.claim();
});

// Fetch: network-first for same-origin app shell (so updates appear immediately), cache fallback when offline
self.addEventListener('fetch', function(e) {
  var url = new URL(e.request.url);

  // Skip non-GET requests
  if (e.request.method !== 'GET') return;

  // For same-origin requests: cache-first for icons, network-first for HTML/JS/manifest
  if (url.origin === self.location.origin) {
    if (url.pathname.indexOf('/icons/') !== -1) {
      e.respondWith(
        caches.open(CACHE).then(function(cache) {
          return cache.match(e.request).then(function(cached) {
            if (cached) return cached;
            return fetch(e.request).then(function(res) {
              if (res.ok) cache.put(e.request, res.clone());
              return res;
            });
          });
        })
      );
      return;
    }

    e.respondWith(
      caches.open(CACHE).then(function(cache) {
        return fetch(e.request.url, { cache: 'no-cache' }).then(function(res) {
          if (res.ok) cache.put(e.request, res.clone());
          return res;
        }).catch(function() {
          return cache.match(e.request);
        });
      })
    );
    return;
  }

  // External requests: network-first with short timeout, fallback to cache
  // (handles API calls from callLLM — SW won't cache these, just pass through)
  e.respondWith(
    fetch(e.request).catch(function() {
      return caches.match(e.request);
    })
  );
});

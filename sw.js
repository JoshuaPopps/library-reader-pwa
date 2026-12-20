/* Library Reader service worker — app-shell cache so the reader
 * works offline in the garage. Version the cache name on release.
 * pdf.js is vendored locally (vendor/) and precached with the shell,
 * so rendering and search work with no network at all. */
var CACHE = 'library-reader-v15';
var ASSETS = [
  './bike-families.js',
  './bike-art.js',
  './bike-picker.js',
  './polish.css', './polish.js', './bike-hero.js',
  './', './index.html', './styles.css', './app.js', './library-search.js', './idb.js',
  './sw-update.js', './bike-profile.js',
  './vendor/pdf.min.js', './vendor/pdf.worker.min.js',
  './manifest.webmanifest',
  './assets/hero-library-reader.svg',
  './icons/icon-192.png', './icons/icon-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) { return cache.addAll(ASSETS); })
  );
});

/* Update button (sw-update.js): the waiting worker takes over only
 * when the user taps — no skipWaiting on install, or the button
 * would never get a waiting worker to show for. */
self.addEventListener('message', function (e) {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        /* Cache Storage is per-origin and sibling Pocket Garage apps
         * share this origin — delete ONLY this app's old caches. */
        return k !== CACHE && k.indexOf('library-reader-') === 0;
      })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then(function (cached) {
      return cached || fetch(event.request).catch(function () {
        /* Offline and not cached: a navigation gets the app shell
         * (the reader itself works offline); anything else gets an
         * honest 504 instead of a hung/rejected fetch. */
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html', { ignoreSearch: true });
        }
        return new Response('', { status: 504, statusText: 'Offline' });
      });
    })
  );
});

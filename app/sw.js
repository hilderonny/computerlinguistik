// Automatisch erzeugt von scripts/gen-sw.mjs – nicht von Hand ändern.
// Hält alle Dateien der App vorrätig (offline nutzbar). Daten liegen in IndexedDB, nicht hier.
const CACHE = 'computerlinguistik-057aed6e5b5e';
const FILES = [
  "./",
  "./css/app.css",
  "./data/bedeutungsklassen.json",
  "./data/grundwortschatz.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./index.html",
  "./js/core/storage.mjs",
  "./js/core/transfer.mjs",
  "./js/logic/analyze.mjs",
  "./js/main.mjs",
  "./manifest.webmanifest",
  "./vendor/dexie.mjs",
  "./vendor/vue.global.prod.js"
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req)),
  );
});

// Automatisch erzeugt von scripts/gen-sw.mjs – nicht von Hand ändern.
// Hält alle Dateien der App vorrätig (offline nutzbar). Daten liegen in IndexedDB, nicht hier.
const CACHE = 'computerlinguistik-b215c09ab865';
const FILES = [
  "./",
  "./css/app.css",
  "./data/bedeutungsklassen.json",
  "./data/grundwortschatz.json",
  "./data/satzregeln.json",
  "./data/wortartregeln.json",
  "./hilfe/deklination.md",
  "./hilfe/glossar.md",
  "./hilfe/index.md",
  "./hilfe/kongruenz.md",
  "./hilfe/konjugation.md",
  "./hilfe/lesarten.md",
  "./hilfe/satzarten.md",
  "./hilfe/satzbau.md",
  "./hilfe/satzgrenzen.md",
  "./hilfe/status.md",
  "./hilfe/woerterbuch.md",
  "./hilfe/wortarten.md",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./index.html",
  "./js/core/storage.mjs",
  "./js/core/transfer.mjs",
  "./js/logic/analyze.mjs",
  "./js/logic/checks.mjs",
  "./js/logic/features.mjs",
  "./js/logic/language.mjs",
  "./js/logic/lexicon.mjs",
  "./js/logic/mood.mjs",
  "./js/logic/morphology.mjs",
  "./js/logic/pos.mjs",
  "./js/logic/reason.mjs",
  "./js/logic/sentences.mjs",
  "./js/logic/verbs.mjs",
  "./js/main.mjs",
  "./js/ui/entry-dialog.mjs",
  "./js/ui/labels.mjs",
  "./js/ui/lexicon-view.mjs",
  "./js/ui/markdown.mjs",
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

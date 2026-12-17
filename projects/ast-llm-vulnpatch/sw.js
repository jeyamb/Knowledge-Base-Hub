// Offline copy of the knowledge base. tools/build_kb_site.py fills in VERSION and FILES.
// On install every file is saved; afterwards pages are served from that copy first, so the course works
// with no internet and with the launcher closed. A new build has a new VERSION, so the old copy is replaced.
var VERSION = "6ed3aa296178-hub";
var PREFIX = "kb-ast-llm-vulnpatch-";                 // one name per course: several courses can share one web site
var LEGACY = "vp-kb-";                   // the name an older build of this course used, or ""
var CACHE = PREFIX + VERSION;
var FILES = [
  "./",
  "./app.js",
  "./content.js",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/icon.svg",
  "./index.html",
  "./manifest.webmanifest",
  "./settings.js",
  "./style.css",
  "./vendor/marked.min.js",
  "./vendor/mermaid.min.js"
];

self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) { return cache.addAll(FILES); }));
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(names.filter(function (n) {
        return n !== CACHE && (n.indexOf(PREFIX) === 0 || (LEGACY && n.indexOf(LEGACY) === 0));
      })
        .map(function (n) { return caches.delete(n); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("message", function (event) {
  if (event.data === "skip-waiting") self.skipWaiting();
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  if (req.mode === "navigate") {
    // Any page address opens the course shell; the part after # chooses the page.
    event.respondWith(caches.match("./index.html").then(function (hit) { return hit || fetch(req); }));
    return;
  }
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      return hit || fetch(req);
    })
  );
});

const CACHE_NAME = "persona-atlas-p0-v4";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./manifest.webmanifest",
  "./assets/icon.svg",
  "./src/app.js",
  "./src/data.js",
  "./src/scoring.js",
  "./src/invite.js",
  "./src/narrative.js",
  "./src/card.js",
  "./src/analytics.js",
  "./src/data-portability.js",
  "./src/api.js",
  "./privacy.html",
  "./privacy.en.html",
  "./terms.html",
  "./terms.en.html",
  "./social.html",
  "./social.css",
  "./extension.html",
  "./paste.html",
  "./paste.css",
  "./src/social.js",
  "./src/paste.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      ),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  if (new URL(event.request.url).pathname.startsWith("/api/")) return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (!response.ok || new URL(event.request.url).origin !== location.origin) return response;
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request)),
  );
});

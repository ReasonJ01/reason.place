const CACHE_NAME = "recipe-catalogue-v9";

const STATIC_ASSETS = [
  "/recipes/",
  "/fonts/source-sans-3.woff2",
  "/canopy/navigation.js",
  "/canopy/breeze.js?v=5",
  "/canopy/branches.js",
  "/css/base.css?v=11",
  "/css/layout.css?v=13",
  "/css/catalogue.css?v=11",
  "/css/recipe.css?v=10",
  "/css/print.css?v=10",
  "/manifest.webmanifest",
  "/css/view-transitions.css?v=10",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
    })
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys
          .filter((key) => key.startsWith("recipe-catalogue-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  if (new URL(event.request.url).origin !== self.location.origin) return;

  // Always request current pages. Keep a copy for offline visits.
  if (event.request.mode === "navigate" || event.request.headers.get("Accept")?.includes("text/html")) {
    const response = fetch(event.request).catch(async (error) => {
      const cached = await caches.match(event.request);
      if (cached) return cached;
      throw error;
    });
    event.respondWith(response);
    event.waitUntil(response.then(async (result) => {
      if (result.status === 200 && result.type === "basic") {
        const copy = result.clone();
        const cache = await caches.open(CACHE_NAME);
        await cache.put(event.request, copy);
      }
    }).catch(() => {}));
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        if (!response || response.status !== 200 || response.type !== "basic") {
          return response;
        }
        const clone = response.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, clone);
        });
        return response;
      });
    })
  );
});

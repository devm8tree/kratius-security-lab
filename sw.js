const CACHE_NAME = "kratius-lab-pwa-v13";

self.addEventListener("install", (e) => {
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Always fetch fresh HTML/CSS/JS from network first (no stale mismatched cache!), fall back to cache only when offline
self.addEventListener("fetch", (e) => {
  if (
    e.request.method !== "GET" ||
    e.request.url.includes("/api/") ||
    e.request.headers.has("range") ||
    e.request.url.endsWith(".mp3")
  ) {
    return;
  }
  e.respondWith(
    fetch(e.request, { cache: "no-cache" })
      .then((res) => {
        if (res && res.status === 200 && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(e.request, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});

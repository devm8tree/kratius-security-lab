const CACHE_NAME = "kratius-lab-pwa-v8";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./curriculum.js",
  "./app.js",
  "./icon.svg",
  "./manifest.json"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  // Never intercept API calls, partial HTTP Range requests, or MP3 streams (prevents HTTP 206/416 cache errors!)
  if (
    e.request.method !== "GET" ||
    e.request.url.includes("/api/") ||
    e.request.headers.has("range") ||
    e.request.url.endsWith(".mp3")
  ) {
    return;
  }
  e.respondWith(
    fetch(e.request)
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

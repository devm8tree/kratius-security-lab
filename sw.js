const CACHE_NAME = "kratius-lab-pwa-v25";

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

// True Closed-App Web Push receiver (fires even when phone browser is completely closed!)
self.addEventListener("push", (e) => {
  let data = {
    title: "⚡ Kratius Security Lab",
    body: "Time for a quick 5-minute cybersecurity session to keep your streak alive!",
    tag: "kratius-push"
  };
  try {
    if (e.data) data = { ...data, ...e.data.json() };
  } catch (_) {}
  e.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "icon.svg",
      badge: "icon.svg",
      tag: data.tag || "kratius-push",
      renotify: true
    })
  );
});

// Tap any Kratius study or prayer notification -> bring the academy tab/PWA straight back to focus!
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientsList) => {
      for (const client of clientsList) {
        if ("focus" in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow("./");
    })
  );
});

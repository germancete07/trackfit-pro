// Service worker de TrackFit Pro: push + caché SOLO de archivos estáticos.
// Nunca se cachean páginas, APIs ni datos de Supabase: son privados y por usuario.
const CACHE = "trackfit-static-v1";
const OFFLINE_URL = "/offline.html";
const PRECACHE = [OFFLINE_URL, "/icons/icon-192.png"];
const MAX_ENTRIES = 120;
// En desarrollo los chunks no llevan hash: cachearlos serviría código viejo.
const IS_DEV = ["localhost", "127.0.0.1"].includes(self.location.hostname);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function isStaticAsset(url) {
  return url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/");
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok && response.type === "basic") {
    await cache.put(request, response.clone());
    const keys = await cache.keys();
    const removable = keys.filter((r) => !PRECACHE.includes(new URL(r.url).pathname));
    await Promise.all(
      removable.slice(0, Math.max(0, removable.length - MAX_ENTRIES)).map((r) => cache.delete(r))
    );
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || IS_DEV) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (isStaticAsset(url)) {
    event.respondWith(cacheFirst(request));
  } else if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match(OFFLINE_URL)));
  }
});

self.addEventListener("push", (event) => {
  if (!event.data) return;
  const { title, body, url } = event.data.json();
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      data: { url: url || "/dashboard/notifications" },
      vibrate: [200, 100, 200],
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/dashboard";
  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((list) => {
        // If the app is already open, focus it AND navigate to the target URL
        for (const client of list) {
          if ("focus" in client) {
            return client.focus().then(() => {
              // postMessage so the app can handle navigation
              client.postMessage({ type: "NOTIFICATION_CLICK", url });
            });
          }
        }
        // If the app is closed, open a new window at the target URL
        return clients.openWindow(url);
      })
  );
});

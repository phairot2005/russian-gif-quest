const CACHE_NAME = "rgq-cache-v12";
const CORE_ASSETS = ["./", "./index.html", "./manifest.json", "./sw.js", "./1798856725871.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || data.type !== "SYNC_OFFLINE_PACK") return;

  const urls = Array.isArray(data.urls) && data.urls.length
    ? Array.from(new Set(data.urls))
    : CORE_ASSETS;

  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)));

    const cache = await caches.open(CACHE_NAME);
    let done = 0;
    const batchSize = 6;

    for (let i = 0; i < urls.length; i += batchSize) {
      const chunk = urls.slice(i, i + batchSize);
      await Promise.allSettled(
        chunk.map(async (url) => {
          const res = await fetch(url, { cache: "no-store" });
          if (res && res.ok) {
            await cache.put(url, res);
            done += 1;
          }
        })
      );
    }

    const clients = await self.clients.matchAll({ includeUncontrolled: true });
    clients.forEach((client) => {
      client.postMessage({ type: "SYNC_DONE", done, total: urls.length });
    });
  })());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith((async () => {
    const cached = await caches.match(event.request);
    if (cached) return cached;
    try {
      const res = await fetch(event.request);
      if (res && res.ok && new URL(event.request.url).origin === self.location.origin) {
        const cache = await caches.open(CACHE_NAME);
        cache.put(event.request, res.clone()).catch(() => {});
      }
      return res;
    } catch (_) {
      return cached || Response.error();
    }
  })());
});

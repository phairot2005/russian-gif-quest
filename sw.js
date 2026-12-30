const CACHE = "russian-gif-quest-v4";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./1798614156094.gif",
  "./1798615979232.gif",
  "./1798616462041.gif",
  "./1798614435635.gif",
  "./1798603377954.gif",
  "./1798605651410.gif",
  "./1798607178938.gif",
  "./1798608769550.gif",
  "./1798609487702.gif",
  "./1798610160062.gif",
  "./1798601160024.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) =>
      Promise.allSettled(ASSETS.map((url) => c.add(url)))
    )
  );
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) =>
        Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const isHtml = req.mode === "navigate" || req.destination === "document";

  if (isHtml) {
    e.respondWith(
      fetch(req, { cache: "no-store" })
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() =>
          caches.match(req).then((r) => r || caches.match("./index.html"))
        )
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(
      (cached) =>
        cached ||
        fetch(req)
          .then((res) => {
            if (res && res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          })
          .catch(() => cached || Response.error())
    )
  );
});

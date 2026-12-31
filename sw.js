const CACHE_NAME = 'rgq-cache-v9';
const ASSETS_TO_PREFETCH = [
  './',
  './index.html',
  './manifest.json',
  './20261231_124214.m4a'
  // เติมรายชื่อไฟล์ *.gif ที่ใช้จริงต่อท้ายได้เลย
];

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SYNC_OFFLINE_PACK') {
    event.waitUntil((async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)));
      const cache = await caches.open(CACHE_NAME);
      let done = 0;
      for (const url of ASSETS_TO_PREFETCH) {
        try {
          const res = await fetch(url, { cache: 'reload' });
          if (res.ok) {
            await cache.put(url, res);
            done += 1;
          }
        } catch (_) {
          // ข้ามไฟล์ที่หลุดเพื่อไม่ให้พังทั้งชุด
        }
      }
      const clients = await self.clients.matchAll();
      clients.forEach((c) => c.postMessage({ type: 'SYNC_DONE', done, total: ASSETS_TO_PREFETCH.length }));
    })());
  }
});

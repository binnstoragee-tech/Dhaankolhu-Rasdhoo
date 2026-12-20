/* sw.js — clean-up only. Removes the old site cache and the service worker from any
   device that already installed it. Nothing is cached anymore. Safe to delete from the
   server after a few weeks. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("dhaankolhu-")) await caches.delete(k);
    await self.registration.unregister();
    const clients = await self.clients.matchAll({ type: "window" });
    clients.forEach((c) => c.navigate(c.url));
  })());
});

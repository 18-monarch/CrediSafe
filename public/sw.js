/*
 * Legacy CrediSafe PWA service-worker retirement.
 *
 * This file intentionally has no fetch handler, no cache strategy and no
 * application-shell caching. Existing installations update to this worker,
 * clear their old public cache and unregister it.
 */
const LEGACY_CACHE_PREFIX = "credisafe-pwa-";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(
      names
        .filter((name) => name.startsWith(LEGACY_CACHE_PREFIX))
        .map((name) => caches.delete(name)),
    );
    await self.registration.unregister();
  })());
});

const CACHE_PREFIX = 'kka-learning-';
const CACHE_NAME = `${CACHE_PREFIX}static-v21`;

self.addEventListener('install', event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.cache === 'only-if-cached' && request.mode !== 'same-origin') return;
  const url = new URL(request.url);
  const scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const isNavigation = request.mode === 'navigate';
    const isData = /\.json$/i.test(url.pathname);
    const fingerprinted = /-[a-z\d]{8,}\.(?:js|css|avif|webp|png|jpe?g|svg)$/i.test(url.pathname);

    if (fingerprinted) {
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) { try { await cache.put(request, response.clone()); } catch { /* Cache is an optional optimization. */ } }
      return response;
    }

    try {
      const response = await fetch(request);
      if (response.ok && (isNavigation || isData || /\.(?:js|css|svg|avif|webp|png|jpe?g|woff2?)$/i.test(url.pathname))) {
        try { await cache.put(request, response.clone()); } catch { /* Cache is an optional optimization. */ }
      }
      return response;
    } catch (error) {
      const cached = await cache.match(request);
      if (cached) return cached;
      if (isNavigation) {
        const shell = await cache.match(new URL('./', scope).href);
        if (shell) return shell;
      }
      throw error;
    }
  })());
});

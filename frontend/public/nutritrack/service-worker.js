// This worker only caches the public, versioned shell. It never caches searches,
// barcode lookups, API calls, session data, backups or other site resources.
const prefix = 'toft.nutritrack.shell.';
const current = prefix + '23d7442401f11870';
const files = ["/nutritrack/assets/Manrope_700Bold.33e6a451fdf22e8244d143288b957ba0.ttf","/nutritrack/assets/Manrope_800ExtraBold.bf7f0a128c232a15714167173b998717.ttf","/nutritrack/assets/diary-510c900084458aa8.js","/nutritrack/assets/mark.caf46453d669298e61093dd28579a377.png","/nutritrack/favicon.png","/nutritrack/index.html","/nutritrack/manifest.webmanifest","/nutritrack/notices.txt","/nutritrack/offline.js","/nutritrack/pwa-192.png","/nutritrack/pwa-512.png","/nutritrack/scanner.js","/nutritrack/touch.png"];
const paths = new Set(files);
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(current)
      .then((cache) =>
        cache.addAll(files.map((path) => new Request(path, { cache: 'reload', credentials: 'omit' }))),
      ),
  );
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => key.startsWith(prefix) && key !== current).map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    !url.pathname.startsWith('/nutritrack/')
  )
    return;
  const path = url.pathname === '/nutritrack/' ? '/nutritrack/index.html' : url.pathname;
  if (!paths.has(path) || request.headers.has('range')) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(current);
      return (await cache.match(path)) ?? fetch(request);
    })(),
  );
});

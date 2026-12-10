const CACHE_NAME = 'stageconnect-shell-v3';
const APP_SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/favicon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL_ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Sécurité : ne jamais mettre en cache les appels API ni les ressources tierces authentifiées
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api')) {
    return;
  }

  // Navigation SPA : réseau d'abord avec repli sur /index.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() => caches.match('/index.html')),
    );
    return;
  }

  // Seuls les fichiers publics du site sont mis en cache. Tout le reste (documents, exports,
  // pages privées) passe par le réseau : rien de personnel ne reste dans le cache après
  // une déconnexion, sur un ordinateur partagé (CWE-524).
  const isPublicAsset = url.pathname.startsWith('/assets/') || APP_SHELL_ASSETS.includes(url.pathname);
  if (!isPublicAsset) return;

  // Ressources statiques same-origin : cache avec mise à jour réseau en arrière-plan.
  // Les fichiers de /assets/ ont une empreinte dans leur nom : inutile de les redemander.
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached && url.pathname.startsWith('/assets/')) return cached;

      const networkFetch = fetch(request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || networkFetch;
    }),
  );
});

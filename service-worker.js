const prefix = 'era-objects:' + self.registration.scope + ':';
const cacheName = prefix + '1';
const assets = [
    "./",
    "./index.html",
    "./dwellings.html",
    "./manifest.json",
    "./css/dwellings.css",
    "./css/styles.css",
    "./js/dom-elements.js",
    "./js/dwellings.js",
    "./js/event-handlers.js",
    "./js/file-loading.js",
    "./js/file-saving.js",
    "./js/grid-management.js",
    "./js/json-handling.js",
    "./js/localization.js",
    "./js/main.js",
    "./js/object-management.js",
    "./js/pwa-setup.js",
    "./js/state-management.js",
    "./js/theme-management.js",
    "./js/validation.js",
    "./img/gear.svg",
    "./img/icon-192.png",
    "./img/icon-512.png",
    "./img/icon-64.png",
    "./lang/en.json",
    "./lang/ru.json"
];

self.addEventListener('install', event => {
    event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(assets)));
});

self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName)
            .map(key => caches.delete(key)));
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', event => {
    const request = event.request;
    if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
    event.respondWith((async () => {
        const cache = await caches.open(cacheName);
        try {
            const response = await fetch(request);
            if (response.ok && await cache.match(request)) await cache.put(request, response.clone());
            return response;
        } catch (error) {
            const cached = await cache.match(request);
            if (cached) return cached;
            throw error;
        }
    })());
});

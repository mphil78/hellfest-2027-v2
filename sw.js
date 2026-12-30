const CACHE_NAME = "festivall-pwa-v139"; // lu aussi par ancien.html : garder cette forme

// Le site a déménagé sur https://festiv-all.web.app : seule la page qui le dit reste disponible hors ligne.
const PRECACHE_PATHS = ["./", "./index.html", "./icons/festiv-all.svg", "./icons/appli-favicon.svg"];

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(PRECACHE_PATHS.map((p) => new Request(new URL(p, self.registration.scope).toString(), { cache: "no-cache" }))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
            .then(() => self.clients.claim())
    );
});

// L'ancienne appli compare sa version à celle-ci : différente, elle se recharge et montre la page (js/ui/pwa.js).
self.addEventListener("message", (event) => {
    if (event.data === "version") event.ports[0]?.postMessage(CACHE_NAME);
});

self.addEventListener("fetch", (event) => {
    const { request } = event;
    if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
    event.respondWith(
        fetch(request.url, { cache: "no-cache" }).catch(async () => {
            const cached = await caches.match(request, { ignoreSearch: true })
                || (request.mode === "navigate" && await caches.match(new URL("./index.html", self.registration.scope).toString()));
            if (cached) return cached;
            throw new Error("Offline");
        })
    );
});

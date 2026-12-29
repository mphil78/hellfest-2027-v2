const CACHE_NAME = "festivall-pwa-v135"; // lu aussi par la page (index.html) : garder cette forme

const PRECACHE_PATHS = [
    "./",
    "./index.html",
    "./sw.js",
    "./manifest.webmanifest",
    "./css/variables.css",
    "./css/base.css",
    "./css/splash.css",
    "./css/layout.css",
    "./css/components.css",
    "./css/cards.css",
    "./css/modals.css",
    "./css/print.css",
    "./css/gate.css",
    "./css/nouvelle.css",
    "./js/main.js",
    "./js/config/firebase.js",
    "./js/config/uiConstants.js",
    "./js/config/brandLogos.js",
    "./js/festivals/registry.js",
    "./js/festivals/hellfest-2027/config.js",
    "./js/festivals/hellfest-2027/lineup.js",
    "./js/festivals/hellfest-2026/config.js",
    "./js/festivals/hellfest-2026/lineup.js",
    "./js/festivals/motocultor-2027/config.js",
    "./js/festivals/motocultor-2027/lineup.js",
    "./js/festivals/welovegreen-2027/config.js",
    "./js/festivals/welovegreen-2027/lineup.js",
    "./js/state/edition.js",
    "./js/state/store.js",
    "./js/utils/helpers.js",
    "./js/utils/time.js",
    "./js/utils/styles.js",
    "./js/services/editionLoader.js",
    "./js/services/firebaseSync.js",
    "./js/services/routeService.js",
    "./js/services/userActions.js",
    "./js/services/adminService.js",
    "./js/services/pendingChanges.js",
    "./js/services/keyMigration.js",
    "./js/ui/programme.js",
    "./js/services/weather.js",
    "./js/vendor/qrcode.js",
    "./js/templates/gateTemplate.js",
    "./js/ui/gate.js",
    "./js/ui/nouvelle.js",
    "./js/ui/nouvelleFiltres.js",
    "./js/ui/nouvellePages.js",
    "./js/ui/nouvellePersonnes.js",
    "./js/ui/nouvelleMemoire.js",
    "./js/ui/nouvelleFenetres.js",
    "./js/templates/nouvelleTemplate.js",
    "./js/ui/admin.js",
    "./js/ui/news.js",
    "./js/config/changelog.js",
    "./js/templates/splashTemplate.js",
    "./js/templates/headerTemplate.js",
    "./js/templates/modalsTemplate.js",
    "./js/templates/workspaceTemplate.js",
    "./js/templates/mountLayout.js",
    "./js/ui/splash.js",
    "./js/ui/favicon.js",
    "./js/ui/editionSwitcher.js",
    "./js/ui/pwa.js",
    "./js/ui/header.js",
    "./js/ui/modals.js",
    "./js/ui/filters.js",
    "./js/ui/bandCard.js",
    "./js/ui/lineupView.js",
    "./js/ui/print.js",
    "./hellfest-h.png",
    "./hellfest-h-32.png",
    "./icons/hellfest-h-96.png",
    "./icons/festiv-all.svg",
    "./icons/festiv-all-clair.svg",
    "./icons/appli-192.png",
    "./icons/appli-512.png",
    "./icons/appli-maskable-192.png",
    "./icons/appli-maskable-512.png",
    "./icons/appli-apple-180.png",
    "./icons/appli-favicon.svg",
    "./icons/appli-favicon-32.png",
    "./icons/hellfest-logo.png",
    "./icons/motocultor-logo.webp",
    "./icons/motocultor-m.webp",
    "./icons/welovegreen-logo.webp",
    "./icons/welovegreen-icon.png"
];

const EXTERNAL_CACHE_HOSTS = new Set([
    "www.gstatic.com",
    "fonts.googleapis.com",
    "fonts.gstatic.com",
    "flagcdn.com"
]);

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            const requests = PRECACHE_PATHS.map(
                (p) => new Request(new URL(p, self.registration.scope).toString(), { cache: "no-cache" })
            );
            return cache.addAll(requests);
        }).then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(
                keys
                    .filter((key) => key !== CACHE_NAME)
                    .map((key) => caches.delete(key))
            )
        ).then(() => self.clients.claim())
    );
});

// La page compare sa version à celle-ci avant de se recharger (js/ui/pwa.js).
self.addEventListener("message", (event) => {
    if (event.data === "version") event.ports[0]?.postMessage(CACHE_NAME);
});

// Prévient la page qu'un de ses fichiers vient du cache : elle peut mélanger deux versions.
async function reportFallback(clientId) {
    const client = clientId && await self.clients.get(clientId);
    client?.postMessage("from-cache");
}

self.addEventListener("fetch", (event) => {
    const { request } = event;
    if (request.method !== "GET") return;
    // Flux continus (rechargement automatique des serveurs de développement) : jamais mis en cache.
    if (request.headers.get("accept")?.includes("text/event-stream")) return;

    let url;
    try {
        url = new URL(request.url);
    } catch {
        return;
    }

    if (url.protocol !== "http:" && url.protocol !== "https:") return;

    // Ne jamais intercepter les appels temps réel / Auth Firebase
    if (
        url.hostname.endsWith("googleapis.com") &&
        url.hostname !== "fonts.googleapis.com"
    ) {
        return;
    }

    // Fichiers locaux de l'application : réseau sans cache HTTP périmé, repli sur le cache hors-ligne
    if (url.origin === self.location.origin) {
        event.respondWith(
            fetch(request.url, { cache: "no-cache" })
                .then((response) => {
                    if (response && response.ok) {
                        const clone = response.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
                    }
                    return response;
                })
                .catch(async () => {
                    const cached = await caches.match(request);
                    if (cached) {
                        event.waitUntil(reportFallback(event.clientId || event.resultingClientId));
                        return cached;
                    }
                    if (request.mode === "navigate") {
                        return caches.match(new URL("./index.html", self.registration.scope).toString());
                    }
                    throw new Error("Offline");
                })
        );
        return;
    }

    // Dépendances statiques externes (SDK Firebase JS, polices, drapeaux) : cache avec mise à jour en arrière-plan
    if (EXTERNAL_CACHE_HOSTS.has(url.hostname)) {
        event.respondWith(
            caches.open(CACHE_NAME).then(async (cache) => {
                const cached = await cache.match(request);
                const networkPromise = fetch(request)
                    .then((response) => {
                        if (response && (response.ok || response.type === "opaque")) {
                            cache.put(request, response.clone());
                        }
                        return response;
                    })
                    .catch(() => cached);

                return cached || networkPromise;
            })
        );
    }
});

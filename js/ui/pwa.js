// Version du service worker actif ; null s'il ne répond pas.
function workerVersion() {
    return new Promise((resolve) => {
        const worker = navigator.serviceWorker.controller;
        if (!worker) {
            resolve(null);
            return;
        }
        const channel = new MessageChannel();
        channel.port1.onmessage = (e) => resolve(e.data);
        setTimeout(() => resolve(null), 2000);
        worker.postMessage("version", [channel.port2]);
    });
}

// Vrai si un module ou un style a été repris de la mémoire du navigateur, sans passer par le service worker :
// il peut être plus ancien que la version annoncée (page rouverte dans le même onglet).
const loadedFromMemory = () => performance.getEntriesByType("resource")
    .some((e) => e.name.startsWith(window.location.origin) && /\.(js|css)$/.test(e.name) && !e.workerStart);

export function initPwa() {
    if (
        "serviceWorker" in navigator &&
        (window.location.protocol === "https:" ||
            window.location.hostname === "localhost" ||
            window.location.hostname === "127.0.0.1")
    ) {
        let hadController = Boolean(navigator.serviceWorker.controller);
        let reloading = false;
        const fromMemory = hadController && loadedFromMemory();
        // Les fichiers viennent du réseau d'abord : au démarrage, la page a souvent déjà la nouvelle version
        // quand son service worker prend la main. Elle ne se recharge que si sa version est autre ou incertaine.
        navigator.serviceWorker.addEventListener("controllerchange", async () => {
            // Première visite : le service worker vient de s'installer, rien à recharger.
            if (!hadController) {
                hadController = true;
                return;
            }
            if (reloading) return;
            const [page, worker] = await Promise.all([self.APP_VERSION, workerVersion()]);
            const uncertain = self.APP_FROM_CACHE || fromMemory || !page;
            if (reloading || (!uncertain && page === worker)) return;
            reloading = true;
            window.location.reload();
        });

        window.addEventListener("load", () => {
            navigator.serviceWorker
                .register("./sw.js", { updateViaCache: "none" })
                .then((registration) => {
                    registration.update().catch(() => {});
                    document.addEventListener("visibilitychange", () => {
                        if (document.visibilityState === "visible") {
                            registration.update().catch(() => {});
                        }
                    });
                })
                .catch((err) => {
                    console.warn("Enregistrement Service Worker impossible:", err);
                });
        });
    }

    let deferredInstallPrompt = null;
    const installPwaBtn = document.getElementById("install-pwa-btn");

    window.addEventListener("beforeinstallprompt", (e) => {
        e.preventDefault();
        deferredInstallPrompt = e;
        if (installPwaBtn) installPwaBtn.classList.remove("hidden");
    });

    if (installPwaBtn) {
        installPwaBtn.addEventListener("click", async () => {
            if (!deferredInstallPrompt) return;
            deferredInstallPrompt.prompt();
            await deferredInstallPrompt.userChoice;
            deferredInstallPrompt = null;
            installPwaBtn.classList.add("hidden");
        });
    }

    window.addEventListener("appinstalled", () => {
        deferredInstallPrompt = null;
        if (installPwaBtn) installPwaBtn.classList.add("hidden");
    });
}

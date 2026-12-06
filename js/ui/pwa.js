export function initPwa() {
    if (
        "serviceWorker" in navigator &&
        (window.location.protocol === "https:" ||
            window.location.hostname === "localhost" ||
            window.location.hostname === "127.0.0.1")
    ) {
        window.addEventListener("load", () => {
            navigator.serviceWorker.register("./sw.js").catch((err) => {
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

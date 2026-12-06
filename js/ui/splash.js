const MIN_DISPLAY_MS = 2000;
const MAX_WAIT_MS = 4500;
const FADE_DURATION_MS = 340;

let bootTimestamp = Date.now();
let safetyTimerId = null;
let hideScheduled = false;
let isFadingOut = false;

export function setSplashStatus(message) {
    if (isFadingOut) return;
    const statusEl = document.getElementById("splash-status-text");
    if (statusEl && message) {
        statusEl.textContent = message;
    }
}

export function hideSplash({ minDelayMs = MIN_DISPLAY_MS } = {}) {
    if (hideScheduled) return;
    hideScheduled = true;

    if (safetyTimerId) {
        clearTimeout(safetyTimerId);
        safetyTimerId = null;
    }

    const splashEl = document.getElementById("app-splash");
    if (!splashEl) return;

    const elapsed = Date.now() - bootTimestamp;
    const waitMs = Math.max(0, minDelayMs - elapsed);

    setTimeout(() => {
        isFadingOut = true;
        splashEl.classList.add("is-hiding");
        setTimeout(() => {
            splashEl.classList.add("hidden");
        }, FADE_DURATION_MS);
    }, waitMs);
}

export function initSplash() {
    bootTimestamp = Date.now();
    const splashEl = document.getElementById("app-splash");
    if (!splashEl) return;

    if (navigator.onLine === false) {
        setSplashStatus("Mode hors-ligne • Chargement du cache local…");
        safetyTimerId = setTimeout(() => {
            hideSplash({ minDelayMs: MIN_DISPLAY_MS });
        }, MIN_DISPLAY_MS);
        return;
    }

    safetyTimerId = setTimeout(() => {
        setSplashStatus("Réseau lent • Ouverture avec les données locales…");
        hideSplash({ minDelayMs: MIN_DISPLAY_MS });
    }, MAX_WAIT_MS);
}

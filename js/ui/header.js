import { getEditionConfig, getLineup } from "../state/edition.js";
import { getConcertSpan } from "../utils/time.js";
import { state, saveViewMode } from "../state/store.js";

export function getEditionStartTime() {
    const start = getEditionConfig()?.startDate;
    const time = start ? new Date(start).getTime() : NaN;
    return Number.isNaN(time) ? null : time;
}

export function getEditionEndTime() {
    const ends = getLineup().map(item => getConcertSpan(item).endAt).filter(Number.isFinite);
    return ends.length ? Math.max(...ends) : null;
}

export function refreshCountdown() {
    const countdownBoxEl = document.querySelector(".countdown-box");
    const liveUnitsEl = document.getElementById("countdown-live-units");
    const endedLabelEl = document.getElementById("countdown-ended-label");
    const cdDaysEl = document.getElementById("cd-days");
    const cdHoursEl = document.getElementById("cd-hours");
    const cdMinsEl = document.getElementById("cd-mins");
    const cdSecsEl = document.getElementById("cd-secs");
    if (!cdDaysEl || !cdHoursEl || !cdMinsEl || !cdSecsEl) return;

    const cfg = getEditionConfig();
    const startTime = getEditionStartTime();
    const diff = startTime === null ? 0 : startTime - Date.now();

    if (diff <= 0) {
        liveUnitsEl?.classList.add("hidden");
        if (endedLabelEl) {
            const endTime = getEditionEndTime();
            const over = endTime === null || Date.now() >= endTime;
            const yearLabel = cfg?.year ? `Édition ${cfg.year} terminée` : "Édition terminée";
            endedLabelEl.textContent = over ? yearLabel : "C'est parti !";
            endedLabelEl.classList.remove("hidden");
        }
        if (countdownBoxEl) {
            countdownBoxEl.title = Date.now() < (getEditionEndTime() ?? 0)
                ? "Le festival est en cours"
                : "Consulte ton historique de concerts vus et les souvenirs de la bande";
        }
        return;
    }

    endedLabelEl?.classList.add("hidden");
    liveUnitsEl?.classList.remove("hidden");
    if (countdownBoxEl) countdownBoxEl.title = "Compte à rebours avant l'ouverture des portes";

    const pad = (n) => String(n).padStart(2, "0");
    cdDaysEl.textContent = pad(Math.floor(diff / (1000 * 60 * 60 * 24)));
    cdHoursEl.textContent = pad(Math.floor((diff / (1000 * 60 * 60)) % 24));
    cdMinsEl.textContent = pad(Math.floor((diff / (1000 * 60)) % 60));
    cdSecsEl.textContent = pad(Math.floor((diff / 1000) % 60));
}

export function initHeader({ onRenderLineup }) {
    const currentUserLabelEl = document.getElementById("current-user-label");
    const searchInputEl = document.getElementById("search-input");
    const clearSearchBtn = document.getElementById("clear-search");
    const scrollTopBtn = document.getElementById("scroll-top-btn");
    const viewModeToggleBtn = document.getElementById("view-mode-toggle");

    if (state.currentUser && currentUserLabelEl) {
        currentUserLabelEl.textContent = state.currentUser;
    }

    // Recherche texte
    if (searchInputEl) {
        searchInputEl.addEventListener("input", (e) => {
            state.searchQuery = e.target.value;
            onRenderLineup();
        });
    }

    if (clearSearchBtn && searchInputEl) {
        clearSearchBtn.addEventListener("click", () => {
            state.searchQuery = "";
            searchInputEl.value = "";
            searchInputEl.focus();
            onRenderLineup();
        });
    }

    // Bascule entre les 3 vues : condensée -> timeline -> épurée
    const VIEW_MODES = ["condensed", "timeline", "compact", "programme"];
    function applyViewModeButton() {
        if (!viewModeToggleBtn) return;
        const mode = state.viewMode;
        document.getElementById("view-mode-icon-cards")?.classList.toggle("hidden", mode !== "condensed");
        document.getElementById("view-mode-icon-timeline")?.classList.toggle("hidden", mode !== "timeline");
        document.getElementById("view-mode-icon-compact")?.classList.toggle("hidden", mode !== "compact");
        document.getElementById("view-mode-icon-programme")?.classList.toggle("hidden", mode !== "programme");

        const titles = {
            condensed: "Vue Cartes (cliquer pour Vue Timeline)",
            timeline: "Vue Timeline / Running Order (cliquer pour Vue Épurée)",
            compact: "Vue Épurée globale (cliquer pour Mon programme)",
            programme: "Mon programme (cliquer pour Vue Cartes)"
        };
        viewModeToggleBtn.title = titles[mode] || titles.condensed;
        viewModeToggleBtn.classList.toggle("is-active", mode !== "condensed");
        const mobileMenuViewSelectEl = document.getElementById("mobile-menu-view-select");
        if (mobileMenuViewSelectEl) {
            mobileMenuViewSelectEl.value = mode;
        }
    }

    if (viewModeToggleBtn) {
        viewModeToggleBtn.addEventListener("click", () => {
            const idx = VIEW_MODES.indexOf(state.viewMode);
            state.viewMode = VIEW_MODES[(idx + 1) % VIEW_MODES.length];
            saveViewMode(state.viewMode);
            applyViewModeButton();
            onRenderLineup();
        });
    }
    applyViewModeButton();

    const mobileActionsBtn = document.getElementById("mobile-actions-menu-btn");
    const mobileActionsModal = document.getElementById("mobile-actions-modal");
    const closeMobileActionsBtn = document.getElementById("close-mobile-actions-btn");
    const mobileMenuViewSelectEl = document.getElementById("mobile-menu-view-select");
    const mobileMenuPrintBtn = document.getElementById("mobile-menu-print-btn");

    const closeMobileActionsModal = () => mobileActionsModal?.classList.add("hidden");
    if (mobileActionsBtn && mobileActionsModal) {
        mobileActionsBtn.addEventListener("click", () => {
            if (mobileMenuViewSelectEl) mobileMenuViewSelectEl.value = state.viewMode;
            mobileActionsModal.classList.remove("hidden");
        });
        if (closeMobileActionsBtn) closeMobileActionsBtn.addEventListener("click", closeMobileActionsModal);
        mobileActionsModal.addEventListener("click", (e) => {
            if (e.target === mobileActionsModal) closeMobileActionsModal();
        });
    }
    if (mobileMenuViewSelectEl) {
        mobileMenuViewSelectEl.addEventListener("change", (e) => {
            state.viewMode = e.target.value;
            saveViewMode(state.viewMode);
            applyViewModeButton();
            onRenderLineup();
        });
    }
    if (mobileMenuPrintBtn) {
        mobileMenuPrintBtn.addEventListener("click", () => {
            closeMobileActionsModal();
            document.getElementById("open-print-btn")?.click();
        });
    }

    const siteHeaderEl = document.querySelector(".site-header");
    const headerInnerEl = document.querySelector(".header-inner");
    const brandGroupEl = document.querySelector(".header-brand-group");
    const actionsGroupEl = document.querySelector(".header-actions-group");

    function syncHeaderMenuCollapse() {
        if (!siteHeaderEl || !headerInnerEl || !brandGroupEl || !actionsGroupEl) return;
        siteHeaderEl.classList.remove("is-actions-menu", "is-hide-countdown");

        const isWrapped = () =>
            actionsGroupEl.getBoundingClientRect().top >= brandGroupEl.getBoundingClientRect().bottom - 4;

        if (isWrapped()) {
            siteHeaderEl.classList.add("is-actions-menu");
            if (isWrapped()) {
                siteHeaderEl.classList.add("is-hide-countdown");
            }
        }
    }

    syncHeaderMenuCollapse();
    if (typeof ResizeObserver !== "undefined" && headerInnerEl) {
        const ro = new ResizeObserver(() => syncHeaderMenuCollapse());
        ro.observe(headerInnerEl);
    } else {
        window.addEventListener("resize", syncHeaderMenuCollapse);
    }

    // Bouton retour en haut
    if (scrollTopBtn) {
        window.addEventListener("scroll", () => {
            scrollTopBtn.classList.toggle("hidden", window.scrollY <= 400);
        }, { passive: true });

        scrollTopBtn.addEventListener("click", () => {
            window.scrollTo({ top: 0, behavior: "smooth" });
        });
    }

    refreshCountdown();
    setInterval(refreshCountdown, 1000);
}

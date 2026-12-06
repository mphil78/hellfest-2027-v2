import { LINEUP_DATA } from "../data/lineup.js";
import { VIEW_MODE_STORAGE_KEY } from "../data/festival.js";
import { state } from "../state/store.js";

const HELLFEST_START = new Date("2027-06-17T16:00:00+02:00").getTime();

export function initHeader({ onRenderLineup }) {
    const totalCountEl = document.getElementById("total-count");
    const currentUserLabelEl = document.getElementById("current-user-label");
    const searchInputEl = document.getElementById("search-input");
    const clearSearchBtn = document.getElementById("clear-search");
    const scrollTopBtn = document.getElementById("scroll-top-btn");
    const viewModeToggleBtn = document.getElementById("view-mode-toggle");

    if (totalCountEl) totalCountEl.textContent = LINEUP_DATA.length;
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

    // Bascule vue condensée / vue horaires
    function applyViewModeButton() {
        if (!viewModeToggleBtn) return;
        const isTimeline = state.viewMode === "timeline";
        document.getElementById("view-mode-icon-cards")?.classList.toggle("hidden", !isTimeline);
        document.getElementById("view-mode-icon-timeline")?.classList.toggle("hidden", isTimeline);
        viewModeToggleBtn.title = isTimeline ? "Passer en vue condensée" : "Passer en vue horaires";
        viewModeToggleBtn.classList.toggle("is-active", isTimeline);
    }

    if (viewModeToggleBtn) {
        viewModeToggleBtn.addEventListener("click", () => {
            state.viewMode = state.viewMode === "timeline" ? "condensed" : "timeline";
            try {
                localStorage.setItem(VIEW_MODE_STORAGE_KEY, state.viewMode);
            } catch { /* ignoré */ }
            applyViewModeButton();
            onRenderLineup();
        });
    }
    applyViewModeButton();

    // Bouton retour en haut
    if (scrollTopBtn) {
        window.addEventListener("scroll", () => {
            scrollTopBtn.classList.toggle("hidden", window.scrollY <= 400);
        }, { passive: true });

        scrollTopBtn.addEventListener("click", () => {
            window.scrollTo({ top: 0, behavior: "smooth" });
        });
    }

    // Compte à rebours jusqu'à l'ouverture des portes (Jeudi 17 juin 2027 à 16h00)
    const cdDaysEl = document.getElementById("cd-days");
    const cdHoursEl = document.getElementById("cd-hours");
    const cdMinsEl = document.getElementById("cd-mins");
    const cdSecsEl = document.getElementById("cd-secs");

    function updateCountdown() {
        if (!cdDaysEl || !cdHoursEl || !cdMinsEl || !cdSecsEl) return;
        const diff = HELLFEST_START - Date.now();
        if (diff <= 0) {
            cdDaysEl.textContent = "00";
            cdHoursEl.textContent = "00";
            cdMinsEl.textContent = "00";
            cdSecsEl.textContent = "00";
            return;
        }
        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
        const mins = Math.floor((diff / (1000 * 60)) % 60);
        const secs = Math.floor((diff / 1000) % 60);

        cdDaysEl.textContent = String(days).padStart(2, "0");
        cdHoursEl.textContent = String(hours).padStart(2, "0");
        cdMinsEl.textContent = String(mins).padStart(2, "0");
        cdSecsEl.textContent = String(secs).padStart(2, "0");
    }

    updateCountdown();
    setInterval(updateCountdown, 1000);
}

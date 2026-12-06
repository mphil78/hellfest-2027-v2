import { EDITIONS, getEditionLabel } from "../festivals/registry.js";
import { getEditionConfig, getEditionId, getEditionTitle, getLineup } from "../state/edition.js";
import { state, printState } from "../state/store.js";
import { loadEdition } from "../services/editionLoader.js";
import { switchFirebaseEdition } from "../services/firebaseSync.js";
import { applyEditionFavicon } from "./favicon.js";
import { populatePrintDaySelect } from "./print.js";
import { openMobileFilters } from "./filters.js";
import { escapeHtml } from "../utils/helpers.js";

export function applyEditionBranding() {
    const cfg = getEditionConfig();
    if (!cfg) return;

    const editionTitle = getEditionTitle();
    document.title = `${editionTitle} - Line-Up`;

    // Splash Screen
    const splashTitleEl = document.getElementById("splash-title");
    const splashSubtitleEl = document.getElementById("splash-subtitle");
    const splashEmblemEl = document.getElementById("splash-emblem");
    if (splashTitleEl) splashTitleEl.textContent = editionTitle;
    if (splashSubtitleEl) splashSubtitleEl.textContent = cfg.subtitle || "Running Order";
    if (splashEmblemEl) {
        if (cfg.assets?.emblem) {
            splashEmblemEl.src = cfg.assets.emblem;
            splashEmblemEl.alt = cfg.name || editionTitle;
            splashEmblemEl.classList.remove("hidden");
        } else {
            splashEmblemEl.classList.add("hidden");
        }
    }

    // Header : logo + badge d'année
    const logoLinkEl = document.getElementById("header-logo-link");
    const logoImgEl = document.getElementById("header-logo-img");
    const editionBadgeEl = document.getElementById("edition-badge");

    if (logoLinkEl) {
        logoLinkEl.href = cfg.links?.official || "#";
        logoLinkEl.title = `Site officiel ${cfg.name || editionTitle}`;
        logoLinkEl.style.display = cfg.assets?.logo ? "" : "none";
    }
    if (logoImgEl && cfg.assets?.logo) {
        delete logoImgEl.dataset.triedDirect;
        logoImgEl.alt = cfg.name || editionTitle;
        logoImgEl.onerror = () => {
            if (!logoImgEl.dataset.triedDirect && cfg.assets?.logoFallback) {
                logoImgEl.dataset.triedDirect = "1";
                logoImgEl.src = cfg.assets.logoFallback;
            } else if (logoLinkEl) {
                logoLinkEl.style.display = "none";
            }
        };
        logoImgEl.src = cfg.assets.logo;
    }
    if (editionBadgeEl) {
        editionBadgeEl.textContent = cfg.year ? String(cfg.year) : "";
        editionBadgeEl.title = `${editionTitle} (cliquer pour changer d'édition)`;
    }

    // Compteur total & modale profil
    const totalCountEl = document.getElementById("total-count");
    if (totalCountEl) totalCountEl.textContent = String(getLineup().length);

    const userModalTitleEl = document.getElementById("user-modal-title");
    if (userModalTitleEl) {
        userModalTitleEl.textContent = `Qui prépare son ${cfg.name || "festival"} ?`;
    }

    // Pied de page
    const footerTextEl = document.getElementById("footer-text");
    const footerLinkEl = document.getElementById("footer-official-link");
    if (footerTextEl) {
        footerTextEl.textContent = `Line-up ${editionTitle} • Guide interactif avec styles musicaux & liens d'écoute.`;
    }
    if (footerLinkEl) {
        const href = cfg.links?.lineup || cfg.links?.official || "";
        const label = cfg.links?.officialLabel || href.replace(/^https?:\/\//, "");
        if (href) {
            footerLinkEl.href = href;
            footerLinkEl.textContent = `Consulter le site officiel ${label} ↗`;
            footerLinkEl.classList.remove("hidden");
        } else {
            footerLinkEl.classList.add("hidden");
        }
    }

    populatePrintDaySelect();
    applyEditionFavicon();
}

export function renderEditionSelector() {
    const selectEl = document.getElementById("edition-select");
    if (!selectEl) return;

    const currentId = getEditionId();
    selectEl.innerHTML = EDITIONS.map(entry => {
        const label = getEditionLabel(entry);
        return `<option value="${escapeHtml(entry.id)}">${escapeHtml(label)}</option>`;
    }).join("");
    if (currentId) selectEl.value = currentId;
}

export function initEditionSelectorEvents({ onEditionChanged }) {
    const selectEl = document.getElementById("edition-select");
    const editionBadgeEl = document.getElementById("edition-badge");

    if (editionBadgeEl && selectEl) {
        editionBadgeEl.style.cursor = "pointer";
        editionBadgeEl.addEventListener("click", () => {
            if (window.innerWidth < 1024) {
                openMobileFilters();
            }
            setTimeout(() => selectEl.focus(), 60);
        });
    }

    if (!selectEl) return;
    selectEl.addEventListener("change", async (e) => {
        const nextId = e.target.value;
        if (!nextId || nextId === getEditionId()) return;

        selectEl.disabled = true;
        try {
            state.selectedDay = "Tous";
            state.selectedStages.clear();
            printState.dayOverride = "active";

            await loadEdition(nextId);
            applyEditionBranding();
            renderEditionSelector();
            switchFirebaseEdition();
            if (onEditionChanged) onEditionChanged();
        } finally {
            selectEl.disabled = false;
        }
    });
}

import {
    EDITIONS,
    findEdition,
    getFestivalsList,
    getEditionsForFestival,
    getEditionLabel
} from "../festivals/registry.js";
import { STORAGE_KEYS } from "../config/uiConstants.js";
import { getEditionConfig, getEditionId, getEditionTitle, getLineup } from "../state/edition.js";
import { state, printState, readStorage } from "../state/store.js";
import { loadEdition } from "../services/editionLoader.js";
import { switchFirebaseEdition } from "../services/firebaseSync.js";
import { applyEditionFavicon } from "./favicon.js";
import { refreshCountdown } from "./header.js";
import { populatePrintDaySelect } from "./print.js";
import { escapeHtml } from "../utils/helpers.js";

let editionChangedCallback = null;
let isSwitching = false;
let appliedCustomTokens = [];

function applyFestivalTheme(cfg) {
    const rootEl = document.documentElement;
    appliedCustomTokens.forEach(token => rootEl.style.removeProperty(token));
    appliedCustomTokens = [];

    rootEl.dataset.festivalTheme = cfg.theme || "hellfest";

    if (cfg.themeTokens && typeof cfg.themeTokens === "object") {
        Object.entries(cfg.themeTokens).forEach(([token, value]) => {
            rootEl.style.setProperty(token, value);
            appliedCustomTokens.push(token);
        });
    }

    const themeMetaEl = document.querySelector('meta[name="theme-color"]');
    if (themeMetaEl) {
        themeMetaEl.setAttribute("content", cfg.themeColor || "#09090b");
    }
}

export function applyEditionBranding() {
    const cfg = getEditionConfig();
    if (!cfg) return;

    applyFestivalTheme(cfg);

    const editionTitle = getEditionTitle();
    document.title = `${editionTitle} • Festiv'All`;

    // Header : logo du festival actif (clic -> modale festival & itinéraire) + année en bas à droite
    const logoBtnEl = document.getElementById("header-logo-btn");
    const logoImgEl = document.getElementById("header-logo-img");
    const headerYearBadgeEl = document.getElementById("header-year-badge");

    if (logoBtnEl) {
        logoBtnEl.title = `${cfg.name || editionTitle} — Changer de festival & Itinéraire`;
        logoBtnEl.style.display = cfg.assets?.logo ? "" : "none";
    }
    if (logoImgEl && cfg.assets?.logo) {
        delete logoImgEl.dataset.triedDirect;
        logoImgEl.alt = cfg.name || editionTitle;
        logoImgEl.onerror = () => {
            if (!logoImgEl.dataset.triedDirect && cfg.assets?.logoFallback) {
                logoImgEl.dataset.triedDirect = "1";
                logoImgEl.src = cfg.assets.logoFallback;
            } else if (logoBtnEl) {
                logoBtnEl.style.display = "none";
            }
        };
        logoImgEl.src = cfg.assets.logo;
    }

    const festivalModalAddrEl = document.getElementById("festival-modal-address");
    if (festivalModalAddrEl) {
        festivalModalAddrEl.textContent = cfg.location?.address || cfg.subtitle || "";
    }
    const festivalOfficialLinkEl = document.getElementById("festival-official-link");
    if (festivalOfficialLinkEl) {
        const href = cfg.links?.official || cfg.links?.lineup || "";
        const label = cfg.links?.officialLabel || href.replace(/^https?:\/\//, "");
        if (href) {
            festivalOfficialLinkEl.href = href;
            festivalOfficialLinkEl.textContent = `Site officiel ${label} ↗`;
            festivalOfficialLinkEl.classList.remove("hidden");
        } else {
            festivalOfficialLinkEl.classList.add("hidden");
        }
    }
    if (headerYearBadgeEl) {
        headerYearBadgeEl.textContent = cfg.year ? String(cfg.year) : "";
    }

    const estimatedBannerEl = document.getElementById("estimated-schedule-banner");
    if (estimatedBannerEl) {
        estimatedBannerEl.classList.toggle("hidden", !cfg.scheduleEstimated);
    }

    // Compteur total & modale profil
    const totalCountEl = document.getElementById("total-count");
    const totalLen = getLineup().length;
    if (totalCountEl) totalCountEl.textContent = String(totalLen);
    const mobileFilterRatioEl = document.getElementById("mobile-filter-ratio");
    const visibleCountEl = document.getElementById("visible-count");
    if (mobileFilterRatioEl) {
        mobileFilterRatioEl.textContent = `${visibleCountEl?.textContent || totalLen}/${totalLen}`;
    }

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
    refreshCountdown();
    applyEditionFavicon();
}

export async function activateEdition(nextEditionId) {
    if (!nextEditionId || nextEditionId === getEditionId() || isSwitching) return;
    isSwitching = true;

    const festivalSelectEl = document.getElementById("festival-select");
    if (festivalSelectEl) festivalSelectEl.disabled = true;

    try {
        state.selectedDay = "Tous";
        state.selectedStages.clear();
        printState.dayOverride = "active";

        await loadEdition(nextEditionId);
        applyEditionBranding();
        renderEditionSelector();
        switchFirebaseEdition();
        if (editionChangedCallback) editionChangedCallback();
    } finally {
        isSwitching = false;
        if (festivalSelectEl) festivalSelectEl.disabled = false;
    }
}

export function renderEditionSelector() {
    const festivalSelectEl = document.getElementById("festival-select");
    const yearPillsEl = document.getElementById("edition-year-pills");
    const accountDefaultSelectEl = document.getElementById("account-default-edition-select");

    const currentId = getEditionId();
    const currentEntry = findEdition(currentId);
    if (!currentEntry) return;

    const festivals = getFestivalsList();
    const editionsOfFestival = getEditionsForFestival(currentEntry.festivalId);

    if (festivalSelectEl) {
        festivalSelectEl.innerHTML = festivals.map(f =>
            `<option value="${escapeHtml(f.festivalId)}">${escapeHtml(f.festival)}</option>`
        ).join("");
        festivalSelectEl.value = currentEntry.festivalId;
    }

    if (accountDefaultSelectEl) {
        accountDefaultSelectEl.innerHTML = EDITIONS.map(ed =>
            `<option value="${escapeHtml(ed.id)}">${escapeHtml(getEditionLabel(ed))}</option>`
        ).join("");
        accountDefaultSelectEl.value = readStorage(STORAGE_KEYS.defaultEdition) || currentId;
    }

    if (yearPillsEl) {
        yearPillsEl.innerHTML = editionsOfFestival.map(ed => {
            const isActive = ed.id === currentId;
            return `
                <button
                    type="button"
                    data-edition-id="${escapeHtml(ed.id)}"
                    aria-pressed="${isActive}"
                    class="edition-year-btn ${isActive ? "is-active" : ""}"
                >${escapeHtml(String(ed.year))}</button>
            `;
        }).join("");

        yearPillsEl.querySelectorAll("[data-edition-id]").forEach(btn => {
            btn.addEventListener("click", () => {
                activateEdition(btn.getAttribute("data-edition-id"));
            });
        });
    }
}

export function isFestivalModalOpen() {
    const modalEl = document.getElementById("festival-modal");
    return Boolean(modalEl && !modalEl.classList.contains("hidden"));
}

export function openFestivalModal() {
    document.getElementById("festival-modal")?.classList.remove("hidden");
}

export function closeFestivalModal() {
    document.getElementById("festival-modal")?.classList.add("hidden");
}

export function initEditionSelectorEvents({ onEditionChanged }) {
    editionChangedCallback = onEditionChanged || null;

    const logoBtnEl = document.getElementById("header-logo-btn");
    const festivalModalEl = document.getElementById("festival-modal");
    const closeFestivalModalBtn = document.getElementById("close-festival-modal-btn");

    if (logoBtnEl) logoBtnEl.addEventListener("click", openFestivalModal);
    if (closeFestivalModalBtn) closeFestivalModalBtn.addEventListener("click", closeFestivalModal);
    if (festivalModalEl) {
        festivalModalEl.addEventListener("click", (e) => {
            if (e.target === festivalModalEl) closeFestivalModal();
        });
    }

    const festivalSelectEl = document.getElementById("festival-select");
    if (festivalSelectEl) {
        festivalSelectEl.addEventListener("change", (e) => {
            const nextFestivalId = e.target.value;
            const currentEntry = findEdition(getEditionId());
            const available = getEditionsForFestival(nextFestivalId);
            if (available.length === 0) return;

            const matchingYear = currentEntry
                ? available.find(ed => ed.year === currentEntry.year)
                : null;
            const target = matchingYear || available[0];
            activateEdition(target.id);
        });
    }
}

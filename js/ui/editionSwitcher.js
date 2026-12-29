import {
    findEdition,
    getFestivalsList,
    getEditionsForFestival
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
        await loadEdition(nextEditionId);
        // Après le chargement : d'ici là, l'ancienne édition peut encore être affichée, et ses filtres retenus.
        state.selectedDays.clear();
        state.selectedStages.clear();
        state.selectedStyles.clear();
        printState.dayOverride = "active";
        applyEditionBranding();
        renderEditionSelector();
        switchFirebaseEdition();
        if (editionChangedCallback) editionChangedCallback();
    } finally {
        isSwitching = false;
        if (festivalSelectEl) festivalSelectEl.disabled = false;
    }
}

const optionHtml = (value, label) => `<option value="${escapeHtml(value)}">${escapeHtml(label)}</option>`;

// Paire de listes « festival » + « année » ; la valeur de la liste des années est l'identifiant d'édition.
export function fillEditionSelects(festivalEl, yearEl, editionId) {
    const entry = findEdition(editionId) || findEdition(getEditionId());
    if (!festivalEl || !yearEl || !entry) return;
    festivalEl.innerHTML = getFestivalsList().map(f => optionHtml(f.festivalId, f.festival)).join("");
    festivalEl.value = entry.festivalId;
    yearEl.innerHTML = getEditionsForFestival(entry.festivalId).map(ed => optionHtml(ed.id, String(ed.year))).join("");
    yearEl.value = entry.id;
}

// En changeant de festival, on garde l'année si elle existe, sinon on prend la plus récente.
export function bindEditionSelects(festivalEl, yearEl, onChange) {
    if (!festivalEl || !yearEl) return;
    festivalEl.addEventListener("change", () => {
        const year = findEdition(yearEl.value)?.year;
        const available = getEditionsForFestival(festivalEl.value);
        const target = available.find(ed => ed.year === year) || available[0];
        if (!target) return;
        fillEditionSelects(festivalEl, yearEl, target.id);
        onChange(target.id);
    });
    yearEl.addEventListener("change", () => onChange(yearEl.value));
}

const byId = id => document.getElementById(id);

export function renderEditionSelector() {
    fillEditionSelects(byId("festival-select"), byId("edition-year-select"), getEditionId());
    fillEditionSelects(
        byId("account-default-festival-select"),
        byId("account-default-year-select"),
        readStorage(STORAGE_KEYS.defaultEdition) || getEditionId()
    );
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

    bindEditionSelects(byId("festival-select"), byId("edition-year-select"), activateEdition);
}

import { RO_FILTERS_LIST, HEART_STAMPS, HEART_COLORS } from "../config/uiConstants.js";
import { getEditionConfig, getEditionId, getLineup, getDays, getStageOrder, getStage } from "../state/edition.js";
import { state, notifyUiUpdate } from "../state/store.js";
import { handleRestoreAllTrash } from "../services/userActions.js";
import {
    fetchDrivingRoute,
    formatRouteDuration,
    buildGoogleMapsDirectionsUrl
} from "../services/routeService.js";
import { escapeHtml, normalizeText, getBandKey, getUserDocId } from "../utils/helpers.js";
import { getStyleFamilies, listStyleFamilies } from "../utils/styles.js";
import { picksOf, setRo, shownPeople } from "./nouvellePersonnes.js";

let activeRouteRequestToken = 0;

// Nouvelle interface : le trajet est un pavé, avec la durée en grand.
function showRoute(metaEl, text, route = null) {
    if (state.uiMode !== "nouvelle") {
        metaEl.textContent = text;
        return;
    }
    const detail = route
        ? `<strong>${formatRouteDuration(route.durationMin).replace("h", " h ")}</strong><span>${route.distanceKm} km depuis chez toi</span>`
        : `<span class="${text === getEditionConfig()?.location?.address ? "nx-oneline" : ""}">${escapeHtml(text)}</span>`;
    metaEl.innerHTML = `
        <div class="section-micro-label">Trajet</div>
        <div class="nx-route">
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M4 16v-4l2-6h12l2 6v4zM4 12h16M7 16v3M17 16v3"></path></svg>
            <div>${detail}</div>
        </div>`;
}

export async function renderFestivalRouteWidget() {
    const boxEl = document.getElementById("festival-route-box");
    const linkEl = document.getElementById("festival-route-link");
    const metaEl = document.getElementById("festival-route-meta");
    if (!boxEl || !linkEl || !metaEl) return;

    const cfg = getEditionConfig();
    const dest = cfg?.location;
    if (!dest) {
        boxEl.classList.add("hidden");
        return;
    }

    boxEl.classList.remove("hidden");
    const home = state.homeLocation;
    linkEl.href = buildGoogleMapsDirectionsUrl(dest);

    if (!home || !Number.isFinite(home.lat) || !Number.isFinite(home.lng)) {
        showRoute(metaEl, "Ajoute ton adresse dans ton profil (ton pseudo) pour voir distance et durée");
        return;
    }

    const token = ++activeRouteRequestToken;
    const expectedEditionId = getEditionId();
    showRoute(metaEl, "Calcul du trajet…");

    const route = await fetchDrivingRoute(home, dest);
    if (token !== activeRouteRequestToken || getEditionId() !== expectedEditionId) return;

    if (!route) {
        showRoute(metaEl, dest.address || "Itinéraire prêt dans Maps");
        return;
    }
    showRoute(metaEl, `🚗 ${route.distanceKm} km • ~${formatRouteDuration(route.durationMin)}`, route);
}

// Nouvelle interface sur petit écran : la recherche prend la place des jours et porte sur tous.
const smallScreen = window.matchMedia("(max-width: 999.98px)");
export const activeDays = () => state.uiMode === "nouvelle" && smallScreen.matches && state.searchQuery.trim() ? new Set() : state.selectedDays;

export function filterLineupBands({
    people = shownPeople(),
    selectedDays = activeDays(),
    selectedStages = state.selectedStages,
    selectedStyles = state.selectedStyles,
    roFilters = state.roFilters,
    showHiddenOnly = state.showHiddenOnly,
    ratingFilters = state.ratingFilters,
    heartFilters = state.heartFilters,
    showTrashInline = state.showTrashInline,
    searchQuery = state.searchQuery
} = {}) {
    const normQuery = normalizeText(searchQuery.trim());
    const myDocId = state.currentUser ? getUserDocId(state.currentUser) : null;
    const myUserObj = myDocId ? state.allUsersData[myDocId] : null;
    const allUsersList = Object.values(state.allUsersData);
    const lineup = getLineup();
    const chosen = new Set(people.flatMap(id => picksOf(id, lineup)));

    return lineup.filter(item => {
        const bKey = getBandKey(item);
        const isHiddenByMe = Boolean(myUserObj?.hiddenBands?.[bKey]);

        // La vue « Masqués » montre tous les groupes masqués, sans tenir compte des autres filtres.
        if (showHiddenOnly) return isHiddenByMe;
        if (isHiddenByMe && !showTrashInline) return false;

        if (people.length && !chosen.has(item)) return false;

        const matchDay = selectedDays.size === 0 || selectedDays.has(item.day);
        const matchStage = selectedStages.size === 0 || selectedStages.has(item.stage);
        // Plusieurs styles cochés : un groupe d'au moins l'un d'eux suffit.
        const matchStyle = selectedStyles.size === 0 ||
            getStyleFamilies(item.style).some(id => selectedStyles.has(id));
        const matchQuery = !normQuery ||
            normalizeText(item.band).includes(normQuery) ||
            normalizeText(item.style).includes(normQuery) ||
            normalizeText(item.song).includes(normQuery);

        // Les filtres de groupes se cumulent (ET).
        const matchRo =
            (!roFilters.has("my-ro") || Boolean(myUserObj?.runningOrder?.[bKey])) &&
            (!roFilters.has("group-ro") || allUsersList.some(u => Boolean(u.runningOrder?.[bKey]))) &&
            (!roFilters.has("seen") || Boolean(myUserObj?.seen?.[bKey])) &&
            (!roFilters.has("unrated") || !myUserObj?.ratings?.[bKey]);

        const userRating = myUserObj?.ratings?.[bKey] || 0;
        const matchRating = ratingFilters.size === 0 || ratingFilters.has(userRating);

        const userHeart = myUserObj?.hearts?.[bKey] || "";
        const matchHeart = heartFilters.size === 0 || heartFilters.has(userHeart);

        return matchDay && matchStage && matchStyle && matchQuery && matchRo && matchRating && matchHeart;
    });
}

export function openMobileFilters() {
    const filtersSidebarEl = document.getElementById("filters-sidebar");
    const mobileFiltersBackdrop = document.getElementById("mobile-filters-backdrop");
    const mobileFiltersToggle = document.getElementById("mobile-filters-toggle");
    if (!filtersSidebarEl) return;

    filtersSidebarEl.classList.add("is-open");
    if (mobileFiltersBackdrop) mobileFiltersBackdrop.classList.remove("hidden");
    if (mobileFiltersToggle) mobileFiltersToggle.setAttribute("aria-expanded", "true");
    document.body.classList.add("body-lock", "body-lock-mobile");
}

export function closeMobileFilters() {
    const filtersSidebarEl = document.getElementById("filters-sidebar");
    const mobileFiltersBackdrop = document.getElementById("mobile-filters-backdrop");
    const mobileFiltersToggle = document.getElementById("mobile-filters-toggle");
    if (!filtersSidebarEl) return;

    filtersSidebarEl.classList.remove("is-open");
    if (mobileFiltersBackdrop) mobileFiltersBackdrop.classList.add("hidden");
    if (mobileFiltersToggle) mobileFiltersToggle.setAttribute("aria-expanded", "false");
    document.body.classList.remove("body-lock", "body-lock-mobile");
}

export function countActiveFilters() {
    return state.selectedDays.size +
        state.selectedStages.size +
        state.selectedStyles.size +
        state.roFilters.size +
        (state.showHiddenOnly ? 1 : 0) +
        state.ratingFilters.size +
        state.heartFilters.size +
        (state.showTrashInline ? 1 : 0);
}

// Nombre de groupes affichés et boutons du panneau de filtres, communs aux deux interfaces.
export function updateFilterCounters(count, applyLabel = `Voir les ${count} groupe${count > 1 ? "s" : ""}`) {
    const byId = (id) => document.getElementById(id);
    const active = countActiveFilters();
    if (byId("visible-count")) byId("visible-count").textContent = count;
    if (byId("mobile-filter-ratio")) byId("mobile-filter-ratio").textContent = `${count}/${getLineup().length}`;
    if (byId("apply-mobile-filters")) byId("apply-mobile-filters").textContent = applyLabel;
    if (byId("mobile-active-filters-badge")) {
        byId("mobile-active-filters-badge").textContent = active;
        byId("mobile-active-filters-badge").classList.toggle("hidden", active === 0);
    }
    byId("reset-filters")?.classList.toggle("is-invisible", active === 0 && state.searchQuery.trim() === "");
    byId("clear-search")?.classList.toggle("hidden", state.searchQuery.length === 0);
}

export function clearGroupFilters() {
    state.roFilters.clear();
    state.showHiddenOnly = false;
    state.ratingFilters.clear();
    state.heartFilters.clear();
    state.showTrashInline = false;
}

export function toggleInSet(set, value) {
    if (set.has(value)) set.delete(value);
    else set.add(value);
}

// Choisir un filtre de groupes fait quitter la vue « Masqués ».
// « Pas encore notés » et les étoiles s'excluent : ensemble, ils ne donneraient jamais rien.
export function toggleRoFilter(id) {
    toggleInSet(state.roFilters, id);
    if (id === "unrated" && state.roFilters.has("unrated")) state.ratingFilters.clear();
    state.showHiddenOnly = false;
    notifyUiUpdate();
}

function afterRatingChange() {
    if (state.ratingFilters.size > 0) state.roFilters.delete("unrated");
    state.showHiddenOnly = false;
    notifyUiUpdate();
}

export function toggleRatingFilter(star) {
    toggleInSet(state.ratingFilters, star);
    afterRatingChange();
}

export function toggleAllRatings() {
    if (state.ratingFilters.size > 0) state.ratingFilters.clear();
    else [1, 2, 3, 4, 5].forEach(s => state.ratingFilters.add(s));
    afterRatingChange();
}

export function toggleHeartFilter(color) {
    toggleInSet(state.heartFilters, color);
    state.showHiddenOnly = false;
    notifyUiUpdate();
}

export function toggleAllHearts() {
    if (state.heartFilters.size > 0) state.heartFilters.clear();
    else HEART_COLORS.forEach(c => state.heartFilters.add(c));
    state.showHiddenOnly = false;
    notifyUiUpdate();
}

function toggleSectionReset(buttonId, isActive) {
    document.getElementById(buttonId)?.classList.toggle("is-invisible", !isActive);
}

export function resetAllFilters() {
    state.selectedDays.clear();
    state.selectedStages.clear();
    state.selectedStyles.clear();
    clearGroupFilters();
    if (state.uiMode === "nouvelle") {
        setRo(false);
        state.roPeople.clear();
    }
    state.searchQuery = "";
    const searchInputEl = document.getElementById("search-input");
    if (searchInputEl) searchInputEl.value = "";
    notifyUiUpdate();
}

export function renderDayFilters() {
    const dayFiltersEl = document.getElementById("day-filters");
    if (!dayFiltersEl) return;

    toggleSectionReset("reset-day-filters", state.selectedDays.size > 0);
    dayFiltersEl.innerHTML = getDays().map(day => {
        const isActive = state.selectedDays.has(day);
        return `
            <button
                type="button"
                data-day="${escapeHtml(day)}"
                aria-pressed="${isActive}"
                class="day-btn filter-option-btn ${isActive ? "is-active" : ""}"
            >
                <span>${escapeHtml(day)}</span>
                ${isActive ? `<span class="filter-active-dot"></span>` : ""}
            </button>
        `;
    }).join("");

    dayFiltersEl.querySelectorAll(".day-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            toggleInSet(state.selectedDays, btn.getAttribute("data-day"));
            notifyUiUpdate();
        });
    });
}

export function renderRoFilters() {
    const roFiltersEl = document.getElementById("ro-filters");
    const myRoCountEl = document.getElementById("my-ro-count");
    const myTrashCountEl = document.getElementById("my-trash-count");
    const showTrashInlineWrapperEl = document.getElementById("show-trash-inline-wrapper");
    const showTrashInlineTrackEl = document.getElementById("show-trash-inline-track");
    if (!roFiltersEl) return;

    const myDocId = state.currentUser ? getUserDocId(state.currentUser) : null;
    const myRoObj = myDocId && state.allUsersData[myDocId]?.runningOrder ? state.allUsersData[myDocId].runningOrder : {};
    const myRoTotal = Object.keys(myRoObj).filter(k => myRoObj[k]).length;
    if (myRoCountEl) myRoCountEl.textContent = myRoTotal;

    const myTrashObj = myDocId && state.allUsersData[myDocId]?.hiddenBands ? state.allUsersData[myDocId].hiddenBands : {};
    const myTrashTotal = Object.keys(myTrashObj).filter(k => myTrashObj[k]).length;
    if (myTrashCountEl) {
        myTrashCountEl.textContent = `🙈 ${myTrashTotal}`;
        myTrashCountEl.classList.toggle("hidden", myTrashTotal === 0);
    }
    if (showTrashInlineWrapperEl && showTrashInlineTrackEl) {
        const isDisabled = myTrashTotal === 0 || state.showHiddenOnly;
        showTrashInlineWrapperEl.disabled = isDisabled;
        showTrashInlineWrapperEl.setAttribute("aria-checked", String(state.showTrashInline));
        showTrashInlineTrackEl.classList.toggle("is-on", state.showTrashInline);
    }

    const hasRatingFilter = state.ratingFilters.size > 0;
    const starFilterRowHtml = `
        <div class="filter-inline-box ${hasRatingFilter ? "is-active-amber" : ""}">
            <span class="text-truncate">⭐ Notes</span>
            <div class="filter-inline-controls">
                ${[1, 2, 3, 4, 5].map(star => {
                    const lit = state.ratingFilters.has(star);
                    return `
                        <button
                            type="button"
                            data-filter-star="${star}"
                            aria-pressed="${lit}"
                            title="${lit ? `Retirer le filtre ${star} étoile${star > 1 ? "s" : ""}` : `Afficher les groupes notés ${star} étoile${star > 1 ? "s" : ""}`}"
                            class="filter-star-btn ${lit ? "is-lit" : ""}"
                        >
                            <svg class="icon-sm" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 01.951-.69l1.07-3.292z"/></svg>
                        </button>
                    `;
                }).join("")}
                <button
                    type="button"
                    id="toggle-all-stars-btn"
                    title="${hasRatingFilter ? "Tout décocher (afficher toutes les notes)" : "Tout sélectionner (groupes notés de 1 à 5 étoiles)"}"
                    aria-label="${hasRatingFilter ? "Tout décocher" : "Tout sélectionner"}"
                    class="filter-toggle-all-btn"
                >${hasRatingFilter ? "×" : "✓"}</button>
            </div>
        </div>
    `;

    const hasHeartFilter = state.heartFilters.size > 0;
    const heartFilterRowHtml = `
        <div class="filter-inline-box ${hasHeartFilter ? "is-active-rose" : ""}">
            <span class="text-truncate">♥ Tampons</span>
            <div class="filter-inline-controls">
                ${HEART_COLORS.map(color => {
                    const lit = state.heartFilters.has(color);
                    const cfgH = HEART_STAMPS[color];
                    return `
                        <button
                            type="button"
                            data-filter-heart="${color}"
                            aria-pressed="${lit}"
                            title="${lit ? `Retirer le filtre ${cfgH.label}` : `Filtrer par ${cfgH.label}`}"
                            class="filter-heart-btn ${lit ? `is-lit-${color}` : ""}"
                        >
                            <svg class="icon-sm" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clip-rule="evenodd"/></svg>
                        </button>
                    `;
                }).join("")}
                <button
                    type="button"
                    id="toggle-all-hearts-btn"
                    title="${hasHeartFilter ? "Tout décocher" : "Tous les coups de cœur (Rouge, Rose ou Gris)"}"
                    aria-label="${hasHeartFilter ? "Tout décocher" : "Tout sélectionner"}"
                    class="filter-toggle-all-btn"
                >${hasHeartFilter ? "×" : "✓"}</button>
            </div>
        </div>
    `;

    toggleSectionReset("reset-group-filters",
        state.roFilters.size > 0 || hasRatingFilter || hasHeartFilter || state.showHiddenOnly || state.showTrashInline);

    const buttonsHtml = RO_FILTERS_LIST.map(f => {
        const isActive = state.roFilters.has(f.id);
        return `
            <button
                type="button"
                data-ro-filter="${f.id}"
                aria-pressed="${isActive}"
                class="ro-filter-btn filter-option-btn ${isActive ? "is-active" : ""}"
            >
                <span class="text-truncate">${escapeHtml(f.label)}</span>
            </button>
        `;
    }).join("");

    const hiddenLabelText = myTrashTotal > 0 ? `🙈 Masqués (${myTrashTotal})` : "🙈 Masqués";
    const hiddenBtnHtml = `
        <button
            type="button"
            id="hidden-only-btn"
            aria-pressed="${state.showHiddenOnly}"
            class="filter-option-btn ${state.showHiddenOnly ? "is-active-trash" : ""}"
        >
            <span class="text-truncate">${escapeHtml(hiddenLabelText)}</span>
        </button>
    `;

    roFiltersEl.innerHTML = buttonsHtml + starFilterRowHtml + heartFilterRowHtml + hiddenBtnHtml;

    document.getElementById("hidden-only-btn")?.addEventListener("click", () => {
        state.showHiddenOnly = !state.showHiddenOnly;
        notifyUiUpdate();
    });

    roFiltersEl.querySelectorAll(".ro-filter-btn").forEach(btn => {
        btn.addEventListener("click", () => toggleRoFilter(btn.getAttribute("data-ro-filter")));
    });
    roFiltersEl.querySelectorAll(".filter-star-btn").forEach(btn => {
        btn.addEventListener("click", () => toggleRatingFilter(Number(btn.getAttribute("data-filter-star"))));
    });
    roFiltersEl.querySelectorAll(".filter-heart-btn").forEach(btn => {
        btn.addEventListener("click", () => toggleHeartFilter(btn.getAttribute("data-filter-heart")));
    });
    document.getElementById("toggle-all-stars-btn")?.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleAllRatings();
    });
    document.getElementById("toggle-all-hearts-btn")?.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleAllHearts();
    });
}

export function renderStageFilters() {
    const stageFiltersEl = document.getElementById("stage-filters");
    if (!stageFiltersEl) return;

    toggleSectionReset("reset-stage-filters", state.selectedStages.size > 0);
    stageFiltersEl.innerHTML = getStageOrder().map(stage => {
        const isActive = state.selectedStages.has(stage);
        const indicatorHtml = isActive
            ? `<span class="stage-filter-indicator"><svg class="icon-xs" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"></path></svg></span>`
            : `<span class="stage-filter-indicator"><span class="stage-dot stage-dot--sm"></span></span>`;

        return `
            <button
                type="button"
                data-stage="${escapeHtml(stage)}"
                aria-pressed="${isActive}"
                class="stage-btn stage-filter-btn ${getStage(stage).theme} ${isActive ? "is-active" : ""}"
            >
                ${indicatorHtml}
                <span class="text-truncate">${escapeHtml(stage)}</span>
            </button>
        `;
    }).join("");

    stageFiltersEl.querySelectorAll(".stage-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            toggleInSet(state.selectedStages, btn.getAttribute("data-stage"));
            notifyUiUpdate();
        });
    });
}

const VISIBLE_STYLES = 5;
let stylesExpanded = false;

export function renderStyleFilters() {
    const styleFiltersEl = document.getElementById("style-filters");
    if (!styleFiltersEl) return;

    toggleSectionReset("reset-style-filters", state.selectedStyles.size > 0);
    // Les plus fournies d'abord, « Autres » en dernier.
    const families = listStyleFamilies(getLineup())
        .sort((a, b) => (a.id === "other") - (b.id === "other") || b.count - a.count);
    // Repliée, la liste montre les styles cochés, complétés par les plus fournis.
    let free = VISIBLE_STYLES - families.filter(f => state.selectedStyles.has(f.id)).length;
    const shown = stylesExpanded
        ? families
        : families.filter(f => state.selectedStyles.has(f.id) || free-- > 0);
    const hidden = families.length - shown.length;
    const moreHtml = families.length > VISIBLE_STYLES && (stylesExpanded || hidden > 0)
        ? `<button type="button" id="toggle-styles-btn" aria-expanded="${stylesExpanded}" class="style-more-btn">
            ${stylesExpanded ? "Réduire" : `Voir ${hidden > 1 ? `les ${hidden} autres` : "l'autre"}`}
        </button>`
        : "";

    styleFiltersEl.innerHTML = shown.map(({ id, label, count }) => {
        const isActive = state.selectedStyles.has(id);
        return `
            <button
                type="button"
                data-style="${id}"
                aria-pressed="${isActive}"
                title="${escapeHtml(label)} : ${count} groupe${count > 1 ? "s" : ""}"
                class="filter-option-btn style-filter-btn ${isActive ? "is-active" : ""}"
            >
                <span class="text-truncate">${escapeHtml(label)}</span>
                <small>${count}</small>
            </button>
        `;
    }).join("") + moreHtml;

    document.getElementById("toggle-styles-btn")?.addEventListener("click", () => {
        stylesExpanded = !stylesExpanded;
        renderStyleFilters();
    });

    styleFiltersEl.querySelectorAll("[data-style]").forEach(btn => {
        btn.addEventListener("click", () => {
            toggleInSet(state.selectedStyles, btn.getAttribute("data-style"));
            notifyUiUpdate();
        });
    });
}

export function initFiltersEvents() {
    const restoreAllBtn = document.getElementById("restore-all-btn");
    const showTrashInlineWrapperEl = document.getElementById("show-trash-inline-wrapper");
    const mobileFiltersToggle = document.getElementById("mobile-filters-toggle");
    const mobileFiltersBackdrop = document.getElementById("mobile-filters-backdrop");
    const closeMobileFiltersBtn = document.getElementById("close-mobile-filters");
    const applyMobileFiltersBtn = document.getElementById("apply-mobile-filters");
    const resetFiltersBtn = document.getElementById("reset-filters");
    const emptyResetBtn = document.getElementById("empty-reset-btn");

    const sectionResets = {
        "reset-day-filters": () => state.selectedDays.clear(),
        "reset-group-filters": clearGroupFilters,
        "reset-stage-filters": () => state.selectedStages.clear(),
        "reset-style-filters": () => state.selectedStyles.clear()
    };
    Object.entries(sectionResets).forEach(([id, reset]) => {
        document.getElementById(id)?.addEventListener("click", () => {
            reset();
            notifyUiUpdate();
        });
    });

    if (restoreAllBtn) restoreAllBtn.addEventListener("click", handleRestoreAllTrash);
    if (showTrashInlineWrapperEl) {
        showTrashInlineWrapperEl.addEventListener("click", () => {
            state.showTrashInline = !state.showTrashInline;
            notifyUiUpdate();
        });
    }
    if (mobileFiltersToggle) mobileFiltersToggle.addEventListener("click", openMobileFilters);
    if (mobileFiltersBackdrop) mobileFiltersBackdrop.addEventListener("click", closeMobileFilters);
    if (closeMobileFiltersBtn) closeMobileFiltersBtn.addEventListener("click", closeMobileFilters);
    if (applyMobileFiltersBtn) applyMobileFiltersBtn.addEventListener("click", closeMobileFilters);
    if (resetFiltersBtn) resetFiltersBtn.addEventListener("click", resetAllFilters);
    if (emptyResetBtn) emptyResetBtn.addEventListener("click", resetAllFilters);
}

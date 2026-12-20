import { RO_FILTERS_LIST, HEART_STAMPS, HEART_COLORS } from "../config/uiConstants.js";
import { getEditionConfig, getEditionId, getLineup, getDays, getStageOrder, getStage } from "../state/edition.js";
import { state, getCurrentUserAccount, notifyUiUpdate, openAuthPromptIfNeeded } from "../state/store.js";
import { handleRestoreAllTrash } from "../services/userActions.js";
import {
    fetchDrivingRoute,
    formatRouteDuration,
    buildGoogleMapsDirectionsUrl
} from "../services/routeService.js";
import { escapeHtml, normalizeText, getBandKey, getUserDocId } from "../utils/helpers.js";

let activeRouteRequestToken = 0;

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
    const myAccount = getCurrentUserAccount();
    const myDocId = state.currentUser ? getUserDocId(state.currentUser) : null;
    const home = myAccount?.homeLocation || (myDocId ? state.allUsersData[myDocId]?.homeLocation : null);
    linkEl.href = buildGoogleMapsDirectionsUrl(dest);

    if (!home || !Number.isFinite(home.lat) || !Number.isFinite(home.lng)) {
        metaEl.textContent = "Ajoute ton adresse dans ⚙ pour voir distance et durée";
        return;
    }

    const token = ++activeRouteRequestToken;
    const expectedEditionId = getEditionId();
    metaEl.textContent = "Calcul du trajet…";

    const route = await fetchDrivingRoute(home, dest);
    if (token !== activeRouteRequestToken || getEditionId() !== expectedEditionId) return;

    if (!route) {
        metaEl.textContent = dest.address || "Itinéraire prêt dans Maps";
        return;
    }
    metaEl.textContent = `🚗 ${route.distanceKm} km • ~${formatRouteDuration(route.durationMin)}`;
}

export function filterLineupBands({
    selectedDay = state.selectedDay,
    selectedStages = state.selectedStages,
    roFilter = state.roFilter,
    ratingFilters = state.ratingFilters,
    heartFilters = state.heartFilters,
    showTrashInline = state.showTrashInline,
    searchQuery = state.searchQuery
} = {}) {
    const normQuery = normalizeText(searchQuery.trim());
    const myDocId = state.currentUser ? getUserDocId(state.currentUser) : null;
    const myUserObj = myDocId ? state.allUsersData[myDocId] : null;
    const allUsersList = Object.values(state.allUsersData);
    const isTrashView = roFilter === "trash";

    return getLineup().filter(item => {
        const bKey = getBandKey(item);
        const isHiddenByMe = Boolean(myUserObj?.hiddenBands?.[bKey]);

        if (isTrashView) {
            if (!isHiddenByMe) return false;
        } else if (isHiddenByMe && !showTrashInline) {
            return false;
        }

        const matchDay = selectedDay === "Tous" || item.day === selectedDay;
        const matchStage = selectedStages.size === 0 || selectedStages.has(item.stage);
        const matchQuery = !normQuery ||
            normalizeText(item.band).includes(normQuery) ||
            normalizeText(item.style).includes(normQuery) ||
            normalizeText(item.song).includes(normQuery);

        let matchRo = true;
        if (roFilter === "my-ro") {
            matchRo = Boolean(myUserObj?.runningOrder?.[bKey]);
        } else if (roFilter === "group-ro") {
            matchRo = allUsersList.some(u => Boolean(u.runningOrder?.[bKey]));
        } else if (roFilter === "seen") {
            matchRo = Boolean(myUserObj?.seen?.[bKey]);
        } else if (roFilter === "unrated") {
            matchRo = !(myUserObj?.ratings?.[bKey]);
        }

        const userRating = myUserObj?.ratings?.[bKey] || 0;
        const matchRating = ratingFilters.size === 0 || ratingFilters.has(userRating);

        const userHeart = myUserObj?.hearts?.[bKey] || "";
        const matchHeart = heartFilters.size === 0 || heartFilters.has(userHeart);

        return matchDay && matchStage && matchQuery && matchRo && matchRating && matchHeart;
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

export function resetAllFilters() {
    state.selectedDay = "Tous";
    state.selectedStages.clear();
    state.roFilter = "all";
    state.ratingFilters.clear();
    state.heartFilters.clear();
    state.showTrashInline = false;
    state.searchQuery = "";
    const searchInputEl = document.getElementById("search-input");
    if (searchInputEl) searchInputEl.value = "";
    notifyUiUpdate();
}

export function renderDayFilters() {
    const dayFiltersEl = document.getElementById("day-filters");
    if (!dayFiltersEl) return;

    dayFiltersEl.innerHTML = ["Tous", ...getDays()].map(day => {
        const isActive = state.selectedDay === day;
        const label = day === "Tous" ? "Tous les jours" : day;
        return `
            <button
                type="button"
                data-day="${escapeHtml(day)}"
                aria-pressed="${isActive}"
                class="day-btn filter-option-btn ${isActive ? "is-active" : ""}"
            >
                <span>${escapeHtml(label)}</span>
                ${isActive ? `<span class="filter-active-dot"></span>` : ""}
            </button>
        `;
    }).join("");

    dayFiltersEl.querySelectorAll(".day-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            state.selectedDay = btn.getAttribute("data-day");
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
        myTrashCountEl.textContent = `🗑 ${myTrashTotal}`;
        myTrashCountEl.classList.toggle("hidden", myTrashTotal === 0);
    }
    if (showTrashInlineWrapperEl && showTrashInlineTrackEl) {
        const isDisabled = myTrashTotal === 0 || state.roFilter === "trash";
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

    const buttonsHtml = RO_FILTERS_LIST.map(f => {
        const isActive = f.id === "all"
            ? (state.roFilter === "all" && !hasRatingFilter && !hasHeartFilter)
            : state.roFilter === f.id;
        return `
            <button
                type="button"
                data-ro-filter="${f.id}"
                class="ro-filter-btn filter-option-btn ${isActive ? "is-active" : ""}"
            >
                <span class="text-truncate">${escapeHtml(f.label)}</span>
            </button>
        `;
    }).join("");

    const isTrashActive = state.roFilter === "trash";
    const trashLabelText = myTrashTotal > 0 ? `🗑️ Poubelle (${myTrashTotal})` : "🗑️ Poubelle";
    const trashBtnHtml = `
        <button
            type="button"
            data-ro-filter="trash"
            class="ro-filter-btn filter-option-btn ${isTrashActive ? "is-active-trash" : ""}"
        >
            <span class="text-truncate">${escapeHtml(trashLabelText)}</span>
        </button>
    `;

    roFiltersEl.innerHTML = buttonsHtml + starFilterRowHtml + heartFilterRowHtml + trashBtnHtml;

    roFiltersEl.querySelectorAll(".ro-filter-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const chosen = btn.getAttribute("data-ro-filter");
            if ((chosen === "my-ro" || chosen === "seen" || chosen === "unrated" || chosen === "trash") && !state.currentUser) {
                openAuthPromptIfNeeded();
            }
            state.roFilter = chosen;
            if (chosen === "all" || chosen === "unrated" || chosen === "trash") {
                state.ratingFilters.clear();
                state.heartFilters.clear();
            }
            notifyUiUpdate();
        });
    });

    roFiltersEl.querySelectorAll(".filter-star-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const clickedStar = Number(btn.getAttribute("data-filter-star"));
            if (!state.currentUser) openAuthPromptIfNeeded();
            if (state.ratingFilters.has(clickedStar)) {
                state.ratingFilters.delete(clickedStar);
            } else {
                state.ratingFilters.add(clickedStar);
            }
            if (state.ratingFilters.size > 0 && (state.roFilter === "unrated" || state.roFilter === "trash")) {
                state.roFilter = "all";
            }
            notifyUiUpdate();
        });
    });

    const toggleAllStarsBtn = document.getElementById("toggle-all-stars-btn");
    if (toggleAllStarsBtn) {
        toggleAllStarsBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (state.ratingFilters.size > 0) {
                state.ratingFilters.clear();
            } else {
                if (!state.currentUser) openAuthPromptIfNeeded();
                [1, 2, 3, 4, 5].forEach(s => state.ratingFilters.add(s));
                if (state.roFilter === "unrated" || state.roFilter === "trash") {
                    state.roFilter = "all";
                }
            }
            notifyUiUpdate();
        });
    }

    roFiltersEl.querySelectorAll(".filter-heart-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const color = btn.getAttribute("data-filter-heart");
            if (!state.currentUser) openAuthPromptIfNeeded();
            if (state.heartFilters.has(color)) {
                state.heartFilters.delete(color);
            } else {
                state.heartFilters.add(color);
            }
            if (state.heartFilters.size > 0 && (state.roFilter === "unrated" || state.roFilter === "trash")) {
                state.roFilter = "all";
            }
            notifyUiUpdate();
        });
    });

    const toggleAllHeartsBtn = document.getElementById("toggle-all-hearts-btn");
    if (toggleAllHeartsBtn) {
        toggleAllHeartsBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (state.heartFilters.size > 0) {
                state.heartFilters.clear();
            } else {
                if (!state.currentUser) openAuthPromptIfNeeded();
                HEART_COLORS.forEach(c => state.heartFilters.add(c));
                if (state.roFilter === "unrated" || state.roFilter === "trash") {
                    state.roFilter = "all";
                }
            }
            notifyUiUpdate();
        });
    }
}

export function renderStageFilters() {
    const stageFiltersEl = document.getElementById("stage-filters");
    if (!stageFiltersEl) return;

    const hasSelectedStages = state.selectedStages.size > 0;

    stageFiltersEl.innerHTML = ["Toutes", ...getStageOrder()].map(stage => {
        const isAllBtn = stage === "Toutes";
        const isActive = isAllBtn ? !hasSelectedStages : state.selectedStages.has(stage);
        const themeClass = isAllBtn ? "stage-filter-btn--all" : getStage(stage).theme;
        const indicatorHtml = isAllBtn
            ? ""
            : isActive
                ? `<span class="stage-filter-indicator"><svg class="icon-xs" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"></path></svg></span>`
                : `<span class="stage-filter-indicator"><span class="stage-dot stage-dot--sm"></span></span>`;

        return `
            <button
                type="button"
                data-stage="${escapeHtml(stage)}"
                aria-pressed="${isActive}"
                class="stage-btn stage-filter-btn ${themeClass} ${isActive ? "is-active" : ""}"
            >
                ${indicatorHtml}
                <span class="text-truncate">${escapeHtml(isAllBtn ? "Toutes les scènes" : stage)}</span>
            </button>
        `;
    }).join("");

    stageFiltersEl.querySelectorAll(".stage-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const clickedStage = btn.getAttribute("data-stage");
            if (clickedStage === "Toutes") {
                state.selectedStages.clear();
            } else if (state.selectedStages.has(clickedStage)) {
                state.selectedStages.delete(clickedStage);
            } else {
                state.selectedStages.add(clickedStage);
            }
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

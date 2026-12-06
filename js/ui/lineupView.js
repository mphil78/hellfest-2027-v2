import { TIMELINE_PX_PER_MIN } from "../config/uiConstants.js";
import { getLineup, getDays, getStageOrder, getStage } from "../state/edition.js";
import { state } from "../state/store.js";
import { filterLineupBands } from "./filters.js";
import { renderBandCardHtml, bindCardActionListeners } from "./bandCard.js";
import { escapeHtml, getBandKey, getUserDocId } from "../utils/helpers.js";
import { parseFestivalTimeToMinutes, formatMinutesLabel, getDayConflicts } from "../utils/time.js";

let zoomedBandKey = null;
let isSyncingTracks = false;
let activeTouchTrack = null;
let syncUnlockTimer = null;

export function isTileZoomModalOpen() {
    const tileZoomModalEl = document.getElementById("tile-zoom-modal");
    return Boolean(tileZoomModalEl && !tileZoomModalEl.classList.contains("hidden"));
}

function renderTileZoomModal() {
    const tileZoomModalEl = document.getElementById("tile-zoom-modal");
    const tileZoomContentEl = document.getElementById("tile-zoom-content");
    if (!tileZoomModalEl || !tileZoomContentEl || !zoomedBandKey) return;

    const lineup = getLineup();
    const item = lineup.find(b => getBandKey(b) === zoomedBandKey);
    if (!item) {
        closeTileZoomModal();
        return;
    }

    const myDocId = state.currentUser ? getUserDocId(state.currentUser) : null;
    const myUserObj = myDocId ? state.allUsersData[myDocId] : null;
    const allUsersList = Object.values(state.allUsersData);
    const myRoClashes = getDayConflicts(
        lineup.filter(b => b.day === item.day && myUserObj?.runningOrder?.[getBandKey(b)])
    );

    tileZoomContentEl.innerHTML = renderBandCardHtml(item, {
        myDocId,
        myUserObj,
        allUsersList,
        myRoClashes,
        zoomed: true
    });
    bindCardActionListeners(tileZoomContentEl);
}

export function openTileZoomModal(bKey) {
    const tileZoomModalEl = document.getElementById("tile-zoom-modal");
    const tileZoomContentEl = document.getElementById("tile-zoom-content");
    if (!tileZoomModalEl || !tileZoomContentEl) return;

    zoomedBandKey = bKey;
    renderTileZoomModal();
    tileZoomModalEl.classList.remove("hidden");
}

export function closeTileZoomModal() {
    zoomedBandKey = null;
    document.getElementById("tile-zoom-modal")?.classList.add("hidden");
    const tileZoomContentEl = document.getElementById("tile-zoom-content");
    if (tileZoomContentEl) tileZoomContentEl.innerHTML = "";
}

function getColumnScrollLeft(track, col) {
    const ruler = track.querySelector(".timeline-ruler");
    const gap = ruler ? (parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 8) : 0;
    const rulerSpace = ruler ? ruler.offsetWidth + gap : 0;
    return Math.max(0, col.offsetLeft - track.offsetLeft - rulerSpace);
}

function syncJumpPillsScroll(trackScrollLeft, smooth = false) {
    const stageJumpPillsEl = document.getElementById("stage-jump-pills");
    if (!stageJumpPillsEl) return;

    const maxPillsScroll = stageJumpPillsEl.scrollWidth - stageJumpPillsEl.clientWidth;
    if (maxPillsScroll <= 2) return;

    const tracks = Array.from(document.querySelectorAll(".stages-track"));
    if (tracks.length === 0) return;
    const refTrack = activeTouchTrack && tracks.includes(activeTouchTrack) ? activeTouchTrack : tracks[0];
    const cols = Array.from(refTrack.querySelectorAll(".stage-column"));
    const pills = Array.from(stageJumpPillsEl.querySelectorAll("[data-jump-stage]"));
    if (cols.length === 0 || pills.length !== cols.length) return;

    const pillBaseLeft = pills[0].offsetLeft;
    const colOffsets = cols.map(col => getColumnScrollLeft(refTrack, col));
    const pillOffsets = pills.map(pill => pill.offsetLeft - pillBaseLeft);

    let targetPillsLeft = 0;
    if (trackScrollLeft <= colOffsets[0]) {
        targetPillsLeft = pillOffsets[0];
    } else if (trackScrollLeft >= colOffsets[colOffsets.length - 1]) {
        targetPillsLeft = pillOffsets[pillOffsets.length - 1];
    } else {
        for (let i = 0; i < colOffsets.length - 1; i++) {
            const start = colOffsets[i];
            const end = colOffsets[i + 1];
            if (trackScrollLeft >= start && trackScrollLeft <= end) {
                const t = end > start ? (trackScrollLeft - start) / (end - start) : 0;
                targetPillsLeft = pillOffsets[i] + t * (pillOffsets[i + 1] - pillOffsets[i]);
                break;
            }
        }
    }

    targetPillsLeft = Math.max(0, Math.min(maxPillsScroll, targetPillsLeft));
    if (smooth) {
        stageJumpPillsEl.scrollTo({ left: targetPillsLeft, behavior: "smooth" });
    } else {
        stageJumpPillsEl.scrollLeft = targetPillsLeft;
    }
}

function syncAllTracksScroll(targetLeft, smooth = false, sourceTrack = null) {
    const tracks = Array.from(document.querySelectorAll(".stages-track"));
    if (tracks.length === 0) return;
    isSyncingTracks = true;
    if (syncUnlockTimer) clearTimeout(syncUnlockTimer);

    tracks.forEach(t => {
        if (t === sourceTrack) return;
        if (smooth) {
            t.scrollTo({ left: targetLeft, behavior: "smooth" });
        } else {
            t.scrollLeft = targetLeft;
        }
    });

    if (smooth) {
        syncJumpPillsScroll(targetLeft, true);
    }

    syncUnlockTimer = setTimeout(() => {
        isSyncingTracks = false;
        updateJumpBarState(!smooth);
    }, smooth ? 360 : 40);
}

export function updateJumpBarState(syncPills = true) {
    const stageJumpBarEl = document.getElementById("stage-jump-bar");
    const stageJumpPillsEl = document.getElementById("stage-jump-pills");
    const jumpLeftBtn = document.getElementById("jump-left-btn");
    const jumpRightBtn = document.getElementById("jump-right-btn");

    const tracks = Array.from(document.querySelectorAll(".stages-track"));
    if (tracks.length === 0 || !stageJumpBarEl || !stageJumpPillsEl) return;

    const refTrack = activeTouchTrack && tracks.includes(activeTouchTrack) ? activeTouchTrack : tracks[0];
    const maxScroll = refTrack.scrollWidth - refTrack.clientWidth;
    const hasOverflow = maxScroll > 4;

    if (jumpLeftBtn) jumpLeftBtn.disabled = !hasOverflow || refTrack.scrollLeft <= 4;
    if (jumpRightBtn) jumpRightBtn.disabled = !hasOverflow || refTrack.scrollLeft >= maxScroll - 4;

    if (syncPills) {
        syncJumpPillsScroll(refTrack.scrollLeft, false);
    }

    const trackRect = refTrack.getBoundingClientRect();
    const ruler = refTrack.querySelector(".timeline-ruler");
    const visibleLeft = trackRect.left + (ruler ? ruler.getBoundingClientRect().width : 0);
    const visibleStages = new Set();
    refTrack.querySelectorAll(".stage-column").forEach(col => {
        const colRect = col.getBoundingClientRect();
        const overlap = Math.min(colRect.right, trackRect.right) - Math.max(colRect.left, visibleLeft);
        if (overlap > colRect.width * 0.35) {
            visibleStages.add(col.getAttribute("data-stage-col"));
        }
    });

    stageJumpPillsEl.querySelectorAll("[data-jump-stage]").forEach(pill => {
        const stg = pill.getAttribute("data-jump-stage");
        const isVis = visibleStages.has(stg);
        pill.classList.toggle("is-visible", isVis);
        pill.classList.toggle("is-dimmed", !isVis);
    });
}

function initStageNavigation() {
    const stageJumpPillsEl = document.getElementById("stage-jump-pills");
    const tracks = Array.from(document.querySelectorAll(".stages-track"));
    if (tracks.length === 0 || !stageJumpPillsEl) return;

    const presentStages = getStageOrder().filter(s => document.querySelector(`.stage-column[data-stage-col="${s}"]`));

    stageJumpPillsEl.innerHTML = presentStages.map(stageName => {
        const cfg = getStage(stageName);
        return `
            <button
                type="button"
                data-jump-stage="${escapeHtml(stageName)}"
                class="stage-jump-pill ${cfg.theme}"
            >
                <span class="stage-dot"></span>
                <span class="stage-jump-pill-label">${escapeHtml(stageName)}</span>
            </button>
        `;
    }).join("");

    stageJumpPillsEl.querySelectorAll("[data-jump-stage]").forEach(btn => {
        btn.addEventListener("click", () => {
            const targetStage = btn.getAttribute("data-jump-stage");
            const firstTrack = tracks[0];
            const targetCol = firstTrack.querySelector(`.stage-column[data-stage-col="${targetStage}"]`);
            if (targetCol) {
                const targetLeft = getColumnScrollLeft(firstTrack, targetCol);
                syncAllTracksScroll(targetLeft, true);
            }
        });
    });

    tracks.forEach(track => {
        track.addEventListener("touchstart", () => {
            activeTouchTrack = track;
        }, { passive: true });

        track.addEventListener("touchend", () => {
            setTimeout(() => {
                if (activeTouchTrack === track) {
                    syncAllTracksScroll(track.scrollLeft, false, track);
                    activeTouchTrack = null;
                }
            }, 120);
        }, { passive: true });

        track.addEventListener("scroll", () => {
            if (isSyncingTracks) return;
            if (activeTouchTrack && activeTouchTrack !== track) return;
            syncAllTracksScroll(track.scrollLeft, false, track);
            updateJumpBarState(true);
        }, { passive: true });

        track.addEventListener("scrollend", () => {
            if (isSyncingTracks) return;
            if (activeTouchTrack && activeTouchTrack !== track) return;
            updateJumpBarState(true);
        }, { passive: true });

        let isDown = false;
        let startX = 0;
        let startScrollLeft = 0;
        let hasMoved = false;

        track.addEventListener("mousedown", (e) => {
            if (e.button !== 0) return;
            if (e.target.closest("a, button, input")) return;
            isDown = true;
            hasMoved = false;
            startX = e.pageX;
            startScrollLeft = track.scrollLeft;
        });

        window.addEventListener("mousemove", (e) => {
            if (!isDown) return;
            const dx = e.pageX - startX;
            if (Math.abs(dx) > 4) {
                hasMoved = true;
                track.classList.add("is-dragging");
            }
            if (hasMoved) {
                e.preventDefault();
                const nextLeft = startScrollLeft - dx * 1.15;
                track.scrollLeft = nextLeft;
                syncAllTracksScroll(track.scrollLeft, false, track);
            }
        });

        window.addEventListener("mouseup", () => {
            if (!isDown) return;
            isDown = false;
            setTimeout(() => track.classList.remove("is-dragging"), 10);
        });
    });

    requestAnimationFrame(() => updateJumpBarState(true));
}

export function renderLineup() {
    const lineupContainerEl = document.getElementById("lineup-container");
    const trashBannerEl = document.getElementById("trash-banner");
    const visibleCountEl = document.getElementById("visible-count");
    const applyMobileFiltersBtn = document.getElementById("apply-mobile-filters");
    const mobileActiveFiltersBadge = document.getElementById("mobile-active-filters-badge");
    const resetFiltersBtn = document.getElementById("reset-filters");
    const clearSearchBtn = document.getElementById("clear-search");
    const stageJumpBarEl = document.getElementById("stage-jump-bar");
    const emptyStateEl = document.getElementById("empty-state");
    const emptyTitleEl = document.getElementById("empty-title");
    const emptyDescEl = document.getElementById("empty-desc");
    if (!lineupContainerEl) return;

    const previousScrollLeft = lineupContainerEl.querySelector(".stages-track")?.scrollLeft ?? 0;
    const myDocId = state.currentUser ? getUserDocId(state.currentUser) : null;
    const myUserObj = myDocId ? state.allUsersData[myDocId] : null;
    const allUsersList = Object.values(state.allUsersData);
    const isTrashView = state.roFilter === "trash";

    if (trashBannerEl) {
        trashBannerEl.classList.toggle("hidden", !isTrashView);
    }

    const filtered = filterLineupBands();

    if (visibleCountEl) visibleCountEl.textContent = filtered.length;
    if (applyMobileFiltersBtn) {
        applyMobileFiltersBtn.textContent = `Voir les ${filtered.length} groupe${filtered.length > 1 ? "s" : ""}`;
    }

    const activeFilterCount =
        (state.selectedDay !== "Tous" ? 1 : 0) +
        state.selectedStages.size +
        (state.roFilter !== "all" ? 1 : 0) +
        state.ratingFilters.size +
        state.heartFilters.size +
        (state.showTrashInline ? 1 : 0);

    if (mobileActiveFiltersBadge) {
        mobileActiveFiltersBadge.textContent = activeFilterCount;
        mobileActiveFiltersBadge.classList.toggle("hidden", activeFilterCount === 0);
    }

    const hasActiveFilter = activeFilterCount > 0 || state.searchQuery.trim() !== "";
    if (resetFiltersBtn) {
        resetFiltersBtn.classList.toggle("is-invisible", !hasActiveFilter);
    }
    if (clearSearchBtn) {
        clearSearchBtn.classList.toggle("hidden", state.searchQuery.length === 0);
    }

    if (filtered.length === 0) {
        lineupContainerEl.innerHTML = "";
        lineupContainerEl.classList.add("hidden");
        if (stageJumpBarEl) stageJumpBarEl.classList.add("hidden");
        if (emptyStateEl) emptyStateEl.classList.remove("hidden");

        if (emptyTitleEl && emptyDescEl) {
            if (isTrashView) {
                emptyTitleEl.textContent = "La poubelle est vide";
                emptyDescEl.textContent = "Aucun groupe masqué pour le moment. Clique sur l'icône poubelle d'une carte pour masquer un groupe.";
            } else if (state.ratingFilters.size > 0) {
                const starsText = Array.from(state.ratingFilters).sort((a, b) => a - b).map(s => `${s}★`).join(" ou ");
                emptyTitleEl.textContent = `Aucun groupe noté ${starsText}`;
                emptyDescEl.textContent = "Clique sur d'autres étoiles ou réinitialise les filtres pour revoir l'ensemble du line-up.";
            } else {
                emptyTitleEl.textContent = "Aucun groupe ne correspond à ta recherche";
                emptyDescEl.textContent = "Essaie un autre mot-clé, un autre style musical ou réinitialise les filtres actifs.";
            }
        }

        if (zoomedBandKey) {
            if (state.viewMode !== "timeline" || window.innerWidth >= 640) {
                closeTileZoomModal();
            } else {
                renderTileZoomModal();
            }
        }
        return;
    }

    if (emptyStateEl) emptyStateEl.classList.add("hidden");
    lineupContainerEl.classList.remove("hidden");
    if (stageJumpBarEl) stageJumpBarEl.classList.remove("hidden");

    const lineup = getLineup();
    const daysToRender = state.selectedDay === "Tous"
        ? getDays()
        : [state.selectedDay];

    const visibleStages = getStageOrder().filter(stageName =>
        filtered.some(item => item.stage === stageName)
    );

    let htmlOutput = "";

    daysToRender.forEach(dayName => {
        const dayBands = filtered.filter(b => b.day === dayName);
        if (dayBands.length === 0) return;

        let stagesHtml = "";
        const isTimeline = state.viewMode === "timeline";
        const timedDayBands = dayBands.filter(b =>
            parseFestivalTimeToMinutes(b.start) !== null && parseFestivalTimeToMinutes(b.end) !== null
        );
        const dayStartMin = timedDayBands.length
            ? Math.floor(Math.min(...timedDayBands.map(b => parseFestivalTimeToMinutes(b.start))) / 60) * 60
            : 0;
        const dayEndMin = timedDayBands.length
            ? Math.ceil(Math.max(...timedDayBands.map(b => parseFestivalTimeToMinutes(b.end))) / 60) * 60
            : 0;
        const timelineHeight = (dayEndMin - dayStartMin) * TIMELINE_PX_PER_MIN;

        const myRoClashes = getDayConflicts(
            lineup.filter(b => b.day === dayName && myUserObj?.runningOrder?.[getBandKey(b)])
        );

        visibleStages.forEach(stageName => {
            const stageBands = dayBands.filter(b => b.stage === stageName && (!isTimeline || timedDayBands.includes(b)));
            const cfg = getStage(stageName);

            const cardsHtml = stageBands.map(item => renderBandCardHtml(item, {
                myDocId,
                myUserObj,
                allUsersList,
                myRoClashes,
                isTimeline,
                dayStartMin
            })).join("");

            const columnBodyHtml = isTimeline
                ? `<div class="timeline-stage-body" style="height:${timelineHeight}px;background-image:repeating-linear-gradient(to bottom, rgba(63,63,70,0.55) 0, rgba(63,63,70,0.55) 1px, transparent 1px, transparent ${60 * TIMELINE_PX_PER_MIN}px)">${cardsHtml}</div>`
                : `<div class="stage-cards-stack">${cardsHtml}</div>`;

            stagesHtml += `
                <div data-stage-col="${escapeHtml(stageName)}" class="stage-column ${isTimeline ? "stage-column--timeline" : ""} ${cfg.theme}">
                    <div class="stage-column-header">
                        <div class="stage-badge ${cfg.theme}">
                            <span class="stage-dot"></span>
                            <span class="stage-badge-text">${escapeHtml(stageName)}</span>
                        </div>
                        <span class="stage-column-count">${stageBands.length} gr.</span>
                    </div>
                    ${columnBodyHtml}
                </div>
            `;
        });

        const rulerHtml = isTimeline ? `
            <div class="timeline-ruler">
                <div class="timeline-ruler-spacer"></div>
                <div class="timeline-ruler-body" style="height:${timelineHeight}px">
                    ${Array.from({ length: (dayEndMin - dayStartMin) / 60 + 1 }, (_, i) => `
                        <span class="timeline-hour-label" style="top:${i * 60 * TIMELINE_PX_PER_MIN}px">${formatMinutesLabel(dayStartMin + i * 60)}</span>
                    `).join("")}
                </div>
            </div>` : "";

        htmlOutput += `
            <section class="stage-day-section">
                <div class="day-section-header">
                    <h2 class="font-metal day-section-title">
                        <span class="day-section-accent"></span>
                        ${escapeHtml(dayName)}
                    </h2>
                    <span class="day-section-count">
                        ${dayBands.length} groupe${dayBands.length > 1 ? "s" : ""}
                    </span>
                </div>

                <div class="stages-track no-scrollbar ${isTimeline ? "stages-track--timeline" : ""}">
                    ${rulerHtml}
                    ${stagesHtml}
                </div>
            </section>
        `;
    });

    lineupContainerEl.innerHTML = htmlOutput;

    const newTracks = lineupContainerEl.querySelectorAll(".stages-track");
    newTracks.forEach(track => {
        track.scrollLeft = previousScrollLeft;
    });

    initStageNavigation();

    requestAnimationFrame(() => {
        newTracks.forEach(track => {
            track.scrollLeft = previousScrollLeft;
        });
        updateJumpBarState(true);
    });

    bindCardActionListeners(lineupContainerEl, {
        onOpenTileZoom: openTileZoomModal
    });

    if (zoomedBandKey) {
        if (state.viewMode !== "timeline" || window.innerWidth >= 640) {
            closeTileZoomModal();
        } else {
            renderTileZoomModal();
        }
    }
}

export function initLineupEvents() {
    const jumpLeftBtn = document.getElementById("jump-left-btn");
    const jumpRightBtn = document.getElementById("jump-right-btn");
    const closeTileZoomBtn = document.getElementById("close-tile-zoom-btn");
    const tileZoomModalEl = document.getElementById("tile-zoom-modal");

    if (jumpLeftBtn) {
        jumpLeftBtn.addEventListener("click", () => {
            const tracks = Array.from(document.querySelectorAll(".stages-track"));
            if (tracks.length === 0) return;
            const refTrack = tracks[0];
            const cols = Array.from(refTrack.querySelectorAll(".stage-column"));
            const currentLeft = refTrack.scrollLeft;

            let targetLeft = 0;
            for (let i = cols.length - 1; i >= 0; i--) {
                const colOffset = getColumnScrollLeft(refTrack, cols[i]);
                if (colOffset < currentLeft - 10) {
                    targetLeft = colOffset;
                    break;
                }
            }
            syncAllTracksScroll(targetLeft, true);
        });
    }

    if (jumpRightBtn) {
        jumpRightBtn.addEventListener("click", () => {
            const tracks = Array.from(document.querySelectorAll(".stages-track"));
            if (tracks.length === 0) return;
            const refTrack = tracks[0];
            const cols = Array.from(refTrack.querySelectorAll(".stage-column"));
            const currentLeft = refTrack.scrollLeft;
            const maxScroll = refTrack.scrollWidth - refTrack.clientWidth;

            let targetLeft = maxScroll;
            for (let i = 0; i < cols.length; i++) {
                const colOffset = getColumnScrollLeft(refTrack, cols[i]);
                if (colOffset > currentLeft + 10) {
                    targetLeft = Math.min(maxScroll, colOffset);
                    break;
                }
            }
            syncAllTracksScroll(targetLeft, true);
        });
    }

    if (closeTileZoomBtn) closeTileZoomBtn.addEventListener("click", closeTileZoomModal);
    if (tileZoomModalEl) {
        tileZoomModalEl.addEventListener("click", (e) => {
            if (e.target === tileZoomModalEl) closeTileZoomModal();
        });
    }

    window.addEventListener("resize", () => {
        updateJumpBarState(true);
        if (zoomedBandKey && window.innerWidth >= 640) closeTileZoomModal();
    }, { passive: true });
}

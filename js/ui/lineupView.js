import { TIMELINE_PX_PER_MIN } from "../config/uiConstants.js";
import { getLineup, getDays, getStageOrder, getStage } from "../state/edition.js";
import { state } from "../state/store.js";
import { filterLineupBands } from "./filters.js";
import { renderBandCardHtml, bindCardActionListeners } from "./bandCard.js";
import { renderProgramme, refreshProgrammeLive } from "./programme.js";
import { escapeHtml, getBandKey, getUserDocId } from "../utils/helpers.js";
import { parseFestivalTimeToMinutes, formatMinutesLabel, getDayConflicts, getConcertSpan, currentTime } from "../utils/time.js";
import { weatherBadgeHtml } from "../services/weather.js";

let zoomedBandKey = null;
let isSyncingTracks = false;
let activeTouchTrack = null;
let syncUnlockTimer = null;
let scrolledToNow = false;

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

// Ligne « maintenant » de la Timeline : visible sur la seule journée en cours.
function refreshNowLines() {
    const now = currentTime();
    document.querySelectorAll(".timeline-now").forEach(line => {
        const min = (now - Number(line.dataset.midnight)) / 60000;
        const visible = min >= Number(line.dataset.startMin) && min <= Number(line.dataset.endMin);
        line.classList.toggle("hidden", !visible);
        if (!visible) return;
        line.style.top = `${(min - Number(line.dataset.startMin)) * TIMELINE_PX_PER_MIN}px`;
        const label = line.querySelector(".timeline-now-label");
        if (label) label.textContent = formatMinutesLabel(Math.floor(min));
    });
}

// Au premier affichage de la Timeline pendant le festival, on descend jusqu'à l'heure courante.
function scrollToNowOnce() {
    if (scrolledToNow) return;
    const line = document.querySelector(".timeline-ruler .timeline-now:not(.hidden)");
    if (!line || !line.offsetParent) return;
    scrolledToNow = true;
    line.scrollIntoView({ block: "center" });
}

function shouldKeepZoomModalOpen() {
    return state.viewMode === "compact" || state.viewMode === "programme" || (state.viewMode === "timeline" && window.innerWidth < 640);
}

function renderCompactDaySection(dayName, dayBands, visibleStages, myUserObj) {
    const stagesToShow = visibleStages.filter(stageName => dayBands.some(b => b.stage === stageName));
    if (stagesToShow.length === 0) return "";

    const timed = dayBands
        .map(b => ({ s: parseFestivalTimeToMinutes(b.start), e: parseFestivalTimeToMinutes(b.end) }))
        .filter(t => t.s !== null && t.e !== null);

    const rawMin = timed.length > 0 ? Math.min(...timed.map(t => t.s)) : 16 * 60;
    const rawMax = timed.length > 0 ? Math.max(...timed.map(t => t.e)) : 26 * 60;
    let minStart = Math.floor(rawMin / 30) * 30;
    let maxEnd = Math.ceil(rawMax / 30) * 30;
    if (maxEnd - minStart < 120) maxEnd = minStart + 120;

    const totalSpanMin = maxEnd - minStart;
    const gridHeight = window.innerWidth < 640 ? 820 : 840;
    const pxPerMin = gridHeight / totalSpanMin;
    const axisWidth = window.innerWidth < 640 ? 28 : 34;
    const colsTemplate = `${axisWidth}px repeat(${stagesToShow.length}, minmax(0, 1fr))`;

    let axisLabelsHtml = "";
    let gridLinesHtml = "";
    for (let t = Math.ceil(minStart / 30) * 30; t <= maxEnd; t += 30) {
        const topPx = (t - minStart) * pxPerMin;
        const isFullHour = t % 60 === 0;
        gridLinesHtml += `<div class="compact-grid-line ${isFullHour ? "is-hour" : ""}" style="top:${topPx.toFixed(1)}px"></div>`;
        if (isFullHour && topPx <= gridHeight - 8) {
            axisLabelsHtml += `<div class="compact-hour-label" style="top:${Math.max(6, topPx).toFixed(1)}px">${formatMinutesLabel(t)}</div>`;
        }
    }

    const stageHeadersHtml = stagesToShow.map(stageName => {
        const cfg = getStage(stageName);
        const label = stagesToShow.length >= 4 && window.innerWidth < 640 ? cfg.shortName : stageName;
        return `<div class="compact-stage-header ${cfg.theme}" title="${escapeHtml(stageName)}">${escapeHtml(label)}</div>`;
    }).join("");

    const stageColsHtml = stagesToShow.map(stageName => {
        const cfg = getStage(stageName);
        const stageBands = dayBands
            .filter(b => b.stage === stageName)
            .sort((a, b) => (parseFestivalTimeToMinutes(a.start) ?? 0) - (parseFestivalTimeToMinutes(b.start) ?? 0));

        const tilesHtml = stageBands.map((item, idx) => {
            const bKey = getBandKey(item);
            const sMin = parseFestivalTimeToMinutes(item.start);
            const eMin = parseFestivalTimeToMinutes(item.end);
            const topPx = sMin !== null ? (sMin - minStart) * pxPerMin : idx * 36;
            const rawH = (sMin !== null && eMin !== null) ? (eMin - sMin) * pxPerMin : 34;
            const heightPx = Math.max(28, rawH - 1.5);

            const myRating = myUserObj?.ratings?.[bKey] || 0;
            const myHeart = myUserObj?.hearts?.[bKey] || "";
            const isInMyRo = Boolean(myUserObj?.runningOrder?.[bKey]);
            const isHiddenByMe = Boolean(myUserObj?.hiddenBands?.[bKey]);

            const heartNum = myHeart === "red" ? "1" : myHeart === "pink" ? "2" : myHeart === "gray" ? "3" : "";
            const heartHtml = heartNum
                ? `<span class="compact-mark-heart--${myHeart}">♥${heartNum}</span>`
                : "";
            const starHtml = myRating > 0
                ? `<span class="compact-mark-star">${myRating}★</span>`
                : "";
            const marksHtml = [heartHtml, starHtml].filter(Boolean).join("");

            const stateClasses = [
                cfg.theme,
                isHiddenByMe ? "is-trashed" : "",
                item.cancelled ? "is-cancelled" : "",
                !isHiddenByMe && item.headliner && !item.cancelled ? "is-headliner" : "",
                !isHiddenByMe && isInMyRo ? "is-in-ro" : ""
            ].filter(Boolean).join(" ");

            return `
                <button
                    type="button"
                    data-zoom-band="${bKey}"
                    class="compact-band-tile ${stateClasses}"
                    style="top:${topPx.toFixed(1)}px;height:${heightPx.toFixed(1)}px"
                    title="${escapeHtml(item.band)} (${escapeHtml(item.start || "")}–${escapeHtml(item.end || "")})${item.cancelled ? " • Annulé" : ""}"
                >
                    <span class="compact-band-name">${escapeHtml(item.band)}</span>
                    ${marksHtml ? `<span class="compact-band-foot">${marksHtml}</span>` : ""}
                </button>
            `;
        }).join("");

        return `
            <div class="compact-stage-col" style="height:${gridHeight}px">
                ${gridLinesHtml}
                ${tilesHtml}
            </div>
        `;
    }).join("");

    return `
        <section class="stage-day-section">
            <div class="day-section-header">
                <h2 class="font-metal day-section-title">
                    <span class="day-section-accent"></span>
                    ${escapeHtml(dayName)}
                </h2>
                ${weatherBadgeHtml(dayName)}
                <span class="day-section-count">
                    ${dayBands.length} groupe${dayBands.length > 1 ? "s" : ""}
                </span>
            </div>

            <div class="compact-grid-shell">
                <div class="compact-grid-header" style="grid-template-columns:${colsTemplate}">
                    <div class="compact-axis-corner">H</div>
                    ${stageHeadersHtml}
                </div>
                <div class="compact-grid-body" style="grid-template-columns:${colsTemplate}">
                    <div class="compact-axis-col" style="height:${gridHeight}px">
                        ${gridLinesHtml}
                        ${axisLabelsHtml}
                    </div>
                    ${stageColsHtml}
                </div>
            </div>
        </section>
    `;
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
    const isTrashView = state.showHiddenOnly;

    if (trashBannerEl) {
        trashBannerEl.classList.toggle("hidden", !isTrashView);
    }

    const filtered = filterLineupBands();

    if (visibleCountEl) visibleCountEl.textContent = filtered.length;
    const mobileFilterRatioEl = document.getElementById("mobile-filter-ratio");
    if (mobileFilterRatioEl) mobileFilterRatioEl.textContent = `${filtered.length}/${getLineup().length}`;
    if (applyMobileFiltersBtn) {
        applyMobileFiltersBtn.textContent = `Voir les ${filtered.length} groupe${filtered.length > 1 ? "s" : ""}`;
    }

    const activeFilterCount =
        state.selectedDays.size +
        state.selectedStages.size +
        state.selectedStyles.size +
        state.roFilters.size +
        (state.showHiddenOnly ? 1 : 0) +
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

    if (state.viewMode === "programme") {
        if (emptyStateEl) emptyStateEl.classList.add("hidden");
        if (stageJumpBarEl) stageJumpBarEl.classList.add("hidden");
        lineupContainerEl.classList.remove("hidden");
        const count = renderProgramme(lineupContainerEl, { onOpenBand: openTileZoomModal });
        if (visibleCountEl) visibleCountEl.textContent = count;
        if (mobileFilterRatioEl) mobileFilterRatioEl.textContent = `${count}/${getLineup().length}`;
        if (applyMobileFiltersBtn) applyMobileFiltersBtn.textContent = "Voir mon programme";
        if (zoomedBandKey) renderTileZoomModal();
        return;
    }

    if (filtered.length === 0) {
        lineupContainerEl.innerHTML = "";
        lineupContainerEl.classList.add("hidden");
        if (stageJumpBarEl) stageJumpBarEl.classList.add("hidden");
        if (emptyStateEl) emptyStateEl.classList.remove("hidden");

        if (emptyTitleEl && emptyDescEl) {
            if (isTrashView) {
                emptyTitleEl.textContent = "Aucun groupe masqué";
                emptyDescEl.textContent = "Clique sur l'œil barré d'une carte pour masquer un groupe.";
            } else if (activeFilterCount > 0) {
                emptyTitleEl.textContent = "Aucun groupe ne correspond à ces filtres";
                emptyDescEl.textContent = "Les filtres se cumulent : décoche-en un ou réinitialise-les.";
            } else {
                emptyTitleEl.textContent = "Aucun groupe ne correspond à ta recherche";
                emptyDescEl.textContent = "Essaie un autre mot-clé, un autre style musical ou réinitialise les filtres actifs.";
            }
        }

        if (zoomedBandKey) {
            if (!shouldKeepZoomModalOpen()) {
                closeTileZoomModal();
            } else {
                renderTileZoomModal();
            }
        }
        return;
    }

    const isCompact = state.viewMode === "compact";
    if (emptyStateEl) emptyStateEl.classList.add("hidden");
    lineupContainerEl.classList.remove("hidden");
    if (stageJumpBarEl) stageJumpBarEl.classList.toggle("hidden", isCompact);

    const lineup = getLineup();
    // Les jours sans groupe filtré sont ignorés par la boucle ci-dessous.
    const daysToRender = getDays();

    const visibleStages = getStageOrder().filter(stageName =>
        filtered.some(item => item.stage === stageName)
    );

    let htmlOutput = "";

    daysToRender.forEach(dayName => {
        const dayBands = filtered.filter(b => b.day === dayName);
        if (dayBands.length === 0) return;

        const myRoClashes = getDayConflicts(
            lineup.filter(b => b.day === dayName && myUserObj?.runningOrder?.[getBandKey(b)])
        );

        if (isCompact) {
            htmlOutput += renderCompactDaySection(dayName, dayBands, visibleStages, myUserObj);
            return;
        }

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

        // Minuit de la journée, pour placer la ligne « maintenant ».
        const nowRef = timedDayBands[0];
        const nowLineHtml = (label) => {
            if (!isTimeline || !nowRef) return "";
            const span = getConcertSpan(nowRef);
            return `<div class="timeline-now hidden" data-midnight="${span.startAt - span.s * 60000}" data-start-min="${dayStartMin}" data-end-min="${dayEndMin}">${label ? `<span class="timeline-now-label"></span>` : ""}</div>`;
        };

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
                ? `<div class="timeline-stage-body" style="height:${timelineHeight}px;background-image:repeating-linear-gradient(to bottom, rgba(63,63,70,0.55) 0, rgba(63,63,70,0.55) 1px, transparent 1px, transparent ${60 * TIMELINE_PX_PER_MIN}px)">${cardsHtml}${nowLineHtml(false)}</div>`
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
                    ${nowLineHtml(true)}
                </div>
            </div>` : "";

        htmlOutput += `
            <section class="stage-day-section">
                <div class="day-section-header">
                    <h2 class="font-metal day-section-title">
                        <span class="day-section-accent"></span>
                        ${escapeHtml(dayName)}
                    </h2>
                    ${weatherBadgeHtml(dayName)}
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

    if (isCompact) {
        lineupContainerEl.querySelectorAll(".compact-band-tile[data-zoom-band]").forEach(tile => {
            tile.addEventListener("click", () => {
                openTileZoomModal(tile.getAttribute("data-zoom-band"));
            });
        });
    } else {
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
            scrollToNowOnce();
        });
        refreshNowLines();

        bindCardActionListeners(lineupContainerEl, {
            onOpenTileZoom: openTileZoomModal
        });
    }

    if (zoomedBandKey) {
        if (!shouldKeepZoomModalOpen()) {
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

    setInterval(() => {
        if (state.viewMode === "programme") refreshProgrammeLive({ onOpenBand: openTileZoomModal });
        if (state.viewMode === "timeline") refreshNowLines();
    }, 30000);

    if (closeTileZoomBtn) closeTileZoomBtn.addEventListener("click", closeTileZoomModal);
    if (tileZoomModalEl) {
        tileZoomModalEl.addEventListener("click", (e) => {
            if (e.target === tileZoomModalEl) closeTileZoomModal();
        });
    }

    window.addEventListener("resize", () => {
        updateJumpBarState(true);
        if (zoomedBandKey && !shouldKeepZoomModalOpen()) closeTileZoomModal();
    }, { passive: true });
}

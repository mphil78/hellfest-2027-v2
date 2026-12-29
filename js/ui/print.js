import { HEART_STAMPS } from "../config/uiConstants.js";
import {
    getEditionConfig,
    getEditionTitle,
    getDays,
    getStageOrder,
    getStage,
    getStagePrintColors
} from "../state/edition.js";
import { state, printState } from "../state/store.js";
import { activeDays, filterLineupBands } from "./filters.js";
import { openTileZoomModal } from "./lineupView.js";
import { isNouvelle, openSheet } from "./nouvelle.js";
import { ME, getChosen, isRoOn } from "./nouvellePersonnes.js";
import { syncPrintPanel } from "./nouvelleFenetres.js";
import { currentPage, openPage } from "./nouvellePages.js";
import { escapeHtml, getBandKey, getUserDocId } from "../utils/helpers.js";
import { parseFestivalTimeToMinutes, formatMinutesLabel, getDayConflicts } from "../utils/time.js";

export function isPrintModalOpen() {
    const printModalEl = document.getElementById("print-modal");
    return Boolean(printModalEl && !printModalEl.classList.contains("hidden"));
}

// Aperçu visible : dans sa fenêtre (interface actuelle) ou dans la page « Imprimer ».
export const isPrintOpen = () => isPrintModalOpen() || currentPage() === "impression";

const crewChoiceLabel = () => isNouvelle() ? "Choix des amis" : "Choix de la bande";

function getPrintScopeLabel() {
    const userSuffix = state.currentUser ? ` (${state.currentUser})` : "";
    if (printState.scope === "my-ro") return `Running Order${userSuffix}`;
    if (printState.scope === "group-ro") return crewChoiceLabel();
    if (printState.scope === "all") return "Line-up complet";

    const parts = [];
    if (state.showHiddenOnly) return `Groupes masqués${userSuffix}`;
    if (isRoOn()) parts.push(`Running Order (${getChosen().map(({ id, nickname }) => id === ME ? state.currentUser : nickname).join(", ")})`);
    if (state.roFilters.has("my-ro")) parts.push(`Running Order${userSuffix}`);
    if (state.roFilters.has("group-ro")) parts.push(crewChoiceLabel());
    if (state.roFilters.has("seen")) parts.push(`Concerts vus${userSuffix}`);
    if (state.roFilters.has("unrated")) parts.push("Pas encore notés");

    if (state.ratingFilters.size > 0) {
        const stars = Array.from(state.ratingFilters).sort((a, b) => a - b).map(s => `${s}★`).join("/");
        parts.push(`Notes ${stars}`);
    }
    if (state.heartFilters.size > 0) {
        const hearts = Array.from(state.heartFilters).map(c => HEART_STAMPS[c] ? `♥ ${c}` : c).join("/");
        parts.push(hearts);
    }
    if (state.selectedStages.size > 0) {
        parts.push(`${state.selectedStages.size} scène${state.selectedStages.size > 1 ? "s" : ""}`);
    }
    if (state.selectedStyles.size > 0) {
        parts.push(`${state.selectedStyles.size} style${state.selectedStyles.size > 1 ? "s" : ""}`);
    }
    if (state.searchQuery.trim()) {
        parts.push(`"${state.searchQuery.trim()}"`);
    }
    return parts.join(" • ") || "Line-up complet";
}

function getPrintConfigAndBands() {
    let days = getDays();
    if (printState.dayOverride === "active") {
        const chosen = activeDays();
        if (chosen.size > 0) days = days.filter(day => chosen.has(day));
    } else if (printState.dayOverride !== "Tous") {
        days = [printState.dayOverride];
    }
    const selectedDays = new Set(days);

    let filtered;
    if (printState.scope === "active") {
        filtered = filterLineupBands({ selectedDays });
    } else {
        filtered = filterLineupBands({
            people: [],
            selectedDays,
            selectedStages: new Set(),
            selectedStyles: new Set(),
            roFilters: new Set(printState.scope === "all" ? [] : [printState.scope]),
            showHiddenOnly: false,
            ratingFilters: new Set(),
            heartFilters: new Set(),
            showTrashInline: false,
            searchQuery: ""
        });
    }

    // La vue « Masqués » ignore les jours : on les réapplique pour l'impression.
    return { days, filtered: filtered.filter(item => selectedDays.has(item.day)) };
}

const PRINT_SCOPE_OPTIONS = [
    { value: "active", label: "Filtres actifs" },
    { value: "my-ro", label: "🔥 Mon RO" },
    { value: "group-ro", label: "👥 Bande" },
    { value: "all", label: "Tout" }
];

const PRINT_LAYOUT_OPTIONS = [
    { value: "grid-portrait", label: "📱 Grille" },
    { value: "chrono", label: "📋 Liste" }
];

export function getPrintDayOptions() {
    const days = getDays();
    return [
        { value: "active", label: "Jour : Selon filtres" },
        { value: "Tous", label: "Tous les jours (1/page)" },
        ...days.map(day => ({ value: day, label: day }))
    ];
}

export function populatePrintDaySelect() {
    const days = getDays();
    if (printState.dayOverride !== "active" && printState.dayOverride !== "Tous" && !days.includes(printState.dayOverride)) {
        printState.dayOverride = "active";
    }
    const dayLabelEl = document.getElementById("print-day-btn-label");
    if (dayLabelEl) {
        const match = getPrintDayOptions().find(opt => opt.value === printState.dayOverride);
        dayLabelEl.textContent = match ? match.label : "Jour : Selon filtres";
    }
}

function renderPrintHeartStampHtml(heartColor, mode = "grid", isDense = false, blockHeight = 40) {
    if (!printState.showHearts || !heartColor || !HEART_STAMPS[heartColor]) return "";
    const hCfg = HEART_STAMPS[heartColor];
    const rankNum = heartColor === "red" ? "1" : heartColor === "pink" ? "2" : "3";
    const color = printState.useColors ? hCfg.printColor : "#111827";
    const stampOpacity = printState.useColors ? "0.34" : "0.22";

    if (mode === "chrono") {
        return `<span title="${escapeHtml(hCfg.label)}" style="position:absolute;left:58%;top:50%;transform:translate(-50%,-50%) rotate(-10deg);padding:1px 8px;border:2px solid ${color};box-shadow:inset 0 0 0 1px ${color};border-radius:4px;background:transparent;color:${color};opacity:${stampOpacity};font-size:13px;font-weight:900;letter-spacing:0.06em;line-height:1.15;text-transform:uppercase;white-space:nowrap;pointer-events:none;z-index:1;">♥ CHOIX ${rankNum}</span>`;
    }

    const fontSize = blockHeight >= 48 && !isDense ? "15px" : blockHeight >= 28 ? "12.5px" : "9.5px";
    const pad = blockHeight >= 28 ? "1px 6px" : "0px 4px";
    const label = blockHeight >= 46 && !isDense ? `♥ CHOIX ${rankNum}` : `♥ ${rankNum}`;
    return `<span title="${escapeHtml(hCfg.label)}" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(-12deg);padding:${pad};border:2px solid ${color};box-shadow:inset 0 0 0 1px ${color};border-radius:4px;background:transparent;color:${color};opacity:${stampOpacity};font-size:${fontSize};font-weight:900;letter-spacing:0.05em;line-height:1.1;text-transform:uppercase;white-space:nowrap;pointer-events:none;z-index:1;">${label}</span>`;
}

function renderPrintGridPage(dayName, dayBands, allVisibleStages, conflictsMap, myUserObj, allUsersList) {
    const stageOrder = getStageOrder();
    const stagesToShow = printState.hideEmptyStages
        ? stageOrder.filter(s => dayBands.some(b => b.stage === s))
        : allVisibleStages;

    const timedBands = dayBands
        .map(b => ({ s: parseFestivalTimeToMinutes(b.start), e: parseFestivalTimeToMinutes(b.end) }))
        .filter(t => t.s !== null && t.e !== null);

    const rawMin = timedBands.length > 0 ? Math.min(...timedBands.map(t => t.s)) : 16 * 60;
    const rawMax = timedBands.length > 0 ? Math.max(...timedBands.map(t => t.e)) : 26 * 60;

    let minStart = Math.floor(rawMin / 30) * 30;
    let maxEnd = Math.ceil(rawMax / 30) * 30;
    if (maxEnd - minStart < 120) {
        maxEnd = minStart + 120;
    }

    const totalSpanMin = maxEnd - minStart;
    const GRID_HEIGHT = 860;
    const pxPerMin = GRID_HEIGHT / totalSpanMin;
    const axisWidth = 31;
    const isDenseCols = stagesToShow.length >= 8;

    let axisLabelsHtml = "";
    let gridLinesHtml = "";
    for (let t = Math.ceil(minStart / 30) * 30; t <= maxEnd; t += 30) {
        const topPx = (t - minStart) * pxPerMin;
        const isFullHour = t % 60 === 0;
        gridLinesHtml += `<div style="position:absolute;left:0;right:0;top:${topPx}px;border-top:${isFullHour ? "1px solid #d4d4d8" : "1px dashed #ececef"};pointer-events:none;"></div>`;
        if (isFullHour && topPx <= GRID_HEIGHT - 8) {
            axisLabelsHtml += `<div style="position:absolute;left:0;right:2px;top:${Math.max(0, topPx - 6)}px;text-align:right;font-size:8px;font-weight:700;color:#52525b;font-variant-numeric:tabular-nums;">${formatMinutesLabel(t)}</div>`;
        }
    }

    const colsTemplate = `${axisWidth}px repeat(${Math.max(1, stagesToShow.length)}, minmax(0, 1fr))`;

    const stageHeadersHtml = stagesToShow.map(stageName => {
        const pColor = getStagePrintColors(stageName);
        const borderTop = printState.useColors ? `3px solid ${pColor.accent}` : "3px solid #18181b";
        const bg = printState.useColors ? pColor.badgeBg : "#f4f4f5";
        const txt = printState.useColors ? pColor.badgeText : "#111827";
        const count = dayBands.filter(b => b.stage === stageName).length;
        const headerLabel = isDenseCols
            ? getStage(stageName).shortName
            : `${stageName} (${count})`;
        return `
            <div style="border-top:${borderTop};border-left:1px solid #d4d4d8;background:${bg};color:${txt};padding:3px 2px;text-align:center;font-size:${isDenseCols ? "7.5px" : "8.5px"};font-weight:800;letter-spacing:0.02em;text-transform:uppercase;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;">
                ${escapeHtml(headerLabel)}
            </div>
        `;
    }).join("");

    const stageColumnsHtml = stagesToShow.map(stageName => {
        const stageBands = dayBands
            .filter(b => b.stage === stageName)
            .sort((a, b) => (parseFestivalTimeToMinutes(a.start) ?? 0) - (parseFestivalTimeToMinutes(b.start) ?? 0));

        const pColor = getStagePrintColors(stageName);

        const blocksHtml = stageBands.map((item, idx) => {
            const bKey = getBandKey(item);
            const sMin = parseFestivalTimeToMinutes(item.start);
            const eMin = parseFestivalTimeToMinutes(item.end);
            const topPx = sMin !== null ? (sMin - minStart) * pxPerMin : idx * 36;
            const rawH = (sMin !== null && eMin !== null) ? (eMin - sMin) * pxPerMin : 34;
            const heightPx = Math.max(18, rawH - 1.5);

            const myRating = myUserObj?.ratings?.[bKey] || 0;
            const myHeart = myUserObj?.hearts?.[bKey] || "";
            const isSeenByMe = Boolean(myUserObj?.seen?.[bKey]);
            const isInMyRo = Boolean(myUserObj?.runningOrder?.[bKey]);
            const roFans = allUsersList.filter(u => Boolean(u.runningOrder?.[bKey])).map(u => u.nickname);
            const conflicts = conflictsMap.get(bKey) || [];
            const hasConflict = conflicts.length > 0;

            const bg = printState.useColors
                ? (isInMyRo || item.headliner ? pColor.bg : "#ffffff")
                : (item.headliner || isInMyRo ? "#f4f4f5" : "#ffffff");
            const leftBorder = printState.useColors ? `3px solid ${pColor.accent}` : "3px solid #18181b";
            const outline = hasConflict
                ? "1px dashed #d97706"
                : isInMyRo
                    ? `1px solid ${printState.useColors ? pColor.accent : "#18181b"}`
                    : "1px solid #d4d4d8";

            const heartStampHtml = renderPrintHeartStampHtml(myHeart, "grid", isDenseCols, heightPx);
            const starsText = printState.showRatings && myRating > 0 ? `${myRating}★` : "";
            const seenBadge = isSeenByMe ? `<span style="color:${printState.useColors ? "#059669" : "#111827"};font-weight:900;">✓</span>` : "";
            const conflictIcon = hasConflict ? `<span title="Conflit avec : ${escapeHtml(conflicts.join(", "))}" style="color:${printState.useColors ? "#b45309" : "#000"};font-weight:900;">⚡</span>` : "";
            const timeStr = item.start && item.end ? `${item.start}–${item.end}` : "";
            const compactMode = heightPx < 28;
            const showCrewLine = printState.showCrew && roFans.length > 0 && heightPx >= 33;
            const showStyleLine = printState.showStyles && heightPx >= 28;

            const blockPad = isDenseCols ? "1.5px 2px" : "2px 3px";
            const titleSize = isDenseCols ? "8px" : heightPx >= 32 ? "9.5px" : "8.5px";

            return `
                <div data-band-key="${bKey}" style="position:absolute;left:0px;right:0px;top:${topPx.toFixed(1)}px;height:${heightPx.toFixed(1)}px;background:${bg};border:${outline};border-left:${leftBorder};border-radius:0px;padding:${blockPad};overflow:hidden;box-sizing:border-box;display:flex;flex-direction:column;justify-content:flex-start;line-height:1.12;">
                    ${heartStampHtml}
                    <div style="position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:2px;min-width:0;">
                        <span style="font-size:${titleSize};font-weight:${item.headliner || isInMyRo ? "800" : "700"};color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;${item.cancelled ? "text-decoration:line-through;" : ""}">${escapeHtml(item.band)}${item.cancelled ? " (annulé)" : ""}</span>
                        <span style="display:inline-flex;align-items:center;gap:2px;font-size:${isDenseCols ? "7px" : "8px"};font-weight:700;color:#52525b;white-space:nowrap;flex-shrink:0;">${seenBadge}${conflictIcon}${starsText}</span>
                    </div>
                    ${!compactMode && timeStr ? `<div style="position:relative;z-index:2;font-size:${isDenseCols ? "7px" : "8px"};font-weight:600;color:#3f3f46;font-variant-numeric:tabular-nums;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(timeStr)}${printState.showCrew && roFans.length > 0 && !showCrewLine ? ` • ${escapeHtml(roFans.join(", "))}` : ""}</div>` : ""}
                    ${compactMode && timeStr ? `<div style="position:relative;z-index:2;font-size:7px;font-weight:600;color:#52525b;font-variant-numeric:tabular-nums;white-space:nowrap;">${escapeHtml(timeStr)}</div>` : ""}
                    ${showCrewLine ? `<div style="position:relative;z-index:2;font-size:${isDenseCols ? "6.8px" : "7.5px"};font-weight:600;color:#4b5563;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px;">👥 ${escapeHtml(roFans.join(", "))}</div>` : ""}
                    ${showStyleLine ? `<div style="position:relative;z-index:2;font-size:6.5px;color:#6b7280;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(item.style)}</div>` : ""}
                </div>
            `;
        }).join("");

        return `
            <div style="position:relative;height:${GRID_HEIGHT}px;border-left:1px solid #d4d4d8;overflow:hidden;">
                ${gridLinesHtml}
                ${blocksHtml}
            </div>
        `;
    }).join("");

    const conflictCount = Math.floor(
        Array.from(conflictsMap.values()).reduce((sum, arr) => sum + arr.length, 0) / 2
    );
    const scopeLabel = getPrintScopeLabel();

    const editionTitleUpper = getEditionTitle().toUpperCase();
    const officialLabel = getEditionConfig()?.links?.officialLabel || getEditionTitle();

    return `
        <section class="print-page print-page-portrait-grid">
            <div style="display:flex;align-items:flex-end;justify-content:space-between;border-bottom:2px solid #18181b;padding-bottom:4px;margin-bottom:5px;gap:8px;">
                <div>
                    <div style="font-size:13.5px;font-weight:900;letter-spacing:0.04em;text-transform:uppercase;color:#111827;line-height:1.1;">
                        ${escapeHtml(editionTitleUpper)} — ${escapeHtml(dayName)}
                    </div>
                    <div style="font-size:9px;color:#52525b;margin-top:2px;font-weight:600;">
                        ${escapeHtml(scopeLabel)} • ${dayBands.length} gr. • ${stagesToShow.length} sc.${conflictCount > 0 ? ` • <span style="color:${printState.useColors ? "#b45309" : "#111827"};font-weight:800;">⚡ ${conflictCount} conflit${conflictCount > 1 ? "s" : ""}</span>` : ""}
                    </div>
                </div>
                <div style="text-align:right;font-size:8px;color:#71717a;font-weight:600;">
                    Grille Portrait collée (${formatMinutesLabel(minStart)} → ${formatMinutesLabel(maxEnd)})<br>
                    ${getEditionConfig()?.scheduleEstimated ? "Horaires simulés (non officiels)" : "Programme personnel"}
                </div>
            </div>

            <div style="border:1px solid #d4d4d8;border-radius:4px;overflow:hidden;">
                <div style="display:grid;grid-template-columns:${colsTemplate};border-bottom:1px solid #a1a1aa;background:#f4f4f5;">
                    <div style="padding:3px 2px;font-size:7.5px;font-weight:800;color:#52525b;text-align:right;display:flex;align-items:center;justify-content:flex-end;">H</div>
                    ${stageHeadersHtml}
                </div>
                <div style="display:grid;grid-template-columns:${colsTemplate};position:relative;background:#ffffff;">
                    <div style="position:relative;height:${GRID_HEIGHT}px;background:#fafafa;">
                        ${gridLinesHtml}
                        ${axisLabelsHtml}
                    </div>
                    ${stageColumnsHtml}
                </div>
            </div>

            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px;font-size:7.5px;color:#71717a;">
                <span>${conflictCount > 0 ? "⚡ Chevauchement détecté • Tampons : ♥ 1 (Rouge) / ♥ 2 (Rose) / ♥ 3 (Gris)" : "Tampons : ♥ 1 (Rouge) / ♥ 2 (Rose) / ♥ 3 (Gris)"}</span>
                <span>${escapeHtml(officialLabel)} • Programme personnel</span>
            </div>
        </section>
    `;
}

function renderPrintChronoPage(dayName, dayBands, conflictsMap, myUserObj, allUsersList) {
    const stageOrder = getStageOrder();
    const sorted = [...dayBands].sort((a, b) => {
        const sa = parseFestivalTimeToMinutes(a.start) ?? 0;
        const sb = parseFestivalTimeToMinutes(b.start) ?? 0;
        if (sa !== sb) return sa - sb;
        return stageOrder.indexOf(a.stage) - stageOrder.indexOf(b.stage);
    });

    const conflictCount = Math.floor(
        Array.from(conflictsMap.values()).reduce((sum, arr) => sum + arr.length, 0) / 2
    );
    const scopeLabel = getPrintScopeLabel();
    const useTwoCols = sorted.length > 14;

    const rowsHtml = sorted.map(item => {
        const bKey = getBandKey(item);
        const pColor = getStagePrintColors(item.stage);
        const myRating = myUserObj?.ratings?.[bKey] || 0;
        const myHeart = myUserObj?.hearts?.[bKey] || "";
        const isSeenByMe = Boolean(myUserObj?.seen?.[bKey]);
        const myComment = (myUserObj?.comments?.[bKey] || "").trim();
        const roFans = allUsersList.filter(u => Boolean(u.runningOrder?.[bKey])).map(u => u.nickname);
        const conflicts = conflictsMap.get(bKey) || [];
        const hasConflict = conflicts.length > 0;

        const borderLeft = printState.useColors ? `3px solid ${pColor.accent}` : "3px solid #18181b";
        const stageBadgeStyle = printState.useColors
            ? `background:${pColor.badgeBg};color:${pColor.badgeText};border:1px solid ${pColor.accent}40;`
            : "background:#f4f4f5;color:#111827;border:1px solid #d4d4d8;";
        const heartStampHtml = renderPrintHeartStampHtml(myHeart, "chrono");

        return `
            <div data-band-key="${bKey}" style="position:relative;overflow:hidden;break-inside:avoid;border:1px solid ${hasConflict ? "#f59e0b" : "#e4e4e7"};border-left:${borderLeft};border-radius:4px;padding:5px 7px;background:${hasConflict && printState.useColors ? "#fffbeb" : "#ffffff"};margin-bottom:4px;">
                ${heartStampHtml}
                <div style="position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:6px;">
                    <div style="display:flex;align-items:center;gap:6px;min-width:0;">
                        <span style="font-size:10px;font-weight:800;color:#111827;font-variant-numeric:tabular-nums;white-space:nowrap;">${escapeHtml(item.start || "--:--")}–${escapeHtml(item.end || "--:--")}</span>
                        <span style="${stageBadgeStyle}font-size:8px;font-weight:800;padding:1px 5px;border-radius:3px;text-transform:uppercase;white-space:nowrap;">${escapeHtml(item.stage)}</span>
                        <span style="font-size:11px;font-weight:800;color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;${item.cancelled ? "text-decoration:line-through;" : ""}">${escapeHtml(item.band)}${item.cancelled ? " (annulé)" : ""}</span>
                    </div>
                    <div style="display:flex;align-items:center;gap:4px;flex-shrink:0;font-size:9px;font-weight:700;color:#52525b;">
                        ${isSeenByMe ? `<span style="color:${printState.useColors ? "#059669" : "#111827"};font-weight:800;">✓ Vu</span>` : ""}
                        ${printState.showRatings && myRating > 0 ? `<span>${myRating}★</span>` : ""}
                    </div>
                </div>
                <div style="position:relative;z-index:2;display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:2px;font-size:8.5px;color:#52525b;">
                    ${printState.showStyles ? `<span>${escapeHtml(item.style)}</span>` : ""}
                    ${printState.showCrew && roFans.length > 0 ? `<span style="font-weight:600;color:#27272a;">• 👥 ${escapeHtml(roFans.join(", "))}</span>` : ""}
                    ${hasConflict ? `<span style="font-weight:700;color:${printState.useColors ? "#b45309" : "#111827"};">• ⚡ Chevauche ${escapeHtml(conflicts.join(", "))}</span>` : ""}
                </div>
                ${myComment ? `<div style="position:relative;z-index:2;margin-top:2px;font-size:8.5px;font-style:italic;color:#3f3f46;">💬 ${escapeHtml(myComment)}</div>` : ""}
            </div>
        `;
    }).join("");

    const editionTitleUpper = getEditionTitle().toUpperCase();

    return `
        <section class="print-page print-page-portrait">
            <div style="display:flex;align-items:flex-end;justify-content:space-between;border-bottom:2px solid #18181b;padding-bottom:6px;margin-bottom:8px;gap:12px;">
                <div>
                    <div style="font-size:16px;font-weight:900;letter-spacing:0.04em;text-transform:uppercase;color:#111827;line-height:1.1;">
                        ${escapeHtml(editionTitleUpper)} — ${escapeHtml(dayName)}
                    </div>
                    <div style="font-size:10px;color:#52525b;margin-top:2px;font-weight:600;">
                        ${escapeHtml(scopeLabel)} • ${sorted.length} groupe${sorted.length > 1 ? "s" : ""}${conflictCount > 0 ? ` • ⚡ ${conflictCount} conflit${conflictCount > 1 ? "s" : ""}` : ""}
                    </div>
                </div>
                <div style="text-align:right;font-size:8.5px;color:#71717a;font-weight:600;">
                    Planning chronologique<br>
                    ${getEditionConfig()?.scheduleEstimated ? "Horaires simulés (non officiels)" : "Programme personnel"}
                </div>
            </div>

            <div style="${useTwoCols ? "column-count:2;column-gap:10px;" : ""}">
                ${rowsHtml}
            </div>
        </section>
    `;
}

function updatePrintOptionsCount() {
    const countEl = document.getElementById("print-options-count");
    if (!countEl) return;
    const count = [
        printState.hideEmptyStages,
        printState.showHearts,
        printState.showRatings,
        printState.showCrew,
        printState.showStyles,
        printState.useColors
    ].filter(Boolean).length;
    countEl.textContent = String(count);
}

function buildPrintPagesHtml({ days, filtered, allVisibleStages, myUserObj, allUsersList }) {
    let pagesHtml = "";
    days.forEach(dayName => {
        const dayBands = filtered.filter(b => b.day === dayName);
        if (dayBands.length === 0) return;
        const conflictsMap = getDayConflicts(dayBands);

        if (printState.layout === "chrono") {
            pagesHtml += renderPrintChronoPage(dayName, dayBands, conflictsMap, myUserObj, allUsersList);
        } else {
            pagesHtml += renderPrintGridPage(dayName, dayBands, allVisibleStages, conflictsMap, myUserObj, allUsersList);
        }
    });
    return pagesHtml;
}

export function renderPrintOutput() {
    const dynamicPrintPageStyleEl = document.getElementById("dynamic-print-page-style");
    const printScopeLabelEl = document.getElementById("print-scope-btn-label");
    const printDayLabelEl = document.getElementById("print-day-btn-label");
    const printLayoutLabelEl = document.getElementById("print-layout-btn-label");
    const printSummaryBadgeEl = document.getElementById("print-summary-badge");
    const printPreviewAreaEl = document.getElementById("print-preview-area");
    const printRootEl = document.getElementById("print-root");
    const confirmPrintBtn = document.getElementById("confirm-print-btn");

    const { days, filtered } = getPrintConfigAndBands();
    const myDocId = state.currentUser ? getUserDocId(state.currentUser) : null;
    const myUserObj = myDocId ? state.allUsersData[myDocId] : null;
    const allUsersList = Object.values(state.allUsersData);

    if (dynamicPrintPageStyleEl) {
        dynamicPrintPageStyleEl.textContent = printState.layout === "grid-portrait"
            ? "@page { size: A4 portrait; margin: 5mm; }"
            : "@page { size: A4 portrait; margin: 9mm; }";
    }

    if (printScopeLabelEl) {
        const match = PRINT_SCOPE_OPTIONS.find(opt => opt.value === printState.scope);
        printScopeLabelEl.textContent = match ? match.label : "Filtres actifs";
    }
    if (printDayLabelEl) {
        const match = getPrintDayOptions().find(opt => opt.value === printState.dayOverride);
        printDayLabelEl.textContent = match ? match.label : "Jour : Selon filtres";
    }
    if (printLayoutLabelEl) {
        const match = PRINT_LAYOUT_OPTIONS.find(opt => opt.value === printState.layout);
        printLayoutLabelEl.textContent = match ? match.label : "📱 Grille";
    }

    updatePrintOptionsCount();

    const printCountEl = document.getElementById("nx-print-count");
    if (printCountEl) printCountEl.textContent = `${filtered.length} groupe${filtered.length > 1 ? "s" : ""}`;
    if (printSummaryBadgeEl) {
        printSummaryBadgeEl.textContent = isNouvelle()
            ? `${filtered.length} groupe${filtered.length > 1 ? "s" : ""}`
            : `${filtered.length} gr.`;
    }

    const allVisibleStages = getStageOrder().filter(s => filtered.some(item => item.stage === s));
    const previewHtml = buildPrintPagesHtml({
        days,
        filtered,
        allVisibleStages,
        myUserObj,
        allUsersList
    });

    if (!previewHtml) {
        const emptyHtml = `
            <div class="print-empty-card">
                <div style="font-size:24px;">🖨️</div>
                <h4 class="print-empty-title">Aucun groupe à imprimer avec ces filtres</h4>
                <p class="print-empty-desc">${isNouvelle() ? "Ajoute des groupes à ton programme ou choisis « Line-up complet » dessous." : "Ajoute des groupes à ton Running Order (+ RO) ou change la source en haut (ex: « Tout » ou « Bande »)."}</p>
            </div>
        `;
        if (printPreviewAreaEl) printPreviewAreaEl.innerHTML = emptyHtml;
        if (printRootEl) printRootEl.innerHTML = "";
        if (confirmPrintBtn) {
            confirmPrintBtn.disabled = true;
            confirmPrintBtn.style.opacity = "0.4";
        }
        syncPrintPanel();
        return;
    }

    if (confirmPrintBtn) {
        confirmPrintBtn.disabled = false;
        confirmPrintBtn.style.opacity = "";
    }
    if (printPreviewAreaEl) printPreviewAreaEl.innerHTML = previewHtml;
    if (printRootEl) printRootEl.innerHTML = previewHtml;
    syncPrintPanel();
}

function openPrintOptionsModal() {
    const modalEl = document.getElementById("print-options-modal");
    const toggleBtn = document.getElementById("print-options-toggle");
    if (modalEl) modalEl.classList.remove("hidden");
    if (toggleBtn) toggleBtn.setAttribute("aria-expanded", "true");
}

function closePrintOptionsModal() {
    const modalEl = document.getElementById("print-options-modal");
    const toggleBtn = document.getElementById("print-options-toggle");
    if (modalEl) modalEl.classList.add("hidden");
    if (toggleBtn) toggleBtn.setAttribute("aria-expanded", "false");
}

function openPrintSelectModal({ title, options, currentValue, onSelect }) {
    const modalEl = document.getElementById("print-select-modal");
    const titleEl = document.getElementById("print-select-modal-title");
    const listEl = document.getElementById("print-select-options-list");
    if (!modalEl || !listEl) return;

    if (titleEl) titleEl.textContent = title;
    listEl.innerHTML = options.map(opt => {
        const isActive = opt.value === currentValue;
        return `
            <button
                type="button"
                data-print-select-val="${escapeHtml(opt.value)}"
                class="print-select-option-btn ${isActive ? "is-active" : ""}"
            >
                <span>${escapeHtml(opt.label)}</span>
                ${isActive ? `<span>✓</span>` : ""}
            </button>
        `;
    }).join("");

    listEl.querySelectorAll("[data-print-select-val]").forEach(btn => {
        btn.addEventListener("click", () => {
            const val = btn.getAttribute("data-print-select-val");
            closePrintSelectModal();
            onSelect(val);
        });
    });

    modalEl.classList.remove("hidden");
}

function closePrintSelectModal() {
    document.getElementById("print-select-modal")?.classList.add("hidden");
}

export function resetPrint(scope = "active") {
    printState.scope = scope;
    printState.dayOverride = "active";
    renderPrintOutput();
}

export function openPrintModal() {
    if (isNouvelle()) {
        openPage("impression");
        return;
    }
    closePrintOptionsModal();
    closePrintSelectModal();
    document.getElementById("print-modal")?.classList.remove("hidden");
    document.body.classList.add("body-lock");
    resetPrint();
}

export function closePrintModal() {
    const printModalEl = document.getElementById("print-modal");
    if (!printModalEl) return;
    closePrintOptionsModal();
    closePrintSelectModal();
    printModalEl.classList.add("hidden");
    document.body.classList.remove("body-lock");
}

export function initPrintEvents() {
    const openPrintBtn = document.getElementById("open-print-btn");
    const closePrintModalBtn = document.getElementById("close-print-modal-btn");
    const confirmPrintBtn = document.getElementById("confirm-print-btn");
    const printPreviewAreaEl = document.getElementById("print-preview-area");
    const printScopeBtnEl = document.getElementById("print-scope-btn");
    const printDayBtnEl = document.getElementById("print-day-btn");
    const printLayoutBtnEl = document.getElementById("print-layout-btn");
    const printSelectModalEl = document.getElementById("print-select-modal");
    const closePrintSelectBtn = document.getElementById("close-print-select-btn");
    const printOptionsToggleEl = document.getElementById("print-options-toggle");
    const printOptionsModalEl = document.getElementById("print-options-modal");
    const closePrintOptionsBtn = document.getElementById("close-print-options-btn");
    const confirmPrintOptionsBtn = document.getElementById("confirm-print-options-btn");
    const printOptHideEmptyEl = document.getElementById("print-opt-hide-empty");
    const printOptHeartsEl = document.getElementById("print-opt-hearts");
    const printOptRatingsEl = document.getElementById("print-opt-ratings");
    const printOptCrewEl = document.getElementById("print-opt-crew");
    const printOptStylesEl = document.getElementById("print-opt-styles");
    const printOptColorsEl = document.getElementById("print-opt-colors");

    if (openPrintBtn) openPrintBtn.addEventListener("click", openPrintModal);
    if (closePrintModalBtn) closePrintModalBtn.addEventListener("click", closePrintModal);
    if (confirmPrintBtn) {
        confirmPrintBtn.addEventListener("click", () => {
            renderPrintOutput();
            window.print();
        });
    }
    if (printPreviewAreaEl) {
        printPreviewAreaEl.addEventListener("click", (e) => {
            const tile = e.target.closest("[data-band-key]");
            if (tile) {
                const openBand = isNouvelle() ? openSheet : openTileZoomModal;
                openBand(tile.getAttribute("data-band-key"));
            }
        });
    }

    if (printScopeBtnEl) {
        printScopeBtnEl.addEventListener("click", () => {
            openPrintSelectModal({
                title: "Source des groupes",
                options: PRINT_SCOPE_OPTIONS,
                currentValue: printState.scope,
                onSelect: (sc) => {
                    printState.scope = sc;
                    renderPrintOutput();
                }
            });
        });
    }

    if (printDayBtnEl) {
        printDayBtnEl.addEventListener("click", () => {
            openPrintSelectModal({
                title: "Jour à afficher",
                options: getPrintDayOptions(),
                currentValue: printState.dayOverride,
                onSelect: (day) => {
                    printState.dayOverride = day;
                    renderPrintOutput();
                }
            });
        });
    }

    if (printLayoutBtnEl) {
        printLayoutBtnEl.addEventListener("click", () => {
            openPrintSelectModal({
                title: "Disposition",
                options: PRINT_LAYOUT_OPTIONS,
                currentValue: printState.layout,
                onSelect: (layout) => {
                    printState.layout = layout;
                    renderPrintOutput();
                }
            });
        });
    }

    if (closePrintSelectBtn) closePrintSelectBtn.addEventListener("click", closePrintSelectModal);
    if (printSelectModalEl) {
        printSelectModalEl.addEventListener("click", (e) => {
            if (e.target === printSelectModalEl) {
                closePrintSelectModal();
            }
        });
    }

    if (printOptionsToggleEl && printOptionsModalEl) {
        printOptionsToggleEl.addEventListener("click", openPrintOptionsModal);
        if (closePrintOptionsBtn) closePrintOptionsBtn.addEventListener("click", closePrintOptionsModal);
        if (confirmPrintOptionsBtn) confirmPrintOptionsBtn.addEventListener("click", closePrintOptionsModal);
        printOptionsModalEl.addEventListener("click", (e) => {
            if (e.target === printOptionsModalEl) {
                closePrintOptionsModal();
            }
        });
    }

    if (printOptHideEmptyEl) printOptHideEmptyEl.addEventListener("change", (e) => { printState.hideEmptyStages = e.target.checked; renderPrintOutput(); });
    if (printOptHeartsEl) printOptHeartsEl.addEventListener("change", (e) => { printState.showHearts = e.target.checked; renderPrintOutput(); });
    if (printOptRatingsEl) printOptRatingsEl.addEventListener("change", (e) => { printState.showRatings = e.target.checked; renderPrintOutput(); });
    if (printOptCrewEl) printOptCrewEl.addEventListener("change", (e) => { printState.showCrew = e.target.checked; renderPrintOutput(); });
    if (printOptStylesEl) printOptStylesEl.addEventListener("change", (e) => { printState.showStyles = e.target.checked; renderPrintOutput(); });
    if (printOptColorsEl) printOptColorsEl.addEventListener("change", (e) => { printState.useColors = e.target.checked; renderPrintOutput(); });

    window.addEventListener("beforeprint", () => {
        if (!isPrintOpen()) resetPrint();
    });
}

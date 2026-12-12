import { HEART_STAMPS } from "../config/uiConstants.js";
import {
    getEditionConfig,
    getEditionTitle,
    getDays,
    getStageOrder,
    getStage,
    getStagePrintColors
} from "../state/edition.js";
import { state, printState, openAuthPromptIfNeeded } from "../state/store.js";
import { filterLineupBands } from "./filters.js";
import { openTileZoomModal } from "./lineupView.js";
import { escapeHtml, getBandKey, getUserDocId } from "../utils/helpers.js";
import { parseFestivalTimeToMinutes, formatMinutesLabel, getDayConflicts } from "../utils/time.js";

export function isPrintModalOpen() {
    const printModalEl = document.getElementById("print-modal");
    return Boolean(printModalEl && !printModalEl.classList.contains("hidden"));
}

function getPrintScopeLabel() {
    const userSuffix = state.currentUser ? ` (${state.currentUser})` : "";
    if (printState.scope === "my-ro") return `Running Order${userSuffix}`;
    if (printState.scope === "group-ro") return "Choix de la bande";
    if (printState.scope === "all") return "Line-up complet";

    const parts = [];
    if (state.roFilter === "my-ro") parts.push(`Running Order${userSuffix}`);
    else if (state.roFilter === "group-ro") parts.push("Choix de la bande");
    else if (state.roFilter === "seen") parts.push(`Concerts vus${userSuffix}`);
    else if (state.roFilter === "unrated") parts.push("Pas encore notés");
    else if (state.roFilter === "trash") parts.push("Poubelle");
    else parts.push("Tous les groupes");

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
    if (state.searchQuery.trim()) {
        parts.push(`"${state.searchQuery.trim()}"`);
    }
    return parts.join(" • ");
}

function getPrintConfigAndBands() {
    const effectiveDay = printState.dayOverride === "active"
        ? state.selectedDay
        : printState.dayOverride;

    let filtered;
    if (printState.scope === "active") {
        filtered = filterLineupBands({ selectedDay: effectiveDay });
    } else {
        filtered = filterLineupBands({
            selectedDay: effectiveDay,
            selectedStages: new Set(),
            roFilter: printState.scope === "all" ? "all" : printState.scope,
            ratingFilters: new Set(),
            heartFilters: new Set(),
            showTrashInline: false,
            searchQuery: ""
        });
    }

    const days = effectiveDay === "Tous" ? getDays() : [effectiveDay];
    return { effectiveDay, days, filtered };
}

export function populatePrintDaySelect() {
    const printDaySelectEl = document.getElementById("print-day-select");
    if (!printDaySelectEl) return;

    const days = getDays();
    if (printState.dayOverride !== "active" && printState.dayOverride !== "Tous" && !days.includes(printState.dayOverride)) {
        printState.dayOverride = "active";
    }

    printDaySelectEl.innerHTML = [
        `<option value="active">Jour : Selon filtres</option>`,
        `<option value="Tous">Tous les jours (1/page)</option>`,
        ...days.map(day => `<option value="${escapeHtml(day)}">${escapeHtml(day)}</option>`)
    ].join("");
    printDaySelectEl.value = printState.dayOverride;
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

function renderPrintGridPage(dayName, dayBands, allVisibleStages, conflictsMap, myUserObj, allUsersList, isPhone = false) {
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
    const GRID_HEIGHT = isPhone ? 680 : 860;
    const pxPerMin = GRID_HEIGHT / totalSpanMin;
    const axisWidth = isPhone ? 25 : 31;
    const isDenseCols = isPhone ? stagesToShow.length >= 4 : stagesToShow.length >= 8;

    let axisLabelsHtml = "";
    let gridLinesHtml = "";
    for (let t = Math.ceil(minStart / 30) * 30; t <= maxEnd; t += 30) {
        const topPx = (t - minStart) * pxPerMin;
        const isFullHour = t % 60 === 0;
        gridLinesHtml += `<div style="position:absolute;left:0;right:0;top:${topPx}px;border-top:${isFullHour ? "1px solid #d4d4d8" : "1px dashed #ececef"};pointer-events:none;"></div>`;
        if (isFullHour && topPx <= GRID_HEIGHT - 8) {
            axisLabelsHtml += `<div style="position:absolute;left:0;right:2px;top:${Math.max(0, topPx - 6)}px;text-align:right;font-size:${isPhone ? "7px" : "8px"};font-weight:700;color:#52525b;font-variant-numeric:tabular-nums;">${formatMinutesLabel(t)}</div>`;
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
            <div style="border-top:${borderTop};border-left:1px solid #d4d4d8;background:${bg};color:${txt};padding:3px 2px;text-align:center;font-size:${isPhone ? "7px" : isDenseCols ? "7.5px" : "8.5px"};font-weight:800;letter-spacing:0.02em;text-transform:uppercase;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;">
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

            const heartStampHtml = isPhone && isDenseCols
                ? ""
                : renderPrintHeartStampHtml(myHeart, "grid", isDenseCols, heightPx);
            const starsText = printState.showRatings && myRating > 0 ? `${myRating}★` : "";
            const heartMini = isPhone && isDenseCols && printState.showHearts && myHeart
                ? `<span style="color:${printState.useColors ? HEART_STAMPS[myHeart].printColor : "#111827"};font-weight:900;">♥${myHeart === "red" ? "1" : myHeart === "pink" ? "2" : "3"}</span>`
                : "";
            const seenBadge = isSeenByMe ? `<span style="color:${printState.useColors ? "#059669" : "#111827"};font-weight:900;">✓</span>` : "";
            const conflictIcon = hasConflict ? `<span title="Conflit avec : ${escapeHtml(conflicts.join(", "))}" style="color:${printState.useColors ? "#b45309" : "#000"};font-weight:900;">⚡</span>` : "";
            const timeStr = item.start && item.end ? `${item.start}–${item.end}` : "";
            const compactMode = heightPx < 28;
            const showCrewLine = !isPhone && printState.showCrew && roFans.length > 0 && heightPx >= 33;
            const showStyleLine = !isPhone && printState.showStyles && heightPx >= 28;

            if (isPhone) {
                const microBadges = [heartMini, seenBadge, conflictIcon, starsText].filter(Boolean).join(" ");
                const showFullTime = heightPx >= 38 && item.start && item.end;
                const timeLabel = showFullTime ? `${item.start}–${item.end}` : (item.start || "");
                return `
                    <div data-band-key="${bKey}" style="position:absolute;left:0px;right:0px;top:${topPx.toFixed(1)}px;height:${heightPx.toFixed(1)}px;background:${bg};border:${outline};border-left:${leftBorder};border-radius:2px;padding:1.5px 2px;overflow:hidden;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;line-height:1.05;cursor:pointer;">
                        <div style="font-size:${isDenseCols ? "7.4px" : "8.5px"};font-weight:800;color:#111827;white-space:normal;word-break:break-word;overflow-wrap:anywhere;line-height:1.05;">${escapeHtml(item.band)}</div>
                        <div style="display:flex;align-items:center;justify-content:space-between;gap:2px;font-size:6.5px;font-weight:600;color:#3f3f46;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;">
                            <span>${escapeHtml(timeLabel)}</span>
                            ${microBadges ? `<span style="flex-shrink:0;">${microBadges}</span>` : ""}
                        </div>
                    </div>
                `;
            }

            const blockPad = isDenseCols ? "1.5px 2px" : "2px 3px";
            const titleSize = isDenseCols ? "8px" : heightPx >= 32 ? "9.5px" : "8.5px";

            return `
                <div data-band-key="${bKey}" style="position:absolute;left:0px;right:0px;top:${topPx.toFixed(1)}px;height:${heightPx.toFixed(1)}px;background:${bg};border:${outline};border-left:${leftBorder};border-radius:0px;padding:${blockPad};overflow:hidden;box-sizing:border-box;display:flex;flex-direction:column;justify-content:flex-start;line-height:1.12;">
                    ${heartStampHtml}
                    <div style="position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:2px;min-width:0;">
                        <span style="font-size:${titleSize};font-weight:${item.headliner || isInMyRo ? "800" : "700"};color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;">${escapeHtml(item.band)}</span>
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
        <section class="print-page ${isPhone ? "print-page--phone" : "print-page-portrait-grid"}">
            <div style="display:flex;align-items:flex-end;justify-content:space-between;border-bottom:2px solid #18181b;padding-bottom:4px;margin-bottom:5px;gap:8px;">
                <div>
                    <div style="font-size:${isPhone ? "11.5px" : "13.5px"};font-weight:900;letter-spacing:0.04em;text-transform:uppercase;color:#111827;line-height:1.1;">
                        ${escapeHtml(editionTitleUpper)} — ${escapeHtml(dayName)}
                    </div>
                    <div style="font-size:${isPhone ? "8px" : "9px"};color:#52525b;margin-top:2px;font-weight:600;">
                        ${escapeHtml(scopeLabel)} • ${dayBands.length} gr. • ${stagesToShow.length} sc.${conflictCount > 0 ? ` • <span style="color:${printState.useColors ? "#b45309" : "#111827"};font-weight:800;">⚡ ${conflictCount} conflit${conflictCount > 1 ? "s" : ""}</span>` : ""}
                    </div>
                </div>
                ${isPhone ? "" : `
                <div style="text-align:right;font-size:8px;color:#71717a;font-weight:600;">
                    Grille Portrait collée (${formatMinutesLabel(minStart)} → ${formatMinutesLabel(maxEnd)})<br>
                    Programme personnel
                </div>`}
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

function renderPrintChronoPage(dayName, dayBands, conflictsMap, myUserObj, allUsersList, isPhone = false) {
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
    const useTwoCols = !isPhone && sorted.length > 14;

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
            <div data-band-key="${bKey}" style="position:relative;overflow:hidden;break-inside:avoid;border:1px solid ${hasConflict ? "#f59e0b" : "#e4e4e7"};border-left:${borderLeft};border-radius:4px;padding:5px 7px;background:${hasConflict && printState.useColors ? "#fffbeb" : "#ffffff"};margin-bottom:4px;${isPhone ? "cursor:pointer;" : ""}">
                ${heartStampHtml}
                <div style="position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:6px;">
                    <div style="display:flex;align-items:center;gap:6px;min-width:0;">
                        <span style="font-size:10px;font-weight:800;color:#111827;font-variant-numeric:tabular-nums;white-space:nowrap;">${escapeHtml(item.start || "--:--")}–${escapeHtml(item.end || "--:--")}</span>
                        <span style="${stageBadgeStyle}font-size:8px;font-weight:800;padding:1px 5px;border-radius:3px;text-transform:uppercase;white-space:nowrap;">${escapeHtml(item.stage)}</span>
                        <span style="font-size:11px;font-weight:800;color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(item.band)}</span>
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
        <section class="print-page ${isPhone ? "print-page--phone" : "print-page-portrait"}">
            <div style="display:flex;align-items:flex-end;justify-content:space-between;border-bottom:2px solid #18181b;padding-bottom:6px;margin-bottom:8px;gap:12px;">
                <div>
                    <div style="font-size:${isPhone ? "13px" : "16px"};font-weight:900;letter-spacing:0.04em;text-transform:uppercase;color:#111827;line-height:1.1;">
                        ${escapeHtml(editionTitleUpper)} — ${escapeHtml(dayName)}
                    </div>
                    <div style="font-size:10px;color:#52525b;margin-top:2px;font-weight:600;">
                        ${escapeHtml(scopeLabel)} • ${sorted.length} groupe${sorted.length > 1 ? "s" : ""}${conflictCount > 0 ? ` • ⚡ ${conflictCount} conflit${conflictCount > 1 ? "s" : ""}` : ""}
                    </div>
                </div>
                <div style="text-align:right;font-size:8.5px;color:#71717a;font-weight:600;">
                    Planning chronologique<br>
                    Programme personnel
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

function buildPrintPagesHtml({ days, filtered, allVisibleStages, myUserObj, allUsersList, isPhone }) {
    let pagesHtml = "";
    days.forEach(dayName => {
        const dayBands = filtered.filter(b => b.day === dayName);
        if (dayBands.length === 0) return;
        const conflictsMap = getDayConflicts(dayBands);

        if (printState.layout === "chrono") {
            pagesHtml += renderPrintChronoPage(dayName, dayBands, conflictsMap, myUserObj, allUsersList, isPhone);
        } else {
            pagesHtml += renderPrintGridPage(dayName, dayBands, allVisibleStages, conflictsMap, myUserObj, allUsersList, isPhone);
        }
    });
    return pagesHtml;
}

export function renderPrintOutput() {
    const dynamicPrintPageStyleEl = document.getElementById("dynamic-print-page-style");
    const printScopeSelectEl = document.getElementById("print-scope-select");
    const printDaySelectEl = document.getElementById("print-day-select");
    const printLayoutSelectEl = document.getElementById("print-layout-select");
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

    if (printScopeSelectEl) printScopeSelectEl.value = printState.scope;
    if (printDaySelectEl) printDaySelectEl.value = printState.dayOverride;
    if (printLayoutSelectEl) printLayoutSelectEl.value = printState.layout;

    document.querySelectorAll(".print-size-btn").forEach(btn => {
        const active = btn.getAttribute("data-print-size") === printState.sizeMode;
        btn.classList.toggle("is-active-light", active);
    });
    updatePrintOptionsCount();

    if (printSummaryBadgeEl) {
        printSummaryBadgeEl.textContent = `${filtered.length} gr.`;
    }

    const isPhonePreview = printState.sizeMode === "phone";
    if (printPreviewAreaEl) {
        printPreviewAreaEl.classList.toggle("is-phone-size", isPhonePreview);
    }

    const allVisibleStages = getStageOrder().filter(s => filtered.some(item => item.stage === s));
    const previewHtml = buildPrintPagesHtml({
        days,
        filtered,
        allVisibleStages,
        myUserObj,
        allUsersList,
        isPhone: isPhonePreview
    });

    if (!previewHtml) {
        const emptyHtml = `
            <div class="print-empty-card">
                <div style="font-size:24px;">🖨️</div>
                <h4 class="print-empty-title">Aucun groupe à imprimer avec ces filtres</h4>
                <p class="print-empty-desc">Ajoute des groupes à ton Running Order (+ RO) ou change la source en haut (ex: « Tout » ou « Bande »).</p>
            </div>
        `;
        if (printPreviewAreaEl) printPreviewAreaEl.innerHTML = emptyHtml;
        if (printRootEl) printRootEl.innerHTML = "";
        if (confirmPrintBtn) {
            confirmPrintBtn.disabled = true;
            confirmPrintBtn.style.opacity = "0.4";
        }
        return;
    }

    if (confirmPrintBtn) {
        confirmPrintBtn.disabled = false;
        confirmPrintBtn.style.opacity = "";
    }
    if (printPreviewAreaEl) printPreviewAreaEl.innerHTML = previewHtml;
    if (printRootEl) {
        printRootEl.innerHTML = isPhonePreview
            ? buildPrintPagesHtml({ days, filtered, allVisibleStages, myUserObj, allUsersList, isPhone: false })
            : previewHtml;
    }
}

function closePrintOptionsPopover() {
    const popoverEl = document.getElementById("print-options-popover");
    const toggleBtn = document.getElementById("print-options-toggle");
    if (popoverEl) popoverEl.classList.add("hidden");
    if (toggleBtn) toggleBtn.setAttribute("aria-expanded", "false");
}

export function openPrintModal() {
    const printModalEl = document.getElementById("print-modal");
    if (!printModalEl) return;
    printState.scope = "active";
    printState.dayOverride = "active";
    printState.sizeMode = window.innerWidth < 640 ? "phone" : "a4";
    closePrintOptionsPopover();
    printModalEl.classList.remove("hidden");
    document.body.classList.add("body-lock");
    renderPrintOutput();
}

export function closePrintModal() {
    const printModalEl = document.getElementById("print-modal");
    if (!printModalEl) return;
    closePrintOptionsPopover();
    printModalEl.classList.add("hidden");
    document.body.classList.remove("body-lock");
}

export function initPrintEvents() {
    const openPrintBtn = document.getElementById("open-print-btn");
    const closePrintModalBtn = document.getElementById("close-print-modal-btn");
    const confirmPrintBtn = document.getElementById("confirm-print-btn");
    const printPreviewAreaEl = document.getElementById("print-preview-area");
    const printScopeSelectEl = document.getElementById("print-scope-select");
    const printDaySelectEl = document.getElementById("print-day-select");
    const printLayoutSelectEl = document.getElementById("print-layout-select");
    const printOptionsToggleEl = document.getElementById("print-options-toggle");
    const printOptionsPopoverEl = document.getElementById("print-options-popover");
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
                openTileZoomModal(tile.getAttribute("data-band-key"));
            }
        });
    }

    if (printScopeSelectEl) {
        printScopeSelectEl.addEventListener("change", (e) => {
            const sc = e.target.value;
            if (sc === "my-ro" && !state.currentUser) openAuthPromptIfNeeded();
            printState.scope = sc;
            renderPrintOutput();
        });
    }

    if (printDaySelectEl) {
        printDaySelectEl.addEventListener("change", (e) => {
            printState.dayOverride = e.target.value;
            renderPrintOutput();
        });
    }

    if (printLayoutSelectEl) {
        printLayoutSelectEl.addEventListener("change", (e) => {
            printState.layout = e.target.value;
            renderPrintOutput();
        });
    }

    document.querySelectorAll(".print-size-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            printState.sizeMode = btn.getAttribute("data-print-size");
            renderPrintOutput();
        });
    });

    if (printOptionsToggleEl && printOptionsPopoverEl) {
        printOptionsToggleEl.addEventListener("click", (e) => {
            e.stopPropagation();
            const isHidden = printOptionsPopoverEl.classList.toggle("hidden");
            printOptionsToggleEl.setAttribute("aria-expanded", String(!isHidden));
        });

        document.addEventListener("click", (e) => {
            if (!e.target.closest(".print-options-dropdown")) {
                closePrintOptionsPopover();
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
        if (!isPrintModalOpen()) {
            printState.scope = "active";
            printState.dayOverride = "active";
            renderPrintOutput();
        }
    });
}

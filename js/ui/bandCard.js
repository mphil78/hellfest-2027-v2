import {
    HEART_STAMPS,
    HEART_COLORS,
    TIMELINE_PX_PER_MIN
} from "../config/uiConstants.js";
import { getEditionConfig, getStage } from "../state/edition.js";
import { state } from "../state/store.js";
import {
    handleRateBand,
    handleClearBandRating,
    handleToggleRunningOrder,
    handleToggleTrash,
    handleToggleHeart,
    handleToggleSeen
} from "../services/userActions.js";
import { openCommentModal } from "./modals.js";
import {
    IS_ANDROID,
    escapeHtml,
    buildArtistUrl,
    buildYoutubeSearchUrl,
    buildDeezerSearchUrl,
    buildWikipediaSearchUrl,
    getBandKey,
    getUserDocId,
    getBandFlagHtml
} from "../utils/helpers.js";
import { parseFestivalTimeToMinutes } from "../utils/time.js";

export function renderBandCardHtml(
    item,
    { myDocId, myUserObj, allUsersList, myRoClashes, isTimeline = false, dayStartMin = 0, zoomed = false }
) {
    const cfg = getStage(item.stage);
    const festCfg = getEditionConfig();
    const festName = festCfg?.name || "Festival";
    const artistIcon = festCfg?.assets?.artistIcon || "";
    const bKey = getBandKey(item);
    const artistUrl = buildArtistUrl(item.band);
    const ytUrl = buildYoutubeSearchUrl(item.band);
    const dzUrl = buildDeezerSearchUrl(item.band);
    const wikiUrl = buildWikipediaSearchUrl(item.band);

    const myRating = myUserObj?.ratings?.[bKey] || 0;
    const myHeart = myUserObj?.hearts?.[bKey] || "";
    const isSeenByMe = Boolean(myUserObj?.seen?.[bKey]);
    const myComment = (myUserObj?.comments?.[bKey] || "").trim();
    const crewCommentCount = allUsersList.filter(u => (u.comments?.[bKey] || "").trim() !== "").length;
    const crewSeenCount = allUsersList.filter(u => Boolean(u.seen?.[bKey])).length;
    const isInMyRo = Boolean(myUserObj?.runningOrder?.[bKey]);
    const isHiddenByMe = Boolean(myUserObj?.hiddenBands?.[bKey]);
    const roFans = allUsersList
        .filter(u => Boolean(u.runningOrder?.[bKey]))
        .map(u => u.nickname);

    // Un groupe annulé reste affiché ; on peut seulement le retirer de son Running Order.
    const canToggleRo = !isHiddenByMe && (!item.cancelled || isInMyRo);
    const cancelledTagHtml = item.cancelled ? `<span class="cancelled-tag">Annulé</span>` : "";

    const starIconClass = zoomed ? "icon-lg" : "icon-xs";
    const starsHtml = [1, 2, 3, 4, 5].map(star => {
        const active = star <= myRating;
        return `
            <button
                type="button"
                data-rate-key="${bKey}"
                data-rate-val="${star}"
                title="${active && star === myRating ? "Cliquer pour retirer ma note" : `Noter ${star}/5`}"
                class="rate-star-btn ${zoomed ? "rate-star-btn--zoomed" : ""} ${active ? "is-active" : ""}"
            >
                <svg class="${starIconClass}" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 01.951-.69l1.07-3.292z"/></svg>
            </button>
        `;
    }).join("") + (myRating > 0 ? `
        <button
            type="button"
            data-clear-rate-key="${bKey}"
            title="Dé-noter ce groupe (revenir à 0 étoile)"
            class="clear-rate-btn ${zoomed ? "clear-rate-btn--zoomed" : ""}"
        >×</button>
    ` : "");

    const fansInlineHtml = roFans.length > 0
        ? `<div class="fans-badge-wrap">
            <span class="fans-badge ${zoomed ? "fans-badge--zoomed" : ""}" title="Dans le RO de : ${escapeHtml(roFans.join(", "))}">
                <svg class="${zoomed ? "icon-sm" : "icon-2xs"} fans-badge-icon" fill="currentColor" viewBox="0 0 20 20"><path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z"/></svg>
                <span>${roFans.length}</span>
            </span>
            <div class="fans-tooltip">
                ${roFans.map(nick => {
                    const isMe = state.currentUser && getUserDocId(nick) === myDocId;
                    return `<span class="crew-chip ${isMe ? "is-me" : ""}">${escapeHtml(nick)}</span>`;
                }).join("")}
            </div>
        </div>`
        : "";

    const stateClasses = [
        cfg.theme,
        isHiddenByMe ? "is-trashed" : "",
        item.cancelled ? "is-cancelled" : "",
        !isHiddenByMe && item.headliner && !item.cancelled ? "is-headliner" : "",
        !isHiddenByMe && isInMyRo ? "is-in-ro" : ""
    ].filter(Boolean).join(" ");

    const trashActionHtml = isHiddenByMe
        ? `<button
            type="button"
            data-trash-key="${bKey}"
            title="Restaurer ce groupe dans le line-up"
            aria-label="Restaurer ce groupe dans le line-up"
            class="toggle-trash-btn restore-pill-btn ${zoomed ? "restore-pill-btn--zoomed" : ""}"
        >
            <svg class="${zoomed ? "icon-md" : "icon-xs"}" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"></path></svg>
        </button>`
        : `<button
            type="button"
            data-trash-key="${bKey}"
            title="Masquer ce groupe"
            aria-label="Masquer ce groupe"
            class="toggle-trash-btn trash-icon-btn ${zoomed ? "trash-icon-btn--zoomed" : ""}"
        >
            <svg class="${zoomed ? "icon-md" : "icon-xs"}" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3l18 18M10.6 5.1A10.6 10.6 0 0112 5c5 0 8.5 4 10 7a15 15 0 01-3.2 4.1M6.6 6.6A15.6 15.6 0 002 12c1.5 3 5 7 10 7a10 10 0 005.4-1.6M9.9 9.9a3 3 0 004.2 4.2"></path></svg>
        </button>`;

    const stampRank = myHeart === "red" ? "1" : myHeart === "pink" ? "2" : myHeart === "gray" ? "3" : "";
    const stampVariantClass = myHeart ? `stamp-badge--${myHeart}` : "";

    const cornerStampHtml = stampRank
        ? `<button
            type="button"
            data-stamp-toggle="${bKey}"
            title="${escapeHtml(HEART_STAMPS[myHeart].label)} (cliquer pour changer)"
            class="stamp-trigger-btn stamp-badge ${stampVariantClass} corner-stamp-btn ${zoomed ? "corner-stamp-btn--zoomed" : ""}"
        >♥ ${stampRank}</button>`
        : "";

    const clashList = myRoClashes.get(bKey) || [];
    const clashHintHtml = !stampRank && clashList.length > 0
        ? `<button type="button" data-stamp-toggle="${bKey}" title="Clash avec ${escapeHtml(clashList.join(", "))} : tamponner pour choisir (1 Rouge / 2 Rose / 3 Gris)" class="stamp-trigger-btn clash-hint-btn">⚡</button>`
        : "";

    const popoverModifier = zoomed ? "stamp-popover--zoomed" : (isTimeline ? "stamp-popover--timeline" : "");
    const stampPopoverHtml = `
        <div data-stamp-menu="${bKey}" class="stamp-popover ${popoverModifier} hidden">
            ${HEART_COLORS.map((color, idx) => {
                const cfgH = HEART_STAMPS[color];
                const isLit = myHeart === color;
                return `
                    <button
                        type="button"
                        data-heart-key="${bKey}"
                        data-heart-color="${color}"
                        title="${cfgH.label}"
                        class="toggle-heart-btn stamp-choice-btn ${zoomed ? "stamp-choice-btn--zoomed" : ""} ${isLit ? `is-active-${color}` : ""}"
                    >♥ ${idx + 1}</button>
                `;
            }).join("")}
            ${myHeart ? `<button type="button" data-heart-key="${bKey}" data-heart-color="${myHeart}" title="Retirer le tampon" class="toggle-heart-btn stamp-choice-btn ${zoomed ? "stamp-choice-btn--zoomed" : ""}">✕</button>` : ""}
        </div>
    `;

    const commentTitle = myComment
        ? `Ton commentaire : "${myComment}" (cliquer pour éditer / voir la bande)`
        : crewCommentCount > 0
            ? `${crewCommentCount} commentaire${crewCommentCount > 1 ? "s" : ""} de la bande`
            : "Ajouter un commentaire / souvenir après le concert";

    const deezerLinkAttrs = IS_ANDROID ? "" : `target="_blank" rel="noopener noreferrer"`;
    const actionIconClass = zoomed ? "icon-md" : "icon-xs";
    const actionLinkMod = zoomed ? "card-action-link--zoomed" : "";
    const statusBtnMod = zoomed ? "card-status-btn--zoomed" : "";
    const commentStateClass = myComment
        ? "has-my-comment"
        : crewCommentCount > 0
            ? "has-crew-comments"
            : "";

    const officialArtistLinkHtml = artistUrl
        ? `<a
            href="${artistUrl}"
            target="_blank"
            rel="noopener noreferrer"
            title="Fiche officielle ${escapeHtml(festName)} : ${escapeHtml(item.band)}"
            aria-label="Fiche officielle ${escapeHtml(festName)} : ${escapeHtml(item.band)}"
            class="card-action-link ${actionLinkMod}"
        >
            ${artistIcon
                ? `<img src="${escapeHtml(artistIcon)}" alt="${escapeHtml(festName)}" class="card-hf-icon ${zoomed ? "card-hf-icon--zoomed" : ""}">`
                : `<span style="font-size:9px;font-weight:900;">↗</span>`}
        </a>`
        : "";

    const actionsRowHtml = `
        ${officialArtistLinkHtml}
        <a
            href="${wikiUrl}"
            target="_blank"
            rel="noopener noreferrer"
            title="Rechercher ${escapeHtml(item.band)} sur Wikipédia"
            aria-label="Rechercher ${escapeHtml(item.band)} sur Wikipédia"
            class="card-action-link card-action-link--wiki ${actionLinkMod}"
        >
            <svg class="${actionIconClass}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
                <circle cx="12" cy="12" r="9.5"/>
                <ellipse cx="12" cy="12" rx="4.2" ry="9.5"/>
                <path d="M3 9h18M3 15h18"/>
                <path d="M16.5 4.2l2.2-1.2 1.8 2.2-1.5 2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
        </a>
        <a
            href="${dzUrl}"
            ${deezerLinkAttrs}
            title="Rechercher ${escapeHtml(item.band)} sur Deezer"
            aria-label="Rechercher ${escapeHtml(item.band)} sur Deezer"
            class="card-action-link card-action-link--deezer ${actionLinkMod}"
        >
            <svg class="${actionIconClass}" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
            </svg>
        </a>
        <a
            href="${ytUrl}"
            target="_blank"
            rel="noopener noreferrer"
            title="Rechercher ${escapeHtml(item.band)} live sur YouTube (Titre phare : ${escapeHtml(item.song)})"
            aria-label="Rechercher ${escapeHtml(item.band)} live sur YouTube"
            class="card-action-link card-action-link--yt ${actionLinkMod}"
        >
            <svg class="${actionIconClass}" fill="currentColor" viewBox="0 0 24 24">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 23.498 6.186zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
            </svg>
        </a>
        <span class="card-actions-divider ${zoomed ? "card-actions-divider--zoomed" : ""}"></span>
        <button
            type="button"
            data-seen-key="${bKey}"
            title="${isSeenByMe ? "Concert vu (cliquer pour annuler)" : "Marquer comme vu après le concert"}${crewSeenCount > 0 ? ` • Vu par ${crewSeenCount}` : ""}"
            aria-label="Concert vu"
            class="toggle-seen-btn card-status-btn ${statusBtnMod} ${isSeenByMe ? "is-seen" : ""}"
        >
            <svg class="${actionIconClass}" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"></path></svg>
        </button>
        <button
            type="button"
            data-comment-key="${bKey}"
            title="${escapeHtml(commentTitle)}"
            aria-label="Commentaire concert"
            class="open-comment-btn card-status-btn ${statusBtnMod} ${commentStateClass}"
        >
            <svg class="${actionIconClass}" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path></svg>
            ${crewCommentCount > 0 ? `<span>${crewCommentCount}</span>` : ""}
        </button>
    `;

    if (zoomed) {
        const crewChipsHtml = roFans.length > 0
            ? `<div class="crew-chips-row">
                ${roFans.map(nick => {
                    const isMe = state.currentUser && getUserDocId(nick) === myDocId;
                    return `<span class="crew-chip ${isMe ? "is-me" : ""}">${escapeHtml(nick)}</span>`;
                }).join("")}
            </div>`
            : "";

        return `
            <article class="band-card band-card--zoomed ${stateClasses}">
                ${cornerStampHtml}
                ${stampPopoverHtml}
                <div class="zoomed-top-bar">
                    <div class="zoomed-stage-meta">
                        <span class="stage-badge ${cfg.theme}">
                            <span class="stage-dot"></span>
                            <span>${escapeHtml(item.stage)}</span>
                        </span>
                        <span class="zoomed-day-label">${escapeHtml(item.day)}</span>
                    </div>
                    <div class="card-top-right">
                        ${getBandFlagHtml(item.country)}
                        ${trashActionHtml}
                    </div>
                </div>

                <div class="zoomed-band-body ${stampRank ? "has-stamp" : ""}">
                    <h4 class="band-title band-title--zoomed">${escapeHtml(item.band)}</h4>
                    <div class="zoomed-time-row">
                        ${item.start && item.end ? `<button type="button" data-stamp-toggle="${bKey}" class="stamp-trigger-btn time-badge-btn time-badge-btn--zoomed" title="Cliquer pour tamponner (Choix 1 Rouge / 2 Rose / 3 Gris)">${escapeHtml(item.start)}–${escapeHtml(item.end)}</button>` : ""}
                        ${clashHintHtml}
                        ${cancelledTagHtml}
                        <span class="zoomed-style-label">${escapeHtml(item.style)}</span>
                    </div>
                    ${item.song ? `<p class="band-song-line">♪ ${escapeHtml(item.song)}</p>` : ""}
                </div>

                <div class="zoomed-rating-section">
                    <div class="card-rating-row">
                        <div class="stars-group" title="Ta note (clique pour noter)">
                            ${starsHtml}
                        </div>
                        <div class="card-ro-group">
                            ${fansInlineHtml}
                            ${canToggleRo ? `
                            <button
                                type="button"
                                data-ro-key="${bKey}"
                                title="${isInMyRo ? "Retirer du Running Order" : "Ajouter au Running Order"}"
                                class="toggle-ro-btn ro-toggle-btn ro-toggle-btn--zoomed ${isInMyRo ? "is-active" : ""}"
                            >
                                <span>${isInMyRo ? "✓ RO" : "+ RO"}</span>
                            </button>` : ""}
                        </div>
                    </div>
                    ${crewChipsHtml}
                </div>

                <div class="card-actions-row card-actions-row--zoomed">
                    ${actionsRowHtml}
                </div>
            </article>
        `;
    }

    if (isTimeline) {
        const sMin = parseFestivalTimeToMinutes(item.start);
        const eMin = parseFestivalTimeToMinutes(item.end);
        const top = (sMin - dayStartMin) * TIMELINE_PX_PER_MIN;
        const height = Math.max(36, (eMin - sMin) * TIMELINE_PX_PER_MIN - 2);
        const inlineStampHtml = stampRank
            ? `<button type="button" data-stamp-toggle="${bKey}" title="${escapeHtml(HEART_STAMPS[myHeart].label)} (cliquer pour changer)" class="stamp-trigger-btn stamp-badge ${stampVariantClass} inline-stamp-btn">♥${stampRank}</button>`
            : "";
        const roBtnHtml = canToggleRo
            ? `<button type="button" data-ro-key="${bKey}" title="${isInMyRo ? "Retirer du Running Order" : "Ajouter au Running Order"}" class="toggle-ro-btn ro-toggle-btn ro-toggle-btn--timeline ${isInMyRo ? "is-active" : ""}">${isInMyRo ? "✓ RO" : "+ RO"}</button>`
            : "";
        return `
            <article data-zoom-band="${bKey}" class="timeline-band-card band-card band-card--timeline ${stateClasses}" style="top:${top}px;height:${height}px">
                ${stampPopoverHtml}
                <div class="timeline-card-inner">
                    <div class="card-top-row">
                        <h4 class="band-title" title="${escapeHtml(item.band)}">${escapeHtml(item.band)}</h4>
                        <span class="card-top-right">${getBandFlagHtml(item.country)}${trashActionHtml}</span>
                    </div>
                    <div class="card-meta-row">
                        <button type="button" data-stamp-toggle="${bKey}" class="stamp-trigger-btn time-badge-btn time-badge-btn--timeline" title="Cliquer pour tamponner (Choix 1 Rouge / 2 Rose / 3 Gris)">${escapeHtml(item.start)}–${escapeHtml(item.end)}</button>
                        ${cancelledTagHtml}
                        ${clashHintHtml}
                        ${inlineStampHtml}
                        ${roBtnHtml}
                    </div>
                    <div class="stars-group">
                        ${starsHtml}
                    </div>
                    <div class="card-actions-row card-actions-row--timeline">
                        ${actionsRowHtml}
                    </div>
                </div>
            </article>
        `;
    }

    return `
        <article class="band-card band-card--condensed ${stateClasses}">
            ${cornerStampHtml}
            ${stampPopoverHtml}
            <div style="min-width:0;">
                <div class="card-top-row">
                    <h4 class="band-title" title="${escapeHtml(item.band)}">
                        ${escapeHtml(item.band)}
                    </h4>
                    <div class="card-top-right">
                        ${getBandFlagHtml(item.country)}
                        ${trashActionHtml}
                    </div>
                </div>
                <div class="card-meta-row ${stampRank ? "has-stamp" : ""}">
                    ${item.start && item.end ? `<button type="button" data-stamp-toggle="${bKey}" class="stamp-trigger-btn time-badge-btn" title="Cliquer pour tamponner (Choix 1 Rouge / 2 Rose / 3 Gris)">${escapeHtml(item.start)}–${escapeHtml(item.end)}</button>` : ""}
                    ${clashHintHtml}
                    ${cancelledTagHtml}
                    <p class="band-style" title="${escapeHtml(item.style)} • ♪ ${escapeHtml(item.song)}">
                        ${escapeHtml(item.style)}
                    </p>
                </div>
            </div>

            <div class="card-rating-section">
                <div class="card-rating-row">
                    <div class="stars-group" title="Ta note (clique pour noter)">
                        ${starsHtml}
                    </div>
                    <div class="card-ro-group">
                        ${fansInlineHtml}
                        ${canToggleRo ? `
                        <button
                            type="button"
                            data-ro-key="${bKey}"
                            title="${isInMyRo ? "Retirer du Running Order" : "Ajouter au Running Order"}"
                            class="toggle-ro-btn ro-toggle-btn ${isInMyRo ? "is-active" : ""}"
                        >
                            <span>${isInMyRo ? "✓ RO" : "+ RO"}</span>
                        </button>` : ""}
                    </div>
                </div>
            </div>

            <div class="card-actions-row">
                ${actionsRowHtml}
            </div>
        </article>
    `;
}

export function bindCardActionListeners(rootEl, { onOpenTileZoom } = {}) {
    if (!rootEl) return;

    rootEl.querySelectorAll(".rate-star-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            handleRateBand(btn.getAttribute("data-rate-key"), Number(btn.getAttribute("data-rate-val")));
        });
    });

    rootEl.querySelectorAll(".clear-rate-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            handleClearBandRating(btn.getAttribute("data-clear-rate-key"));
        });
    });

    rootEl.querySelectorAll(".toggle-ro-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            handleToggleRunningOrder(btn.getAttribute("data-ro-key"));
        });
    });

    rootEl.querySelectorAll(".toggle-trash-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            handleToggleTrash(btn.getAttribute("data-trash-key"));
        });
    });

    rootEl.querySelectorAll(".stamp-trigger-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            const bKey = btn.getAttribute("data-stamp-toggle");
            const targetMenu = rootEl.querySelector(`.stamp-popover[data-stamp-menu="${bKey}"]`);
            const wasHidden = targetMenu?.classList.contains("hidden");
            document.querySelectorAll(".stamp-popover").forEach(m => m.classList.add("hidden"));
            if (targetMenu && wasHidden) {
                targetMenu.classList.remove("hidden");
            }
        });
    });

    rootEl.querySelectorAll(".toggle-heart-btn").forEach(btn => {
        btn.addEventListener("click", (e) => {
            e.stopPropagation();
            document.querySelectorAll(".stamp-popover").forEach(m => m.classList.add("hidden"));
            handleToggleHeart(btn.getAttribute("data-heart-key"), btn.getAttribute("data-heart-color"));
        });
    });

    rootEl.querySelectorAll(".toggle-seen-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            handleToggleSeen(btn.getAttribute("data-seen-key"));
        });
    });

    rootEl.querySelectorAll(".open-comment-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            openCommentModal(btn.getAttribute("data-comment-key"));
        });
    });

    if (onOpenTileZoom) {
        rootEl.querySelectorAll(".timeline-band-card[data-zoom-band]").forEach(card => {
            card.addEventListener("click", (e) => {
                if (window.innerWidth >= 640 || state.viewMode !== "timeline") return;
                e.preventDefault();
                e.stopPropagation();
                onOpenTileZoom(card.getAttribute("data-zoom-band"));
            }, true);
        });
    }
}

// Nouvelle interface, en test : une autre présentation des mêmes données, activée appareil par appareil.
// Le programme, l'impression et les formulaires (compte, commentaire…) sont ceux de
// l'interface actuelle, habillés par css/nouvelle.css ; seuls l'en-tête, les listes, les cartes, les grilles
// et la fiche d'un groupe sont propres à celle-ci.
import { BRAND_LOGOS } from "../config/brandLogos.js";
import { HEART_COLORS, HEART_STAMPS, STORAGE_KEYS } from "../config/uiConstants.js";
import { EDITIONS, getEditionLabel, importEditionConfig } from "../festivals/registry.js";
import { getDays, getEditionConfig, getEditionId, getLineup, getStage, getStageOrder } from "../state/edition.js";
import { state, notifyUiUpdate, readStorage, writeStorage } from "../state/store.js";
import {
    handleKeepOnly,
    handleRateBand,
    handleRestoreAllTrash,
    handleToggleHeart,
    handleToggleRunningOrder,
    handleToggleSeen,
    handleToggleTrash
} from "../services/userActions.js";
import { weatherBadgeHtml } from "../services/weather.js";
import {
    IS_ANDROID,
    buildArtistUrl,
    buildDeezerSearchUrl,
    buildWikipediaSearchUrl,
    buildYoutubeSearchUrl,
    BOLT,
    clashButtonHtml,
    escapeHtml,
    getBandFlagHtml,
    getBandKey,
    getUserDocId
} from "../utils/helpers.js";
import { HELP } from "../templates/nouvelleTemplate.js";
import { currentTime, formatMinutesLabel, getConcertSpan, getDayConflictBands } from "../utils/time.js";
import { countActiveFilters, filterLineupBands, toggleInSet, updateFilterCounters } from "./filters.js";
import { CHEVRON, FILTER_ACTIONS, TICK, isFiltersOpen, renderFilters } from "./nouvelleFiltres.js";
import { applyWindowTexts, initWindows } from "./nouvelleFenetres.js";
import { activateEdition } from "./editionSwitcher.js";
import { getEditionEndTime, getEditionStartTime } from "./header.js";
import { openCommentModal } from "./modals.js";
import { hasUnreadNews } from "./news.js";
import { PAGE_ACTIONS, arrangePages, closePage, currentPage, forgetPlace, initPages, openPage, renderPage, togglePage } from "./nouvellePages.js";
import { isPrintModalOpen, openPrintModal } from "./print.js";
import { renderProgramme } from "./programme.js";

const GRID_PX_PER_MIN = 1.8;
const byId = (id) => document.getElementById(id);
// Grand écran : colonnes fixes (filtres, vues, fiche ou « À décider »), pages au milieu. En dessous : barre du bas, menu ☰,
// pages en pleine page (ui/nouvellePages.js ; règles « Grand écran » et « Petit écran » dans css/nouvelle.css).
export const wideScreen = window.matchMedia("(min-width: 1000px)");
// Ce qui défile vers le bas : la page ou, sur grand écran, la colonne du milieu.
const page = () => wideScreen.matches ? byId("nx-main") : document.scrollingElement;
// Ce qui reste en haut : l'en-tête et, sur petit écran, les vues et la recherche avec lui.
const topBar = () => document.querySelector(wideScreen.matches ? ".nx-header" : ".nx-top");

// Présentations de l'onglet Groupes ; la première est celle par défaut.
const LAYOUTS = [["liste", "Liste"], ["cartes", "Scènes"], ["timeline", "Timeline"], ["programme", "Running Order"]];

function savedChoice(key, allowed) {
    const saved = readStorage(key);
    return allowed.includes(saved) ? saved : allowed[0];
}

// L'ancienne présentation « Épurée » est devenue l'option Compact de la Timeline.
if (readStorage(STORAGE_KEYS.nextHoraires) === "epuree") {
    writeStorage(STORAGE_KEYS.nextHoraires, "timeline");
    writeStorage(STORAGE_KEYS.nextCompact, "1");
}

// « Horaires » et « Programme » étaient des onglets, « Heures » une vue : qui les avait ouverts retrouve la vue la plus proche.
const OLD_TABS = { horaires: "timeline", programme: "programme" };
const oldTab = OLD_TABS[readStorage(STORAGE_KEYS.nextTab)];
if (oldTab) {
    writeStorage(STORAGE_KEYS.nextGroupes, oldTab);
    writeStorage(STORAGE_KEYS.nextTab, "groupes");
}
if (readStorage(STORAGE_KEYS.nextGroupes) === "heures") writeStorage(STORAGE_KEYS.nextGroupes, "timeline");

const view = {
    layout: savedChoice(STORAGE_KEYS.nextGroupes, LAYOUTS.map(([id]) => id)),
    lastList: "liste", // vue à retrouver pour une recherche lancée depuis le programme
    compact: readStorage(STORAGE_KEYS.nextCompact) === "1", // option de la Timeline
    light: readStorage(STORAGE_KEYS.nextLight) === "1",
    sheetKey: null,
    decideAll: new Set(), // listes de « À décider » dépliées
    defaultDayFor: null, // édition pour laquelle un jour a été présélectionné
    autoDay: null,
    scrolledToNow: false
};

const ICONS = {
    plus: "M12 4v16M4 12h16",
    check: "M4 12l6 6L20 6",
    restore: "M3 10h10a7 7 0 017 7v2M3 10l6 6M3 10l6-6",
    close: "M5 5l14 14M19 5L5 19",
    sun: "M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.7 1.7M17.3 17.3L19 19M19 5l-1.7 1.7M6.7 17.3L5 19",
    moon: "M20 14.5A8.5 8.5 0 019.5 4 8.5 8.5 0 1020 14.5z",
    star: "M12 2.5l2.9 6.2 6.8.8-5 4.6 1.3 6.7L12 17.4l-6 3.4 1.3-6.7-5-4.6 6.8-.8z",
    eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z",
    eyeOff: "M3 3l18 18M10 5.2A10 10 0 0112 5c6 0 10 7 10 7a17 17 0 01-3 3.7M6.5 6.7A17 17 0 002 12s4 7 10 7a10 10 0 005-1.4",
    comment: "M4 5h16v11H10l-5 4v-4H4z",
    members: "M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c0-4 3-7 7-7s7 3 7 7M17 4a4 4 0 010 7M19 14c2 1 3 4 3 7",
    print: "M7 8V3h10v5M7 17H3V8h18v9h-4M7 14h10v7H7z",
    heart: "M12 20S3.5 14.5 3.5 8.8A4.5 4.5 0 0112 6.8a4.5 4.5 0 018.5 2C20.5 14.5 12 20 12 20z"
};
const icon = (name, size = 22, filled = false) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${filled ? "currentColor" : "none"}" stroke="currentColor" stroke-width="${filled ? 1.5 : 2.8}" aria-hidden="true"><path d="${ICONS[name]}"></path></svg>`;

export const paveIcon = (name) => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[name]}"></path></svg>`;

export const isNouvelle = () => state.uiMode === "nouvelle";

export function applyUiMode() {
    const root = document.documentElement;
    root.dataset.ui = state.uiMode;
    root.classList.toggle("nx-light", isNouvelle() && view.light);
    applyWindowTexts();
}

export function toggleUiMode() {
    closeSheet();
    closePage();
    if (isNouvelle() && view.autoDay && state.selectedDays.size === 1 && state.selectedDays.has(view.autoDay)) {
        state.selectedDays.clear(); // l'interface actuelle montre tous les jours par défaut
    }
    view.defaultDayFor = null;
    state.uiMode = isNouvelle() ? "actuelle" : "nouvelle";
    writeStorage(STORAGE_KEYS.uiMode, state.uiMode);
    applyUiMode();
    arrangePages();
    window.scrollTo(0, 0);
    byId("nx-main").scrollTop = 0;
    notifyUiUpdate();
}

/* ---------- Données ---------- */

function myRecord() {
    return state.currentUser ? state.allUsersData[getUserDocId(state.currentUser)] || null : null;
}

// Le jour en cours pendant le festival, sinon le premier.
function preferredDay() {
    const now = currentTime();
    const live = getDays().find((day) => {
        const ends = getLineup().filter((b) => b.day === day).map((b) => getConcertSpan(b).endAt).filter(Number.isFinite);
        return ends.length && now < Math.max(...ends);
    });
    return live || getDays()[0];
}

function selectDefaultDay() {
    if (view.defaultDayFor === getEditionId()) return;
    view.defaultDayFor = getEditionId();
    view.autoDay = null;
    view.scrolledToNow = false;
    if (state.selectedDays.size === 0 && getDays().length > 1) {
        view.autoDay = preferredDay();
        state.selectedDays.add(view.autoDay);
    }
}

function buildContext() {
    const me = myRecord();
    const clashes = new Map();
    getDays().forEach((day) => {
        const mine = getLineup().filter((b) => b.day === day && me?.runningOrder?.[getBandKey(b)]);
        getDayConflictBands(mine).forEach((list, key) => clashes.set(key, list));
    });
    return { me, users: Object.values(state.allUsersData), clashes, now: currentTime() };
}

function describe(item, { me, users, clashes, now }) {
    const key = getBandKey(item);
    const span = getConcertSpan(item);
    const inRo = Boolean(me?.runningOrder?.[key]);
    const hidden = Boolean(me?.hiddenBands?.[key]);
    return {
        item,
        key,
        span,
        inRo,
        hidden,
        // Comme dans l'interface actuelle : un groupe annulé peut seulement être retiré.
        canToggle: !hidden && (!item.cancelled || inRo),
        rating: me?.ratings?.[key] || 0,
        heart: me?.hearts?.[key] || "",
        seen: Boolean(me?.seen?.[key]),
        crew: users.filter((u) => u.runningOrder?.[key]).map((u) => u.nickname),
        clash: clashes.get(key) || [],
        live: !item.cancelled && span.startAt <= now && now < span.endAt,
        time: item.start && item.end ? `${item.start} – ${item.end}` : "Horaire à venir",
        palette: getStage(item.stage).theme
    };
}

/* ---------- Morceaux communs ---------- */

function toggleButton(b, className) {
    const name = escapeHtml(b.item.band);
    if (b.hidden) return `<button type="button" class="${className}" data-nx="hide" data-key="${b.key}" aria-label="Restaurer ${name}">${icon("restore", 20)}</button>`;
    if (!b.canToggle) return "";
    return `<button type="button" class="${className} ${b.inRo ? "is-on" : ""}" data-nx="ro" data-key="${b.key}" aria-pressed="${b.inRo}" aria-label="${b.inRo ? "Retirer" : "Ajouter"} ${name}">${icon(b.inRo ? "check" : "plus", 20)}</button>`;
}

// À 320 px, « nx-short » remplace « nx-long ».
function programmeButton(b) {
    if (!b.canToggle) return "";
    const label = b.inRo ? "Dans mon programme" : "Ajouter à mon programme";
    return `<button type="button" class="nx-main-btn ${b.inRo ? "is-on" : ""}" data-nx="ro" data-key="${b.key}" aria-pressed="${b.inRo}" aria-label="${label}"><span class="nx-long">${label}</span><span class="nx-short">${b.inRo ? "Ajouté" : "Ajouter"}</span>${b.inRo ? TICK : ""}</button>`;
}

// Pavés de la fiche.
const hideLabel = (b) => b.hidden ? "Restaurer" : "Masquer";
const paveHtml = (b, action, iconName, label, on, text = label) => `<button type="button" class="nx-pave ${on ? "is-on" : ""}" data-nx="${action}" data-key="${b.key}"${action === "seen" ? ` aria-pressed="${on}"` : ""} aria-label="${label}" title="${label}">${paveIcon(iconName)}${text ? `<span>${text}</span>` : ""}</button>`;
const hideHtml = (b) => paveHtml(b, "hide", b.hidden ? "eye" : "eyeOff", hideLabel(b), b.hidden);
const commentLabel = (count) => `Avis${count ? ` (${count})` : ""}`;
const statusLabel = (b) => b.item.cancelled ? "Annulé" : "Masqué"; // à la place d'« Ajouter »

// Fiche : ajouter, vu, avis et masquer sur une ligne, une icône et un mot chacun. mine : mon avis est écrit, le pavé est plein.
function sheetActionsHtml(b, commentCount, mine) {
    const label = b.inRo ? "Dans mon programme" : "Ajouter à mon programme";
    const add = b.canToggle
        ? `<button type="button" class="nx-pave nx-pave--add ${b.inRo ? "is-on" : ""}" data-nx="ro" data-key="${b.key}" aria-pressed="${b.inRo}" aria-label="${label}" title="${label}">${paveIcon(b.inRo ? "check" : "plus")}<span>${b.inRo ? "Ajouté" : "Ajouter"}</span></button>`
        : `<p class="nx-pave nx-pave--off">${statusLabel(b)}</p>`;
    return `<div class="nx-paves">${add}${paveHtml(b, "seen", "eye", "Vu en live", b.seen, "Vu")}${paveHtml(b, "comment", "comment", commentLabel(commentCount), mine)}${hideHtml(b)}</div>`;
}

const starsHtml = (b) => `<div role="group" aria-label="Ma note">${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="nx-star ${n <= b.rating ? "is-on" : ""}" data-nx="rate" data-key="${b.key}" data-value="${n}" aria-pressed="${n === b.rating}" aria-label="${n === b.rating ? "Retirer ma note" : `Noter ${n} sur 5`}">${icon("star", 26, true)}</button>`).join("")}</div>`;
// Le cœur dit quel concert choisir dans un clash : sans clash il n'apparaît pas, sauf s'il est déjà mis (pour pouvoir l'enlever).
const needsStamp = (b) => Boolean(b.clash.length || b.heart);

// Fiche : un seul cœur au bout des étoiles, qui ouvre la bulle de choix (openStamps).
const oneStampHtml = (b) => {
    if (!needsStamp(b)) return `<span class="nx-stamp nx-stamp-one"></span>`; // sa place reste, les étoiles ne bougent pas
    const label = b.heart ? HEART_STAMPS[b.heart].label : "Tampon : aucun";
    return `<button type="button" class="nx-stamp nx-stamp-one ${b.heart ? `nx-heart--${b.heart}` : ""}" data-nx="stamps" data-key="${b.key}" data-value="${b.heart}" aria-haspopup="dialog" aria-expanded="false" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}">${icon("heart", 26, Boolean(b.heart))}</button>`;
};

// Liens de la fiche : les logos seuls, le nom pour les lecteurs d'écran et au survol.
function listenLinksHtml(item) {
    const { linkIcon, artistIcon } = getEditionConfig()?.assets || {};
    const festivalLogo = `<img src="${escapeHtml(linkIcon || artistIcon || "")}" alt="" width="26" height="26" class="nx-link-logo">`;
    return [
        [getEditionConfig()?.name || "Festival", buildArtistUrl(item.band), false, festivalLogo],
        ["Deezer", buildDeezerSearchUrl(item.band), IS_ANDROID, BRAND_LOGOS.deezer],
        ["YouTube", buildYoutubeSearchUrl(item.band), false, BRAND_LOGOS.youtube],
        ["Wikipédia", buildWikipediaSearchUrl(item.band), false, BRAND_LOGOS.wikipedia]
    ]
        .filter(([, url]) => url)
        .map(([label, url, sameTab, logo]) => `<a href="${escapeHtml(url)}" ${sameTab ? "" : `target="_blank" rel="noopener noreferrer"`} aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}">${logo}</a>`)
        .join("");
}

const tags = (b) => `${b.item.cancelled ? `<span class="nx-tag">Annulé</span>` : ""}${b.live ? `<span class="nx-tag nx-tag--live">En cours</span>` : ""}`;

function marks(b) {
    return [
        tags(b),
        b.rating ? `<span class="nx-mark-star">★ ${b.rating}</span>` : "",
        b.heart ? `<span class="nx-heart nx-heart--${b.heart}" title="${escapeHtml(HEART_STAMPS[b.heart].label)}">♥ ${HEART_COLORS.indexOf(b.heart) + 1}</span>` : "",
        b.seen ? `<span>Vu</span>` : "",
        b.crew.length ? `<span class="nx-soft" title="${escapeHtml(b.crew.join(", "))}">${b.crew.length} de la bande</span>` : ""
    ].join("");
}

const clashHtml = (b, className) => clashButtonHtml(b.key, b.clash.map(getBandKey), className);
const rowClasses = (b) => `${b.palette} ${b.clash.length ? "has-clash" : ""} ${b.inRo ? "is-mine" : ""} ${b.hidden ? "is-hidden-band" : ""} ${b.item.cancelled ? "is-cancelled" : ""}`;

/* ---------- Groupes ---------- */

function heroHtml(b) {
    // Le nom tient sur une ligne : sa taille dépend de sa longueur (--nx-len).
    return `
        <article class="nx-hero ${rowClasses(b)}">
            <h3><button type="button" class="nx-hero-name" style="--nx-len:${Math.max(8, b.item.band.length)}" data-nx="open" data-key="${b.key}">${escapeHtml(b.item.band)}</button></h3>
            <p class="nx-meta nx-meta--hero"><span class="nx-square"></span><span>${escapeHtml(b.item.stage)}</span><span class="nx-soft">${b.time}</span>${marks(b)}</p>
            <div class="nx-hero-style"><p class="nx-soft">${escapeHtml(b.item.style)}</p>${clashHtml(b)}</div>
            <div class="nx-hero-actions">
                ${programmeButton(b)}
                <button type="button" class="nx-btn" data-nx="open" data-key="${b.key}">Voir la fiche${CHEVRON}</button>
            </div>
        </article>`;
}

function groupRowHtml(b) {
    return `
        <article class="nx-row ${rowClasses(b)}">
            <button type="button" class="nx-row-main" data-nx="open" data-key="${b.key}">
                <span class="nx-row-name ${b.item.headliner ? "is-headliner" : ""}">${escapeHtml(b.item.band)}</span>
                <span class="nx-meta"><span class="nx-square"></span><span>${escapeHtml(b.item.stage)}</span><span class="nx-soft">${b.time}</span>${marks(b)}</span>
            </button>
            ${clashHtml(b)}
            ${toggleButton(b, "nx-add")}
        </article>`;
}

function groupsDayHtml(bands, withHero) {
    const sorted = [...bands].sort((a, b) => Boolean(b.item.headliner) - Boolean(a.item.headliner));
    const hero = withHero && sorted[0]?.item.headliner && !sorted[0].item.cancelled ? sorted.shift() : null;
    return `${hero ? heroHtml(hero) : ""}<div class="nx-rows">${sorted.map(groupRowHtml).join("")}</div>`;
}

// Une colonne par scène. La carte se lit et s'ouvre, rien de plus : noter, ajouter ou masquer se fait sur la fiche.
// Toutes ont la même hauteur : ni le nom, ni le style, ni les marques n'ajoutent de ligne.
function cardHtml(b) {
    const { item, key, crew } = b;
    const label = [
        item.band, item.stage, b.time,
        item.cancelled && "annulé",
        b.live && "en cours",
        b.hidden && "masqué",
        b.inRo ? "dans mon programme" : "pas dans mon programme",
        b.rating ? `noté ${b.rating} sur 5` : "pas noté",
        b.heart && HEART_STAMPS[b.heart].label,
        b.clash.length && `${b.clash.length} groupe${b.clash.length > 1 ? "s" : ""} en même temps`,
        crew.length && `${crew.length} de la bande`
    ].filter(Boolean).join(", ");
    return `
        <button type="button" class="nx-card ${rowClasses(b)}" data-nx="open" data-key="${key}" aria-label="${escapeHtml(label)}">
            <span class="nx-tile-top"><span class="nx-tile-time">${b.time}</span>${b.clash.length ? `<span class="nx-card-clash">${BOLT}<span>${b.clash.length}</span></span>` : ""}${getBandFlagHtml(item.country, true)}</span>
            <span class="nx-card-name">${escapeHtml(item.band)}</span>
            <span class="nx-card-style">${tags(b)}<span class="nx-card-genre">${escapeHtml(item.style)}</span></span>
            <span class="nx-card-marks"><span class="nx-card-stars">${[1, 2, 3, 4, 5].map((n) => `<span class="${n <= b.rating ? "is-on" : ""}">${icon("star", 14, true)}</span>`).join("")}</span>${b.heart ? `<span class="nx-heart nx-heart--${b.heart}">${icon("heart", 14, true)}${HEART_COLORS.indexOf(b.heart) + 1}</span>` : ""}${crew.length ? `<span class="nx-crew">${paveIcon("members")}${crew.length}</span>` : ""}</span>
        </button>`;
}

// Le nom a une place fixe sur la carte et sur la fiche : un peu trop long, il rapetisse ; beaucoup trop, il passe sur deux lignes.
const NAME_MIN_RATIO = 0.8;
const SHEET_NAME_MIN_RATIO = 0.6;

function fitCardNames() {
    const names = [...byId("app-next").querySelectorAll(".nx-card-name, #nx-sheet-title")];
    names.forEach((el) => {
        el.classList.remove("is-long");
        el.style.fontSize = "";
    });
    const ratios = names.map((el) => el.clientWidth / el.scrollWidth); // toutes les mesures avant les écritures
    names.forEach((el, i) => {
        if (ratios[i] < (el.id ? SHEET_NAME_MIN_RATIO : NAME_MIN_RATIO)) el.classList.add("is-long");
        else if (ratios[i] < 1) el.style.fontSize = `calc(var(--nx-name) * ${(ratios[i] * 0.99).toFixed(3)})`;
    });
}

// Titres de la Timeline : ceux de la vue Scènes. Quand la colonne est étroite, les marges et les lettres diminuent,
// puis le nombre disparaît, puis le nom court, puis deux lettres. Le même choix pour toute la ligne, sans jamais couper un nom.
const STAGE_TITLE_SIZES = [[20, 12], [18, 10], [16, 8], [15, 7], [14, 6], [14, 4]]; // lettres, marges
const STAGE_TITLE_GAP = 6;
let titleRuler = null;

function textWidth(text) { // largeur en Anton, pour des lettres de 1 px
    titleRuler ??= document.createElement("canvas").getContext("2d");
    titleRuler.font = "100px Anton, Inter, sans-serif";
    return titleRuler.measureText(text.toUpperCase()).width / 100;
}

function fitStageTitles() {
    const rows = [...byId("app-next").querySelectorAll(".nx-grid-heads")].map((row) => {
        const titles = [...row.querySelectorAll(".nx-grid-stage")];
        return { row, titles, names: titles.map((el) => el.querySelector(".nx-stage-name")), width: titles[0].getBoundingClientRect().width, base: parseFloat(getComputedStyle(titles[0]).fontSize) };
    });
    // Le plus grand nombre de tous les jours : un jour plus chargé ne change pas la taille des titres.
    const count = Math.max(0, ...rows.flatMap(({ titles }) => titles.map((el) => textWidth(el.querySelector(".nx-stage-count").textContent))));
    rows.forEach(({ row, names, width, base }) => {
        if (!width) return;
        const sizes = STAGE_TITLE_SIZES.filter(([size]) => size <= base);
        const longest = (kind) => Math.max(...names.map((el) => textWidth(el.dataset[kind])));
        let choice = null;
        for (const [kind, withCount] of [["full", true], ["full", false], ["short", false], ["code", false]]) {
            const name = longest(kind);
            const size = sizes.find(([font, pad]) => Math.ceil(name * font) + (withCount ? Math.ceil(count * font) + STAGE_TITLE_GAP : 0) + 2 * pad <= width);
            choice = { kind, withCount, size: size || [14, 2] };
            if (size) break;
        }
        row.classList.toggle("no-count", !choice.withCount);
        row.style.setProperty("--nx-title-size", `${choice.size[0]}px`);
        row.style.setProperty("--nx-title-pad", `${choice.size[1]}px`);
        names.forEach((el) => { el.textContent = el.dataset[choice.kind]; });
    });
}

function fitNames() {
    fitCardNames();
    fitStageTitles();
}

function initCardNames() {
    window.addEventListener("resize", fitNames);
    document.fonts?.addEventListener("loadingdone", fitNames);
}

function cardsDayHtml(bands) {
    const stages = getStageOrder().filter((stage) => bands.some((b) => b.item.stage === stage));
    const jump = stages.length > 1
        ? `<div class="nx-jump" role="group" aria-label="Aller à une scène">${stages.map((stage) => `<button type="button" class="${getStage(stage).theme}" data-nx="jump" data-value="${escapeHtml(stage)}">${escapeHtml(stage)}</button>`).join("")}</div>`
        : "";
    const lists = stages.map((stage) => bands.filter((b) => b.item.stage === stage).sort((a, b) => (a.span.s ?? Infinity) - (b.span.s ?? Infinity)));
    // Les titres sont hors des colonnes : ils restent collés sous les jours quand on descend.
    const heads = stages.map((stage, i) => `<h3 class="nx-column-title ${getStage(stage).theme}">${escapeHtml(stage)}<span>${lists[i].length}</span></h3>`).join("");
    const columns = stages.map((stage, i) => {
        const list = lists[i];
        return `
            <section class="nx-column ${getStage(stage).theme}" data-stage="${escapeHtml(stage)}" aria-label="${escapeHtml(stage)}">
                ${list.map(cardHtml).join("")}
            </section>`;
    }).join("");
    return `${jump}<div class="nx-heads">${heads}</div><div class="nx-columns nx-scroll">${columns}</div>`;
}

/* ---------- Horaires ---------- */

function tileHtml(b) {
    return `
        <article class="nx-tile ${rowClasses(b)}">
            <button type="button" class="nx-tile-main" data-nx="open" data-key="${b.key}">
                <span class="nx-tile-top"><span class="nx-tile-time">${b.time}</span>${getBandFlagHtml(b.item.country, true)}</span>
                <span class="nx-tile-name">${escapeHtml(b.item.band)}</span>
                <span class="nx-meta">${marks(b)}</span>
                <span class="nx-tile-stage"><span class="nx-square"></span>${escapeHtml(b.item.stage)}</span>
            </button>
            ${clashHtml(b)}
            ${toggleButton(b, "nx-tile-add")}
        </article>`;
}

// Par heure : ce que la Timeline montre pour les groupes sans horaire complet.
function hoursDayHtml(bands) {
    const order = getStageOrder();
    const groups = new Map();
    [...bands]
        .sort((a, b) => (a.span.s ?? Infinity) - (b.span.s ?? Infinity) || order.indexOf(a.item.stage) - order.indexOf(b.item.stage))
        .forEach((b) => {
            const hour = b.span.s === null ? "Horaire à venir" : `${Math.floor(b.span.s / 60) % 24} h`;
            if (!groups.has(hour)) groups.set(hour, []);
            groups.get(hour).push(b);
        });
    return [...groups].map(([hour, list]) => `
        <section class="nx-hour ${list.some((b) => b.live) ? "is-live" : ""}">
            <h3 class="nx-hour-title">${hour}</h3>
            <div class="nx-tiles">${list.map(tileHtml).join("")}</div>
        </section>`).join("");
}

// Deux lettres quand la colonne est trop étroite : WARZONE donne WA, MS 1 donne M1. fitStageTitles choisit.
function stageTitleHtml(stage, count) {
    const { shortName, theme } = getStage(stage);
    const digit = shortName.match(/\d$/)?.[0];
    const code = digit ? shortName[0] + digit : shortName.slice(0, 2);
    return `<h3 class="nx-column-title nx-grid-stage ${theme}" title="${escapeHtml(stage)}"><span class="nx-sr">${escapeHtml(stage)}</span><span class="nx-stage-name" data-full="${escapeHtml(stage)}" data-short="${escapeHtml(shortName)}" data-code="${escapeHtml(code)}" aria-hidden="true">${escapeHtml(stage)}</span><span class="nx-stage-count">${count}</span></h3>`;
}

// Timeline : grille à l'échelle, qui défile. Option Compact : toutes les scènes dans la largeur de l'écran.
function gridDayHtml(bands, now, fit) {
    const timed = bands.filter((b) => b.span.s !== null && b.span.e !== null);
    if (!timed.length) return hoursDayHtml(bands);
    const start = Math.floor(Math.min(...timed.map((b) => b.span.s)) / 60) * 60;
    const end = Math.ceil(Math.max(...timed.map((b) => b.span.e)) / 60) * 60;
    const pct = (min) => `${(min / (end - start) * 100).toFixed(3)}%`;
    const bodyStyle = `--nx-hour:${pct(60)}${fit ? "" : `;height:${Math.round((end - start) * GRID_PX_PER_MIN)}px`}`;
    const untimed = bands.filter((b) => !timed.includes(b));
    const nowMin = (now - (timed[0].span.startAt - timed[0].span.s * 60000)) / 60000;
    const nowLine = nowMin >= start && nowMin <= end ? `<div class="nx-grid-now" style="top:${pct(nowMin - start)}"></div>` : "";
    const hours = Array.from({ length: (end - start) / 60 }, (_, i) => `<span style="top:${pct(i * 60)}">${fit ? `${Math.floor(start / 60 + i) % 24}h` : formatMinutesLabel(start + i * 60)}</span>`).join("");
    const stages = getStageOrder().filter((stage) => timed.some((b) => b.item.stage === stage));
    const heads = stages.map((stage) => stageTitleHtml(stage, bands.filter((b) => b.item.stage === stage).length)).join("");
    const columns = stages.map((stage) => `
        <div class="nx-grid-col ${getStage(stage).theme}">
            <div class="nx-grid-body" style="${bodyStyle}">
                ${timed.filter((b) => b.item.stage === stage).map((b) => `
                    <button type="button" class="nx-grid-tile ${rowClasses(b)}" style="top:${pct(b.span.s - start)};height:calc(${pct(b.span.e - b.span.s)} - 2px)" data-nx="open" data-key="${b.key}" title="${escapeHtml(`${b.item.band}, ${b.time}`)}">
                        <span class="nx-grid-name">${escapeHtml(b.item.band)}</span>
                        <span class="nx-grid-info">${fit ? "" : b.item.start}${b.rating ? ` ★${b.rating}` : ""}${b.heart ? ` ♥${HEART_COLORS.indexOf(b.heart) + 1}` : ""}</span>
                    </button>`).join("")}
                ${nowLine}
            </div>
        </div>`).join("");
    // Les noms restent sous l'en-tête jusqu'à la fin de la grille du jour, qui les emmène avec elle.
    return `<div class="nx-grid-day ${fit ? "nx-grid-day--fit" : ""}" style="--nx-stages:${stages.length}">
        <div class="nx-grid-heads"><div class="nx-grid-inner"><div class="nx-grid-ruler">${wideScreen.matches ? compactCellHtml(bands[0].item.day) : ""}</div>${heads}</div></div>
        <div class="nx-grid nx-scroll ${fit ? "nx-grid--fit" : ""}" tabindex="0" role="region" aria-label="Grille des scènes"><div class="nx-grid-inner">
            <div class="nx-grid-ruler"><div class="nx-grid-body" style="${bodyStyle}">${hours}</div></div>
            ${columns}
        </div></div>
    </div>${untimed.length ? hoursDayHtml(untimed) : ""}`;
}

/* ---------- Colonne de droite sans groupe choisi : « À décider », pour les jours filtrés ---------- */

const CLASH_MAX = 5;
const CREW_MAX = 6;
const UNRATED_MAX = 4;

function decideRowHtml(b, { several, extra = "", button = "" } = {}) {
    const day = several ? `${dayLabel(b.item.day)}, ` : "";
    return `<li class="${b.palette}"><button type="button" class="nx-decide-band" data-nx="open" data-key="${b.key}"><span class="nx-square"></span><span><strong>${escapeHtml(b.item.band)}</strong><span>${escapeHtml(day)}${b.time}, ${escapeHtml(b.item.stage)}</span>${extra ? `<span class="nx-decide-crew">${escapeHtml(extra)}</span>` : ""}</span></button>${button}</li>`;
}

const daysText = () => state.selectedDays.size
    ? `Pour ${new Intl.ListFormat("fr").format(getDays().filter((day) => state.selectedDays.has(day)).map((day) => dayLabel(day).toLowerCase()))}`
    : "Pour tous les jours";

const decideDays = () => getDays().filter((day) => !state.selectedDays.size || state.selectedDays.has(day));

// Mes concerts des jours affichés, puis les clashs à trancher : chaque paire une seule fois, par jour puis par heure,
// tant que les deux concerts ne sont pas finis.
function decideBands(ctx) {
    const bands = decideDays().flatMap((day) => getLineup().filter((b) => b.day === day).map((b) => describe(b, ctx))
        .sort((a, b) => (a.span.s ?? Infinity) - (b.span.s ?? Infinity)));
    const mine = bands.filter((b) => b.inRo && !b.item.cancelled);
    const pairs = mine.flatMap((a, i) => mine.slice(i + 1)
        .filter((b) => a.clash.includes(b.item) && Math.min(a.span.endAt, b.span.endAt) > ctx.now)
        .map((b) => [a, b]));
    return { bands, mine, pairs };
}

function decideHtml(ctx, { bands, mine, pairs }) {
    const days = decideDays();
    const opts = { several: days.length > 1 };
    const keep = (b, other) => {
        const label = escapeHtml(`Garder ${b.item.band} et retirer ${other.item.band}`);
        return `<button type="button" class="nx-keep" data-nx="keep" data-key="${b.key}" data-value="${other.key}" aria-label="${label}" title="${label}">Garder</button>`;
    };
    const pairHtml = ([a, b]) => `<ul class="nx-decide-pair">${decideRowHtml(a, { ...opts, button: keep(a, b) })}${decideRowHtml(b, { ...opts, button: keep(b, a) })}</ul>`;

    const crew = bands
        .filter((b) => !b.inRo && !b.hidden && !b.item.cancelled && b.crew.length && !(b.span.endAt <= ctx.now))
        .sort((a, b) => b.crew.length - a.crew.length);
    const unrated = mine.filter((b) => !b.rating);

    const rows = (html) => `<ul>${html}</ul>`;
    const list = (id, all, max, row, none, wrap = rows) => {
        if (!all.length) return `<p class="nx-soft">${none}</p>`;
        const open = view.decideAll.has(id);
        const more = all.length > max ? `<button type="button" class="nx-text-btn" data-nx="decide-all" data-value="${id}" aria-expanded="${open}"><span>${open ? "Voir moins" : `Voir tout (${all.length})`}</span>${CHEVRON}</button>` : "";
        return wrap((open ? all : all.slice(0, max)).map(row).join("")) + more;
    };
    const section = (title, html) => `<section><h3 class="nx-section-title">${title}</h3>${html}</section>`;
    const empty = "Ton programme est encore vide ici.";
    return `
        <h2 id="nx-decide-title">À décider</h2>
        <p class="nx-soft">${escapeHtml(daysText())}</p>
        ${section("Clashs à trancher", list("clashes", pairs, CLASH_MAX, pairHtml, mine.length ? "Aucun clash, tout est réglé." : empty, (html) => html))}
        ${section("La bande y va, pas toi", list("crew", crew, CREW_MAX, (b) => decideRowHtml(b, { ...opts, extra: b.crew.join(", ") }), "Aucun autre groupe pour l'instant."))}
        ${section("Dans ton programme, sans note", list("unrated", unrated, UNRATED_MAX, (b) => decideRowHtml(b, opts), mine.length ? "Tout est noté." : empty))}`;
}

function renderDecide(ctx) {
    const found = decideBands(ctx);
    const count = byId("nx-decide-count");
    count.textContent = found.pairs.length;
    count.classList.toggle("hidden", !found.pairs.length);
    byId("nx-decide").innerHTML = wideScreen.matches || currentPage() === "decide" ? decideHtml(ctx, found) : "";
}

/* ---------- Fiche d'un groupe ---------- */

const clashRowHtml = (c) => `<button type="button" class="${c.palette}" data-nx="open" data-key="${c.key}"><span class="nx-square"></span><span><strong>${escapeHtml(c.item.band)}</strong><span>${c.time}, ${escapeHtml(c.item.stage)}</span></span></button>`;

// Volet du grand écran : ce que les bulles et la fenêtre des avis montrent ailleurs, en toutes lettres.
function sheetMoreHtml(b, ctx) {
    const { me, users } = ctx;
    const stars = (n) => n ? `<span class="nx-crew-stars" role="img" aria-label="${n} sur 5">${"★".repeat(n)}<i>${"★".repeat(5 - n)}</i></span>` : "";
    // Aussi pour un groupe que je n'ai pas ajouté : ce que je manquerais en y allant.
    const same = getDayConflictBands(getLineup().filter((o) => o.day === b.item.day && (o === b.item || me?.runningOrder?.[getBandKey(o)]))).get(b.key) || [];
    const clashes = same.map((o) => describe(o, ctx)).sort((x, y) => x.span.s - y.span.s).map(clashRowHtml);
    const crew = users.filter((u) => u.runningOrder?.[b.key]).map((u) => `<li><span>${escapeHtml(u.nickname)}</span>${stars(u.ratings?.[b.key])}</li>`);
    const notes = users.filter((u) => (u.comments?.[b.key] || "").trim()).map((u) => `<li><span>${escapeHtml(u.nickname)}</span>${stars(u.ratings?.[b.key])}<p>${escapeHtml(u.comments[b.key].trim())}</p></li>`);
    const section = (title, rows, html) => rows.length ? `<section class="nx-sheet-more"><h3 class="nx-section-title">${title}</h3>${html(rows.join(""))}</section>` : "";
    return section("En même temps dans ton programme", clashes, (html) => `<div>${html}</div>`)
        + section("Dans le programme de", crew, (html) => `<ul>${html}</ul>`)
        + section("Avis de la bande", notes, (html) => `<ul>${html}</ul>`);
}

// Qui a ce groupe dans son programme : le pictogramme et le nombre des cartes, les prénoms dans une bulle (openCrew).
const crewButtonHtml = (b) => b.crew.length
    ? `<button type="button" class="nx-sheet-crew" data-nx="crew" data-key="${b.key}" aria-haspopup="dialog" aria-expanded="false" aria-label="Dans le programme de ${escapeHtml(new Intl.ListFormat("fr").format(b.crew))}">${paveIcon("members")}<span>${b.crew.length}</span></button>`
    : "";

// La fiche a la même taille pour tous les groupes : chaque élément garde sa place, sur une ligne qui défile s'il est long.
function sheetHtml(b, docked, ctx) {
    const { item, key } = b;
    const comments = Object.values(state.allUsersData).filter((u) => (u.comments?.[key] || "").trim()).length;
    const mine = Boolean((myRecord()?.comments?.[key] || "").trim());
    const digits = String(Math.max(b.crew.length, b.clash.length)).length; // bande et clash alignés l'un sous l'autre
    return `
        <section class="nx-sheet ${b.palette}" role="dialog"${docked ? "" : ` aria-modal="true"`} aria-labelledby="nx-sheet-title">
            <header class="nx-sheet-head">
                <h2 id="nx-sheet-title">${escapeHtml(item.band)}</h2>
                <button type="button" class="nx-icon-btn" data-nx="close-sheet" aria-label="Fermer">${icon("close", 24)}</button>
                <div class="nx-sheet-info">
                    <p class="nx-oneline"><strong>${escapeHtml(item.stage)}, ${escapeHtml(item.day)}</strong></p>
                    <p>${b.time}${item.cancelled ? " • <strong>Annulé</strong>" : ""}</p>
                </div>
            </header>
            <div class="nx-sheet-body" style="--nx-digits:${digits}">
                <div class="nx-sheet-style">${getBandFlagHtml(item.country, true)}<p class="nx-oneline">${escapeHtml(item.style)}</p>${crewButtonHtml(b)}</div>
                <div class="nx-marks">${starsHtml(b)}${oneStampHtml(b)}${clashHtml(b, "nx-sheet-clash")}</div>
                ${sheetActionsHtml(b, comments, mine)}
                <div class="nx-links">${listenLinksHtml(item)}</div>
                ${docked ? sheetMoreHtml(b, ctx) : ""}
            </div>
        </section>`;
}

function renderSheet(ctx) {
    const el = byId("nx-sheet");
    if (!view.sheetKey) return;
    const item = getLineup().find((b) => getBandKey(b) === view.sheetKey);
    if (!item) {
        closeSheet();
        return;
    }
    const scrollTop = el.querySelector(".nx-sheet")?.scrollTop || 0;
    el.innerHTML = sheetHtml(describe(item, ctx), isDocked(), ctx);
    el.querySelector(".nx-sheet").scrollTop = scrollTop;
}

export const isSheetOpen = () => Boolean(view.sheetKey);

let sheetOpener = null;
let openedFromDecide = false;

const isDocked = () => byId("nx-sheet").classList.contains("is-docked");
const openersOf = (key) => [...byId("nx-main").querySelectorAll(`[data-nx="open"][data-key="${key}"], [data-programme-band="${key}"]`)];

// Volet : il couvre « À décider », les autres colonnes restent utilisables. Au-dessus de l'aperçu à imprimer, la fiche reste une fenêtre.
function placeSheet() {
    const docked = wideScreen.matches && !isPrintModalOpen();
    byId("nx-sheet").classList.toggle("is-docked", docked);
    document.body.classList.toggle("body-lock", !docked || isPrintModalOpen());
}

// Repère dans la page le groupe dont le volet est ouvert.
function markOpenBand() {
    byId("nx-main").querySelectorAll(".is-open").forEach((el) => el.classList.remove("is-open"));
    if (!view.sheetKey || !isDocked()) return;
    openersOf(view.sheetKey).forEach((el) => (el.closest("article, .programme-item") || el).classList.add("is-open"));
}

export function openSheet(key, fromDecide = false) {
    // D'une fiche à l'autre, Fermer ramène au groupe ouvert en premier dans la page.
    // Depuis la liste des clashs, il ramène au groupe dont on a touché l'éclair.
    // Avec le volet, la page reste cliquable : il ramène au dernier groupe ouvert depuis elle.
    const fromSheet = view.sheetKey && (byId("nx-bubble") ? bubbleOpener.inSheet : !isDocked() || byId("nx-sheet").contains(document.activeElement));
    if (!fromSheet) {
        sheetOpener = byId("nx-bubble") ? bubbleOpener.key : key;
        openedFromDecide = fromDecide;
    }
    if (view.sheetKey && view.sheetKey !== key) byId("nx-sheet").innerHTML = ""; // repart du haut
    closeBubble();
    view.sheetKey = key;
    placeSheet();
    byId("nx-sheet").classList.remove("hidden");
    renderSheet(buildContext());
    fitNames();
    markOpenBand();
    byId("nx-sheet").querySelector('[data-nx="close-sheet"]').focus({ preventScroll: true });
}

export function closeSheet() {
    if (!view.sheetKey) return;
    closeBubble();
    view.sheetKey = null;
    byId("nx-sheet").classList.add("hidden");
    byId("nx-sheet").innerHTML = "";
    markOpenBand();
    document.body.classList.toggle("body-lock", isPrintModalOpen()); // sur petit écran, la fiche s'ouvre aussi depuis l'aperçu PDF
    const decide = byId("nx-decide");
    const opener = openedFromDecide
        ? decide.querySelector(`[data-nx="open"][data-key="${sheetOpener}"]`) || decide
        : currentPage() ? byId("nx-page") : openersOf(sheetOpener)[0];
    opener?.focus({ preventScroll: true });
}

/* ---------- Affichage ---------- */

export const dayLabel = (day) => {
    const [name, number] = day.split(" ");
    return `${name.slice(0, 3)} ${number || ""}`.trim();
};

// Les boutons sont gardés d'un rendu à l'autre : un appui long peut être en cours dessus.
// Sur grand écran, les jours se choisissent dans les filtres : ici, une simple indication.
function renderDays() {
    const box = byId("nx-days");
    const days = getDays();
    const tag = wideScreen.matches ? "SPAN" : "BUTTON";
    if ([...box.children].map((el) => el.tagName + el.dataset.value).join("|") !== days.map((day) => tag + day).join("|")) {
        box.innerHTML = days.map((day) => {
            const attrs = `data-value="${escapeHtml(day)}" class="nx-day"`;
            return tag === "SPAN"
                ? `<span ${attrs}>${escapeHtml(dayLabel(day))}</span>`
                : `<button type="button" data-nx="day" aria-label="${escapeHtml(day)}" ${attrs}>${escapeHtml(dayLabel(day))}</button>`;
        }).join("");
    }
    [...box.children].forEach((btn) => {
        const on = state.selectedDays.has(btn.dataset.value);
        if (wideScreen.matches) {
            btn.classList.toggle("is-on", on || !state.selectedDays.size);
            return;
        }
        btn.classList.toggle("is-on", on);
        btn.setAttribute("aria-pressed", String(on));
    });
}

/* Bulle ouverte par un bouton (clashs ; tampons et bande d'une fiche) : au-dessus de lui, ou dessous s'il y a plus de place. */

let bubbleOpener = null; // retrouvé par ses données : le bouton est recréé à chaque rendu

const findOpener = () => bubbleOpener.fixed || [...byId(bubbleOpener.inSheet ? "nx-sheet" : "nx-main").querySelectorAll(`[data-nx="${bubbleOpener.nx}"]`)].find((btn) => btn.dataset.key === bubbleOpener.key);

function openBubble(btn, { className, label, html }) {
    const box = document.createElement("div");
    box.id = "nx-bubble";
    box.className = `nx-bubble ${className}`;
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", label);
    box.tabIndex = -1; // reçoit le focus si elle n'a aucun bouton
    box.innerHTML = html;
    byId("app-next").append(box);
    const inSheet = Boolean(btn.closest("#nx-sheet"));
    const panel = !wideScreen.matches && Boolean(btn.closest(".nx-header")); // sur toute la largeur, sous la première ligne
    bubbleOpener = { nx: btn.dataset.nx, key: btn.dataset.key, inSheet, fixed: btn.closest(".nx-header") && btn };
    // Ni sur l'en-tête, ni sur la ligne des scènes.
    const top = inSheet ? 0 : (btn.closest(".nx-day-section")?.querySelector(".nx-heads") || topBar()).getBoundingClientRect().bottom;

    const anchor = btn.getBoundingClientRect();
    const middle = anchor.left + anchor.width / 2;
    const spaceAbove = anchor.top - Math.max(top, 0) - 8;
    const spaceBelow = window.innerHeight - anchor.bottom - 8;
    const above = !panel && (box.offsetHeight <= spaceAbove + 8 || spaceAbove >= spaceBelow);
    box.classList.toggle("is-panel", panel);
    box.classList.toggle("is-below", !above);
    box.style.setProperty("--nx-room", `${above ? spaceAbove : spaceBelow}px`);
    const left = Math.max(8, Math.min(middle - box.offsetWidth / 2, window.innerWidth - box.offsetWidth - 8));
    if (!panel) box.style.left = `${left}px`;
    box.style.top = `${above ? anchor.top - box.offsetHeight : panel ? byId("nx-days").getBoundingClientRect().top : anchor.bottom}px`;
    box.style.setProperty("--nx-arrow", `${middle - left}px`);
    btn.setAttribute("aria-expanded", "true");
    (box.querySelector('[aria-pressed="true"]') || box.querySelector("button") || box).focus({ preventScroll: true });
}

function closeBubble(refocus = false) {
    const box = byId("nx-bubble");
    if (!box) return;
    box.remove();
    const btn = findOpener();
    btn?.setAttribute("aria-expanded", "false");
    if (refocus) btn?.focus({ preventScroll: true });
}

function openStamps(btn) {
    const { key, value } = btn.dataset;
    openBubble(btn, {
        className: "nx-bubble--stamps",
        label: "Choisir un tampon",
        html: HEART_COLORS.map((color, i) => `<button type="button" data-nx="stamp-pick" data-key="${key}" data-value="${color}" aria-pressed="${value === color}" aria-label="${escapeHtml(HEART_STAMPS[color].label)}"><span class="nx-heart--${color}">${icon("heart", 26, true)}</span>${["1", "2", "Plan B"][i]}</button>`).join("")
    });
}

function openClashes(btn) {
    const keys = btn.dataset.clashes.split(" ");
    const ctx = buildContext();
    const list = getLineup().filter((b) => keys.includes(getBandKey(b))).map((c) => describe(c, ctx)).sort((a, b) => a.span.s - b.span.s);
    openBubble(btn, {
        className: "nx-bubble--clashes",
        label: "En même temps",
        html: `<strong>En même temps</strong><div>${list.map(clashRowHtml).join("")}</div>`
    });
}

function openCrew(btn) {
    const item = getLineup().find((b) => getBandKey(b) === btn.dataset.key);
    const { crew } = describe(item, buildContext());
    openBubble(btn, {
        className: "nx-bubble--crew",
        label: "Dans le programme de",
        html: `<ul>${crew.map((name) => `<li>${escapeHtml(name)}</li>`).join("")}</ul>`
    });
}

// « Jeudi 17 juin » … « Dimanche 20 juin » : « 17 – 20 juin »
export function datesLabel(days = []) {
    if (!days.length) return "";
    const [first, last] = [days[0], days.at(-1)].map((day) => day.split(" ").slice(1));
    if (days.length === 1) return first.join(" ");
    return `${first[1] === last[1] ? first[0] : first.join(" ")} – ${last.join(" ")}`;
}

async function openEditions(btn) {
    const configs = await Promise.allSettled(EDITIONS.map(importEditionConfig));
    if (byId("nx-bubble")) return; // deux clics de suite
    const rows = EDITIONS.map((entry, i) => {
        const cfg = configs[i].value;
        const logo = cfg?.assets?.logo;
        return `
            <button type="button" data-nx="edition" data-value="${escapeHtml(entry.id)}" aria-pressed="${entry.id === getEditionId()}">
                <span class="nx-edition-logo">${logo ? `<img src="${escapeHtml(logo)}" alt="">` : ""}</span>
                <span><strong>${escapeHtml(getEditionLabel(entry))}</strong><small>${escapeHtml(datesLabel(cfg?.days))}</small></span>
                ${TICK}
            </button>`;
    }).join("");
    openBubble(btn, {
        className: "nx-bubble--editions",
        label: "Choisir le festival",
        html: `<div>${rows}</div>`
    });
    byId("nx-bubble").querySelectorAll("img").forEach((img) => { img.onerror = () => img.remove(); });
}

// Menu ☰ du téléphone : ce que les icônes de l'en-tête ouvrent sur grand écran.
function openMenu(btn) {
    const row = (action, mark, title, text) => `<button type="button" data-nx="${action}"><span class="nx-menu-mark">${mark}</span><span><strong>${title}</strong>${text ? `<small>${escapeHtml(text)}</small>` : ""}</span></button>`;
    const sync = btn.querySelector(".sync-dot").className;
    openBubble(btn, {
        className: "nx-bubble--editions nx-bubble--menu",
        label: "Menu",
        html: `<div>
            ${row("profile", `<span class="nx-avatar">${escapeHtml(byId("nx-avatar").textContent)}</span><span class="${sync}"></span>`, "Mon compte", `${state.currentUser || ""}, adresse, mot de passe${state.isAdmin ? ", membres" : ""}`)}
            ${row("help", `<svg width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" viewBox="0 0 24 24" aria-hidden="true"><path d="${HELP}"></path></svg>${hasUnreadNews() ? `<span class="nx-help-dot"></span>` : ""}`, "Aide", `Mode d'emploi, nouveautés${hasUnreadNews() ? " à lire" : ""}, version`)}
            ${row("light", icon(view.light ? "moon" : "sun", 28), view.light ? "Affichage sombre" : "Affichage clair")}
        </div>`
    });
}

function initBubble() {
    // Un appui à côté ferme la bulle et ne fait rien d'autre.
    document.addEventListener("click", (e) => {
        const box = byId("nx-bubble");
        if (!box || box.contains(e.target)) return;
        const closing = e.target.closest?.('[data-nx="close-sheet"]'); // la croix ferme la fiche avec sa bulle
        closeBubble(!closing);
        if (closing) return;
        e.preventDefault();
        e.stopPropagation();
    }, true);
    document.addEventListener("keydown", (e) => {
        if (e.key !== "Escape" || !byId("nx-bubble")) return;
        e.stopPropagation();
        closeBubble(true);
    }, true);
    window.addEventListener("scroll", (e) => {
        if (!byId("nx-bubble")?.contains(e.target)) closeBubble();
    }, { capture: true, passive: true });
    window.addEventListener("resize", () => closeBubble());
    byId("app-next").addEventListener("focusout", (e) => {
        const box = byId("nx-bubble");
        if (box?.contains(e.target) && e.relatedTarget && !box.contains(e.relatedTarget)) closeBubble();
    });
}

/* Un trait marque, dans la ligne des jours, celui qui est sous l'en-tête : s'il y en a plusieurs, et toujours sur grand écran. */

function markReadingDay() {
    const sections = [...byId("nx-main").querySelectorAll("section[data-day]")];
    let day = null;
    // RO sur grand écran : les jours sont côte à côte, aucun n'est « sous l'en-tête ».
    const sideBySide = wideScreen.matches && sections.length > 1 && sections[0].matches(".programme-day");
    if (sections.length > (wideScreen.matches ? 0 : 1) && !sideBySide && !currentPage()) {
        const top = topBar().getBoundingClientRect().bottom + 1;
        const { scrollTop, clientHeight, scrollHeight } = page();
        const atEnd = scrollTop > 0 && scrollTop + clientHeight >= scrollHeight - 2;
        const reading = atEnd ? sections.at(-1) : sections.filter((s) => s.getBoundingClientRect().top <= top).at(-1);
        day = (reading || sections[0]).dataset.day;
    }
    [...byId("nx-days").children].forEach((btn) => {
        if (btn.dataset.value === day) btn.setAttribute("aria-current", "true");
        else btn.removeAttribute("aria-current");
    });
}

function initReadingDay() {
    let frame = 0;
    const update = () => {
        frame ||= requestAnimationFrame(() => {
            frame = 0;
            if (isNouvelle()) markReadingDay();
        });
    };
    window.addEventListener("scroll", update, { capture: true, passive: true }); // la colonne du milieu défile sans prévenir la page
    window.addEventListener("resize", update);
}

function renderHeader() {
    const cfg = getEditionConfig();
    const fest = byId("nx-fest-btn");
    const logo = byId("nx-fest-logo");
    const src = cfg?.assets?.logo || "";
    if (logo.getAttribute("src") !== src) {
        fest.classList.toggle("no-logo", !src);
        logo.onerror = () => fest.classList.add("no-logo"); // le nom remplace l'image
        logo.src = src;
    }
    const dates = datesLabel(getDays());
    byId("nx-fest-name").textContent = cfg?.name || "Festival";
    byId("nx-year").textContent = cfg?.year || "";
    byId("nx-fest-dates").textContent = dates;
    fest.setAttribute("aria-label", `${cfg?.name || "Festival"} ${cfg?.year || ""}, ${dates}. Changer de festival`);
    byId("nx-avatar").textContent = (state.currentUser || "?").charAt(0).toUpperCase();

    const lightBtn = byId("nx-light-btn");
    lightBtn.innerHTML = icon(view.light ? "moon" : "sun");
    lightBtn.setAttribute("aria-label", view.light ? "Passer en mode sombre" : "Passer en mode clair");

    // Le badge ne compte pas les jours, déjà visibles dans les onglets.
    const filters = countActiveFilters() - state.selectedDays.size;
    byId("nx-filters-open-count").textContent = filters || "";
    byId("nx-filter-count").textContent = filters;
    byId("nx-filter-count").classList.toggle("hidden", filters === 0);

    const input = byId("nx-search-input");
    if (input.value !== state.searchQuery) input.value = state.searchQuery;

    renderDays();
    renderViews();
}

function emptyHtml() {
    const hiddenView = state.showHiddenOnly;
    return `
        <div class="nx-empty">
            <p>${hiddenView ? "Aucun groupe masqué." : "Aucun groupe ne correspond."}</p>
            ${!hiddenView && state.selectedDays.size ? `<button type="button" class="nx-btn" data-nx="all-days">Chercher dans tous les jours</button>` : ""}
            <button type="button" class="nx-btn" data-nx="reset">Tout réafficher</button>
        </div>`;
}

// La ligne des vues ne défile pas avec elles, et la recherche y garde le focus. Barre du bas : une page du menu n'y marque rien.
function renderViews() {
    const box = byId("nx-views");
    if (!box.children.length) box.innerHTML = LAYOUTS.map(([id, label]) => `<button type="button" data-nx="layout" data-value="${id}">${label}</button>`).join("");
    [...box.children].forEach((btn) => btn.setAttribute("aria-pressed", String(!currentPage() && btn.dataset.value === view.layout)));
    const tab = [null, "impression"].includes(currentPage()) ? "groupes" : currentPage();
    document.querySelectorAll(".nx-tab").forEach((btn) => {
        const on = btn.dataset.value === tab;
        btn.classList.toggle("is-on", on);
        if (on) btn.setAttribute("aria-current", "page");
        else btn.removeAttribute("aria-current");
    });
}

// Quand une page s'ouvre ou se ferme.
export function syncPage() {
    renderViews();
    if (currentPage() === "decide") renderDecide(buildContext());
    markReadingDay();
}

// Petit écran : en haut à droite, à la même place dans les quatre vues. Grand écran : sur la ligne des vues (#nx-print-open).
const printButtonHtml = () => wideScreen.matches ? "" : `<button type="button" id="nx-print-btn" class="nx-icon-btn" data-nx="print" aria-label="Imprimer ou enregistrer en PDF" title="Imprimer ou enregistrer en PDF">${paveIcon("print")}</button>`;

export const isProgrammeShown = () => view.layout === "programme";

const plural = (n, word = "groupe") => `${n} ${word}${n > 1 ? "s" : ""}`;
const estimatedText = () => getEditionConfig()?.scheduleEstimated ? ", horaires simulés" : "";

// Grand écran : dans la case vide de la grille, au-dessus des heures. Un par jour, ils changent ensemble.
const COMPACT_TITLE = "Compact : toutes les scènes à l'écran";
const compactCellHtml = (day) => `<button type="button" class="nx-compact-cell" data-nx="compact" data-value="${escapeHtml(day)}" aria-pressed="${view.compact}" aria-label="${COMPACT_TITLE}" title="${COMPACT_TITLE}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M12 4v16M2 12h7M6 8.5l3.5 3.5L6 15.5M22 12h-7M18 8.5L14.5 12l3.5 3.5"></path></svg></button>`;

const compactHtml = () => view.layout === "timeline"
    ? `<button type="button" class="nx-line" role="switch" aria-checked="${view.compact}" data-nx="compact"><span class="nx-line-label">Compact <span class="nx-sr">(toutes les scènes à l'écran)</span></span><span class="nx-toggle"></span></button>`
    : "";

function listHtml(filtered, ctx) {
    const withHero = !state.searchQuery.trim() && countActiveFilters() === state.selectedDays.size;
    const banner = state.showHiddenOnly
        ? `<div class="nx-banner"><span>Tes groupes masqués. Les autres filtres sont ignorés.</span><button type="button" class="nx-btn" data-nx="restore-all">Tout restaurer</button></div>`
        : "";
    const current = view.layout;
    const dayBody = {
        liste: (bands) => groupsDayHtml(bands, withHero),
        cartes: cardsDayHtml,
        timeline: (bands) => gridDayHtml(bands, ctx.now, view.compact)
    }[current];
    const days = getDays().filter((day) => filtered.some((b) => b.day === day));
    const several = days.length > 1;
    // Grand écran : la vue commence tout de suite, le nombre est sous « Filtres ». Petit écran : le nombre, l'option de la vue et l'imprimante sur une seule ligne ; un jour seul n'a pas d'autre titre.
    const countLine = wideScreen.matches ? banner
        : `<div class="nx-count-line"><span class="nx-soft">${plural(filtered.length)}${current === "timeline" ? "" : estimatedText()}</span>${several || !days.length ? "" : weatherBadgeHtml(days[0])}${compactHtml()}</div>${banner}`;
    return printButtonHtml() + countLine + (days.map((day) => {
        const bands = filtered.filter((b) => b.day === day).map((b) => describe(b, ctx));
        const info = several ? `<span class="nx-soft">${plural(bands.length)}</span>${weatherBadgeHtml(day)}` : "";
        return `
            <section class="nx-day-section" data-day="${escapeHtml(day)}">
                <div class="nx-day-head"><h2 class="${several ? "nx-title" : "nx-sr"}">${escapeHtml(day)}</h2>${info}</div>
                ${dayBody(bands)}
            </section>`;
    }).join("") || emptyHtml());
}

/* Rangée des membres de « Mon programme » : une seule ligne qui défile. */

const WHO_FADE = 32; // largeur du fondu (css/nouvelle.css)

function updateWhoFades(row) {
    row.classList.toggle("has-before", row.scrollLeft > 1);
    row.classList.toggle("has-after", row.scrollLeft + row.clientWidth < row.scrollWidth - 1);
}

// Amène le nom choisi hors des fondus, sans toucher au défilement de la page.
function revealWho(row) {
    const chosen = row.querySelector('[aria-pressed="true"]');
    if (!chosen) return;
    const box = row.getBoundingClientRect();
    const { left, right } = chosen.getBoundingClientRect();
    const before = left - box.left - WHO_FADE;
    const after = right - box.right + WHO_FADE;
    if (before < 0) row.scrollLeft += before;
    else if (after > 0) row.scrollLeft += Math.min(after, before);
}

// Le rendu recrée la rangée : garde sa position et le focus, et ne la déplace que si le choix change.
function keepWhoRow(render) {
    const main = byId("nx-main");
    const chosenIn = (row) => row?.querySelector('[aria-pressed="true"]')?.dataset.who;
    const old = main.querySelector(".programme-who");
    const scrollLeft = old?.scrollLeft || 0;
    const focused = old?.contains(document.activeElement) ? document.activeElement.dataset.who : null;
    const result = render();
    const row = main.querySelector(".programme-who");
    if (!row) return result;
    row.scrollLeft = scrollLeft;
    if (chosenIn(row) !== chosenIn(old)) revealWho(row);
    if (focused) [...row.children].find((btn) => btn.dataset.who === focused)?.focus({ preventScroll: true });
    updateWhoFades(row);
    row.addEventListener("scroll", () => updateWhoFades(row), { passive: true });
    new ResizeObserver(() => updateWhoFades(row)).observe(row);
    return result;
}

/* Vue Cartes : la ligne des titres et les colonnes ont toujours la même position. Celle que l'on
   touche mène, l'autre copie ; l'aimantation de celle qui copie est coupée (« is-heads-lead »). */

// Cartes et Timeline : une ligne de titres collée sous l'en-tête, et les colonnes qui défilent de côté.
const HEADS = ".nx-heads, .nx-grid-heads";
const TRACKS = ".nx-columns, .nx-grid";
const headsOf = (track) => track.parentElement.querySelector(HEADS);
let touchedHeads = null; // ligne de titres que l'on fait glisser

function syncHeads(e) {
    const el = e.target;
    if (!el.matches?.(`${HEADS}, ${TRACKS}`)) return;
    const day = el.parentElement;
    const track = day.querySelector(TRACKS);
    const heads = headsOf(track);
    if (el === heads) {
        if (touchedHeads !== heads || Math.abs(heads.scrollLeft - track.scrollLeft) < 0.5) return;
        day.classList.add("is-heads-lead");
        track.scrollLeft = heads.scrollLeft;
    } else if (!day.classList.contains("is-heads-lead")) heads.scrollLeft = track.scrollLeft;
}

function initHeadsSync() {
    const main = byId("nx-main");
    if (!main) return;
    const release = () => {
        touchedHeads = null;
        main.querySelectorAll(".is-heads-lead").forEach((day) => day.classList.remove("is-heads-lead"));
    };
    main.addEventListener("scroll", syncHeads, { capture: true, passive: true });
    main.addEventListener("scrollend", (e) => {
        if (e.target.matches?.(HEADS) && e.target.parentElement.matches(".is-heads-lead")) release();
    }, true);
    ["pointerdown", "wheel", "focusin"].forEach((type) => main.addEventListener(type, (e) => {
        const heads = e.target.closest(HEADS);
        if (heads) touchedHeads = heads;
        else release();
    }, { passive: true }));

    // Petit écran : les titres se collent juste sous ce qui reste en haut.
    const bar = document.querySelector(".nx-top");
    new ResizeObserver(() => byId("app-next").style.setProperty("--nx-header", `${bar.getBoundingClientRect().height}px`)).observe(bar);
}

/* Tablette et ordinateur : les boutons d'accès direct suivent aussi, s'il y a des scènes hors de l'écran. */

const followed = new WeakMap(); // colonnes -> position déjà prise en compte
let jumpFrame = 0;

// Marque les scènes visibles et renvoie la position qui les centre dans la ligne.
function syncJump(track) {
    const row = track.parentElement.querySelector(".nx-jump");
    followed.set(track, track.scrollLeft);
    row?.classList.toggle("hidden", track.scrollWidth <= track.clientWidth + 1);
    if (!row?.offsetParent) return null;
    const columns = [...track.children];
    const view = track.getBoundingClientRect();
    const box = row.getBoundingClientRect();
    let from = Infinity;
    let to = -Infinity;
    let total = 0;
    const shares = columns.map((column) => {
        const { left, right, width } = column.getBoundingClientRect();
        return Math.max(0, Math.min(right, view.right) - Math.max(left, view.left)) / width;
    });
    let center = 0;
    shares.forEach((share, i) => {
        const btn = row.children[i];
        const shown = share > 0.6;
        if (shown !== btn.hasAttribute("aria-current")) btn.toggleAttribute("aria-current", shown);
        if (shown) btn.setAttribute("aria-current", "true");
        if (!share) return;
        const { left, right } = btn.getBoundingClientRect();
        // Moyenne pondérée par la part visible : la ligne avance en même temps que les colonnes.
        center += share * ((left + right) / 2);
        total += share;
        if (!shown) return;
        from = Math.min(from, left);
        to = Math.max(to, right);
    });
    if (!total) return null;
    const margin = 18;
    let shift = center / total - (box.left + box.width / 2);
    if (from < Infinity) {
        shift = Math.max(shift, to - box.right + margin); // les scènes visibles entières dans la ligne
        shift = Math.min(shift, from - box.left - margin);
    }
    return Math.max(0, Math.min(row.scrollWidth - row.clientWidth, row.scrollLeft + shift));
}

function placeJump(track) {
    const left = syncJump(track);
    if (left !== null) track.parentElement.querySelector(".nx-jump").scrollLeft = left;
}

// Rattrape la position en douceur si la ligne avait été déplacée à la main.
function followJump(track) {
    if (Math.abs(track.scrollLeft - (followed.get(track) ?? -1)) < 1) return;
    cancelAnimationFrame(jumpFrame);
    const step = () => {
        const target = track.isConnected ? syncJump(track) : null;
        if (target === null) return;
        const row = track.parentElement.querySelector(".nx-jump");
        const gap = target - row.scrollLeft;
        if (Math.abs(gap) < 2) {
            row.scrollLeft = target;
            return;
        }
        row.scrollLeft += Math.sign(gap) * Math.max(1, Math.abs(gap) * 0.35);
        jumpFrame = requestAnimationFrame(step);
    };
    step();
}

function initJumpFollow() {
    const main = byId("nx-main");
    main?.addEventListener("scroll", (e) => {
        if (e.target.matches?.(".nx-columns")) followJump(e.target);
    }, { capture: true, passive: true });
    // Un doigt posé sur la ligne garde la main.
    main?.addEventListener("pointerdown", (e) => {
        if (e.target.closest(".nx-jump")) cancelAnimationFrame(jumpFrame);
    });
    window.addEventListener("resize", () => main?.querySelectorAll(".nx-columns").forEach((track) => {
        headsOf(track).scrollLeft = track.scrollLeft;
        placeJump(track);
    }));
}

// Le cœur retiré disparaît s'il n'y a pas de clash : le focus passe à l'étoile d'à côté.
function focusStar() {
    byId("nx-sheet").querySelector('[data-nx="rate"][data-value="5"]')?.focus({ preventScroll: true });
}

// Après un rendu, remet le focus et le défilement horizontal où ils étaient.
function keepPlace(render) {
    const main = byId("nx-main");
    const active = document.activeElement?.closest?.("#app-next [data-nx]");
    const box = active?.closest("#nx-sheet, #nx-decide") || byId("app-next");
    const { nx, key, value } = active?.dataset || {};
    const dayOf = (el) => el.closest(".nx-day-section").dataset.day;
    const grids = new Map([...main.querySelectorAll(".nx-scroll")].map((g) => [dayOf(g), g.scrollLeft]));
    const jumps = new Map([...main.querySelectorAll(".nx-jump")].map((row) => [dayOf(row), row.scrollLeft]));
    const { scrollTop } = main;
    render();
    main.scrollTop = scrollTop;
    main.querySelectorAll(".nx-scroll").forEach((g) => {
        if (grids.has(dayOf(g))) g.scrollLeft = grids.get(dayOf(g));
    });
    main.querySelectorAll(TRACKS).forEach((track) => {
        headsOf(track).scrollLeft = track.scrollLeft;
        const row = track.parentElement.querySelector(".nx-jump");
        if (!row) return;
        if (jumps.has(dayOf(track))) {
            row.scrollLeft = jumps.get(dayOf(track));
            syncJump(track);
        } else placeJump(track);
    });
    if (!active || active.isConnected) return;
    const same = [...box.querySelectorAll(`[data-nx="${nx}"]`)]
        .find((el) => el.dataset.key === key && el.dataset.value === value);
    same?.focus({ preventScroll: true });
}

// Ajouter ou enlever un jour ne déplace pas celui qu'on est en train de lire.
function keepVisibleDay(render) {
    const sections = () => [...byId("nx-main").querySelectorAll(".nx-day-section")];
    if (!wideScreen.matches && currentPage()) {
        forgetPlace();
        render();
        return;
    }
    const top = topBar().getBoundingClientRect().bottom;
    const reading = page().scrollTop > 0 ? sections().find((s) => s.getBoundingClientRect().bottom > top) : null;
    const { day } = reading?.dataset || {};
    const before = reading?.getBoundingClientRect().top;
    render();
    if (!reading) return;
    const after = sections().find((s) => s.dataset.day === day);
    page().scrollTop = after ? page().scrollTop + after.getBoundingClientRect().top - before : 0;
}

function scrollToNowOnce() {
    if (view.scrolledToNow || (!wideScreen.matches && currentPage()) || view.layout !== "timeline" || view.compact) return;
    const target = byId("nx-main").querySelector(".nx-hour.is-live, .nx-grid-now");
    if (!target) return;
    view.scrolledToNow = true;
    if (target.matches(".nx-grid-now")) target.scrollIntoView({ block: "center", inline: "nearest" });
    else target.scrollIntoView({ block: "start" });
}

export function renderNouvelle() {
    if (!byId("nx-main")) return;
    selectDefaultDay();
    const ctx = buildContext();
    keepPlace(() => {
        const main = byId("nx-main");
        renderHeader();
        main.classList.toggle("nx-main--wide", ["cartes", "timeline"].includes(view.layout));
        if (view.layout === "programme") {
            const count = keepWhoRow(() => {
                main.innerHTML = `${printButtonHtml()}<div class="nx-programme"></div>`;
                const box = main.querySelector(".nx-programme");
                const shown = renderProgramme(box, { onOpenBand: openSheet });
                const days = box.querySelectorAll(".programme-day").length;
                box.classList.toggle("has-days", days > 1);
                box.style.setProperty("--nx-day-count", days);
                return shown;
            });
            updateFilterCounters(count, "Voir mon programme");
            renderFilters("Voir mon programme", plural(count, "concert") + estimatedText());
        } else {
            const filtered = filterLineupBands();
            updateFilterCounters(filtered.length);
            renderFilters(filtered.length ? `Voir ${filtered.length > 1 ? `les ${filtered.length} groupes` : "le groupe"}` : "Aucun groupe", filtered.length ? plural(filtered.length) + estimatedText() : "Aucun groupe");
            main.innerHTML = listHtml(filtered, ctx);
        }
        renderDecide(ctx);
        renderPage();
        renderSheet(ctx);
    });
    fitNames();
    markOpenBand();
    scrollToNowOnce();
    markReadingDay();
}

/* ---------- Actions ---------- */

function changeDays(change) {
    change(state.selectedDays);
    view.autoDay = null;
    if (currentPage() !== "decide") closePage(); // « À décider » suit les jours, les autres pages non
    keepVisibleDay(notifyUiUpdate);
}

// Colonne des filtres : l'effet est immédiat, la liste repart du haut. RO ne suit que les jours :
// un autre choix montre les groupes, comme la recherche.
function filterFromColumn({ nx, value }, run) {
    const reset = nx === "reset" || nx === "f-reset";
    const days = nx === "f-day" || (reset && value === "jours");
    if (!days && !reset && view.layout === "programme") view.layout = view.lastList;
    if (days) {
        view.autoDay = null;
        keepVisibleDay(run);
        return;
    }
    run();
    page().scrollTop = 0;
}

const ACTIONS = {
    ...FILTER_ACTIONS,
    ...PAGE_ACTIONS,
    menu: (_, btn) => openMenu(btn),
    editions: (_, btn) => openEditions(btn),
    edition: ({ value }) => {
        closeBubble(true);
        if (value === getEditionId()) return;
        page().scrollTop = 0;
        forgetPlace();
        activateEdition(value);
    },
    top: () => {
        closePage();
        page().scrollTop = 0;
    },
    profile: () => togglePage("compte"),
    print: () => currentPage() === "impression" ? closePage({ refocus: true }) : openPrintModal(),
    classic: toggleUiMode,
    install: () => byId("install-pwa-btn")?.click(),
    "restore-all": handleRestoreAllTrash,
    "close-sheet": closeSheet,
    open: ({ key }, btn) => openSheet(key, Boolean(btn.closest("#nx-decide"))),
    keep: ({ key, value }, btn) => {
        handleKeepOnly(key, [value]); // même question et même effet que dans RO
        if (!btn.isConnected && document.activeElement === document.body) byId("nx-decide").focus({ preventScroll: true });
    },
    "decide-all": ({ value }, btn) => {
        const before = btn.getBoundingClientRect().top;
        toggleInSet(view.decideAll, value);
        renderNouvelle();
        if (view.decideAll.has(value)) return;
        // Repliée, la liste remonte : le bouton reste sous la souris.
        const box = byId("nx-decide");
        (wideScreen.matches ? box : page()).scrollTop += box.querySelector(`[data-nx="decide-all"][data-value="${value}"]`).getBoundingClientRect().top - before;
    },
    ro: ({ key }) => handleToggleRunningOrder(key),
    rate: ({ key, value }) => handleRateBand(key, Number(value)),
    stamps: (_, btn) => openStamps(btn),
    "stamp-pick": ({ key, value }) => {
        handleToggleHeart(key, value); // la couleur déjà choisie s'enlève
        closeBubble(true);
        if (!findOpener()) focusStar();
    },
    clashes: (_, btn) => openClashes(btn),
    crew: (_, btn) => openCrew(btn),
    seen: ({ key }) => handleToggleSeen(key),
    hide: ({ key }) => {
        if (view.sheetKey === key) closeSheet();
        handleToggleTrash(key);
    },
    comment: ({ key }) => {
        openCommentModal(key);
        // L'en-tête de la fenêtre prend la couleur de la scène, comme la fiche.
        const item = getLineup().find((b) => getBandKey(b) === key);
        if (item) byId("comment-modal").querySelector(".modal-header").className = `modal-header ${getStage(item.stage).theme}`;
    },
    jump: ({ value }, el) => {
        const track = el.closest(".nx-day-section").querySelector(".nx-columns");
        const column = [...track.children].find((c) => c.dataset.stage === value);
        track.scrollTo({ left: column.offsetLeft - track.firstElementChild.offsetLeft, behavior: "smooth" });
    },
    light: () => {
        view.light = !view.light;
        writeStorage(STORAGE_KEYS.nextLight, view.light ? "1" : "0");
        applyUiMode();
        renderNouvelle();
    },
    // Souris et clavier : chaque clic ajoute ou enlève un jour ; aucun = tous les jours. Au doigt : initDayPress.
    day: ({ value }) => changeDays((days) => toggleInSet(days, value)),
    "all-days": () => {
        state.selectedDays.clear();
        notifyUiUpdate();
    },
    layout: ({ value }) => {
        view.layout = value;
        if (value !== "programme") view.lastList = value;
        view.scrolledToNow = false;
        page().scrollTop = 0;
        // Les colonnes d'une vue ne sont pas celles d'une autre : on repart de la première.
        byId("nx-main").querySelectorAll(".nx-scroll").forEach((el) => { el.scrollLeft = 0; });
        writeStorage(STORAGE_KEYS.nextGroupes, value);
        renderNouvelle();
    },
    compact: ({ value }, btn) => {
        view.compact = !view.compact;
        writeStorage(STORAGE_KEYS.nextCompact, view.compact ? "1" : "0");
        view.scrolledToNow = wideScreen.matches;
        if (!wideScreen.matches) {
            renderNouvelle();
            return;
        }
        // La grille change de hauteur : l'heure lue reste en haut, sous les titres.
        const main = byId("nx-main");
        const grid = () => [...main.querySelectorAll(".nx-day-section")].find((s) => s.dataset.day === value).querySelector(".nx-grid .nx-grid-body").getBoundingClientRect();
        const line = btn.getBoundingClientRect().bottom;
        const before = grid();
        const read = Math.max(0, (line - before.top) / before.height);
        renderNouvelle();
        const after = grid();
        main.scrollTop += read ? after.top + read * after.height - line : after.top - before.top;
    },
    tab: ({ value }) => {
        closeSheet();
        if (value === (currentPage() || "groupes")) page().scrollTop = 0;
        else if (value === "groupes") closePage();
        else openPage(value);
    }
};

const LONG_PRESS_MS = 450;
const LONG_PRESS_MOVE = 10;

// Jours au doigt : un appui court choisit ce jour seul, ou l'enlève s'il est déjà choisi ;
// un appui long l'ajoute ou l'enlève. Aucun jour choisi = tous les jours.
function initDayPress() {
    const box = byId("nx-days");
    if (!box) return;
    let press = null;

    const stopWaiting = () => {
        clearTimeout(press?.timer);
        if (press) press.timer = null;
    };
    const longPress = () => {
        stopWaiting();
        press.done = true;
        navigator.vibrate?.(15);
        const { day } = press;
        changeDays((days) => toggleInSet(days, day));
    };

    document.addEventListener("pointerdown", (e) => {
        if (!e.isPrimary) {
            stopWaiting(); // deuxième doigt
            return;
        }
        stopWaiting();
        const btn = e.target.closest?.("#nx-days button");
        press = btn && e.pointerType !== "mouse" ? { id: e.pointerId, day: btn.dataset.value, x: e.clientX, y: e.clientY, done: false } : null;
        if (press) press.timer = setTimeout(longPress, LONG_PRESS_MS);
    });
    document.addEventListener("pointermove", (e) => {
        if (press?.timer && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > LONG_PRESS_MOVE) stopWaiting();
    });
    document.addEventListener("pointerup", (e) => {
        if (e.pointerId !== press?.id) return;
        stopWaiting();
        const ended = press;
        setTimeout(() => { if (press === ended) press = null; }, 500); // le clic, s'il y en a un, arrive avant
    });
    document.addEventListener("pointercancel", (e) => {
        if (e.pointerId !== press?.id) return;
        stopWaiting();
        press = null;
    });
    // Le menu du système peut arriver avant notre délai : c'est déjà un appui long.
    box.addEventListener("contextmenu", (e) => {
        if (!press) return;
        e.preventDefault();
        if (press.timer) longPress();
    });
    // Un clic sans doigt posé (clavier, lecteur d'écran) garde le comportement de la souris.
    box.addEventListener("click", (e) => {
        if (!press || e.detail === 0) return;
        e.stopPropagation();
        const { day, done } = press;
        press = null;
        if (done) return;
        changeDays((days) => {
            if (days.delete(day)) return;
            days.clear();
            days.add(day);
        });
    });
}

// Un doigt resté longtemps ou qui a glissé sur une carte ne l'ouvre pas.
function initCardPress() {
    let press = null;
    const main = byId("nx-main");
    main?.addEventListener("pointerdown", (e) => {
        press = e.pointerType === "mouse" ? null : { at: e.timeStamp, x: e.clientX, y: e.clientY };
    }, { passive: true });
    main?.addEventListener("click", (e) => {
        const start = press;
        press = null;
        if (!start || e.detail === 0 || !e.target.closest(".nx-card")) return;
        const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y) > LONG_PRESS_MOVE;
        if (moved || e.timeStamp - start.at > LONG_PRESS_MS) e.stopPropagation();
    });
}

// Bouton retour du téléphone (Chrome) : il ferme d'abord ce qui est ouvert, comme Échap. Ailleurs, il garde son rôle habituel.
function initBackButton() {
    if (!("CloseWatcher" in window)) return;
    let watcher = null;
    const isOpen = () => isNouvelle() && !wideScreen.matches && Boolean(byId("nx-bubble") || view.sheetKey || currentPage()
        || isFiltersOpen() || document.querySelector("#app-modals > .modal-backdrop:not(.hidden)"));
    const sync = () => {
        if (isOpen() && !watcher) {
            watcher = new CloseWatcher();
            watcher.onclose = () => {
                watcher = null;
                (document.activeElement || document.body).dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
                sync();
            };
        } else if (watcher && !isOpen()) {
            watcher.destroy();
            watcher = null;
        }
    };
    window.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && watcher && e.isTrusted) e.preventDefault(); // déjà traité par nos écouteurs
    }, true);
    ["click", "keydown"].forEach((type) => window.addEventListener(type, () => setTimeout(sync), true));
}

export function initNouvelle() {
    initWindows();
    initPages();
    initDayPress();
    initCardPress();
    initReadingDay();
    initCardNames();
    initBubble();
    initHeadsSync();
    initJumpFollow();
    initBackButton();
    byId("app-next")?.addEventListener("click", (e) => {
        if (e.target.id === "nx-sheet") {
            closeSheet();
            return;
        }
        if (e.target.id === "nx-filters") {
            FILTER_ACTIONS["close-filters"]();
            return;
        }
        const target = e.target.closest("[data-nx]");
        if (!target) return;
        const { nx } = target.dataset;
        if (target.closest(".nx-bubble--menu")) closeBubble(true);
        const run = () => ACTIONS[nx]?.(target.dataset, target);
        // Choisir une vue ou un filtre quitte la page ouverte au milieu.
        if (nx === "layout" || nx === "reset" || (nx.startsWith("f-") && nx !== "f-fold")) closePage();
        if (target.closest("#nx-side") && nx !== "f-fold") filterFromColumn(target.dataset, run);
        else run();
    });
    byId("nx-search-input")?.addEventListener("input", (e) => {
        state.searchQuery = e.target.value;
        // Une recherche lancée depuis une page ou Running Order montre les groupes.
        if (state.searchQuery) {
            closePage();
            if (view.layout === "programme") view.layout = view.lastList;
        }
        renderNouvelle();
        if (!wideScreen.matches) page().scrollTop = 0; // les résultats, pas le milieu de la liste d'avant
    });
    // Grand écran : la page ne défile plus, les touches de défilement vont à la colonne du milieu.
    document.addEventListener("keydown", (e) => {
        const scrolls = ["PageDown", "PageUp", "Home", "End", "ArrowDown", "ArrowUp", " "].includes(e.key);
        if (scrolls && isNouvelle() && wideScreen.matches && e.target === document.body) byId(currentPage() ? "nx-page" : "nx-main").focus({ preventScroll: true });
    });
    arrangePages();
    wideScreen.addEventListener("change", () => {
        closeBubble();
        arrangePages();
        if (view.sheetKey) placeSheet();
        if (isNouvelle()) renderNouvelle();
    });
    // Le direct (« En cours », ligne de l'heure, Mon programme) et la page ouverte avancent seuls.
    setInterval(() => {
        if (!isNouvelle() || state.access !== "active") return;
        renderPage();
        const start = getEditionStartTime();
        if (start !== null && currentTime() >= start - 6 * 3600000 && currentTime() < (getEditionEndTime() ?? 0)) renderNouvelle();
    }, 30000);
}

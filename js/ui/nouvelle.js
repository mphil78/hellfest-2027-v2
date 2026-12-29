// Nouvelle interface, en test : une autre présentation des mêmes données, activée appareil par appareil.
// L'impression et les formulaires (compte, commentaire…) sont ceux de
// l'interface actuelle, habillés par css/nouvelle.css ; seuls l'en-tête, les listes, les cartes, les grilles
// et la fiche d'un groupe sont propres à celle-ci.
import { BRAND_LOGOS } from "../config/brandLogos.js";
import { DECIDE_TITLE, HEART_COLORS, HEART_STAMPS, STORAGE_KEYS } from "../config/uiConstants.js";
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
import { currentTime, formatMinutesLabel, getConcertSpan, getDayConflictBands } from "../utils/time.js";
import { activeDays, countActiveFilters, filterLineupBands, toggleInSet, updateFilterCounters } from "./filters.js";
import { CHEVRON, FILTER_ACTIONS, TICK, isFiltersOpen, renderFilters } from "./nouvelleFiltres.js";
import { applyWindowTexts, initWindows } from "./nouvelleFenetres.js";
import { activateEdition } from "./editionSwitcher.js";
import { getEditionEndTime, getEditionStartTime } from "./header.js";
import { openCommentModal } from "./modals.js";
import { ME, getChosen, getFriends, holesOf, isRoOn, picksOf, setRo, shownPeople, toggleAllFriends, togglePerson } from "./nouvellePersonnes.js";
import { PAGE_ACTIONS, arrangePages, closePage, currentPage, forgetPlace, initPages, openPage, renderPage, togglePage } from "./nouvellePages.js";
import { isPrintModalOpen, openPrintModal } from "./print.js";
import { formatDelay } from "./programme.js";

const GRID_PX_PER_MIN = 1.8;
const byId = (id) => document.getElementById(id);
// Grand écran : colonnes fixes (filtres, vues, fiche ou « Infos planning »), pages au milieu. En dessous : barre du bas, menu ☰,
// pages en pleine page (ui/nouvellePages.js ; règles « Grand écran » et « Petit écran » dans css/nouvelle.css).
export const wideScreen = window.matchMedia("(min-width: 1000px)");
// Ce qui défile vers le bas : la page ou, sur grand écran, la colonne du milieu.
const page = () => wideScreen.matches ? byId("nx-main") : document.scrollingElement;
// Ce qui reste en haut : l'en-tête et, sur petit écran, la ligne des vues avec lui.
const topBar = () => document.querySelector(wideScreen.matches ? ".nx-header" : ".nx-top");

// « Par jour » est la liste ; « Par scène » montre des cartes ou une timeline. La première est celle par défaut.
const SCENE_LAYOUTS = ["cartes", "timeline"];
const LAYOUTS = ["liste", ...SCENE_LAYOUTS];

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
// La vue « Running Order » est devenue un filtre de « Par jour ».
if (readStorage(STORAGE_KEYS.nextGroupes) === "programme") {
    writeStorage(STORAGE_KEYS.nextGroupes, "liste");
    setRo(true);
}

const view = {
    layout: savedChoice(STORAGE_KEYS.nextGroupes, LAYOUTS),
    scene: savedChoice(STORAGE_KEYS.nextScene, SCENE_LAYOUTS), // ce que montre « Par scène »
    searching: false, // petit écran : le champ a pris la place des jours
    compact: readStorage(STORAGE_KEYS.nextCompact) === "1", // option de la Timeline
    light: readStorage(STORAGE_KEYS.nextLight) === "1",
    sheetKey: null,
    decideAll: new Set(), // listes d'« Infos planning » dépliées
    defaultDayFor: null, // édition pour laquelle un jour a été présélectionné
    autoDay: null,
    scrolledToNow: false
};
if (view.layout !== "liste") view.scene = view.layout;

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
    view.searching = false;
    state.uiMode = isNouvelle() ? "actuelle" : "nouvelle";
    if (isNouvelle() && state.roFilters.delete("my-ro")) setRo(true); // ce filtre est ici le bouton Running Order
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
    const users = Object.values(state.allUsersData);
    return { me, users, friends: users.filter((u) => u !== me), clashes, now: currentTime() };
}

function describe(item, { me, users, friends, clashes, now }) {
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
        friends: friends.filter((u) => u.runningOrder?.[key]).map((u) => u.nickname),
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

const friendsLabel = (n) => `${n} ami${n > 1 ? "s" : ""}`;

// Les prénoms des amis qui y vont : trois au plus, pour que les lignes gardent une hauteur proche.
const FRIENDS_MAX = 3;

function friendsHtml({ friends }) {
    const more = friends.length - FRIENDS_MAX;
    return friends.slice(0, FRIENDS_MAX).map((name) => `<span class="nx-friend">${escapeHtml(name)}</span>`).join("")
        + (more > 0 ? `<span class="nx-friend" title="${escapeHtml(friends.slice(FRIENDS_MAX).join(", "))}">+${more}</span>` : "");
}

function marks(b) {
    return [
        tags(b),
        b.rating ? `<span class="nx-mark-star">★ ${b.rating}</span>` : "",
        friendsHtml(b)
    ].join("");
}

const clashHtml = (b, className) => clashButtonHtml(b.key, b.clash.map(getBandKey), className);
const rowClasses = (b) => `${b.palette} ${b.clash.length ? "has-clash" : ""} ${b.inRo ? "is-mine" : ""} ${b.hidden ? "is-hidden-band" : ""} ${b.item.cancelled ? "is-cancelled" : ""}`;

/* ---------- Par jour ---------- */

// Un groupe par ligne, dans l'ordre des horaires. note : « encore 20 min », pendant le festival.
function groupRowHtml(b, { note = "", past = false } = {}) {
    return `
        <article class="nx-row ${rowClasses(b)} ${past ? "is-past" : ""}">
            <button type="button" class="nx-row-main" data-nx="open" data-key="${b.key}">
                <span class="nx-row-time">${escapeHtml(b.item.start || "?")}<small>${escapeHtml(b.item.end || "")}</small></span>
                <span class="nx-row-text">
                    <span class="nx-row-name">${escapeHtml(b.item.band)}</span>
                    <span class="nx-meta"><span class="nx-square"></span><span>${escapeHtml(b.item.stage)}</span>${note ? `<span>${note}</span>` : ""}${marks(note ? { ...b, live: false } : b)}</span>
                </span>
            </button>
            ${clashHtml(b)}
            ${toggleButton(b, "nx-add")}
        </article>`;
}

function sortByTime(bands) {
    const order = getStageOrder();
    return [...bands].sort((a, b) => (a.span.s ?? Infinity) - (b.span.s ?? Infinity) || order.indexOf(a.item.stage) - order.indexOf(b.item.stage));
}

// Les trous n'ont de sens que pour une seule personne.
const shownHoles = (day) => {
    const people = shownPeople();
    return people.length === 1 && !state.showHiddenOnly ? holesOf(people[0], day) : [];
};
const holeText = ({ s, e }) => `Trou de ${formatDelay((e - s) * 60000)}`;

function listDayHtml(bands, { now }) {
    const holes = new Map(shownHoles(bands[0].item.day).map((hole) => [hole.e, hole]));
    return `<div class="nx-rows">${sortByTime(bands).map((b) => {
        const hole = holes.get(b.span.s);
        holes.delete(b.span.s);
        return (hole ? `<p class="nx-hole">${holeText(hole)}</p>` : "") + groupRowHtml(b, { past: b.span.endAt <= now });
    }).join("")}</div>`;
}

// Pendant le festival, en haut de « Par jour » : ce qui joue et la suite, avec les filtres choisis, sauf les jours.
const NEXT_MAX = 4;

function liveHtml(ctx) {
    const spans = getLineup().filter((b) => !b.cancelled).map(getConcertSpan).filter(({ startAt, endAt }) => startAt && endAt);
    const live = ctx.now >= Math.min(...spans.map((s) => s.startAt)) && ctx.now < Math.max(...spans.map((s) => s.endAt));
    if (!live || state.showHiddenOnly || state.searchQuery.trim()) return "";
    const bands = filterLineupBands({ selectedDays: new Set() }).map((b) => describe(b, ctx)).filter((b) => !b.item.cancelled);
    const playing = sortByTime(bands.filter((b) => b.live));
    const next = bands.filter((b) => b.span.startAt > ctx.now).sort((a, b) => a.span.startAt - b.span.startAt).slice(0, shownPeople().length === 1 ? 1 : NEXT_MAX);
    const block = (title, list, note) => list.length ? `<h2 class="nx-title">${title}</h2><div class="nx-rows">${list.map((b) => groupRowHtml(b, { note: note(b.span) })).join("")}</div>` : "";
    const html = block("En ce moment", playing, ({ endAt }) => `encore ${formatDelay(endAt - ctx.now)}`)
        + block("Ensuite", next, ({ startAt }) => `dans ${formatDelay(startAt - ctx.now)}`);
    return html && `<section class="nx-live" aria-label="En direct">${html}</section>`;
}

/* ---------- Par scène ---------- */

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
        crew.length && `dans le programme de ${friendsLabel(crew.length)}`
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

// Deux lettres quand la colonne est trop étroite : WARZONE donne WA, MS 1 donne M1. fitStageTitles choisit.
function stageTitleHtml(stage, count) {
    const { shortName, theme } = getStage(stage);
    const digit = shortName.match(/\d$/)?.[0];
    const code = digit ? shortName[0] + digit : shortName.slice(0, 2);
    return `<h3 class="nx-column-title nx-grid-stage ${theme}" title="${escapeHtml(stage)}"><span class="nx-sr">${escapeHtml(stage)}</span><span class="nx-stage-name" data-full="${escapeHtml(stage)}" data-short="${escapeHtml(shortName)}" data-code="${escapeHtml(code)}" aria-hidden="true">${escapeHtml(stage)}</span><span class="nx-stage-count">${count}</span></h3>`;
}

// Timeline : grille à l'échelle, qui défile. Option Compact : toutes les scènes dans la largeur de l'écran.
function gridDayHtml(bands, { now }) {
    const fit = view.compact;
    const timed = bands.filter((b) => b.span.s !== null && b.span.e !== null);
    if (!timed.length) return listDayHtml(bands, { now });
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
    // Les trous sont hors des colonnes : une bande d'un bord à l'autre, sous les groupes.
    const holes = shownHoles(bands[0].item.day)
        .map((hole) => ({ hole, top: Math.max(hole.s, start), bottom: Math.min(hole.e, end) }))
        .filter(({ top, bottom }) => bottom > top)
        .map(({ hole, top, bottom }) => `<div class="nx-grid-hole" style="top:${pct(top - start)};height:${pct(bottom - top)}"><span>${holeText(hole)}</span></div>`).join("");
    // Les noms restent sous l'en-tête jusqu'à la fin de la grille du jour, qui les emmène avec elle.
    return `<div class="nx-grid-day ${fit ? "nx-grid-day--fit" : ""}" style="--nx-stages:${stages.length}">
        <div class="nx-grid-heads"><div class="nx-grid-inner"><div class="nx-grid-ruler">${compactCellHtml(bands[0].item.day)}</div>${heads}</div></div>
        <div class="nx-grid nx-scroll ${fit ? "nx-grid--fit" : ""}" tabindex="0" role="region" aria-label="Grille des scènes"><div class="nx-grid-inner">
            <div class="nx-grid-ruler"><div class="nx-grid-body" style="${bodyStyle}">${hours}</div></div>
            ${holes ? `<div class="nx-grid-holes">${holes}</div>` : ""}${columns}
        </div></div>
    </div>${untimed.length ? listDayHtml(untimed, { now }) : ""}`;
}

/* ---------- Colonne de droite sans groupe choisi : « Infos planning », pour les jours filtrés ---------- */

const CLASH_MAX = 5;
const CREW_MAX = 6;
const UNRATED_MAX = 4;

function decideRowHtml(b, { several, extra = "", button = "" } = {}) {
    const day = several ? `${dayLabel(b.item.day)}, ` : "";
    return `<li class="${b.palette}"><button type="button" class="nx-decide-band" data-nx="open" data-key="${b.key}"><span class="nx-square"></span><span><strong>${escapeHtml(b.item.band)}</strong><span>${escapeHtml(day)}${b.time}, ${escapeHtml(b.item.stage)}</span>${extra ? `<span class="nx-decide-crew">${escapeHtml(extra)}</span>` : ""}</span></button>${button}</li>`;
}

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

    // Mes trous, un bloc par jour, seulement quand mon Running Order est affiché.
    const holes = shownPeople().includes(ME)
        ? days.map((day) => [day, holesOf(ME, day).filter(({ endAt }) => endAt > ctx.now)]).filter(([, list]) => list.length)
        : [];
    const holesHtml = holes.map(([day, list]) => `<div class="nx-decide-pair">${opts.several ? `<h4>${escapeHtml(day)}</h4>` : ""}<ul>${list.map((hole) => `<li class="nx-decide-hole"><strong>${formatMinutesLabel(hole.s)} – ${formatMinutesLabel(hole.e)}</strong><span class="nx-soft">${formatDelay((hole.e - hole.s) * 60000)}</span></li>`).join("")}</ul></div>`).join("");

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
        <h2 id="nx-decide-title">${DECIDE_TITLE}</h2>
        ${section("Clashs à trancher", list("clashes", pairs, CLASH_MAX, pairHtml, mine.length ? "Aucun clash, tout est réglé." : empty, (html) => html))}
        ${holes.length ? section("Tes trous", holesHtml) : ""}
        ${section("Tes amis y vont, pas toi", list("crew", crew, CREW_MAX, (b) => decideRowHtml(b, { ...opts, extra: b.crew.join(", ") }), "Aucun autre groupe pour l'instant."))}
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
        + section("Avis des amis", notes, (html) => `<ul>${html}</ul>`);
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
const openersOf = (key) => [...byId("nx-main").querySelectorAll(`[data-nx="open"][data-key="${key}"]`)];

// Volet : il couvre « Infos planning », les autres colonnes restent utilisables. Au-dessus de l'aperçu à imprimer, la fiche reste une fenêtre.
function placeSheet() {
    const docked = wideScreen.matches && !isPrintModalOpen();
    byId("nx-sheet").classList.toggle("is-docked", docked);
    document.body.classList.toggle("body-lock", !docked || isPrintModalOpen());
}

// Repère dans la page le groupe dont le volet est ouvert.
function markOpenBand() {
    byId("nx-main").querySelectorAll(".is-open").forEach((el) => el.classList.remove("is-open"));
    if (!view.sheetKey || !isDocked()) return;
    openersOf(view.sheetKey).forEach((el) => (el.closest("article") || el).classList.add("is-open"));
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

/* Bulle ouverte par un bouton (clashs ; tampons et amis d'une fiche ; festivals, menu, personnes) : au-dessus de lui, ou dessous s'il y a plus de place. */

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
    bubbleOpener = { nx: btn.dataset.nx, key: btn.dataset.key, inSheet, fixed: btn.closest(".nx-top") && btn };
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
    box.style.top = `${above ? anchor.top - box.offsetHeight : panel ? byId(isSearching() ? "nx-search-row" : "nx-days").getBoundingClientRect().top : anchor.bottom}px`;
    box.style.setProperty("--nx-arrow", `${middle - left}px`);
    btn.setAttribute("aria-expanded", "true");
    (box.querySelector('[aria-pressed="true"], [aria-checked="true"]') || box.querySelector("button") || box).focus({ preventScroll: true });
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
            ${row("print", `<svg width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS.print}"></path></svg>`, "Imprimer", "Ce que tu as filtré, sur papier ou en PDF")}
            ${row("light", icon(view.light ? "moon" : "sun", 28), view.light ? "Affichage sombre" : "Affichage clair")}
        </div>`
    });
}

/* Running Order : les personnes à cocher. Le menu reste ouvert ; il est mis à jour sur place (syncWho). */

function openWho(btn) {
    const person = ({ id, nickname }) => `<button type="button" role="checkbox" aria-checked="false" data-nx="who-pick" data-value="${escapeHtml(id)}"><span class="nx-check">${TICK}</span><strong>${escapeHtml(nickname)}</strong><small></small></button>`;
    openBubble(btn, {
        className: "nx-bubble--who",
        label: "Running Order de",
        html: `<div>${person({ id: ME, nickname: "Moi" })}<div class="nx-who-friends"><h3>Mes amis</h3><button type="button" data-nx="who-all"></button></div>${getFriends().map(person).join("")}</div>`
    });
    syncWho();
}

function syncWho() {
    const btn = byId("nx-who-btn");
    const friends = getFriends();
    const chosen = getChosen(friends);
    btn.hidden = !isRoOn() || !friends.length; // sans ami, il n'y a rien à choisir
    btn.querySelector(".nx-who-name").textContent = chosen[0].nickname;
    btn.querySelector(".nx-who-more").textContent = chosen.length > 1 ? `+${chosen.length - 1}` : "";
    btn.setAttribute("aria-label", `Running Order de ${chosen.map((p) => p.nickname).join(", ")}. Choisir les personnes`);
    btn.title = chosen.map((p) => p.nickname).join(", ");

    const box = document.querySelector(".nx-bubble--who");
    if (!box) return;
    const ids = chosen.map((p) => p.id);
    const bands = getLineup().filter((b) => !activeDays().size || activeDays().has(b.day));
    box.querySelectorAll('[data-nx="who-pick"]').forEach((el) => {
        const count = picksOf(el.dataset.value, bands).length;
        el.setAttribute("aria-checked", String(ids.includes(el.dataset.value)));
        el.querySelector("small").textContent = count;
        el.setAttribute("aria-label", `${el.querySelector("strong").textContent}, ${plural(count, "concert")}`);
    });
    box.querySelector('[data-nx="who-all"]').textContent = friends.every(({ id }) => ids.includes(id)) ? "Tout décocher" : "Tout cocher";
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
        const box = byId("nx-bubble");
        // Cocher une personne change la vue, qui peut défiler : son menu tient à la ligne des vues, il reste ouvert.
        if (box && !box.contains(e.target) && !box.matches(".nx-bubble--who")) closeBubble();
    }, { capture: true, passive: true });
    window.addEventListener("resize", () => closeBubble());
    byId("app-next").addEventListener("focusout", (e) => {
        const box = byId("nx-bubble");
        if (box?.contains(e.target) && e.relatedTarget && !box.contains(e.relatedTarget)) closeBubble();
    });
}

/* Un trait marque, dans la ligne des jours, celui qui est sous l'en-tête : s'il y en a plusieurs, et toujours sur grand écran.
   « Par jour » met les jours côte à côte sur grand écran : tous ceux de la rangée sont marqués. */

function markReadingDay() {
    const sections = [...byId("nx-main").querySelectorAll("section[data-day]")];
    let shown = [];
    if (sections.length > (wideScreen.matches ? 0 : 1) && !currentPage()) {
        const top = topBar().getBoundingClientRect().bottom + 1;
        const { scrollTop, clientHeight, scrollHeight } = page();
        const atEnd = scrollTop > 0 && scrollTop + clientHeight >= scrollHeight - 2;
        const topOf = (section) => section.getBoundingClientRect().top;
        const reading = (atEnd ? sections.at(-1) : sections.filter((s) => topOf(s) <= top).at(-1)) || sections[0];
        shown = sections.filter((s) => Math.abs(topOf(s) - topOf(reading)) < 1).map((s) => s.dataset.day);
    }
    [...byId("nx-days").children].forEach((btn) => {
        if (shown.includes(btn.dataset.value)) btn.setAttribute("aria-current", "true");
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

    // Le nombre ne compte pas les jours, déjà visibles en haut.
    const filters = countActiveFilters() - state.selectedDays.size;
    byId("nx-filters-open-count").textContent = filters || "";
    byId("nx-filter-count").textContent = filters;
    byId("nx-filter-count").classList.toggle("hidden", filters === 0);

    const input = byId("nx-search-input");
    if (input.value !== state.searchQuery) input.value = state.searchQuery;
    syncSearch();

    renderDays();
    renderViews();
}

/* Petit écran : la loupe ouvre le champ à la place des jours. Il y reste tant qu'un texte est tapé, et cherche dans tous les jours (activeDays). */

const isSearching = () => !wideScreen.matches && (view.searching || Boolean(state.searchQuery));

function syncSearch() {
    byId("app-next").classList.toggle("is-searching", isSearching());
    byId("nx-search-btn").setAttribute("aria-expanded", String(isSearching()));
}

function closeSearch() {
    view.searching = false;
    state.searchQuery = "";
    renderNouvelle(); // le jour choisi avant est toujours là
    page().scrollTop = 0;
    byId("nx-search-btn").focus({ preventScroll: true });
}

function emptyHtml() {
    const hiddenView = state.showHiddenOnly;
    const people = shownPeople();
    const noPicks = people.length > 0 && !people.some((id) => picksOf(id, getLineup()).length);
    const text = hiddenView ? "Aucun groupe masqué."
        : noPicks ? "Ton programme est encore vide : ajoute des groupes avec le bouton +."
            : people.length ? "Aucun concert ne correspond." : "Aucun groupe ne correspond.";
    return `
        <div class="nx-empty">
            <p>${text}</p>
            ${!hiddenView && !noPicks && activeDays().size ? `<button type="button" class="nx-btn" data-nx="all-days">Chercher dans tous les jours</button>` : ""}
            ${!hiddenView && people.length ? `<button type="button" class="nx-btn" data-nx="ro-off">Voir tous les groupes</button>` : `<button type="button" class="nx-btn" data-nx="reset">Tout réafficher</button>`}
        </div>`;
}

const baseTab = () => isRoOn() ? "ro" : "groupes";

// La ligne des vues ne défile pas avec elles, et la recherche garde le focus : rien n'y est recréé. Barre du bas : une page du menu n'y marque rien.
function renderViews() {
    const byStage = view.layout !== "liste";
    document.querySelectorAll('.nx-views [data-nx="layout"]').forEach((btn) => {
        const { value } = btn.dataset;
        btn.setAttribute("aria-pressed", String(!currentPage() && (value === "scene" ? byStage : value === view.layout)));
    });
    byId("nx-scene-views").classList.toggle("is-idle", !byStage);
    byId("nx-ro-switch").setAttribute("aria-checked", String(isRoOn()));
    const tab = [null, "impression"].includes(currentPage()) ? baseTab() : currentPage();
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

const plural = (n, word = "groupe") => `${n} ${word}${n > 1 ? "s" : ""}`;
const estimatedText = () => getEditionConfig()?.scheduleEstimated ? ", horaires simulés" : "";

// Dans la case vide de la grille, au-dessus des heures. Un par jour, ils changent ensemble.
const COMPACT_TITLE = "Compact : toutes les scènes à l'écran";
const compactCellHtml = (day) => `<button type="button" class="nx-compact-cell" data-nx="compact" data-value="${escapeHtml(day)}" aria-pressed="${view.compact}" aria-label="${COMPACT_TITLE}" title="${COMPACT_TITLE}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M12 4v16M2 12h7M6 8.5l3.5 3.5L6 15.5M22 12h-7M18 8.5L14.5 12l3.5 3.5"></path></svg></button>`;

function listHtml(filtered, ctx, word) {
    const banner = state.showHiddenOnly
        ? `<div class="nx-banner"><span>Tes groupes masqués. Les autres filtres sont ignorés.</span><button type="button" class="nx-btn" data-nx="restore-all">Tout restaurer</button></div>`
        : "";
    const byDay = view.layout === "liste";
    const dayBody = { liste: listDayHtml, cartes: cardsDayHtml, timeline: gridDayHtml }[view.layout];
    const days = getDays().filter((day) => filtered.some((b) => b.day === day));
    const sections = days.map((day) => {
        const bands = filtered.filter((b) => b.day === day).map((b) => describe(b, ctx));
        return `
            <section class="nx-day-section" data-day="${escapeHtml(day)}">
                <div class="nx-day-head"><h2 class="nx-title">${escapeHtml(day)}</h2>${weatherBadgeHtml(day)}<span class="nx-soft">${plural(bands.length, word)}</span></div>
                ${dayBody(bands, ctx)}
            </section>`;
    }).join("") || emptyHtml();
    if (!byDay) return banner + sections;
    return `${banner}${liveHtml(ctx)}<div class="nx-by-day ${days.length > 1 ? "has-days" : ""}" style="--nx-day-count:${days.length}">${sections}</div>`;
}

/* Par scène : la ligne des titres et les colonnes ont toujours la même position. Celle que l'on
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
    const target = byId("nx-main").querySelector(".nx-grid-now");
    if (!target) return;
    view.scrolledToNow = true;
    target.scrollIntoView({ block: "center", inline: "nearest" });
}

export function renderNouvelle() {
    if (!byId("nx-main")) return;
    selectDefaultDay();
    const ctx = buildContext();
    keepPlace(() => {
        const main = byId("nx-main");
        renderHeader();
        const filtered = filterLineupBands();
        const word = shownPeople().length ? "concert" : "groupe";
        const count = filtered.length;
        updateFilterCounters(count);
        renderFilters(count ? `Voir ${count > 1 ? `les ${count} ${word}s` : `le ${word}`}` : `Aucun ${word}`, count ? plural(count, word) + estimatedText() : `Aucun ${word}`);
        main.innerHTML = listHtml(filtered, ctx, word);
        renderDecide(ctx);
        renderPage();
        renderSheet(ctx);
    });
    syncWho();
    fitNames();
    markOpenBand();
    scrollToNowOnce();
    markReadingDay();
}

/* ---------- Actions ---------- */

function changeDays(change) {
    change(state.selectedDays);
    view.autoDay = null;
    if (currentPage() !== "decide") closePage(); // « Infos planning » suit les jours, les autres pages non
    keepVisibleDay(notifyUiUpdate);
}

// Colonne des filtres : l'effet est immédiat, la liste repart du haut.
function filterFromColumn({ nx, value }, run) {
    const reset = nx === "reset" || nx === "f-reset";
    const days = nx === "f-day" || (reset && value === "jours");
    if (days) {
        view.autoDay = null;
        keepVisibleDay(run);
        return;
    }
    run();
    page().scrollTop = 0;
}

// Allume ou éteint Running Order, ou change ses personnes : la vue repart du haut.
function changeRo(change) {
    change();
    closePage();
    forgetPlace();
    renderNouvelle();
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
    layout: ({ value }, btn) => {
        view.layout = value === "scene" ? view.scene : value;
        if (view.layout !== "liste") {
            view.scene = view.layout;
            writeStorage(STORAGE_KEYS.nextScene, view.scene);
        }
        view.scrolledToNow = false;
        page().scrollTop = 0;
        // Les colonnes d'une vue ne sont pas celles d'une autre : on repart de la première.
        byId("nx-main").querySelectorAll(".nx-scroll").forEach((el) => { el.scrollLeft = 0; });
        writeStorage(STORAGE_KEYS.nextGroupes, view.layout);
        renderNouvelle();
        // Petit écran : une seule icône, qui passe de l'une à l'autre ; celle que l'on vient de toucher a disparu.
        if (!btn.offsetParent) byId("nx-scene-views").querySelector('[aria-pressed="false"]').focus({ preventScroll: true });
    },
    who: (_, btn) => openWho(btn),
    "who-pick": ({ value }) => changeRo(() => togglePerson(value)),
    "who-all": () => changeRo(toggleAllFriends),
    "ro-switch": () => changeRo(() => setRo(!isRoOn())),
    "ro-off": () => changeRo(() => setRo(false)),
    search: () => {
        if (isSearching()) {
            closeSearch();
            return;
        }
        view.searching = true;
        syncSearch();
        byId("nx-search-input").focus({ preventScroll: true }); // tout de suite, sinon le clavier ne s'ouvre pas
    },
    compact: ({ value }, btn) => {
        view.compact = !view.compact;
        writeStorage(STORAGE_KEYS.nextCompact, view.compact ? "1" : "0");
        view.scrolledToNow = true;
        // La grille change de hauteur : l'heure lue reste en haut, sous les titres.
        const main = byId("nx-main");
        const grid = () => [...main.querySelectorAll(".nx-day-section")].find((s) => s.dataset.day === value).querySelector(".nx-grid .nx-grid-body").getBoundingClientRect();
        const line = btn.getBoundingClientRect().bottom;
        const before = grid();
        const read = Math.max(0, (line - before.top) / before.height);
        renderNouvelle();
        const after = grid();
        page().scrollTop += read ? after.top + read * after.height - line : after.top - before.top;
    },
    tab: ({ value }) => {
        closeSheet();
        if (!state.searchQuery) view.searching = false;
        syncSearch();
        if (value === (currentPage() || baseTab())) page().scrollTop = 0;
        else if (!["groupes", "ro"].includes(value)) openPage(value);
        else if (value === baseTab()) closePage();
        else changeRo(() => setRo(value === "ro"));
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

const isModalOpen = () => Boolean(document.querySelector("#app-modals > .modal-backdrop:not(.hidden)"));

// Bouton retour du téléphone (Chrome) : il ferme d'abord ce qui est ouvert, comme Échap. Ailleurs, il garde son rôle habituel.
function initBackButton() {
    if (!("CloseWatcher" in window)) return;
    let watcher = null;
    const isOpen = () => isNouvelle() && !wideScreen.matches && Boolean(byId("nx-bubble") || view.sheetKey || currentPage() || isSearching()
        || isFiltersOpen() || isModalOpen());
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
        if (nx === "reset") view.searching = false;
        if (nx === "layout" || nx === "reset" || (nx.startsWith("f-") && nx !== "f-fold")) closePage();
        if (target.closest("#nx-side") && nx !== "f-fold") filterFromColumn(target.dataset, run);
        else run();
    });
    byId("nx-search-input")?.addEventListener("input", (e) => {
        state.searchQuery = e.target.value;
        if (!wideScreen.matches) view.searching = true; // effacer le texte ne ferme pas le champ
        if (state.searchQuery) closePage(); // une recherche lancée depuis une page montre les groupes
        renderNouvelle();
        if (!wideScreen.matches) page().scrollTop = 0; // les résultats, pas le milieu de la liste d'avant
    });
    byId("nx-search-input")?.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !wideScreen.matches) e.target.blur(); // range le clavier, les résultats restent
    });
    // Échap ferme la recherche du petit écran, une fois fermé ce qui est ouvert au-dessus.
    window.addEventListener("keydown", (e) => {
        if (e.key !== "Escape" || !isNouvelle() || !isSearching() || byId("nx-bubble") || view.sheetKey || currentPage() || isFiltersOpen() || isModalOpen()) return;
        e.preventDefault();
        e.stopPropagation();
        closeSearch();
    }, true);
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
    // Le direct (« En ce moment », ligne de l'heure) et la page ouverte avancent seuls.
    setInterval(() => {
        if (!isNouvelle() || state.access !== "active") return;
        renderPage();
        const start = getEditionStartTime();
        if (start !== null && currentTime() >= start - 6 * 3600000 && currentTime() < (getEditionEndTime() ?? 0)) renderNouvelle();
    }, 30000);
}

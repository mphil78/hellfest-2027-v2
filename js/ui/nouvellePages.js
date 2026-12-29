// Pages du milieu de la nouvelle interface, sur grand écran seulement : Infos festival, Mon compte, Aide et Imprimer.
// Elles remplacent la vue entre les filtres et la colonne de droite. Leurs formulaires sont ceux des fenêtres communes,
// déplacés ici (initMoves) puis remis à leur place quand l'écran rétrécit ou que l'interface change : même code, mêmes id.
import { CHANGELOG, GUIDE } from "../config/changelog.js";
import { getDays, getEditionConfig, getLineup } from "../state/edition.js";
import { state } from "../state/store.js";
import { escapeHtml } from "../utils/helpers.js";
import { getConcertSpan, getDayDate } from "../utils/time.js";
import { closeAdminModal, fillAdmin, isAdminModalOpen } from "./admin.js";
import { closeFestivalModal, isFestivalModalOpen } from "./editionSwitcher.js";
import { getEditionEndTime, getEditionStartTime } from "./header.js";
import { closeAccountModal, fillAccount, isAccountModalOpen } from "./modals.js";
import { hasUnreadNews, markNewsRead } from "./news.js";
import { datesLabel, dayLabel, isNouvelle, syncPage, wideScreen } from "./nouvelle.js";
import { openAccountPanel } from "./nouvelleFenetres.js";
import { CHEVRON } from "./nouvelleFiltres.js";
import { closePrintModal, isPrintModalOpen, resetPrint, showPrintWindow } from "./print.js";

const byId = (id) => document.getElementById(id);
const DAY_MS = 86400000;
const NEWS_MAX = 5;
const PARENTS = { impression: "infos" }; // page où ramènent Échap et « Retour »

let current = null;
let opener = null;
let adminFilled = false;

export const isPageMode = () => isNouvelle() && wideScreen.matches;
export const currentPage = () => current;

/* ---------- Ossature ---------- */

const box = (title, html, className = "") => `<section class="nx-box ${className}"><h3 class="nx-section-title">${title}</h3>${html}</section>`;
const foldsHtml = (entries) => entries.map(([title, html], i) => `<details class="nx-details"${i ? "" : " open"}><summary>${escapeHtml(title)}</summary>${html}</details>`).join("");
const head = (title, line, end = "") => `<header class="nx-page-head"><div><h2 class="nx-page-title">${title}</h2><p class="nx-soft">${line}</p></div>${end}</header>`;

const newsHtml = (entries) => entries.map(({ title, date, items }) => `<details class="nx-details"><summary>${escapeHtml(title)}</summary><p class="nx-soft">${escapeHtml(date)}</p>${items.map((item) => `<p>${escapeHtml(item)}</p>`).join("")}</details>`).join("");

export function getPagesHtml() {
    return `
        <div data-page="infos" hidden>
            ${head(`<span id="nx-infos-name"></span>`, `<span id="nx-infos-place"></span>`, `<p id="nx-infos-countdown" class="nx-page-countdown"></p>`)}
            <div class="nx-boxes">
                <div>
                    ${box("Y aller", `<div class="nx-route-row"><div id="nx-slot-route" class="nx-slot"></div><button type="button" class="btn btn-secondary" data-nx="address">Mon adresse</button></div>`)}
                    ${box("Les jours", `<div id="nx-infos-days"></div>`)}
                </div>
                <div>
                    ${box("Météo sur place", `<div id="nx-slot-weather" class="nx-slot"></div><p id="nx-infos-no-weather"></p>`)}
                    ${box("Liens et impression", `
                        <a id="nx-infos-site" class="nx-more-row" target="_blank" rel="noopener noreferrer"><span><strong>Site officiel</strong><span id="nx-infos-site-label" class="nx-soft"></span></span>${CHEVRON}</a>
                        <button type="button" id="nx-infos-print" class="nx-more-row" data-nx="print"><span><strong>Imprimer ou enregistrer en PDF</strong><span class="nx-soft">Grille ou liste, avec tes choix</span></span>${CHEVRON}</button>`)}
                </div>
            </div>
        </div>
        <div data-page="impression" hidden>
            ${head("Imprimer", `<span id="nx-print-count"></span>`, `<button type="button" class="nx-text-btn" data-nx="page-back">Retour aux infos</button>`)}
            <div id="nx-slot-print" class="nx-box nx-print-page"></div>
        </div>
        <div data-page="compte" hidden>
            ${head("Mon compte", `Connecté en tant que <span id="nx-account-name"></span>`)}
            <div class="nx-boxes">
                ${box("Mes réglages", `<div id="nx-slot-settings" class="nx-slot"></div>`)}
                ${box("Mot de passe", `<div id="nx-slot-password" class="nx-slot"></div>`)}
                ${box("Les membres de la bande", `<p class="nx-soft">Visible par l'administrateur seulement</p><div id="nx-slot-admin"></div>`, "nx-box--wide nx-box--admin")}
                <section class="nx-box nx-box--wide nx-box--actions" aria-label="Autres actions">
                    <button type="button" id="nx-account-install" class="btn btn-secondary" data-nx="install">Installer l'appli</button>
                    <button type="button" class="btn btn-secondary" data-nx="classic">Revenir à l'interface actuelle</button>
                    <button type="button" class="btn btn-secondary" data-nx="logout">Se déconnecter</button>
                </section>
            </div>
        </div>
        <div data-page="aide" hidden>
            ${head("Aide", `<span id="nx-help-version">Festiv'All</span>`)}
            <div class="nx-boxes">
                ${box("Mode d'emploi", foldsHtml(GUIDE.map(([title, text]) => [title, `<p>${escapeHtml(text)}</p>`])))}
                ${box("Nouveautés", `
                    ${newsHtml(CHANGELOG.slice(0, NEWS_MAX)).replace("<details", "<details open")}
                    <div id="nx-help-older" hidden>${newsHtml(CHANGELOG.slice(NEWS_MAX))}</div>
                    <button type="button" class="nx-text-btn" data-nx="all-news" aria-expanded="false" aria-controls="nx-help-older">Voir toutes les nouveautés</button>`)}
            </div>
        </div>`;
}

/* ---------- Éléments partagés avec les fenêtres communes ---------- */

let moves = [];

function initMoves() {
    const one = (selector, slot) => [[document.querySelector(selector), slot]];
    moves = [
        ...one("#account-modal .modal-header + div", "nx-slot-settings"),
        ...one("#account-address-section", "nx-slot-settings"),
        ...one("#change-password-section", "nx-slot-password"),
        ...[...document.querySelectorAll("#admin-modal .modal-dialog > :not(.modal-header)")].map((el) => [el, "nx-slot-admin"]),
        ...one("#festival-route-box", "nx-slot-route"),
        ...one("#festival-weather-box", "nx-slot-weather"),
        ...one("#nx-print-panel", "nx-slot-print"),
        ...one("#print-preview-area", "nx-slot-print")
    ].map(([el, slot]) => {
        const home = document.createComment(slot);
        el.before(home);
        return { el, slot: byId(slot), home };
    });
}

// Range chaque élément du côté qui l'affiche. La recherche passe de l'en-tête à la ligne des vues.
function placeShared() {
    const wide = isPageMode();
    const active = document.activeElement;
    moves.forEach(({ el, slot, home }) => {
        if (wide && el.parentElement !== slot) slot.append(el);
        else if (!wide && el.parentElement === slot) home.after(el);
    });
    const search = byId("nx-search-row");
    if (wide) byId("nx-infos-btn").parentElement.before(search);
    else document.querySelector(".nx-header").append(search);
    if (active !== document.activeElement && active?.isConnected) active.focus({ preventScroll: true });
}

// Appelé quand la largeur ou l'interface change : ce qui était ouvert se retrouve sous sa forme de l'autre côté.
// Renvoie l'onglet à montrer sur petit écran.
export function arrangePages(tab) {
    const wide = isPageMode();
    const editing = document.activeElement?.closest("#account-address-section, #change-password-section")?.id || null;
    placeShared();
    if (!wide) {
        const was = current;
        current = null;
        showCurrent();
        if (!isNouvelle()) return tab;
        if (was === "compte") {
            openAccountPanel(editing); // la partie en cours de saisie reste dépliée
            byId("account-modal").classList.remove("hidden");
        } else if (was === "impression") showPrintWindow();
        else if (was) return "plus";
        return tab;
    }
    const from = isPrintModalOpen() ? "impression"
        : isAccountModalOpen() || isAdminModalOpen() ? "compte"
            : isFestivalModalOpen() || tab === "plus" ? "infos" : null;
    const filled = isAccountModalOpen(); // garde ce qui est en cours de saisie
    closePrintModal();
    closeAccountModal();
    closeAdminModal();
    closeFestivalModal();
    if (from) {
        current = from;
        adminFilled = false;
        if (from === "compte" && !filled) fillAccount();
        showCurrent();
    }
    return "groupes";
}

/* ---------- Ouvrir, fermer ---------- */

function showCurrent() {
    byId("app-next").classList.toggle("has-page", Boolean(current));
    byId("nx-page").querySelectorAll("[data-page]").forEach((el) => { el.hidden = el.dataset.page !== current; });
    const pressed = { "nx-infos-btn": ["infos", "impression"], "nx-profile-btn": ["compte"], "nx-help-btn": ["aide"] };
    Object.entries(pressed).forEach(([id, pages]) => {
        if (isPageMode()) byId(id).setAttribute("aria-pressed", String(pages.includes(current)));
        else byId(id).removeAttribute("aria-pressed");
    });
    syncPage();
}

export function openPage(page, focus = true) {
    if (!current) opener = document.activeElement;
    if (current === "compte" && page !== "compte") closeAdminModal(); // replie le QR code
    current = page;
    if (page === "compte") {
        adminFilled = false;
        fillAccount();
    }
    if (page === "impression") resetPrint();
    if (page === "aide") markNewsRead();
    showCurrent();
    renderPage();
    byId("nx-page").scrollTop = 0;
    if (focus) byId("nx-page").focus({ preventScroll: true });
}

// Revient à la vue (ou à la page d'où l'on vient). Faux si aucune page n'est ouverte.
export function closePage({ back = false, refocus = false } = {}) {
    if (!current) return false;
    const parent = back && PARENTS[current];
    if (parent) {
        openPage(parent, false);
        byId("nx-infos-print").focus({ preventScroll: true });
        return true;
    }
    if (current === "compte") closeAdminModal();
    current = null;
    showCurrent();
    if (refocus) (opener?.isConnected && opener !== document.body ? opener : byId("nx-main")).focus({ preventScroll: true });
    opener = null;
    return true;
}

export const togglePage = (page) => current === page ? closePage({ refocus: true }) : openPage(page);

/* ---------- Contenu ---------- */

function countdownHtml() {
    const start = getEditionStartTime();
    if (start > Date.now()) {
        const days = Math.round((new Date(start).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / DAY_MS); // en jours du calendrier
        return days ? `<strong>J-${days}</strong><span class="nx-soft">avant l'ouverture</span>` : `<strong>Jour J</strong>`;
    }
    return `<strong>${Date.now() < (getEditionEndTime() ?? 0) ? "C'est parti !" : "Terminé"}</strong>`;
}

function daysHtml() {
    const lineup = getLineup().filter((b) => !b.cancelled);
    const days = getDays().map((day) => {
        const bands = lineup.filter((b) => b.day === day);
        const timed = bands.filter((b) => b.start && b.end).map((b) => ({ ...b, span: getConcertSpan(b) }));
        const first = [...timed].sort((a, b) => a.span.s - b.span.s)[0];
        const last = [...timed].sort((a, b) => b.span.e - a.span.e)[0];
        return { day, count: bands.length, hours: first ? `, ${first.start} à ${last.end}` : "" };
    });
    const max = Math.max(1, ...days.map((d) => d.count));
    const plural = (n, word) => `${n} ${word}${n > 1 ? "s" : ""}`;
    const stages = new Set(lineup.map((b) => b.stage)).size;
    return `<ul class="nx-day-bars">${days.map((d) => `<li><strong>${escapeHtml(dayLabel(d.day))}</strong><i style="--nx-share:${d.count / max}"></i><span class="nx-soft">${plural(d.count, "groupe")}${escapeHtml(d.hours)}</span></li>`).join("")}</ul>
        <p class="nx-soft">${plural(lineup.length, "groupe")} sur ${plural(stages, "scène")}.${getEditionConfig()?.scheduleEstimated ? " Horaires simulés pour l'instant." : ""}</p>`;
}

function noWeatherText() {
    if (Date.now() >= (getEditionEndTime() ?? 0)) return "Le festival est terminé, il n'y a plus de prévisions.";
    const from = Date.parse(getDayDate(getDays()[0])) - 15 * DAY_MS; // les prévisions couvrent 16 jours
    if (Date.now() < from) return `Les prévisions s'affichent ici à partir du ${new Date(from).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" })}, jour par jour.`;
    return "Les prévisions ne sont pas encore arrivées. Il faut du réseau pour les recevoir.";
}

function renderInfos() {
    const cfg = getEditionConfig();
    byId("nx-infos-name").textContent = `${cfg?.name || "Festival"} ${cfg?.year || ""}`.trim();
    byId("nx-infos-place").textContent = [`${datesLabel(getDays())} ${cfg?.year || ""}`.trim(), cfg?.location?.address].filter(Boolean).join(", ");
    byId("nx-infos-countdown").innerHTML = countdownHtml();
    byId("nx-infos-days").innerHTML = daysHtml();
    byId("nx-infos-no-weather").textContent = byId("festival-weather-box").classList.contains("hidden") ? noWeatherText() : "";
    const site = cfg?.links?.official || cfg?.links?.lineup || "";
    byId("nx-infos-site").classList.toggle("hidden", !site);
    byId("nx-infos-site").href = site;
    byId("nx-infos-site-label").textContent = cfg?.links?.officialLabel || site;
}

function renderAccount() {
    byId("nx-account-name").textContent = state.currentUser || "";
    byId("nx-account-install").classList.toggle("hidden", byId("install-pwa-btn")?.classList.contains("hidden") ?? true);
    document.querySelector(".nx-box--admin").classList.toggle("hidden", !state.isAdmin);
    if (!state.isAdmin || adminFilled) return;
    adminFilled = true;
    fillAdmin();
}

// À chaque rendu de l'interface. Les formulaires et les parties dépliées ne sont jamais recréés.
export function renderPage() {
    byId("nx-help-dot").classList.toggle("hidden", !hasUnreadNews());
    if (current === "infos") renderInfos();
    if (current === "compte") renderAccount();
}

export const PAGE_ACTIONS = {
    page: ({ value }) => openPage(value),
    help: () => togglePage("aide"),
    "page-back": () => closePage({ back: true }),
    address: () => {
        openPage("compte", false);
        byId("account-address-input").focus();
    },
    logout: () => byId("logout-user-btn").click(),
    "all-news": (_, btn) => {
        const older = byId("nx-help-older");
        older.hidden = !older.hidden;
        btn.setAttribute("aria-expanded", String(!older.hidden));
        btn.textContent = older.hidden ? "Voir toutes les nouveautés" : "Voir moins de nouveautés";
    }
};

export function initPages() {
    byId("nx-page").innerHTML = getPagesHtml();
    initMoves();
    // Le numéro est lu dans sw.js au démarrage (index.html) ; la date est celle de la dernière nouveauté.
    Promise.resolve(self.APP_VERSION).then((name) => {
        const number = String(name || "").match(/\d+$/)?.[0];
        byId("nx-help-version").textContent = `Festiv'All, version ${number ? `${number} ` : ""}du ${CHANGELOG[0].date}`;
    });
    // L'aperçu à imprimer est réduit à la largeur de la colonne.
    new ResizeObserver(([entry]) => byId("print-preview-area").style.setProperty("--nx-zoom", Math.min(1, entry.contentRect.width / 760)))
        .observe(byId("print-preview-area"));
}

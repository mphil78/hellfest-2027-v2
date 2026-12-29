// Ossature de la nouvelle interface (en test). Le contenu est rempli par ui/nouvelle.js.
import { DECIDE_TITLE } from "../config/uiConstants.js";

const svg = (path, size = 22) => `<svg width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"></path></svg>`;

const FILTERS = "M4 7h16M7 12h10M10 17h4";
const SEARCH = "M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4";
const PIN = "M12 21s7-6.5 7-11.5a7 7 0 10-14 0C5 14.5 12 21 12 21zM12 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5";
// Barre du bas, sur téléphone : tous les groupes, ceux du Running Order, puis les pages les plus utiles (le reste est dans le menu ☰).
const TABS = [
    ["groupes", "Groupes", "M9 18V5l12-2v13M6 21a3 3 0 100-6 3 3 0 000 6M18 19a3 3 0 100-6 3 3 0 000 6"],
    ["ro", "Running Order", "M5 4h14v17l-7-4-7 4z"],
    ["decide", DECIDE_TITLE, "M13 2.5L4.5 14H11l-1 7.5L18.5 10H12z"],
    ["infos", "Infos festival", PIN]
];

export function getNouvelleHtml() {
    return `
        <div class="nx-top">
            <header class="nx-header">
                <button type="button" id="nx-help-btn" class="nx-brand" data-nx="help" aria-label="Festiv'All, aide et nouveautés" title="Aide et nouveautés">
                    <img src="./icons/festiv-all.svg" alt="" width="1582" height="614">
                    <span class="nx-help-dot hidden"></span>
                </button>
                <div class="nx-fest-row">
                    <button type="button" id="nx-fest-btn" class="nx-fest" data-nx="editions" aria-haspopup="dialog" aria-expanded="false">
                        <img id="nx-fest-logo" src="" alt="">
                        <strong id="nx-fest-name"></strong>
                        <span class="nx-fest-text"><strong id="nx-year"></strong><small id="nx-fest-dates"></small></span>
                        ${svg("M5 9l7 7 7-7", 16)}
                    </button>
                    <nav id="nx-days" class="nx-days" aria-label="Jours"></nav>
                    <button type="button" id="nx-infos-btn" class="nx-icon-btn" data-nx="page" data-value="infos" aria-label="Infos festival" title="Infos festival">${svg(PIN, 27)}</button>
                </div>
                <div id="nx-search-row" class="nx-search-row">
                    ${svg(SEARCH, 21)}
                    <input type="search" id="nx-search-input" class="nx-search-input" placeholder="Groupe ou style…" aria-label="Rechercher un groupe, un style ou un titre" enterkeyhint="search">
                    <button type="button" id="nx-search-close" class="nx-icon-btn" data-nx="search" aria-label="Fermer la recherche">${svg("M5 5l14 14M19 5L5 19", 24)}</button>
                </div>
                <div class="nx-topbar-actions">
                    <button type="button" class="nx-icon-btn nx-filters-btn" data-nx="filters" aria-label="Filtres">${svg(FILTERS)}<span id="nx-filter-count" class="nx-badge hidden"></span></button>
                    <button type="button" class="nx-icon-btn" id="nx-light-btn" data-nx="light"></button>
                    <button type="button" class="nx-icon-btn" id="nx-print-open" data-nx="print" aria-label="Imprimer ou enregistrer en PDF" title="Imprimer ou enregistrer en PDF">${svg("M7 8V3h10v5M7 17H3V8h18v9h-4M7 14h10v7H7z")}</button>
                    <button type="button" class="nx-icon-btn" id="nx-profile-btn" data-nx="profile" aria-label="Mon compte"><span id="nx-avatar" class="nx-avatar"></span><span class="sync-dot nx-sync-dot"></span></button>
                    <button type="button" class="nx-icon-btn" id="nx-search-btn" data-nx="search" aria-label="Rechercher" aria-controls="nx-search-row" aria-expanded="false">${svg(SEARCH, 25)}</button>
                    <button type="button" class="nx-icon-btn" id="nx-menu-btn" data-nx="menu" aria-label="Menu" aria-haspopup="dialog" aria-expanded="false">${svg("M3 6h18M3 12h18M3 18h18", 27)}<span class="sync-dot nx-sync-dot"></span></button>
                </div>
            </header>
            <aside id="nx-side" class="nx-side" aria-labelledby="nx-side-title">
                <div class="nx-side-head"><div><h2 id="nx-side-title">Filtres</h2><p id="nx-side-count" class="nx-soft" role="status"></p></div><button type="button" id="nx-side-reset" class="nx-reset" data-nx="reset" aria-label="Réinitialiser tous les filtres" title="Réinitialiser tous les filtres">${svg("M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8m0-5v5h5", 20)}</button></div>
                <div id="nx-side-body"></div>
            </aside>
            <div class="nx-views">
                <div id="nx-views" class="nx-switch" role="group" aria-label="Affichage">
                    <button type="button" data-nx="layout" data-value="liste">Par jour</button>
                    <button type="button" data-nx="layout" data-value="scene">Par scène</button>
                </div>
                <div id="nx-scene-views" class="nx-seg" role="group" aria-label="Affichage par scène">
                    <button type="button" data-nx="layout" data-value="cartes" aria-label="En cartes" title="En cartes">${svg("M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z", 21)}</button>
                    <button type="button" data-nx="layout" data-value="timeline" aria-label="Sur une timeline" title="Sur une timeline">${svg("M12 21a9 9 0 100-18 9 9 0 000 18M12 7v5l3.5 2", 21)}</button>
                </div>
                <button type="button" id="nx-who-btn" class="nx-who-btn" data-nx="who" aria-haspopup="dialog" aria-expanded="false" hidden><span class="nx-who-name"></span><span class="nx-who-more"></span>${svg("M5 9l7 7 7-7", 15)}</button>
                <button type="button" id="nx-ro-switch" class="nx-ro-switch" role="switch" data-nx="ro-switch">Running Order<span class="nx-toggle"></span></button>
                <button type="button" id="nx-filters-open" class="nx-filters-open" data-nx="filters" aria-label="Filtres"><span>Filtres</span>${svg(FILTERS, 21)}<strong id="nx-filters-open-count"></strong></button>
            </div>
        </div>
        <main id="nx-main" class="nx-main" tabindex="-1"></main>
        <div id="nx-page" class="nx-page" tabindex="-1"></div>
        <aside id="nx-decide" class="nx-decide" aria-labelledby="nx-decide-title" tabindex="-1"></aside>
        <nav class="nx-tabs" aria-label="Écrans">
            ${TABS.map(([id, label, path]) => `<button type="button" data-nx="tab" data-value="${id}" class="nx-tab">${svg(path, 23)}<span>${label}</span>${id === "decide" ? `<em id="nx-decide-count" class="nx-badge hidden"></em>` : ""}</button>`).join("")}
        </nav>
        <div id="nx-filters" class="nx-filters-backdrop hidden">
            <section class="nx-filters" role="dialog" aria-modal="true" aria-labelledby="nx-filters-title">
                <header class="nx-filters-head">
                    <div><h2 id="nx-filters-title">Filtres</h2><p id="nx-filters-count" class="nx-on-wide" role="status"></p></div>
                    <button type="button" id="nx-filters-reset" class="nx-reset" data-nx="reset" aria-label="Réinitialiser tous les filtres" title="Réinitialiser tous les filtres">${svg("M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8m0-5v5h5", 20)}</button>
                    <button type="button" id="nx-filters-close" class="nx-icon-btn" data-nx="close-filters" aria-label="Fermer">${svg("M5 5l14 14M19 5L5 19", 24)}</button>
                </header>
                <div id="nx-filters-body" class="nx-filters-body"></div>
                <footer class="nx-filters-foot"><button type="button" id="nx-filters-apply" class="nx-main-btn" data-nx="close-filters"></button></footer>
            </section>
        </div>
        <div id="nx-sheet" class="nx-sheet-backdrop hidden"></div>
    `;
}

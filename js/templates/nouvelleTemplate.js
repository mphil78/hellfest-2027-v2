// Ossature de la nouvelle interface (en test). Le contenu est rempli par ui/nouvelle.js.
const svg = (path, size = 22) => `<svg width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"></path></svg>`;

const TABS = [
    ["groupes", "Groupes", "M4 6h16M4 12h16M4 18h10"],
    ["plus", "Plus", "M4 12a1 1 0 102 0 1 1 0 10-2 0M11 12a1 1 0 102 0 1 1 0 10-2 0M18 12a1 1 0 102 0 1 1 0 10-2 0"]
];

export function getNouvelleHtml() {
    return `
        <header class="nx-header">
            <div class="nx-topbar">
                <button type="button" class="nx-brand" data-nx="top" title="Revenir en haut">
                    <img src="./icons/logo.svg" alt="" width="42" height="42">
                    <span>Festiv<i>'</i>All</span>
                </button>
                <div class="nx-topbar-actions">
                    <button type="button" class="nx-icon-btn" id="nx-search-btn" data-nx="search" aria-label="Rechercher" aria-expanded="false">${svg("M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4")}</button>
                    <button type="button" class="nx-icon-btn nx-filters-btn" data-nx="filters" aria-label="Filtres">${svg("M4 7h16M7 12h10M10 17h4")}<span id="nx-filter-count" class="nx-badge hidden"></span></button>
                    <button type="button" class="nx-icon-btn" id="nx-light-btn" data-nx="light"></button>
                    <button type="button" class="nx-icon-btn nx-more-btn" data-nx="tab" data-value="plus" aria-label="Plus" title="Plus">${svg(TABS[1][2])}</button>
                    <button type="button" class="nx-icon-btn" id="nx-profile-btn" data-nx="profile" aria-label="Mon profil" aria-expanded="false" aria-controls="account-modal"><span id="nx-avatar" class="nx-avatar"></span><span class="sync-dot nx-sync-dot"></span></button>
                </div>
            </div>
            <div class="nx-fest-row">
                <button type="button" id="nx-fest-btn" class="nx-fest" data-nx="editions" aria-haspopup="dialog" aria-expanded="false">
                    <img id="nx-fest-logo" src="" alt="">
                    <strong id="nx-fest-name"></strong>
                    <span class="nx-fest-text"><strong id="nx-year"></strong><small id="nx-fest-dates"></small></span>
                    ${svg("M5 9l7 7 7-7", 16)}
                </button>
                <nav id="nx-days" class="nx-days" aria-label="Jours"></nav>
            </div>
            <div id="nx-search-row" class="nx-search-row hidden">
                <input type="search" id="nx-search-input" class="nx-search-input" aria-label="Rechercher un groupe, un style ou un titre">
            </div>
        </header>
        <aside id="nx-side" class="nx-side" aria-labelledby="nx-side-title">
            <div class="nx-side-head"><h2 id="nx-side-title" class="nx-section-title">Filtres</h2><button type="button" id="nx-side-reset" class="nx-text-btn" data-nx="reset">Réinitialiser</button></div>
            <div id="nx-side-body"></div>
        </aside>
        <main id="nx-main" class="nx-main" tabindex="-1"></main>
        <aside id="nx-decide" class="nx-decide" aria-labelledby="nx-decide-title" tabindex="-1"></aside>
        <nav class="nx-tabs" aria-label="Écrans">
            ${TABS.map(([id, label, path]) => `<button type="button" data-nx="tab" data-value="${id}" class="nx-tab">${svg(path, 23)}<span>${label}</span></button>`).join("")}
        </nav>
        <div id="nx-filters" class="nx-filters-backdrop hidden">
            <section class="nx-filters" role="dialog" aria-modal="true" aria-labelledby="nx-filters-title">
                <header class="nx-filters-head">
                    <h2 id="nx-filters-title">Filtres</h2>
                    <button type="button" id="nx-filters-reset" class="nx-text-btn" data-nx="reset">Réinitialiser</button>
                    <button type="button" id="nx-filters-close" class="nx-icon-btn" data-nx="close-filters" aria-label="Fermer">${svg("M5 5l14 14M19 5L5 19", 24)}</button>
                </header>
                <div id="nx-filters-body" class="nx-filters-body"></div>
                <footer class="nx-filters-foot"><button type="button" id="nx-filters-apply" class="nx-main-btn" data-nx="close-filters"></button></footer>
            </section>
        </div>
        <div id="nx-sheet" class="nx-sheet-backdrop hidden"></div>
    `;
}

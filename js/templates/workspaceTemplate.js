export function getWorkspaceHtml() {
    return `
        <div id="mobile-filters-backdrop" class="hidden filters-backdrop"></div>

        <!-- BARRE LATÉRALE DE FILTRES -->
        <aside id="filters-sidebar" class="filters-sidebar">
            <div class="sidebar-top-bar">
                <span class="sidebar-heading">
                    <svg class="icon-sm mobile-filters-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"></path>
                    </svg>
                    Filtres
                </span>
                <div class="sidebar-top-actions">
                    <button id="reset-filters" type="button" class="is-invisible reset-filters-btn">
                        Réinitialiser
                    </button>
                    <button id="close-mobile-filters" type="button" title="Fermer les filtres" class="sidebar-close-btn">
                        <svg class="icon-md" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                </div>
            </div>

            <!-- Sélecteur de Jours -->
            <div class="filter-section">
                <div class="filter-section-header">
                    <span class="filter-section-title">Jours</span>
                    <button type="button" id="reset-day-filters" aria-label="Réinitialiser les jours" title="Réinitialiser les jours" class="is-invisible section-reset-btn"><svg class="icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8m0-5v5h5"></path></svg></button>
                </div>
                <div id="day-filters" class="filter-list" role="group" aria-label="Filtrer par jour"></div>
            </div>

            <!-- Filtres Running Order, Notes & Masqués -->
            <div class="filter-section">
                <div class="filter-section-header">
                    <span class="filter-section-title">Groupes</span>
                    <button type="button" id="reset-group-filters" aria-label="Réinitialiser les filtres de groupes" title="Réinitialiser les filtres de groupes" class="is-invisible section-reset-btn"><svg class="icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8m0-5v5h5"></path></svg></button>
                    <div class="filter-badges-row">
                        <span id="my-ro-count" title="Groupes dans le Running Order" class="ro-count-pill">0</span>
                        <span id="my-trash-count" title="Groupes masqués" class="hidden trash-count-pill">🙈 0</span>
                    </div>
                </div>
                <div id="ro-filters" class="filter-list"></div>
                <button type="button" id="show-trash-inline-wrapper" role="switch" aria-checked="false" class="switch-row-btn">
                    <span class="switch-row-label">Inclure les masqués</span>
                    <span id="show-trash-inline-track" class="switch-track">
                        <span id="show-trash-inline-thumb" class="switch-thumb"></span>
                    </span>
                </button>
                <button type="button" id="install-pwa-btn" class="hidden btn btn-emerald-soft btn-block sidebar-action-btn">
                    <svg class="icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V4"></path></svg>
                    <span>Installer l'appli</span>
                </button>
            </div>

            <!-- Sélecteur de Scènes -->
            <div class="filter-section">
                <div class="filter-section-header">
                    <span class="filter-section-title">Scènes</span>
                    <button type="button" id="reset-stage-filters" aria-label="Réinitialiser les scènes" title="Réinitialiser les scènes" class="is-invisible section-reset-btn"><svg class="icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8m0-5v5h5"></path></svg></button>
                </div>
                <div id="stage-filters" class="stage-filter-grid" role="group" aria-label="Filtrer par scène"></div>
            </div>

            <!-- Familles musicales -->
            <div class="filter-section">
                <div class="filter-section-header">
                    <span class="filter-section-title">Styles</span>
                    <button type="button" id="reset-style-filters" aria-label="Réinitialiser les styles" title="Réinitialiser les styles" class="is-invisible section-reset-btn"><svg class="icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8m0-5v5h5"></path></svg></button>
                </div>
                <div id="style-filters" class="filter-list" role="group" aria-label="Filtrer par style de musique"></div>
            </div>

            <div class="sidebar-mobile-footer">
                <button type="button" id="apply-mobile-filters" class="btn btn-primary btn-block">
                    Voir les groupes
                </button>
            </div>
        </aside>

        <!-- CONTENU PRINCIPAL -->
        <div class="main-panel">
            <!-- BARRE D'ACCÈS RAPIDE AUX SCÈNES -->
            <div id="stage-jump-bar" class="stage-jump-bar">
                <button
                    type="button"
                    id="jump-left-btn"
                    title="Décaler d'une scène vers la gauche"
                    class="icon-square-btn"
                >
                    <svg class="icon-md" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M15 19l-7-7 7-7"></path></svg>
                </button>

                <div id="stage-jump-pills" class="stage-jump-pills no-scrollbar"></div>

                <button
                    type="button"
                    id="jump-right-btn"
                    title="Décaler d'une scène vers la droite"
                    class="icon-square-btn"
                >
                    <svg class="icon-md" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 5l7 7-7 7"></path></svg>
                </button>
            </div>

            <!-- Bandeau Horaires simulés -->
            <div id="estimated-schedule-banner" class="hidden estimated-banner">
                <span>Horaires simulés (non officiels)</span>
            </div>

            <!-- Bandeau Masqués -->
            <div id="trash-banner" class="hidden trash-banner">
                <div class="trash-banner-text">
                    <span>🙈</span>
                    <span>Tu consultes <strong>tes groupes masqués</strong> (les autres filtres sont ignorés). Clique sur <strong>Restaurer</strong> pour réafficher un groupe.</span>
                </div>
                <button id="restore-all-btn" type="button" class="btn btn-emerald-soft">
                    Tout restaurer
                </button>
            </div>

            <main id="lineup-container" class="lineup-container"></main>

            <!-- ÉTAT VIDE -->
            <div id="empty-state" class="hidden empty-state">
                <div class="empty-state-icon">
                    <svg class="icon-xl" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                    </svg>
                </div>
                <h3 id="empty-title" class="empty-state-title">Aucun groupe ne correspond à ta recherche</h3>
                <p id="empty-desc" class="empty-state-desc">Essaie un autre mot-clé, un autre style musical ou réinitialise les filtres actifs.</p>
                <button id="empty-reset-btn" type="button" class="btn btn-primary">
                    Afficher tout le line-up
                </button>
            </div>
        </div>
    `;
}

export function getFooterHtml() {
    return `
        <footer class="site-footer">
            <div class="site-footer-inner">
                <p id="footer-text"></p>
                <a id="footer-official-link" href="#" target="_blank" rel="noopener noreferrer" class="site-footer-link"></a>
            </div>
        </footer>

        <button id="scroll-top-btn" type="button" title="Haut de page" class="hidden scroll-top-btn">
            <svg class="icon-lg" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 15l7-7 7 7"></path>
            </svg>
        </button>
    `;
}

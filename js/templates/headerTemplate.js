export function getHeaderHtml() {
    return `
        <div class="header-inner">
            <!-- Bloc Gauche : Logo (+ année) + Décompte + Profil -->
            <div class="header-brand-group">
                <div class="header-logo-slot">
                    <div class="header-logo-wrap">
                        <button id="header-logo-btn" type="button" title="Changer de festival & Itinéraire" class="header-logo-link">
                            <img id="header-logo-img" src="" alt="" class="header-logo-img">
                        </button>
                        <span id="header-year-badge" class="logo-year-badge"></span>
                    </div>
                </div>

                <div class="countdown-box" title="Compte à rebours avant l'ouverture des portes">
                    <div id="countdown-live-units" class="countdown-live-units">
                        <div class="countdown-unit countdown-unit--days">
                            <span id="cd-days" class="countdown-value">--</span>
                            <span class="countdown-label">Jours</span>
                        </div>
                        <span class="countdown-sep">:</span>
                        <div class="countdown-unit">
                            <span id="cd-hours" class="countdown-value countdown-value--accent">--</span>
                            <span class="countdown-label">Hrs</span>
                        </div>
                        <span class="countdown-sep">:</span>
                        <div class="countdown-unit">
                            <span id="cd-mins" class="countdown-value">--</span>
                            <span class="countdown-label">Min</span>
                        </div>
                        <span class="countdown-sep">:</span>
                        <div class="countdown-unit">
                            <span id="cd-secs" class="countdown-value countdown-value--muted">--</span>
                            <span class="countdown-label">Sec</span>
                        </div>
                    </div>
                    <span id="countdown-ended-label" class="countdown-ended-label hidden"></span>
                </div>

                <button id="profile-btn" type="button" class="profile-btn" title="Choisir ou changer de pseudo">
                    <span id="sync-dot" class="sync-dot" title="Connexion temps réel"></span>
                    <span id="sync-status-label" class="sync-status-label">Sync</span>
                    <span id="current-user-label" class="profile-username">Pseudo</span>
                    <svg class="icon-sm profile-edit-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
                </button>

                <button
                    type="button"
                    id="mobile-filters-toggle"
                    aria-expanded="false"
                    class="btn btn-secondary mobile-filters-btn"
                >
                    <svg class="icon-sm mobile-filters-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"></path>
                    </svg>
                    <span>Filtres</span>
                    <span id="mobile-filter-ratio" class="mobile-filter-ratio">0/0</span>
                    <span id="mobile-active-filters-badge" class="hidden filter-count-badge">0</span>
                </button>
            </div>

            <!-- Recherche centrée -->
            <div class="header-search-row">
                <div class="search-field">
                    <svg class="icon-md search-field-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                    </svg>
                    <input
                        type="text"
                        id="search-input"
                        placeholder="Rechercher un groupe, un style..."
                        class="search-input"
                    >
                    <button id="clear-search" type="button" title="Effacer la recherche" class="hidden search-clear-btn">
                        <svg class="icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                </div>
            </div>

            <!-- Bloc Droite : Compteur de groupes + Bascule vue (avant-dernier) + Impression PDF (tout à droite) -->
            <div class="header-actions-group">
                <div class="group-counter-box">
                    <span class="group-counter-caption">Groupes affichés</span>
                    <div class="group-counter-numbers">
                        <span id="visible-count" class="group-counter-visible">0</span>
                        <span class="group-counter-total">/ <span id="total-count">0</span></span>
                    </div>
                </div>

                <button
                    type="button"
                    id="view-mode-toggle"
                    title="Changer le mode d'affichage (Cartes / Timeline / Épuré)"
                    class="icon-square-btn header-icon-plain view-mode-btn header-desktop-action"
                >
                    <svg id="view-mode-icon-cards" class="icon-md" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 10h16M4 14h16M4 18h16"></path></svg>
                    <svg id="view-mode-icon-timeline" class="icon-md hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17V7m0 10h6m-6 0H3m12 0V7m0 10h6M9 7h6M9 7H3m12 0h6"></path></svg>
                    <svg id="view-mode-icon-compact" class="icon-md hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z"></path></svg>
                </button>

                <button
                    id="open-print-btn"
                    type="button"
                    title="Imprimer / Enregistrer en PDF"
                    aria-label="Imprimer / Enregistrer en PDF"
                    class="icon-square-btn header-icon-plain header-pdf-btn header-desktop-action"
                >
                    <svg class="icon-md" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path></svg>
                </button>

                <button
                    id="account-settings-btn"
                    type="button"
                    title="Gestion du profil et du mot de passe"
                    aria-label="Gestion du profil et du mot de passe"
                    class="icon-square-btn header-icon-plain view-mode-btn header-desktop-action"
                >
                    <svg class="icon-md" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                </button>

                <button
                    id="mobile-actions-menu-btn"
                    type="button"
                    title="Menu (Affichage, PDF, Profil)"
                    aria-label="Menu"
                    class="icon-square-btn header-icon-plain mobile-actions-menu-btn"
                >
                    <svg class="icon-md" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z"></path></svg>
                </button>
            </div>
        </div>
    `;
}

export function getHeaderHtml() {
    return `
        <div class="header-inner">
            <!-- Bloc Gauche : Logo + Compte à rebours (tablette & bureau) -->
            <div class="header-brand-group">
                <div class="header-logo-slot">
                    <a href="https://hellfest.fr" target="_blank" rel="noopener noreferrer" class="header-logo-link" title="Site officiel Hellfest">
                        <img
                            src="https://imgs.search.brave.com/ja_6lUAgnWgCDrbcQUBWYCbCSYtWbaTxbcwe9E3bN14/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly9oZWxs/ZmVzdC5mci9pbWFn/ZXMvbG9nb19fc21h/bGwucG5n"
                            alt="Hellfest"
                            class="header-logo-img"
                            onerror="if(!this.dataset.triedDirect){this.dataset.triedDirect='1';this.src='https://hellfest.fr/images/logo__small.png';}else{this.parentElement.style.display='none';}"
                        >
                    </a>
                </div>

                <div class="countdown-box" title="Compte à rebours avant l'ouverture des portes">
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
            </div>

            <!-- Recherche centrée + Bouton Filtres Mobile + Bascule vue -->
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
                    <span id="mobile-active-filters-badge" class="hidden filter-count-badge">0</span>
                </button>

                <button
                    type="button"
                    id="view-mode-toggle"
                    title="Basculer entre vue condensée et vue timeline"
                    class="icon-square-btn view-mode-btn"
                >
                    <svg id="view-mode-icon-cards" class="icon-md" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 10h16M4 14h16M4 18h16"></path></svg>
                    <svg id="view-mode-icon-timeline" class="icon-md hidden" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17V7m0 10h6m-6 0H3m12 0V7m0 10h6M9 7h6M9 7H3m12 0h6"></path></svg>
                </button>
            </div>

            <!-- Bloc Droite : PDF + Profil + Compteur de groupes -->
            <div class="header-actions-group">
                <button id="open-print-btn" type="button" title="Organiser et imprimer le Running Order / PDF" class="btn btn-primary header-pdf-btn">
                    <svg class="icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path></svg>
                    <span class="header-pdf-label-desktop">Imprimer / PDF</span>
                    <span class="header-pdf-label-mobile">PDF</span>
                </button>

                <button id="profile-btn" type="button" class="profile-btn">
                    <span id="sync-dot" class="sync-dot" title="Connexion temps réel"></span>
                    <span id="sync-status-label" class="sync-status-label">Sync</span>
                    <span class="profile-prefix">Festivalier :</span>
                    <span id="current-user-label" class="profile-username">Choisir un pseudo</span>
                    <svg class="icon-sm profile-edit-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>
                </button>

                <div class="group-counter-box">
                    <span class="group-counter-caption">Groupes affichés</span>
                    <div class="group-counter-numbers">
                        <span id="visible-count" class="group-counter-visible">0</span>
                        <span class="group-counter-total">/ <span id="total-count">0</span></span>
                    </div>
                </div>
            </div>
        </div>
    `;
}

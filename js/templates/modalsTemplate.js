export function getModalsHtml() {
    return `
        <!-- MODALE CHOIX DU FESTIVAL & ITINÉRAIRE -->
        <div id="festival-modal" class="hidden modal-backdrop">
            <div class="modal-dialog">
                <div class="modal-header">
                    <div>
                        <h3 class="font-metal modal-title">Festival & Itinéraire</h3>
                        <p id="festival-modal-address" class="modal-subtitle"></p>
                    </div>
                    <button id="close-festival-modal-btn" type="button" class="modal-close-btn">
                        <svg class="icon-lg" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                </div>

                <div>
                    <label for="festival-select" class="form-label">Festival</label>
                    <select id="festival-select" class="edition-select" aria-label="Choisir le festival"></select>
                </div>

                <div>
                    <label for="edition-year-select" class="form-label">Année</label>
                    <select id="edition-year-select" class="edition-select" aria-label="Choisir l'année"></select>
                </div>

                <div id="festival-route-box" class="hidden festival-route-box">
                    <div id="festival-route-meta" class="festival-route-meta"></div>
                    <a id="festival-route-link" href="#" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-block festival-route-btn">
                        <span>📍 Itinéraire Maps (depuis ma position)</span>
                    </a>
                </div>

                <div id="festival-weather-box" class="hidden festival-weather-box"></div>

                <a id="festival-official-link" href="#" target="_blank" rel="noopener noreferrer" class="hidden btn btn-secondary btn-block">
                    Site officiel ↗
                </a>
            </div>
        </div>

        <!-- MODALE GESTION DU PROFIL (MOT DE PASSE & FESTIVAL PAR DÉFAUT) -->
        <div id="account-modal" class="hidden modal-backdrop">
            <div class="modal-dialog">
                <div class="modal-header">
                    <div>
                        <h3 class="font-metal modal-title">Gestion du profil</h3>
                        <p id="account-modal-subtitle" class="modal-subtitle">Paramètres du compte et festival par défaut.</p>
                    </div>
                    <button id="close-account-modal-btn" type="button" class="modal-close-btn">
                        <svg class="icon-lg" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                </div>

                <div>
                    <label for="account-default-festival-select" class="form-label">Festival à afficher à la connexion <span class="auth-hint-inline">(si aucun en mémoire)</span></label>
                    <div class="edition-selects-row">
                        <select id="account-default-festival-select" class="edition-select" aria-label="Festival"></select>
                        <select id="account-default-year-select" class="edition-select" aria-label="Année"></select>
                    </div>
                </div>

                <button type="button" id="account-news-btn" class="btn btn-secondary btn-block">
                    Nouveautés et mode d'emploi
                </button>

                <button type="button" id="account-admin-btn" class="hidden btn btn-primary btn-block">
                    Administration des membres
                </button>

                <button type="button" id="account-ui-btn" class="btn btn-secondary btn-block"></button>

                <div id="account-address-section" class="hidden auth-change-pwd-box">
                    <div class="section-micro-label">Mon adresse (calcul d'itinéraire)</div>
                    <form id="account-address-form" class="modal-form">
                        <div>
                            <label for="account-address-input" class="form-label">Ville ou adresse du domicile</label>
                            <input
                                type="text"
                                id="account-address-input"
                                maxlength="120"
                                placeholder="Ex: Nantes, ou 10 rue de la Paix, Paris"
                                class="form-input"
                                autocomplete="street-address"
                            >
                        </div>
                        <div id="account-address-msg" class="hidden auth-feedback"></div>
                        <div class="form-buttons-row">
                            <button type="submit" id="account-address-save-btn" class="btn btn-primary btn-block">
                                Enregistrer l'adresse
                            </button>
                            <button type="button" id="account-address-clear-btn" class="btn btn-secondary">
                                Effacer
                            </button>
                        </div>
                    </form>
                </div>

                <div id="change-password-section" class="hidden auth-change-pwd-box">
                    <div class="section-micro-label">Changer mon mot de passe</div>
                    <form id="change-password-form" class="modal-form">
                        <div>
                            <label for="current-password-input" class="form-label">Mot de passe actuel</label>
                            <input
                                type="password"
                                id="current-password-input"
                                maxlength="64"
                                placeholder="Mot de passe actuel"
                                class="form-input"
                                autocomplete="current-password"
                            >
                        </div>
                        <div>
                            <label for="new-password-input" class="form-label">Nouveau mot de passe</label>
                            <input
                                type="password"
                                id="new-password-input"
                                maxlength="64"
                                placeholder="Nouveau mot de passe (min. 6 car.)"
                                class="form-input"
                                autocomplete="new-password"
                                required
                            >
                        </div>
                        <div id="password-change-msg" class="hidden auth-feedback"></div>
                        <button type="submit" class="btn btn-primary btn-block">
                            Enregistrer le mot de passe
                        </button>
                    </form>
                    <button type="button" id="logout-user-btn" class="btn btn-secondary btn-block">
                        Se déconnecter / Changer de compte
                    </button>
                </div>
            </div>
        </div>

        <!-- MODALE NOUVEAUTÉS -->
        <div id="news-modal" class="hidden modal-backdrop">
            <div class="modal-dialog modal-dialog--lg">
                <div class="modal-header">
                    <h3 class="font-metal modal-title">Nouveautés</h3>
                    <button id="close-news-modal-btn" type="button" class="modal-close-btn" aria-label="Fermer">✕</button>
                </div>
                <div id="news-content" class="news-content"></div>
                <button type="button" id="news-ok-btn" class="btn btn-primary btn-block">Compris</button>
            </div>
        </div>

        <!-- MODALE ADMINISTRATION -->
        <div id="admin-modal" class="hidden modal-backdrop">
            <div class="modal-dialog modal-dialog--lg">
                <div class="modal-header">
                    <h3 class="font-metal modal-title">Administration</h3>
                    <button id="close-admin-modal-btn" type="button" class="modal-close-btn" aria-label="Fermer">✕</button>
                </div>
                <div id="admin-msg" class="hidden auth-feedback"></div>
                <div id="admin-member-list" class="admin-member-list"></div>
                <form id="admin-code-form" class="modal-form">
                    <div>
                        <label for="admin-code-input" class="form-label">Code d'invitation</label>
                        <input type="text" id="admin-code-input" maxlength="64" class="form-input" autocomplete="off" required>
                    </div>
                    <button type="submit" class="btn btn-secondary btn-block">Changer le code</button>
                </form>
                <div>
                    <label for="admin-festival-select" class="form-label">Festival ouvert par le QR code</label>
                    <div class="edition-selects-row">
                        <select id="admin-festival-select" class="edition-select" aria-label="Festival"></select>
                        <select id="admin-year-select" class="edition-select" aria-label="Année"></select>
                    </div>
                </div>
                <button type="button" id="admin-qr-btn" class="btn btn-secondary btn-block" aria-expanded="false">QR code d'invitation</button>
                <div id="admin-qr-box" class="hidden admin-qr-box">
                    <div id="admin-qr-image" class="admin-qr-image" role="img" aria-label="QR code d'invitation"></div>
                    <p>À faire scanner : le code d'invitation sera prérempli. Tu devras toujours valider la demande.</p>
                </div>
                <button type="button" id="admin-backup-btn" class="btn btn-secondary btn-block">Télécharger une sauvegarde</button>
            </div>
        </div>

        <!-- MODALE IMPRESSION / PDF -->
        <div id="print-modal" class="hidden modal-backdrop modal-backdrop--print">
            <div class="print-toolbar">
                <div class="print-toolbar-top">
                    <div class="print-title-wrap">
                        <span class="font-metal print-title">Imprimer / PDF</span>
                        <span id="print-summary-badge" class="print-summary-badge">0 gr.</span>
                    </div>

                    <div class="sidebar-top-actions">
                        <button type="button" id="confirm-print-btn" class="btn btn-primary print-confirm-btn" title="Imprimer ou enregistrer en PDF A4">
                            <svg class="icon-sm" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path></svg>
                            <span class="print-confirm-label-desktop">Imprimer / PDF</span>
                            <span class="print-confirm-label-mobile">PDF</span>
                        </button>
                        <button type="button" id="close-print-modal-btn" title="Fermer l'aperçu" class="icon-square-btn">
                            <svg class="icon-md" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                        </button>
                    </div>
                </div>

                <div class="print-toolbar-controls">
                    <button
                        type="button"
                        id="print-scope-btn"
                        aria-label="Source des groupes"
                        class="print-select print-select-btn"
                    >
                        <span id="print-scope-btn-label" class="print-select-btn-label">Filtres actifs</span>
                        <svg class="icon-xs print-select-chevron" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 9l-7 7-7-7"></path></svg>
                    </button>

                    <button
                        type="button"
                        id="print-day-btn"
                        aria-label="Jour à afficher"
                        class="print-select print-select-btn"
                    >
                        <span id="print-day-btn-label" class="print-select-btn-label">Jour : Selon filtres</span>
                        <svg class="icon-xs print-select-chevron" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 9l-7 7-7-7"></path></svg>
                    </button>

                    <button
                        type="button"
                        id="print-layout-btn"
                        aria-label="Disposition"
                        class="print-select print-select-btn"
                    >
                        <span id="print-layout-btn-label" class="print-select-btn-label">📱 Grille</span>
                        <svg class="icon-xs print-select-chevron" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 9l-7 7-7-7"></path></svg>
                    </button>

                    <div class="print-options-dropdown">
                        <button
                            type="button"
                            id="print-options-toggle"
                            aria-expanded="false"
                            aria-controls="print-options-modal"
                            class="print-options-toggle-btn"
                        >
                            <span>⚙ Options</span>
                            <span id="print-options-count" class="print-options-count">6</span>
                            <svg class="icon-xs" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 9l-7 7-7-7"></path></svg>
                        </button>
                    </div>
                </div>
            </div>

            <div id="print-preview-area" class="print-preview-area"></div>
        </div>

        <!-- MODALE OPTIONS D'IMPRESSION -->
        <div id="print-options-modal" class="hidden modal-backdrop modal-backdrop--zoom">
            <div class="modal-dialog">
                <div class="modal-header">
                    <div>
                        <h3 class="font-metal modal-title">Options d'impression</h3>
                        <p class="modal-subtitle">Choisis les éléments à afficher sur le PDF.</p>
                    </div>
                    <button id="close-print-options-btn" type="button" class="modal-close-btn">
                        <svg class="icon-lg" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                </div>

                <div class="print-options-list">
                    <label class="print-option-label">
                        <input type="checkbox" id="print-opt-hide-empty" class="print-option-checkbox" checked>
                        <span>Masquer scènes vides</span>
                    </label>
                    <label class="print-option-label">
                        <input type="checkbox" id="print-opt-hearts" class="print-option-checkbox" checked>
                        <span>Tampons ♥</span>
                    </label>
                    <label class="print-option-label">
                        <input type="checkbox" id="print-opt-ratings" class="print-option-checkbox" checked>
                        <span>Notes ★</span>
                    </label>
                    <label class="print-option-label">
                        <input type="checkbox" id="print-opt-crew" class="print-option-checkbox" checked>
                        <span>Bande</span>
                    </label>
                    <label class="print-option-label">
                        <input type="checkbox" id="print-opt-styles" class="print-option-checkbox" checked>
                        <span>Styles</span>
                    </label>
                    <label class="print-option-label">
                        <input type="checkbox" id="print-opt-colors" class="print-option-checkbox" checked>
                        <span>Couleurs</span>
                    </label>
                </div>

                <button type="button" id="confirm-print-options-btn" class="btn btn-primary btn-block">
                    Valider
                </button>
            </div>
        </div>

        <!-- MODALE SÉLECTEUR D'IMPRESSION (FILTRES / JOUR / AFFICHAGE) -->
        <div id="print-select-modal" class="hidden modal-backdrop modal-backdrop--zoom">
            <div class="modal-dialog">
                <div class="modal-header">
                    <h3 id="print-select-modal-title" class="font-metal modal-title">Choisir</h3>
                    <button id="close-print-select-btn" type="button" class="modal-close-btn">
                        <svg class="icon-lg" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                </div>

                <div id="print-select-options-list" class="print-options-list"></div>
            </div>
        </div>

        <!-- MODALE MENU ACTIONS MOBILE -->
        <div id="mobile-actions-modal" class="hidden modal-backdrop modal-backdrop--zoom">
            <div class="modal-dialog">
                <div class="modal-header">
                    <h3 class="font-metal modal-title">Menu</h3>
                    <button id="close-mobile-actions-btn" type="button" class="modal-close-btn">
                        <svg class="icon-lg" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                </div>

                <div class="print-options-list">
                    <div>
                        <label for="mobile-menu-view-select" class="form-label">Affichage</label>
                        <select id="mobile-menu-view-select" class="form-input">
                            <option value="condensed">Cartes</option>
                            <option value="timeline">Timeline / Running Order</option>
                            <option value="compact">Vue Épurée</option>
                            <option value="programme">Mon programme</option>
                        </select>
                    </div>
                    <button type="button" id="mobile-menu-print-btn" class="print-select-option-btn">
                        <span>Imprimer / PDF</span>
                        <span>🖨️</span>
                    </button>
                </div>
            </div>
        </div>

        <!-- MODALE ZOOM TUILE MOBILE (MODE TIMELINE / RUNNING ORDER) -->
        <div id="tile-zoom-modal" class="hidden modal-backdrop modal-backdrop--zoom">
            <div class="zoom-modal-shell">
                <div class="zoom-close-row">
                    <button id="close-tile-zoom-btn" type="button" title="Fermer le zoom" aria-label="Fermer le zoom" class="zoom-close-btn">
                        <svg class="icon-lg" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                </div>
                <div id="tile-zoom-content" class="zoom-card-surface"></div>
            </div>
        </div>

        <!-- MODALE APRÈS-COUP : CONCERT VU & COMMENTAIRE / SOUVENIR -->
        <div id="comment-modal" class="hidden modal-backdrop">
            <div class="modal-dialog modal-dialog--lg">
                <div class="modal-header">
                    <div style="min-width:0;">
                        <h3 id="comment-modal-band" class="font-metal modal-title text-truncate">Groupe</h3>
                        <p id="comment-modal-meta" class="modal-subtitle"></p>
                    </div>
                    <button id="close-comment-modal-btn" type="button" class="modal-close-btn">
                        <svg class="icon-lg" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                </div>

                <form id="comment-form" class="modal-form">
                    <label class="seen-check-card">
                        <div>
                            <div class="seen-check-title">J'ai vu ce concert en live</div>
                            <div class="seen-check-desc">Coche après le concert pour garder ton historique</div>
                        </div>
                        <input type="checkbox" id="comment-seen-checkbox" class="seen-checkbox">
                    </label>

                    <div>
                        <label for="comment-textarea" class="form-label">Petit commentaire / souvenir</label>
                        <textarea
                            id="comment-textarea"
                            rows="3"
                            maxlength="240"
                            placeholder="Ex: Son énorme, circle pit géant, setlist parfaite..."
                            class="form-textarea"
                        ></textarea>
                        <div class="char-counter-row">
                            <span>Visible par toute la bande</span>
                            <span id="comment-char-count">0 / 240</span>
                        </div>
                    </div>

                    <div class="form-buttons-row">
                        <button type="submit" class="btn btn-primary">
                            Enregistrer
                        </button>
                        <button type="button" id="clear-comment-btn" class="btn btn-secondary">
                            Effacer
                        </button>
                    </div>
                </form>

                <div class="crew-feedback-section">
                    <div class="section-micro-label">Retours de la bande</div>
                    <div id="comment-crew-list" class="crew-feedback-list"></div>
                </div>
            </div>
        </div>
    `;
}

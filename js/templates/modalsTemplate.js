export function getModalsHtml() {
    return `
        <!-- MODALE CHOIX DU PSEUDO (MULTI-UTILISATEUR) -->
        <div id="user-modal" class="hidden modal-backdrop">
            <div class="modal-dialog">
                <div class="modal-header">
                    <div>
                        <h3 id="user-modal-title" class="font-metal modal-title">Qui prépare son festival ?</h3>
                        <p class="modal-subtitle">Choisis ton prénom/pseudo pour noter les groupes et synchroniser ton Running Order avec la bande.</p>
                    </div>
                    <button id="close-modal-btn" type="button" class="modal-close-btn">
                        <svg class="icon-lg" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                    </button>
                </div>

                <div id="existing-users-section" class="hidden existing-users-block">
                    <div class="section-micro-label">Reprendre un profil existant :</div>
                    <div id="existing-users-list" class="existing-users-list"></div>
                </div>

                <form id="user-form" class="modal-form">
                    <div>
                        <label for="nickname-input" class="form-label">Ton prénom ou pseudo</label>
                        <input
                            type="text"
                            id="nickname-input"
                            maxlength="20"
                            placeholder="Ex: Alex, Marie, Tom..."
                            class="form-input"
                            required
                        >
                    </div>
                    <button type="submit" class="btn btn-primary btn-block">
                        Valider mon profil
                    </button>
                </form>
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
                    <select id="print-scope-select" aria-label="Source des groupes" class="print-select">
                        <option value="active">Filtres actifs</option>
                        <option value="my-ro">🔥 Mon RO</option>
                        <option value="group-ro">👥 Bande</option>
                        <option value="all">Tout</option>
                    </select>

                    <select id="print-day-select" aria-label="Jour à afficher" class="print-select"></select>

                    <select id="print-layout-select" aria-label="Disposition" class="print-select">
                        <option value="grid-portrait">📱 Grille</option>
                        <option value="chrono">📋 Liste</option>
                    </select>

                    <div class="segmented-control" role="group" aria-label="Format d'affichage">
                        <button type="button" data-print-size="phone" class="print-size-btn segmented-btn" title="Adapter à la largeur du téléphone">📱 Tél</button>
                        <button type="button" data-print-size="a4" class="print-size-btn segmented-btn" title="Format page A4 pour impression PDF">📄 A4</button>
                    </div>

                    <div class="print-options-dropdown">
                        <button
                            type="button"
                            id="print-options-toggle"
                            aria-expanded="false"
                            aria-controls="print-options-popover"
                            class="print-options-toggle-btn"
                        >
                            <span>⚙ Options</span>
                            <span id="print-options-count" class="print-options-count">6</span>
                            <svg class="icon-xs" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 9l-7 7-7-7"></path></svg>
                        </button>

                        <div id="print-options-popover" class="hidden print-options-popover">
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
                    </div>
                </div>
            </div>

            <div id="print-preview-area" class="print-preview-area"></div>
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

export function getModalsHtml() {
    return `
        <!-- MODALE CHOIX DU PSEUDO (MULTI-UTILISATEUR) -->
        <div id="user-modal" class="hidden modal-backdrop">
            <div class="modal-dialog">
                <div class="modal-header">
                    <div>
                        <h3 class="font-metal modal-title">Qui prépare son Hellfest ?</h3>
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

        <!-- MODALE APERÇU & ORGANISATION IMPRESSION / PDF -->
        <div id="print-modal" class="hidden modal-backdrop modal-backdrop--print">
            <div class="print-toolbar">
                <div class="print-toolbar-group">
                    <div class="print-title-wrap">
                        <span class="font-metal print-title">Imprimer / PDF</span>
                        <span id="print-summary-badge" class="print-summary-badge">0 groupe</span>
                    </div>

                    <div class="segmented-control">
                        <button type="button" data-print-scope="active" class="print-scope-btn segmented-btn">Filtres actifs</button>
                        <button type="button" data-print-scope="my-ro" class="print-scope-btn segmented-btn">🔥 Mon RO</button>
                        <button type="button" data-print-scope="group-ro" class="print-scope-btn segmented-btn">👥 Bande</button>
                        <button type="button" data-print-scope="all" class="print-scope-btn segmented-btn">Tout</button>
                    </div>

                    <select id="print-day-select" aria-label="Jour à imprimer" class="print-day-select">
                        <option value="active">Jour : Selon filtres</option>
                        <option value="Tous">Tous les jours (1/page)</option>
                        <option value="Jeudi 17 juin">Jeudi 17 juin</option>
                        <option value="Vendredi 18 juin">Vendredi 18 juin</option>
                        <option value="Samedi 19 juin">Samedi 19 juin</option>
                        <option value="Dimanche 20 juin">Dimanche 20 juin</option>
                    </select>

                    <div class="segmented-control">
                        <button type="button" data-print-layout="grid-portrait" class="print-layout-btn segmented-btn">📱 Grille Portrait (collée)</button>
                        <button type="button" data-print-layout="chrono" class="print-layout-btn segmented-btn">📋 Liste chrono</button>
                    </div>
                </div>

                <div class="print-toolbar-group">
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

                    <div class="sidebar-top-actions">
                        <button type="button" id="confirm-print-btn" class="btn btn-primary">
                            <svg class="icon-md" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"></path></svg>
                            <span>Imprimer / Enregistrer PDF</span>
                        </button>
                        <button type="button" id="close-print-modal-btn" title="Fermer l'aperçu" class="icon-square-btn">
                            <svg class="icon-md" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                        </button>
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

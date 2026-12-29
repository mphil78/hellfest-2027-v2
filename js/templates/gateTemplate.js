import { getLogoHtml } from "./splashTemplate.js";

export function getGateHtml() {
    return `
        <div class="modal-dialog gate-card">
            <h1 class="font-metal gate-title"><span class="gate-name">Festiv'All</span>${getLogoHtml("nx-only")}</h1>
            <p id="gate-message" class="gate-message" role="status"></p>

            <form id="user-form" class="modal-form hidden">
                <div>
                    <label for="nickname-input" class="form-label">Pseudo</label>
                    <input type="text" id="nickname-input" maxlength="20" placeholder="Ex: Alex, Marie, Tom..." class="form-input" autocomplete="username" required>
                </div>
                <div>
                    <label for="password-input" class="form-label"><span id="password-label">Mot de passe</span> <span class="auth-hint-inline">(6 caractères minimum)</span></label>
                    <input type="password" id="password-input" maxlength="64" class="form-input" autocomplete="current-password" required>
                </div>
                <div>
                    <label for="invite-input" class="form-label">Code d'invitation <span id="invite-hint" class="auth-hint-inline"></span></label>
                    <input type="text" id="invite-input" maxlength="64" class="form-input" autocomplete="off">
                </div>
                <div id="auth-error-msg" class="hidden auth-feedback is-error"></div>
                <button type="submit" id="gate-submit-btn" class="btn btn-primary btn-block">Se connecter</button>
            </form>

            <button type="button" id="gate-logout-btn" class="hidden btn btn-secondary btn-block">Se déconnecter</button>
        </div>
    `;
}

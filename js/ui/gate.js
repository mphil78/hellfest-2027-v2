// Page d'accès : remplace l'application tant que le visiteur n'est pas un membre actif.
import { state } from "../state/store.js";
import { selectUserProfile, logoutUserProfile } from "../services/userActions.js";

const MESSAGES = {
    loading: () => "Vérification de ton accès…",
    login: () => `Connecte-toi pour voir le line-up et les choix ${state.uiMode === "nouvelle" ? "de tes amis" : "de la bande"}.`,
    reset: () => "Ton mot de passe a été réinitialisé : choisis-en un nouveau.",
    pending: (name) => `${name}, ta demande attend la validation de l'administrateur.`,
    blocked: (name) => `${name}, ton accès est suspendu.`,
    removed: () => "Ce compte n'a plus accès."
};

const byId = (id) => document.getElementById(id);
let shownAccess = null;

export function isGateOpen() {
    return state.access !== "active";
}

export function renderGate() {
    const gateEl = byId("access-gate");
    if (!gateEl) return;
    const open = isGateOpen();
    gateEl.classList.toggle("hidden", !open);
    ["app-header", "app-modals", "app-workspace", "app-footer", "app-next"].forEach((id) => byId(id)?.toggleAttribute("inert", open));

    // On ne touche aux champs que lorsque l'écran change, pour ne pas effacer une saisie.
    if (shownAccess === state.access) return;
    shownAccess = state.access;
    if (!open) return;

    const access = state.access;
    const isForm = access === "login" || access === "reset";
    byId("gate-message").textContent = MESSAGES[access](state.accessNickname);
    byId("user-form").classList.toggle("hidden", !isForm);
    byId("gate-logout-btn").classList.toggle("hidden", isForm || access === "loading");
    if (!isForm) return;

    const isReset = access === "reset";
    byId("nickname-input").value = state.accessNickname;
    byId("password-input").value = "";
    byId("password-input").autocomplete = isReset ? "new-password" : "current-password";
    byId("password-label").textContent = isReset ? "Nouveau mot de passe" : "Mot de passe";
    byId("invite-hint").textContent = isReset ? "" : "(première connexion seulement)";
    byId("invite-input").required = isReset;
    byId("gate-submit-btn").textContent = isReset ? "Enregistrer" : "Se connecter";
    byId("auth-error-msg").classList.add("hidden");
}

// Lien du QR code d'invitation : le code est prérempli puis retiré de l'adresse.
function readInviteLink() {
    const code = new URLSearchParams(window.location.hash.slice(1)).get("invite");
    if (!code) return;
    byId("invite-input").value = code;
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
}

export function initGateEvents() {
    readInviteLink();
    window.addEventListener("hashchange", readInviteLink);
    byId("user-form")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const errorEl = byId("auth-error-msg");
        const submitBtn = byId("gate-submit-btn");
        errorEl.classList.add("hidden");
        submitBtn.disabled = true;
        const res = await selectUserProfile(byId("nickname-input").value, byId("password-input").value, byId("invite-input").value);
        submitBtn.disabled = false;
        if (!res.ok) {
            errorEl.textContent = res.error || "Connexion impossible.";
            errorEl.classList.remove("hidden");
        } else {
            byId("password-input").value = "";
            byId("invite-input").value = "";
        }
    });
    byId("gate-logout-btn")?.addEventListener("click", () => logoutUserProfile());
}

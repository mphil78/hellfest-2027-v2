// Fenêtres communes, vues dans la nouvelle interface : textes plus courts, pavés du profil et réglages
// de l'impression sur un seul écran. Chaque élément ajouté ici agit sur celui de la fenêtre commune.
import { printState } from "../state/store.js";
import { escapeHtml } from "../utils/helpers.js";
import { isNouvelle, paveIcon } from "./nouvelle.js";
import { getPrintDayOptions, renderPrintOutput } from "./print.js";

const byId = (id) => document.getElementById(id);

/* ---------- Textes ---------- */

const WINDOW_TEXTS = {
    "#festival-modal .modal-title": "Festival",
    "#festival-route-link": "Itinéraire dans Maps",
    "#account-modal .modal-title": "Mon profil",
    "label[for='account-default-festival-select']": "Festival à l'ouverture",
    "#account-address-section .section-micro-label": "Mon adresse",
    "#change-password-section .section-micro-label": "Mot de passe",
    "#admin-modal .modal-title": "Membres",
    "#admin-code-form button": "Changer",
    "label[for='admin-festival-select']": "Festival du QR code",
    "#admin-backup-btn": "Sauvegarde",
    "label[for='comment-textarea']": "Mon souvenir",
    "#comment-modal .section-micro-label": "La bande",
    ".print-title": "Imprimer"
};
const originalTexts = new Map();

export function applyWindowTexts() {
    Object.entries(WINDOW_TEXTS).forEach(([selector, text]) => {
        const el = document.querySelector(selector);
        if (!el) return; // au démarrage, l'interface est choisie avant que les fenêtres existent
        if (!originalTexts.has(selector)) originalTexts.set(selector, el.innerHTML);
        el.innerHTML = isNouvelle() ? text : originalTexts.get(selector);
    });
}

/* ---------- Pavés du profil ---------- */

// Chaque pavé déclenche le bouton de la fenêtre commune, ou déplie une de ses parties.
const ACCOUNT_PAVES = [
    ["news", "Nouveautés", "account-news-btn"],
    ["members", "Membres", "account-admin-btn"],
    ["address", "Mon adresse", "account-address-section"],
    ["password", "Mot de passe", "change-password-section"],
    ["layout", "Interface actuelle", "account-ui-btn"],
    ["logout", "Se déconnecter", "logout-user-btn"]
];

const isAccountPanel = (id) => id.endsWith("-section");

export function openAccountPanel(openId) {
    ACCOUNT_PAVES.filter(([, , id]) => isAccountPanel(id)).forEach(([, , id]) => {
        byId(id).classList.toggle("nx-open", id === openId);
        const pave = document.querySelector(`.nx-account-paves [data-target="${id}"]`);
        pave.classList.toggle("is-on", id === openId);
        pave.setAttribute("aria-expanded", String(id === openId));
    });
}

function initAccountPaves() {
    byId("account-news-btn").insertAdjacentHTML("beforebegin", `<div class="nx-only nx-account-paves">${ACCOUNT_PAVES.map(([iconName, label, id]) => `<button type="button" class="nx-pave nx-pave--row" data-target="${id}"${isAccountPanel(id) ? ` aria-expanded="false" aria-controls="${id}"` : ""}>${paveIcon(iconName)}<span>${label}</span></button>`).join("")}</div>`);
    document.querySelector(".nx-account-paves").addEventListener("click", (e) => {
        const id = e.target.closest("[data-target]")?.dataset.target;
        if (!id) return;
        const target = byId(id);
        if (!isAccountPanel(id)) {
            target.click();
            return;
        }
        openAccountPanel(target.classList.contains("nx-open") ? null : id);
        if (target.classList.contains("nx-open")) target.scrollIntoView({ block: "nearest" });
    });
}

/* ---------- Impression : tous les réglages sous l'aperçu ---------- */

const PRINT_SELECTS = {
    scope: ["Groupes", () => [["active", "Filtres actifs"], ["my-ro", "Mon Running Order"], ["group-ro", "Choix de la bande"], ["all", "Line-up complet"]]],
    dayOverride: ["Jour", () => getPrintDayOptions().map(({ value, label }) => [value, value === "active" ? "Selon filtres" : label])],
    layout: ["Disposition", () => [["grid-portrait", "Grille"], ["chrono", "Liste horaire"]]]
};
// Chaque pavé bascule la case correspondante de la fenêtre commune.
const PRINT_TOGGLES = [
    ["print-opt-hearts", "Tampons"],
    ["print-opt-ratings", "Notes"],
    ["print-opt-crew", "Bande"],
    ["print-opt-styles", "Styles"],
    ["print-opt-colors", "Couleurs"],
    ["print-opt-hide-empty", "Sans vides"]
];

function initPrintPanel() {
    byId("print-preview-area").insertAdjacentHTML("afterend", `
        <div id="nx-print-panel" class="nx-only nx-print-panel">
            <div class="nx-print-selects">${Object.entries(PRINT_SELECTS).map(([key, [label]]) => `<label class="form-label">${label}<select class="edition-select" data-print="${key}"></select></label>`).join("")}</div>
            <div role="group" aria-labelledby="nx-print-show">
                <div id="nx-print-show" class="form-label">À afficher</div>
                <div class="nx-paves">${PRINT_TOGGLES.map(([id, label]) => `<button type="button" class="nx-pave" data-target="${id}">${label}</button>`).join("")}</div>
            </div>
            <button type="button" id="nx-print-confirm" class="btn btn-primary">Imprimer ou PDF</button>
        </div>`);
    const panel = byId("nx-print-panel");
    panel.addEventListener("change", (e) => {
        printState[e.target.dataset.print] = e.target.value;
        renderPrintOutput();
    });
    panel.addEventListener("click", (e) => {
        const target = e.target.closest("[data-target]")?.dataset.target;
        if (target) byId(target).click();
    });
    byId("nx-print-confirm").addEventListener("click", () => byId("confirm-print-btn").click());
}

// Appelé après chaque rendu de l'aperçu.
export function syncPrintPanel() {
    const panel = byId("nx-print-panel");
    if (!panel) return;
    panel.querySelectorAll("select").forEach((el) => {
        const html = PRINT_SELECTS[el.dataset.print][1]().map(([value, label]) => `<option value="${escapeHtml(value)}">${escapeHtml(label)}</option>`).join("");
        if (el.dataset.options !== html) {
            el.innerHTML = html;
            el.dataset.options = html;
        }
        el.value = printState[el.dataset.print];
    });
    panel.querySelectorAll("[data-target]").forEach((el) => {
        const on = byId(el.dataset.target).checked;
        el.classList.toggle("is-on", on);
        el.setAttribute("aria-pressed", String(on));
    });
    byId("nx-print-confirm").disabled = byId("confirm-print-btn").disabled;
}

export function initWindows() {
    byId("admin-code-form").insertAdjacentHTML("beforebegin", `<h4 class="nx-only section-micro-label nx-invite-title">Inviter</h4>`);
    initAccountPaves();
    initPrintPanel();
    applyWindowTexts();
}

import {
    listMembers,
    setMemberStatus,
    resetMemberPassword,
    removeMember,
    releasePseudo,
    getInviteCode,
    setInviteCode,
    buildBackup
} from "../services/adminService.js";
import { state } from "../state/store.js";
import { escapeHtml, getUserDocId } from "../utils/helpers.js";
import { getEditionId } from "../state/edition.js";
import qrcode from "../vendor/qrcode.js";
import { fillEditionSelects, bindEditionSelects } from "./editionSwitcher.js";

const STATUS_LABELS = { pending: "En attente", active: "Actif", blocked: "Bloqué", removed: "Supprimé" };

const ACTIONS = {
    accept: { label: "Accepter", run: (id) => setMemberStatus(id, "active") },
    block: { label: "Bloquer", run: (id) => setMemberStatus(id, "blocked") },
    unblock: { label: "Débloquer", run: (id) => setMemberStatus(id, "active") },
    reset: {
        label: "Réinitialiser",
        run: resetMemberPassword,
        confirm: (name) => `Réinitialiser le mot de passe de ${name} ? Ses choix sont conservés.`
    },
    remove: {
        label: "Supprimer",
        run: removeMember,
        confirm: (name) => `Supprimer ${name} ? Ses notes, commentaires et adresse seront effacés définitivement.`
    },
    release: {
        label: "Libérer le pseudo",
        run: releasePseudo,
        confirm: (name) => `Rendre le pseudo ${name} à nouveau disponible ?`
    }
};

const byId = (id) => document.getElementById(id);

export function isAdminModalOpen() {
    const modalEl = byId("admin-modal");
    return Boolean(modalEl && !modalEl.classList.contains("hidden"));
}

export function closeAdminModal() {
    byId("admin-modal")?.classList.add("hidden");
    hideQr();
}

function showMessage(message, isError = false) {
    const el = byId("admin-msg");
    if (!el) return;
    el.textContent = message;
    el.className = `auth-feedback ${isError ? "is-error" : "is-success"}${message ? "" : " hidden"}`;
}

function actionsFor(member) {
    const status = member.status || "active";
    if (status === "removed") return ["release"];
    if (status === "pending") return ["accept", "remove"];
    const toggle = status === "blocked" ? "unblock" : "block";
    return member.uid ? [toggle, "reset", "remove"] : [toggle, "remove"];
}

async function renderMembers() {
    const listEl = byId("admin-member-list");
    const members = await listMembers();
    const myId = getUserDocId(state.currentUser || "");
    // Les demandes en attente en premier.
    members.sort((a, b) => (b.status === "pending") - (a.status === "pending"));

    listEl.innerHTML = members.map((member) => {
        const status = member.status || "active";
        const note = member.uid === "" && status !== "removed" ? " • nouveau mot de passe attendu" : "";
        const buttons = member.id === myId
            ? `<span class="admin-member-status">C'est toi</span>`
            : actionsFor(member).map((key) =>
                `<button type="button" class="btn btn-secondary admin-action" data-admin-action="${key}" data-member="${escapeHtml(member.id)}" data-name="${escapeHtml(member.nickname)}">${ACTIONS[key].label}</button>`
            ).join("");
        return `
            <div class="admin-member is-${status}">
                <div>
                    <span class="admin-member-name">${escapeHtml(member.nickname)}</span>
                    <span class="admin-member-status">${STATUS_LABELS[status]}${note}</span>
                </div>
                <div class="admin-member-actions">${buttons}</div>
            </div>
        `;
    }).join("");
}

async function attempt(task, success = "", label = "Action") {
    showMessage("");
    try {
        await task();
        if (success) showMessage(success);
    } catch (err) {
        console.error("Erreur d'administration:", err);
        showMessage(`${label} : impossible (${err.code || "erreur inconnue"}).`, true);
    }
}

export function openAdminModal() {
    byId("admin-modal")?.classList.remove("hidden");
    fillAdmin();
}

// Aussi pour la page « Mon compte » (ui/nouvellePages.js).
export function fillAdmin() {
    fillEditionSelects(byId("admin-festival-select"), byId("admin-year-select"), getEditionId());
    byId("admin-member-list").innerHTML = "Chargement…";
    loadAdminData();
}

async function loadAdminData() {
    byId("admin-code-input").value = "";
    await attempt(async () => {
        byId("admin-code-input").value = await getInviteCode();
    }, "", "Lecture du code");
    // attempt() efface le message précédent : on garde l'erreur du code si la liste réussit.
    const codeError = byId("admin-msg").classList.contains("is-error") ? byId("admin-msg").textContent : "";
    await attempt(renderMembers, "", "Liste des membres");
    if (codeError && !byId("admin-msg").textContent) showMessage(codeError, true);
}

function hideQr() {
    byId("admin-qr-box")?.classList.add("hidden");
    byId("admin-qr-btn")?.setAttribute("aria-expanded", "false");
    const imageEl = byId("admin-qr-image");
    if (imageEl) imageEl.innerHTML = "";
}

// Le code voyage après le « # » : il n'est jamais envoyé au serveur qui héberge la page.
async function showQr() {
    await attempt(async () => {
        const code = await getInviteCode();
        if (!code) throw Object.assign(new Error("Aucun code"), { code: "aucun code enregistré" });
        const url = new URL(".", window.location.href);
        url.searchParams.set("edition", byId("admin-year-select").value);
        url.hash = `invite=${encodeURIComponent(code)}`;
        const qr = qrcode(0, "M");
        qr.addData(url.href);
        qr.make();
        byId("admin-qr-image").innerHTML = qr.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
        byId("admin-qr-box").classList.remove("hidden");
        byId("admin-qr-btn").setAttribute("aria-expanded", "true");
    }, "", "QR code");
}

function toggleQr() {
    return byId("admin-qr-box").classList.contains("hidden") ? showQr() : hideQr();
}

function downloadBackup() {
    return attempt(async () => {
        const blob = new Blob([JSON.stringify(await buildBackup(), null, 2)], { type: "application/json" });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `festivall-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
        URL.revokeObjectURL(link.href);
    }, "", "Sauvegarde");
}

export function initAdminEvents() {
    const modalEl = byId("admin-modal");
    modalEl?.addEventListener("click", (e) => {
        if (e.target === modalEl) closeAdminModal();
    });
    byId("close-admin-modal-btn")?.addEventListener("click", closeAdminModal);
    byId("admin-backup-btn")?.addEventListener("click", downloadBackup);
    byId("admin-qr-btn")?.addEventListener("click", toggleQr);
    bindEditionSelects(byId("admin-festival-select"), byId("admin-year-select"), () => {
        if (!byId("admin-qr-box").classList.contains("hidden")) showQr();
    });

    byId("admin-code-form")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const code = byId("admin-code-input").value.trim();
        hideQr();
        if (code) attempt(() => setInviteCode(code), "Code enregistré.", "Changement du code");
    });

    byId("admin-member-list")?.addEventListener("click", (e) => {
        const button = e.target.closest("[data-admin-action]");
        if (!button) return;
        const action = ACTIONS[button.dataset.adminAction];
        if (action.confirm && !window.confirm(action.confirm(button.dataset.name))) return;
        attempt(async () => {
            await action.run(button.dataset.member);
            await renderMembers();
        });
    });
}

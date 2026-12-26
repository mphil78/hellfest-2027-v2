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

async function attempt(task, success = "") {
    showMessage("");
    try {
        await task();
        if (success) showMessage(success);
    } catch (err) {
        console.error("Erreur d'administration:", err);
        showMessage(`Action impossible (${err.code || "erreur inconnue"}).`, true);
    }
}

export function openAdminModal() {
    byId("admin-modal")?.classList.remove("hidden");
    byId("admin-member-list").innerHTML = "Chargement…";
    attempt(async () => {
        byId("admin-code-input").value = await getInviteCode();
        await renderMembers();
    });
}

function downloadBackup() {
    return attempt(async () => {
        const blob = new Blob([JSON.stringify(await buildBackup(), null, 2)], { type: "application/json" });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `festivall-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
        URL.revokeObjectURL(link.href);
    });
}

export function initAdminEvents() {
    const modalEl = byId("admin-modal");
    modalEl?.addEventListener("click", (e) => {
        if (e.target === modalEl) closeAdminModal();
    });
    byId("close-admin-modal-btn")?.addEventListener("click", closeAdminModal);
    byId("admin-backup-btn")?.addEventListener("click", downloadBackup);

    byId("admin-code-form")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const code = byId("admin-code-input").value.trim();
        if (code) attempt(() => setInviteCode(code), "Code enregistré.");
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

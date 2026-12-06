import { getLineup } from "../state/edition.js";
import { state, ensureCurrentUserRecord, notifyUiUpdate } from "../state/store.js";
import { saveCurrentUserData } from "../services/firebaseSync.js";
import { selectUserProfile } from "../services/userActions.js";
import { escapeHtml, getBandKey, getUserDocId } from "../utils/helpers.js";

let activeCommentBandKey = null;

export function isUserModalOpen() {
    const userModalEl = document.getElementById("user-modal");
    return Boolean(userModalEl && !userModalEl.classList.contains("hidden"));
}

export function isCommentModalOpen() {
    const commentModalEl = document.getElementById("comment-modal");
    return Boolean(commentModalEl && !commentModalEl.classList.contains("hidden"));
}

export function renderExistingUsersInModal() {
    const existingUsersSectionEl = document.getElementById("existing-users-section");
    const existingUsersListEl = document.getElementById("existing-users-list");
    if (!existingUsersSectionEl || !existingUsersListEl) return;

    const users = Object.values(state.allUsersData);
    if (users.length === 0) {
        existingUsersSectionEl.classList.add("hidden");
        return;
    }

    existingUsersSectionEl.classList.remove("hidden");
    existingUsersListEl.innerHTML = users.map(u => {
        const isCurrent = state.currentUser && getUserDocId(state.currentUser) === getUserDocId(u.nickname);
        const roLen = Object.keys(u.runningOrder || {}).filter(k => u.runningOrder[k]).length;
        return `
            <button type="button" data-pick-user="${escapeHtml(u.nickname)}" class="user-pick-btn ${isCurrent ? "is-current" : ""}">
                <span>${escapeHtml(u.nickname)}</span>
                <span class="user-pick-count">(${roLen})</span>
            </button>
        `;
    }).join("");

    existingUsersListEl.querySelectorAll("[data-pick-user]").forEach(btn => {
        btn.addEventListener("click", async () => {
            const chosen = btn.getAttribute("data-pick-user");
            await selectUserProfile(chosen);
            closeUserModal();
        });
    });
}

export function openUserModal() {
    const userModalEl = document.getElementById("user-modal");
    const nicknameInputEl = document.getElementById("nickname-input");
    if (!userModalEl) return;

    renderExistingUsersInModal();
    if (nicknameInputEl) nicknameInputEl.value = state.currentUser || "";
    userModalEl.classList.remove("hidden");
    setTimeout(() => nicknameInputEl?.focus(), 50);
}

export function closeUserModal() {
    document.getElementById("user-modal")?.classList.add("hidden");
}

function renderCommentCrewList(bandKey) {
    const commentCrewListEl = document.getElementById("comment-crew-list");
    if (!commentCrewListEl) return;

    const myDocId = state.currentUser ? getUserDocId(state.currentUser) : null;
    const entries = Object.entries(state.allUsersData)
        .map(([docId, u]) => ({
            docId,
            nickname: u.nickname,
            isSeen: Boolean(u.seen?.[bandKey]),
            comment: (u.comments?.[bandKey] || "").trim()
        }))
        .filter(e => e.isSeen || e.comment);

    if (entries.length === 0) {
        commentCrewListEl.innerHTML = `<p class="crew-feedback-empty">Aucun retour pour l'instant. Sois le premier après le concert !</p>`;
        return;
    }

    commentCrewListEl.innerHTML = entries.map(e => {
        const isMe = myDocId && e.docId === myDocId;
        return `
            <div class="crew-feedback-card ${isMe ? "is-me" : ""}">
                <div class="crew-feedback-header">
                    <span class="crew-feedback-author">${escapeHtml(e.nickname)}</span>
                    ${e.isSeen ? `<span class="crew-seen-pill">✓ Vu</span>` : ""}
                </div>
                ${e.comment ? `<p class="crew-feedback-text">${escapeHtml(e.comment)}</p>` : ""}
            </div>
        `;
    }).join("");
}

export function openCommentModal(bandKey) {
    const commentModalEl = document.getElementById("comment-modal");
    if (!commentModalEl) return;

    const item = getLineup().find(b => getBandKey(b) === bandKey);
    if (!item) return;

    if (!state.currentUser) {
        openUserModal();
        return;
    }

    activeCommentBandKey = bandKey;
    const docId = getUserDocId(state.currentUser);
    const myUserObj = state.allUsersData[docId] || {};
    const myComment = myUserObj.comments?.[bandKey] || "";
    const isSeen = Boolean(myUserObj.seen?.[bandKey]);

    const commentModalBandEl = document.getElementById("comment-modal-band");
    const commentModalMetaEl = document.getElementById("comment-modal-meta");
    const commentSeenCheckboxEl = document.getElementById("comment-seen-checkbox");
    const commentTextareaEl = document.getElementById("comment-textarea");
    const commentCharCountEl = document.getElementById("comment-char-count");

    if (commentModalBandEl) commentModalBandEl.textContent = item.band;
    if (commentModalMetaEl) {
        const timeInfo = item.start && item.end ? ` • ${item.start}–${item.end}` : "";
        commentModalMetaEl.textContent = `${item.day} • ${item.stage}${timeInfo}`;
    }
    if (commentSeenCheckboxEl) commentSeenCheckboxEl.checked = isSeen;
    if (commentTextareaEl) commentTextareaEl.value = myComment;
    if (commentCharCountEl) commentCharCountEl.textContent = `${myComment.length} / 240`;

    renderCommentCrewList(bandKey);
    commentModalEl.classList.remove("hidden");
    setTimeout(() => commentTextareaEl?.focus(), 40);
}

export function closeCommentModal() {
    const commentModalEl = document.getElementById("comment-modal");
    if (!commentModalEl) return;
    commentModalEl.classList.add("hidden");
    activeCommentBandKey = null;
}

export function initModalsEvents() {
    const profileBtn = document.getElementById("profile-btn");
    const userModalEl = document.getElementById("user-modal");
    const closeModalBtn = document.getElementById("close-modal-btn");
    const userFormEl = document.getElementById("user-form");
    const nicknameInputEl = document.getElementById("nickname-input");

    const commentModalEl = document.getElementById("comment-modal");
    const closeCommentModalBtn = document.getElementById("close-comment-modal-btn");
    const commentFormEl = document.getElementById("comment-form");
    const commentSeenCheckboxEl = document.getElementById("comment-seen-checkbox");
    const commentTextareaEl = document.getElementById("comment-textarea");
    const commentCharCountEl = document.getElementById("comment-char-count");
    const clearCommentBtn = document.getElementById("clear-comment-btn");

    if (profileBtn) profileBtn.addEventListener("click", openUserModal);
    if (closeModalBtn) closeModalBtn.addEventListener("click", closeUserModal);
    if (userModalEl) {
        userModalEl.addEventListener("click", (e) => {
            if (e.target === userModalEl) closeUserModal();
        });
    }
    if (userFormEl) {
        userFormEl.addEventListener("submit", async (e) => {
            e.preventDefault();
            await selectUserProfile(nicknameInputEl?.value || "");
            closeUserModal();
        });
    }

    if (closeCommentModalBtn) closeCommentModalBtn.addEventListener("click", closeCommentModal);
    if (commentModalEl) {
        commentModalEl.addEventListener("click", (e) => {
            if (e.target === commentModalEl) closeCommentModal();
        });
    }
    if (commentTextareaEl && commentCharCountEl) {
        commentTextareaEl.addEventListener("input", () => {
            commentCharCountEl.textContent = `${commentTextareaEl.value.length} / 240`;
        });
    }
    if (commentFormEl) {
        commentFormEl.addEventListener("submit", async (e) => {
            e.preventDefault();
            if (!activeCommentBandKey) return;
            const u = ensureCurrentUserRecord();
            if (!u) return;
            const cleanText = (commentTextareaEl?.value || "").trim();
            if (cleanText) {
                u.comments[activeCommentBandKey] = cleanText;
            } else {
                delete u.comments[activeCommentBandKey];
            }
            if (commentSeenCheckboxEl?.checked) {
                u.seen[activeCommentBandKey] = true;
            } else {
                delete u.seen[activeCommentBandKey];
            }
            closeCommentModal();
            notifyUiUpdate();
            await saveCurrentUserData();
        });
    }
    if (clearCommentBtn) {
        clearCommentBtn.addEventListener("click", async () => {
            if (!activeCommentBandKey) return;
            const u = ensureCurrentUserRecord();
            if (!u) return;
            delete u.comments[activeCommentBandKey];
            if (commentTextareaEl) commentTextareaEl.value = "";
            if (commentCharCountEl) commentCharCountEl.textContent = "0 / 240";
            renderCommentCrewList(activeCommentBandKey);
            notifyUiUpdate();
            await saveCurrentUserData();
        });
    }
}

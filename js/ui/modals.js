import { STORAGE_KEYS } from "../config/uiConstants.js";
import { getEditionId, getLineup } from "../state/edition.js";
import { state, ensureCurrentUserRecord, getCurrentUserAccount, notifyUiUpdate, readStorage, writeStorage } from "../state/store.js";
import { saveCurrentUserData } from "../services/firebaseSync.js";
import {
    selectUserProfile,
    changeCurrentUserPassword,
    logoutUserProfile,
    updateCurrentUserAddress
} from "../services/userActions.js";
import { activateEdition } from "./editionSwitcher.js";
import { escapeHtml, getBandKey, getUserDocId } from "../utils/helpers.js";

let activeCommentBandKey = null;

export function isUserModalOpen() {
    const userModalEl = document.getElementById("user-modal");
    return Boolean(userModalEl && !userModalEl.classList.contains("hidden"));
}

export function isAccountModalOpen() {
    const accountModalEl = document.getElementById("account-modal");
    return Boolean(accountModalEl && !accountModalEl.classList.contains("hidden"));
}

export function isCommentModalOpen() {
    const commentModalEl = document.getElementById("comment-modal");
    return Boolean(commentModalEl && !commentModalEl.classList.contains("hidden"));
}

export function renderExistingUsersInModal() {
    const existingUsersSectionEl = document.getElementById("existing-users-section");
    const existingUsersListEl = document.getElementById("existing-users-list");
    if (!existingUsersSectionEl || !existingUsersListEl) return;

    const mergedUsers = new Map();
    Object.values(state.accountsData || {}).forEach(acc => {
        if (acc?.nickname) mergedUsers.set(getUserDocId(acc.nickname), { nickname: acc.nickname, runningOrder: {} });
    });
    Object.values(state.allUsersData || {}).forEach(u => {
        if (u?.nickname) mergedUsers.set(getUserDocId(u.nickname), u);
    });
    const users = Array.from(mergedUsers.values());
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
        btn.addEventListener("click", () => {
            const chosen = btn.getAttribute("data-pick-user") || "";
            const nicknameInputEl = document.getElementById("nickname-input");
            const passwordInputEl = document.getElementById("password-input");
            const authErrorEl = document.getElementById("auth-error-msg");
            if (nicknameInputEl) nicknameInputEl.value = chosen;
            if (passwordInputEl) {
                passwordInputEl.value = "";
                passwordInputEl.focus();
            }
            if (authErrorEl) authErrorEl.classList.add("hidden");
        });
    });
}

function setAuthFeedback(el, message, isError) {
    if (!el) return;
    if (!message) {
        el.textContent = "";
        el.classList.add("hidden");
        return;
    }
    el.textContent = message;
    el.classList.remove("hidden", "is-error", "is-success");
    el.classList.add(isError ? "is-error" : "is-success");
}

export function openUserModal() {
    const userModalEl = document.getElementById("user-modal");
    const nicknameInputEl = document.getElementById("nickname-input");
    const passwordInputEl = document.getElementById("password-input");
    const authErrorEl = document.getElementById("auth-error-msg");
    if (!userModalEl) return;

    renderExistingUsersInModal();
    if (nicknameInputEl) nicknameInputEl.value = state.currentUser || "";
    if (passwordInputEl) passwordInputEl.value = "";
    setAuthFeedback(authErrorEl, "", true);

    userModalEl.classList.remove("hidden");
    setTimeout(() => (state.currentUser ? passwordInputEl : nicknameInputEl)?.focus(), 50);
}

export function closeUserModal() {
    document.getElementById("user-modal")?.classList.add("hidden");
}

export function openAccountModal() {
    const accountModalEl = document.getElementById("account-modal");
    const subtitleEl = document.getElementById("account-modal-subtitle");
    const defaultSelectEl = document.getElementById("account-default-edition-select");
    const loggedOutBoxEl = document.getElementById("account-logged-out-box");
    const addressSectionEl = document.getElementById("account-address-section");
    const addressInputEl = document.getElementById("account-address-input");
    const addressMsgEl = document.getElementById("account-address-msg");
    const changePwdSectionEl = document.getElementById("change-password-section");
    const currentPwdInputEl = document.getElementById("current-password-input");
    const newPwdInputEl = document.getElementById("new-password-input");
    const pwdMsgEl = document.getElementById("password-change-msg");
    if (!accountModalEl) return;

    const isLoggedIn = Boolean(state.currentUser);
    const myAccount = getCurrentUserAccount();
    const myDocId = isLoggedIn ? getUserDocId(state.currentUser) : null;
    const myEditionUser = myDocId ? state.allUsersData[myDocId] : null;
    const homeAddress = myAccount?.homeLocation?.address || myEditionUser?.homeLocation?.address || "";
    if (subtitleEl) {
        subtitleEl.textContent = isLoggedIn
            ? `Connecté en tant que ${state.currentUser} (session 5 jours).`
            : "Préférences du festival par défaut et connexion.";
    }
    if (defaultSelectEl) {
        defaultSelectEl.value = readStorage(STORAGE_KEYS.defaultEdition) || getEditionId() || "";
    }
    if (loggedOutBoxEl) loggedOutBoxEl.classList.toggle("hidden", isLoggedIn);
    if (addressSectionEl) addressSectionEl.classList.toggle("hidden", !isLoggedIn);
    if (changePwdSectionEl) changePwdSectionEl.classList.toggle("hidden", !isLoggedIn);
    if (addressInputEl) addressInputEl.value = homeAddress;
    setAuthFeedback(addressMsgEl, "", false);
    if (currentPwdInputEl) currentPwdInputEl.value = "";
    if (newPwdInputEl) newPwdInputEl.value = "";
    setAuthFeedback(pwdMsgEl, "", false);

    accountModalEl.classList.remove("hidden");
}

export function closeAccountModal() {
    document.getElementById("account-modal")?.classList.add("hidden");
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
    const accountSettingsBtn = document.getElementById("account-settings-btn");
    const userModalEl = document.getElementById("user-modal");
    const closeModalBtn = document.getElementById("close-modal-btn");
    const userFormEl = document.getElementById("user-form");
    const nicknameInputEl = document.getElementById("nickname-input");
    const passwordInputEl = document.getElementById("password-input");
    const authErrorEl = document.getElementById("auth-error-msg");

    const accountModalEl = document.getElementById("account-modal");
    const closeAccountModalBtn = document.getElementById("close-account-modal-btn");
    const accountDefaultSelectEl = document.getElementById("account-default-edition-select");
    const accountOpenLoginBtn = document.getElementById("account-open-login-btn");
    const accountAddressFormEl = document.getElementById("account-address-form");
    const accountAddressInputEl = document.getElementById("account-address-input");
    const accountAddressSaveBtn = document.getElementById("account-address-save-btn");
    const accountAddressClearBtn = document.getElementById("account-address-clear-btn");
    const accountAddressMsgEl = document.getElementById("account-address-msg");
    const logoutBtn = document.getElementById("logout-user-btn");
    const changePwdFormEl = document.getElementById("change-password-form");
    const currentPwdInputEl = document.getElementById("current-password-input");
    const newPwdInputEl = document.getElementById("new-password-input");
    const pwdMsgEl = document.getElementById("password-change-msg");

    const commentModalEl = document.getElementById("comment-modal");
    const closeCommentModalBtn = document.getElementById("close-comment-modal-btn");
    const commentFormEl = document.getElementById("comment-form");
    const commentSeenCheckboxEl = document.getElementById("comment-seen-checkbox");
    const commentTextareaEl = document.getElementById("comment-textarea");
    const commentCharCountEl = document.getElementById("comment-char-count");
    const clearCommentBtn = document.getElementById("clear-comment-btn");

    if (profileBtn) profileBtn.addEventListener("click", openUserModal);
    if (accountSettingsBtn) accountSettingsBtn.addEventListener("click", openAccountModal);
    if (closeModalBtn) closeModalBtn.addEventListener("click", closeUserModal);
    if (userModalEl) {
        userModalEl.addEventListener("click", (e) => {
            if (e.target === userModalEl) closeUserModal();
        });
    }
    if (closeAccountModalBtn) closeAccountModalBtn.addEventListener("click", closeAccountModal);
    if (accountModalEl) {
        accountModalEl.addEventListener("click", (e) => {
            if (e.target === accountModalEl) closeAccountModal();
        });
    }
    if (accountDefaultSelectEl) {
        accountDefaultSelectEl.addEventListener("change", (e) => {
            const chosenId = e.target.value;
            writeStorage(STORAGE_KEYS.defaultEdition, chosenId);
            activateEdition(chosenId);
        });
    }
    if (accountOpenLoginBtn) {
        accountOpenLoginBtn.addEventListener("click", () => {
            closeAccountModal();
            openUserModal();
        });
    }
    if (accountAddressFormEl) {
        accountAddressFormEl.addEventListener("submit", async (e) => {
            e.preventDefault();
            setAuthFeedback(accountAddressMsgEl, "", false);
            if (accountAddressSaveBtn) accountAddressSaveBtn.disabled = true;
            try {
                const res = await updateCurrentUserAddress(accountAddressInputEl?.value || "");
                if (!res.ok) {
                    setAuthFeedback(accountAddressMsgEl, res.error || "Adresse introuvable.", true);
                    return;
                }
                if (accountAddressInputEl) {
                    accountAddressInputEl.value = res.homeLocation?.address || "";
                }
                setAuthFeedback(
                    accountAddressMsgEl,
                    res.homeLocation ? `Adresse enregistrée : ${res.homeLocation.address}` : "Adresse supprimée.",
                    false
                );
            } finally {
                if (accountAddressSaveBtn) accountAddressSaveBtn.disabled = false;
            }
        });
    }
    if (accountAddressClearBtn) {
        accountAddressClearBtn.addEventListener("click", async () => {
            if (accountAddressInputEl) accountAddressInputEl.value = "";
            setAuthFeedback(accountAddressMsgEl, "", false);
            await updateCurrentUserAddress("");
            setAuthFeedback(accountAddressMsgEl, "Adresse supprimée.", false);
        });
    }
    if (userFormEl) {
        userFormEl.addEventListener("submit", async (e) => {
            e.preventDefault();
            setAuthFeedback(authErrorEl, "", true);
            const res = await selectUserProfile(
                nicknameInputEl?.value || "",
                passwordInputEl?.value || ""
            );
            if (!res.ok) {
                setAuthFeedback(authErrorEl, res.error || "Connexion impossible.", true);
                passwordInputEl?.focus();
                return;
            }
            closeUserModal();
        });
    }
    if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            logoutUserProfile();
            closeAccountModal();
            openUserModal();
        });
    }
    if (changePwdFormEl) {
        changePwdFormEl.addEventListener("submit", async (e) => {
            e.preventDefault();
            setAuthFeedback(pwdMsgEl, "", false);
            const res = await changeCurrentUserPassword(
                currentPwdInputEl?.value || "",
                newPwdInputEl?.value || ""
            );
            if (!res.ok) {
                setAuthFeedback(pwdMsgEl, res.error || "Impossible de modifier le mot de passe.", true);
                return;
            }
            if (currentPwdInputEl) currentPwdInputEl.value = "";
            if (newPwdInputEl) newPwdInputEl.value = "";
            setAuthFeedback(pwdMsgEl, "Mot de passe mis à jour !", false);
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

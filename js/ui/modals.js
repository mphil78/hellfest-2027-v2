import { STORAGE_KEYS } from "../config/uiConstants.js";
import { getEditionId, getLineup } from "../state/edition.js";
import { state, ensureCurrentUserRecord, notifyUiUpdate, readStorage, writeStorage } from "../state/store.js";
import { saveCurrentUserData } from "../services/firebaseSync.js";
import {
    changeCurrentUserPassword,
    logoutUserProfile,
    updateCurrentUserAddress
} from "../services/userActions.js";
import { activateEdition, fillEditionSelects, bindEditionSelects } from "./editionSwitcher.js";
import { openAdminModal } from "./admin.js";
import { openNewsModal } from "./news.js";
import { isAccountDocked, isNouvelle, onAccountToggled, toggleUiMode } from "./nouvelle.js";
import { escapeHtml, getBandKey, getUserDocId } from "../utils/helpers.js";

let activeCommentBandKey = null;

export function isAccountModalOpen() {
    const accountModalEl = document.getElementById("account-modal");
    return Boolean(accountModalEl && !accountModalEl.classList.contains("hidden"));
}

export function isCommentModalOpen() {
    const commentModalEl = document.getElementById("comment-modal");
    return Boolean(commentModalEl && !commentModalEl.classList.contains("hidden"));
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

export function openAccountModal() {
    const accountModalEl = document.getElementById("account-modal");
    const subtitleEl = document.getElementById("account-modal-subtitle");
    const addressSectionEl = document.getElementById("account-address-section");
    const addressInputEl = document.getElementById("account-address-input");
    const addressMsgEl = document.getElementById("account-address-msg");
    const changePwdSectionEl = document.getElementById("change-password-section");
    const currentPwdInputEl = document.getElementById("current-password-input");
    const newPwdInputEl = document.getElementById("new-password-input");
    const pwdMsgEl = document.getElementById("password-change-msg");
    if (!accountModalEl) return;

    const isLoggedIn = Boolean(state.currentUser);
    const homeAddress = state.homeLocation?.address || "";
    if (subtitleEl) subtitleEl.textContent = `Connecté en tant que ${state.currentUser}.`;
    document.getElementById("account-admin-btn")?.classList.toggle("hidden", !state.isAdmin);
    const uiBtnEl = document.getElementById("account-ui-btn");
    if (uiBtnEl) {
        uiBtnEl.textContent = isNouvelle() ? "Revenir à l'interface actuelle" : "Essayer la nouvelle interface (en test)";
    }
    fillEditionSelects(
        document.getElementById("account-default-festival-select"),
        document.getElementById("account-default-year-select"),
        readStorage(STORAGE_KEYS.defaultEdition) || getEditionId()
    );
    if (addressSectionEl) addressSectionEl.classList.toggle("hidden", !isLoggedIn);
    if (changePwdSectionEl) changePwdSectionEl.classList.toggle("hidden", !isLoggedIn);
    if (addressInputEl) addressInputEl.value = homeAddress;
    setAuthFeedback(addressMsgEl, "", false);
    if (currentPwdInputEl) currentPwdInputEl.value = "";
    if (newPwdInputEl) newPwdInputEl.value = "";
    setAuthFeedback(pwdMsgEl, "", false);

    accountModalEl.classList.remove("hidden");
    onAccountToggled(true);
}

export function closeAccountModal() {
    if (!isAccountModalOpen()) return;
    const accountModalEl = document.getElementById("account-modal");
    const hadFocus = accountModalEl.contains(document.activeElement);
    accountModalEl.classList.add("hidden");
    onAccountToggled(false, hadFocus);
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
            rating: u.ratings?.[bandKey] || 0,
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
                    ${isNouvelle() && e.rating ? `<span class="nx-crew-stars" role="img" aria-label="${e.rating} sur 5">${"★".repeat(e.rating)}<i>${"★".repeat(5 - e.rating)}</i></span>` : ""}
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

    const accountModalEl = document.getElementById("account-modal");
    const closeAccountModalBtn = document.getElementById("close-account-modal-btn");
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

    if (profileBtn) profileBtn.addEventListener("click", openAccountModal);
    document.getElementById("account-news-btn")?.addEventListener("click", () => {
        if (!isAccountDocked()) closeAccountModal();
        openNewsModal();
    });
    document.getElementById("account-admin-btn")?.addEventListener("click", () => {
        if (!isAccountDocked()) closeAccountModal();
        openAdminModal();
    });
    document.getElementById("account-ui-btn")?.addEventListener("click", () => {
        closeAccountModal();
        toggleUiMode();
    });
    if (closeAccountModalBtn) closeAccountModalBtn.addEventListener("click", closeAccountModal);
    if (accountModalEl) {
        accountModalEl.addEventListener("click", (e) => {
            if (e.target === accountModalEl) closeAccountModal();
        });
    }
    bindEditionSelects(
        document.getElementById("account-default-festival-select"),
        document.getElementById("account-default-year-select"),
        (chosenId) => {
            writeStorage(STORAGE_KEYS.defaultEdition, chosenId);
            activateEdition(chosenId);
        }
    );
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
            const res = await updateCurrentUserAddress("");
            setAuthFeedback(accountAddressMsgEl, res.ok ? "Adresse supprimée." : res.error, !res.ok);
        });
    }
    if (logoutBtn) {
        logoutBtn.addEventListener("click", async () => {
            if (await logoutUserProfile()) closeAccountModal();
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
            const bandKey = activeCommentBandKey;
            const cleanText = (commentTextareaEl?.value || "").trim();
            const commentBefore = u.comments[bandKey];
            const seenBefore = u.seen[bandKey];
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
            await saveCurrentUserData([["comments", bandKey, commentBefore], ["seen", bandKey, seenBefore]]);
        });
    }
    if (clearCommentBtn) {
        clearCommentBtn.addEventListener("click", async () => {
            if (!activeCommentBandKey) return;
            const u = ensureCurrentUserRecord();
            if (!u) return;
            const bandKey = activeCommentBandKey;
            const commentBefore = u.comments[bandKey];
            delete u.comments[activeCommentBandKey];
            if (commentTextareaEl) commentTextareaEl.value = "";
            if (commentCharCountEl) commentCharCountEl.textContent = "0 / 240";
            renderCommentCrewList(activeCommentBandKey);
            notifyUiUpdate();
            await saveCurrentUserData([["comments", bandKey, commentBefore]]);
        });
    }
}

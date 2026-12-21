import {
    state,
    saveUserSession,
    clearUserSession,
    createEmptyUserRecord,
    createEmptyAccountRecord,
    ensureCurrentUserRecord,
    notifyUiUpdate
} from "../state/store.js";
import { saveCurrentUserData, saveCurrentUserAccount } from "./firebaseSync.js";
import { geocodeAddress } from "./routeService.js";
import { getUserDocId, hashPassword, verifyPassword } from "../utils/helpers.js";

function updateCurrentUserHeaderLabel(labelText) {
    const currentUserLabelEl = document.getElementById("current-user-label");
    if (currentUserLabelEl) currentUserLabelEl.textContent = labelText;
}

export async function selectUserProfile(rawNickname, rawPassword = "") {
    const cleanName = String(rawNickname || "").trim();
    if (!cleanName) {
        return { ok: false, error: "Entre ton prénom ou pseudo." };
    }

    const docId = getUserDocId(cleanName);
    const existingAccount = state.accountsData[docId];
    const existingEditionUser = state.allUsersData[docId];
    const enteredPassword = String(rawPassword ?? "");

    const displayName = existingAccount?.nickname || existingEditionUser?.nickname || cleanName;
    const storedHash = existingAccount?.passwordHash || existingEditionUser?.passwordHash || "";

    if (existingAccount || existingEditionUser) {
        const isValid = await verifyPassword(enteredPassword, storedHash, displayName);
        if (!isValid) {
            return { ok: false, error: "Mot de passe incorrect (par défaut : le pseudo)." };
        }
        const canonicalHash = storedHash || await hashPassword(displayName);
        state.currentUser = displayName;
        if (!existingAccount || !existingAccount.passwordHash) {
            const migratedAccount = existingAccount
                ? { ...existingAccount }
                : createEmptyAccountRecord(displayName);
            migratedAccount.passwordHash = canonicalHash;
            if (!migratedAccount.homeLocation && existingEditionUser?.homeLocation) {
                migratedAccount.homeLocation = existingEditionUser.homeLocation;
            }
            state.accountsData[docId] = migratedAccount;
            saveUserSession(displayName);
            updateCurrentUserHeaderLabel(displayName);
            await saveCurrentUserAccount();
        } else {
            saveUserSession(displayName);
            updateCurrentUserHeaderLabel(displayName);
        }

        if (!existingEditionUser) {
            state.allUsersData[docId] = createEmptyUserRecord(displayName);
            await saveCurrentUserData();
        }
    } else {
        state.currentUser = cleanName;
        const candidatePassword = enteredPassword !== "" ? enteredPassword : cleanName;
        const accountRecord = createEmptyAccountRecord(cleanName);
        accountRecord.passwordHash = await hashPassword(candidatePassword);
        state.accountsData[docId] = accountRecord;
        state.allUsersData[docId] = createEmptyUserRecord(cleanName);
        saveUserSession(cleanName);
        updateCurrentUserHeaderLabel(cleanName);
        await Promise.all([saveCurrentUserAccount(), saveCurrentUserData()]);
    }

    notifyUiUpdate();
    return { ok: true };
}

export async function changeCurrentUserPassword(currentPassword, newPassword) {
    if (!state.currentUser) {
        return { ok: false, error: "Aucun profil connecté." };
    }
    const nextPwd = String(newPassword ?? "").trim();
    if (nextPwd.length < 2) {
        return { ok: false, error: "Le nouveau mot de passe doit contenir au moins 2 caractères." };
    }

    const docId = getUserDocId(state.currentUser);
    const accountRecord = state.accountsData[docId] || createEmptyAccountRecord(state.currentUser);
    const editionRecord = state.allUsersData[docId];
    const storedHash = accountRecord.passwordHash || editionRecord?.passwordHash || "";
    const isValid = await verifyPassword(currentPassword, storedHash, accountRecord.nickname || state.currentUser);

    if (!isValid) {
        return { ok: false, error: "Mot de passe actuel incorrect." };
    }

    accountRecord.passwordHash = await hashPassword(nextPwd);
    state.accountsData[docId] = accountRecord;
    saveUserSession(state.currentUser);
    await saveCurrentUserAccount();
    return { ok: true };
}

export function logoutUserProfile() {
    clearUserSession();
    updateCurrentUserHeaderLabel("Connexion");
    notifyUiUpdate();
}

export async function updateCurrentUserAddress(rawAddress) {
    if (!state.currentUser) {
        return { ok: false, error: "Aucun profil connecté." };
    }
    const cleanAddr = String(rawAddress || "").trim();
    const docId = getUserDocId(state.currentUser);
    const accountRecord = state.accountsData[docId]
        ? { ...state.accountsData[docId] }
        : createEmptyAccountRecord(state.currentUser);
    if (!accountRecord.passwordHash && state.allUsersData[docId]?.passwordHash) {
        accountRecord.passwordHash = state.allUsersData[docId].passwordHash;
    }

    if (!cleanAddr) {
        accountRecord.homeLocation = null;
        state.accountsData[docId] = accountRecord;
        await saveCurrentUserAccount();
        notifyUiUpdate();
        return { ok: true, homeLocation: null };
    }

    const geocoded = await geocodeAddress(cleanAddr);
    if (!geocoded) {
        return { ok: false, error: "Adresse introuvable. Essaie avec une ville ou une adresse plus précise." };
    }

    accountRecord.homeLocation = geocoded;
    state.accountsData[docId] = accountRecord;
    await saveCurrentUserAccount();
    notifyUiUpdate();
    return { ok: true, homeLocation: geocoded };
}

export async function handleToggleHeart(bandKey, color) {
    const u = ensureCurrentUserRecord();
    if (!u) return;
    if (u.hearts[bandKey] === color) {
        delete u.hearts[bandKey];
    } else {
        u.hearts[bandKey] = color;
    }
    notifyUiUpdate();
    await saveCurrentUserData();
}

export async function handleToggleSeen(bandKey) {
    const u = ensureCurrentUserRecord();
    if (!u) return;
    if (u.seen[bandKey]) {
        delete u.seen[bandKey];
    } else {
        u.seen[bandKey] = true;
    }
    notifyUiUpdate();
    await saveCurrentUserData();
}

export async function handleRateBand(bandKey, starValue) {
    const u = ensureCurrentUserRecord();
    if (!u) return;
    const currentRating = u.ratings[bandKey] || 0;
    if (currentRating === starValue) {
        delete u.ratings[bandKey];
    } else {
        u.ratings[bandKey] = starValue;
    }
    notifyUiUpdate();
    await saveCurrentUserData();
}

export async function handleClearBandRating(bandKey) {
    const u = ensureCurrentUserRecord();
    if (!u) return;
    if (u.ratings[bandKey]) {
        delete u.ratings[bandKey];
        notifyUiUpdate();
        await saveCurrentUserData();
    }
}

export async function handleToggleRunningOrder(bandKey) {
    const u = ensureCurrentUserRecord();
    if (!u) return;
    if (u.runningOrder[bandKey]) {
        delete u.runningOrder[bandKey];
    } else {
        u.runningOrder[bandKey] = true;
    }
    notifyUiUpdate();
    await saveCurrentUserData();
}

export async function handleToggleTrash(bandKey) {
    const u = ensureCurrentUserRecord();
    if (!u) return;
    const isCurrentlyHidden = Boolean(u.hiddenBands[bandKey]);
    if (isCurrentlyHidden) {
        delete u.hiddenBands[bandKey];
    } else {
        u.hiddenBands[bandKey] = true;
        if (u.runningOrder[bandKey]) {
            delete u.runningOrder[bandKey];
        }
    }
    notifyUiUpdate();
    await saveCurrentUserData();
}

export async function handleRestoreAllTrash() {
    if (!state.currentUser) return;
    const docId = getUserDocId(state.currentUser);
    if (!state.allUsersData[docId]) return;
    state.allUsersData[docId].hiddenBands = {};
    state.roFilter = "all";
    notifyUiUpdate();
    await saveCurrentUserData();
}

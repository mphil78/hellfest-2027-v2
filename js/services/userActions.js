import {
    state,
    saveUserSession,
    clearUserSession,
    createEmptyUserRecord,
    ensureCurrentUserRecord,
    notifyUiUpdate
} from "../state/store.js";
import { saveCurrentUserData } from "./firebaseSync.js";
import { geocodeAddress } from "./routeService.js";
import { getUserDocId, hashPassword } from "../utils/helpers.js";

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
    const existing = state.allUsersData[docId];
    const enteredPassword = String(rawPassword ?? "");
    const candidatePassword = enteredPassword !== "" ? enteredPassword : cleanName;
    const candidateHash = await hashPassword(candidatePassword);

    if (existing) {
        const expectedHash = existing.passwordHash || await hashPassword(existing.nickname || cleanName);
        if (candidateHash !== expectedHash) {
            return { ok: false, error: "Mot de passe incorrect (par défaut : le pseudo)." };
        }
        state.currentUser = existing.nickname || cleanName;
        if (!existing.passwordHash) {
            existing.passwordHash = expectedHash;
            saveUserSession(state.currentUser);
            updateCurrentUserHeaderLabel(state.currentUser);
            await saveCurrentUserData();
        } else {
            saveUserSession(state.currentUser);
            updateCurrentUserHeaderLabel(state.currentUser);
        }
    } else {
        state.currentUser = cleanName;
        const record = createEmptyUserRecord(cleanName);
        record.passwordHash = candidateHash;
        state.allUsersData[docId] = record;
        saveUserSession(cleanName);
        updateCurrentUserHeaderLabel(cleanName);
        await saveCurrentUserData();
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
    const userRecord = state.allUsersData[docId] || createEmptyUserRecord(state.currentUser);
    const expectedHash = userRecord.passwordHash || await hashPassword(userRecord.nickname || state.currentUser);
    const enteredCurrent = String(currentPassword ?? "") !== "" ? String(currentPassword) : state.currentUser;
    const enteredHash = await hashPassword(enteredCurrent);

    if (enteredHash !== expectedHash) {
        return { ok: false, error: "Mot de passe actuel incorrect." };
    }

    userRecord.passwordHash = await hashPassword(nextPwd);
    state.allUsersData[docId] = userRecord;
    saveUserSession(state.currentUser);
    await saveCurrentUserData();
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
    const userRecord = state.allUsersData[docId] || createEmptyUserRecord(state.currentUser);

    if (!cleanAddr) {
        userRecord.homeLocation = null;
        state.allUsersData[docId] = userRecord;
        await saveCurrentUserData();
        notifyUiUpdate();
        return { ok: true, homeLocation: null };
    }

    const geocoded = await geocodeAddress(cleanAddr);
    if (!geocoded) {
        return { ok: false, error: "Adresse introuvable. Essaie avec une ville ou une adresse plus précise." };
    }

    userRecord.homeLocation = geocoded;
    state.allUsersData[docId] = userRecord;
    await saveCurrentUserData();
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

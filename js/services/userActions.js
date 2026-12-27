import { state, ensureCurrentUserRecord, notifyUiUpdate } from "../state/store.js";
import {
    saveCurrentUserData,
    saveHomeLocation,
    signInMember,
    changeMemberPassword,
    signOutMember
} from "./firebaseSync.js";
import { geocodeAddress } from "./routeService.js";
import { getUserDocId, getBandKey } from "../utils/helpers.js";
import { getLineup } from "../state/edition.js";

export async function selectUserProfile(rawNickname, password, rawInviteCode) {
    const nickname = String(rawNickname || "").trim();
    if (!nickname) {
        return { ok: false, error: "Entre ton prénom ou pseudo." };
    }
    if (!password) {
        return { ok: false, error: "Entre ton mot de passe." };
    }
    return signInMember(nickname, password, String(rawInviteCode || "").trim());
}

export async function changeCurrentUserPassword(currentPassword, newPassword) {
    if (!state.currentUser) {
        return { ok: false, error: "Aucun profil connecté." };
    }
    return changeMemberPassword(currentPassword, newPassword);
}

export function logoutUserProfile() {
    return signOutMember();
}

export async function updateCurrentUserAddress(rawAddress) {
    if (!state.currentUser) {
        return { ok: false, error: "Aucun profil connecté." };
    }
    const cleanAddr = String(rawAddress || "").trim();
    const homeLocation = cleanAddr ? await geocodeAddress(cleanAddr) : null;
    if (cleanAddr && !homeLocation) {
        return { ok: false, error: "Adresse introuvable. Essaie avec une ville ou une adresse plus précise." };
    }
    if (!(await saveHomeLocation(homeLocation))) {
        return { ok: false, error: "Connexion Internet nécessaire pour enregistrer l'adresse." };
    }
    notifyUiUpdate();
    return { ok: true, homeLocation };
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
    await saveCurrentUserData([["hearts", bandKey]]);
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
    await saveCurrentUserData([["seen", bandKey]]);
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
    await saveCurrentUserData([["ratings", bandKey]]);
}

export async function handleClearBandRating(bandKey) {
    const u = ensureCurrentUserRecord();
    if (!u) return;
    if (u.ratings[bandKey]) {
        delete u.ratings[bandKey];
        notifyUiUpdate();
        await saveCurrentUserData([["ratings", bandKey]]);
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
    await saveCurrentUserData([["runningOrder", bandKey]]);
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
    await saveCurrentUserData([["hiddenBands", bandKey], ["runningOrder", bandKey]]);
}

export async function handleRestoreAllTrash() {
    if (!state.currentUser) return;
    const docId = getUserDocId(state.currentUser);
    if (!state.allUsersData[docId]) return;
    const count = Object.values(state.allUsersData[docId].hiddenBands || {}).filter(Boolean).length;
    if (!count || !window.confirm(`Réafficher tes ${count} groupes masqués ? La liste des masqués sera vidée.`)) return;
    const restored = Object.keys(state.allUsersData[docId].hiddenBands);
    state.allUsersData[docId].hiddenBands = {};
    state.showHiddenOnly = false;
    notifyUiUpdate();
    await saveCurrentUserData(restored.map(key => ["hiddenBands", key]));
}

// Clash dans « Mon programme » : ne garde qu'un des concerts qui se chevauchent.
export async function handleKeepOnly(keptKey, droppedKeys) {
    const u = ensureCurrentUserRecord();
    if (!u) return;
    const lineup = getLineup();
    const name = key => lineup.find(b => getBandKey(b) === key)?.band || key;
    if (!window.confirm(`Garder ${name(keptKey)} et retirer ${droppedKeys.map(name).join(", ")} de ton Running Order ?`)) return;
    droppedKeys.forEach(key => delete u.runningOrder[key]);
    notifyUiUpdate();
    await saveCurrentUserData(droppedKeys.map(key => ["runningOrder", key]));
}

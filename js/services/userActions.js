import {
    state,
    CURRENT_USER_STORAGE_KEY,
    ensureCurrentUserRecord,
    notifyUiUpdate
} from "../state/store.js";
import { saveCurrentUserData } from "./firebaseSync.js";
import { getUserDocId } from "../utils/helpers.js";

export async function selectUserProfile(rawNickname) {
    const cleanName = rawNickname.trim();
    if (!cleanName) return;
    state.currentUser = cleanName;
    localStorage.setItem(CURRENT_USER_STORAGE_KEY, cleanName);
    const currentUserLabelEl = document.getElementById("current-user-label");
    if (currentUserLabelEl) currentUserLabelEl.textContent = cleanName;

    const docId = getUserDocId(cleanName);
    if (!state.allUsersData[docId]) {
        state.allUsersData[docId] = {
            nickname: cleanName,
            ratings: {},
            runningOrder: {},
            hiddenBands: {},
            hearts: {},
            seen: {},
            comments: {}
        };
        await saveCurrentUserData();
    }
    notifyUiUpdate();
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

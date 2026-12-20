import { STORAGE_KEYS, LEGACY_STORAGE_KEYS, SESSION_DURATION_MS } from "../config/uiConstants.js";
import { getEditionConfig, getEditionId } from "./edition.js";
import { getUserDocId } from "../utils/helpers.js";

export function readStorage(key, legacyKey = null) {
    try {
        const value = localStorage.getItem(key);
        if (value !== null) return value;
        if (legacyKey) {
            const legacyValue = localStorage.getItem(legacyKey);
            if (legacyValue !== null) {
                localStorage.setItem(key, legacyValue);
                return legacyValue;
            }
        }
    } catch { /* stockage indisponible */ }
    return null;
}

export function writeStorage(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch { /* stockage plein ou indisponible */ }
}

export function removeStorage(key) {
    try {
        localStorage.removeItem(key);
    } catch { /* stockage indisponible */ }
}

function loadAccountsCache() {
    const raw = readStorage(STORAGE_KEYS.accountsCache);
    try {
        return raw ? JSON.parse(raw) : {};
    } catch {
        return {};
    }
}

function loadActiveUserSession() {
    const raw = readStorage(STORAGE_KEYS.userSession);
    if (!raw) return null;
    try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.nickname === "string" && parsed.nickname.trim() && Number(parsed.expiresAt) > Date.now()) {
            return parsed.nickname.trim();
        }
    } catch { /* session invalide */ }
    removeStorage(STORAGE_KEYS.userSession);
    removeStorage(STORAGE_KEYS.currentUser);
    return null;
}

function loadSavedViewMode() {
    const saved = readStorage(STORAGE_KEYS.viewMode, LEGACY_STORAGE_KEYS.viewMode);
    if (saved === "timeline" || saved === "compact") return saved;
    return "condensed";
}

export const state = {
    selectedDay: "Tous",
    selectedStages: new Set(),
    roFilter: "all",
    ratingFilters: new Set(),
    heartFilters: new Set(),
    showTrashInline: false,
    searchQuery: "",
    viewMode: loadSavedViewMode(),
    currentUser: loadActiveUserSession(),
    firebaseReady: false,
    accountsData: loadAccountsCache(),
    allUsersData: {}
};

export const printState = {
    scope: "active", // "active" | "my-ro" | "group-ro" | "all"
    dayOverride: "active", // "active" | "Tous" | dayName
    layout: "grid-portrait", // "grid-portrait" | "chrono"
    hideEmptyStages: true,
    showHearts: true,
    showRatings: true,
    showCrew: true,
    showStyles: true,
    useColors: true
};

export function createEmptyAccountRecord(nickname) {
    return {
        nickname,
        passwordHash: "",
        homeLocation: null
    };
}

export function createEmptyUserRecord(nickname) {
    return {
        nickname,
        ratings: {},
        runningOrder: {},
        hiddenBands: {},
        hearts: {},
        seen: {},
        comments: {}
    };
}

export function persistAccountsCache() {
    writeStorage(STORAGE_KEYS.accountsCache, JSON.stringify(state.accountsData));
}

export function getCurrentUserAccount() {
    if (!state.currentUser) return null;
    const docId = getUserDocId(state.currentUser);
    return state.accountsData[docId] || null;
}

export function saveUserSession(nickname) {
    const payload = {
        nickname,
        expiresAt: Date.now() + SESSION_DURATION_MS
    };
    writeStorage(STORAGE_KEYS.userSession, JSON.stringify(payload));
    writeStorage(STORAGE_KEYS.currentUser, nickname);
}

export function clearUserSession() {
    removeStorage(STORAGE_KEYS.userSession);
    removeStorage(STORAGE_KEYS.currentUser);
    state.currentUser = null;
}

export function saveCurrentUserName(nickname) {
    saveUserSession(nickname);
}

export function saveViewMode(mode) {
    writeStorage(STORAGE_KEYS.viewMode, mode);
}

export function loadUsersCacheForCurrentEdition() {
    const editionId = getEditionId();
    if (!editionId) {
        state.allUsersData = {};
        return;
    }
    const raw = readStorage(STORAGE_KEYS.usersCache(editionId), getEditionConfig()?.legacyUsersCacheKey || null);
    try {
        state.allUsersData = raw ? JSON.parse(raw) : {};
    } catch {
        state.allUsersData = {};
    }
}

export function persistUsersCache() {
    const editionId = getEditionId();
    if (!editionId) return;
    writeStorage(STORAGE_KEYS.usersCache(editionId), JSON.stringify(state.allUsersData));
}

let uiUpdateHandler = null;
let openUserModalHandler = null;

export function registerUiHooks({ onUpdateUI, onOpenUserModal }) {
    if (onUpdateUI) uiUpdateHandler = onUpdateUI;
    if (onOpenUserModal) openUserModalHandler = onOpenUserModal;
}

export function notifyUiUpdate() {
    if (uiUpdateHandler) uiUpdateHandler();
}

export function openAuthPromptIfNeeded() {
    if (openUserModalHandler) openUserModalHandler();
}

export function ensureCurrentUserRecord() {
    if (!state.currentUser) {
        openAuthPromptIfNeeded();
        return null;
    }
    const docId = getUserDocId(state.currentUser);
    if (!state.allUsersData[docId]) {
        state.allUsersData[docId] = createEmptyUserRecord(state.currentUser);
    }
    const u = state.allUsersData[docId];
    const empty = createEmptyUserRecord(state.currentUser);
    Object.keys(empty).forEach(field => {
        if (!u[field]) u[field] = empty[field];
    });
    return u;
}

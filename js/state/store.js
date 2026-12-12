import { STORAGE_KEYS, LEGACY_STORAGE_KEYS } from "../config/uiConstants.js";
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
    currentUser: readStorage(STORAGE_KEYS.currentUser, LEGACY_STORAGE_KEYS.currentUser),
    firebaseReady: false,
    allUsersData: {}
};

export const printState = {
    scope: "active", // "active" | "my-ro" | "group-ro" | "all"
    dayOverride: "active", // "active" | "Tous" | dayName
    layout: "grid-portrait", // "grid-portrait" | "chrono"
    sizeMode: typeof window !== "undefined" && window.innerWidth < 640 ? "phone" : "a4", // "phone" | "a4"
    hideEmptyStages: true,
    showHearts: true,
    showRatings: true,
    showCrew: true,
    showStyles: true,
    useColors: true
};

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

export function saveCurrentUserName(nickname) {
    writeStorage(STORAGE_KEYS.currentUser, nickname);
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

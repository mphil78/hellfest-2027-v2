import { VIEW_MODE_STORAGE_KEY } from "../data/festival.js";
import { getUserDocId } from "../utils/helpers.js";

export const CURRENT_USER_STORAGE_KEY = "hellfest-2027-current-user";
const USERS_CACHE_STORAGE_KEY = "hellfest-2027-users-cache";

function loadCachedUsersData() {
    try {
        const raw = localStorage.getItem(USERS_CACHE_STORAGE_KEY);
        return raw ? JSON.parse(raw) : {};
    } catch {
        return {};
    }
}

function loadSavedViewMode() {
    try {
        const saved = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
        if (saved === "timeline" || saved === "condensed") return saved;
    } catch { /* stockage indisponible */ }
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
    currentUser: localStorage.getItem(CURRENT_USER_STORAGE_KEY) || null,
    firebaseReady: false,
    allUsersData: loadCachedUsersData()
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

export function persistUsersCache() {
    try {
        localStorage.setItem(USERS_CACHE_STORAGE_KEY, JSON.stringify(state.allUsersData));
    } catch { /* stockage plein ou indisponible */ }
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
        state.allUsersData[docId] = {
            nickname: state.currentUser,
            ratings: {},
            runningOrder: {},
            hiddenBands: {},
            hearts: {},
            seen: {},
            comments: {}
        };
    }
    const u = state.allUsersData[docId];
    if (!u.ratings) u.ratings = {};
    if (!u.runningOrder) u.runningOrder = {};
    if (!u.hiddenBands) u.hiddenBands = {};
    if (!u.hearts) u.hearts = {};
    if (!u.seen) u.seen = {};
    if (!u.comments) u.comments = {};
    return u;
}

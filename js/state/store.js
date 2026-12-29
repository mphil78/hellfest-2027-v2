import { STORAGE_PREFIX, STORAGE_KEYS, LEGACY_STORAGE_KEYS } from "../config/uiConstants.js";
import { getEditionConfig, getEditionId } from "./edition.js";
import { getUserDocId } from "../utils/helpers.js";
import { migrateUsers } from "../services/keyMigration.js";
import { clearAllPending } from "../services/pendingChanges.js";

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

// Anciens caches qui contenaient les comptes de tout le monde.
removeStorage(`${STORAGE_PREFIX}:accounts-cache`);
removeStorage(`${STORAGE_PREFIX}:user-session`);
removeStorage(`${STORAGE_PREFIX}:current-user`);

function loadHomeCache() {
    try {
        return JSON.parse(readStorage(STORAGE_KEYS.homeCache));
    } catch {
        return null;
    }
}

function loadSavedViewMode() {
    const saved = readStorage(STORAGE_KEYS.viewMode, LEGACY_STORAGE_KEYS.viewMode);
    if (["timeline", "compact", "programme"].includes(saved)) return saved;
    return "condensed";
}

export const state = {
    selectedDays: new Set(),
    selectedStages: new Set(),
    selectedStyles: new Set(), // identifiants de familles musicales (utils/styles.js)
    roFilters: new Set(),
    showHiddenOnly: false,
    ratingFilters: new Set(),
    heartFilters: new Set(),
    showTrashInline: false,
    searchQuery: "",
    roOn: false, // nouvelle interface : le filtre Running Order
    roPeople: new Set(), // et les personnes cochées (ui/nouvellePersonnes.js)
    programmeWho: "me", // interface actuelle, programme affiché : "me", "all" ou l'identifiant d'un membre
    viewMode: loadSavedViewMode(),
    uiMode: readStorage(STORAGE_KEYS.uiMode) === "nouvelle" ? "nouvelle" : "actuelle",
    currentUser: readStorage(STORAGE_KEYS.member),
    firebaseReady: false,
    syncReady: false, // données de l'édition reçues du serveur
    // Un membre déjà connecté garde l'accès hors ligne.
    access: readStorage(STORAGE_KEYS.member) ? "active" : "loading",
    accessNickname: "",
    isAdmin: false,
    newsSeen: null, // dernier message "Nouveautés" lu (null tant qu'on ne sait pas)
    homeLocation: loadHomeCache(),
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

export function saveMember(nickname) {
    state.currentUser = nickname;
    writeStorage(STORAGE_KEYS.member, nickname);
}

export function saveHomeCache(homeLocation) {
    state.homeLocation = homeLocation;
    writeStorage(STORAGE_KEYS.homeCache, JSON.stringify(homeLocation));
}

// Déconnexion : rien de la bande ne reste sur l'appareil.
export function clearMember() {
    state.currentUser = null;
    state.homeLocation = null;
    state.allUsersData = {};
    state.programmeWho = "me";
    state.roOn = false;
    state.roPeople = new Set();
    if (state.uiMode === "nouvelle") {
        [state.selectedDays, state.selectedStages, state.selectedStyles, state.roFilters, state.ratingFilters, state.heartFilters].forEach(set => set.clear());
        state.showHiddenOnly = false;
        state.showTrashInline = false;
    }
    removeStorage(STORAGE_KEYS.nextRo);
    removeStorage(STORAGE_KEYS.nextPeople);
    removeStorage(STORAGE_KEYS.member);
    removeStorage(STORAGE_KEYS.homeCache);
    clearAllPending();
    try {
        Object.keys(localStorage)
            .filter(key => key.endsWith("users-cache") || key.startsWith(STORAGE_KEYS.nextFilters("")))
            .forEach(removeStorage);
    } catch { /* stockage indisponible */ }
}

export function saveViewMode(mode) {
    writeStorage(STORAGE_KEYS.viewMode, mode);
}

export function loadUsersCacheForCurrentEdition() {
    state.syncReady = false;
    const editionId = getEditionId();
    if (!editionId) {
        state.allUsersData = {};
        return;
    }
    const raw = readStorage(STORAGE_KEYS.usersCache(editionId), getEditionConfig()?.legacyUsersCacheKey || null);
    try {
        state.allUsersData = migrateUsers(raw ? JSON.parse(raw) : {});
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

export function registerUiHooks({ onUpdateUI }) {
    if (onUpdateUI) uiUpdateHandler = onUpdateUI;
}

export function notifyUiUpdate() {
    if (uiUpdateHandler) uiUpdateHandler();
}

export function ensureCurrentUserRecord() {
    if (!state.currentUser) return null;
    const docId = getUserDocId(state.currentUser);
    // Sans données connues, on n'écrit pas : une fiche vide écraserait celle du serveur.
    if (!state.syncReady && !state.allUsersData[docId]) return null;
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

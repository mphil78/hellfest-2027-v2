import { firebaseConfig } from "../config/firebase.js";
import { GLOBAL_ACCOUNTS_APP_ID } from "../config/uiConstants.js";
import {
    state,
    persistUsersCache,
    persistAccountsCache,
    notifyUiUpdate,
    createEmptyUserRecord,
    createEmptyAccountRecord
} from "../state/store.js";
import { getEditionConfig } from "../state/edition.js";
import { getUserDocId } from "../utils/helpers.js";

let authInstance = null;
let dbInstance = null;
let authMod = null;
let firestoreMod = null;
let sdkPromise = null;

let authUser = null;
let unsubscribeSnapshot = null;
let unsubscribeAccounts = null;
let subscribedAppId = null;
let initStarted = false;
let initialSettled = false;
let hooks = {};

async function ensureFirebaseSdk() {
    if (sdkPromise) return sdkPromise;
    sdkPromise = Promise.all([
        import("https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js"),
        import("https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js")
    ]).then(([appModule, authModule, firestoreModule]) => {
        const app = appModule.initializeApp(firebaseConfig);
        authMod = authModule;
        firestoreMod = firestoreModule;
        authInstance = authModule.getAuth(app);
        dbInstance = firestoreModule.getFirestore(app);
    }).catch((err) => {
        sdkPromise = null;
        throw err;
    });
    return sdkPromise;
}

function getFirestoreAppId() {
    const cfg = getEditionConfig();
    return cfg?.firestoreAppId || cfg?.id || null;
}

function usersCollectionPath(appId) {
    return ["artifacts", appId, "public", "data", "festivaliers"];
}

function accountsCollectionPath() {
    return ["artifacts", GLOBAL_ACCOUNTS_APP_ID, "public", "data", "users"];
}

function settleInitialSync() {
    if (initialSettled) return;
    initialSettled = true;
    if (hooks.onInitialSyncSettled) hooks.onInitialSyncSettled();
}

function retryWhenOnline() {
    initStarted = false;
    window.addEventListener("online", () => initFirebaseSync(), { once: true });
}

export function setSyncBadge(status, title) {
    const syncDotEl = document.getElementById("sync-dot");
    const syncStatusLabelEl = document.getElementById("sync-status-label");

    if (syncDotEl) {
        syncDotEl.title = title;
        syncDotEl.classList.toggle("is-live", status === "live");
        syncDotEl.classList.toggle("is-error", status === "error");
    }
    if (syncStatusLabelEl) {
        syncStatusLabelEl.textContent = status === "live" ? "Live" : status === "error" ? "Local" : "Sync";
        syncStatusLabelEl.classList.toggle("is-live", status === "live");
        syncStatusLabelEl.classList.toggle("is-error", status === "error");
    }
}

function subscribeToGlobalAccounts() {
    if (!authUser || !firestoreMod || !dbInstance) return;
    if (unsubscribeAccounts) return;

    const colRef = firestoreMod.collection(dbInstance, ...accountsCollectionPath());
    unsubscribeAccounts = firestoreMod.onSnapshot(colRef, (snapshot) => {
        const updatedAccounts = {};
        snapshot.forEach((docSnap) => {
            updatedAccounts[docSnap.id] = docSnap.data();
        });
        state.accountsData = updatedAccounts;
        persistAccountsCache();
        notifyUiUpdate();
    }, (error) => {
        console.error("Erreur écoute comptes globaux:", error);
    });
}

function subscribeToCurrentEdition() {
    if (!authUser || !firestoreMod || !dbInstance) return;
    const appId = getFirestoreAppId();
    if (!appId) return;

    if (unsubscribeSnapshot) {
        unsubscribeSnapshot();
        unsubscribeSnapshot = null;
    }
    subscribedAppId = appId;
    setSyncBadge("sync", "Synchronisation de l'édition en cours...");

    const colRef = firestoreMod.collection(dbInstance, ...usersCollectionPath(appId));
    unsubscribeSnapshot = firestoreMod.onSnapshot(colRef, (snapshot) => {
        if (subscribedAppId !== getFirestoreAppId()) return;
        const updatedMap = {};
        snapshot.forEach((docSnap) => {
            updatedMap[docSnap.id] = docSnap.data();
        });
        state.allUsersData = updatedMap;
        persistUsersCache();

        if (state.currentUser) {
            const myDocId = getUserDocId(state.currentUser);
            const editionUser = updatedMap[myDocId];
            if (editionUser && (editionUser.homeLocation || editionUser.passwordHash)) {
                const globalAcc = state.accountsData[myDocId];
                let needAccountSave = false;
                const nextAcc = globalAcc
                    ? { ...globalAcc }
                    : createEmptyAccountRecord(editionUser.nickname || state.currentUser);
                if (editionUser.homeLocation && !nextAcc.homeLocation) {
                    nextAcc.homeLocation = editionUser.homeLocation;
                    needAccountSave = true;
                }
                if (editionUser.passwordHash && !nextAcc.passwordHash) {
                    nextAcc.passwordHash = editionUser.passwordHash;
                    needAccountSave = true;
                }
                if (needAccountSave || !globalAcc) {
                    state.accountsData[myDocId] = nextAcc;
                    saveCurrentUserAccount();
                }
                delete editionUser.homeLocation;
                delete editionUser.passwordHash;
                persistUsersCache();
                saveCurrentUserData();
            }
        }

        setSyncBadge("live", "Synchronisé en temps réel avec la bande");
        if (!initialSettled && hooks.onSyncStep) {
            hooks.onSyncStep("Profils synchronisés • Ouverture du Line-Up…");
        }
        if (hooks.onSnapshotAfterUsersUpdate) hooks.onSnapshotAfterUsersUpdate();
        notifyUiUpdate();
        settleInitialSync();
    }, (error) => {
        console.error("Erreur écoute temps réel:", error);
        setSyncBadge("error", "Erreur de lecture Firestore");
        settleInitialSync();
    });
}

// Appelé après un changement d'édition : coupe l'écoute de l'ancienne collection et branche la nouvelle.
export function switchFirebaseEdition() {
    if (!authUser) {
        const offline = navigator.onLine === false;
        setSyncBadge(offline ? "error" : "sync", offline ? "Mode hors-ligne (cache local)" : "Connexion temps réel en cours...");
        return;
    }
    subscribeToCurrentEdition();
}

export async function saveCurrentUserData() {
    if (!state.currentUser) return;
    persistUsersCache();
    const appId = getFirestoreAppId();
    if (!state.firebaseReady || !authInstance?.currentUser || !dbInstance || !firestoreMod || !appId) return;

    const docId = getUserDocId(state.currentUser);
    const userPayload = state.allUsersData[docId] || createEmptyUserRecord(state.currentUser);
    try {
        const ref = firestoreMod.doc(dbInstance, ...usersCollectionPath(appId), docId);
        await firestoreMod.setDoc(ref, {
            nickname: userPayload.nickname,
            ratings: userPayload.ratings || {},
            runningOrder: userPayload.runningOrder || {},
            hiddenBands: userPayload.hiddenBands || {},
            hearts: userPayload.hearts || {},
            seen: userPayload.seen || {},
            comments: userPayload.comments || {},
            updatedAt: Date.now()
        });
    } catch (err) {
        console.error("Erreur sauvegarde Firestore:", err);
    }
}

export async function saveCurrentUserAccount() {
    if (!state.currentUser) return;
    persistAccountsCache();
    if (!state.firebaseReady || !authInstance?.currentUser || !dbInstance || !firestoreMod) return;

    const docId = getUserDocId(state.currentUser);
    const accountPayload = state.accountsData[docId] || createEmptyAccountRecord(state.currentUser);
    try {
        const ref = firestoreMod.doc(dbInstance, ...accountsCollectionPath(), docId);
        await firestoreMod.setDoc(ref, {
            nickname: accountPayload.nickname,
            passwordHash: accountPayload.passwordHash || "",
            homeLocation: accountPayload.homeLocation || null,
            updatedAt: Date.now()
        });
    } catch (err) {
        console.error("Erreur sauvegarde compte global Firestore:", err);
    }
}

export async function initFirebaseSync(options = {}) {
    hooks = { ...hooks, ...options };
    if (initStarted) return;
    initStarted = true;

    if (navigator.onLine === false) {
        setSyncBadge("error", "Mode hors-ligne (cache local)");
        if (hooks.onSyncStep) hooks.onSyncStep("Mode hors-ligne • Chargement du cache local…");
        settleInitialSync();
    } else {
        setSyncBadge("sync", "Connexion temps réel en cours...");
        if (!initialSettled && hooks.onSyncStep) hooks.onSyncStep("Connexion et récupération des profils…");
    }

    try {
        await ensureFirebaseSdk();
    } catch (err) {
        console.error("Erreur chargement SDK Firebase:", err);
        setSyncBadge("error", "Mode local (SDK hors-ligne)");
        settleInitialSync();
        retryWhenOnline();
        return;
    }

    try {
        await authMod.signInAnonymously(authInstance);
    } catch (err) {
        console.error("Erreur Auth Anonyme:", err);
        setSyncBadge("error", "Authentification Firebase impossible");
        settleInitialSync();
        retryWhenOnline();
        return;
    }

    authMod.onAuthStateChanged(authInstance, (user) => {
        if (!user) return;
        const isFirstAuth = !authUser;
        authUser = user;
        state.firebaseReady = true;
        if (!initialSettled && hooks.onSyncStep) {
            hooks.onSyncStep("Synchronisation des Running Orders…");
        }
        if (isFirstAuth || !unsubscribeAccounts) subscribeToGlobalAccounts();
        if (isFirstAuth || !unsubscribeSnapshot) subscribeToCurrentEdition();
    });
}

import { firebaseConfig, appId } from "../config/firebase.js";
import { state, persistUsersCache, notifyUiUpdate } from "../state/store.js";
import { getUserDocId } from "../utils/helpers.js";

let authInstance = null;
let dbInstance = null;
let docFn = null;
let setDocFn = null;
let sdkPromise = null;

async function ensureFirebaseSdk() {
    if (sdkPromise) return sdkPromise;
    sdkPromise = Promise.all([
        import("https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js"),
        import("https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js")
    ]).then(([appMod, authMod, firestoreMod]) => {
        const app = appMod.initializeApp(firebaseConfig);
        authInstance = authMod.getAuth(app);
        dbInstance = firestoreMod.getFirestore(app);
        docFn = firestoreMod.doc;
        setDocFn = firestoreMod.setDoc;
        return { authMod, firestoreMod };
    }).catch((err) => {
        sdkPromise = null;
        throw err;
    });
    return sdkPromise;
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

export async function saveCurrentUserData() {
    if (!state.currentUser) return;
    persistUsersCache();
    if (!state.firebaseReady || !authInstance?.currentUser || !dbInstance || !docFn || !setDocFn) return;

    const docId = getUserDocId(state.currentUser);
    const userPayload = state.allUsersData[docId] || {
        nickname: state.currentUser,
        ratings: {},
        runningOrder: {},
        hiddenBands: {},
        hearts: {},
        seen: {},
        comments: {}
    };
    try {
        const ref = docFn(dbInstance, "artifacts", appId, "public", "data", "festivaliers", docId);
        await setDocFn(ref, {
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

export async function initFirebaseSync({ onSnapshotAfterUsersUpdate, onSyncStep, onInitialSyncSettled } = {}) {
    let settled = false;
    const settleOnce = () => {
        if (settled) return;
        settled = true;
        if (onInitialSyncSettled) onInitialSyncSettled();
    };

    if (navigator.onLine === false) {
        setSyncBadge("error", "Mode hors-ligne (cache local)");
        if (onSyncStep) onSyncStep("Mode hors-ligne • Chargement du cache local…");
        settleOnce();
    } else {
        setSyncBadge("sync", "Connexion temps réel en cours...");
        if (onSyncStep) onSyncStep("Connexion et récupération des profils…");
    }

    let authMod;
    let firestoreMod;
    try {
        ({ authMod, firestoreMod } = await ensureFirebaseSdk());
    } catch (err) {
        console.error("Erreur chargement SDK Firebase:", err);
        setSyncBadge("error", "Mode local (SDK hors-ligne)");
        settleOnce();
        window.addEventListener("online", () => initFirebaseSync({ onSnapshotAfterUsersUpdate }), { once: true });
        return;
    }

    try {
        await authMod.signInAnonymously(authInstance);
    } catch (err) {
        console.error("Erreur Auth Anonyme:", err);
        setSyncBadge("error", "Authentification Firebase impossible");
        settleOnce();
        window.addEventListener("online", () => initFirebaseSync({ onSnapshotAfterUsersUpdate }), { once: true });
        return;
    }

    authMod.onAuthStateChanged(authInstance, (user) => {
        if (!user) return;
        state.firebaseReady = true;
        if (!settled && onSyncStep) {
            onSyncStep("Synchronisation des Running Orders…");
        }

        const colRef = firestoreMod.collection(dbInstance, "artifacts", appId, "public", "data", "festivaliers");
        firestoreMod.onSnapshot(colRef, (snapshot) => {
            const updatedMap = {};
            snapshot.forEach((docSnap) => {
                updatedMap[docSnap.id] = docSnap.data();
            });
            state.allUsersData = updatedMap;
            persistUsersCache();
            setSyncBadge("live", "Synchronisé en temps réel avec la bande");
            if (!settled && onSyncStep) {
                onSyncStep("Profils synchronisés • Ouverture du Line-Up…");
            }
            if (onSnapshotAfterUsersUpdate) onSnapshotAfterUsersUpdate();
            notifyUiUpdate();
            settleOnce();
        }, (error) => {
            console.error("Erreur écoute temps réel:", error);
            setSyncBadge("error", "Erreur de lecture Firestore");
            settleOnce();
        });
    });
}

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, doc, setDoc, collection, onSnapshot } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

import { firebaseConfig, appId } from "../config/firebase.js";
import { state, persistUsersCache, notifyUiUpdate } from "../state/store.js";
import { getUserDocId } from "../utils/helpers.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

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
    if (!state.firebaseReady || !auth.currentUser) return;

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
        const ref = doc(db, "artifacts", appId, "public", "data", "festivaliers", docId);
        await setDoc(ref, {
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

export async function initFirebaseSync({ onSnapshotAfterUsersUpdate } = {}) {
    setSyncBadge("sync", "Connexion temps réel en cours...");
    try {
        await signInAnonymously(auth);
    } catch (err) {
        console.error("Erreur Auth Anonyme:", err);
        setSyncBadge("error", "Authentification Firebase impossible");
        return;
    }

    onAuthStateChanged(auth, (user) => {
        if (!user) return;
        state.firebaseReady = true;
        setSyncBadge("live", "Synchronisé en temps réel avec la bande");

        const colRef = collection(db, "artifacts", appId, "public", "data", "festivaliers");
        onSnapshot(colRef, (snapshot) => {
            const updatedMap = {};
            snapshot.forEach((docSnap) => {
                updatedMap[docSnap.id] = docSnap.data();
            });
            state.allUsersData = updatedMap;
            persistUsersCache();
            if (onSnapshotAfterUsersUpdate) onSnapshotAfterUsersUpdate();
            notifyUiUpdate();
        }, (error) => {
            console.error("Erreur écoute temps réel:", error);
            setSyncBadge("error", "Erreur de lecture Firestore");
        });
    });
}

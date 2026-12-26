import { firebaseConfig } from "../config/firebase.js";
import { GLOBAL_ACCOUNTS_APP_ID, MEMBER_EMAIL_DOMAIN } from "../config/uiConstants.js";
import {
    state,
    persistUsersCache,
    notifyUiUpdate,
    createEmptyUserRecord,
    saveMember,
    saveHomeCache,
    clearMember
} from "../state/store.js";
import { getEditionConfig } from "../state/edition.js";
import { getUserDocId } from "../utils/helpers.js";

let authInstance = null;
let dbInstance = null;
let authMod = null;
let firestoreMod = null;
let sdkPromise = null;

let memberId = null; // docId du membre connecté et vérifié
let memberUid = null;
let authBusy = false; // connexion en cours : on ignore les changements intermédiaires
let unsubscribeSnapshot = null;
let unsubscribeHome = null;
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

function memberPath(docId) {
    return ["members", docId];
}

function legacyAccountPath(docId) {
    return ["artifacts", GLOBAL_ACCOUNTS_APP_ID, "public", "data", "users", docId];
}

function docRef(path) {
    return firestoreMod.doc(dbInstance, ...path);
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

function setUserLabel(text) {
    const labelEl = document.getElementById("current-user-label");
    if (labelEl) labelEl.textContent = text;
}

function stopListening() {
    unsubscribeSnapshot?.();
    unsubscribeHome?.();
    unsubscribeSnapshot = null;
    unsubscribeHome = null;
    state.syncReady = false;
}

function endSession() {
    stopListening();
    memberId = null;
    memberUid = null;
    state.firebaseReady = false;
    clearMember();
    setUserLabel("Connexion");
    setSyncBadge("sync", "Connecte-toi pour synchroniser");
    notifyUiUpdate();
}

function startSession(docId, uid, nickname) {
    stopListening();
    if (state.currentUser !== nickname) saveHomeCache(null);
    memberId = docId;
    memberUid = uid;
    state.firebaseReady = true;
    saveMember(nickname);
    setUserLabel(nickname);
    subscribeToHome();
    subscribeToCurrentEdition();
    migrateLegacyAccount().catch((err) => console.error("Erreur reprise ancien compte:", err));
    notifyUiUpdate();
}

function subscribeToHome() {
    unsubscribeHome = firestoreMod.onSnapshot(docRef(["private", memberUid]), (snap) => {
        saveHomeCache(snap.data()?.homeLocation || null);
        notifyUiUpdate();
    }, (error) => {
        console.error("Erreur écoute des données personnelles:", error);
    });
}

// Reprend l'adresse enregistrée par une ancienne version, sans écraser une adresse plus récente.
async function keepOldHomeLocation(homeLocation) {
    if (!homeLocation) return;
    const ref = docRef(["private", memberUid]);
    const snap = await firestoreMod.getDoc(ref);
    if (!snap.data()?.homeLocation) await firestoreMod.setDoc(ref, { homeLocation });
}

async function migrateLegacyAccount() {
    const ref = docRef(legacyAccountPath(memberId));
    const snap = await firestoreMod.getDoc(ref);
    if (!snap.exists()) return;
    await keepOldHomeLocation(snap.data().homeLocation);
    await firestoreMod.deleteDoc(ref);
}

// Première réception du serveur : crée ma fiche si besoin, ou retire les anciens champs sensibles.
async function prepareMyRecord() {
    const mine = state.allUsersData[memberId];
    if (!mine) {
        state.allUsersData[memberId] = createEmptyUserRecord(state.currentUser);
    } else if (mine.homeLocation || mine.passwordHash) {
        await keepOldHomeLocation(mine.homeLocation);
        delete mine.homeLocation;
        delete mine.passwordHash;
    } else {
        return;
    }
    await saveCurrentUserData();
}

function subscribeToCurrentEdition() {
    if (!memberId) return;
    const appId = getFirestoreAppId();
    if (!appId) return;

    unsubscribeSnapshot?.();
    state.syncReady = false;
    subscribedAppId = appId;
    setSyncBadge("sync", "Synchronisation de l'édition en cours...");

    const colRef = firestoreMod.collection(dbInstance, ...usersCollectionPath(appId));
    unsubscribeSnapshot = firestoreMod.onSnapshot(colRef, { includeMetadataChanges: true }, (snapshot) => {
        if (subscribedAppId !== getFirestoreAppId()) return;
        // Un premier instantané venant du cache peut être vide : on attend le serveur.
        const isFirst = !state.syncReady;
        if (isFirst && snapshot.metadata.fromCache) return;

        const updatedMap = {};
        snapshot.forEach((docSnap) => {
            updatedMap[docSnap.id] = docSnap.data();
        });
        state.allUsersData = updatedMap;
        state.syncReady = true;
        persistUsersCache();
        if (isFirst) prepareMyRecord().catch((err) => console.error("Erreur préparation du profil:", err));

        setSyncBadge("live", "Synchronisé en temps réel avec la bande");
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
    if (!memberId) {
        const offline = navigator.onLine === false;
        setSyncBadge(offline ? "error" : "sync", offline ? "Mode hors-ligne (cache local)" : "Connecte-toi pour synchroniser");
        return;
    }
    subscribeToCurrentEdition();
}

export async function saveCurrentUserData() {
    if (!state.currentUser) return;
    persistUsersCache();
    const appId = getFirestoreAppId();
    const docId = getUserDocId(state.currentUser);
    if (docId !== memberId || !state.syncReady || appId !== subscribedAppId) return;

    const userPayload = state.allUsersData[docId] || createEmptyUserRecord(state.currentUser);
    try {
        const ref = docRef([...usersCollectionPath(appId), docId]);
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

export async function saveHomeLocation(homeLocation) {
    if (!memberUid) return false;
    try {
        await firestoreMod.setDoc(docRef(["private", memberUid]), { homeLocation });
    } catch (err) {
        console.error("Erreur sauvegarde de l'adresse:", err);
        return false;
    }
    saveHomeCache(homeLocation);
    return true;
}

const BAD_LOGIN_CODES = ["auth/invalid-credential", "auth/invalid-login-credentials", "auth/user-not-found", "auth/wrong-password"];

function describeAuthError(err) {
    if (err?.code === "auth/weak-password") return "Le mot de passe doit contenir au moins 6 caractères.";
    if (err?.code === "auth/too-many-requests") return "Trop d'essais. Patiente quelques minutes.";
    if (err?.code === "auth/network-request-failed") return "Connexion impossible. Vérifie ta connexion Internet.";
    return `Connexion impossible (${err?.code || "erreur inconnue"}).`;
}

// Connexion, ou création du compte si le code d'invitation est fourni.
export async function signInMember(nickname, password, inviteCode) {
    const docId = getUserDocId(nickname);
    const email = `${docId}@${MEMBER_EMAIL_DOMAIN}`;
    const fail = (error) => ({ ok: false, error });
    let user = null;
    let created = false;

    authBusy = true;
    try {
        await ensureFirebaseSdk();
        try {
            ({ user } = await authMod.signInWithEmailAndPassword(authInstance, email, password));
        } catch (err) {
            if (!BAD_LOGIN_CODES.includes(err.code)) throw err;
            if (!inviteCode) return fail("Mot de passe incorrect. Première connexion ? Ajoute le code d'invitation.");
            try {
                ({ user } = await authMod.createUserWithEmailAndPassword(authInstance, email, password));
                created = true;
            } catch (createErr) {
                if (createErr.code === "auth/email-already-in-use") return fail("Mot de passe incorrect pour ce pseudo.");
                throw createErr;
            }
        }

        // Le compte sans fiche membre est inutilisable : on le supprime pour libérer le pseudo.
        const abandon = async (error) => {
            await (created ? authMod.deleteUser(user) : authMod.signOut(authInstance));
            endSession();
            return fail(error);
        };

        const ref = docRef(memberPath(docId));
        const snap = await firestoreMod.getDoc(ref);
        if (snap.exists()) {
            if (snap.data().uid !== user.uid) return abandon("Ce pseudo doit être réinitialisé par l'administrateur.");
            startSession(docId, user.uid, snap.data().nickname);
        } else {
            if (!inviteCode) return abandon("Ajoute le code d'invitation pour terminer l'inscription.");
            try {
                await firestoreMod.setDoc(ref, { uid: user.uid, nickname, invite: inviteCode, createdAt: Date.now() });
            } catch (err) {
                if (err.code !== "permission-denied") throw err;
                return abandon("Code d'invitation incorrect.");
            }
            startSession(docId, user.uid, nickname);
        }
        return { ok: true };
    } catch (err) {
        console.error("Erreur de connexion:", err);
        if (user) {
            await authMod.signOut(authInstance).catch(() => {});
            endSession();
        }
        return fail(describeAuthError(err));
    } finally {
        authBusy = false;
    }
}

export async function changeMemberPassword(currentPassword, newPassword) {
    const user = authInstance?.currentUser;
    if (!user || !memberId) return { ok: false, error: "Connexion Internet nécessaire." };
    try {
        const credential = authMod.EmailAuthProvider.credential(user.email, currentPassword);
        await authMod.reauthenticateWithCredential(user, credential);
        await authMod.updatePassword(user, newPassword);
        return { ok: true };
    } catch (err) {
        if (BAD_LOGIN_CODES.includes(err.code)) return { ok: false, error: "Mot de passe actuel incorrect." };
        return { ok: false, error: describeAuthError(err) };
    }
}

export async function signOutMember() {
    endSession();
    try {
        await authMod?.signOut(authInstance);
    } catch (err) {
        console.error("Erreur de déconnexion:", err);
    }
}

// Session retrouvée (ou non) au démarrage.
async function handleAuthUser(user) {
    if (authBusy) return;
    if (!user || user.isAnonymous) {
        endSession();
        settleInitialSync();
        return;
    }
    const docId = user.email.split("@")[0];
    if (memberId === docId) return;
    try {
        const snap = await firestoreMod.getDoc(docRef(memberPath(docId)));
        if (snap.exists() && snap.data().uid === user.uid) {
            startSession(docId, user.uid, snap.data().nickname);
        } else {
            await signOutMember();
            settleInitialSync();
        }
    } catch (err) {
        console.error("Erreur de vérification du compte:", err);
        setSyncBadge("error", "Mode local (cache)");
        settleInitialSync();
        window.addEventListener("online", () => handleAuthUser(authInstance.currentUser), { once: true });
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

    authMod.onAuthStateChanged(authInstance, handleAuthUser);
}

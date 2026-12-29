import { firebaseConfig } from "../config/firebase.js";
import { GLOBAL_ACCOUNTS_APP_ID, MEMBER_EMAIL_DOMAIN, STORAGE_KEYS } from "../config/uiConstants.js";
import {
    state,
    persistUsersCache,
    notifyUiUpdate,
    createEmptyUserRecord,
    saveMember,
    saveHomeCache,
    clearMember,
    readStorage,
    writeStorage,
    removeStorage
} from "../state/store.js";
import { getEditionConfig, getEditionId } from "../state/edition.js";
import { getPending, hasPending, recordPending, reconcile, addPending, clearSent } from "./pendingChanges.js";
import { createKeyResolver, migrateUsers, listMoves } from "./keyMigration.js";
import { getUserDocId } from "../utils/helpers.js";

let authInstance = null;
let dbInstance = null;
let authMod = null;
let firestoreMod = null;
let sdkPromise = null;

let memberId = null; // docId du membre actif
let session = null; // { docId, uid } du compte connecté, actif ou non
let authBusy = false; // connexion en cours : on ignore les changements intermédiaires
let unsubscribeSnapshot = null;
let unsubscribeHome = null;
let unsubscribeMember = null;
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
    const syncStatusLabelEl = document.getElementById("sync-status-label");

    // Une pastille par interface (actuelle et nouvelle).
    document.querySelectorAll(".sync-dot").forEach((dotEl) => {
        dotEl.title = title;
        dotEl.classList.toggle("is-live", status === "live");
        dotEl.classList.toggle("is-error", status === "error");
    });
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

// Écran affiché : "active" montre l'application, les autres valeurs la page d'accès.
function setAccess(access, nickname = "") {
    state.access = access;
    state.accessNickname = nickname;
    notifyUiUpdate();
}

function stopData() {
    unsubscribeSnapshot?.();
    unsubscribeHome?.();
    unsubscribeSnapshot = null;
    unsubscribeHome = null;
    memberId = null;
    state.syncReady = false;
    state.firebaseReady = false;
    state.isAdmin = false;
    state.newsSeen = null;
}

// Coupe tout et efface de l'appareil ce qui vient de la bande.
function endSession() {
    stopData();
    unsubscribeMember?.();
    unsubscribeMember = null;
    session = null;
    clearMember();
    setUserLabel("Connexion");
    setSyncBadge("sync", "Connecte-toi pour synchroniser");
}

async function readReset(docId) {
    const snap = await firestoreMod.getDoc(docRef(["resets", docId]));
    return { gen: snap.data()?.gen || 0, open: Boolean(snap.data()?.open) };
}

// Pas de session : connexion, ou choix d'un nouveau mot de passe si le dernier pseudo a été réinitialisé.
async function showSignedOut() {
    const nickname = readStorage(STORAGE_KEYS.lastPseudo) || "";
    let reset = { open: false };
    if (nickname) {
        try {
            reset = await readReset(getUserDocId(nickname));
        } catch (err) {
            console.error("Erreur de lecture des réinitialisations:", err);
        }
    }
    setAccess(reset.open ? "reset" : "login", nickname);
}

// Le compte connecté n'est plus titulaire du pseudo (réinitialisé ou libéré).
async function lostAccess() {
    endSession();
    try {
        await authMod.signOut(authInstance);
    } catch (err) {
        console.error("Erreur de déconnexion:", err);
    }
    await showSignedOut();
    settleInitialSync();
}

function startData(docId, nickname) {
    memberId = docId;
    state.firebaseReady = true;
    saveMember(nickname);
    setUserLabel(nickname);
    subscribeToHome();
    subscribeToCurrentEdition();
    migrateOldHomes().catch((err) => console.error("Erreur reprise ancienne adresse:", err));
    firestoreMod.getDoc(docRef(["admins", session.uid]))
        .then((snap) => {
            state.isAdmin = snap.exists();
            notifyUiUpdate();
        })
        .catch((err) => console.error("Erreur vérification administrateur:", err));
    setAccess("active", nickname);
}

function applyMember(docId, member) {
    if (!member || member.uid !== session.uid) {
        lostAccess();
        return;
    }
    const status = member.status || "active";
    if (status === "active") {
        state.newsSeen = Math.max(member.newsSeen || 0, state.newsSeen || 0);
        if (memberId !== docId) startData(docId, member.nickname);
        return;
    }
    // En attente, bloqué ou supprimé : on reste connecté pour voir le statut changer en direct.
    stopData();
    clearMember();
    setUserLabel("Connexion");
    setAccess(status, member.nickname);
    settleInitialSync();
}

function openMember(docId, uid) {
    stopData();
    unsubscribeMember?.();
    session = { docId, uid };
    writeStorage(STORAGE_KEYS.lastPseudo, state.accessNickname || state.currentUser || docId);
    unsubscribeMember = firestoreMod.onSnapshot(docRef(memberPath(docId)), { includeMetadataChanges: true }, (snap) => {
        // Seul le serveur fait foi : hors ligne, on garde l'accès déjà accordé.
        if (snap.metadata.fromCache || snap.metadata.hasPendingWrites || session?.uid !== uid) return;
        if (snap.data()?.nickname) writeStorage(STORAGE_KEYS.lastPseudo, snap.data().nickname);
        applyMember(docId, snap.data());
    }, (error) => {
        console.error("Erreur écoute du compte:", error);
        if (error.code === "permission-denied") lostAccess();
    });
}

function subscribeToHome() {
    unsubscribeHome = firestoreMod.onSnapshot(docRef(["homes", memberId]), (snap) => {
        saveHomeCache(snap.data()?.homeLocation || null);
        notifyUiUpdate();
    }, (error) => {
        console.error("Erreur écoute des données personnelles:", error);
    });
}

// Reprend l'adresse enregistrée par une ancienne version, sans écraser une adresse plus récente.
async function keepOldHomeLocation(homeLocation) {
    if (!homeLocation) return;
    const ref = docRef(["homes", memberId]);
    const snap = await firestoreMod.getDoc(ref);
    if (!snap.data()?.homeLocation) await firestoreMod.setDoc(ref, { homeLocation });
}

async function migrateOldHomes() {
    for (const path of [["private", session.uid], legacyAccountPath(memberId)]) {
        const ref = docRef(path);
        const snap = await firestoreMod.getDoc(ref);
        if (!snap.exists()) continue;
        await keepOldHomeLocation(snap.data().homeLocation);
        await firestoreMod.deleteDoc(ref);
    }
}

// Première réception du serveur : crée ma fiche si besoin, ou retire les anciens champs sensibles.
async function prepareMyRecord() {
    const mine = state.allUsersData[memberId];
    const ref = docRef([...usersCollectionPath(subscribedAppId), memberId]);
    if (!mine) {
        state.allUsersData[memberId] = createEmptyUserRecord(state.currentUser);
        await firestoreMod.setDoc(ref, { nickname: state.currentUser, updatedAt: Date.now() }, { merge: true });
    } else if (mine.homeLocation || mine.passwordHash) {
        await keepOldHomeLocation(mine.homeLocation);
        delete mine.homeLocation;
        delete mine.passwordHash;
        await firestoreMod.setDoc(ref, {
            homeLocation: firestoreMod.deleteField(),
            passwordHash: firestoreMod.deleteField()
        }, { merge: true });
    }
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
        const editionId = getEditionId();
        const resolveKey = createKeyResolver();
        const moves = listMoves(updatedMap[memberId], resolveKey);
        migrateUsers(updatedMap, resolveKey);
        const confirmed = !snapshot.metadata.fromCache && !snapshot.metadata.hasPendingWrites;
        if (hasPending(editionId, memberId)) {
            const mine = updatedMap[memberId] || createEmptyUserRecord(state.currentUser);
            reconcile(editionId, memberId, mine, { resolveKey, confirmed });
            updatedMap[memberId] = mine;
        }
        if (confirmed) addPending(editionId, memberId, moves);
        state.allUsersData = updatedMap;
        state.syncReady = true;
        persistUsersCache();
        if (isFirst) {
            prepareMyRecord()
                .then(() => saveCurrentUserData())
                .catch((err) => console.error("Erreur préparation du profil:", err));
        } else if (confirmed && moves.length) {
            saveCurrentUserData();
        }

        setSyncBadge("live", `Synchronisé en temps réel avec ${state.uiMode === "nouvelle" ? "tes amis" : "la bande"}`);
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

// changes : liste de [champ, clé du groupe, valeur d'avant], gardés jusqu'à confirmation du serveur.
// Seules les clés modifiées sont écrites : le reste de la fiche a pu changer sur un autre appareil.
export async function saveCurrentUserData(changes = []) {
    if (!state.currentUser) return;
    persistUsersCache();
    const appId = getFirestoreAppId();
    const editionId = getEditionId();
    const docId = getUserDocId(state.currentUser);
    recordPending(editionId, docId, state.allUsersData[docId], changes);
    if (docId !== memberId || !state.syncReady || appId !== subscribedAppId) return;

    const sent = getPending(editionId, docId);
    const entries = Object.entries(sent);
    if (!entries.length) return;

    // La date est celle de la dernière saisie, pas celle de l'envoi (voir reconcile).
    const data = { nickname: state.currentUser, updatedAt: Math.max(...entries.map(([, e]) => e.at)) };
    entries.forEach(([path, { value }]) => {
        const [field, key] = path.split("/");
        data[field] ||= {};
        data[field][key] = value === null ? firestoreMod.deleteField() : value;
    });
    try {
        const ref = docRef([...usersCollectionPath(appId), docId]);
        await firestoreMod.setDoc(ref, data, { merge: true });
        // La promesse n'aboutit qu'une fois l'écriture acceptée par le serveur.
        clearSent(editionId, docId, sent);
    } catch (err) {
        console.error("Erreur sauvegarde Firestore:", err);
    }
}

export async function saveHomeLocation(homeLocation) {
    if (!memberId) return false;
    try {
        await firestoreMod.setDoc(docRef(["homes", memberId]), { homeLocation });
    } catch (err) {
        console.error("Erreur sauvegarde de l'adresse:", err);
        return false;
    }
    saveHomeCache(homeLocation);
    return true;
}

export async function saveNewsSeen(newsSeen) {
    if (!memberId) return;
    try {
        await firestoreMod.updateDoc(docRef(memberPath(memberId)), { newsSeen });
    } catch (err) {
        console.error("Erreur sauvegarde des nouveautés lues:", err);
    }
}

// Accès à Firestore pour l'écran d'administration.
export function firestoreContext() {
    return { fs: firestoreMod, db: dbInstance };
}

const BAD_LOGIN_CODES = ["auth/invalid-credential", "auth/invalid-login-credentials", "auth/user-not-found", "auth/wrong-password"];

function describeAuthError(err) {
    if (err?.code === "auth/weak-password") return "Le mot de passe doit contenir au moins 6 caractères.";
    if (err?.code === "auth/too-many-requests") return "Trop d'essais. Patiente quelques minutes.";
    if (err?.code === "auth/network-request-failed") return "Connexion impossible. Vérifie ta connexion Internet.";
    return `Connexion impossible (${err?.code || "erreur inconnue"}).`;
}

function memberEmail(docId, gen) {
    return `${docId}${gen ? `.${gen}` : ""}@${MEMBER_EMAIL_DOMAIN}`;
}

// Connexion, inscription, ou nouveau mot de passe après réinitialisation.
export async function signInMember(nickname, password, inviteCode) {
    const docId = getUserDocId(nickname);
    const fail = (error) => ({ ok: false, error });
    let user = null;
    let created = false;

    authBusy = true;
    try {
        await ensureFirebaseSdk();
        const reset = await readReset(docId);
        if (reset.open && !inviteCode) {
            setAccess("reset", nickname);
            return fail("Choisis un nouveau mot de passe et entre le code d'invitation.");
        }
        const email = memberEmail(docId, reset.gen);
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

        // Un compte sans fiche membre est inutilisable : on le supprime pour libérer le pseudo.
        const abandon = async (error) => {
            await (created ? authMod.deleteUser(user) : authMod.signOut(authInstance));
            endSession();
            return fail(error);
        };

        const ref = docRef(memberPath(docId));
        const member = (await firestoreMod.getDoc(ref)).data();
        if (member?.uid !== user.uid) {
            if (member && member.uid !== "") return abandon("Ce pseudo est déjà pris.");
            if (!inviteCode) return abandon("Ajoute le code d'invitation pour terminer l'inscription.");
            try {
                if (member) {
                    const batch = firestoreMod.writeBatch(dbInstance);
                    batch.update(ref, { uid: user.uid, invite: inviteCode });
                    batch.update(docRef(["resets", docId]), { open: false });
                    await batch.commit();
                } else {
                    await firestoreMod.setDoc(ref, { uid: user.uid, nickname, invite: inviteCode, status: "pending", createdAt: Date.now() });
                }
            } catch (err) {
                if (err.code !== "permission-denied") throw err;
                return abandon("Code d'invitation incorrect.");
            }
        }
        writeStorage(STORAGE_KEYS.lastPseudo, member?.nickname || nickname);
        state.accessNickname = member?.nickname || nickname;
        openMember(docId, user.uid);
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
    removeStorage(STORAGE_KEYS.lastPseudo);
    endSession();
    setAccess("login");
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
        // Les écrans de réinitialisation ne doivent pas être remplacés par la déconnexion qui les précède.
        if (state.access !== "reset") {
            endSession();
            await showSignedOut();
        }
        settleInitialSync();
        return;
    }
    const docId = user.email.split("@")[0].split(".")[0];
    if (session?.uid === user.uid) return;
    openMember(docId, user.uid);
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

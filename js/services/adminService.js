// Gestion des membres. Les droits sont vérifiés par firestore.rules, pas par ce code.
import { firestoreContext } from "./firebaseSync.js";
import { EDITIONS, importEditionData } from "../festivals/registry.js";
import { GLOBAL_ACCOUNTS_APP_ID } from "../config/uiConstants.js";

const ref = (...path) => {
    const { fs, db } = firestoreContext();
    return fs.doc(db, ...path);
};

async function readAll(...path) {
    const { fs, db } = firestoreContext();
    const snapshot = await fs.getDocs(fs.collection(db, ...path));
    const docs = [];
    snapshot.forEach((docSnap) => docs.push({ id: docSnap.id, ...docSnap.data() }));
    return docs;
}

async function getAppIds() {
    const ids = [];
    for (const entry of EDITIONS) {
        const { config } = await importEditionData(entry);
        ids.push(config.firestoreAppId || entry.id);
    }
    return ids;
}

async function nextGeneration(docId) {
    const { fs } = firestoreContext();
    const snap = await fs.getDoc(ref("resets", docId));
    return (snap.data()?.gen || 0) + 1;
}

export async function listMembers() {
    const members = await readAll("members");
    return members.sort((a, b) => String(a.nickname).localeCompare(String(b.nickname), "fr"));
}

export function setMemberStatus(docId, status) {
    const { fs } = firestoreContext();
    return fs.updateDoc(ref("members", docId), { status });
}

// Vide le titulaire : la personne choisit un nouveau mot de passe, ses choix restent sous son pseudo.
export async function resetMemberPassword(docId) {
    const { fs, db } = firestoreContext();
    const batch = fs.writeBatch(db);
    batch.set(ref("resets", docId), { gen: await nextGeneration(docId), open: true });
    batch.update(ref("members", docId), { uid: "" });
    await batch.commit();
}

export async function removeMember(docId) {
    const { fs, db } = firestoreContext();
    const batch = fs.writeBatch(db);
    for (const appId of await getAppIds()) {
        batch.delete(ref("artifacts", appId, "public", "data", "festivaliers", docId));
    }
    batch.delete(ref("homes", docId));
    batch.delete(ref("artifacts", GLOBAL_ACCOUNTS_APP_ID, "public", "data", "users", docId));
    batch.update(ref("members", docId), { status: "removed" });
    await batch.commit();
}

// Après suppression : le pseudo redevient disponible.
export async function releasePseudo(docId) {
    const { fs, db } = firestoreContext();
    const batch = fs.writeBatch(db);
    batch.set(ref("resets", docId), { gen: await nextGeneration(docId), open: false });
    batch.delete(ref("members", docId));
    await batch.commit();
}

export async function getInviteCode() {
    const { fs } = firestoreContext();
    const snap = await fs.getDoc(ref("config", "invite"));
    return snap.data()?.code || "";
}

export function setInviteCode(code) {
    const { fs } = firestoreContext();
    return fs.setDoc(ref("config", "invite"), { code });
}

// Sauvegarde des membres et de leurs choix (les adresses ne sont pas lisibles par l'administrateur).
export async function buildBackup() {
    const backup = { members: (await readAll("members")).map(({ invite, ...member }) => member) };
    for (const appId of await getAppIds()) {
        backup[appId] = await readAll("artifacts", appId, "public", "data", "festivaliers");
    }
    return backup;
}

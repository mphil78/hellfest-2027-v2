// Copie les données Firestore dans backups/ (lecture seule).
// À lancer AVANT de publier les nouvelles règles : node scripts/sauvegarde.mjs
import { mkdir, writeFile } from "node:fs/promises";
import { firebaseConfig } from "../js/config/firebase.js";
import { GLOBAL_ACCOUNTS_APP_ID } from "../js/config/uiConstants.js";
import { EDITIONS, importEditionData } from "../js/festivals/registry.js";

const root = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents`;

async function getJson(url, options) {
    const res = await fetch(url, options);
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
    return res.json();
}

const { idToken } = await getJson(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${firebaseConfig.apiKey}`,
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ returnSecureToken: true }) }
);
const headers = { Authorization: `Bearer ${idToken}` };

async function listDocuments(path) {
    const documents = [];
    let pageToken = "";
    do {
        const page = await getJson(`${root}/${path}?pageSize=300&pageToken=${encodeURIComponent(pageToken)}`, { headers });
        documents.push(...(page.documents || []));
        pageToken = page.nextPageToken || "";
    } while (pageToken);
    return documents;
}

const paths = [`artifacts/${GLOBAL_ACCOUNTS_APP_ID}/public/data/users`];
for (const entry of EDITIONS) {
    const { config } = await importEditionData(entry);
    paths.push(`artifacts/${config.firestoreAppId || entry.id}/public/data/festivaliers`);
}

const backup = {};
for (const path of paths) {
    backup[path] = await listDocuments(path);
    console.log(`${backup[path].length} document(s) : ${path}`);
    if (!path.endsWith("/festivaliers")) continue;
    for (const doc of backup[path]) {
        const old = ["homeLocation", "passwordHash"].filter(field => doc.fields?.[field]);
        if (old.length) console.log(`  ancienne donnée sensible chez ${doc.name.split("/").pop()} : ${old.join(", ")}`);
    }
}

const dir = new URL("../backups/", import.meta.url);
await mkdir(dir, { recursive: true });
const file = new URL(`firestore-${new Date().toISOString().replace(/[:.]/g, "-")}.json`, dir);
await writeFile(file, JSON.stringify(backup, null, 2));
console.log(`Sauvegarde écrite dans ${file.pathname}`);

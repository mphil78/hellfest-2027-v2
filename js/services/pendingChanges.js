// Journal des saisies pas encore confirmées par le serveur (réseau coupé, appli fermée…).
// Une entrée par champ et par groupe : { value, base, at } — la valeur voulue, celle d'avant
// la saisie et l'heure de la saisie (value ou base à null = absente).
import { STORAGE_PREFIX } from "../config/uiConstants.js";

const PREFIX = `${STORAGE_PREFIX}:pending:`;
const storageKey = (editionId, docId) => `${PREFIX}${editionId}:${docId}`;

function load(editionId, docId) {
    let journal;
    try {
        journal = JSON.parse(localStorage.getItem(storageKey(editionId, docId))) || {};
    } catch {
        return {};
    }
    // Ancien format (valeur seule) : la saisie est appliquée telle quelle.
    Object.entries(journal).forEach(([path, entry]) => {
        if (entry === null || typeof entry !== "object") journal[path] = { value: entry, at: Date.now() };
    });
    return journal;
}

function store(editionId, docId, journal) {
    try {
        const key = storageKey(editionId, docId);
        if (Object.keys(journal).length) localStorage.setItem(key, JSON.stringify(journal));
        else localStorage.removeItem(key);
    } catch { /* stockage plein ou indisponible */ }
}

export function getPending(editionId, docId) {
    return load(editionId, docId);
}

export function hasPending(editionId, docId) {
    return Object.keys(load(editionId, docId)).length > 0;
}

function pendingKeys() {
    try {
        return Object.keys(localStorage).filter(key => key.startsWith(PREFIX));
    } catch {
        return [];
    }
}

// Toutes éditions confondues : sert à prévenir avant une déconnexion.
export function hasAnyPending(docId) {
    return pendingKeys().some(key => key.endsWith(`:${docId}`));
}

export function clearAllPending() {
    pendingKeys().forEach(key => localStorage.removeItem(key));
}

// changes : liste de [champ, clé du groupe, valeur d'avant] ; la nouvelle valeur est lue dans la fiche.
// Une valeur inchangée n'est pas notée : elle écraserait une saisie faite ailleurs.
export function recordPending(editionId, docId, record, changes) {
    if (!changes.length) return;
    const journal = load(editionId, docId);
    changes.forEach(([field, key, before]) => {
        const path = `${field}/${key}`;
        const value = record?.[field]?.[key] ?? null;
        const base = before ?? null;
        if (value === base && !journal[path]) return;
        journal[path] = { value, base: journal[path] ? journal[path].base : base, at: Date.now() };
    });
    store(editionId, docId, journal);
}

// Rejoue le journal sur la fiche reçue. `confirmed` : la fiche vient du serveur sans écriture en
// attente ; on retire alors ce qui y est déjà et ce qu'une saisie plus récente ailleurs a remplacé.
export function reconcile(editionId, docId, record, { resolveKey, confirmed }) {
    const next = {};
    Object.entries(load(editionId, docId)).forEach(([path, entry]) => {
        const [field, savedKey] = path.split("/");
        const key = resolveKey(savedKey);
        const server = record[field]?.[key] ?? null;
        if (confirmed) {
            if (server === entry.value) return;
            const changedElsewhere = entry.base !== undefined && server !== entry.base;
            if (changedElsewhere && (record.updatedAt || 0) > entry.at) return;
        }
        if (!record[field]) record[field] = {};
        if (entry.value === null) delete record[field][key];
        else record[field][key] = entry.value;
        next[`${field}/${key}`] = entry;
    });
    store(editionId, docId, next);
}

// Ajoute des entrées sans remplacer une saisie déjà en attente.
export function addPending(editionId, docId, entries) {
    const journal = load(editionId, docId);
    entries.forEach(([field, key, value, base]) => {
        journal[`${field}/${key}`] ||= { value, base, at: Date.now() };
    });
    store(editionId, docId, journal);
}

// Après confirmation du serveur : retire ce qui a été envoyé, sauf ce qui a changé depuis.
export function clearSent(editionId, docId, sent) {
    const journal = load(editionId, docId);
    Object.entries(sent).forEach(([path, entry]) => {
        if (journal[path]?.value === entry.value) delete journal[path];
    });
    store(editionId, docId, journal);
}

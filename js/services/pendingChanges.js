// Journal des saisies pas encore confirmées par le serveur (réseau coupé, appli fermée…).
// Une entrée par champ et par groupe : elle est rejouée sur chaque instantané reçu,
// sans toucher aux autres données (modifiables depuis un autre appareil).
import { STORAGE_PREFIX } from "../config/uiConstants.js";

const storageKey = (editionId, docId) => `${STORAGE_PREFIX}:pending:${editionId}:${docId}`;

function load(editionId, docId) {
    try {
        return JSON.parse(localStorage.getItem(storageKey(editionId, docId))) || {};
    } catch {
        return {};
    }
}

function store(editionId, docId, journal) {
    try {
        const key = storageKey(editionId, docId);
        if (Object.keys(journal).length) localStorage.setItem(key, JSON.stringify(journal));
        else localStorage.removeItem(key);
    } catch { /* stockage plein ou indisponible */ }
}

export function hasPending(editionId, docId) {
    return Object.keys(load(editionId, docId)).length > 0;
}

// changes : liste de [champ, clé du groupe] ; la valeur est lue dans la fiche (absente = supprimée).
export function recordPending(editionId, docId, record, changes) {
    if (!changes.length) return;
    const journal = load(editionId, docId);
    changes.forEach(([field, key]) => {
        journal[`${field}/${key}`] = record?.[field]?.[key] ?? null;
    });
    store(editionId, docId, journal);
}

export function applyPending(editionId, docId, record, resolveKey = key => key) {
    Object.entries(load(editionId, docId)).forEach(([path, value]) => {
        const [field, savedKey] = path.split("/");
        const key = resolveKey(savedKey);
        if (!record[field]) record[field] = {};
        if (value === null) delete record[field][key];
        else record[field][key] = value;
    });
    return record;
}

export function snapshotPending(editionId, docId) {
    return load(editionId, docId);
}

// Après confirmation du serveur : retire ce qui a été envoyé, sauf ce qui a changé depuis.
export function clearSent(editionId, docId, sent) {
    const journal = load(editionId, docId);
    Object.entries(sent).forEach(([path, value]) => {
        if (journal[path] === value) delete journal[path];
    });
    store(editionId, docId, journal);
}

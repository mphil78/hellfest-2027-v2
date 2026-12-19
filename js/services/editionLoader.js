import { STORAGE_KEYS } from "../config/uiConstants.js";
import { EDITIONS, DEFAULT_EDITION_ID, findEdition, importEditionData } from "../festivals/registry.js";
import { setEditionContext } from "../state/edition.js";
import { writeStorage, readStorage, loadUsersCacheForCurrentEdition } from "../state/store.js";

// Édition au démarrage : ?edition=<id> dans l'URL, sinon la dernière consultée, sinon le festival par défaut choisi, sinon DEFAULT_EDITION_ID.
export function resolveInitialEditionId() {
    let fromUrl = null;
    try {
        fromUrl = new URLSearchParams(window.location.search).get("edition");
    } catch { /* URL non lisible */ }
    const candidates = [
        fromUrl,
        readStorage(STORAGE_KEYS.edition),
        readStorage(STORAGE_KEYS.defaultEdition),
        DEFAULT_EDITION_ID
    ];
    const valid = candidates.find(id => id && findEdition(id));
    return valid || EDITIONS[0]?.id;
}

function syncEditionInUrl(editionId) {
    try {
        const url = new URL(window.location.href);
        if (!url.searchParams.has("edition")) return;
        url.searchParams.set("edition", editionId);
        window.history.replaceState(null, "", url.toString());
    } catch { /* ignoré */ }
}

export async function loadEdition(editionId) {
    const entry = findEdition(editionId) || findEdition(DEFAULT_EDITION_ID) || EDITIONS[0];
    if (!entry) throw new Error("Aucune édition déclarée dans js/festivals/registry.js");

    const { config, lineup } = await importEditionData(entry);
    setEditionContext({ ...config, id: entry.id }, lineup);
    writeStorage(STORAGE_KEYS.edition, entry.id);
    syncEditionInUrl(entry.id);
    loadUsersCacheForCurrentEdition();
    return entry;
}

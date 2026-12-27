// Reprise des choix quand le line-up change. La clé d'un groupe contient son jour et sa scène :
// sans reprise, un concert déplacé ferait perdre notes, tampons et Running Order.
//
// Un changement de jour ou de scène est retrouvé tout seul (par le nom du groupe). À déclarer :
//   - groupe renommé : `formerNames: ["Ancien nom"]` sur sa ligne de lineup.js ;
//   - scène ou jour supprimé ou renommé : `formerStages` / `formerDays` dans config.js.
import { getEditionConfig, getLineup, getDays, getStageOrder } from "../state/edition.js";
import { getBandKey } from "../utils/helpers.js";

const FIELDS = ["ratings", "runningOrder", "hiddenBands", "hearts", "seen", "comments"];

// Renvoie une fonction : ancienne clé → clé actuelle (ou la clé inchangée si on ne sait pas).
export function createKeyResolver() {
    const config = getEditionConfig();
    const days = [...getDays(), ...(config?.formerDays || [])];
    const stages = [...getStageOrder(), ...(config?.formerStages || [])];
    const prefixOf = (day, stage) => getBandKey({ day, stage, band: "" });

    const currentKeys = new Set();
    const bySlug = new Map(); // nom normalisé → clés actuelles
    getLineup().forEach(item => {
        const key = getBandKey(item);
        currentKeys.add(key);
        [item.band, ...(item.formerNames || [])].forEach(band => {
            const slug = getBandKey({ ...item, band }).slice(prefixOf(item.day, item.stage).length);
            if (!bySlug.has(slug)) bySlug.set(slug, new Set());
            bySlug.get(slug).add(key);
        });
    });
    const prefixes = days.flatMap(day => stages.map(stage => prefixOf(day, stage)));

    return key => {
        if (currentKeys.has(key)) return key;
        const matches = new Set();
        prefixes.forEach(prefix => {
            if (key.startsWith(prefix)) bySlug.get(key.slice(prefix.length))?.forEach(k => matches.add(k));
        });
        // Groupe retiré, ou présent plusieurs fois : on garde l'ancienne clé, rien n'est effacé.
        return matches.size === 1 ? [...matches][0] : key;
    };
}

// Écritures à faire sur le serveur pour déplacer ses anciennes clés : [champ, clé, valeur, avant].
export function listMoves(record, resolve) {
    const moves = [];
    FIELDS.forEach(field => {
        Object.entries(record?.[field] || {}).forEach(([key, value]) => {
            const current = resolve(key);
            if (current === key) return;
            moves.push([field, key, null, value]);
            if (!(current in record[field])) moves.push([field, current, value, null]);
        });
    });
    return moves;
}

// Déplace dans les fiches les choix rattachés à d'anciennes clés. La clé actuelle l'emporte.
export function migrateUsers(users, resolve = createKeyResolver()) {
    Object.values(users).forEach(record => {
        FIELDS.forEach(field => {
            const values = record?.[field];
            if (!values) return;
            Object.keys(values).forEach(key => {
                const current = resolve(key);
                if (current === key) return;
                if (!(current in values)) values[current] = values[key];
                delete values[key];
            });
        });
    });
    return users;
}

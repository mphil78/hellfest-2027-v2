// Registre des festivals et années disponibles dans l'application.
//
// Pour ajouter une nouvelle année ou un nouveau festival :
//   1. Créer un dossier js/festivals/<id>/ contenant config.js (FESTIVAL_CONFIG) et lineup.js (LINEUP),
//      en prenant hellfest-2026 ou hellfest-2027 comme modèle.
//   2. Ajouter une entrée ci-dessous avec festivalId (identifiant commun aux éditions d'un même festival),
//      festival (nom affiché), year (année) et folder (nom du dossier).
//   Un groupe annulé reste dans lineup.js avec « cancelled: true » : il s'affiche barré.
//   3. Ajouter les deux fichiers dans PRECACHE_PATHS de sw.js pour le mode hors-ligne immédiat.

export const EDITIONS = [
    { id: "hellfest-2027", festivalId: "hellfest", festival: "Hellfest", year: 2027, folder: "hellfest-2027" },
    { id: "hellfest-2026", festivalId: "hellfest", festival: "Hellfest", year: 2026, folder: "hellfest-2026" },
    { id: "motocultor-2027", festivalId: "motocultor", festival: "Motocultor", year: 2027, folder: "motocultor-2027" },
    { id: "welovegreen-2027", festivalId: "welovegreen", festival: "We Love Green", year: 2027, folder: "welovegreen-2027" }
    // Exemple d'autre festival possible :
    // { id: "graspop-2027", festivalId: "graspop", festival: "Graspop Metal Meeting", year: 2027, folder: "graspop-2027" },
];

export const DEFAULT_EDITION_ID = "hellfest-2027";

export function findEdition(id) {
    return EDITIONS.find(e => e.id === id) || null;
}

export function getEditionLabel(entry) {
    return `${entry.festival} ${entry.year}`;
}

export function getFestivalsList() {
    const seen = new Set();
    const list = [];
    for (const entry of EDITIONS) {
        if (!seen.has(entry.festivalId)) {
            seen.add(entry.festivalId);
            list.push({ festivalId: entry.festivalId, festival: entry.festival });
        }
    }
    return list;
}

export function getEditionsForFestival(festivalId) {
    return EDITIONS
        .filter(e => e.festivalId === festivalId)
        .sort((a, b) => b.year - a.year);
}

// Identité seule (logo, jours), pour la liste des festivals.
export async function importEditionConfig(entry) {
    return (await import(`./${entry.folder}/config.js`)).FESTIVAL_CONFIG;
}

export async function importEditionData(entry) {
    const [configModule, lineupModule] = await Promise.all([
        import(`./${entry.folder}/config.js`),
        import(`./${entry.folder}/lineup.js`)
    ]);
    return { config: configModule.FESTIVAL_CONFIG, lineup: lineupModule.LINEUP };
}

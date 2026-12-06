// Registre des festivals / éditions disponibles dans l'application.
//
// Pour ajouter une édition :
//   1. Créer un dossier js/festivals/<id>/ contenant config.js (FESTIVAL_CONFIG) et lineup.js (LINEUP),
//      en copiant ceux de hellfest-2027 comme modèle.
//   2. Ajouter une entrée ci-dessous (folder = nom du dossier).
//   3. Ajouter les deux fichiers dans PRECACHE_PATHS de sw.js pour l'accès hors-ligne immédiat.

export const EDITIONS = [
    { id: "hellfest-2027", festival: "Hellfest", year: 2027, folder: "hellfest-2027" }
    // { id: "hellfest-2026", festival: "Hellfest", year: 2026, folder: "hellfest-2026" },
    // { id: "motocultor-2027", festival: "Motocultor", year: 2027, folder: "motocultor-2027" },
];

export const DEFAULT_EDITION_ID = "hellfest-2027";

export function findEdition(id) {
    return EDITIONS.find(e => e.id === id) || null;
}

export function getEditionLabel(entry) {
    return `${entry.festival} ${entry.year}`;
}

export async function importEditionData(entry) {
    const [configModule, lineupModule] = await Promise.all([
        import(`./${entry.folder}/config.js`),
        import(`./${entry.folder}/lineup.js`)
    ]);
    return { config: configModule.FESTIVAL_CONFIG, lineup: lineupModule.LINEUP };
}

// Configuration de l'édition Hellfest 2027 (identité, dates, jours, scènes, liens).
// Les groupes sont dans ./lineup.js.

export const FESTIVAL_CONFIG = {
    id: "hellfest-2027",
    // Chemin Firestore des profils : artifacts/<firestoreAppId>/public/data/festivaliers
    firestoreAppId: "hellfest-2027",
    name: "Hellfest",
    year: 2027,
    theme: "hellfest",
    themeColor: "#09090b",
    subtitle: "Clisson • Running Order",
    location: {
        address: "Rue du Champ Louet, 44190 Clisson",
        lat: 47.0972,
        lng: -1.2738
    },
    startDate: "2027-06-17T16:00:00+02:00",
    scheduleEstimated: true,
    // Avant cette heure, un concert est rattaché à la journée de la veille (ex. 01:30 = nuit du jeudi).
    dayRolloverHour: 6,

    days: ["Jeudi 17 juin", "Vendredi 18 juin", "Samedi 19 juin", "Dimanche 20 juin"],

    // Ordre d'affichage des scènes. Palettes disponibles : red, orange, amber, lime, emerald,
    // cyan, rose, sky, purple, indigo, neutral (voir js/config/uiConstants.js).
    stages: [
        { name: "MAINSTAGE 1", shortName: "MS 1", palette: "red" },
        { name: "MAINSTAGE 2", shortName: "MS 2", palette: "orange" },
        { name: "WARZONE", palette: "amber" },
        { name: "RIOT", palette: "lime" },
        { name: "VALLEY", palette: "emerald" },
        { name: "ABYSS", palette: "cyan" },
        { name: "ALTAR", palette: "rose" },
        { name: "FORGE", palette: "sky" },
        { name: "TEMPLE", palette: "purple" },
        { name: "CRYPT", palette: "indigo" }
    ],

    assets: {
        emblem: "./hellfest-h.png",
        artistIcon: "./hellfest-h-32.png",
        logo: "https://imgs.search.brave.com/ja_6lUAgnWgCDrbcQUBWYCbCSYtWbaTxbcwe9E3bN14/rs:fit:860:0:0:0/g:ce/aHR0cHM6Ly9oZWxs/ZmVzdC5mci9pbWFn/ZXMvbG9nb19fc21h/bGwucG5n",
        logoFallback: "https://hellfest.fr/images/logo__small.png",
        favicons: [
            "./hellfest-h.png",
            "https://cdn.brandfetch.io/hellfest.fr/w/400/h/400/theme/dark/icon.jpeg"
        ]
    },

    links: {
        official: "https://hellfest.fr",
        officialLabel: "hellfest.fr",
        lineup: "https://hellfest.fr/lineup",
        // {slug} est remplacé par le nom du groupe normalisé (minuscules, tirets). Laisser vide si aucune fiche artiste.
        artistUrlTemplate: "https://hellfest.fr/artiste/{slug}"
    },

    // Ancienne clé de cache hors-ligne (version mono-festival), relue une seule fois à la migration.
    legacyUsersCacheKey: "hellfest-2027-users-cache"
};

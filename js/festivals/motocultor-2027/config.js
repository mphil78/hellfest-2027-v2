// Configuration de l'édition Motocultor Festival 2027 (18e édition — 19 au 22 août 2027 à Carhaix, 4 scènes).
// Les groupes annoncés et créneaux indicatifs sont dans ./lineup.js.

export const FESTIVAL_CONFIG = {
    id: "motocultor-2027",
    // Chemin Firestore isolé : artifacts/motocultor-2027/public/data/festivaliers
    firestoreAppId: "motocultor-2027",
    name: "Motocultor",
    year: 2027,
    subtitle: "Carhaix • Running Order",
    startDate: "2027-08-19T15:30:00+02:00",
    dayRolloverHour: 6,

    days: ["Jeudi 19 août", "Vendredi 20 août", "Samedi 21 août", "Dimanche 22 août"],

    stages: [
        { name: "DAVE MUSTAGE", shortName: "DAVE", palette: "red" },
        { name: "MASSEY FERGUSCÈNE", shortName: "MASSEY", palette: "amber" },
        { name: "BRUCE DICKINSCÈNE", shortName: "BRUCE", palette: "sky" },
        { name: "SUPOSITOR STAGE", shortName: "SUPOSITOR", palette: "purple" }
    ],

    assets: {
        emblem: "./icons/motocultor-emblem.svg",
        artistIcon: "./icons/motocultor-emblem.svg",
        logo: "./icons/motocultor-logo.svg",
        logoFallback: "./icons/motocultor-logo.svg",
        favicons: [
            "./icons/motocultor-emblem.svg"
        ]
    },

    links: {
        official: "https://www.motocultor-festival.com",
        officialLabel: "motocultor-festival.com",
        lineup: "https://www.motocultor-festival.com",
        artistUrlTemplate: ""
    }
};

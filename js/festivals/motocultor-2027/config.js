// Configuration de l'édition Motocultor Festival 2027 (18e édition — 19 au 22 août 2027 à Carhaix, 4 scènes).
// Thème couleur et logos officiels issus de motocultor-festival.com.

export const FESTIVAL_CONFIG = {
    id: "motocultor-2027",
    // Chemin Firestore isolé : artifacts/motocultor-2027/public/data/festivaliers
    firestoreAppId: "motocultor-2027",
    name: "Motocultor",
    year: 2027,
    theme: "motocultor",
    themeColor: "#0c0a09",
    subtitle: "Carhaix • Running Order",
    location: {
        address: "Site de Kerampuilh, 29270 Carhaix-Plouguer",
        lat: 48.2733,
        lng: -3.5758
    },
    startDate: "2027-08-19T15:30:00+02:00",
    scheduleEstimated: true,
    dayRolloverHour: 6,

    days: ["Jeudi 19 août", "Vendredi 20 août", "Samedi 21 août", "Dimanche 22 août"],

    stages: [
        { name: "DAVE MUSTAGE", shortName: "DAVE", palette: "orange" },
        { name: "MASSEY FERGUSCÈNE", shortName: "MASSEY", palette: "amber" },
        { name: "BRUCE DICKINSCÈNE", shortName: "BRUCE", palette: "emerald" },
        { name: "SUPOSITOR STAGE", shortName: "SUPOSITOR", palette: "red" }
    ],

    assets: {
        emblem: "./icons/motocultor-m.webp",
        artistIcon: "./icons/motocultor-m.webp",
        logo: "./icons/motocultor-logo.webp",
        logoFallback: "./icons/motocultor-logo.webp"
    },

    links: {
        official: "https://www.motocultor-festival.com",
        officialLabel: "motocultor-festival.com",
        lineup: "https://www.motocultor-festival.com",
        artistUrlTemplate: ""
    }
};

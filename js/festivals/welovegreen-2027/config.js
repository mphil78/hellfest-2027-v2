// Configuration de l'édition We Love Green 2027 (4 au 6 juin 2027 au Bois de Vincennes, Paris — 4 scènes).
// Thème couleur et logos officiels issus de welovegreen.fr (branding 2027 : #332F5B, #22202F, #D4F53B).

export const FESTIVAL_CONFIG = {
    id: "welovegreen-2027",
    // Chemin Firestore isolé : artifacts/welovegreen-2027/public/data/festivaliers
    firestoreAppId: "welovegreen-2027",
    name: "We Love Green",
    year: 2027,
    theme: "welovegreen",
    themeColor: "#22202F",
    subtitle: "Bois de Vincennes • Running Order",
    location: {
        address: "Plaine de la Belle Étoile, Bois de Vincennes, 75012 Paris",
        lat: 48.8315,
        lng: 2.4395
    },
    startDate: "2027-06-04T17:00:00+02:00",
    scheduleEstimated: true,
    dayRolloverHour: 6,

    days: ["Vendredi 4 juin", "Samedi 5 juin", "Dimanche 6 juin"],

    stages: [
        { name: "LA PRAIRIE", shortName: "PRAIRIE", palette: "lime" },
        { name: "LA CLAIRIÈRE", shortName: "CLAIRIÈRE", palette: "emerald" },
        { name: "LA CANOPÉE", shortName: "CANOPÉE", palette: "purple" },
        { name: "LALALAND", shortName: "LALALAND", palette: "amber" }
    ],

    assets: {
        emblem: "./icons/welovegreen-icon.png",
        artistIcon: "./icons/welovegreen-icon.png",
        logo: "./icons/welovegreen-logo.webp",
        logoFallback: "./icons/welovegreen-logo.webp"
    },

    links: {
        official: "https://www.welovegreen.fr",
        officialLabel: "welovegreen.fr",
        lineup: "https://www.welovegreen.fr/",
        artistUrlTemplate: ""
    }
};

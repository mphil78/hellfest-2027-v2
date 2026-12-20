// Configuration de l'édition Hellfest 2026 (19e édition — 18 au 21 juin 2026, 6 scènes).
// Les groupes et horaires officiels sont dans ./lineup.js.

export const FESTIVAL_CONFIG = {
    id: "hellfest-2026",
    // Chemin Firestore isolé pour cette édition : artifacts/hellfest-2026/public/data/festivaliers
    firestoreAppId: "hellfest-2026",
    name: "Hellfest",
    year: 2026,
    theme: "hellfest",
    themeColor: "#09090b",
    subtitle: "Clisson • Édition 2026",
    location: {
        address: "Rue du Champ Louet, 44190 Clisson",
        lat: 47.0972,
        lng: -1.2738
    },
    startDate: "2026-06-18T16:00:00+02:00",
    scheduleEstimated: false,
    dayRolloverHour: 6,

    days: ["Jeudi 18 juin", "Vendredi 19 juin", "Samedi 20 juin", "Dimanche 21 juin"],

    stages: [
        { name: "MAINSTAGE 1", shortName: "MS 1", palette: "red" },
        { name: "MAINSTAGE 2", shortName: "MS 2", palette: "orange" },
        { name: "WARZONE", palette: "amber" },
        { name: "VALLEY", palette: "emerald" },
        { name: "ALTAR", palette: "rose" },
        { name: "TEMPLE", palette: "purple" }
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
        artistUrlTemplate: "https://hellfest.fr/artiste/{slug}"
    }
};

// Line-up de We Love Green 2027 (4 au 6 juin 2027 au Bois de Vincennes, Paris — 4 scènes).
// Basé sur les artistes officiellement annoncés par jour sur welovegreen.fr, avec répartition par scène et horaires indicatifs.
// Champs : day, stage, band, country (code ISO 2 lettres ou "int"), style, song, start, end, headliner (optionnel).
export const LINEUP = [
    // ================= VENDREDI 4 JUIN =================
    { day: "Vendredi 4 juin", stage: "LA PRAIRIE", band: "Angèle", country: "be", style: "Pop / Chanson Française", song: "Bruxelles je t'aime", start: "22:45", end: "00:05", headliner: true },
    { day: "Vendredi 4 juin", stage: "LA PRAIRIE", band: "Lola Young", country: "gb", style: "Neo-Soul / Alt-Pop", song: "Messy", start: "20:15", end: "21:15" },
    { day: "Vendredi 4 juin", stage: "LA PRAIRIE", band: "Wallows", country: "us", style: "Indie Rock / Alt-Pop", song: "Are You Bored Yet?", start: "18:00", end: "18:55" },

    { day: "Vendredi 4 juin", stage: "LA CLAIRIÈRE", band: "Adèle Castillon", country: "fr", style: "French Pop / Electro-Pop", song: "Impala", start: "21:20", end: "22:25", headliner: true },
    { day: "Vendredi 4 juin", stage: "LA CLAIRIÈRE", band: "Ino Casablanca", country: "fr", style: "Rap / Afro-Electro / Alternative", song: "Bande Organisée", start: "19:05", end: "20:05" },

    { day: "Vendredi 4 juin", stage: "LA CANOPÉE", band: "Jersey", country: "fr", style: "French Touch / Electro / Rave", song: "Talk To Me", start: "22:00", end: "23:10" },

    { day: "Vendredi 4 juin", stage: "LALALAND", band: "Amélie Lens", country: "be", style: "Techno / Acid Techno", song: "Feel It", start: "23:30", end: "01:00", headliner: true },
    { day: "Vendredi 4 juin", stage: "LALALAND", band: "Marlon Hoffstadt", country: "de", style: "Trance / Eurodance / Techno", song: "It's That Time", start: "21:45", end: "23:15" },
    { day: "Vendredi 4 juin", stage: "LALALAND", band: "VTSS", country: "pl", style: "Techno / Hard Dance / Electro", song: "Make You Scream", start: "19:45", end: "21:30" },

    // ================= SAMEDI 5 JUIN =================
    { day: "Samedi 5 juin", stage: "LA PRAIRIE", band: "Fontaines D.C.", country: "ie", style: "Post-Punk / Indie Rock", song: "Starburster", start: "22:45", end: "00:05", headliner: true },
    { day: "Samedi 5 juin", stage: "LA PRAIRIE", band: "Chvrches", country: "gb", style: "Synth-Pop / Indie Pop", song: "The Mother We Share", start: "20:15", end: "21:20" },
    { day: "Samedi 5 juin", stage: "LA PRAIRIE", band: "Angine de Poitrine", country: "ca", style: "Experimental / Math Rock", song: "Angine de Poitrine", start: "17:45", end: "18:40" },

    { day: "Samedi 5 juin", stage: "LA CLAIRIÈRE", band: "Boy Harsher", country: "us", style: "Darkwave / Synth-Pop / EBM", song: "Pain", start: "21:30", end: "22:35", headliner: true },
    { day: "Samedi 5 juin", stage: "LA CLAIRIÈRE", band: "Underscores", country: "us", style: "Hyperpop / Indie Electronic", song: "Locals (Girls like us)", start: "19:00", end: "20:00" },

    { day: "Samedi 5 juin", stage: "LA CANOPÉE", band: "The Hellp", country: "us", style: "Electroclash / Indie Sleaze", song: "California", start: "22:00", end: "23:00" },
    { day: "Samedi 5 juin", stage: "LA CANOPÉE", band: "Zep", country: "nl", style: "Breakbeat / Electro / Bass", song: "Zep", start: "19:45", end: "20:45" },

    { day: "Samedi 5 juin", stage: "LALALAND", band: "Ben UFO b2b Joy Orbison", country: "gb", style: "UK Bass / Techno / House", song: "Flight FM", start: "23:15", end: "01:00", headliner: true },
    { day: "Samedi 5 juin", stage: "LALALAND", band: "Kittin b2b Tiga", country: "fr", style: "Electroclash / Techno", song: "1982", start: "21:15", end: "23:00" },
    { day: "Samedi 5 juin", stage: "LALALAND", band: "GiGi FM", country: "fr", style: "Techno / Experimental Electro", song: "Gabriella", start: "19:15", end: "21:00" },

    // ================= DIMANCHE 6 JUIN =================
    { day: "Dimanche 6 juin", stage: "LA PRAIRIE", band: "Phoebe Bridgers", country: "us", style: "Indie Folk / Indie Rock", song: "Motion Sickness", start: "22:15", end: "23:45", headliner: true },
    { day: "Dimanche 6 juin", stage: "LA PRAIRIE", band: "Tinashe", country: "us", style: "R&B / Alt-Pop", song: "Nasty", start: "19:45", end: "20:50" },

    { day: "Dimanche 6 juin", stage: "LA CLAIRIÈRE", band: "Bad Gyal", country: "es", style: "Dancehall / Reggaeton / Urban", song: "Fiebre", start: "21:00", end: "22:05", headliner: true },
    { day: "Dimanche 6 juin", stage: "LA CLAIRIÈRE", band: "Adéla", country: "sk", style: "Pop / Alt-Pop", song: "Homewrecked", start: "18:30", end: "19:30" },

    { day: "Dimanche 6 juin", stage: "LA CANOPÉE", band: "Cannelle", country: "fr", style: "French Pop / Indie", song: "Cannelle", start: "19:15", end: "20:15" },

    { day: "Dimanche 6 juin", stage: "LALALAND", band: "Arca b2b Crystallmess", country: "ve", style: "Experimental / Deconstructed Club", song: "KLK", start: "22:30", end: "00:00", headliner: true },
    { day: "Dimanche 6 juin", stage: "LALALAND", band: "Interplanetary Criminal", country: "gb", style: "UK Garage / Speed Garage", song: "B.O.T.A.", start: "20:30", end: "22:15" }
];

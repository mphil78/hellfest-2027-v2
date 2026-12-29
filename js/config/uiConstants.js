// Constantes du moteur de l'application, communes à tous les festivals et toutes les éditions.

// Titre de la liste des clashs, des trous, des groupes où vont les amis et des groupes sans note : colonne de droite, onglet du téléphone et aide.
export const DECIDE_TITLE = "Infos planning";

export const STORAGE_PREFIX = "festival-planner";

export const STORAGE_KEYS = {
    member: `${STORAGE_PREFIX}:member`,
    lastPseudo: `${STORAGE_PREFIX}:last-pseudo`,
    homeCache: `${STORAGE_PREFIX}:home-cache`,
    viewMode: `${STORAGE_PREFIX}:view-mode`,
    uiMode: `${STORAGE_PREFIX}:ui-mode`, // "actuelle" ou "nouvelle" (en test)
    nextLight: `${STORAGE_PREFIX}:next-light`,
    nextTab: `${STORAGE_PREFIX}:next-tab`,
    nextGroupes: `${STORAGE_PREFIX}:next-groupes`, // vue affichée : liste (« Par jour »), cartes ou timeline
    nextScene: `${STORAGE_PREFIX}:next-scene`, // cartes ou timeline : ce que montre « Par scène »
    nextFilters: (editionId) => `${STORAGE_PREFIX}:next-filters:${editionId}`, // ui/nouvelleMemoire.js
    nextRo: `${STORAGE_PREFIX}:next-ro`, // avant la version 131, comme le suivant
    nextPeople: `${STORAGE_PREFIX}:next-people`,
    nextHoraires: `${STORAGE_PREFIX}:next-horaires`,
    nextCompact: `${STORAGE_PREFIX}:next-compact`,
    edition: `${STORAGE_PREFIX}:edition`,
    defaultEdition: `${STORAGE_PREFIX}:default-edition`,
    usersCache: (editionId) => `${STORAGE_PREFIX}:${editionId}:users-cache`
};

export const GLOBAL_ACCOUNTS_APP_ID = "festivall-accounts";
// Firebase Auth demande un e-mail : il est fabriqué à partir du pseudo (voir aussi firestore.rules).
export const MEMBER_EMAIL_DOMAIN = "festivall.example.com";

// Anciennes clés (version mono-festival) relues une fois pour ne rien perdre lors de la migration.
export const LEGACY_STORAGE_KEYS = {
    viewMode: "hellfest2027.viewMode"
};

export const DEFAULT_DAY_ROLLOVER_HOUR = 6;

export const TIMELINE_PX_PER_MIN = 2;

export const RO_FILTERS_LIST = [
    { id: "my-ro", label: "🔥 Running Order" },
    { id: "seen", label: "✅ Concerts vus" },
    { id: "unrated", label: "❓ Pas encore notés" }
];

export const HEART_STAMPS = {
    red:  { label: "Tampon Rouge (Priorité 1)", printColor: "#dc2626", printBg: "#fee2e2" },
    pink: { label: "Tampon Rose (Priorité 2)",  printColor: "#db2777", printBg: "#fce7f3" },
    gray: { label: "Tampon Gris (Plan B / Option)", printColor: "#52525b", printBg: "#f4f4f5" }
};

export const HEART_COLORS = ["red", "pink", "gray"];

// Palettes de couleurs des scènes : la classe CSS écran est `stage-palette-<nom>` (css/variables.css),
// les valeurs ci-dessous servent à l'impression / PDF.
export const STAGE_PALETTES = {
    red:     { accent: "#dc2626", bg: "#fef2f2", badgeBg: "#fee2e2", badgeText: "#991b1b" },
    orange:  { accent: "#ea580c", bg: "#fff7ed", badgeBg: "#ffedd5", badgeText: "#9a3412" },
    amber:   { accent: "#d97706", bg: "#fffbeb", badgeBg: "#fef3c7", badgeText: "#92400e" },
    lime:    { accent: "#65a30d", bg: "#f7fee7", badgeBg: "#ecfccb", badgeText: "#3f6212" },
    emerald: { accent: "#059669", bg: "#ecfdf5", badgeBg: "#d1fae5", badgeText: "#065f46" },
    cyan:    { accent: "#0891b2", bg: "#ecfeff", badgeBg: "#cffafe", badgeText: "#155e75" },
    rose:    { accent: "#e11d48", bg: "#fff1f2", badgeBg: "#ffe4e6", badgeText: "#9f1239" },
    sky:     { accent: "#0284c7", bg: "#f0f9ff", badgeBg: "#e0f2fe", badgeText: "#075985" },
    purple:  { accent: "#9333ea", bg: "#faf5ff", badgeBg: "#f3e8ff", badgeText: "#6b21a8" },
    indigo:  { accent: "#4f46e5", bg: "#eef2ff", badgeBg: "#e0e7ff", badgeText: "#3730a3" },
    neutral: { accent: "#18181b", bg: "#f9fafb", badgeBg: "#f4f4f5", badgeText: "#18181b" }
};

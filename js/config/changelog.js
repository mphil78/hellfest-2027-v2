// Messages "Nouveautés" affichés aux membres.
// À chaque évolution visible : ajouter une entrée EN TÊTE avec un id supérieur au précédent.
export const CHANGELOG = [
    {
        id: 8,
        date: "27 décembre 2026",
        title: "Filtrer par style",
        items: [
            "Nouvelle section « Styles » dans les filtres : metal, punk, rock, pop, rap, électro… Plusieurs styles peuvent être cochés."
        ]
    },
    {
        id: 7,
        date: "27 décembre 2026",
        title: "Corrections",
        items: [
            "Tes choix faits sur plusieurs appareils ne s'écrasent plus.",
            "Se déconnecter avec des saisies non envoyées demande confirmation.",
            "Pendant le festival, l'en-tête n'annonce plus que l'édition est terminée."
        ]
    },
    {
        id: 6,
        date: "27 décembre 2026",
        title: "Prêt pour les horaires officiels",
        items: [
            "Si un groupe change de jour ou de scène, tes notes, tampons et Running Order le suivent.",
            "Le logo du Hellfest s'affiche aussi sans réseau."
        ]
    },
    {
        id: 5,
        date: "27 décembre 2026",
        title: "Des filtres plus simples",
        items: [
            "Le filtre « Choix de la bande » est retiré. Les membres intéressés restent visibles sur chaque groupe.",
            "Sur un groupe masqué, « Restaurer » devient une icône pour laisser voir son nom."
        ]
    },
    {
        id: 4,
        date: "27 décembre 2026",
        title: "Mon programme et le direct",
        items: [
            "Nouvel affichage « Mon programme » (bouton d'affichage, après la vue épurée) : tes concerts dans l'ordre, avec les trous et les clashs.",
            "Pendant le festival, il montre aussi ce qui joue maintenant, ensuite, et ton prochain concert.",
            "Tes saisies faites sans réseau sont gardées et envoyées au retour de la connexion."
        ]
    },
    {
        id: 3,
        date: "26 décembre 2026",
        title: "Un accès direct sur mobile",
        items: [
            "Les boutons d'affichage et d'impression PDF sont visibles en haut de l'écran, sans passer par le menu."
        ]
    },
    {
        id: 2,
        date: "26 décembre 2026",
        title: "Des filtres qui se combinent",
        items: [
            "Tu peux cocher plusieurs jours, comme pour les scènes. Rien de coché = tout est affiché.",
            "Les filtres de groupes se cumulent : « Running Order » + un tampon rouge ne montre que les groupes qui remplissent les deux.",
            "La poubelle devient « Masqués » : ce filtre montre tous tes groupes masqués.",
            "Chaque partie des filtres a son bouton ↺ pour la réinitialiser."
        ]
    },
    {
        id: 1,
        date: "26 décembre 2026",
        title: "Des comptes mieux protégés",
        items: [
            "Ton mot de passe est maintenant vérifié par le serveur (6 caractères minimum).",
            "Les nouveaux membres s'inscrivent avec le code d'invitation, puis attendent la validation de l'administrateur.",
            "Ton adresse n'est lisible que par toi. Tes notes, commentaires et choix restent partagés avec la bande.",
            "Mot de passe oublié ? Demande à l'administrateur de le réinitialiser : tu en choisis un nouveau et tu gardes tous tes choix."
        ]
    }
];

export const LATEST_NEWS_ID = CHANGELOG[0].id;

export const HOW_TO = [
    "Note les groupes avec les étoiles et ajoute-les à ton running order avec « + RO ».",
    "Clique sur l'horaire d'un concert pour poser un tampon de priorité (rouge, rose ou gris).",
    "Après un concert, coche « vu » et laisse un commentaire à la bande.",
    "L'œil barré masque un groupe ; tu peux le restaurer depuis le filtre « Masqués ».",
    "Ton pseudo, en haut, ouvre ton profil : adresse (pour le trajet) et mot de passe.",
    "Pour changer de festival, clique sur son logo en haut à gauche."
];

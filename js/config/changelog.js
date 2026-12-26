// Messages "Nouveautés" affichés aux membres.
// À chaque évolution visible : ajouter une entrée EN TÊTE avec un id supérieur au précédent.
export const CHANGELOG = [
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
    "La corbeille masque un groupe ; tu peux le restaurer depuis le filtre « Poubelle ».",
    "Ton pseudo, en haut, ouvre ton profil : adresse (pour le trajet) et mot de passe.",
    "Pour changer de festival, clique sur son logo en haut à gauche."
];

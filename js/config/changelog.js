// Messages "Nouveautés" affichés aux membres.
// À chaque évolution visible : ajouter une entrée EN TÊTE avec un id supérieur au précédent.
import { DECIDE_TITLE } from "./uiConstants.js";

export const CHANGELOG = [
    {
        id: 51,
        date: "29 décembre 2026",
        title: "Le logo s'allume",
        items: [
            "L'étoile du logo Festiv'All brille, et le nom passe doucement du blanc au rouge pâle."
        ]
    },
    {
        id: 50,
        date: "29 décembre 2026",
        title: "Une nouvelle icône",
        items: [
            "L'icône de l'appli et de l'onglet change : une étoile blanche et trois projecteurs rouges sur fond noir. Sur ton écran d'accueil, elle peut mettre quelques jours à arriver.",
            "L'écran de chargement montre le nouveau logo, et la page de connexion aussi dans la nouvelle interface.",
            "Nouvelle interface sur Android : les couleurs ne sont plus abîmées quand le téléphone assombrit les pages de lui-même."
        ]
    },
    {
        id: 49,
        date: "29 décembre 2026",
        title: "Un nouveau logo Festiv'All",
        items: [
            "Nouvelle interface : le logo en haut à gauche a changé. Quatre projecteurs rouges se croisent sur une étoile, derrière le nom. Un clic dessus ouvre toujours l'aide et les nouveautés."
        ]
    },
    {
        id: 48,
        date: "29 décembre 2026",
        title: "Le dernier jour monte jusqu'en haut",
        items: [
            "Nouvelle interface : en défilant, le dernier jour affiché monte jusqu'en haut de l'écran, comme les autres."
        ]
    },
    {
        id: 47,
        date: "29 décembre 2026",
        title: "Une ligne du haut plus fine",
        items: [
            "Nouvelle interface sur ordinateur : la recherche est au bout des jours, et tout tient sur une ligne. Les groupes commencent plus haut."
        ]
    },
    {
        id: 46,
        date: "29 décembre 2026",
        title: "Tes filtres t'attendent",
        items: [
            "Nouvelle interface : à l'ouverture, tous les jours du festival s'affichent.",
            "Tes filtres, « Running Order » et les personnes choisies sont retenus sur cet appareil, festival par festival. La flèche en haut des filtres les efface."
        ]
    },
    {
        id: 45,
        date: "29 décembre 2026",
        title: "Par jour, par scène, et Running Order partout",
        items: [
            "Nouvelle interface : deux vues au lieu de quatre. « Par jour » suit l'ordre des horaires, « Par scène » montre des cartes ou une timeline.",
            "« Running Order » s'allume dans toutes les vues et se combine aux filtres. À côté, choisis une ou plusieurs personnes : toi, tes amis, ou les deux.",
            "Avec une seule personne, les trous d'au moins 30 minutes apparaissent entre ses concerts.",
            "« Clashs & amis » devient « Infos planning », et y ajoute tes trous, jour par jour.",
            "Sur téléphone : la loupe ouvre la recherche à la place des jours et cherche dans tout le festival. « Running Order » a son onglet en bas.",
            "Un nouveau logo Festiv'All, en haut à gauche : touche-le pour l'aide et les nouveautés. « Imprimer » est en haut, ou dans le menu sur téléphone."
        ]
    },
    {
        id: 44,
        date: "29 décembre 2026",
        title: "« Clashs & amis »",
        items: [
            "Nouvelle interface : « À décider » s'appelle maintenant « Clashs & amis », et « la bande » devient « amis »."
        ]
    },
    {
        id: 43,
        date: "29 décembre 2026",
        title: "Moins de lignes, plus de groupes",
        items: [
            "Nouvelle interface sur ordinateur : « Imprimer » est à côté d'« Infos festival », et le nombre de groupes sous « Filtres ». Les vues commencent plus haut.",
            "Dans Timeline, « Compact » est le bouton en haut à gauche de la grille.",
            "Des icônes remplacent les mots soulignés. Dans les filtres, la flèche en arrière remet à zéro."
        ]
    },
    {
        id: 42,
        date: "29 décembre 2026",
        title: "Sur ordinateur : un mode sombre plus doux",
        items: [
            "Nouvelle interface sur grand écran : le mode sombre passe du noir au gris. La ligne du haut reste noire."
        ]
    },
    {
        id: 41,
        date: "29 décembre 2026",
        title: "Sur téléphone : comme sur ordinateur",
        items: [
            "Nouvelle interface sur téléphone : les vues, la recherche et les filtres restent toujours en haut. Le menu ☰ ouvre ton compte, l'aide et l'affichage sombre ou clair.",
            "En bas, « À décider » liste tes clashs à trancher, avec leur nombre, et « Infos festival » réunit le trajet, la météo et les jours. « Plus » disparaît.",
            "L'imprimante est à côté du nombre de groupes, dans les quatre vues."
        ]
    },
    {
        id: 40,
        date: "29 décembre 2026",
        title: "Sur ordinateur : imprimer depuis les groupes",
        items: ["Nouvelle interface sur ordinateur : une icône d'imprimante, en haut à droite des groupes, ouvre l'impression dans toutes les vues. Elle n'est plus dans « Infos festival »."]
    },
    {
        id: 39,
        date: "29 décembre 2026",
        title: "Timeline : les mêmes titres que dans Scènes",
        items: ["Nouvelle interface : dans Timeline, les scènes ont le même titre que dans la vue Scènes, avec leur nombre de groupes. Quand la place manque, le nom se raccourcit sans être coupé."]
    },
    {
        id: 38,
        date: "29 décembre 2026",
        title: "Sur ordinateur : infos, compte et aide au milieu",
        items: [
            "Nouvelle interface sur ordinateur : « Infos festival », à droite de la ligne des vues, réunit le trajet, la météo, les jours et le site officiel.",
            "Ton initiale ouvre « Mon compte » au milieu. Le « ? » ouvre l'aide : mode d'emploi et nouveautés. Les points « ⋯ » disparaissent.",
            "La recherche est à côté des vues. Les filtres ont la même largeur et le même style que la colonne de droite, et la ligne du haut est plus grande."
        ]
    },
    {
        id: 37,
        date: "29 décembre 2026",
        title: "Ton profil sans fenêtre",
        items: ["Nouvelle interface sur ordinateur : ton initiale ouvre ton profil dans la page, sans fenêtre par-dessus."]
    },
    {
        id: 36,
        date: "29 décembre 2026",
        title: "Le logo Festiv'All, et le festival à côté de ses jours",
        items: [
            "Nouvelle interface : le logo Festiv'All est en haut à gauche. Il ramène en haut de la page.",
            "Le festival se choisit à côté des jours : touche son logo pour voir la liste, avec les dates.",
            "Sur ordinateur, la première ligne suit les trois colonnes : logo, festival et jours, recherche et boutons."
        ]
    },
    {
        id: 35,
        date: "29 décembre 2026",
        title: "« À décider » plus court",
        items: ["Nouvelle interface sur ordinateur : les cinq premiers clashs à trancher sont affichés, « Voir tout » déplie les autres."]
    },
    {
        id: 34,
        date: "29 décembre 2026",
        title: "Des filtres qui se replient",
        items: ["Nouvelle interface : chaque partie des filtres s'ouvre et se replie avec son titre. Scènes et Styles sont repliés au départ. Le titre indique toujours ce qui est choisi."]
    },
    {
        id: 33,
        date: "29 décembre 2026",
        title: "Grand écran : trois colonnes qui ne bougent plus",
        items: [
            "Nouvelle interface sur ordinateur : les filtres sont toujours visibles à gauche, avec un effet immédiat. Les jours s'y choisissent ; en haut, ils indiquent seulement ceux qui sont affichés et celui que tu regardes.",
            "La fiche d'un groupe s'ouvre dans la colonne de droite, sans déplacer le reste.",
            "Sans fiche ouverte, cette colonne montre « À décider » : tes clashs à trancher, les groupes où la bande va sans toi, et ceux de ton programme que tu n'as pas notés."
        ]
    },
    {
        id: 32,
        date: "29 décembre 2026",
        title: "Scènes : des cartes deux fois plus courtes",
        items: [
            "Nouvelle interface : dans la vue Scènes, toucher une carte ouvre la fiche du groupe, rien d'autre. Ajouter, masquer, noter ou mettre un cœur se fait sur la fiche.",
            "Un groupe de ton programme prend la couleur de sa scène, comme dans Timeline et RO."
        ]
    },
    {
        id: 31,
        date: "29 décembre 2026",
        title: "La nouvelle interface sur grand écran",
        items: [
            "Sur ordinateur, toutes les vues ont la même largeur ; jours, recherche et réglages tiennent sur une ligne en haut.",
            "La fiche d'un groupe s'ouvre à droite, à côté de la vue, avec les concerts en même temps, la bande et ses avis.",
            "Scènes : les mêmes cartes que sur téléphone. RO : un jour par colonne."
        ]
    },
    {
        id: 30,
        date: "29 décembre 2026",
        title: "Cartes et fiche plus simples",
        items: [
            "Nouvelle interface : dans la vue Scènes, les cartes n'ont plus les liens vers le site du festival, Deezer, YouTube et Wikipédia. Touche un groupe pour les retrouver dans sa fiche.",
            "Fiche d'un groupe : un seul cœur, à côté de l'éclair et du nombre de concerts en même temps. « Ajouter », « Vu », « Avis » et « Masquer » sont sur une seule ligne, et les liens sont les logos des sites.",
            "Le cœur (1, 2 ou plan B) n'apparaît que sur les groupes de ton programme en clash, ou s'il est déjà mis.",
            "Corrigé : les étoiles choisies restaient grises."
        ]
    },
    {
        id: 24,
        date: "28 décembre 2026",
        title: "Une fiche plus courte",
        items: [
            "Nouvelle interface : dans la fiche d'un groupe, étoiles, cœurs et membres de la bande tiennent sur une ligne. Touche le pictogramme de la bande pour voir qui a ce groupe dans son programme."
        ]
    },
    {
        id: 23,
        date: "28 décembre 2026",
        title: "Toutes les vues dans Groupes",
        items: [
            "Nouvelle interface : Liste, Scènes, Timeline et RO sont réunies dans l'onglet Groupes. « Scènes » remplace « Cartes », et « RO » (running order) remplace « Programme ».",
            "La vue par heure disparaît : la Timeline montre les mêmes concerts.",
            "L'appli rouvre la dernière vue choisie sur cet appareil."
        ]
    },
    {
        id: 20,
        date: "28 décembre 2026",
        title: "Deux scènes côte à côte",
        items: [
            "Nouvelle interface, sur téléphone : la vue Scènes montre deux scènes entières. Leurs noms restent affichés sous les jours quand tu descends, et suivent quand tu fais glisser les cartes.",
            "Ces cartes sont plus courtes et toutes de la même taille : boutons en icônes, un éclair pour un clash, et le nombre de membres de la bande à côté de l'heure. « Masquer » est à côté d'« Ajouter » ; « Vu » et « Avis » sont dans la fiche. Le drapeau est en haut à droite, le style tient sur une ligne (en entier dans la fiche).",
            "Sur ces cartes, un seul cœur suit les étoiles : touche-le pour choisir 1, 2 ou plan B. Retouche la couleur choisie pour l'enlever.",
            "Timeline : les noms des scènes restent affichés sous les jours quand tu descends. La page défile d'un geste d'un jour au suivant.",
            "Fenêtre Festival et profil : les adresses tiennent sur une ligne, à faire glisser si elles sont longues.",
            "Clashs : partout, touche l'éclair pour voir la liste des groupes en même temps.",
            "La fiche d'un groupe a toujours la même taille, et le bouton « Avis » est plein quand tu en as écrit un.",
            "Retouche un jour choisi pour l'enlever. Sans aucun jour choisi, tous s'affichent, et un trait blanc sous les jours indique celui que tu regardes."
        ]
    },
    {
        id: 19,
        date: "28 décembre 2026",
        title: "Un programme plus compact",
        items: [
            "Nouvelle interface, onglet Programme : un clash est signalé par un éclair, sans ligne en plus. Touche la carte pour voir les noms des groupes.",
            "Le bouton « Garder » choisit ce concert et retire de ton programme ceux qui jouent en même temps."
        ]
    },
    {
        id: 18,
        date: "28 décembre 2026",
        title: "Choisir les jours au doigt",
        items: [
            "Nouvelle interface, sur téléphone : touche un jour en haut de l'écran pour ne voir que lui, retouche-le pour l'enlever.",
            "Garde le doigt appuyé sur un autre jour pour l'ajouter. Même geste pour l'enlever."
        ]
    },
    {
        id: 17,
        date: "28 décembre 2026",
        title: "Des cartes d'horaires plus compactes",
        items: [
            "Nouvelle interface, onglet Horaires : un clash est signalé par un simple éclair à côté du drapeau. Touche la carte pour voir les noms des groupes."
        ]
    },
    {
        id: 16,
        date: "28 décembre 2026",
        title: "Les drapeaux dans les horaires",
        items: [
            "Nouvelle interface, onglet Horaires : le drapeau de chaque groupe s'affiche en haut à droite de sa carte."
        ]
    },
    {
        id: 15,
        date: "28 décembre 2026",
        title: "La bande sur une seule ligne",
        items: [
            "Nouvelle interface, onglet Programme : les noms de la bande tiennent sur une ligne. Fais-la glisser pour voir tout le monde."
        ]
    },
    {
        id: 14,
        date: "28 décembre 2026",
        title: "Les clashs dans le titre de la fiche",
        items: [
            "Nouvelle interface : les groupes de ton programme qui jouent en même temps s'affichent en haut de la fiche, à côté de l'éclair. Touche un nom pour ouvrir sa fiche.",
            "Timeline Compact : les scènes s'affichent en deux lettres quand la place manque."
        ]
    },
    {
        id: 13,
        date: "28 décembre 2026",
        title: "Des fenêtres plus claires",
        items: [
            "Dans la nouvelle interface, toutes les fenêtres ont le style de la fiche d'un groupe : un en-tête en couleur et de gros boutons pleins.",
            "Imprimer : l'aperçu et tous les réglages tiennent sur le même écran.",
            "Festival : le trajet et la météo de chaque jour se lisent d'un coup d'œil. Mon avis : les notes de la bande s'affichent à côté des commentaires."
        ]
    },
    {
        id: 12,
        date: "28 décembre 2026",
        title: "Un nouveau logo",
        items: [
            "Festiv'All change de logo : des projecteurs qui dessinent une étoile.",
            "Sur l'écran d'accueil du téléphone, l'icône peut mettre du temps à changer. Si elle reste l'ancienne, désinstalle l'appli puis réinstalle-la : tes choix sont gardés avec ton compte."
        ]
    },
    {
        id: 11,
        date: "28 décembre 2026",
        title: "La nouvelle interface se complète",
        items: [
            "Si tu essaies la nouvelle interface : toutes les fenêtres, l'impression et l'accès en ont maintenant le style, le menu Filtres est une liste simple, et la fiche d'un groupe retrouve ses gros boutons pleins.",
            "Les jours en haut se cumulent : touche-en plusieurs pour les voir ensemble, retouche un jour pour l'enlever. Sans aucun jour choisi, tous s'affichent.",
            "« Groupes » s'affiche en liste ou en cartes par scène, « Horaires » par heure ou en Timeline, avec une option « Compact » qui montre toutes les scènes d'un coup. Ton choix est retenu sur cet appareil."
        ]
    },
    {
        id: 10,
        date: "28 décembre 2026",
        title: "Une nouvelle interface à essayer",
        items: [
            "Dans ton profil, « Essayer la nouvelle interface (en test) » change la présentation de l'appli sur cet appareil.",
            "Tes choix sont les mêmes dans les deux, et tu peux revenir à l'interface actuelle quand tu veux."
        ]
    },
    {
        id: 9,
        date: "28 décembre 2026",
        title: "La bande, le direct et la météo",
        items: [
            "« Mon programme » affiche aussi le Running Order de toute la bande ou d'un membre, avec une couleur par personne.",
            "Un groupe annulé reste visible, barré, et ne compte plus dans les clashs.",
            "Pendant le festival, la Timeline montre une ligne à l'heure actuelle.",
            "La météo des jours du festival apparaît environ deux semaines avant.",
            "Le festival et l'année se choisissent dans deux listes, et l'en-tête ne bouge plus quand on en change."
        ]
    },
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

// Mode d'emploi de la page « Aide » (nouvelle interface, grand écran).
export const GUIDE = [
    ["Ajouter un groupe à mon programme",
        "Clique un groupe : sa fiche s'ouvre à droite. « Ajouter » le met dans ton Running Order et il prend la couleur de sa scène. Un nouveau clic l'enlève.",
        "Touche un groupe : sa fiche s'ouvre en bas. « Ajouter » le met dans ton Running Order et il prend la couleur de sa scène. Touche encore pour l'enlever."],
    ["Noter un groupe",
        "Dans sa fiche, clique de une à cinq étoiles. Cliquer la même étoile enlève la note.",
        "Dans sa fiche, touche de une à cinq étoiles. Toucher la même étoile enlève la note."],
    ["Régler un clash",
        `Un éclair signale les groupes de ton programme qui jouent en même temps. « ${DECIDE_TITLE} », à droite, les met face à face : « Garder » retire l'autre de ton programme.`,
        `Un éclair signale les groupes de ton programme qui jouent en même temps. « ${DECIDE_TITLE} », en bas, les met face à face : « Garder » retire l'autre de ton programme.`],
    ["À quoi servent les cœurs", "Dans un clash, le cœur de la fiche dit quel concert passe en premier : 1, 2 ou plan B."],
    ["Voir plusieurs jours",
        "Coche plusieurs jours dans les filtres. Si aucun n'est coché, tout le festival s'affiche.",
        "En haut, touche un jour pour ne voir que lui. Un appui long l'ajoute aux autres. Si aucun n'est choisi, tout le festival s'affiche."],
    ["Retrouver ses filtres",
        "Tes filtres et « Running Order » sont retenus sur cet appareil, festival par festival. La flèche en haut des filtres efface tout."],
    ["Voir le programme des amis", 
        "Allume « Running Order », en haut, puis coche une ou plusieurs personnes dans le menu à côté. Tu vois les groupes où va au moins l'une d'elles.",
        "Touche « Running Order », en bas, puis « Moi », en haut, pour cocher une ou plusieurs personnes. Tu vois les groupes où va au moins l'une d'elles."],
    ["Trouver ses pauses",
        `Allume « Running Order » avec une seule personne : les pauses d'au moins 30 minutes s'affichent entre ses concerts. Les tiennes sont aussi dans « ${DECIDE_TITLE} ».`,
        `Touche « Running Order » avec une seule personne : les pauses d'au moins 30 minutes s'affichent entre ses concerts. Les tiennes sont aussi dans « ${DECIDE_TITLE} ».`],
    ["Chercher un groupe",
        "Tape un nom ou un style en haut. La recherche suit les jours et les filtres cochés.",
        "Touche la loupe : la recherche porte sur tous les jours. La croix l'efface et rend les jours."],
    ["Voir toutes les scènes d'un coup",
        "Dans « Par scène », choisis la timeline. Le bouton en haut à gauche de la grille resserre les scènes pour qu'elles tiennent toutes à l'écran."],
    ["Imprimer",
        "Clique sur l'imprimante, en haut à droite. Tes filtres et ta recherche sont repris.",
        "Ouvre le menu en haut à droite, puis « Imprimer ». Tes filtres et ta recherche sont repris."],
    ["Sans réseau", "L'appli s'ouvre avec les dernières données reçues. Tes choix sont gardés et partent quand le réseau revient."]
];

export const HOW_TO = [
    "Note les groupes avec les étoiles et ajoute-les à ton running order avec « + RO ».",
    "Clique sur l'horaire d'un concert pour poser un tampon de priorité (rouge, rose ou gris).",
    "Après un concert, coche « vu » et laisse un commentaire à la bande.",
    "L'œil barré masque un groupe ; tu peux le restaurer depuis le filtre « Masqués ».",
    "Ton pseudo, en haut, ouvre ton profil : adresse (pour le trajet) et mot de passe.",
    "Pour changer de festival, clique sur son logo en haut à gauche."
];

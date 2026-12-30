# Festiv'All

**L'application a déménagé : https://festiv-all.web.app**

Line-up et running order partagés pour préparer un festival entre amis. L'application fonctionne dans le navigateur, s'installe sur téléphone (PWA) et reste consultable hors ligne.

## Festivals disponibles

| Festival | Éditions |
|---|---|
| Hellfest | 2026, 2027 |
| Motocultor | 2027 |
| We Love Green | 2027 |

Certains horaires sont simulés tant que le programme officiel n'est pas publié : l'application l'indique alors à l'écran.

## Fonctionnalités

- **Trois vues** : cartes, timeline horaire et vue épurée.
- **Filtres** : par jour, scène, note, tampon ou recherche (groupe, style, titre phare).
- **Mes choix** : note de 1 à 5 étoiles, running order, tampons de priorité (rouge, rose, gris), concerts vus, commentaires et groupes masqués.
- **La bande** : voir qui a choisi quel concert et lire les retours des autres.
- **Clashs** : signalement des concerts du running order qui se chevauchent.
- **Impression et PDF** au format A4.
- **Pratique** : compte à rebours, distance et durée du trajet depuis chez soi, liens Wikipédia, Deezer et YouTube.

## Technique

HTML, CSS natif et modules ES, sans outil de compilation ni dépendance à installer. Les données partagées sont dans Firebase Firestore.

```
index.html          Page unique et points de montage
sw.js               Service worker (mode hors ligne)
manifest.webmanifest
css/                Styles et thèmes des festivals
icons/              Icônes de l'application et des festivals
js/
  main.js           Point d'entrée
  festivals/        Un dossier par édition (config.js, lineup.js) et registry.js
  templates/        HTML des différentes zones
  ui/               Affichage et interactions
  services/         Firebase, actions utilisateur, itinéraire
  state/            État de l'application et cache local
  utils/            Horaires et fonctions communes
  config/           Constantes et configuration Firebase
```

## Lancer en local

L'application doit être servie par HTTP : elle ne fonctionne pas en ouvrant `index.html` directement.

```bash
python -m http.server 8000
```

Puis ouvrir <http://localhost:8000>. Le paramètre `?edition=motocultor-2027` ouvre directement une édition.

> **Attention** : la version locale utilise la même base Firebase que le site publié. Toute modification faite en local touche les données réelles.

## Comptes

Le line-up n'est affiché qu'aux membres connectés. Chacun choisit un pseudo et un mot de passe (6 caractères minimum), donne le code d'invitation, puis attend la validation de l'administrateur. L'adresse du domicile n'est lisible que par son propriétaire ; les choix, notes et commentaires sont visibles par la bande.

L'administrateur (bouton pseudo → Administration des membres) peut accepter, bloquer, supprimer un membre, réinitialiser un mot de passe, changer le code et télécharger une sauvegarde. Une réinitialisation conserve les choix : la personne se reconnecte avec le même pseudo, un nouveau mot de passe et le code.

Le plan gratuit de Firebase suffit. Réglages dans la console Firebase :

- Authentication : activer « Adresse e-mail / Mot de passe ».
- Firestore, à la racine : document `config/invite` avec un champ `code`.
- Firestore, à la racine : document `admins/<UID>`, où `<UID>` est l'identifiant du compte administrateur affiché dans Authentication.
- Firestore → Règles : publier le contenu de `firestore.rules`.

## Publier

Le dossier se publie tel quel sur GitHub Pages (tous les chemins sont relatifs). Avant chaque publication, incrémenter `CACHE_NAME` dans `sw.js`.

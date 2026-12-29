# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Projet

Festiv'All : PWA de line-up et running order partagés pour plusieurs festivals. HTML, CSS natif et modules ES, sans outil de compilation, sans `package.json`, sans tests ni linter. Publication sur GitHub Pages (tous les chemins doivent rester relatifs). L'interface, les commentaires et les messages de commit sont en français (préfixes `feat(scope):`, `fix(scope):`, `style(scope):`).

## Commandes

```bash
# Servir en local (obligatoire : les modules ES ne fonctionnent pas en file://)
python -m http.server 8000

# Vérifier la syntaxe d'un module
node --input-type=module --check < js/main.js
```

La vérification d'un changement se fait dans le navigateur. `?edition=<id>` dans l'URL force une édition.

**Le serveur local parle au Firestore de production** (`js/config/firebase.js`) : se connecter, noter un groupe ou changer une adresse écrit dans les données réelles des utilisateurs.

## Service worker

À chaque changement d'un fichier servi, incrémenter `CACHE_NAME` dans `sw.js`. La page y lit sa version au démarrage (`index.html`) et ne se recharge à la mise à jour que si elle diffère de celle du service worker (`ui/pwa.js`). Le logo part de `icons/logo.svg` (affiché dans l'en-tête de la nouvelle interface, source des PNG `icon-*` et `apple-touch-icon.png` ; `favicon-32.png` est une version épaissie). Tout nouveau fichier doit aussi être ajouté à `PRECACHE_PATHS` (`cache.addAll` échoue en bloc si un chemin est faux).

## Architecture

**Démarrage** (`js/main.js`) : les templates (`js/templates/`) injectent tout le HTML dans les points de montage d'`index.html`, l'édition est chargée dynamiquement, les événements sont branchés, puis la synchronisation Firebase démarre. Les modules `js/ui/` retrouvent les éléments par leur `id` : un `id` modifié dans un template doit l'être dans `ui/`.

**Rendu** : pas de framework. Une action (`services/userActions.js`) modifie `state` (`state/store.js`), appelle `notifyUiUpdate()` qui relance `updateUI()` et reconstruit les vues en `innerHTML` (échapper avec `escapeHtml`, et rebrancher les écouteurs après chaque rendu), puis sauvegarde. Les hooks enregistrés par `registerUiHooks` évitent que `store.js` importe l'UI. Quatre modes d'affichage (`state.viewMode`) : `condensed`, `timeline`, `compact`, `programme` (`ui/programme.js` ; `?now=<date ISO>` force l'heure du direct).

**Nouvelle interface (en test)** : `state.uiMode` (`actuelle` par défaut, ou `nouvelle`), choisie dans le compte et retenue par appareil. `ui/nouvelle.js`, `templates/nouvelleTemplate.js` et `css/nouvelle.css` (préfixe `nx-`) ne changent que la présentation : « Mon programme », impression et modales sont communs aux deux. Le volet de filtres a son propre rendu (`ui/nouvelleFiltres.js`, parties repliables dont le titre dit le choix en cours) mais les mêmes règles (`ui/filters.js`). `css/nouvelle.css` les réhabille en redirigeant les couleurs `--zinc-*` vers les jetons `--nx-*` : un élément ajouté à une modale doit être vérifié en sombre et en clair. Deux styles : le menu Filtres et les listes en lignes séparées par un filet (`.nx-line`, coche rouge, interrupteur `.nx-toggle`) ; la fiche, les cartes et les fenêtres en pavés pleins sans bordure (`.nx-pave`, fond `--nx-chip`, encre pleine si actif), avec une seule action principale rouge et un en-tête rouge. `ui/nouvelleFenetres.js` ajoute aux fenêtres communes leurs textes courts et le panneau d'impression, qui actionnent les éléments d'origine ; `.nx-only` cache un élément à l'interface actuelle. Sous 1000 px (règles « Petit écran » à la fin de `css/nouvelle.css`) : `.nx-top` reste collé en haut et réunit l'en-tête (88 px : logo et cases des jours de 32 px, marges de 8 px, d'un bord à l'autre, largeur réglée par `--nx-head-side`) et la ligne des vues avec la recherche et Filtres ; `--nx-header` donne sa hauteur aux titres collés dessous (`topBar()` en JS). Menu ☰ (`openMenu` : compte, aide, sombre ou clair), une ligne pour le nombre, Compact et l'imprimante (`.nx-count-line`), barre du bas : Groupes, Clashs & amis (avec le nombre de clashs), Infos festival. Le bouton retour ferme d'abord ce qui est ouvert (`initBackButton`, CloseWatcher). À partir de 1000 px (`wideScreen` dans `ui/nouvelle.js`, règles « Grand écran » à la fin de `css/nouvelle.css`), des colonnes de largeur fixe sous l'en-tête, qui défilent chacune de son côté : c'est `#nx-main` qui défile, pas la page (passer par `page()`). À gauche les filtres (`#nx-side`, à partir de 1180 px, `sideColumn` dans `ui/nouvelleFiltres.js` ; en dessous, la fenêtre Filtres), au milieu les vues, à droite « Clashs & amis » (`#nx-decide`, `decideHtml`, titre `DECIDE_TITLE`) que la fiche non modale (`.is-docked`) recouvre, sauf au-dessus de l'impression. Les deux colonnes de côté ont la même largeur (340 px), le même fond (`--nx-side`) et les mêmes titres. En sombre, le grand écran a ses propres gris (début de `css/nouvelle.css`), plus clairs que ceux du téléphone ; l'en-tête reste noir. Ouvrir ou fermer une fiche ou une page ne doit changer aucune largeur. Infos festival, Mon compte (l'initiale), Aide (le « ? ») et Imprimer sont des pages (`#nx-page`, `ui/nouvellePages.js`), sans fenêtre, au milieu sur grand écran et en pleine page sur petit écran, où « Clashs & amis » en est une aussi : elles couvrent la vue, qui garde sa position ; Imprimer s'ouvre par l'icône à côté d'Infos festival (`#nx-print-open`) ou, sur petit écran, par celle de la ligne du nombre (`#nx-print-btn`) ; Échap, une vue, un filtre ou une recherche les ferme. Leurs formulaires sont les éléments des fenêtres communes, déplacés dans la page (`initMoves`) et remis en place dans l'interface actuelle : ne pas les dupliquer. Le mode d'emploi de l'Aide est `GUIDE` (`js/config/changelog.js` ; troisième texte pour le téléphone), à tenir à jour avec le comportement réel. En-tête de 96 px : logo Festiv'All (le même pour tous les festivals), festival et jours au milieu, boutons. La ligne des vues (`.nx-views`) ne défile pas : vues, recherche (`#nx-search-row`, jamais recréée), Infos festival, Imprimer. Rien entre elle et la vue : le nombre de groupes est sous « Filtres » (`#nx-side-count`), Compact dans la case vide de la grille (`.nx-compact-cell`). Pas de mot souligné comme bouton : une icône, ou un texte avec un chevron ; « remettre à zéro » est toujours `.nx-reset`, dont la place reste réservée. Pas d'onglets, jours de l'en-tête non cliquables (`span`). Le festival se choisit à côté des jours (`#nx-fest-btn`, `openEditions`), sur téléphone aussi ; les logos sont clairs, à garder sur fond sombre. Présentations de Groupes : `liste`, `cartes` (affichée « Scènes » ; chaque carte est un seul bouton qui ouvre la fiche, en lecture seule, couleur de la scène si le groupe est dans mon programme), `programme` (affichée « Running Order », rendu commun de `ui/programme.js`) ou `timeline` (option Compact, `view.compact`, équivalente à la vue Épurée). Cartes et Timeline : la page seule défile vers le bas ; les noms de scènes, collés sous l'en-tête, sont une ligne à part qui défile de côté avec les colonnes (même titre `.nx-column-title` dans les deux ; dans Timeline, `fitStageTitles` l'ajuste à la colonne, au même palier pour toute la ligne ; `syncHeads` ; garder `scroll-snap-type`, sans lui un geste sur deux peut se bloquer). Jours en haut de l'écran, sous 1000 px : au doigt, appui court = ce jour seul (ou l'enlever s'il est choisi), appui long = ajouter ou enlever (`initDayPress`) ; à la souris et au clavier, un clic ajoute ou enlève. Quand plusieurs jours sont affichés, `aria-current` (trait blanc) marque celui qui est sous l'en-tête (`markReadingDay`, sections `data-day`). La nouvelle interface dit « amis », jamais « la bande » (gardé dans l'interface actuelle). Une fonction ajoutée doit être accessible dans les deux interfaces.

**Éditions** : le moteur ne connaît aucun festival en dur. `js/festivals/registry.js` liste les éditions (la marche à suivre pour en ajouter une est en tête du fichier), chacune avec `config.js` et `lineup.js`. `state/edition.js` expose l'édition courante à toute l'application. `activateEdition` (`ui/editionSwitcher.js`) change d'édition à chaud : rechargement des données, thème, puis réabonnement Firestore.

**Thèmes et scènes** : `config.theme` correspond à un bloc `[data-festival-theme="…"]` de `css/variables.css`. Chaque palette de scène est définie deux fois : la classe `stage-palette-<nom>` en CSS pour l'écran et `STAGE_PALETTES` (`config/uiConstants.js`) pour l'impression.

**Annulations et météo** : un groupe annulé reste dans `lineup.js` avec `cancelled: true` (barré, ignoré des clashs et du direct). `services/weather.js` interroge Open-Meteo quand un jour de l'édition est à moins de 16 jours. `js/vendor/` contient les bibliothèques copiées telles quelles (`qrcode.js`, MIT).

**Horaires** : un concert avant `dayRolloverHour` appartient à la journée précédente. Passer par `utils/time.js`.

## Données et sécurité

- Profils par édition : `artifacts/<firestoreAppId>/public/data/festivaliers/<docId>` (notes, running order, tampons, vus, masqués, commentaires), lus par les membres, écrits par leur auteur.
- `members/<docId>` (`uid`, `nickname`, `status` : `pending`, `active`, `blocked`, `removed` ; absent = actif) : créé à l'inscription avec le code (`config/invite`), validé par l'administrateur.
- `resets/<docId>` (`gen`, `open`) : lisible avant connexion. Le compte Firebase est `<docId>@festivall.example.com`, puis `<docId>.<gen>@…` après réinitialisation ; vider `members.uid` retire l'accès à l'ancien compte.
- `homes/<docId>` (`homeLocation`) : propriétaire uniquement. `private/<uid>` et `artifacts/festivall-accounts/...` sont d'anciens emplacements, repris puis supprimés à la connexion.
- `admins/<uid>` : créé à la main dans la console. `ui/admin.js` et `services/adminService.js` ; les droits sont appliqués par `firestore.rules`.
- Toute évolution visible par les membres ajoute une entrée dans `js/config/changelog.js` (fenêtre « Nouveautés », lecture retenue dans `members.newsSeen`).
- `state.access` pilote la page d'accès (`ui/gate.js`) : l'application n'est visible qu'en `active`.
- Les règles sont publiées à la main dans la console : tout nouveau chemin ou champ protégé doit y figurer. Les tester sur l'émulateur Firebase (Java 25 ou plus), jamais sur la base réelle.
- Le projet reste sur le plan gratuit Spark : ne rien introduire qui exige Blaze (Cloud Functions, export managé…).
- `localStorage` sert de cache hors-ligne (préfixe `festival-planner:`), vidé à la déconnexion.

Contraintes à respecter :

- La clé d'un groupe (`getBandKey`) dérive de `day`, `stage` et `band`. `services/keyMigration.js` retrouve seul un groupe qui change de jour ou de scène ; un groupe renommé doit porter `formerNames`, une scène ou un jour supprimé ou renommé doit figurer dans `formerStages` / `formerDays` (`config.js`), sinon les choix restent orphelins.
- `<docId>` dérive du pseudo (`getUserDocId`).
- Les sauvegardes écrivent seulement les clés modifiées (`setDoc` avec `merge`), tirées du journal `services/pendingChanges.js` : un nouveau champ de fiche s'ajoute à `createEmptyUserRecord` (`store.js`) et à `FIELDS` (`keyMigration.js`).
- Toute modification d'une fiche passe à `saveCurrentUserData` la liste `[champ, clé, valeur d'avant]`, sinon elle n'est pas enregistrée.
- Ne jamais écrire une fiche avant d'avoir reçu les données du serveur (`state.syncReady`) : une fiche vide écraserait les notes.

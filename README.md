# Hellfest 2027 — version découpée

Cette version sépare le HTML, le CSS, les données et le JavaScript sans réécrire le fonctionnement de l'application.

## Arborescence

- `index.html` : structure de la page.
- `css/styles.css` : CSS principal extrait de la page.
- `js/main.js` : point d'entrée JavaScript.
- `js/app.js` : logique applicative (fonctions, rendu, événements, Firebase).
- `js/data/lineup.js` : données des groupes.
- `js/data/festival.js` : scènes, pays, filtres et constantes d'affichage.
- `js/config/firebase.js` : configuration Firebase.

## Publication GitHub Pages

Conserve cette arborescence dans le dépôt. Publie tous les fichiers ensemble, pas seulement `index.html`.
Les chemins sont relatifs (`./css/...`, `./js/...`) pour fonctionner aussi lorsque le dépôt est publié sous un sous-chemin GitHub Pages.

Les imports JavaScript utilisent des modules ES natifs et les extensions `.js`. GitHub Pages les sert directement : aucune compilation n'est nécessaire.

## Test local

Ne lance pas `index.html` en double-cliquant dessus (`file://`). Dans VS Code, utilise Live Server, ou démarre un serveur HTTP local depuis la racine du dossier.

## Points volontairement conservés

- Le petit script de thème dans le `<head>`.
- Le CDN Tailwind déjà utilisé par la page.
- Le style `dynamic-print-page-style`, modifié dynamiquement par le JavaScript.
- L'initialisation Firebase et les traitements de l'application dans `js/app.js`, afin de limiter les risques liés aux dépendances entre fonctions et à l'état partagé.

## Contrôles après publication

Tester notamment les filtres, la recherche, les vues, les profils, les RO, les commentaires, la synchronisation Firebase, l'impression et l'affichage mobile.

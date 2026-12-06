# Hellfest 2027 — Architecture modulaire (ES Modules + CSS natif + PWA)

Application web progressive (PWA) du Line-Up et Running Order partagé Hellfest 2027, 100 % autonome en HTML, CSS natif et modules ES sans outil de compilation ni CDN CSS externe (compatible GitHub Pages et mode hors-ligne).

## Arborescence

- `index.html` : squelette HTML léger et points de montage.
- `manifest.webmanifest` & `sw.js` : configuration PWA installable et Service Worker hors-ligne.
- `icons/` : icônes PWA (`192x192`, `512x512`, `maskable`, `apple-touch-icon`).
- `css/`
  - `variables.css` : palette de couleurs et thèmes des 10 scènes (`--stage-*`).
  - `base.css` : réinitialisation, typographie, tailles d'icônes SVG et barres de défilement.
  - `layout.css` : en-tête responsive, tiroir de filtres, barre des scènes, grille par jour et pied de page.
  - `components.css` : boutons, recherche, compte à rebours, profil et contrôles de filtres.
  - `cards.css` : cartes groupes (vue condensée, vue horaires et zoom mobile) et leurs actions.
  - `modals.css` : modales (pseudo, zoom tuile mobile, commentaire concert et barre d'outils PDF).
  - `print.css` : feuilles d'aperçu et règles `@media print` A4.
- `js/`
  - `main.js` : point d'entrée et orchestration des modules.
  - `config/firebase.js` : configuration Firebase.
  - `data/`
    - `festival.js` : scènes, pays, filtres et constantes d'affichage.
    - `lineup.js` : base de données des groupes.
  - `state/store.js` : état partagé (`state`, `printState`) et cache local hors-ligne (`localStorage`).
  - `utils/`
    - `helpers.js` : normalisation, échappement HTML, drapeaux et liens externes.
    - `time.js` : conversion des horaires festival et détection des clashs.
  - `services/`
    - `firebaseSync.js` : authentification anonyme, synchronisation temps réel Firestore et sauvegarde.
    - `userActions.js` : actions utilisateur (profil, notes, Running Order, tampons, vus, poubelle).
  - `templates/` : templates HTML modulaires (`headerTemplate.js`, `modalsTemplate.js`, `workspaceTemplate.js`, `mountLayout.js`).
  - `ui/` : composants et vues (`favicon.js`, `pwa.js`, `header.js`, `modals.js`, `filters.js`, `bandCard.js`, `lineupView.js`, `print.js`).

## Publication GitHub Pages & Test local

- Publier l'ensemble de l'arborescence sur GitHub Pages (tous les chemins sont relatifs).
- En local, servir le dossier via un serveur HTTP (ex. extension Live Server dans VS Code) et non en `file://`.

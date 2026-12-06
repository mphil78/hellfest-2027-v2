export function getSplashHtml() {
    return `
        <div class="splash-card">
            <div class="splash-emblem-wrap">
                <img src="./hellfest-h.png" alt="Hellfest" class="splash-emblem">
            </div>
            <div class="splash-title-group">
                <h1 class="splash-title font-metal">Hellfest 2027</h1>
                <p class="splash-subtitle">Clisson • Running Order</p>
            </div>
            <div class="splash-progress-track" aria-hidden="true">
                <div class="splash-progress-bar"></div>
            </div>
            <p id="splash-status-text" class="splash-status-text">Connexion et récupération des profils…</p>
        </div>
    `;
}

export function getSplashHtml() {
    return `
        <div class="splash-card">
            <div class="splash-emblem-wrap">
                <img id="splash-emblem" src="./icons/icon-512.png" alt="Festival RO" class="splash-emblem">
            </div>
            <div class="splash-title-group">
                <h1 id="splash-title" class="splash-title font-metal">Festival RO</h1>
                <p id="splash-subtitle" class="splash-subtitle">Multi-Festival • Running Order</p>
            </div>
            <div class="splash-progress-track" aria-hidden="true">
                <div class="splash-progress-bar"></div>
            </div>
            <p id="splash-status-text" class="splash-status-text">Connexion et récupération des profils…</p>
        </div>
    `;
}

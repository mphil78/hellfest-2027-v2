export function getSplashHtml() {
    return `
        <div class="splash-card">
            <div class="splash-emblem-wrap">
                <img id="splash-emblem" src="" alt="" class="splash-emblem hidden">
            </div>
            <div class="splash-title-group">
                <h1 id="splash-title" class="splash-title font-metal">Festival</h1>
                <p id="splash-subtitle" class="splash-subtitle">Running Order</p>
            </div>
            <div class="splash-progress-track" aria-hidden="true">
                <div class="splash-progress-bar"></div>
            </div>
            <p id="splash-status-text" class="splash-status-text">Connexion et récupération des profils…</p>
        </div>
    `;
}

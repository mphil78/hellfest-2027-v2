// Le logo sur un fond qui change avec le mode : la version foncée remplace l'autre en clair (css/splash.css).
export function getLogoHtml(className = "") {
    return ["festiv-all", "festiv-all-clair"].map((file) =>
        `<img src="./icons/${file}.svg" alt="Festiv'All" width="1191" height="476" class="logo-${file === "festiv-all" ? "dark" : "light"} ${className}">`).join("");
}

export function getSplashHtml() {
    return `
        <div class="splash-card">
            <div class="splash-title-group">
                <h1 class="splash-title">${getLogoHtml()}</h1>
                <p id="splash-subtitle" class="splash-subtitle">Multi-Festival • Running Order</p>
            </div>
            <div class="splash-progress-track" aria-hidden="true">
                <div class="splash-progress-bar"></div>
            </div>
            <p id="splash-status-text" class="splash-status-text">Connexion et récupération des profils…</p>
        </div>
    `;
}

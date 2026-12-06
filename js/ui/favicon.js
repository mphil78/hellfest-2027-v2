export function initFaviconFallback() {
    const fallbackSvg = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='12' fill='%2307140d'/%3E%3Cpath d='M16 10 L27 11 L26 24 L38 24 L37 11 L48 10 L46 25 L56 23 L54 39 L46 37 L48 54 L37 53 L38 38 L26 38 L27 53 L16 54 L18 37 L10 39 L8 23 L18 25 Z' fill='%23050505' stroke='%23050505' stroke-width='4' stroke-linejoin='round'/%3E%3Cpath d='M18 12 L25 13 L24 25.5 L40 25.5 L39 13 L46 12 L44.5 26.5 L54 25 L52.5 37 L44.5 35.5 L46 52 L39 51 L40 36.5 L24 36.5 L25 51 L18 52 L19.5 35.5 L11.5 37 L10 25 L19.5 26.5 Z' fill='%23cef716'/%3E%3Cpath d='M21 15 L23 23 M42 15 L41 23 M14 31 L50 31 M21 41 L23 49 M42 41 L41 49' stroke='%230a180e' stroke-width='2.4' stroke-linecap='round' stroke-dasharray='3 4'/%3E%3C/svg%3E";
    const candidates = [
        "hellfest-h.png",
        "https://cdn.brandfetch.io/hellfest.fr/w/400/h/400/theme/dark/icon.jpeg",
        "https://cdn.brandfetch.io/hellfest.fr/w/180/h/180/icon.jpeg"
    ];
    let idx = 0;

    function tryNext() {
        if (idx >= candidates.length) {
            const link = document.getElementById("app-favicon");
            if (link) {
                link.type = "image/svg+xml";
                link.href = fallbackSvg;
            }
            return;
        }
        const url = candidates[idx++];
        const img = new Image();
        img.onload = function () {
            const link = document.getElementById("app-favicon");
            if (link) {
                link.type = url.endsWith(".png") ? "image/png" : "image/jpeg";
                link.href = url;
            }
        };
        img.onerror = tryNext;
        img.src = url;
    }

    tryNext();
}

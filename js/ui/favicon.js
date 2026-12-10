const APP_FAVICONS = [
    "./icons/favicon-32.png",
    "./icons/icon-192.png"
];

const FALLBACK_SVG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%2309090b'/%3E%3Cpath d='M32 8 L54 18 L50 44 L32 56 L14 44 L10 18 Z' fill='%2318181b' stroke='%23ef4444' stroke-width='3'/%3E%3Cpath d='M23 42 V20 L27 20 L27 32 L37 32 L37 20 L41 20 L41 42 L37 42 L37 36 L27 36 L27 42 Z' fill='%23f4f4f5'/%3E%3C/svg%3E";

export function applyEditionFavicon() {
    let idx = 0;

    function tryNext() {
        const link = document.getElementById("app-favicon");
        if (!link) return;

        if (idx >= APP_FAVICONS.length) {
            link.type = "image/svg+xml";
            link.href = FALLBACK_SVG;
            return;
        }
        const url = APP_FAVICONS[idx++];
        const img = new Image();
        img.onload = () => {
            link.type = url.endsWith(".svg")
                ? "image/svg+xml"
                : url.endsWith(".webp")
                    ? "image/webp"
                    : url.endsWith(".png")
                        ? "image/png"
                        : "image/jpeg";
            link.href = url;
        };
        img.onerror = tryNext;
        img.src = url;
    }

    tryNext();
}

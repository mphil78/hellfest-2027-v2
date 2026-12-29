const APP_FAVICONS = [
    "./icons/appli-favicon.svg",
    "./icons/appli-favicon-32.png"
];

const FALLBACK_SVG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512'%3E%3Crect width='512' height='512' fill='%2309090b'/%3E%3Cpath d='M110 440L170 470L330 250L256 200zM225 480L287 480L300 230L212 230zM402 440L342 470L182 250L256 200z' fill='%23e32b2b'/%3E%3Cpath d='M256 30L306 175L459 178L337 271L381 417L256 330L131 417L175 271L53 178L206 175z' fill='%23fff'/%3E%3C/svg%3E";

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

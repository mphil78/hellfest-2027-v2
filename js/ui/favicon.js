const APP_FAVICONS = [
    "./icons/favicon-32.png",
    "./icons/icon-192.png"
];

const FALLBACK_SVG = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512'%3E%3Crect width='512' height='512' fill='%23dc2626'/%3E%3Cpath d='M256 458L126 56L467 305L45 305L386 56z' fill='none' stroke='%23fff' stroke-width='44' stroke-linejoin='round'/%3E%3C/svg%3E";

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

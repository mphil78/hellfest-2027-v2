import { getEditionConfig } from "../state/edition.js";

export const IS_ANDROID = /Android/i.test(navigator.userAgent);

export function escapeHtml(str) {
    if (!str) return "";
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

export function normalizeText(str) {
    return String(str || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
}

function slugify(str) {
    return normalizeText(str)
        .replace(/&/g, "and")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

export function buildYoutubeSearchUrl(band) {
    const query = encodeURIComponent(`${band} live`);
    return `https://www.youtube.com/results?search_query=${query}`;
}

export function buildDeezerSearchUrl(band) {
    const query = encodeURIComponent(band);
    const webUrl = `https://www.deezer.com/search/${query}`;
    if (IS_ANDROID) {
        return `intent://www.deezer.com/search/${query}#Intent;scheme=https;package=deezer.android.app;S.browser_fallback_url=${encodeURIComponent(webUrl)};end`;
    }
    return webUrl;
}

export function buildWikipediaSearchUrl(band) {
    const query = encodeURIComponent(band);
    return `https://fr.wikipedia.org/w/index.php?search=${query}`;
}

// Fiche artiste officielle du festival (vide si l'édition n'en propose pas).
export function buildArtistUrl(band) {
    const template = getEditionConfig()?.links?.artistUrlTemplate;
    if (!template) return "";
    return template.replace("{slug}", slugify(band));
}

export function getBandKey(item) {
    return `${item.day}__${item.stage}__${item.band}`
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "_");
}

export function getUserDocId(nickname) {
    return nickname
        .trim()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "_");
}

let regionNames = null;
try {
    regionNames = new Intl.DisplayNames(["fr"], { type: "region" });
} catch { /* API indisponible : on affiche le code pays */ }

export function getCountryLabel(code) {
    if (!code || code === "int") return "International";
    try {
        return regionNames?.of(code.toUpperCase()) || code.toUpperCase();
    } catch {
        return code.toUpperCase();
    }
}

// large : images plus fines, pour les drapeaux agrandis de la nouvelle interface.
// Éclair des clashs de la nouvelle interface : fiche, petites cartes et « Mon programme ».
export const BOLT = `<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 1L4 14h6l-1 9 11-14h-7z"></path></svg>`;

// Nouvelle interface : bouton « éclair + nombre » qui ouvre la liste des concerts en même temps (openClashes).
// À placer à côté du bouton qui ouvre la fiche, jamais dedans.
export function clashButtonHtml(key, clashKeys, className = "nx-clash") {
    if (!clashKeys.length) return "";
    const label = `${clashKeys.length} groupe${clashKeys.length > 1 ? "s" : ""} en même temps, voir la liste`;
    return `<button type="button" class="${className}" data-nx="clashes" data-key="${key}" data-clashes="${clashKeys.join(" ")}" aria-haspopup="dialog" aria-expanded="false" aria-label="${label}" title="${label}">${BOLT}<span>${clashKeys.length}</span></button>`;
}

export function getBandFlagHtml(countryCode, large = false) {
    const code = String(countryCode || "int").toLowerCase();
    const countryLabel = getCountryLabel(code);
    if (code === "int") {
        return `<span class="band-flag-globe" title="Pays : ${escapeHtml(countryLabel)}">🌍</span>`;
    }
    const url = (width) => `https://flagcdn.com/w${width}/${code}.png`;
    const sources = large ? `src="${url(40)}" srcset="${url(80)} 2x, ${url(160)} 3x"` : `src="${url(20)}" srcset="${url(40)} 2x"`;
    return `<img ${sources} alt="${escapeHtml(countryLabel)}" title="Pays : ${escapeHtml(countryLabel)}" class="band-flag-img" loading="lazy">`;
}

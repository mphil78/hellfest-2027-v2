import { BAND_COUNTRIES, COUNTRY_NAMES } from "../data/festival.js";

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

export function buildYoutubeSearchUrl(band) {
    const query = encodeURIComponent(`${band} live 2026`);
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

export function buildHellfestArtistUrl(band) {
    const slug = String(band || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/&/g, "and")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
    return `https://hellfest.fr/artiste/${slug}`;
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

export function getBandFlagHtml(bandName) {
    const code = BAND_COUNTRIES[bandName] || "int";
    const countryLabel = COUNTRY_NAMES[code] || "International";
    if (code === "int") {
        return `<span class="band-flag-globe" title="Pays : ${escapeHtml(countryLabel)}">🌍</span>`;
    }
    return `<img src="https://flagcdn.com/w20/${code}.png" srcset="https://flagcdn.com/w40/${code}.png 2x" alt="${escapeHtml(countryLabel)}" title="Pays : ${escapeHtml(countryLabel)}" class="band-flag-img" loading="lazy">`;
}

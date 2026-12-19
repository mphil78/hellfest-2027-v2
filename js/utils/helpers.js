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

export async function hashPassword(password) {
    const text = String(password ?? "");
    if (typeof window !== "undefined" && window.crypto?.subtle && typeof TextEncoder !== "undefined") {
        const bytes = new TextEncoder().encode(text);
        const digest = await window.crypto.subtle.digest("SHA-256", bytes);
        return Array.from(new Uint8Array(digest))
            .map(b => b.toString(16).padStart(2, "0"))
            .join("");
    }
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
        h ^= text.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return `fnv1a_${(h >>> 0).toString(16)}`;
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

export function getBandFlagHtml(countryCode) {
    const code = String(countryCode || "int").toLowerCase();
    const countryLabel = getCountryLabel(code);
    if (code === "int") {
        return `<span class="band-flag-globe" title="Pays : ${escapeHtml(countryLabel)}">🌍</span>`;
    }
    return `<img src="https://flagcdn.com/w20/${code}.png" srcset="https://flagcdn.com/w40/${code}.png 2x" alt="${escapeHtml(countryLabel)}" title="Pays : ${escapeHtml(countryLabel)}" class="band-flag-img" loading="lazy">`;
}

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

function fnv1aHash(text) {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
        h ^= text.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return `fnv1a_${(h >>> 0).toString(16)}`;
}

// SHA-256 pur JS : identique en HTTPS, HTTP local et file:///
function sha256PureJs(ascii) {
    const utf8 = unescape(encodeURIComponent(ascii));
    const words = [];
    for (let i = 0; i < utf8.length; i++) {
        words[i >> 2] |= (utf8.charCodeAt(i) & 0xff) << (24 - (i % 4) * 8);
    }
    const bitLen = utf8.length * 8;
    words[bitLen >> 5] |= 0x80 << (24 - (bitLen % 32));
    words[(((bitLen + 64) >> 9) << 4) + 15] = bitLen;

    const K = [
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    let H = [
        0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
        0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
    ];
    const rrot = (n, x) => (x >>> n) | (x << (32 - n));
    const W = new Array(64);
    for (let i = 0; i < words.length; i += 16) {
        for (let t = 0; t < 16; t++) W[t] = words[i + t] | 0;
        for (let t = 16; t < 64; t++) {
            const s0 = rrot(7, W[t - 15]) ^ rrot(18, W[t - 15]) ^ (W[t - 15] >>> 3);
            const s1 = rrot(17, W[t - 2]) ^ rrot(19, W[t - 2]) ^ (W[t - 2] >>> 10);
            W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
        }
        let [a, b, c, d, e, f, g, h] = H;
        for (let t = 0; t < 64; t++) {
            const S1 = rrot(6, e) ^ rrot(11, e) ^ rrot(25, e);
            const ch = (e & f) ^ (~e & g);
            const temp1 = (h + S1 + ch + K[t] + W[t]) | 0;
            const S0 = rrot(2, a) ^ rrot(13, a) ^ rrot(22, a);
            const maj = (a & b) ^ (a & c) ^ (b & c);
            const temp2 = (S0 + maj) | 0;
            h = g; g = f; f = e; e = (d + temp1) | 0;
            d = c; c = b; b = a; a = (temp1 + temp2) | 0;
        }
        H = [
            (H[0] + a) | 0, (H[1] + b) | 0, (H[2] + c) | 0, (H[3] + d) | 0,
            (H[4] + e) | 0, (H[5] + f) | 0, (H[6] + g) | 0, (H[7] + h) | 0
        ];
    }
    return H.map(x => (x >>> 0).toString(16).padStart(8, "0")).join("");
}

export async function hashPassword(password) {
    return sha256PureJs(String(password ?? ""));
}

export async function verifyPassword(enteredPassword, storedHash, defaultNickname = "") {
    const raw = String(enteredPassword ?? "");
    const candidates = raw !== ""
        ? [raw]
        : [defaultNickname, defaultNickname.toLowerCase()].filter(Boolean);

    if (!storedHash) {
        if (raw === "") return true;
        return normalizeText(raw) === normalizeText(defaultNickname);
    }

    return candidates.some(c => sha256PureJs(c) === storedHash || fnv1aHash(c) === storedHash);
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

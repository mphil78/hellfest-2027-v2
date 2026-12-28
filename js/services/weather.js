// Météo des jours du festival (Open-Meteo, sans clé). Les prévisions n'existent
// qu'environ deux semaines à l'avance : hors de cette fenêtre, rien n'est affiché.
import { STORAGE_PREFIX } from "../config/uiConstants.js";
import { getEditionConfig, getEditionId, getDays } from "../state/edition.js";
import { readStorage, writeStorage, notifyUiUpdate } from "../state/store.js";
import { getDayDate } from "../utils/time.js";
import { escapeHtml } from "../utils/helpers.js";

const REFRESH_MS = 3 * 3600000;   // âge au-delà duquel on redemande
const EXPIRE_MS = 48 * 3600000;   // âge au-delà duquel on n'affiche plus
const RETRY_MS = 10 * 60000;      // après un échec
const FORECAST_DAYS = 16;

const attempts = new Map(); // édition -> dernière demande

const cacheKey = () => `${STORAGE_PREFIX}:weather:${getEditionId()}`;

function readCache() {
    try {
        return JSON.parse(readStorage(cacheKey()));
    } catch {
        return null;
    }
}

// Codes WMO regroupés.
function describe(code) {
    if (code === 0) return ["☀️", "Ensoleillé"];
    if (code <= 2) return ["🌤️", "Peu nuageux"];
    if (code === 3) return ["☁️", "Couvert"];
    if (code <= 48) return ["🌫️", "Brouillard"];
    if (code <= 57) return ["🌦️", "Bruine"];
    if (code <= 67) return ["🌧️", "Pluie"];
    if (code <= 77) return ["🌨️", "Neige"];
    if (code <= 82) return ["🌦️", "Averses"];
    if (code <= 86) return ["🌨️", "Averses de neige"];
    return ["⛈️", "Orage"];
}

function hasDayInRange() {
    const today = Date.now() - (Date.now() % 86400000);
    return getDays().some(day => {
        const t = Date.parse(getDayDate(day));
        return t >= today && t < today + FORECAST_DAYS * 86400000;
    });
}

export async function refreshWeather() {
    const location = getEditionConfig()?.location;
    const id = getEditionId();
    if (!Number.isFinite(location?.lat) || !Number.isFinite(location?.lng) || !hasDayInRange()) return;
    if (Date.now() - (readCache()?.at || 0) < REFRESH_MS) return;
    if (Date.now() - (attempts.get(id) || 0) < RETRY_MS) return;
    attempts.set(id, Date.now());

    const params = new URLSearchParams({
        latitude: location.lat,
        longitude: location.lng,
        daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
        timezone: "auto",
        forecast_days: FORECAST_DAYS
    });
    try {
        const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
        if (!res.ok) return;
        const { daily } = await res.json();
        const days = {};
        daily.time.forEach((date, i) => {
            const code = daily.weather_code[i];
            const max = daily.temperature_2m_max[i];
            const min = daily.temperature_2m_min[i];
            if (code === null || max === null || min === null) return;
            days[date] = {
                code,
                max: Math.round(max),
                min: Math.round(min),
                rain: daily.precipitation_probability_max[i]
            };
        });
        if (getEditionId() !== id) return;
        writeStorage(cacheKey(), JSON.stringify({ at: Date.now(), days }));
        notifyUiUpdate();
    } catch { /* hors ligne : on garde la dernière prévision */ }
}

function forecastFor(dayName) {
    const cache = readCache();
    if (!cache || Date.now() - cache.at > EXPIRE_MS) return null;
    return cache.days?.[getDayDate(dayName)] || null;
}

export function weatherBadgeHtml(dayName) {
    const f = forecastFor(dayName);
    if (!f) return "";
    const [icon, label] = describe(f.code);
    const rain = Number.isFinite(f.rain) ? `, pluie ${f.rain} %` : "";
    return `<span class="weather-badge" title="${label}${rain} (Open-Meteo)">${icon} ${f.max}° / ${f.min}°${Number.isFinite(f.rain) && f.rain >= 20 ? ` 💧${f.rain}%` : ""}</span>`;
}

// Détail affiché dans la fenêtre du festival, avec la source et la date de la prévision.
export function renderWeatherBox() {
    const boxEl = document.getElementById("festival-weather-box");
    if (!boxEl) return;
    const rows = getDays()
        .filter(day => forecastFor(day))
        .map(day => `<li><span>${escapeHtml(day)}</span>${weatherBadgeHtml(day)}</li>`)
        .join("");
    boxEl.classList.toggle("hidden", !rows);
    if (!rows) {
        boxEl.innerHTML = "";
        return;
    }
    const at = new Date(readCache().at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
    boxEl.innerHTML = `
        <div class="section-micro-label">Météo</div>
        <ul class="weather-list">${rows}</ul>
        <p class="weather-source">Prévision du ${at} • <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo.com</a></p>
    `;
}

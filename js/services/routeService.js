import { STORAGE_PREFIX } from "../config/uiConstants.js";
import { readStorage, writeStorage } from "../state/store.js";

const ROUTE_CACHE_KEY = `${STORAGE_PREFIX}:route-cache`;

function loadRouteCache() {
    try {
        const raw = readStorage(ROUTE_CACHE_KEY);
        return raw ? JSON.parse(raw) : {};
    } catch {
        return {};
    }
}

function saveRouteCache(cache) {
    try {
        writeStorage(ROUTE_CACHE_KEY, JSON.stringify(cache));
    } catch { /* stockage plein ou indisponible */ }
}

export async function geocodeAddress(rawQuery) {
    const query = String(rawQuery || "").trim();
    if (!query) return null;

    // 1. API Adresse officielle (France) : rapide, précise, sans clé API
    try {
        const res = await fetch(
            `https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(query)}&limit=1`
        );
        if (res.ok) {
            const data = await res.json();
            const feat = data?.features?.[0];
            if (feat?.geometry?.coordinates?.length >= 2) {
                const [lng, lat] = feat.geometry.coordinates;
                return {
                    address: feat.properties?.label || query,
                    lat: Number(lat),
                    lng: Number(lng)
                };
            }
        }
    } catch { /* repli sur Nominatim */ }

    // 2. Repli Nominatim (OpenStreetMap) pour l'international
    try {
        const res = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`
        );
        if (res.ok) {
            const list = await res.json();
            const item = list?.[0];
            if (item?.lat && item?.lon) {
                return {
                    address: item.display_name || query,
                    lat: Number(item.lat),
                    lng: Number(item.lon)
                };
            }
        }
    } catch { /* hors-ligne */ }

    return null;
}

export async function fetchDrivingRoute(origin, destination) {
    if (
        !origin || !destination ||
        !Number.isFinite(origin.lat) || !Number.isFinite(origin.lng) ||
        !Number.isFinite(destination.lat) || !Number.isFinite(destination.lng)
    ) {
        return null;
    }

    const cacheKey = `${origin.lat.toFixed(4)},${origin.lng.toFixed(4)}->${destination.lat.toFixed(4)},${destination.lng.toFixed(4)}`;
    const cache = loadRouteCache();
    if (cache[cacheKey]) {
        return cache[cacheKey];
    }

    try {
        const url = `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${destination.lng},${destination.lat}?overview=false`;
        const res = await fetch(url);
        if (!res.ok) return null;
        const data = await res.json();
        const route = data?.routes?.[0];
        if (!route || !Number.isFinite(route.distance) || !Number.isFinite(route.duration)) {
            return null;
        }
        const result = {
            distanceKm: Math.round(route.distance / 1000),
            durationMin: Math.max(1, Math.round(route.duration / 60))
        };
        cache[cacheKey] = result;
        saveRouteCache(cache);
        return result;
    } catch {
        return null;
    }
}

export function formatRouteDuration(totalMinutes) {
    if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) return "";
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    if (hours === 0) return `${mins} min`;
    return `${hours}h${String(mins).padStart(2, "0")}`;
}

export function buildGoogleMapsDirectionsUrl(destination) {
    if (!destination) return "";
    const destParam = Number.isFinite(destination.lat) && Number.isFinite(destination.lng)
        ? `${destination.lat},${destination.lng}`
        : (destination.address || "");
    if (!destParam) return "";

    const params = new URLSearchParams({
        api: "1",
        destination: destParam,
        travelmode: "driving"
    });

    return `https://www.google.com/maps/dir/?${params.toString()}`;
}

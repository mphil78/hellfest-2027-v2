import { getBandKey } from "./helpers.js";
import { getDayRolloverHour, getEditionConfig, getDays } from "../state/edition.js";

// Utilitaires horaires pour la grille Clashfinder (avant l'heure de bascule de l'édition = nuit de la veille)
export function parseFestivalTimeToMinutes(timeStr) {
    if (!timeStr || typeof timeStr !== "string") return null;
    const parts = timeStr.split(":");
    if (parts.length !== 2) return null;
    const h = Number(parts[0]);
    const m = Number(parts[1]);
    if (Number.isNaN(h) || Number.isNaN(m)) return null;
    const total = h * 60 + m;
    return h < getDayRolloverHour() ? total + 1440 : total;
}

// `?now=2027-06-17T21:30:00+02:00` permet d'essayer le direct avant le festival.
export function currentTime() {
    const forced = new URLSearchParams(window.location.search).get("now");
    const parsed = forced ? Date.parse(forced.replace(" ", "+")) : NaN;
    return Number.isNaN(parsed) ? Date.now() : parsed;
}

// Date calendaire (AAAA-MM-JJ) d'une journée de l'édition.
export function getDayDate(dayName) {
    const [y, m, d] = (getEditionConfig()?.startDate || "").slice(0, 10).split("-").map(Number);
    const index = getDays().indexOf(dayName);
    if (!y || index < 0) return "";
    return new Date(Date.UTC(y, m - 1, d + index)).toISOString().slice(0, 10);
}

// Instants réels d'un concert : les jours d'une édition se suivent à partir de startDate.
export function getConcertSpan(item) {
    const startDate = getEditionConfig()?.startDate || "";
    const midnight = Date.parse(`${startDate.slice(0, 10)}T00:00:00${startDate.slice(19)}`);
    const dayStart = midnight + getDays().indexOf(item.day) * 86400000;
    const s = parseFestivalTimeToMinutes(item.start);
    const e = parseFestivalTimeToMinutes(item.end);
    return {
        s,
        e,
        startAt: s === null ? NaN : dayStart + s * 60000,
        endAt: e === null ? NaN : dayStart + e * 60000
    };
}

export function formatMinutesLabel(totalMin) {
    const norm = ((totalMin % 1440) + 1440) % 1440;
    const h = Math.floor(norm / 60);
    const m = norm % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

// Clé d'un groupe -> groupes joués en même temps sur une autre scène.
export function getDayConflictBands(dayBands) {
    const conflictsMap = new Map();
    const timed = dayBands
        .map(item => ({
            item,
            bKey: getBandKey(item),
            s: parseFestivalTimeToMinutes(item.start),
            e: parseFestivalTimeToMinutes(item.end)
        }))
        .filter(x => x.s !== null && x.e !== null && !x.item.cancelled);

    for (let i = 0; i < timed.length; i++) {
        for (let j = i + 1; j < timed.length; j++) {
            const a = timed[i];
            const b = timed[j];
            if (a.item.stage === b.item.stage) continue;
            if (a.s < b.e && b.s < a.e) {
                if (!conflictsMap.has(a.bKey)) conflictsMap.set(a.bKey, []);
                if (!conflictsMap.has(b.bKey)) conflictsMap.set(b.bKey, []);
                conflictsMap.get(a.bKey).push(b.item);
                conflictsMap.get(b.bKey).push(a.item);
            }
        }
    }
    return conflictsMap;
}

export function getDayConflicts(dayBands) {
    const entries = [...getDayConflictBands(dayBands)];
    return new Map(entries.map(([key, items]) => [key, items.map((item) => `${item.band} (${item.stage})`)]));
}

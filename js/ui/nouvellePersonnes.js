// Running Order de la nouvelle interface : un filtre sur les groupes où va au moins une des personnes cochées.
// Il se combine à tous les autres et vaut pour toutes les vues, la recherche et l'impression (ui/filters.js).
// Le choix est retenu sur l'appareil ; l'interface actuelle a le sien (state.programmeWho).
import { STORAGE_KEYS } from "../config/uiConstants.js";
import { getLineup } from "../state/edition.js";
import { state, writeStorage } from "../state/store.js";
import { getBandKey, getUserDocId } from "../utils/helpers.js";
import { getConcertSpan } from "../utils/time.js";
import { GAP_MIN } from "./programme.js";

export const ME = "@moi"; // jamais l'identifiant d'un membre

const recordOf = (id) => state.allUsersData[id === ME ? state.currentUser && getUserDocId(state.currentUser) : id];
export const picksOf = (id, bands) => bands.filter((b) => recordOf(id)?.runningOrder?.[getBandKey(b)]);

// Les amis qui ont au moins un groupe de cette édition dans leur Running Order.
export function getFriends() {
    const mine = recordOf(ME);
    return Object.entries(state.allUsersData)
        .filter(([id, user]) => user !== mine && picksOf(id, getLineup()).length)
        .map(([id, user]) => ({ id, nickname: user.nickname || id }))
        .sort((a, b) => a.nickname.localeCompare(b.nickname, "fr"));
}

// Les personnes cochées qui existent dans cette édition, moi d'abord ; toujours au moins une.
export function getChosen(friends = getFriends()) {
    const chosen = [{ id: ME, nickname: "Moi" }, ...friends].filter(({ id }) => state.roPeople.has(id));
    return chosen.length ? chosen : [{ id: ME, nickname: "Moi" }];
}

export const isRoOn = () => state.uiMode === "nouvelle" && state.roOn;
// Les identifiants à filtrer ; aucun si Running Order est éteint.
export const shownPeople = () => isRoOn() ? getChosen().map(({ id }) => id) : [];

export function setRo(on) {
    state.roOn = on;
    writeStorage(STORAGE_KEYS.nextRo, on ? "1" : "0");
}

// Les amis absents de cette édition restent retenus pour les autres.
function choose(ids) {
    const known = new Set([ME, ...getFriends().map(({ id }) => id)]);
    state.roPeople = new Set([...[...state.roPeople].filter((id) => !known.has(id)), ...ids]);
    writeStorage(STORAGE_KEYS.nextPeople, JSON.stringify([...state.roPeople]));
}

export function togglePerson(id) {
    const ids = getChosen().map((p) => p.id);
    if (!ids.includes(id)) choose([...ids, id]);
    else if (ids.length > 1) choose(ids.filter((other) => other !== id)); // la dernière reste cochée
}

export function toggleAllFriends() {
    const friends = getFriends();
    const ids = getChosen(friends).map((p) => p.id);
    const all = friends.every(({ id }) => ids.includes(id));
    const me = ids.includes(ME) || all ? [ME] : [];
    choose(all ? me : [...me, ...friends.map(({ id }) => id)]);
}

// Les trous d'une personne dans une journée, d'après tout son programme : les autres filtres n'en créent pas.
export function holesOf(id, day) {
    const holes = [];
    let last = null;
    picksOf(id, getLineup().filter((b) => b.day === day && !b.cancelled))
        .map(getConcertSpan)
        .filter(({ s, e }) => s !== null && e !== null)
        .sort((a, b) => a.s - b.s)
        .forEach((span) => {
            if (last && span.s - last.e >= GAP_MIN) holes.push({ s: last.e, e: span.s, endAt: span.startAt });
            if (!last || span.e > last.e) last = span;
        });
    return holes;
}

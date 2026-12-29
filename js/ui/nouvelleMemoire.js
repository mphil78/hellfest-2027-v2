// Filtres de la nouvelle interface retenus d'une fois sur l'autre : sur l'appareil, un choix par édition,
// effacés à la déconnexion (clearMember). La recherche n'est pas retenue. L'interface actuelle n'y touche pas.
import { HEART_COLORS, RO_FILTERS_LIST, STORAGE_KEYS } from "../config/uiConstants.js";
import { getDays, getEditionId, getLineup, getStageOrder } from "../state/edition.js";
import { state, readStorage, removeStorage, writeStorage } from "../state/store.js";
import { listStyleFamilies } from "../utils/styles.js";
import { clearGroupFilters, countActiveFilters } from "./filters.js";

let current = null; // édition dont les filtres sont affichés
let written = ""; // ce qui est retenu pour elle

function read(key) {
    try {
        return JSON.parse(readStorage(key)) || {};
    } catch {
        return {}; // valeur illisible : comme si rien n'était retenu
    }
}

// Avant la version 131, Running Order et ses personnes valaient pour toutes les éditions.
function takeOldRo() {
    const people = read(STORAGE_KEYS.nextPeople);
    const old = { ro: readStorage(STORAGE_KEYS.nextRo) === "1", people };
    removeStorage(STORAGE_KEYS.nextRo);
    removeStorage(STORAGE_KEYS.nextPeople);
    return old;
}

// Avant le premier affichage d'une édition. Vrai si l'édition a changé.
export function restoreFilters() {
    const id = getEditionId();
    if (!id || id === current) return false;
    current = id;
    written = readStorage(STORAGE_KEYS.nextFilters(id)) || "";
    const old = takeOldRo();
    const saved = written ? read(STORAGE_KEYS.nextFilters(id)) : old;
    // Un jour, une scène ou un style qui n'existe plus est oublié.
    const pick = (values, known) => new Set(Array.isArray(values) ? values.filter((value) => known.includes(value)) : []);
    clearGroupFilters();
    state.selectedDays = pick(saved.days, getDays());
    state.selectedStages = pick(saved.stages, getStageOrder());
    state.selectedStyles = pick(saved.styles, listStyleFamilies(getLineup()).map((family) => family.id));
    state.roFilters = pick(saved.groups, RO_FILTERS_LIST.map((filter) => filter.id).filter((filter) => filter !== "my-ro"));
    state.ratingFilters = pick(saved.stars, [1, 2, 3, 4, 5]);
    state.heartFilters = pick(saved.hearts, HEART_COLORS);
    state.showHiddenOnly = saved.hidden === true;
    state.showTrashInline = saved.trash === true;
    state.roOn = saved.ro === true;
    // Les membres arrivent après : ceux qui n'existent plus sont ignorés à l'affichage (getChosen).
    state.roPeople = new Set(Array.isArray(saved.people) ? saved.people.filter((person) => typeof person === "string") : []);
    return true;
}

// Retour dans la nouvelle interface : les filtres choisis dans l'autre passent avant ceux qui étaient retenus.
export function keepFiltersInUse() {
    if (!countActiveFilters() || current === getEditionId()) return;
    current = getEditionId();
    written = null; // à écrire dans tous les cas
}

// Après chaque affichage : rien n'est écrit si rien n'a changé.
export function saveFilters() {
    if (!state.currentUser) return;
    const { selectedDays, selectedStages, selectedStyles, roFilters, ratingFilters, heartFilters, roPeople } = state;
    const lists = { days: selectedDays, stages: selectedStages, styles: selectedStyles, groups: roFilters, stars: ratingFilters, hearts: heartFilters, people: roPeople };
    const filters = Object.fromEntries(Object.entries(lists).filter(([, set]) => set.size).map(([name, set]) => [name, [...set]]));
    if (state.showHiddenOnly) filters.hidden = true;
    if (state.showTrashInline) filters.trash = true;
    if (state.roOn) filters.ro = true;
    const text = Object.keys(filters).length ? JSON.stringify(filters) : "";
    if (text === written) return;
    written = text;
    if (text) writeStorage(STORAGE_KEYS.nextFilters(current), text);
    else removeStorage(STORAGE_KEYS.nextFilters(current));
}

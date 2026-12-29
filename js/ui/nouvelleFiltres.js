// Filtres de la nouvelle interface : une liste de lignes simples, dans une fenêtre
// ou, si l'écran est assez large, dans une colonne toujours visible.
// Les règles de filtrage sont celles de l'interface actuelle (ui/filters.js).
import { HEART_COLORS, HEART_STAMPS, RO_FILTERS_LIST } from "../config/uiConstants.js";
import { getDays, getLineup, getStage, getStageOrder } from "../state/edition.js";
import { state, notifyUiUpdate } from "../state/store.js";
import { escapeHtml, getBandKey, getUserDocId } from "../utils/helpers.js";
import { listStyleFamilies } from "../utils/styles.js";
import {
    clearGroupFilters,
    countActiveFilters,
    resetAllFilters,
    toggleAllHearts,
    toggleAllRatings,
    toggleHeartFilter,
    toggleInSet,
    toggleRatingFilter,
    toggleRoFilter
} from "./filters.js";

const byId = (id) => document.getElementById(id);
const opened = { jours: true, groupes: true, scenes: false, styles: false }; // à chaque chargement
let opener = null;
// Largeur à partir de laquelle la colonne remplace la fenêtre (règle du même nom dans css/nouvelle.css).
const sideColumn = window.matchMedia("(min-width: 1180px)");

const svg = (path, attrs) => `<svg viewBox="0 0 24 24" aria-hidden="true" ${attrs}><path d="${path}"></path></svg>`;
export const TICK = svg("M4 12l6 6L20 6", `class="nx-tick" fill="none" stroke="currentColor" stroke-width="3.4"`);
export const CHEVRON = svg("M5 9l7 7 7-7", `class="nx-chevron" fill="none" stroke="currentColor" stroke-width="2.8"`);
const STAR = svg("M12 2.5l2.9 6.2 6.8.8-5 4.6 1.3 6.7L12 17.4l-6 3.4 1.3-6.7-5-4.6 6.8-.8z", `width="26" height="26" fill="currentColor"`);
const heart = (on) => svg("M12 20S3.5 14.5 3.5 8.8A4.5 4.5 0 0112 6.8a4.5 4.5 0 018.5 2C20.5 14.5 12 20 12 20z", `width="26" height="26" fill="${on ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2.4"`);
const RESET = svg("M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8m0-5v5h5", `width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2"`);

// La place de la coche est toujours réservée : rien ne bouge quand on choisit.
function lineHtml({ action, value = "", label, on, count = "", before = "", ariaLabel = "" }) {
    return `<button type="button" class="nx-line ${on ? "is-on" : ""}" data-nx="${action}" data-value="${escapeHtml(value)}" aria-pressed="${on}"${ariaLabel ? ` aria-label="${escapeHtml(ariaLabel)}"` : ""}>${before}<span class="nx-line-label">${escapeHtml(label)}</span>${count === "" ? "" : `<span class="nx-line-count">${count}</span>`}${TICK}</button>`;
}

const resetHtml = (section, label, active) => active
    ? `<button type="button" class="nx-section-reset" data-nx="f-reset" data-value="${section}" aria-label="Réinitialiser : ${label}" title="Réinitialiser : ${label}">${RESET}</button>`
    : "";

// Ce que filtre une partie, dit à côté de son titre : le nom s'il n'y en a qu'un, sinon le nombre.
function summary(id, labels, none) {
    if (labels.length < 2) return labels[0] || none;
    return `${labels.length} ${{ jours: "jours", scenes: "choisies" }[id] || "choisis"}`;
}

function foldHtml(id, title, chosen, none, body) {
    const open = opened[id];
    return `
        <section class="nx-fold ${open ? "is-expanded" : ""} ${chosen.length ? "has-choice" : ""}">
            <div class="nx-fold-head">
                <button type="button" class="nx-fold-btn" data-nx="f-fold" data-value="${id}" aria-expanded="${open}">
                    <span class="nx-section-title">${title}</span>
                    <span class="nx-fold-summary">${escapeHtml(summary(id, chosen, none))}</span>
                    ${CHEVRON}
                </button>
                ${resetHtml(id, title, chosen.length > 0)}
            </div>
            ${open ? `<div class="nx-fold-body">${body}</div>` : ""}
        </section>`;
}

function bodyHtml() {
    const me = state.currentUser ? state.allUsersData[getUserDocId(state.currentUser)] : null;
    const count = (field) => getLineup().filter((b) => me?.[field]?.[getBandKey(b)]).length;
    const hiddenTotal = count("hiddenBands");

    const shortDay = (day) => {
        const [name, number] = day.split(" ");
        return `${name.slice(0, 3)} ${number || ""}`.trim();
    };
    const days = getDays().map((day) => lineHtml({ action: "f-day", value: day, label: shortDay(day), ariaLabel: day, on: state.selectedDays.has(day) })).join("");

    const roLabel = (label) => label.replace(/^[^\p{L}]+/u, ""); // sans l'emoji de l'interface actuelle
    const groups = RO_FILTERS_LIST.map(({ id, label }) => lineHtml({
        action: "f-ro",
        value: id,
        label: roLabel(label),
        count: id === "my-ro" ? count("runningOrder") : "",
        on: state.roFilters.has(id)
    })).join("") + lineHtml({ action: "f-hidden", label: "Masqués", count: hiddenTotal, on: state.showHiddenOnly });

    const stars = [1, 2, 3, 4, 5].map((n) => {
        const on = state.ratingFilters.has(n);
        return `<button type="button" class="nx-star ${on ? "is-on" : ""}" data-nx="f-star" data-value="${n}" aria-pressed="${on}" aria-label="${n} étoile${n > 1 ? "s" : ""}">${STAR}</button>`;
    }).join("");
    const hearts = HEART_COLORS.map((color) => {
        const on = state.heartFilters.has(color);
        const label = escapeHtml(HEART_STAMPS[color].label);
        return `<button type="button" class="nx-stamp nx-heart--${color}" data-nx="f-heart" data-value="${color}" aria-pressed="${on}" aria-label="${label}" title="${label}">${heart(on)}</button>`;
    }).join("");
    const picks = (label, buttons, action, all) => `<div class="nx-line nx-line--picks" role="group" aria-label="${label}"><span class="nx-line-label">${label}</span>${buttons}<button type="button" class="nx-text-btn" data-nx="${action}">${all}</button></div>`;

    const stages = getStageOrder().map((stage) => lineHtml({
        action: "f-stage",
        value: stage,
        label: stage,
        on: state.selectedStages.has(stage),
        before: `<span class="nx-square ${getStage(stage).theme}"></span>`
    })).join("");

    // Les plus fournis d'abord, « Autres » en dernier.
    const families = listStyleFamilies(getLineup()).sort((a, b) => (a.id === "other") - (b.id === "other") || b.count - a.count);
    const styles = families.map((f) => lineHtml({ action: "f-style", value: f.id, label: f.label, count: f.count, on: state.selectedStyles.has(f.id) })).join("");

    const chosenGroups = [
        ...RO_FILTERS_LIST.filter(({ id }) => state.roFilters.has(id)).map(({ label }) => roLabel(label)),
        ...(state.showHiddenOnly ? ["Masqués"] : []),
        ...[1, 2, 3, 4, 5].filter((n) => state.ratingFilters.has(n)).map((n) => `${n} étoile${n > 1 ? "s" : ""}`),
        ...HEART_COLORS.filter((color) => state.heartFilters.has(color)).map((color) => HEART_STAMPS[color].label),
        ...(state.showTrashInline ? ["Avec les masqués"] : [])
    ];

    return `
        ${foldHtml("jours", "Jours", getDays().filter((day) => state.selectedDays.has(day)).map(shortDay), "Tous", `<div class="nx-lines-2">${days}</div>`)}
        ${foldHtml("groupes", "Mes groupes", chosenGroups, "Tous", `
            ${groups}
            ${picks("Notes", stars, "f-stars", state.ratingFilters.size ? "Aucune" : "Toutes")}
            ${picks("Tampons", hearts, "f-hearts", state.heartFilters.size ? "Aucun" : "Tous")}
            <button type="button" class="nx-line" role="switch" aria-checked="${state.showTrashInline}" data-nx="f-trash" ${!hiddenTotal || state.showHiddenOnly ? "disabled" : ""}><span class="nx-line-label">Inclure les masqués</span><span class="nx-toggle"></span></button>`)}
        ${foldHtml("scenes", "Scènes", getStageOrder().filter((s) => state.selectedStages.has(s)), "Toutes", `<div class="nx-lines-2 nx-lines-stages">${stages}</div>`)}
        ${foldHtml("styles", "Styles", families.filter((f) => state.selectedStyles.has(f.id)).map((f) => f.label), "Tous", styles)}`;
}

export const isFiltersOpen = () => Boolean(opener);

export function renderFilters(applyLabel) {
    if (applyLabel) byId("nx-filters-apply").textContent = applyLabel;
    const nothing = countActiveFilters() === 0 && !state.searchQuery.trim();
    if (sideColumn.matches) {
        byId("nx-side-body").innerHTML = bodyHtml();
        byId("nx-side-reset").disabled = nothing;
    }
    if (!isFiltersOpen()) return;
    const body = byId("nx-filters-body");
    const { scrollTop } = body;
    body.innerHTML = bodyHtml();
    body.scrollTop = scrollTop;
    byId("nx-filters-reset").disabled = nothing;
}

export function openFilters() {
    opener = document.activeElement || document.body;
    renderFilters();
    byId("nx-filters-body").scrollTop = 0;
    byId("nx-filters").classList.remove("hidden");
    document.body.classList.add("body-lock");
    byId("nx-filters-close").focus({ preventScroll: true });
}

export function closeFilters() {
    if (!isFiltersOpen()) return;
    byId("nx-filters").classList.add("hidden");
    document.body.classList.remove("body-lock");
    opener.focus?.({ preventScroll: true });
    opener = null;
}

sideColumn.addEventListener("change", () => {
    if (sideColumn.matches) closeFilters();
    renderFilters();
});

const SECTION_RESETS = {
    jours: () => state.selectedDays.clear(),
    groupes: clearGroupFilters,
    scenes: () => state.selectedStages.clear(),
    styles: () => state.selectedStyles.clear()
};

const update = (change) => ({ value }) => {
    change(value);
    notifyUiUpdate();
};

// Ajoutées aux actions de ui/nouvelle.js (attribut data-nx).
export const FILTER_ACTIONS = {
    filters: openFilters,
    "close-filters": closeFilters,
    reset: resetAllFilters,
    "f-fold": ({ value }, btn) => {
        const body = btn.closest("#nx-side-body, #nx-filters-body");
        opened[value] = !opened[value];
        renderFilters();
        body.querySelector(`.nx-fold-btn[data-value="${value}"]`).focus({ preventScroll: true });
    },
    "f-reset": update((section) => SECTION_RESETS[section]()),
    "f-day": update((day) => toggleInSet(state.selectedDays, day)),
    "f-stage": update((stage) => toggleInSet(state.selectedStages, stage)),
    "f-style": update((id) => toggleInSet(state.selectedStyles, id)),
    "f-ro": ({ value }) => toggleRoFilter(value),
    "f-star": ({ value }) => toggleRatingFilter(Number(value)),
    "f-stars": toggleAllRatings,
    "f-heart": ({ value }) => toggleHeartFilter(value),
    "f-hearts": toggleAllHearts,
    "f-hidden": update(() => { state.showHiddenOnly = !state.showHiddenOnly; }),
    "f-trash": update(() => { state.showTrashInline = !state.showTrashInline; })
};

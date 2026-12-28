// Vue « Mon programme » : un Running Order (le mien, celui d'un membre ou de toute la bande)
// dans l'ordre des horaires, et le direct pendant le festival.
import { getLineup, getDays, getStage, getStageOrder } from "../state/edition.js";
import { state, notifyUiUpdate } from "../state/store.js";
import { handleKeepOnly } from "../services/userActions.js";
import { weatherBadgeHtml } from "../services/weather.js";
import { BOLT, escapeHtml, getBandKey, getUserDocId } from "../utils/helpers.js";
import { getConcertSpan, currentTime } from "../utils/time.js";

const GAP_MIN = 30; // en dessous, on ne signale pas de trou

// Couleurs des membres, lisibles sur fond sombre.
const MEMBER_COLORS = [
    "#f87171", "#fb923c", "#fbbf24", "#a3e635", "#34d399", "#22d3ee",
    "#60a5fa", "#a78bfa", "#e879f9", "#fb7185", "#d6d3d1", "#2dd4bf"
];

const withTimes = items => items.map(item => ({ item, key: getBandKey(item), ...getConcertSpan(item) }));

// Couleur tirée du pseudo ; en cas de collision, la suivante libre.
function memberColors() {
    const colors = new Map();
    const taken = new Set();
    Object.keys(state.allUsersData).sort().forEach(docId => {
        let index = [...docId].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 0) % MEMBER_COLORS.length;
        for (let i = 0; i < MEMBER_COLORS.length && taken.has(index); i++) index = (index + 1) % MEMBER_COLORS.length;
        taken.add(index);
        colors.set(docId, MEMBER_COLORS[index]);
    });
    return colors;
}

function byDayThenTime(a, b) {
    return getDays().indexOf(a.item.day) - getDays().indexOf(b.item.day) || (a.s ?? 0) - (b.s ?? 0);
}

function context() {
    const myDocId = state.currentUser ? getUserDocId(state.currentUser) : null;
    const me = myDocId ? state.allUsersData[myDocId] : null;
    const colors = memberColors();
    const all = withTimes(getLineup());
    const picks = user => all.filter(c => user?.runningOrder?.[c.key]).sort(byDayThenTime);
    // Membres qui ont au moins un groupe de cette édition dans leur Running Order.
    const members = Object.entries(state.allUsersData)
        .filter(([docId, u]) => docId !== myDocId && picks(u).length)
        .map(([docId, u]) => ({ docId, nickname: u.nickname || docId, user: u }))
        .sort((a, b) => a.nickname.localeCompare(b.nickname, "fr"));
    const who = state.programmeWho === "all" || members.some(m => m.docId === state.programmeWho)
        ? state.programmeWho
        : "me";
    const fans = (key, except) => Object.entries(state.allUsersData)
        .filter(([docId, u]) => docId !== except && u.runningOrder?.[key])
        .map(([docId, u]) => ({ nickname: docId === myDocId ? "Moi" : u.nickname || docId, color: colors.get(docId) }));
    return { myDocId, me, all, mine: picks(me), picks, members, who, colors, fans };
}

function formatDelay(ms) {
    const total = Math.max(1, Math.round(ms / 60000));
    if (total < 60) return `${total} min`;
    if (total < 24 * 60) return `${Math.floor(total / 60)} h ${String(total % 60).padStart(2, "0")}`;
    return `${Math.round(total / 1440)} j`;
}

const crewHtml = crew => crew.length
    ? `<span class="programme-crew">${crew.map(m => `<span class="member-chip" style="--member-color:${m.color}">${escapeHtml(m.nickname)}</span>`).join("")}</span>`
    : "";

function rowHtml(concert, { me, fans, myDocId }, { extra = "", mark = "", note = "", classes = "", endAt = "", except = myDocId } = {}) {
    const { item, key } = concert;
    const cfg = getStage(item.stage);
    const notes = [item.cancelled ? "Annulé" : "", note].filter(Boolean).join(" • ");
    return `
        <li class="programme-item ${cfg.theme} ${me?.runningOrder?.[key] ? "is-mine" : ""} ${item.cancelled ? "is-cancelled" : ""} ${classes}"${endAt ? ` data-end-at="${endAt}"` : ""}>
            <button type="button" class="programme-row" data-programme-band="${key}">
                <span class="programme-time">${escapeHtml(item.start || "?")}<small>${escapeHtml(item.end || "")}</small></span>
                <span class="programme-main">
                    <span class="programme-band">${escapeHtml(item.band)}</span>
                    <span class="programme-meta"><span class="stage-dot"></span>${escapeHtml(item.stage)}${notes ? ` • ${escapeHtml(notes)}` : ""}</span>
                    ${crewHtml(fans(key, except))}
                </span>${mark}
            </button>
            ${extra}
        </li>
    `;
}

function liveHtml(ctx) {
    const { me, all, mine } = ctx;
    const now = currentTime();
    const timed = all.filter(c => !c.item.cancelled && !Number.isNaN(c.startAt) && !Number.isNaN(c.endAt));
    if (!timed.length) return "";
    const first = Math.min(...timed.map(c => c.startAt));
    const last = Math.max(...timed.map(c => c.endAt));
    if (now < first - 6 * 3600000 || now >= last) return "";

    const visible = timed.filter(c => !me?.hiddenBands?.[c.key]);
    const order = getStageOrder();
    const byStage = (a, b) => order.indexOf(a.item.stage) - order.indexOf(b.item.stage);
    const playing = visible.filter(c => c.startAt <= now && now < c.endAt).sort(byStage);
    const upcoming = order
        .map(stage => visible
            .filter(c => c.item.stage === stage && c.startAt > now && c.startAt - now <= 3 * 3600000)
            .sort((a, b) => a.startAt - b.startAt)[0])
        .filter(Boolean)
        .sort((a, b) => a.startAt - b.startAt);

    const active = mine.filter(c => !c.item.cancelled);
    const current = active.filter(c => c.startAt <= now && now < c.endAt);
    const next = active.filter(c => c.startAt > now).sort((a, b) => a.startAt - b.startAt)[0];
    const myRows = [
        ...current.map(c => rowHtml(c, ctx, { note: `en cours, encore ${formatDelay(c.endAt - now)}` })),
        ...(next ? [rowHtml(next, ctx, { note: `dans ${formatDelay(next.startAt - now)}` })] : [])
    ].join("");

    const block = (title, rows) => rows
        ? `<h3 class="programme-subtitle">${title}</h3><ul class="programme-list">${rows}</ul>`
        : "";

    const blocks = [
        block("Mes concerts", myRows),
        block("Sur scène", playing.map(c => rowHtml(c, ctx, { note: `jusqu'à ${c.item.end}` })).join("")),
        block("Ensuite", upcoming.map(c => rowHtml(c, ctx, { note: `dans ${formatDelay(c.startAt - now)}` })).join(""))
    ].join("");
    if (!blocks) return "";

    return `<h2 class="font-metal day-section-title"><span class="day-section-accent"></span>En ce moment</h2>${blocks}`;
}

// Nouvelle interface : l'éclair seul dans la carte et un bouton court à droite, sans ligne en plus.
function compactClash({ item, key }, clashes, canKeep) {
    const names = clashes.map(c => c.item.band).join(", ");
    const label = escapeHtml(`En même temps que ${names}`);
    return {
        mark: `<span class="programme-bolt" title="${label}">${BOLT}<span class="nx-sr">${label}</span></span>`,
        extra: canKeep
            ? `<button type="button" class="programme-keep-btn" data-keep-band="${key}" data-drop-bands="${clashes.map(c => c.key).join(" ")}" aria-label="${escapeHtml(`Garder ${item.band} et retirer ${names}`)}"><span>Garder</span></button>`
            : ""
    };
}

// Trous et clashs n'ont de sens que pour le programme d'une personne.
function dayHtml(dayName, concerts, ctx) {
    const now = currentTime();
    const onePerson = ctx.who !== "all";
    const except = ctx.who === "me" ? ctx.myDocId : ctx.who === "all" ? null : ctx.who;
    let busyUntil = null;
    const rows = concerts.map(concert => {
        const playable = !concert.item.cancelled;
        const clashes = onePerson && playable
            ? concerts.filter(o => o !== concert && !o.item.cancelled && o.s < concert.e && concert.s < o.e)
            : [];
        let gap = "";
        if (onePerson && playable) {
            if (busyUntil !== null && concert.s - busyUntil >= GAP_MIN) {
                gap = `<li class="programme-gap">Trou de ${formatDelay((concert.s - busyUntil) * 60000)}</li>`;
            }
            if (concert.e !== null) busyUntil = Math.max(busyUntil ?? 0, concert.e);
        }

        const compact = clashes.length && state.uiMode === "nouvelle" ? compactClash(concert, clashes, ctx.who === "me") : null;
        const extra = compact ? compact.extra : clashes.length
            ? `<div class="programme-clash">
                <span>⚡ En même temps que ${escapeHtml(clashes.map(c => c.item.band).join(", "))}</span>
                ${ctx.who === "me" ? `<button type="button" class="programme-keep-btn" data-keep-band="${concert.key}" data-drop-bands="${clashes.map(c => c.key).join(" ")}">Garder celui-ci</button>` : ""}
            </div>`
            : "";
        const classes = `${clashes.length ? "has-clash" : ""} ${compact?.extra ? "has-keep" : ""} ${concert.endAt <= now ? "is-past" : ""}`;
        return gap + rowHtml(concert, ctx, { extra, mark: compact?.mark, classes, endAt: concert.endAt, except });
    }).join("");

    return `
        <section class="programme-day" data-day="${escapeHtml(dayName)}">
            <div class="day-section-header">
                <h2 class="font-metal day-section-title"><span class="day-section-accent"></span>${escapeHtml(dayName)}</h2>
                ${weatherBadgeHtml(dayName)}
                <span class="day-section-count">${concerts.length} concert${concerts.length > 1 ? "s" : ""}</span>
            </div>
            <ul class="programme-list">${rows}</ul>
        </section>
    `;
}

function whoHtml({ members, who, colors, myDocId }) {
    if (!members.length) return "";
    const chip = (value, label, color) => `
        <button type="button" class="programme-who-btn ${who === value ? "is-active" : ""}" aria-pressed="${who === value}" data-who="${escapeHtml(value)}"${color ? ` style="--member-color:${color}"` : ""}>${escapeHtml(label)}</button>`;
    return `
        <div class="programme-who" role="group" aria-label="Choisir le programme affiché">
            ${chip("me", "Moi", colors.get(myDocId))}
            ${chip("all", "Toute la bande")}
            ${members.map(m => chip(m.docId, m.nickname, colors.get(m.docId))).join("")}
        </div>
    `;
}

function emptyMessage(who) {
    if (state.selectedDays.size) return "Aucun concert pour ces jours.";
    if (who === "me") return `Ton programme est vide : ajoute des groupes avec ${state.uiMode === "nouvelle" ? "le bouton +" : "« + RO »"}.`;
    return "Aucun concert à afficher.";
}

function bindRows(rootEl, onOpenBand) {
    rootEl.querySelectorAll("[data-programme-band]").forEach(btn => {
        btn.addEventListener("click", () => onOpenBand(btn.getAttribute("data-programme-band")));
    });
}

// Seul le jour filtre cette vue. Renvoie le nombre de concerts affichés.
export function renderProgramme(containerEl, { onOpenBand }) {
    const ctx = context();
    let picks = ctx.mine;
    if (ctx.who === "all") {
        picks = ctx.all
            .filter(c => Object.values(state.allUsersData).some(u => u.runningOrder?.[c.key]))
            .sort(byDayThenTime);
    } else if (ctx.who !== "me") {
        picks = ctx.picks(state.allUsersData[ctx.who]);
    }
    const shown = picks.filter(c => state.selectedDays.size === 0 || state.selectedDays.has(c.item.day));
    const daysHtml = getDays().map(day => {
        const concerts = shown.filter(c => c.item.day === day);
        return concerts.length ? dayHtml(day, concerts, ctx) : "";
    }).join("");

    containerEl.innerHTML = `
        <div class="programme">
            <div id="programme-live" class="programme-live">${liveHtml(ctx)}</div>
            ${whoHtml(ctx)}
            ${daysHtml || `<p class="programme-empty">${emptyMessage(ctx.who)}</p>`}
        </div>
    `;

    bindRows(containerEl, onOpenBand);
    containerEl.querySelectorAll("[data-who]").forEach(btn => {
        btn.addEventListener("click", () => {
            state.programmeWho = btn.getAttribute("data-who");
            notifyUiUpdate();
        });
    });
    containerEl.querySelectorAll("[data-keep-band]").forEach(btn => {
        btn.addEventListener("click", () => {
            handleKeepOnly(btn.getAttribute("data-keep-band"), btn.getAttribute("data-drop-bands").split(" "));
        });
    });
    return shown.length;
}

// Rafraîchit le direct et grise les concerts finis, sans reconstruire le reste de la vue.
export function refreshProgrammeLive({ onOpenBand }) {
    const liveEl = document.getElementById("programme-live");
    if (!liveEl) return;
    liveEl.innerHTML = liveHtml(context());
    bindRows(liveEl, onOpenBand);
    const now = currentTime();
    document.querySelectorAll(".programme-item[data-end-at]").forEach(row => {
        row.classList.toggle("is-past", Number(row.dataset.endAt) <= now);
    });
}

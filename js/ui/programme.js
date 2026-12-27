// Vue « Mon programme » : mon Running Order dans l'ordre des horaires, et le direct pendant le festival.
import { getEditionConfig, getLineup, getDays, getStage, getStageOrder } from "../state/edition.js";
import { state } from "../state/store.js";
import { handleKeepOnly } from "../services/userActions.js";
import { escapeHtml, getBandKey, getUserDocId } from "../utils/helpers.js";
import { getConcertSpan } from "../utils/time.js";

const GAP_MIN = 30; // en dessous, on ne signale pas de trou

// `?now=2027-06-17T21:30:00+02:00` permet d'essayer le direct avant le festival.
function currentTime() {
    const forced = new URLSearchParams(window.location.search).get("now");
    const parsed = forced ? Date.parse(forced.replace(" ", "+")) : NaN;
    return Number.isNaN(parsed) ? Date.now() : parsed;
}

const withTimes = items => items.map(item => ({ item, key: getBandKey(item), ...getConcertSpan(item) }));

function context() {
    const myDocId = state.currentUser ? getUserDocId(state.currentUser) : null;
    const me = myDocId ? state.allUsersData[myDocId] : null;
    const others = Object.entries(state.allUsersData).filter(([docId]) => docId !== myDocId);
    const fans = key => others.filter(([, u]) => u.runningOrder?.[key]).map(([, u]) => u.nickname);
    const all = withTimes(getLineup());
    const mine = all
        .filter(c => me?.runningOrder?.[c.key])
        .sort((a, b) => getDays().indexOf(a.item.day) - getDays().indexOf(b.item.day) || (a.s ?? 0) - (b.s ?? 0));
    return { me, all, mine, fans };
}

function formatDelay(ms) {
    const total = Math.max(1, Math.round(ms / 60000));
    if (total < 60) return `${total} min`;
    if (total < 24 * 60) return `${Math.floor(total / 60)} h ${String(total % 60).padStart(2, "0")}`;
    return `${Math.round(total / 1440)} j`;
}

function rowHtml(concert, { fans, me, extra = "", note = "", classes = "", endAt = "" }) {
    const { item, key } = concert;
    const cfg = getStage(item.stage);
    const crew = fans(key);
    return `
        <li class="programme-item ${cfg.theme} ${me?.runningOrder?.[key] ? "is-mine" : ""} ${classes}"${endAt ? ` data-end-at="${endAt}"` : ""}>
            <button type="button" class="programme-row" data-programme-band="${key}">
                <span class="programme-time">${escapeHtml(item.start || "?")}<small>${escapeHtml(item.end || "")}</small></span>
                <span class="programme-main">
                    <span class="programme-band">${escapeHtml(item.band)}</span>
                    <span class="programme-meta"><span class="stage-dot"></span>${escapeHtml(item.stage)}${note ? ` • ${escapeHtml(note)}` : ""}</span>
                    ${crew.length ? `<span class="programme-crew">👥 ${escapeHtml(crew.join(", "))}</span>` : ""}
                </span>
            </button>
            ${extra}
        </li>
    `;
}

function liveHtml({ me, all, mine, fans }) {
    const now = currentTime();
    const timed = all.filter(c => !Number.isNaN(c.startAt) && !Number.isNaN(c.endAt));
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

    const current = mine.filter(c => c.startAt <= now && now < c.endAt);
    const next = mine.filter(c => c.startAt > now).sort((a, b) => a.startAt - b.startAt)[0];
    const myRows = [
        ...current.map(c => rowHtml(c, { fans, me, note: `en cours, encore ${formatDelay(c.endAt - now)}` })),
        ...(next ? [rowHtml(next, { fans, me, note: `dans ${formatDelay(next.startAt - now)}` })] : [])
    ].join("");

    const block = (title, rows) => rows
        ? `<h3 class="programme-subtitle">${title}</h3><ul class="programme-list">${rows}</ul>`
        : "";

    const blocks = [
        block("Mes concerts", myRows),
        block("Sur scène", playing.map(c => rowHtml(c, { fans, me, note: `jusqu'à ${c.item.end}` })).join("")),
        block("Ensuite", upcoming.map(c => rowHtml(c, { fans, me, note: `dans ${formatDelay(c.startAt - now)}` })).join(""))
    ].join("");
    if (!blocks) return "";

    return `<h2 class="font-metal day-section-title"><span class="day-section-accent"></span>En ce moment</h2>${blocks}`;
}

function dayHtml(dayName, concerts, ctx) {
    const now = currentTime();
    let busyUntil = null;
    const rows = concerts.map(concert => {
        const clashes = concerts.filter(o => o !== concert && o.s < concert.e && concert.s < o.e);
        let gap = "";
        if (busyUntil !== null && concert.s - busyUntil >= GAP_MIN) {
            gap = `<li class="programme-gap">Trou de ${formatDelay((concert.s - busyUntil) * 60000)}</li>`;
        }
        if (concert.e !== null) busyUntil = Math.max(busyUntil ?? 0, concert.e);

        const extra = clashes.length
            ? `<div class="programme-clash">
                <span>⚡ En même temps que ${escapeHtml(clashes.map(c => c.item.band).join(", "))}</span>
                <button type="button" class="programme-keep-btn" data-keep-band="${concert.key}" data-drop-bands="${clashes.map(c => c.key).join(" ")}">Garder celui-ci</button>
            </div>`
            : "";
        const classes = `${clashes.length ? "has-clash" : ""} ${concert.endAt <= now ? "is-past" : ""}`;
        return gap + rowHtml(concert, { ...ctx, extra, classes, endAt: concert.endAt });
    }).join("");

    return `
        <section class="programme-day">
            <div class="day-section-header">
                <h2 class="font-metal day-section-title"><span class="day-section-accent"></span>${escapeHtml(dayName)}</h2>
                <span class="day-section-count">${concerts.length} concert${concerts.length > 1 ? "s" : ""}</span>
            </div>
            <ul class="programme-list">${rows}</ul>
        </section>
    `;
}

function bindRows(rootEl, onOpenBand) {
    rootEl.querySelectorAll("[data-programme-band]").forEach(btn => {
        btn.addEventListener("click", () => onOpenBand(btn.getAttribute("data-programme-band")));
    });
}

// Seul le jour filtre cette vue. Renvoie le nombre de concerts affichés.
export function renderProgramme(containerEl, { onOpenBand }) {
    const ctx = context();
    const shown = ctx.mine.filter(c => state.selectedDays.size === 0 || state.selectedDays.has(c.item.day));
    const daysHtml = getDays().map(day => {
        const concerts = shown.filter(c => c.item.day === day);
        return concerts.length ? dayHtml(day, concerts, ctx) : "";
    }).join("");

    containerEl.innerHTML = `
        <div class="programme">
            <div id="programme-live" class="programme-live">${liveHtml(ctx)}</div>
            ${daysHtml || `<p class="programme-empty">Ton programme est vide${state.selectedDays.size ? " pour ces jours" : ""} : ajoute des groupes avec « + RO ».</p>`}
        </div>
    `;

    bindRows(containerEl, onOpenBand);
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

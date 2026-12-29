import { CHANGELOG, HOW_TO, LATEST_NEWS_ID } from "../config/changelog.js";
import { state } from "../state/store.js";
import { saveNewsSeen } from "../services/firebaseSync.js";
import { escapeHtml } from "../utils/helpers.js";
import { isNouvelle } from "./nouvelle.js";

const byId = (id) => document.getElementById(id);
const toList = (items) => `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;

export function isNewsModalOpen() {
    const modalEl = byId("news-modal");
    return Boolean(modalEl && !modalEl.classList.contains("hidden"));
}

function entryHtml({ id, title, date, items }) {
    if (!isNouvelle()) {
        return `
        <section>
            <h4>${escapeHtml(title)} <span class="auth-hint-inline">${escapeHtml(date)}</span></h4>
            ${toList(items)}
        </section>
    `;
    }
    const isNew = state.newsSeen !== null && id > state.newsSeen;
    return `<section><div class="nx-news-date"><span>${escapeHtml(date)}</span>${isNew ? "<strong>Nouveau</strong>" : ""}</div><h4>${escapeHtml(title)}</h4>${toList(items)}</section>`;
}

function showNews(entries) {
    const modalEl = byId("news-modal");
    if (!modalEl) return;
    byId("news-content").innerHTML = entries.map(entryHtml).join("") + `<section><h4>Mode d'emploi</h4>${toList(HOW_TO)}</section>`;
    modalEl.classList.remove("hidden");
}

export function openNewsModal() {
    showNews(CHANGELOG);
}

// Ouvre la fenêtre si des nouveautés n'ont pas été lues depuis la dernière visite.
export function showUnreadNews() {
    if (state.access !== "active" || !hasUnreadNews()) return;
    if (!isNewsModalOpen()) showNews(CHANGELOG.filter((entry) => entry.id > state.newsSeen));
}

export function hideNewsModal() {
    byId("news-modal")?.classList.add("hidden");
}

export const hasUnreadNews = () => state.newsSeen !== null && state.newsSeen < LATEST_NEWS_ID;

// Fermeture par la personne : on retient que c'est lu.
export function dismissNewsModal() {
    hideNewsModal();
    markNewsRead();
}

export function markNewsRead() {
    if (hasUnreadNews()) {
        state.newsSeen = LATEST_NEWS_ID;
        saveNewsSeen(LATEST_NEWS_ID);
    }
}

export function initNewsEvents() {
    const modalEl = byId("news-modal");
    modalEl?.addEventListener("click", (e) => {
        if (e.target === modalEl) dismissNewsModal();
    });
    byId("close-news-modal-btn")?.addEventListener("click", dismissNewsModal);
    byId("news-ok-btn")?.addEventListener("click", dismissNewsModal);
}

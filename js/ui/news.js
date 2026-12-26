import { CHANGELOG, HOW_TO, LATEST_NEWS_ID } from "../config/changelog.js";
import { state } from "../state/store.js";
import { saveNewsSeen } from "../services/firebaseSync.js";
import { escapeHtml } from "../utils/helpers.js";

const byId = (id) => document.getElementById(id);
const toList = (items) => `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;

export function isNewsModalOpen() {
    const modalEl = byId("news-modal");
    return Boolean(modalEl && !modalEl.classList.contains("hidden"));
}

function showNews(entries) {
    const modalEl = byId("news-modal");
    if (!modalEl) return;
    byId("news-content").innerHTML = entries.map((entry) => `
        <section>
            <h4>${escapeHtml(entry.title)} <span class="auth-hint-inline">${escapeHtml(entry.date)}</span></h4>
            ${toList(entry.items)}
        </section>
    `).join("") + `<section><h4>Mode d'emploi</h4>${toList(HOW_TO)}</section>`;
    modalEl.classList.remove("hidden");
}

export function openNewsModal() {
    showNews(CHANGELOG);
}

// Ouvre la fenêtre si des nouveautés n'ont pas été lues depuis la dernière visite.
export function showUnreadNews() {
    if (state.access !== "active" || state.newsSeen === null || state.newsSeen >= LATEST_NEWS_ID) return;
    if (!isNewsModalOpen()) showNews(CHANGELOG.filter((entry) => entry.id > state.newsSeen));
}

export function hideNewsModal() {
    byId("news-modal")?.classList.add("hidden");
}

// Fermeture par la personne : on retient que c'est lu.
export function dismissNewsModal() {
    hideNewsModal();
    if (state.newsSeen !== null && state.newsSeen < LATEST_NEWS_ID) {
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

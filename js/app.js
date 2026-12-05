// Logique applicative : fonctions, rendu, événements et synchronisation.
import { LINEUP_DATA } from "./data/lineup.js";
import {
    STAGES_CONFIG, STAGE_ORDER, COUNTRY_NAMES, BAND_COUNTRIES,
    DAYS_LIST, STAGES_LIST, RO_FILTERS_LIST, HEART_STAMPS,
    HEART_COLORS, TIMELINE_PX_PER_MIN, VIEW_MODE_STORAGE_KEY,
    PRINT_STAGE_COLORS
} from "./data/festival.js";
import { firebaseConfig, appId } from "./config/firebase.js";

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
        import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
        import { getFirestore, doc, setDoc, collection, onSnapshot } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

        // Configuration Firebase du projet hellfest-2027



        const app = initializeApp(firebaseConfig);
        const auth = getAuth(app);
        const db = getFirestore(app);

        // Configuration visuelle des 10 scènes




        // Noms complets des pays pour les infobulles au survol des drapeaux


        // Pays d'origine des 308 groupes


        function getBandFlagHtml(bandName) {
            const code = BAND_COUNTRIES[bandName] || "int";
            const countryLabel = COUNTRY_NAMES[code] || "International";
            if (code === "int") {
                return `<span class="inline-flex items-center justify-center text-[11px] leading-none shrink-0" title="Pays : ${escapeHtml(countryLabel)}">🌍</span>`;
            }
            return `<img src="https://flagcdn.com/w20/${code}.png" srcset="https://flagcdn.com/w40/${code}.png 2x" alt="${escapeHtml(countryLabel)}" title="Pays : ${escapeHtml(countryLabel)}" class="inline-block w-3.5 h-2.5 object-cover rounded-[2px] border border-zinc-700/80 shrink-0" loading="lazy">`;
        }

        // Base de données exhaustive du Line-Up Hellfest 2027 (308 groupes)









        // Vue horaires : échelle verticale (2 px par minute => un set de 30 min fait 60 px)



        const CURRENT_USER_STORAGE_KEY = "hellfest-2027-current-user";
        const USERS_CACHE_STORAGE_KEY = "hellfest-2027-users-cache";

        function loadCachedUsersData() {
            try {
                const raw = localStorage.getItem(USERS_CACHE_STORAGE_KEY);
                return raw ? JSON.parse(raw) : {};
            } catch {
                return {};
            }
        }

        function persistUsersCache() {
            try {
                localStorage.setItem(USERS_CACHE_STORAGE_KEY, JSON.stringify(state.allUsersData));
            } catch { /* stockage plein ou indisponible */ }
        }

        // État des filtres et données multi-utilisateurs
        const state = {
            selectedDay: "Tous",
            selectedStages: new Set(),
            roFilter: "all",
            ratingFilters: new Set(), // Sélection indépendante d'étoiles (ex: {1, 3} => notés 1★ ou 3★)
            heartFilters: new Set(),  // Sélection indépendante de tampons (red, pink, gray)
            showTrashInline: false,
            searchQuery: "",
            viewMode: "condensed", // "condensed" | "timeline"
            currentUser: localStorage.getItem(CURRENT_USER_STORAGE_KEY) || null,
            firebaseReady: false,
            allUsersData: loadCachedUsersData()
        };

        // Références DOM
        const dayFiltersEl = document.getElementById("day-filters");
        const roFiltersEl = document.getElementById("ro-filters");
        const myRoCountEl = document.getElementById("my-ro-count");
        const myTrashCountEl = document.getElementById("my-trash-count");
        const showTrashInlineWrapperEl = document.getElementById("show-trash-inline-wrapper");
        const showTrashInlineTrackEl = document.getElementById("show-trash-inline-track");
        const showTrashInlineThumbEl = document.getElementById("show-trash-inline-thumb");
        const trashBannerEl = document.getElementById("trash-banner");
        const restoreAllBtn = document.getElementById("restore-all-btn");
        const stageFiltersEl = document.getElementById("stage-filters");
        const stageSelectionHintEl = document.getElementById("stage-selection-hint");
        const stageJumpBarEl = document.getElementById("stage-jump-bar");
        const stageJumpPillsEl = document.getElementById("stage-jump-pills");
        const jumpLeftBtn = document.getElementById("jump-left-btn");
        const jumpRightBtn = document.getElementById("jump-right-btn");
        const searchInputEl = document.getElementById("search-input");
        const clearSearchBtn = document.getElementById("clear-search");
        const resetFiltersBtn = document.getElementById("reset-filters");
        const emptyResetBtn = document.getElementById("empty-reset-btn");
        const mobileFiltersToggle = document.getElementById("mobile-filters-toggle");
        const mobileFiltersBackdrop = document.getElementById("mobile-filters-backdrop");
        const filtersSidebarEl = document.getElementById("filters-sidebar");
        const closeMobileFiltersBtn = document.getElementById("close-mobile-filters");
        const applyMobileFiltersBtn = document.getElementById("apply-mobile-filters");
        const mobileActiveFiltersBadge = document.getElementById("mobile-active-filters-badge");
        const lineupContainerEl = document.getElementById("lineup-container");
        const emptyStateEl = document.getElementById("empty-state");
        const emptyTitleEl = document.getElementById("empty-title");
        const emptyDescEl = document.getElementById("empty-desc");
        const visibleCountEl = document.getElementById("visible-count");
        const totalCountEl = document.getElementById("total-count");
        const scrollTopBtn = document.getElementById("scroll-top-btn");
        const profileBtn = document.getElementById("profile-btn");
        const currentUserLabelEl = document.getElementById("current-user-label");
        if (state.currentUser) {
            currentUserLabelEl.textContent = state.currentUser;
        }
        const syncDotEl = document.getElementById("sync-dot");
        const syncStatusLabelEl = document.getElementById("sync-status-label");
        const userModalEl = document.getElementById("user-modal");
        const closeModalBtn = document.getElementById("close-modal-btn");
        const userFormEl = document.getElementById("user-form");
        const nicknameInputEl = document.getElementById("nickname-input");
        const existingUsersSectionEl = document.getElementById("existing-users-section");
        const existingUsersListEl = document.getElementById("existing-users-list");
        const tileZoomModalEl = document.getElementById("tile-zoom-modal");
        const tileZoomContentEl = document.getElementById("tile-zoom-content");
        const closeTileZoomBtn = document.getElementById("close-tile-zoom-btn");
        let zoomedBandKey = null;

        // Références & État Impression / PDF
        const openPrintBtn = document.getElementById("open-print-btn");
        const sidebarPrintBtn = document.getElementById("sidebar-print-btn");
        const printModalEl = document.getElementById("print-modal");
        const closePrintModalBtn = document.getElementById("close-print-modal-btn");
        const confirmPrintBtn = document.getElementById("confirm-print-btn");
        const printPreviewAreaEl = document.getElementById("print-preview-area");
        const printRootEl = document.getElementById("print-root");
        const printSummaryBadgeEl = document.getElementById("print-summary-badge");
        const printDaySelectEl = document.getElementById("print-day-select");
        const printOptHideEmptyEl = document.getElementById("print-opt-hide-empty");
        const printOptHeartsEl = document.getElementById("print-opt-hearts");
        const printOptRatingsEl = document.getElementById("print-opt-ratings");
        const printOptCrewEl = document.getElementById("print-opt-crew");
        const printOptStylesEl = document.getElementById("print-opt-styles");
        const printOptColorsEl = document.getElementById("print-opt-colors");
        const dynamicPrintPageStyleEl = document.getElementById("dynamic-print-page-style");

        // Références Modale Après-coup (Concert vu & Commentaires)
        const commentModalEl = document.getElementById("comment-modal");
        const closeCommentModalBtn = document.getElementById("close-comment-modal-btn");
        const commentModalBandEl = document.getElementById("comment-modal-band");
        const commentModalMetaEl = document.getElementById("comment-modal-meta");
        const commentFormEl = document.getElementById("comment-form");
        const commentSeenCheckboxEl = document.getElementById("comment-seen-checkbox");
        const commentTextareaEl = document.getElementById("comment-textarea");
        const commentCharCountEl = document.getElementById("comment-char-count");
        const clearCommentBtn = document.getElementById("clear-comment-btn");
        const commentCrewListEl = document.getElementById("comment-crew-list");
        let activeCommentBandKey = null;



        const printState = {
            scope: "active", // "active" | "my-ro" | "group-ro" | "all"
            dayOverride: "active", // "active" | "Tous" | dayName
            layout: "grid-portrait", // "grid-portrait" | "chrono"
            hideEmptyStages: true,
            showHearts: true,
            showRatings: true,
            showCrew: true,
            showStyles: true,
            useColors: true
        };

        // Utilitaires horaires pour la grille Clashfinder (journée festival : < 06:00 = lendemain matin)
        function parseFestivalTimeToMinutes(timeStr) {
            if (!timeStr || typeof timeStr !== "string") return null;
            const parts = timeStr.split(":");
            if (parts.length !== 2) return null;
            const h = Number(parts[0]);
            const m = Number(parts[1]);
            if (Number.isNaN(h) || Number.isNaN(m)) return null;
            const total = h * 60 + m;
            return h < 6 ? total + 1440 : total;
        }

        function formatMinutesLabel(totalMin) {
            const norm = ((totalMin % 1440) + 1440) % 1440;
            const h = Math.floor(norm / 60);
            const m = norm % 60;
            return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
        }

        function getDayConflicts(dayBands) {
            const conflictsMap = new Map(); // bKey -> Set of conflicting band names
            const timed = dayBands
                .map(item => ({
                    item,
                    bKey: getBandKey(item),
                    s: parseFestivalTimeToMinutes(item.start),
                    e: parseFestivalTimeToMinutes(item.end)
                }))
                .filter(x => x.s !== null && x.e !== null);

            for (let i = 0; i < timed.length; i++) {
                for (let j = i + 1; j < timed.length; j++) {
                    const a = timed[i];
                    const b = timed[j];
                    if (a.item.stage === b.item.stage) continue;
                    if (a.s < b.e && b.s < a.e) {
                        if (!conflictsMap.has(a.bKey)) conflictsMap.set(a.bKey, []);
                        if (!conflictsMap.has(b.bKey)) conflictsMap.set(b.bKey, []);
                        conflictsMap.get(a.bKey).push(`${b.item.band} (${b.item.stage})`);
                        conflictsMap.get(b.bKey).push(`${a.item.band} (${a.item.stage})`);
                    }
                }
            }
            return conflictsMap;
        }

        function filterLineupBands({
            selectedDay = state.selectedDay,
            selectedStages = state.selectedStages,
            roFilter = state.roFilter,
            ratingFilters = state.ratingFilters,
            heartFilters = state.heartFilters,
            showTrashInline = state.showTrashInline,
            searchQuery = state.searchQuery
        } = {}) {
            const normQuery = normalizeText(searchQuery.trim());
            const myDocId = state.currentUser ? getUserDocId(state.currentUser) : null;
            const myUserObj = myDocId ? state.allUsersData[myDocId] : null;
            const allUsersList = Object.values(state.allUsersData);
            const isTrashView = roFilter === "trash";

            return LINEUP_DATA.filter(item => {
                const bKey = getBandKey(item);
                const isHiddenByMe = Boolean(myUserObj?.hiddenBands?.[bKey]);

                if (isTrashView) {
                    if (!isHiddenByMe) return false;
                } else {
                    if (isHiddenByMe && !showTrashInline) return false;
                }

                const matchDay = selectedDay === "Tous" || item.day === selectedDay;
                const matchStage = selectedStages.size === 0 || selectedStages.has(item.stage);
                const matchQuery = !normQuery ||
                    normalizeText(item.band).includes(normQuery) ||
                    normalizeText(item.style).includes(normQuery) ||
                    normalizeText(item.song).includes(normQuery);

                let matchRo = true;
                if (roFilter === "my-ro") {
                    matchRo = Boolean(myUserObj?.runningOrder?.[bKey]);
                } else if (roFilter === "group-ro") {
                    matchRo = allUsersList.some(u => Boolean(u.runningOrder?.[bKey]));
                } else if (roFilter === "seen") {
                    matchRo = Boolean(myUserObj?.seen?.[bKey]);
                } else if (roFilter === "unrated") {
                    matchRo = !(myUserObj?.ratings?.[bKey]);
                }

                const userRating = myUserObj?.ratings?.[bKey] || 0;
                const matchRating = ratingFilters.size === 0 || ratingFilters.has(userRating);

                const userHeart = myUserObj?.hearts?.[bKey] || "";
                const matchHeart = heartFilters.size === 0 || heartFilters.has(userHeart);

                return matchDay && matchStage && matchQuery && matchRo && matchRating && matchHeart;
            });
        }

        // Utilitaires de texte et d'URL
        function escapeHtml(str) {
            if (!str) return "";
            return String(str)
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;")
                .replace(/'/g, "&#039;");
        }

        function normalizeText(str) {
            return String(str || "")
                .toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "");
        }

        const IS_ANDROID = /Android/i.test(navigator.userAgent);

        function buildYoutubeSearchUrl(band) {
            const query = encodeURIComponent(`${band} live 2026`);
            return `https://www.youtube.com/results?search_query=${query}`;
        }

        function buildDeezerSearchUrl(band) {
            const query = encodeURIComponent(band);
            const webUrl = `https://www.deezer.com/search/${query}`;
            if (IS_ANDROID) {
                return `intent://www.deezer.com/search/${query}#Intent;scheme=https;package=deezer.android.app;S.browser_fallback_url=${encodeURIComponent(webUrl)};end`;
            }
            return webUrl;
        }

        function buildWikipediaSearchUrl(band) {
            const query = encodeURIComponent(band);
            return `https://fr.wikipedia.org/w/index.php?search=${query}`;
        }

        function buildHellfestArtistUrl(band) {
            const slug = String(band || "")
                .toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .replace(/&/g, "and")
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-+|-+$/g, "");
            return `https://hellfest.fr/artiste/${slug}`;
        }

        function getBandKey(item) {
            return `${item.day}__${item.stage}__${item.band}`
                .toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .replace(/[^a-z0-9]+/g, "_");
        }

        function getUserDocId(nickname) {
            return nickname
                .trim()
                .toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .replace(/[^a-z0-9]+/g, "_");
        }

        // Gestion de la modale & persistance Firestore
        function openUserModal() {
            renderExistingUsersInModal();
            nicknameInputEl.value = state.currentUser || "";
            userModalEl.classList.remove("hidden");
            setTimeout(() => nicknameInputEl.focus(), 50);
        }

        function closeUserModal() {
            userModalEl.classList.add("hidden");
        }

        function openMobileFilters() {
            if (!filtersSidebarEl) return;
            filtersSidebarEl.classList.remove("-translate-x-full");
            if (mobileFiltersBackdrop) mobileFiltersBackdrop.classList.remove("hidden");
            if (mobileFiltersToggle) mobileFiltersToggle.setAttribute("aria-expanded", "true");
            document.body.classList.add("overflow-hidden", "lg:overflow-auto");
        }

        function closeMobileFilters() {
            if (!filtersSidebarEl) return;
            filtersSidebarEl.classList.add("-translate-x-full");
            if (mobileFiltersBackdrop) mobileFiltersBackdrop.classList.add("hidden");
            if (mobileFiltersToggle) mobileFiltersToggle.setAttribute("aria-expanded", "false");
            document.body.classList.remove("overflow-hidden", "lg:overflow-auto");
        }

        function renderExistingUsersInModal() {
            const users = Object.values(state.allUsersData);
            if (users.length === 0) {
                existingUsersSectionEl.classList.add("hidden");
                return;
            }
            existingUsersSectionEl.classList.remove("hidden");
            existingUsersListEl.innerHTML = users.map(u => {
                const isCurrent = state.currentUser && getUserDocId(state.currentUser) === getUserDocId(u.nickname);
                const roLen = Object.keys(u.runningOrder || {}).filter(k => u.runningOrder[k]).length;
                return `
                    <button type="button" data-pick-user="${escapeHtml(u.nickname)}" class="px-3 py-1.5 rounded-lg border text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${isCurrent ? "bg-red-600 text-white border-red-500" : "bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-zinc-700"}">
                        <span>${escapeHtml(u.nickname)}</span>
                        <span class="text-[10px] opacity-75">(${roLen})</span>
                    </button>
                `;
            }).join("");

            existingUsersListEl.querySelectorAll("[data-pick-user]").forEach(btn => {
                btn.addEventListener("click", () => {
                    selectUserProfile(btn.getAttribute("data-pick-user"));
                    closeUserModal();
                });
            });
        }

        function ensureCurrentUserRecord() {
            if (!state.currentUser) {
                openUserModal();
                return null;
            }
            const docId = getUserDocId(state.currentUser);
            if (!state.allUsersData[docId]) {
                state.allUsersData[docId] = {
                    nickname: state.currentUser,
                    ratings: {},
                    runningOrder: {},
                    hiddenBands: {},
                    hearts: {},
                    seen: {},
                    comments: {}
                };
            }
            const u = state.allUsersData[docId];
            if (!u.ratings) u.ratings = {};
            if (!u.runningOrder) u.runningOrder = {};
            if (!u.hiddenBands) u.hiddenBands = {};
            if (!u.hearts) u.hearts = {};
            if (!u.seen) u.seen = {};
            if (!u.comments) u.comments = {};
            return u;
        }

        async function selectUserProfile(rawNickname) {
            const cleanName = rawNickname.trim();
            if (!cleanName) return;
            state.currentUser = cleanName;
            localStorage.setItem(CURRENT_USER_STORAGE_KEY, cleanName);
            currentUserLabelEl.textContent = cleanName;
            const docId = getUserDocId(cleanName);
            if (!state.allUsersData[docId]) {
                state.allUsersData[docId] = {
                    nickname: cleanName,
                    ratings: {},
                    runningOrder: {},
                    hiddenBands: {},
                    hearts: {},
                    seen: {},
                    comments: {}
                };
                await saveCurrentUserData();
            }
            updateUI();
        }

        async function saveCurrentUserData() {
            if (!state.currentUser) return;
            persistUsersCache();
            if (!state.firebaseReady || !auth.currentUser) return;
            const docId = getUserDocId(state.currentUser);
            const userPayload = state.allUsersData[docId] || {
                nickname: state.currentUser,
                ratings: {},
                runningOrder: {},
                hiddenBands: {},
                hearts: {},
                seen: {},
                comments: {}
            };
            try {
                const ref = doc(db, "artifacts", appId, "public", "data", "festivaliers", docId);
                await setDoc(ref, {
                    nickname: userPayload.nickname,
                    ratings: userPayload.ratings || {},
                    runningOrder: userPayload.runningOrder || {},
                    hiddenBands: userPayload.hiddenBands || {},
                    hearts: userPayload.hearts || {},
                    seen: userPayload.seen || {},
                    comments: userPayload.comments || {},
                    updatedAt: Date.now()
                });
            } catch (err) {
                console.error("Erreur sauvegarde Firestore:", err);
            }
        }

        async function handleToggleHeart(bandKey, color) {
            const u = ensureCurrentUserRecord();
            if (!u) return;
            if (u.hearts[bandKey] === color) {
                delete u.hearts[bandKey];
            } else {
                u.hearts[bandKey] = color;
            }
            updateUI();
            await saveCurrentUserData();
        }

        async function handleToggleSeen(bandKey) {
            const u = ensureCurrentUserRecord();
            if (!u) return;
            if (u.seen[bandKey]) {
                delete u.seen[bandKey];
            } else {
                u.seen[bandKey] = true;
            }
            updateUI();
            await saveCurrentUserData();
        }

        function renderCommentCrewList(bandKey) {
            if (!commentCrewListEl) return;
            const myDocId = state.currentUser ? getUserDocId(state.currentUser) : null;
            const entries = Object.entries(state.allUsersData)
                .map(([docId, u]) => ({
                    docId,
                    nickname: u.nickname,
                    isSeen: Boolean(u.seen?.[bandKey]),
                    comment: (u.comments?.[bandKey] || "").trim()
                }))
                .filter(e => e.isSeen || e.comment);

            if (entries.length === 0) {
                commentCrewListEl.innerHTML = `<p class="text-xs text-zinc-500 italic">Aucun retour pour l'instant. Sois le premier après le concert !</p>`;
                return;
            }

            commentCrewListEl.innerHTML = entries.map(e => {
                const isMe = myDocId && e.docId === myDocId;
                return `
                    <div class="rounded-lg border px-3 py-2 ${isMe ? "bg-red-950/25 border-red-500/40" : "bg-zinc-900/80 border-zinc-800"}">
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-xs font-bold ${isMe ? "text-red-300" : "text-white"}">${escapeHtml(e.nickname)}</span>
                            ${e.isSeen ? `<span class="text-[10px] font-bold px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">✓ Vu</span>` : ""}
                        </div>
                        ${e.comment ? `<p class="text-xs text-zinc-300 mt-1 whitespace-pre-wrap break-words">${escapeHtml(e.comment)}</p>` : ""}
                    </div>
                `;
            }).join("");
        }

        function openCommentModal(bandKey) {
            if (!commentModalEl) return;
            const item = LINEUP_DATA.find(b => getBandKey(b) === bandKey);
            if (!item) return;

            if (!state.currentUser) {
                openUserModal();
                return;
            }

            activeCommentBandKey = bandKey;
            const docId = getUserDocId(state.currentUser);
            const myUserObj = state.allUsersData[docId] || {};
            const myComment = myUserObj.comments?.[bandKey] || "";
            const isSeen = Boolean(myUserObj.seen?.[bandKey]);

            if (commentModalBandEl) commentModalBandEl.textContent = item.band;
            if (commentModalMetaEl) {
                const timeInfo = item.start && item.end ? ` • ${item.start}–${item.end}` : "";
                commentModalMetaEl.textContent = `${item.day} • ${item.stage}${timeInfo}`;
            }
            if (commentSeenCheckboxEl) commentSeenCheckboxEl.checked = isSeen;
            if (commentTextareaEl) commentTextareaEl.value = myComment;
            if (commentCharCountEl) commentCharCountEl.textContent = `${myComment.length} / 240`;

            renderCommentCrewList(bandKey);
            commentModalEl.classList.remove("hidden");
            setTimeout(() => commentTextareaEl?.focus(), 40);
        }

        function closeCommentModal() {
            if (!commentModalEl) return;
            commentModalEl.classList.add("hidden");
            activeCommentBandKey = null;
        }

        async function handleRateBand(bandKey, starValue) {
            if (!state.currentUser) {
                openUserModal();
                return;
            }
            const docId = getUserDocId(state.currentUser);
            if (!state.allUsersData[docId]) {
                state.allUsersData[docId] = { nickname: state.currentUser, ratings: {}, runningOrder: {}, hiddenBands: {} };
            }
            if (!state.allUsersData[docId].ratings) state.allUsersData[docId].ratings = {};
            const currentRating = state.allUsersData[docId].ratings[bandKey] || 0;
            if (currentRating === starValue) {
                delete state.allUsersData[docId].ratings[bandKey];
            } else {
                state.allUsersData[docId].ratings[bandKey] = starValue;
            }
            updateUI();
            await saveCurrentUserData();
        }

        async function handleClearBandRating(bandKey) {
            if (!state.currentUser) {
                openUserModal();
                return;
            }
            const docId = getUserDocId(state.currentUser);
            if (state.allUsersData[docId]?.ratings?.[bandKey]) {
                delete state.allUsersData[docId].ratings[bandKey];
                updateUI();
                await saveCurrentUserData();
            }
        }

        async function handleToggleRunningOrder(bandKey) {
            if (!state.currentUser) {
                openUserModal();
                return;
            }
            const docId = getUserDocId(state.currentUser);
            if (!state.allUsersData[docId]) {
                state.allUsersData[docId] = { nickname: state.currentUser, ratings: {}, runningOrder: {}, hiddenBands: {} };
            }
            if (!state.allUsersData[docId].runningOrder) state.allUsersData[docId].runningOrder = {};
            const currentVal = Boolean(state.allUsersData[docId].runningOrder[bandKey]);
            if (currentVal) {
                delete state.allUsersData[docId].runningOrder[bandKey];
            } else {
                state.allUsersData[docId].runningOrder[bandKey] = true;
            }
            updateUI();
            await saveCurrentUserData();
        }

        async function handleToggleTrash(bandKey) {
            if (!state.currentUser) {
                openUserModal();
                return;
            }
            const docId = getUserDocId(state.currentUser);
            if (!state.allUsersData[docId]) {
                state.allUsersData[docId] = { nickname: state.currentUser, ratings: {}, runningOrder: {}, hiddenBands: {} };
            }
            if (!state.allUsersData[docId].hiddenBands) state.allUsersData[docId].hiddenBands = {};

            const isCurrentlyHidden = Boolean(state.allUsersData[docId].hiddenBands[bandKey]);
            if (isCurrentlyHidden) {
                delete state.allUsersData[docId].hiddenBands[bandKey];
            } else {
                state.allUsersData[docId].hiddenBands[bandKey] = true;
                if (state.allUsersData[docId].runningOrder?.[bandKey]) {
                    delete state.allUsersData[docId].runningOrder[bandKey];
                }
            }
            updateUI();
            await saveCurrentUserData();
        }

        async function handleRestoreAllTrash() {
            if (!state.currentUser) return;
            const docId = getUserDocId(state.currentUser);
            if (!state.allUsersData[docId]) return;
            state.allUsersData[docId].hiddenBands = {};
            state.roFilter = "all";
            updateUI();
            await saveCurrentUserData();
        }

        function setSyncBadge(status, title) {
            if (syncDotEl) {
                syncDotEl.title = title;
                syncDotEl.className = status === "live"
                    ? "w-2 h-2 rounded-full bg-emerald-500 shrink-0"
                    : status === "error"
                        ? "w-2 h-2 rounded-full bg-red-500 shrink-0"
                        : "w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0";
            }
            if (syncStatusLabelEl) {
                syncStatusLabelEl.textContent = status === "live" ? "Live" : status === "error" ? "Local" : "Sync";
                syncStatusLabelEl.className = status === "live"
                    ? "hidden sm:inline text-[10px] font-bold uppercase tracking-wider text-emerald-400 shrink-0"
                    : status === "error"
                        ? "hidden sm:inline text-[10px] font-bold uppercase tracking-wider text-red-400 shrink-0"
                        : "hidden sm:inline text-[10px] font-bold uppercase tracking-wider text-amber-400 shrink-0";
            }
        }

        // Initialisation Auth & Écoute temps réel Firestore
        async function initFirebaseSync() {
            setSyncBadge("sync", "Connexion temps réel en cours...");
            try {
                await signInAnonymously(auth);
            } catch (err) {
                console.error("Erreur Auth Anonyme:", err);
                setSyncBadge("error", "Authentification Firebase impossible");
                return;
            }

            onAuthStateChanged(auth, (user) => {
                if (!user) return;
                state.firebaseReady = true;
                setSyncBadge("live", "Synchronisé en temps réel avec la bande");

                const colRef = collection(db, "artifacts", appId, "public", "data", "festivaliers");
                onSnapshot(colRef, (snapshot) => {
                    const updatedMap = {};
                    snapshot.forEach((docSnap) => {
                        updatedMap[docSnap.id] = docSnap.data();
                    });
                    state.allUsersData = updatedMap;
                    persistUsersCache();
                    if (!userModalEl.classList.contains("hidden")) {
                        renderExistingUsersInModal();
                    }
                    updateUI();
                }, (error) => {
                    console.error("Erreur écoute temps réel:", error);
                    setSyncBadge("error", "Erreur de lecture Firestore");
                });
            });
        }

        // Rendu des boutons de filtre par Jour
        function renderDayFilters() {
            dayFiltersEl.innerHTML = DAYS_LIST.map(day => {
                const isActive = state.selectedDay === day;
                const label = day === "Tous" ? "Tous les jours" : day;
                const btnClasses = isActive
                    ? "bg-red-600 text-white border-red-500 font-bold shadow-md shadow-red-950/50"
                    : "bg-zinc-900/90 text-zinc-300 border-zinc-800 hover:bg-zinc-800 hover:text-white";

                return `
                    <button 
                        type="button"
                        data-day="${escapeHtml(day)}"
                        aria-pressed="${isActive}"
                        class="day-btn w-full text-left px-3 py-2 lg:py-1.5 rounded-lg border text-xs font-medium transition cursor-pointer flex items-center justify-between ${btnClasses}"
                    >
                        <span>${escapeHtml(label)}</span>
                        ${isActive ? `<span class="inline-block w-1.5 h-1.5 rounded-full bg-white"></span>` : ""}
                    </button>
                `;
            }).join("");

            document.querySelectorAll(".day-btn").forEach(btn => {
                btn.addEventListener("click", () => {
                    state.selectedDay = btn.getAttribute("data-day");
                    updateUI();
                });
            });
        }

        // Rendu des filtres Running Order, Étoiles exactes & Poubelle
        function renderRoFilters() {
            const myDocId = state.currentUser ? getUserDocId(state.currentUser) : null;
            const myRoObj = myDocId && state.allUsersData[myDocId]?.runningOrder ? state.allUsersData[myDocId].runningOrder : {};
            const myRoTotal = Object.keys(myRoObj).filter(k => myRoObj[k]).length;
            if (myRoCountEl) myRoCountEl.textContent = myRoTotal;

            const myTrashObj = myDocId && state.allUsersData[myDocId]?.hiddenBands ? state.allUsersData[myDocId].hiddenBands : {};
            const myTrashTotal = Object.keys(myTrashObj).filter(k => myTrashObj[k]).length;
            if (myTrashCountEl) {
                myTrashCountEl.textContent = `🗑 ${myTrashTotal}`;
                myTrashCountEl.classList.toggle("hidden", myTrashTotal === 0);
            }
            if (showTrashInlineWrapperEl && showTrashInlineTrackEl && showTrashInlineThumbEl) {
                const isDisabled = myTrashTotal === 0 || state.roFilter === "trash";
                showTrashInlineWrapperEl.disabled = isDisabled;
                showTrashInlineWrapperEl.classList.toggle("opacity-45", isDisabled);
                showTrashInlineWrapperEl.classList.toggle("pointer-events-none", isDisabled);
                showTrashInlineWrapperEl.setAttribute("aria-checked", String(state.showTrashInline));
                showTrashInlineTrackEl.className = state.showTrashInline
                    ? "relative inline-flex items-center w-9 h-5 rounded-full bg-red-600 border border-red-500 transition-colors shrink-0"
                    : "relative inline-flex items-center w-9 h-5 rounded-full bg-zinc-700 border border-zinc-600/80 transition-colors shrink-0";
                showTrashInlineThumbEl.className = state.showTrashInline
                    ? "inline-block w-3.5 h-3.5 rounded-full bg-white shadow-sm transform translate-x-4 transition-transform"
                    : "inline-block w-3.5 h-3.5 rounded-full bg-white shadow-sm transform translate-x-0.5 transition-transform";
            }

            // Ligne interactive de filtrage par étoiles indépendantes (ex: 1 et 3 allumées => notés 1★ ou 3★)
            const hasRatingFilter = state.ratingFilters.size > 0;

            const starFilterRowHtml = `
                <div class="w-full px-2.5 py-2 lg:py-1.5 rounded-lg border text-xs lg:text-[11px] font-medium transition flex items-center justify-between gap-1.5 ${hasRatingFilter ? "bg-amber-500/15 border-amber-500/60 text-amber-200 shadow-sm" : "bg-zinc-900/90 border-zinc-800 text-zinc-400"}">
                    <span class="truncate font-semibold">⭐ Notes</span>
                    <div class="flex items-center gap-0.5 shrink-0">
                        ${[1, 2, 3, 4, 5].map(star => {
                            const lit = state.ratingFilters.has(star);
                            return `
                                <button
                                    type="button"
                                    data-filter-star="${star}"
                                    aria-pressed="${lit}"
                                    title="${lit ? `Retirer le filtre ${star} étoile${star > 1 ? "s" : ""}` : `Afficher les groupes notés ${star} étoile${star > 1 ? "s" : ""}`}"
                                    class="filter-star-btn p-0.5 transition transform hover:scale-110 cursor-pointer ${lit ? "text-amber-400" : "text-zinc-600 hover:text-amber-300/80"}"
                                >
                                    <svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>
                                </button>
                            `;
                        }).join("")}
                        <button
                            type="button"
                            id="toggle-all-stars-btn"
                            title="${hasRatingFilter ? "Tout décocher (afficher toutes les notes)" : "Tout sélectionner (groupes notés de 1 à 5 étoiles)"}"
                            aria-label="${hasRatingFilter ? "Tout décocher" : "Tout sélectionner"}"
                            class="ml-0.5 w-4 h-4 inline-flex items-center justify-center rounded text-[11px] font-bold transition cursor-pointer ${hasRatingFilter ? "text-amber-300 hover:text-white hover:bg-amber-500/30" : "text-zinc-500 hover:text-amber-300 hover:bg-zinc-800"}"
                        >${hasRatingFilter ? "×" : "✓"}</button>
                    </div>
                </div>
            `;

            const hasHeartFilter = state.heartFilters.size > 0;
            const heartFilterRowHtml = `
                <div class="w-full px-2.5 py-2 lg:py-1.5 rounded-lg border text-xs lg:text-[11px] font-medium transition flex items-center justify-between gap-1.5 ${hasHeartFilter ? "bg-rose-500/15 border-rose-500/60 text-rose-200 shadow-sm" : "bg-zinc-900/90 border-zinc-800 text-zinc-400"}">
                    <span class="truncate font-semibold">♥ Tampons</span>
                    <div class="flex items-center gap-1 shrink-0">
                        ${HEART_COLORS.map(color => {
                            const lit = state.heartFilters.has(color);
                            const cfgH = HEART_STAMPS[color];
                            return `
                                <button
                                    type="button"
                                    data-filter-heart="${color}"
                                    aria-pressed="${lit}"
                                    title="${lit ? `Retirer le filtre ${cfgH.label}` : `Filtrer par ${cfgH.label}`}"
                                    class="filter-heart-btn p-0.5 rounded transition transform hover:scale-110 cursor-pointer ${lit ? cfgH.dotColor : "text-zinc-600 hover:text-zinc-300"}"
                                >
                                    <svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clip-rule="evenodd"/></svg>
                                </button>
                            `;
                        }).join("")}
                        <button
                            type="button"
                            id="toggle-all-hearts-btn"
                            title="${hasHeartFilter ? "Tout décocher" : "Tous les coups de cœur (Rouge, Rose ou Gris)"}"
                            aria-label="${hasHeartFilter ? "Tout décocher" : "Tout sélectionner"}"
                            class="ml-0.5 w-4 h-4 inline-flex items-center justify-center rounded text-[11px] font-bold transition cursor-pointer ${hasHeartFilter ? "text-rose-300 hover:text-white hover:bg-rose-500/30" : "text-zinc-500 hover:text-rose-300 hover:bg-zinc-800"}"
                        >${hasHeartFilter ? "×" : "✓"}</button>
                    </div>
                </div>
            `;

            const buttonsHtml = RO_FILTERS_LIST.map(f => {
                const isActive = f.id === "all"
                    ? (state.roFilter === "all" && !hasRatingFilter && !hasHeartFilter)
                    : state.roFilter === f.id;
                const isTrashBtn = f.id === "trash";
                const labelText = isTrashBtn && myTrashTotal > 0 ? `${f.label} (${myTrashTotal})` : f.label;
                const btnClasses = isActive
                    ? (isTrashBtn ? "bg-zinc-700 text-white border-zinc-500 font-bold shadow-md" : "bg-red-600 text-white border-red-500 font-bold shadow-md shadow-red-950/50")
                    : "bg-zinc-900/90 text-zinc-300 border-zinc-800 hover:bg-zinc-800 hover:text-white";
                return `
                    <button 
                        type="button"
                        data-ro-filter="${f.id}"
                        class="ro-filter-btn w-full text-left px-2.5 py-2 lg:py-1.5 rounded-lg border text-xs lg:text-[11px] font-medium transition cursor-pointer flex items-center justify-between ${btnClasses}"
                    >
                        <span class="truncate">${escapeHtml(labelText)}</span>
                    </button>
                `;
            }).join("");

            const isTrashActive = state.roFilter === "trash";
            const trashLabelText = myTrashTotal > 0 ? `🗑️ Poubelle (${myTrashTotal})` : "🗑️ Poubelle";
            const trashBtnHtml = `
                <button 
                    type="button"
                    data-ro-filter="trash"
                    class="ro-filter-btn w-full text-left px-2.5 py-2 lg:py-1.5 rounded-lg border text-xs lg:text-[11px] font-medium transition cursor-pointer flex items-center justify-between ${isTrashActive ? "bg-zinc-700 text-white border-zinc-500 font-bold shadow-md" : "bg-zinc-900/90 text-zinc-300 border-zinc-800 hover:bg-zinc-800 hover:text-white"}"
                >
                    <span class="truncate">${escapeHtml(trashLabelText)}</span>
                </button>
            `;

            roFiltersEl.innerHTML = buttonsHtml + starFilterRowHtml + heartFilterRowHtml + trashBtnHtml;

            document.querySelectorAll(".ro-filter-btn").forEach(btn => {
                btn.addEventListener("click", () => {
                    const chosen = btn.getAttribute("data-ro-filter");
                    if ((chosen === "my-ro" || chosen === "seen" || chosen === "unrated" || chosen === "trash") && !state.currentUser) {
                        openUserModal();
                    }
                    state.roFilter = chosen;
                    if (chosen === "all" || chosen === "unrated" || chosen === "trash") {
                        state.ratingFilters.clear();
                        state.heartFilters.clear();
                    }
                    updateUI();
                });
            });

            document.querySelectorAll(".filter-star-btn").forEach(btn => {
                btn.addEventListener("click", () => {
                    const clickedStar = Number(btn.getAttribute("data-filter-star"));
                    if (!state.currentUser) {
                        openUserModal();
                    }
                    if (state.ratingFilters.has(clickedStar)) {
                        state.ratingFilters.delete(clickedStar);
                    } else {
                        state.ratingFilters.add(clickedStar);
                    }
                    if (state.ratingFilters.size > 0 && (state.roFilter === "unrated" || state.roFilter === "trash")) {
                        state.roFilter = "all";
                    }
                    updateUI();
                });
            });

            const toggleAllStarsBtn = document.getElementById("toggle-all-stars-btn");
            if (toggleAllStarsBtn) {
                toggleAllStarsBtn.addEventListener("click", (e) => {
                    e.stopPropagation();
                    if (state.ratingFilters.size > 0) {
                        state.ratingFilters.clear();
                    } else {
                        if (!state.currentUser) {
                            openUserModal();
                        }
                        [1, 2, 3, 4, 5].forEach(s => state.ratingFilters.add(s));
                        if (state.roFilter === "unrated" || state.roFilter === "trash") {
                            state.roFilter = "all";
                        }
                    }
                    updateUI();
                });
            }

            document.querySelectorAll(".filter-heart-btn").forEach(btn => {
                btn.addEventListener("click", () => {
                    const color = btn.getAttribute("data-filter-heart");
                    if (!state.currentUser) openUserModal();
                    if (state.heartFilters.has(color)) {
                        state.heartFilters.delete(color);
                    } else {
                        state.heartFilters.add(color);
                    }
                    if (state.heartFilters.size > 0 && (state.roFilter === "unrated" || state.roFilter === "trash")) {
                        state.roFilter = "all";
                    }
                    updateUI();
                });
            });

            const toggleAllHeartsBtn = document.getElementById("toggle-all-hearts-btn");
            if (toggleAllHeartsBtn) {
                toggleAllHeartsBtn.addEventListener("click", (e) => {
                    e.stopPropagation();
                    if (state.heartFilters.size > 0) {
                        state.heartFilters.clear();
                    } else {
                        if (!state.currentUser) openUserModal();
                        HEART_COLORS.forEach(c => state.heartFilters.add(c));
                        if (state.roFilter === "unrated" || state.roFilter === "trash") {
                            state.roFilter = "all";
                        }
                    }
                    updateUI();
                });
            }
        }

        // Rendu des boutons de filtre par Scène
        function renderStageFilters() {
            if (!stageFiltersEl) return;
            const hasSelectedStages = state.selectedStages.size > 0;

            if (stageSelectionHintEl) {
                if (hasSelectedStages) {
                    stageSelectionHintEl.textContent = `(${state.selectedStages.size}/${STAGE_ORDER.length})`;
                    stageSelectionHintEl.className = "text-[11px] text-red-400 font-semibold whitespace-nowrap tabular-nums";
                } else {
                    stageSelectionHintEl.textContent = "(multi)";
                    stageSelectionHintEl.className = "text-[11px] text-zinc-500 font-normal whitespace-nowrap";
                }
            }

            stageFiltersEl.innerHTML = STAGES_LIST.map(stage => {
                const isAllBtn = stage === "Toutes";
                const isActive = isAllBtn ? !hasSelectedStages : state.selectedStages.has(stage);
                const cfg = STAGES_CONFIG[stage];
                let btnClasses = "";
                let indicatorHtml = "";

                if (isAllBtn) {
                    btnClasses = isActive
                        ? "col-span-2 bg-zinc-100 text-zinc-950 border-white font-bold shadow-sm justify-center"
                        : "col-span-2 bg-zinc-900 text-zinc-400 border-zinc-800 font-semibold hover:text-white hover:bg-zinc-800 justify-center";
                } else {
                    btnClasses = isActive
                        ? `${cfg.pillActive} font-semibold shadow-sm`
                        : "bg-zinc-900/90 text-zinc-300 border-zinc-800 font-semibold hover:bg-zinc-800 hover:text-white";
                    indicatorHtml = isActive
                        ? `<span class="w-3 h-3 inline-flex items-center justify-center shrink-0"><svg class="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"></path></svg></span>`
                        : `<span class="w-3 h-3 inline-flex items-center justify-center shrink-0"><span class="w-2 h-2 rounded-full ${cfg.dot}"></span></span>`;
                }

                return `
                    <button 
                        type="button"
                        data-stage="${escapeHtml(stage)}"
                        aria-pressed="${isActive}"
                        class="stage-btn inline-flex items-center gap-1 px-2 py-2 lg:py-1.5 rounded-lg border text-[11px] lg:text-[10px] transition-colors cursor-pointer truncate ${btnClasses}"
                    >
                        ${indicatorHtml}
                        <span class="truncate">${escapeHtml(isAllBtn ? "Toutes les scènes" : stage)}</span>
                    </button>
                `;
            }).join("");

            document.querySelectorAll(".stage-btn").forEach(btn => {
                btn.addEventListener("click", () => {
                    const clickedStage = btn.getAttribute("data-stage");
                    if (clickedStage === "Toutes") {
                        state.selectedStages.clear();
                    } else if (state.selectedStages.has(clickedStage)) {
                        state.selectedStages.delete(clickedStage);
                    } else {
                        state.selectedStages.add(clickedStage);
                    }
                    updateUI();
                });
            });
        }

        // Rendu d'une carte groupe (vue condensée, vue horaires ou modale zoom mobile)
        function renderBandCardHtml(item, { myDocId, myUserObj, allUsersList, myRoClashes, isTimeline = false, dayStartMin = 0, zoomed = false }) {
            const cfg = STAGES_CONFIG[item.stage];
            const bKey = getBandKey(item);
            const hfUrl = buildHellfestArtistUrl(item.band);
            const ytUrl = buildYoutubeSearchUrl(item.band);
            const dzUrl = buildDeezerSearchUrl(item.band);
            const wikiUrl = buildWikipediaSearchUrl(item.band);

            const myRating = myUserObj?.ratings?.[bKey] || 0;
            const myHeart = myUserObj?.hearts?.[bKey] || "";
            const isSeenByMe = Boolean(myUserObj?.seen?.[bKey]);
            const myComment = (myUserObj?.comments?.[bKey] || "").trim();
            const crewCommentCount = allUsersList.filter(u => (u.comments?.[bKey] || "").trim() !== "").length;
            const crewSeenCount = allUsersList.filter(u => Boolean(u.seen?.[bKey])).length;
            const isInMyRo = Boolean(myUserObj?.runningOrder?.[bKey]);
            const isHiddenByMe = Boolean(myUserObj?.hiddenBands?.[bKey]);
            const roFans = allUsersList
                .filter(u => Boolean(u.runningOrder?.[bKey]))
                .map(u => u.nickname);
            const ratingsValues = allUsersList
                .map(u => u.ratings?.[bKey])
                .filter(val => typeof val === "number" && val > 0);
            const avgRating = null;
            // const avgRating = ratingsValues.length > 0
            //     ? (ratingsValues.reduce((a, b) => a + b, 0) / ratingsValues.length).toFixed(1)
            //     : null;

            const starSizeClass = zoomed ? "w-5 h-5" : "w-3 h-3 sm:w-3.5 sm:h-3.5";
            const starPadClass = zoomed ? "p-1" : "p-0 sm:p-0.5";
            const starsHtml = [1, 2, 3, 4, 5].map(star => {
                const active = star <= myRating;
                return `
                    <button 
                        type="button" 
                        data-rate-key="${bKey}" 
                        data-rate-val="${star}"
                        title="${active && star === myRating ? "Cliquer pour retirer ma note" : `Noter ${star}/5`}"
                        class="rate-star-btn ${starPadClass} transition transform hover:scale-110 cursor-pointer ${active ? "text-blue-500" : "text-zinc-700 hover:text-amber-300/70"}"
                    >
                        <svg class="${starSizeClass} fill-current" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 01.951-.69l1.07-3.292z"/></svg>
                    </button>
                `;
            }).join("") + (myRating > 0 ? `
                <button 
                    type="button" 
                    data-clear-rate-key="${bKey}"
                    title="Dé-noter ce groupe (revenir à 0 étoile)"
                    class="clear-rate-btn ml-0.5 ${zoomed ? "px-1.5 text-sm" : "px-0.5 sm:px-1 text-[10px] sm:text-[11px]"} rounded font-bold text-zinc-500 hover:text-red-400 hover:bg-zinc-800 transition cursor-pointer"
                >×</button>
            ` : "");

            const fansInlineHtml = roFans.length > 0
                ? `<div class="relative group/fans inline-flex items-center">
                    <span class="inline-flex items-center gap-0.5 ${zoomed ? "px-2 py-1 text-xs" : "px-1 sm:px-1.5 py-0.5 text-[9px] sm:text-[10px]"} rounded bg-zinc-800/90 border border-zinc-700/80 font-bold text-zinc-200" title="Dans le RO de : ${escapeHtml(roFans.join(', '))}">
                        <svg class="${zoomed ? "w-3.5 h-3.5" : "w-2.5 h-2.5 sm:w-3 sm:h-3"} text-red-400 shrink-0" fill="currentColor" viewBox="0 0 20 20"><path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z"/></svg>
                        <span>${roFans.length}</span>
                    </span>
                    <div class="hidden group-hover/fans:flex flex-wrap gap-1 absolute bottom-full right-0 mb-1.5 w-max max-w-[190px] p-1.5 rounded-lg bg-zinc-950 border border-zinc-700 shadow-xl z-40 pointer-events-none">
                        ${roFans.map(nick => {
                            const isMe = state.currentUser && getUserDocId(nick) === myDocId;
                            return `<span class="px-1.5 py-0.2 rounded text-[9px] font-bold ${isMe ? "bg-red-600/25 text-red-300 border border-red-500/40" : "bg-zinc-800 text-zinc-300 border border-zinc-700"}">${escapeHtml(nick)}</span>`;
                        }).join("")}
                    </div>
                </div>`
                : "";

            const headlinerRing = isHiddenByMe
                ? "border-zinc-800/90 bg-zinc-950/60 opacity-45 grayscale hover:opacity-80 hover:grayscale-0 transition-all"
                : item.headliner
                    ? `${cfg.headlinerHighlight}${isInMyRo ? " ring-1 ring-red-500" : ""}`
                    : isInMyRo
                        ? "border-red-500/80 bg-gradient-to-br from-red-950/40 via-zinc-900 to-zinc-900 shadow-sm shadow-red-950/30"
                        : "border-zinc-800/80 bg-zinc-900/50 hover:bg-zinc-900";

            const trashActionHtml = isHiddenByMe
                ? `<button 
                    type="button"
                    data-trash-key="${bKey}"
                    title="Restaurer ce groupe dans le line-up"
                    class="toggle-trash-btn inline-flex items-center gap-1 ${zoomed ? "px-2 py-1 text-xs" : "px-1.5 py-0.5 text-[10px]"} rounded font-bold bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/40 transition cursor-pointer"
                >
                    <svg class="${zoomed ? "w-3.5 h-3.5" : "w-2.5 h-2.5"}" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"></path></svg>
                    <span>Restaurer</span>
                </button>`
                : `<button 
                    type="button"
                    data-trash-key="${bKey}"
                    title="Masquer ce groupe (envoyer à la poubelle)"
                    class="toggle-trash-btn ${zoomed ? "p-1.5" : "p-1"} rounded text-zinc-500 hover:text-red-400 hover:bg-zinc-800 border border-transparent hover:border-zinc-700 transition cursor-pointer"
                >
                    <svg class="${zoomed ? "w-4 h-4" : "w-3 h-3"}" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                </button>`;

            const stampRank = myHeart === "red" ? "1" : myHeart === "pink" ? "2" : myHeart === "gray" ? "3" : "";
            const stampCornerClasses = myHeart === "red"
                ? "border-red-500 bg-red-950/85 text-red-400"
                : myHeart === "pink"
                    ? "border-pink-500 bg-pink-950/85 text-pink-400"
                    : "border-zinc-400 bg-zinc-900/90 text-zinc-300";

            const cornerStampHtml = stampRank
                ? `<button
                    type="button"
                    data-stamp-toggle="${bKey}"
                    title="${escapeHtml(HEART_STAMPS[myHeart].label)} (cliquer pour changer)"
                    class="stamp-trigger-btn absolute ${zoomed ? "right-3 top-14 text-xs px-2 py-0.5" : "right-2 top-[26px] text-[10px] px-1.5 py-0.2"} -rotate-12 z-10 rounded border-2 ${stampCornerClasses} font-black tracking-wider shadow-md cursor-pointer hover:scale-105 transition"
                >♥ ${stampRank}</button>`
                : "";

            // Invitation discrète à tamponner : seulement si le groupe est en clash dans mon RO et pas encore tamponné
            const clashList = myRoClashes.get(bKey) || [];
            const clashHintHtml = !stampRank && clashList.length > 0
                ? `<button type="button" data-stamp-toggle="${bKey}" title="Clash avec ${escapeHtml(clashList.join(", "))} : tamponner pour choisir (1 Rouge / 2 Rose / 3 Gris)" class="stamp-trigger-btn shrink-0 px-0.5 ${zoomed ? "text-sm" : "text-[11px]"} leading-none text-red-400/70 hover:text-red-300 cursor-pointer">⚡</button>`
                : "";

            const stampPopoverTop = zoomed ? "top-24" : (isTimeline ? "top-[20px]" : "top-[44px]");
            const stampPopoverHtml = `
                <div data-stamp-menu="${bKey}" class="stamp-popover hidden absolute ${zoomed ? "left-3" : "left-2"} ${stampPopoverTop} z-40 flex items-center gap-1 p-1 rounded-lg bg-zinc-950 border border-zinc-700 shadow-2xl">
                    ${HEART_COLORS.map((color, idx) => {
                        const cfgH = HEART_STAMPS[color];
                        const isLit = myHeart === color;
                        return `
                            <button
                                type="button"
                                data-heart-key="${bKey}"
                                data-heart-color="${color}"
                                title="${cfgH.label}"
                                class="toggle-heart-btn ${zoomed ? "px-2 py-1 text-xs" : "px-1.5 py-0.5 text-[10px]"} rounded border font-black transition cursor-pointer ${isLit ? cfgH.btnActive : "bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-600"}"
                            >♥ ${idx + 1}</button>
                        `;
                    }).join("")}
                    ${myHeart ? `<button type="button" data-heart-key="${bKey}" data-heart-color="${myHeart}" title="Retirer le tampon" class="toggle-heart-btn ${zoomed ? "px-2 py-1 text-xs" : "px-1.5 py-0.5 text-[10px]"} rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 font-bold cursor-pointer">✕</button>` : ""}
                </div>
            `;

            const commentTitle = myComment
                ? `Ton commentaire : "${myComment}" (cliquer pour éditer / voir la bande)`
                : crewCommentCount > 0
                    ? `${crewCommentCount} commentaire${crewCommentCount > 1 ? "s" : ""} de la bande`
                    : "Ajouter un commentaire / souvenir après le concert";

            const deezerLinkAttrs = IS_ANDROID ? "" : `target="_blank" rel="noopener noreferrer"`;
            const actionIconClass = zoomed ? "w-4 h-4" : "w-3 h-3";
            const actionHfIconClass = zoomed ? "w-4 h-4" : "w-3.5 h-3.5";
            const actionPadClass = zoomed ? "py-2" : "py-1";
            const actionsRowHtml = `
                        <a 
                            href="${hfUrl}" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            title="Descriptif officiel Hellfest : ${escapeHtml(item.band)}"
                            aria-label="Descriptif officiel Hellfest : ${escapeHtml(item.band)}"
                            class="flex-1 min-w-0 inline-flex items-center justify-center ${actionPadClass} rounded-md bg-transparent hover:bg-transparent border border-transparent transition"
                        >
                            <img src="hellfest-h-32.png" alt="Hellfest" class="${actionHfIconClass} object-contain shrink-0">
                        </a>
                        <a 
                            href="${wikiUrl}" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            title="Rechercher ${escapeHtml(item.band)} sur Wikipédia"
                            aria-label="Rechercher ${escapeHtml(item.band)} sur Wikipédia"
                            class="flex-1 min-w-0 inline-flex items-center justify-center ${actionPadClass} rounded-md bg-transparent hover:bg-transparent text-zinc-300 hover:text-white border border-transparent transition"
                        >
                            <svg class="${actionIconClass} shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
                                <circle cx="12" cy="12" r="9.5"/>
                                <ellipse cx="12" cy="12" rx="4.2" ry="9.5"/>
                                <path d="M3 9h18M3 15h18"/>
                                <path d="M16.5 4.2l2.2-1.2 1.8 2.2-1.5 2" stroke-linecap="round" stroke-linejoin="round"/>
                            </svg>
                        </a>
                        <a 
                            href="${dzUrl}" 
                            ${deezerLinkAttrs}
                            title="Rechercher ${escapeHtml(item.band)} sur Deezer"
                            aria-label="Rechercher ${escapeHtml(item.band)} sur Deezer"
                            class="flex-1 min-w-0 inline-flex items-center justify-center ${actionPadClass} rounded-md bg-transparent hover:bg-transparent text-purple-300 hover:text-purple-200 border border-transparent transition"
                        >
                            <svg class="${actionIconClass} fill-current shrink-0" viewBox="0 0 24 24">
                                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                            </svg>
                        </a>
                        <a 
                            href="${ytUrl}" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            title="Rechercher ${escapeHtml(item.band)} live sur YouTube (Titre phare : ${escapeHtml(item.song)})"
                            aria-label="Rechercher ${escapeHtml(item.band)} live sur YouTube"
                            class="flex-1 min-w-0 inline-flex items-center justify-center ${actionPadClass} rounded-md bg-transparent hover:bg-transparent text-red-400 hover:text-red-300 border border-transparent transition"
                        >
                            <svg class="${actionIconClass} fill-current shrink-0" viewBox="0 0 24 24">
                                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 23.498 6.186zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                            </svg>
                        </a>
                        <span class="w-px ${zoomed ? "h-5" : "h-4"} bg-zinc-800 shrink-0"></span>
                        <button
                            type="button"
                            data-seen-key="${bKey}"
                            title="${isSeenByMe ? "Concert vu (cliquer pour annuler)" : "Marquer comme vu après le concert"}${crewSeenCount > 0 ? ` • Vu par ${crewSeenCount}` : ""}"
                            aria-label="Concert vu"
                            class="toggle-seen-btn flex-1 min-w-0 inline-flex items-center justify-center ${actionPadClass} rounded-md border ${zoomed ? "text-xs" : "text-[10px]"} font-bold transition cursor-pointer ${isSeenByMe ? "bg-emerald-600/25 text-emerald-300 border-emerald-500/60" : "bg-zinc-900/70 hover:bg-zinc-800 text-zinc-500 hover:text-zinc-200 border-zinc-800"}"
                        >
                            <svg class="${actionIconClass} shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"></path></svg>
                        </button>
                        <button
                            type="button"
                            data-comment-key="${bKey}"
                            title="${escapeHtml(commentTitle)}"
                            aria-label="Commentaire concert"
                            class="open-comment-btn flex-1 min-w-0 inline-flex items-center justify-center gap-0.5 ${actionPadClass} rounded-md border ${zoomed ? "text-xs" : "text-[10px]"} font-bold transition cursor-pointer ${myComment ? "bg-sky-500/20 text-sky-300 border-sky-500/50" : crewCommentCount > 0 ? "bg-zinc-800 text-zinc-200 border-zinc-600" : "bg-zinc-900/70 hover:bg-zinc-800 text-zinc-500 hover:text-zinc-200 border-zinc-800"}"
                        >
                            <svg class="${actionIconClass} shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"></path></svg>
                            ${crewCommentCount > 0 ? `<span class="leading-none">${crewCommentCount}</span>` : ""}
                        </button>
            `;

            if (zoomed) {
                const crewChipsHtml = roFans.length > 0
                    ? `<div class="flex flex-wrap gap-1 pt-1">
                        ${roFans.map(nick => {
                            const isMe = state.currentUser && getUserDocId(nick) === myDocId;
                            return `<span class="px-2 py-0.5 rounded text-[11px] font-bold ${isMe ? "bg-red-600/25 text-red-300 border border-red-500/40" : "bg-zinc-800 text-zinc-300 border border-zinc-700"}">${escapeHtml(nick)}</span>`;
                        }).join("")}
                    </div>`
                    : "";

                return `
                    <article class="relative rounded-xl border ${headlinerRing} border-l-4 ${cfg.borderAccent} p-4 flex flex-col gap-3">
                        ${cornerStampHtml}
                        ${stampPopoverHtml}
                        <div class="flex items-center justify-between gap-2 pb-2 border-b border-zinc-800/80">
                            <div class="flex items-center gap-2 min-w-0">
                                <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[11px] font-extrabold uppercase tracking-wider shrink-0 ${cfg.badge}">
                                    <span class="w-1.5 h-1.5 rounded-full ${cfg.dot}"></span>
                                    <span>${escapeHtml(item.stage)}</span>
                                </span>
                                <span class="text-xs font-semibold text-zinc-400 truncate">${escapeHtml(item.day)}</span>
                            </div>
                            <div class="flex items-center gap-2 shrink-0">
                                ${getBandFlagHtml(item.band)}
                                ${trashActionHtml}
                            </div>
                        </div>

                        <div class="min-w-0 space-y-1.5 ${stampRank ? "pr-14" : ""}">
                            <h4 class="font-bold text-lg text-white leading-snug">${escapeHtml(item.band)}</h4>
                            <div class="flex flex-wrap items-center gap-2">
                                ${item.start && item.end ? `<button type="button" data-stamp-toggle="${bKey}" class="stamp-trigger-btn shrink-0 text-xs font-bold text-zinc-200 bg-zinc-800/90 hover:bg-zinc-700 border border-zinc-700/70 hover:border-red-500/60 px-2 py-0.5 rounded tabular-nums cursor-pointer transition" title="Cliquer pour tamponner (Choix 1 Rouge / 2 Rose / 3 Gris)">${escapeHtml(item.start)}–${escapeHtml(item.end)}</button>` : ""}
                                ${clashHintHtml}
                                <span class="text-xs text-zinc-300">${escapeHtml(item.style)}</span>
                            </div>
                            ${item.song ? `<p class="text-xs text-zinc-400">♪ ${escapeHtml(item.song)}</p>` : ""}
                        </div>

                        <div class="pt-2.5 border-t border-zinc-800/70 space-y-2">
                            <div class="flex items-center justify-between gap-2">
                                <div class="flex items-center gap-0.5 min-w-0" title="Ta note (clique pour noter)">
                                    ${starsHtml}
                                </div>
                                <div class="flex items-center gap-1.5 shrink-0">
                                    ${fansInlineHtml}
                                    ${!isHiddenByMe ? `
                                    <button 
                                        type="button" 
                                        data-ro-key="${bKey}"
                                        title="${isInMyRo ? "Retirer du Running Order" : "Ajouter au Running Order"}"
                                        class="toggle-ro-btn inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold border transition cursor-pointer ${isInMyRo ? "bg-red-600 text-white border-red-500 shadow-sm" : "bg-zinc-800/80 hover:bg-zinc-700 text-zinc-200 border-zinc-700"}"
                                    >
                                        <span>${isInMyRo ? "✓ RO" : "+ RO"}</span>
                                    </button>` : ""}
                                </div>
                            </div>
                            ${crewChipsHtml}
                        </div>

                        <div class="flex items-center gap-1.5 pt-2 border-t border-zinc-800/70">
                            ${actionsRowHtml}
                        </div>
                    </article>
                `;
            }

            if (isTimeline) {
                // Carte placée selon l'horaire : hauteur proportionnelle à la durée du set
                const sMin = parseFestivalTimeToMinutes(item.start);
                const eMin = parseFestivalTimeToMinutes(item.end);
                const top = (sMin - dayStartMin) * TIMELINE_PX_PER_MIN;
                const height = Math.max(36, (eMin - sMin) * TIMELINE_PX_PER_MIN - 2);
                // Tampon : badge en ligne (le tampon en coin ne tient pas dans une carte courte)
                const inlineStampHtml = stampRank
                    ? `<button type="button" data-stamp-toggle="${bKey}" title="${escapeHtml(HEART_STAMPS[myHeart].label)} (cliquer pour changer)" class="stamp-trigger-btn shrink-0 px-1 rounded border ${stampCornerClasses} text-[9px] font-black cursor-pointer">♥${stampRank}</button>`
                    : "";
                const roBtnHtml = !isHiddenByMe
                    ? `<button type="button" data-ro-key="${bKey}" title="${isInMyRo ? "Retirer du Running Order" : "Ajouter au Running Order"}" class="toggle-ro-btn shrink-0 ml-auto px-1 rounded text-[9px] font-bold border transition cursor-pointer ${isInMyRo ? "bg-red-600 text-white border-red-500" : "bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 border-zinc-700"}">${isInMyRo ? "✓ RO" : "+ RO"}</button>`
                    : "";
                return `
                    <article data-zoom-band="${bKey}" class="timeline-band-card group absolute inset-x-0 rounded-md border ${headlinerRing} border-l-[3px] ${cfg.borderAccent} transition-colors hover:border-zinc-600 cursor-pointer sm:cursor-default" style="top:${top}px;height:${height}px">
                        ${stampPopoverHtml}
                        <div class="h-full overflow-hidden px-1.5 py-1 flex flex-col gap-1">
                            <div class="flex items-center gap-1 min-w-0">
                                <h4 class="font-bold text-xs text-white leading-tight truncate min-w-0" title="${escapeHtml(item.band)}">${escapeHtml(item.band)}</h4>
                                <span class="ml-auto shrink-0 flex items-center gap-1">${getBandFlagHtml(item.band)}${trashActionHtml}</span>
                            </div>
                            <div class="flex items-center gap-1 min-w-0">
                                <button type="button" data-stamp-toggle="${bKey}" class="stamp-trigger-btn shrink-0 text-[9px] font-bold text-zinc-200 bg-zinc-800/90 hover:bg-zinc-700 border border-zinc-700/70 hover:border-red-500/60 px-1 rounded tabular-nums cursor-pointer transition" title="Cliquer pour tamponner (Choix 1 Rouge / 2 Rose / 3 Gris)">${escapeHtml(item.start)}–${escapeHtml(item.end)}</button>
                                ${clashHintHtml}
                                ${inlineStampHtml}
                                ${roBtnHtml}
                            </div>
                            <div class="flex items-center gap-0 min-w-0">
                                ${starsHtml}
                                ${avgRating ? `<span class="ml-0.5 text-[9px] font-bold text-amber-400/90 tabular-nums">${avgRating}★</span>` : ""}
                            </div>
                            <div class="flex items-center gap-1">
                                ${actionsRowHtml}
                            </div>
                        </div>
                    </article>
                `;
            }

            return `
                <article class="group relative h-[118px] rounded-lg border ${headlinerRing} border-l-[3px] ${cfg.borderAccent} px-2 sm:px-3 py-2 flex flex-col justify-between transition-colors hover:border-zinc-600">
                    ${cornerStampHtml}
                    ${stampPopoverHtml}
                    <div class="min-w-0">
                        <div class="flex items-center justify-between gap-1 sm:gap-1.5">
                            <h4 class="font-bold text-xs sm:text-sm text-white leading-tight truncate group-hover:text-red-400 transition" title="${escapeHtml(item.band)}">
                                ${escapeHtml(item.band)}
                            </h4>
                            <div class="flex items-center gap-1 sm:gap-1.5 shrink-0">
                                ${getBandFlagHtml(item.band)}
                                ${trashActionHtml}
                            </div>
                        </div>
                        <div class="flex items-center gap-1 sm:gap-1.5 mt-0.5 min-w-0 ${stampRank ? "pr-11" : ""}">
                            ${item.start && item.end ? `<button type="button" data-stamp-toggle="${bKey}" class="stamp-trigger-btn shrink-0 text-[9px] sm:text-[10px] font-bold text-zinc-200 bg-zinc-800/90 hover:bg-zinc-700 border border-zinc-700/70 hover:border-red-500/60 px-1 sm:px-1.5 rounded tabular-nums cursor-pointer transition" title="Cliquer pour tamponner (Choix 1 Rouge / 2 Rose / 3 Gris)">${escapeHtml(item.start)}–${escapeHtml(item.end)}</button>` : ""}
                            ${clashHintHtml}
                            <p class="text-[10px] sm:text-[11px] text-zinc-400 truncate min-w-0" title="${escapeHtml(item.style)} • ♪ ${escapeHtml(item.song)}">
                                ${escapeHtml(item.style)}
                            </p>
                        </div>
                    </div>

                    <div class="pt-1.5 border-t border-zinc-800/70">
                        <div class="flex items-center justify-between gap-1 h-5">
                            <div class="flex items-center gap-0 sm:gap-0.5 min-w-0" title="Ta note (clique pour noter)">
                                ${starsHtml}
                                ${avgRating ? `<span class="ml-1 text-[10px] font-bold text-amber-400/90 tabular-nums" title="Moyenne de la bande (${ratingsValues.length} vote${ratingsValues.length > 1 ? "s" : ""})">${avgRating}★</span>` : ""}
                            </div>
                            <div class="flex items-center gap-1 shrink-0">
                                ${fansInlineHtml}
                                ${!isHiddenByMe ? `
                                <button 
                                    type="button" 
                                    data-ro-key="${bKey}"
                                    title="${isInMyRo ? "Retirer du Running Order" : "Ajouter au Running Order"}"
                                    class="toggle-ro-btn inline-flex items-center gap-1 px-1 sm:px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] font-bold border transition cursor-pointer ${isInMyRo ? "bg-red-600 text-white border-red-500 shadow-sm" : "bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 border-zinc-700"}"
                                >
                                    <span>${isInMyRo ? "✓ RO" : "+ RO"}</span>
                                </button>` : ""}
                            </div>
                        </div>
                    </div>

                    <div class="flex items-center gap-1 pt-1.5 border-t border-zinc-800/70">
                        ${actionsRowHtml}
                    </div>
                </article>
            `;
        }

        function bindCardActionListeners(rootEl) {
            if (!rootEl) return;

            rootEl.querySelectorAll(".rate-star-btn").forEach(btn => {
                btn.addEventListener("click", () => {
                    handleRateBand(btn.getAttribute("data-rate-key"), Number(btn.getAttribute("data-rate-val")));
                });
            });

            rootEl.querySelectorAll(".clear-rate-btn").forEach(btn => {
                btn.addEventListener("click", () => {
                    handleClearBandRating(btn.getAttribute("data-clear-rate-key"));
                });
            });

            rootEl.querySelectorAll(".toggle-ro-btn").forEach(btn => {
                btn.addEventListener("click", () => {
                    handleToggleRunningOrder(btn.getAttribute("data-ro-key"));
                });
            });

            rootEl.querySelectorAll(".toggle-trash-btn").forEach(btn => {
                btn.addEventListener("click", () => {
                    handleToggleTrash(btn.getAttribute("data-trash-key"));
                });
            });

            rootEl.querySelectorAll(".stamp-trigger-btn").forEach(btn => {
                btn.addEventListener("click", (e) => {
                    e.stopPropagation();
                    const bKey = btn.getAttribute("data-stamp-toggle");
                    const targetMenu = rootEl.querySelector(`.stamp-popover[data-stamp-menu="${bKey}"]`);
                    const wasHidden = targetMenu?.classList.contains("hidden");
                    document.querySelectorAll(".stamp-popover").forEach(m => m.classList.add("hidden"));
                    if (targetMenu && wasHidden) {
                        targetMenu.classList.remove("hidden");
                    }
                });
            });

            rootEl.querySelectorAll(".toggle-heart-btn").forEach(btn => {
                btn.addEventListener("click", (e) => {
                    e.stopPropagation();
                    document.querySelectorAll(".stamp-popover").forEach(m => m.classList.add("hidden"));
                    handleToggleHeart(btn.getAttribute("data-heart-key"), btn.getAttribute("data-heart-color"));
                });
            });

            rootEl.querySelectorAll(".toggle-seen-btn").forEach(btn => {
                btn.addEventListener("click", () => {
                    handleToggleSeen(btn.getAttribute("data-seen-key"));
                });
            });

            rootEl.querySelectorAll(".open-comment-btn").forEach(btn => {
                btn.addEventListener("click", () => {
                    openCommentModal(btn.getAttribute("data-comment-key"));
                });
            });

            if (rootEl === lineupContainerEl) {
                rootEl.querySelectorAll(".timeline-band-card[data-zoom-band]").forEach(card => {
                    card.addEventListener("click", (e) => {
                        if (window.innerWidth >= 640 || state.viewMode !== "timeline") return;
                        e.preventDefault();
                        e.stopPropagation();
                        openTileZoomModal(card.getAttribute("data-zoom-band"));
                    }, true);
                });
            }
        }

        function renderTileZoomModal() {
            if (!tileZoomModalEl || !tileZoomContentEl || !zoomedBandKey) return;
            const item = LINEUP_DATA.find(b => getBandKey(b) === zoomedBandKey);
            if (!item) {
                closeTileZoomModal();
                return;
            }
            const myDocId = state.currentUser ? getUserDocId(state.currentUser) : null;
            const myUserObj = myDocId ? state.allUsersData[myDocId] : null;
            const allUsersList = Object.values(state.allUsersData);
            const myRoClashes = getDayConflicts(
                LINEUP_DATA.filter(b => b.day === item.day && myUserObj?.runningOrder?.[getBandKey(b)])
            );
            tileZoomContentEl.innerHTML = renderBandCardHtml(item, {
                myDocId,
                myUserObj,
                allUsersList,
                myRoClashes,
                zoomed: true
            });
            bindCardActionListeners(tileZoomContentEl);
        }

        function openTileZoomModal(bKey) {
            if (!tileZoomModalEl || !tileZoomContentEl) return;
            zoomedBandKey = bKey;
            renderTileZoomModal();
            tileZoomModalEl.classList.remove("hidden");
        }

        function closeTileZoomModal() {
            zoomedBandKey = null;
            if (tileZoomModalEl) tileZoomModalEl.classList.add("hidden");
            if (tileZoomContentEl) tileZoomContentEl.innerHTML = "";
        }

        // Rendu principal du line-up filtré
        
        function renderLineup() {
            const previousScrollLeft = lineupContainerEl.querySelector(".stages-track")?.scrollLeft ?? 0;
            const myDocId = state.currentUser ? getUserDocId(state.currentUser) : null;
            const myUserObj = myDocId ? state.allUsersData[myDocId] : null;
            const allUsersList = Object.values(state.allUsersData);
            const isTrashView = state.roFilter === "trash";

            if (trashBannerEl) {
                trashBannerEl.classList.toggle("hidden", !isTrashView);
            }

            const filtered = filterLineupBands();

            visibleCountEl.textContent = filtered.length;
            if (applyMobileFiltersBtn) {
                applyMobileFiltersBtn.textContent = `Voir les ${filtered.length} groupe${filtered.length > 1 ? "s" : ""}`;
            }

            const activeFilterCount =
                (state.selectedDay !== "Tous" ? 1 : 0) +
                state.selectedStages.size +
                (state.roFilter !== "all" ? 1 : 0) +
                state.ratingFilters.size +
                state.heartFilters.size +
                (state.showTrashInline ? 1 : 0);

            if (mobileActiveFiltersBadge) {
                mobileActiveFiltersBadge.textContent = activeFilterCount;
                mobileActiveFiltersBadge.classList.toggle("hidden", activeFilterCount === 0);
            }

            const hasActiveFilter = activeFilterCount > 0 || state.searchQuery.trim() !== "";
            resetFiltersBtn.classList.toggle("invisible", !hasActiveFilter);
            resetFiltersBtn.classList.toggle("opacity-0", !hasActiveFilter);
            resetFiltersBtn.classList.toggle("pointer-events-none", !hasActiveFilter);
            clearSearchBtn.classList.toggle("hidden", state.searchQuery.length === 0);

            if (filtered.length === 0) {
                lineupContainerEl.innerHTML = "";
                lineupContainerEl.classList.add("hidden");
                if (stageJumpBarEl) stageJumpBarEl.classList.add("hidden");
                emptyStateEl.classList.remove("hidden");
                if (isTrashView) {
                    emptyTitleEl.textContent = "La poubelle est vide";
                    emptyDescEl.textContent = "Aucun groupe masqué pour le moment. Clique sur l'icône poubelle d'une carte pour masquer un groupe.";
                } else if (state.ratingFilters.size > 0) {
                    const starsText = Array.from(state.ratingFilters).sort((a, b) => a - b).map(s => `${s}★`).join(" ou ");
                    emptyTitleEl.textContent = `Aucun groupe noté ${starsText}`;
                    emptyDescEl.textContent = "Clique sur d'autres étoiles ou réinitialise les filtres pour revoir l'ensemble du line-up.";
                } else {
                    emptyTitleEl.textContent = "Aucun groupe ne correspond à ta recherche";
                    emptyDescEl.textContent = "Essaie un autre mot-clé, un autre style musical ou réinitialise les filtres actifs.";
                }
                if (zoomedBandKey) {
                    if (state.viewMode !== "timeline" || window.innerWidth >= 640) {
                        closeTileZoomModal();
                    } else {
                        renderTileZoomModal();
                    }
                }
                return;
            }

            emptyStateEl.classList.add("hidden");
            lineupContainerEl.classList.remove("hidden");
            if (stageJumpBarEl) stageJumpBarEl.classList.remove("hidden");

            const daysToRender = state.selectedDay === "Tous"
                ? DAYS_LIST.slice(1)
                : [state.selectedDay];

            // Scènes présentes dans les résultats après application de tous les filtres
            const visibleStages = STAGE_ORDER.filter(stageName =>
                filtered.some(item => item.stage === stageName)
            );

            let htmlOutput = "";

            daysToRender.forEach(dayName => {
                const dayBands = filtered.filter(b => b.day === dayName);
                if (dayBands.length === 0) return;

                let stagesHtml = "";

                // Vue horaires : plage de la journée arrondie à l'heure (après minuit = lendemain, cf. parseFestivalTimeToMinutes)
                const isTimeline = state.viewMode === "timeline";
                const timedDayBands = dayBands.filter(b =>
                    parseFestivalTimeToMinutes(b.start) !== null && parseFestivalTimeToMinutes(b.end) !== null
                );
                const dayStartMin = timedDayBands.length
                    ? Math.floor(Math.min(...timedDayBands.map(b => parseFestivalTimeToMinutes(b.start))) / 60) * 60
                    : 0;
                const dayEndMin = timedDayBands.length
                    ? Math.ceil(Math.max(...timedDayBands.map(b => parseFestivalTimeToMinutes(b.end))) / 60) * 60
                    : 0;
                const timelineHeight = (dayEndMin - dayStartMin) * TIMELINE_PX_PER_MIN;

                // Clashs entre groupes de MON Running Order (tout le line-up du jour, indépendamment des filtres) :
                // c'est là que le tampon sert, pour dire quel groupe on préfère.
                const myRoClashes = getDayConflicts(
                    LINEUP_DATA.filter(b => b.day === dayName && myUserObj?.runningOrder?.[getBandKey(b)])
                );

                // On conserve les mêmes colonnes pour tous les jours
                visibleStages.forEach(stageName => {
                    // En vue horaires, seuls les groupes ayant un horaire peuvent être placés
                    const stageBands = dayBands.filter(b => b.stage === stageName && (!isTimeline || timedDayBands.includes(b)));

                    const cfg = STAGES_CONFIG[stageName];

                    const cardsHtml = stageBands.map(item => renderBandCardHtml(item, {
                        myDocId,
                        myUserObj,
                        allUsersList,
                        myRoClashes,
                        isTimeline,
                        dayStartMin
                    })).join("");
                    // Corps de colonne : liste en vue condensée, axe horaire (lignes toutes les heures) en vue horaires
                    const columnBodyHtml = isTimeline
                        ? `<div class="timeline-stage-body relative" style="height:${timelineHeight}px;background-image:repeating-linear-gradient(to bottom, rgba(63,63,70,0.55) 0, rgba(63,63,70,0.55) 1px, transparent 1px, transparent ${60 * TIMELINE_PX_PER_MIN}px)">${cardsHtml}</div>`
                        : `<div class="flex flex-col gap-1.5">${cardsHtml}</div>`;
                    // Sur mobile : exactement 2 colonnes visibles côte à côte (gap-2 = 0.5rem, ruler = 2.25rem)
                    const columnWidthClass = isTimeline
                        ? "w-[calc((100%-3.25rem)/2)] sm:w-52"
                        : "w-[calc((100%-0.5rem)/2)] sm:w-64";

                    stagesHtml += `
                        <div data-stage-col="${escapeHtml(stageName)}" class="stage-column snap-start ${columnWidthClass} shrink-0 flex flex-col rounded-xl bg-zinc-950/60 border border-zinc-800/80 p-1.5 sm:p-2 space-y-2">
                            <div class="flex items-center justify-between gap-1.5 sm:gap-2 pb-1.5 border-b border-zinc-800/80">
                                <div class="inline-flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2 py-0.5 rounded-md border text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider min-w-0 ${cfg.badge}">
                                    <span class="w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}"></span>
                                    <span class="truncate">${escapeHtml(stageName)}</span>
                                </div>
                                <span class="text-[10px] sm:text-[11px] text-zinc-500 font-medium shrink-0">${stageBands.length} gr.</span>
                            </div>
                            ${columnBodyHtml}
                        </div>
                    `;
                });

                // Vue horaires : règle des heures, collée à gauche pendant le défilement horizontal.
                // Son en-tête vide a la même hauteur que l'en-tête des colonnes pour aligner les heures.
                const rulerHtml = isTimeline ? `
                    <div class="timeline-ruler sticky left-0 z-30 w-9 shrink-0 flex flex-col p-2 pl-0 pr-1 space-y-2 bg-zinc-950/95 rounded-r-lg">
                        <div class="h-[27px]"></div>
                        <div class="relative" style="height:${timelineHeight}px">
                            ${Array.from({ length: (dayEndMin - dayStartMin) / 60 + 1 }, (_, i) => `
                                <span class="absolute right-0 -translate-y-1/2 text-[9px] font-bold text-zinc-500 tabular-nums" style="top:${i * 60 * TIMELINE_PX_PER_MIN}px">${formatMinutesLabel(dayStartMin + i * 60)}</span>
                            `).join("")}
                        </div>
                    </div>` : "";

                htmlOutput += `
                    <section class="stage-day-section space-y-2.5">
                        <div class="flex items-center justify-between border-b border-zinc-800 pb-2">
                            <h2 class="font-metal text-lg sm:text-xl font-black uppercase tracking-wider text-white flex items-center gap-2.5">
                                <span class="w-1 h-5 rounded-full bg-red-600 inline-block"></span>
                                ${escapeHtml(dayName)}
                            </h2>
                            <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-400">
                                ${dayBands.length} groupe${dayBands.length > 1 ? "s" : ""}
                            </span>
                        </div>

                        <div class="stages-track snap-x snap-mandatory sm:snap-none flex items-stretch gap-2 sm:gap-2.5 overflow-x-auto no-scrollbar pb-1 ${isTimeline ? "scroll-pl-11 sm:scroll-pl-[2.875rem]" : ""}">
                            ${rulerHtml}
                            ${stagesHtml}
                        </div>
                    </section>
                `;
            });

            lineupContainerEl.innerHTML = htmlOutput;

            // Restaurer la position horizontale sur toutes les journées
            const newTracks = lineupContainerEl.querySelectorAll(".stages-track");

            newTracks.forEach(track => {
                track.scrollLeft = previousScrollLeft;
            });

            initStageNavigation();

            // Nouvelle restauration après le calcul de la mise en page
            requestAnimationFrame(() => {
                newTracks.forEach(track => {
                    track.scrollLeft = previousScrollLeft;
                });

                updateJumpBarState();
            });

            bindCardActionListeners(lineupContainerEl);

            if (zoomedBandKey) {
                if (state.viewMode !== "timeline" || window.innerWidth >= 640) {
                    closeTileZoomModal();
                } else {
                    renderTileZoomModal();
                }
            }
        }


        // Navigation rapide entre les scènes & Cliquer-Glisser synchronisé
        let isSyncingTracks = false;
        let activeTouchTrack = null;
        let syncUnlockTimer = null;

        function syncAllTracksScroll(targetLeft, smooth = false, sourceTrack = null) {
            const tracks = Array.from(document.querySelectorAll(".stages-track"));
            if (tracks.length === 0) return;
            isSyncingTracks = true;
            if (syncUnlockTimer) clearTimeout(syncUnlockTimer);

            tracks.forEach(t => {
                if (t === sourceTrack) return;
                if (smooth) {
                    t.scrollTo({ left: targetLeft, behavior: "smooth" });
                } else {
                    t.scrollLeft = targetLeft;
                }
            });

            if (smooth) {
                syncJumpPillsScroll(targetLeft, true);
            }

            syncUnlockTimer = setTimeout(() => {
                isSyncingTracks = false;
                updateJumpBarState(!smooth);
            }, smooth ? 360 : 40);
        }

        // Position de défilement qui amène une colonne en tête, en laissant la place à la règle des heures (vue horaires)
        function getColumnScrollLeft(track, col) {
            const ruler = track.querySelector(".timeline-ruler");
            const gap = ruler ? (parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 8) : 0;
            const rulerSpace = ruler ? ruler.offsetWidth + gap : 0;
            return Math.max(0, col.offsetLeft - track.offsetLeft - rulerSpace);
        }

        function syncJumpPillsScroll(trackScrollLeft, smooth = false) {
            if (!stageJumpPillsEl) return;
            const maxPillsScroll = stageJumpPillsEl.scrollWidth - stageJumpPillsEl.clientWidth;
            if (maxPillsScroll <= 2) return;

            const tracks = Array.from(document.querySelectorAll(".stages-track"));
            if (tracks.length === 0) return;
            const refTrack = activeTouchTrack && tracks.includes(activeTouchTrack) ? activeTouchTrack : tracks[0];
            const cols = Array.from(refTrack.querySelectorAll(".stage-column"));
            const pills = Array.from(stageJumpPillsEl.querySelectorAll("[data-jump-stage]"));
            if (cols.length === 0 || pills.length !== cols.length) return;

            const pillBaseLeft = pills[0].offsetLeft;
            const colOffsets = cols.map(col => getColumnScrollLeft(refTrack, col));
            const pillOffsets = pills.map(pill => pill.offsetLeft - pillBaseLeft);

            let targetPillsLeft = 0;
            if (trackScrollLeft <= colOffsets[0]) {
                targetPillsLeft = pillOffsets[0];
            } else if (trackScrollLeft >= colOffsets[colOffsets.length - 1]) {
                targetPillsLeft = pillOffsets[pillOffsets.length - 1];
            } else {
                for (let i = 0; i < colOffsets.length - 1; i++) {
                    const start = colOffsets[i];
                    const end = colOffsets[i + 1];
                    if (trackScrollLeft >= start && trackScrollLeft <= end) {
                        const t = end > start ? (trackScrollLeft - start) / (end - start) : 0;
                        targetPillsLeft = pillOffsets[i] + t * (pillOffsets[i + 1] - pillOffsets[i]);
                        break;
                    }
                }
            }

            targetPillsLeft = Math.max(0, Math.min(maxPillsScroll, targetPillsLeft));
            if (smooth) {
                stageJumpPillsEl.scrollTo({ left: targetPillsLeft, behavior: "smooth" });
            } else {
                stageJumpPillsEl.scrollLeft = targetPillsLeft;
            }
        }

        function updateJumpBarState(syncPills = true) {
            const tracks = Array.from(document.querySelectorAll(".stages-track"));
            if (tracks.length === 0 || !stageJumpBarEl) return;

            const refTrack = activeTouchTrack && tracks.includes(activeTouchTrack) ? activeTouchTrack : tracks[0];
            const maxScroll = refTrack.scrollWidth - refTrack.clientWidth;
            const hasOverflow = maxScroll > 4;

            if (jumpLeftBtn) jumpLeftBtn.disabled = !hasOverflow || refTrack.scrollLeft <= 4;
            if (jumpRightBtn) jumpRightBtn.disabled = !hasOverflow || refTrack.scrollLeft >= maxScroll - 4;

            if (syncPills) {
                syncJumpPillsScroll(refTrack.scrollLeft, false);
            }

            const trackRect = refTrack.getBoundingClientRect();
            const ruler = refTrack.querySelector(".timeline-ruler");
            const visibleLeft = trackRect.left + (ruler ? ruler.getBoundingClientRect().width : 0);
            const visibleStages = new Set();
            refTrack.querySelectorAll(".stage-column").forEach(col => {
                const colRect = col.getBoundingClientRect();
                const overlap = Math.min(colRect.right, trackRect.right) - Math.max(colRect.left, visibleLeft);
                if (overlap > colRect.width * 0.35) {
                    visibleStages.add(col.getAttribute("data-stage-col"));
                }
            });

            stageJumpPillsEl.querySelectorAll("[data-jump-stage]").forEach(pill => {
                const stg = pill.getAttribute("data-jump-stage");
                const isVis = visibleStages.has(stg);
                pill.classList.toggle("sm:ring-1", isVis);
                pill.classList.toggle("sm:ring-white/60", isVis);
                pill.classList.toggle("bg-zinc-800", isVis);
                pill.classList.toggle("text-white", isVis);
                pill.classList.toggle("opacity-60", !isVis);
            });
        }

        function initStageNavigation() {
            const tracks = Array.from(document.querySelectorAll(".stages-track"));
            if (tracks.length === 0 || !stageJumpPillsEl) return;

            const presentStages = STAGE_ORDER.filter(s => document.querySelector(`.stage-column[data-stage-col="${s}"]`));

            stageJumpPillsEl.innerHTML = presentStages.map(stageName => {
                const cfg = STAGES_CONFIG[stageName];
                return `
                    <button 
                        type="button" 
                        data-jump-stage="${escapeHtml(stageName)}"
                        class="shrink-0 w-[calc((100%-0.375rem)/2)] sm:w-auto inline-flex items-center justify-center gap-1 sm:gap-1.5 px-1.5 sm:px-2.5 py-1.5 rounded-md bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 text-[10px] font-bold uppercase tracking-wide sm:tracking-wider text-zinc-300 hover:text-white transition cursor-pointer"
                    >
                        <span class="w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}"></span>
                        <span class="truncate">${escapeHtml(stageName)}</span>
                    </button>
                `;
            }).join("");

            stageJumpPillsEl.querySelectorAll("[data-jump-stage]").forEach(btn => {
                btn.addEventListener("click", () => {
                    const targetStage = btn.getAttribute("data-jump-stage");
                    const firstTrack = tracks[0];
                    const targetCol = firstTrack.querySelector(`.stage-column[data-stage-col="${targetStage}"]`);
                    if (targetCol) {
                        const targetLeft = getColumnScrollLeft(firstTrack, targetCol);
                        syncAllTracksScroll(targetLeft, true);
                    }
                });
            });

            tracks.forEach(track => {
                track.addEventListener("touchstart", () => {
                    activeTouchTrack = track;
                }, { passive: true });

                track.addEventListener("touchend", () => {
                    setTimeout(() => {
                        if (activeTouchTrack === track) {
                            syncAllTracksScroll(track.scrollLeft, false, track);
                            activeTouchTrack = null;
                        }
                    }, 120);
                }, { passive: true });

                track.addEventListener("scroll", () => {
                    if (isSyncingTracks) return;
                    if (activeTouchTrack && activeTouchTrack !== track) return;
                    syncAllTracksScroll(track.scrollLeft, false, track);
                    updateJumpBarState(true);
                }, { passive: true });

                track.addEventListener("scrollend", () => {
                    if (isSyncingTracks) return;
                    if (activeTouchTrack && activeTouchTrack !== track) return;
                    updateJumpBarState(true);
                }, { passive: true });

                let isDown = false;
                let startX = 0;
                let startScrollLeft = 0;
                let hasMoved = false;

                track.addEventListener("mousedown", (e) => {
                    if (e.button !== 0) return;
                    if (e.target.closest("a, button, input")) return;
                    isDown = true;
                    hasMoved = false;
                    startX = e.pageX;
                    startScrollLeft = track.scrollLeft;
                });

                window.addEventListener("mousemove", (e) => {
                    if (!isDown) return;
                    const dx = e.pageX - startX;
                    if (Math.abs(dx) > 4) {
                        hasMoved = true;
                        track.classList.add("is-dragging");
                    }
                    if (hasMoved) {
                        e.preventDefault();
                        const nextLeft = startScrollLeft - dx * 1.15;
                        track.scrollLeft = nextLeft;
                        syncAllTracksScroll(track.scrollLeft, false, track);
                    }
                });

                window.addEventListener("mouseup", () => {
                    if (!isDown) return;
                    isDown = false;
                    setTimeout(() => track.classList.remove("is-dragging"), 10);
                });
            });

            requestAnimationFrame(() => updateJumpBarState(true));
        }

        if (jumpLeftBtn) {
            jumpLeftBtn.addEventListener("click", () => {
                const tracks = Array.from(document.querySelectorAll(".stages-track"));
                if (tracks.length === 0) return;
                const refTrack = tracks[0];
                const cols = Array.from(refTrack.querySelectorAll(".stage-column"));
                const currentLeft = refTrack.scrollLeft;

                let targetLeft = 0;
                for (let i = cols.length - 1; i >= 0; i--) {
                    const colOffset = getColumnScrollLeft(refTrack, cols[i]);
                    if (colOffset < currentLeft - 10) {
                        targetLeft = colOffset;
                        break;
                    }
                }
                syncAllTracksScroll(targetLeft, true);
            });
        }

        if (jumpRightBtn) {
            jumpRightBtn.addEventListener("click", () => {
                const tracks = Array.from(document.querySelectorAll(".stages-track"));
                if (tracks.length === 0) return;
                const refTrack = tracks[0];
                const cols = Array.from(refTrack.querySelectorAll(".stage-column"));
                const currentLeft = refTrack.scrollLeft;
                const maxScroll = refTrack.scrollWidth - refTrack.clientWidth;

                let targetLeft = maxScroll;
                for (let i = 0; i < cols.length; i++) {
                    const colOffset = getColumnScrollLeft(refTrack, cols[i]);
                    if (colOffset > currentLeft + 10) {
                        targetLeft = Math.min(maxScroll, colOffset);
                        break;
                    }
                }
                syncAllTracksScroll(targetLeft, true);
            });
        }

        window.addEventListener("resize", () => {
            updateJumpBarState(true);
            if (zoomedBandKey && window.innerWidth >= 640) closeTileZoomModal();
        }, { passive: true });

        function updateUI() {
            renderDayFilters();
            renderRoFilters();
            renderStageFilters();
            renderLineup();
            if (printModalEl && !printModalEl.classList.contains("hidden")) {
                renderPrintOutput();
            }
        }

        // Moteur d'organisation & rendu Impression / PDF par jour
        function getPrintScopeLabel() {
            const userSuffix = state.currentUser ? ` (${state.currentUser})` : "";
            if (printState.scope === "my-ro") return `Running Order${userSuffix}`;
            if (printState.scope === "group-ro") return "Choix de la bande";
            if (printState.scope === "all") return "Line-up complet";

            const parts = [];
            if (state.roFilter === "my-ro") parts.push(`Running Order${userSuffix}`);
            else if (state.roFilter === "group-ro") parts.push("Choix de la bande");
            else if (state.roFilter === "seen") parts.push(`Concerts vus${userSuffix}`);
            else if (state.roFilter === "unrated") parts.push("Pas encore notés");
            else if (state.roFilter === "trash") parts.push("Poubelle");
            else parts.push("Tous les groupes");

            if (state.ratingFilters.size > 0) {
                const stars = Array.from(state.ratingFilters).sort((a, b) => a - b).map(s => `${s}★`).join("/");
                parts.push(`Notes ${stars}`);
            }
            if (state.heartFilters.size > 0) {
                const hearts = Array.from(state.heartFilters).map(c => HEART_STAMPS[c] ? `♥ ${c}` : c).join("/");
                parts.push(hearts);
            }
            if (state.selectedStages.size > 0) {
                parts.push(`${state.selectedStages.size} scène${state.selectedStages.size > 1 ? "s" : ""}`);
            }
            if (state.searchQuery.trim()) {
                parts.push(`"${state.searchQuery.trim()}"`);
            }
            return parts.join(" • ");
        }

        function getPrintConfigAndBands() {
            const effectiveDay = printState.dayOverride === "active"
                ? state.selectedDay
                : printState.dayOverride;

            let filtered;
            if (printState.scope === "active") {
                filtered = filterLineupBands({ selectedDay: effectiveDay });
            } else {
                filtered = filterLineupBands({
                    selectedDay: effectiveDay,
                    selectedStages: new Set(),
                    roFilter: printState.scope === "all" ? "all" : printState.scope,
                    ratingFilters: new Set(),
                    heartFilters: new Set(),
                    showTrashInline: false,
                    searchQuery: ""
                });
            }

            const days = effectiveDay === "Tous" ? DAYS_LIST.slice(1) : [effectiveDay];
            return { effectiveDay, days, filtered };
        }

        function renderPrintHeartStampHtml(heartColor, mode = "grid", isDense = false, blockHeight = 40) {
            if (!printState.showHearts || !heartColor || !HEART_STAMPS[heartColor]) return "";
            const hCfg = HEART_STAMPS[heartColor];
            const rankNum = heartColor === "red" ? "1" : heartColor === "pink" ? "2" : "3";
            const color = printState.useColors ? hCfg.printColor : "#111827";
            const stampOpacity = printState.useColors ? "0.34" : "0.22";

            if (mode === "chrono") {
                return `<span title="${escapeHtml(hCfg.label)}" style="position:absolute;left:58%;top:50%;transform:translate(-50%,-50%) rotate(-10deg);padding:1px 8px;border:2px solid ${color};box-shadow:inset 0 0 0 1px ${color};border-radius:4px;background:transparent;color:${color};opacity:${stampOpacity};font-size:13px;font-weight:900;letter-spacing:0.06em;line-height:1.15;text-transform:uppercase;white-space:nowrap;pointer-events:none;z-index:1;">♥ CHOIX ${rankNum}</span>`;
            }

            const fontSize = blockHeight >= 48 && !isDense ? "15px" : blockHeight >= 28 ? "12.5px" : "9.5px";
            const pad = blockHeight >= 28 ? "1px 6px" : "0px 4px";
            const label = blockHeight >= 46 && !isDense ? `♥ CHOIX ${rankNum}` : `♥ ${rankNum}`;
            return `<span title="${escapeHtml(hCfg.label)}" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(-12deg);padding:${pad};border:2px solid ${color};box-shadow:inset 0 0 0 1px ${color};border-radius:4px;background:transparent;color:${color};opacity:${stampOpacity};font-size:${fontSize};font-weight:900;letter-spacing:0.05em;line-height:1.1;text-transform:uppercase;white-space:nowrap;pointer-events:none;z-index:1;">${label}</span>`;
        }

        function renderPrintGridPage(dayName, dayBands, allVisibleStages, conflictsMap, myUserObj, allUsersList) {
            const stagesToShow = printState.hideEmptyStages
                ? STAGE_ORDER.filter(s => dayBands.some(b => b.stage === s))
                : allVisibleStages;

            const timedBands = dayBands
                .map(b => ({ s: parseFestivalTimeToMinutes(b.start), e: parseFestivalTimeToMinutes(b.end) }))
                .filter(t => t.s !== null && t.e !== null);

            const rawMin = timedBands.length > 0 ? Math.min(...timedBands.map(t => t.s)) : 16 * 60;
            const rawMax = timedBands.length > 0 ? Math.max(...timedBands.map(t => t.e)) : 26 * 60;

            let minStart = Math.floor(rawMin / 30) * 30;
            let maxEnd = Math.ceil(rawMax / 30) * 30;
            if (maxEnd - minStart < 120) {
                maxEnd = minStart + 120;
            }

            const totalSpanMin = maxEnd - minStart;
            const GRID_HEIGHT = 860;
            const pxPerMin = GRID_HEIGHT / totalSpanMin;
            const axisWidth = 31;
            const isDenseCols = stagesToShow.length >= 8;

            let axisLabelsHtml = "";
            let gridLinesHtml = "";
            for (let t = Math.ceil(minStart / 30) * 30; t <= maxEnd; t += 30) {
                const topPx = (t - minStart) * pxPerMin;
                const isFullHour = t % 60 === 0;
                gridLinesHtml += `<div style="position:absolute;left:0;right:0;top:${topPx}px;border-top:${isFullHour ? "1px solid #d4d4d8" : "1px dashed #ececef"};pointer-events:none;"></div>`;
                if (isFullHour && topPx <= GRID_HEIGHT - 8) {
                    axisLabelsHtml += `<div style="position:absolute;left:0;right:3px;top:${Math.max(0, topPx - 6)}px;text-align:right;font-size:8px;font-weight:700;color:#52525b;font-variant-numeric:tabular-nums;">${formatMinutesLabel(t)}</div>`;
                }
            }

            const colsTemplate = `${axisWidth}px repeat(${Math.max(1, stagesToShow.length)}, minmax(0, 1fr))`;

            const stageHeadersHtml = stagesToShow.map(stageName => {
                const pColor = PRINT_STAGE_COLORS[stageName] || { accent: "#18181b", badgeBg: "#f4f4f5", badgeText: "#18181b" };
                const borderTop = printState.useColors ? `3px solid ${pColor.accent}` : "3px solid #18181b";
                const bg = printState.useColors ? pColor.badgeBg : "#f4f4f5";
                const txt = printState.useColors ? pColor.badgeText : "#111827";
                const count = dayBands.filter(b => b.stage === stageName).length;
                const headerLabel = isDenseCols
                    ? stageName.replace("MAINSTAGE ", "MS ")
                    : `${stageName} (${count})`;
                return `
                    <div style="border-top:${borderTop};border-left:1px solid #d4d4d8;background:${bg};color:${txt};padding:3px 2px;text-align:center;font-size:${isDenseCols ? "7.5px" : "8.5px"};font-weight:800;letter-spacing:0.02em;text-transform:uppercase;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;">
                        ${escapeHtml(headerLabel)}
                    </div>
                `;
            }).join("");

            const stageColumnsHtml = stagesToShow.map(stageName => {
                const stageBands = dayBands
                    .filter(b => b.stage === stageName)
                    .sort((a, b) => (parseFestivalTimeToMinutes(a.start) ?? 0) - (parseFestivalTimeToMinutes(b.start) ?? 0));

                const pColor = PRINT_STAGE_COLORS[stageName] || { accent: "#18181b", bg: "#f9fafb" };

                const blocksHtml = stageBands.map((item, idx) => {
                    const bKey = getBandKey(item);
                    const sMin = parseFestivalTimeToMinutes(item.start);
                    const eMin = parseFestivalTimeToMinutes(item.end);
                    const topPx = sMin !== null ? (sMin - minStart) * pxPerMin : idx * 36;
                    const rawH = (sMin !== null && eMin !== null) ? (eMin - sMin) * pxPerMin : 34;
                    const heightPx = Math.max(18, rawH - 1.5);

                    const myRating = myUserObj?.ratings?.[bKey] || 0;
                    const myHeart = myUserObj?.hearts?.[bKey] || "";
                    const isSeenByMe = Boolean(myUserObj?.seen?.[bKey]);
                    const isInMyRo = Boolean(myUserObj?.runningOrder?.[bKey]);
                    const roFans = allUsersList.filter(u => Boolean(u.runningOrder?.[bKey])).map(u => u.nickname);
                    const conflicts = conflictsMap.get(bKey) || [];
                    const hasConflict = conflicts.length > 0;

                    const bg = printState.useColors
                        ? (isInMyRo || item.headliner ? pColor.bg : "#ffffff")
                        : (item.headliner || isInMyRo ? "#f4f4f5" : "#ffffff");
                    const leftBorder = printState.useColors ? `3px solid ${pColor.accent}` : "3px solid #18181b";
                    const outline = hasConflict
                        ? "1px dashed #d97706"
                        : isInMyRo
                            ? `1px solid ${printState.useColors ? pColor.accent : "#18181b"}`
                            : "1px solid #d4d4d8";

                    const heartStampHtml = renderPrintHeartStampHtml(myHeart, "grid", isDenseCols, heightPx);
                    const starsText = printState.showRatings && myRating > 0 ? `${myRating}★` : "";
                    const seenBadge = isSeenByMe ? `<span style="color:${printState.useColors ? "#059669" : "#111827"};font-weight:900;">✓</span>` : "";
                    const conflictIcon = hasConflict ? `<span title="Conflit avec : ${escapeHtml(conflicts.join(", "))}" style="color:${printState.useColors ? "#b45309" : "#000"};font-weight:900;">⚡</span>` : "";
                    const timeStr = item.start && item.end ? `${item.start}–${item.end}` : "";
                    const compactMode = heightPx < 28;
                    const showCrewLine = printState.showCrew && roFans.length > 0 && heightPx >= 33;
                    const showStyleLine = printState.showStyles && heightPx >= 28;

                    const blockPad = isDenseCols ? "1.5px 2px" : "2px 3px";
                    const titleSize = isDenseCols ? "8px" : heightPx >= 32 ? "9.5px" : "8.5px";

                    return `
                        <div style="position:absolute;left:0px;right:0px;top:${topPx.toFixed(1)}px;height:${heightPx.toFixed(1)}px;background:${bg};border:${outline};border-left:${leftBorder};border-radius:0px;padding:${blockPad};overflow:hidden;box-sizing:border-box;display:flex;flex-direction:column;justify-content:flex-start;line-height:1.12;">
                            ${heartStampHtml}
                            <div style="position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:2px;min-width:0;">
                                <span style="font-size:${titleSize};font-weight:${item.headliner || isInMyRo ? "800" : "700"};color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;">${escapeHtml(item.band)}</span>
                                <span style="display:inline-flex;align-items:center;gap:2px;font-size:${isDenseCols ? "7px" : "8px"};font-weight:700;color:#52525b;white-space:nowrap;flex-shrink:0;">${seenBadge}${conflictIcon}${starsText}</span>
                            </div>
                            ${!compactMode && timeStr ? `<div style="position:relative;z-index:2;font-size:${isDenseCols ? "7px" : "8px"};font-weight:600;color:#3f3f46;font-variant-numeric:tabular-nums;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(timeStr)}${printState.showCrew && roFans.length > 0 && !showCrewLine ? ` • ${escapeHtml(roFans.join(", "))}` : ""}</div>` : ""}
                            ${compactMode && timeStr ? `<div style="position:relative;z-index:2;font-size:7px;font-weight:600;color:#52525b;font-variant-numeric:tabular-nums;white-space:nowrap;">${escapeHtml(timeStr)}</div>` : ""}
                            ${showCrewLine ? `<div style="position:relative;z-index:2;font-size:${isDenseCols ? "6.8px" : "7.5px"};font-weight:600;color:#4b5563;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px;">👥 ${escapeHtml(roFans.join(", "))}</div>` : ""}
                            ${showStyleLine ? `<div style="position:relative;z-index:2;font-size:6.5px;color:#6b7280;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(item.style)}</div>` : ""}
                        </div>
                    `;
                }).join("");

                return `
                    <div style="position:relative;height:${GRID_HEIGHT}px;border-left:1px solid #d4d4d8;overflow:hidden;">
                        ${gridLinesHtml}
                        ${blocksHtml}
                    </div>
                `;
            }).join("");

            const conflictCount = Math.floor(
                Array.from(conflictsMap.values()).reduce((sum, arr) => sum + arr.length, 0) / 2
            );
            const scopeLabel = getPrintScopeLabel();

            return `
                <section class="print-page print-page-portrait-grid">
                    <div style="display:flex;align-items:flex-end;justify-content:space-between;border-bottom:2px solid #18181b;padding-bottom:4px;margin-bottom:5px;gap:10px;">
                        <div>
                            <div style="font-size:13.5px;font-weight:900;letter-spacing:0.04em;text-transform:uppercase;color:#111827;line-height:1.1;">
                                HELLFEST 2027 — ${escapeHtml(dayName)}
                            </div>
                            <div style="font-size:9px;color:#52525b;margin-top:2px;font-weight:600;">
                                ${escapeHtml(scopeLabel)} • ${dayBands.length} groupe${dayBands.length > 1 ? "s" : ""} • ${stagesToShow.length} scène${stagesToShow.length > 1 ? "s" : ""}${conflictCount > 0 ? ` • <span style="color:${printState.useColors ? "#b45309" : "#111827"};font-weight:800;">⚡ ${conflictCount} conflit${conflictCount > 1 ? "s" : ""}</span>` : ""}
                            </div>
                        </div>
                        <div style="text-align:right;font-size:8px;color:#71717a;font-weight:600;">
                            Grille Portrait collée (${formatMinutesLabel(minStart)} → ${formatMinutesLabel(maxEnd)})<br>
                            Horaires fictifs indicatifs
                        </div>
                    </div>

                    <div style="border:1px solid #d4d4d8;border-radius:4px;overflow:hidden;">
                        <div style="display:grid;grid-template-columns:${colsTemplate};border-bottom:1px solid #a1a1aa;background:#f4f4f5;">
                            <div style="padding:3px 2px;font-size:7.5px;font-weight:800;color:#52525b;text-align:right;display:flex;align-items:center;justify-content:flex-end;">H</div>
                            ${stageHeadersHtml}
                        </div>
                        <div style="display:grid;grid-template-columns:${colsTemplate};position:relative;background:#ffffff;">
                            <div style="position:relative;height:${GRID_HEIGHT}px;background:#fafafa;">
                                ${gridLinesHtml}
                                ${axisLabelsHtml}
                            </div>
                            ${stageColumnsHtml}
                        </div>
                    </div>

                    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px;font-size:7.5px;color:#71717a;">
                        <span>${conflictCount > 0 ? "⚡ Chevauchement détecté • Tampons : ♥ 1 (Rouge) / ♥ 2 (Rose) / ♥ 3 (Gris)" : "Tampons : ♥ 1 (Rouge) / ♥ 2 (Rose) / ♥ 3 (Gris)"}</span>
                        <span>hellfest.fr • Programme personnel imprimable</span>
                    </div>
                </section>
            `;
        }

        function renderPrintChronoPage(dayName, dayBands, conflictsMap, myUserObj, allUsersList) {
            const sorted = [...dayBands].sort((a, b) => {
                const sa = parseFestivalTimeToMinutes(a.start) ?? 0;
                const sb = parseFestivalTimeToMinutes(b.start) ?? 0;
                if (sa !== sb) return sa - sb;
                return STAGE_ORDER.indexOf(a.stage) - STAGE_ORDER.indexOf(b.stage);
            });

            const conflictCount = Math.floor(
                Array.from(conflictsMap.values()).reduce((sum, arr) => sum + arr.length, 0) / 2
            );
            const scopeLabel = getPrintScopeLabel();
            const useTwoCols = sorted.length > 14;

            const rowsHtml = sorted.map(item => {
                const bKey = getBandKey(item);
                const pColor = PRINT_STAGE_COLORS[item.stage] || { accent: "#18181b", badgeBg: "#f4f4f5", badgeText: "#18181b" };
                const myRating = myUserObj?.ratings?.[bKey] || 0;
                const myHeart = myUserObj?.hearts?.[bKey] || "";
                const isSeenByMe = Boolean(myUserObj?.seen?.[bKey]);
                const myComment = (myUserObj?.comments?.[bKey] || "").trim();
                const roFans = allUsersList.filter(u => Boolean(u.runningOrder?.[bKey])).map(u => u.nickname);
                const conflicts = conflictsMap.get(bKey) || [];
                const hasConflict = conflicts.length > 0;

                const borderLeft = printState.useColors ? `3px solid ${pColor.accent}` : "3px solid #18181b";
                const stageBadgeStyle = printState.useColors
                    ? `background:${pColor.badgeBg};color:${pColor.badgeText};border:1px solid ${pColor.accent}40;`
                    : "background:#f4f4f5;color:#111827;border:1px solid #d4d4d8;";
                const heartStampHtml = renderPrintHeartStampHtml(myHeart, "chrono");

                return `
                    <div style="position:relative;overflow:hidden;break-inside:avoid;border:1px solid ${hasConflict ? "#f59e0b" : "#e4e4e7"};border-left:${borderLeft};border-radius:4px;padding:5px 7px;background:${hasConflict && printState.useColors ? "#fffbeb" : "#ffffff"};margin-bottom:4px;">
                        ${heartStampHtml}
                        <div style="position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:6px;">
                            <div style="display:flex;align-items:center;gap:6px;min-width:0;">
                                <span style="font-size:10px;font-weight:800;color:#111827;font-variant-numeric:tabular-nums;white-space:nowrap;">${escapeHtml(item.start || "--:--")}–${escapeHtml(item.end || "--:--")}</span>
                                <span style="${stageBadgeStyle}font-size:8px;font-weight:800;padding:1px 5px;border-radius:3px;text-transform:uppercase;white-space:nowrap;">${escapeHtml(item.stage)}</span>
                                <span style="font-size:11px;font-weight:800;color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(item.band)}</span>
                            </div>
                            <div style="display:flex;align-items:center;gap:4px;flex-shrink:0;font-size:9px;font-weight:700;color:#52525b;">
                                ${isSeenByMe ? `<span style="color:${printState.useColors ? "#059669" : "#111827"};font-weight:800;">✓ Vu</span>` : ""}
                                ${printState.showRatings && myRating > 0 ? `<span>${myRating}★</span>` : ""}
                            </div>
                        </div>
                        <div style="position:relative;z-index:2;display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:2px;font-size:8.5px;color:#52525b;">
                            ${printState.showStyles ? `<span>${escapeHtml(item.style)}</span>` : ""}
                            ${printState.showCrew && roFans.length > 0 ? `<span style="font-weight:600;color:#27272a;">• 👥 ${escapeHtml(roFans.join(", "))}</span>` : ""}
                            ${hasConflict ? `<span style="font-weight:700;color:${printState.useColors ? "#b45309" : "#111827"};">• ⚡ Chevauche ${escapeHtml(conflicts.join(", "))}</span>` : ""}
                        </div>
                        ${myComment ? `<div style="position:relative;z-index:2;margin-top:2px;font-size:8.5px;font-style:italic;color:#3f3f46;">💬 ${escapeHtml(myComment)}</div>` : ""}
                    </div>
                `;
            }).join("");

            return `
                <section class="print-page print-page-portrait">
                    <div style="display:flex;align-items:flex-end;justify-content:space-between;border-bottom:2px solid #18181b;padding-bottom:6px;margin-bottom:8px;gap:12px;">
                        <div>
                            <div style="font-size:16px;font-weight:900;letter-spacing:0.04em;text-transform:uppercase;color:#111827;line-height:1.1;">
                                HELLFEST 2027 — ${escapeHtml(dayName)}
                            </div>
                            <div style="font-size:10px;color:#52525b;margin-top:2px;font-weight:600;">
                                ${escapeHtml(scopeLabel)} • ${sorted.length} groupe${sorted.length > 1 ? "s" : ""}${conflictCount > 0 ? ` • ⚡ ${conflictCount} conflit${conflictCount > 1 ? "s" : ""}` : ""}
                            </div>
                        </div>
                        <div style="text-align:right;font-size:8.5px;color:#71717a;font-weight:600;">
                            Planning chronologique<br>
                            Horaires fictifs indicatifs
                        </div>
                    </div>

                    <div style="${useTwoCols ? "column-count:2;column-gap:10px;" : ""}">
                        ${rowsHtml}
                    </div>
                </section>
            `;
        }

        function renderPrintOutput() {
            const { days, filtered } = getPrintConfigAndBands();
            const myDocId = state.currentUser ? getUserDocId(state.currentUser) : null;
            const myUserObj = myDocId ? state.allUsersData[myDocId] : null;
            const allUsersList = Object.values(state.allUsersData);

            // Met à jour l'orientation @page selon la disposition choisie (Portrait)
            if (dynamicPrintPageStyleEl) {
                dynamicPrintPageStyleEl.textContent = printState.layout === "grid-portrait"
                    ? "@page { size: A4 portrait; margin: 5mm; }"
                    : "@page { size: A4 portrait; margin: 9mm; }";
            }

            // Met à jour l'état visuel des boutons de la barre d'outils modale
            document.querySelectorAll(".print-scope-btn").forEach(btn => {
                const active = btn.getAttribute("data-print-scope") === printState.scope;
                btn.className = `print-scope-btn px-2 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${active ? "bg-red-600 text-white shadow-sm" : "text-zinc-400 hover:text-white"}`;
            });
            document.querySelectorAll(".print-layout-btn").forEach(btn => {
                const active = btn.getAttribute("data-print-layout") === printState.layout;
                btn.className = `print-layout-btn px-2 py-1 rounded-md text-[11px] font-bold transition cursor-pointer ${active ? "bg-zinc-100 text-zinc-950 shadow-sm" : "text-zinc-400 hover:text-white"}`;
            });
            if (printDaySelectEl) printDaySelectEl.value = printState.dayOverride;
            if (printSummaryBadgeEl) {
                printSummaryBadgeEl.textContent = `${filtered.length} groupe${filtered.length > 1 ? "s" : ""}`;
            }

            const allVisibleStages = STAGE_ORDER.filter(s => filtered.some(item => item.stage === s));
            let pagesHtml = "";

            days.forEach(dayName => {
                const dayBands = filtered.filter(b => b.day === dayName);
                if (dayBands.length === 0) return;
                const conflictsMap = getDayConflicts(dayBands);

                if (printState.layout === "chrono") {
                    pagesHtml += renderPrintChronoPage(dayName, dayBands, conflictsMap, myUserObj, allUsersList);
                } else {
                    pagesHtml += renderPrintGridPage(dayName, dayBands, allVisibleStages, conflictsMap, myUserObj, allUsersList);
                }
            });

            if (!pagesHtml) {
                const emptyHtml = `
                    <div class="max-w-md mx-auto my-12 p-6 rounded-2xl bg-zinc-950 border border-zinc-800 text-center space-y-2">
                        <div class="text-2xl">🖨️</div>
                        <h4 class="text-sm font-bold text-white">Aucun groupe à imprimer avec ces filtres</h4>
                        <p class="text-xs text-zinc-400">Ajoute des groupes à ton Running Order (+ RO) ou change la source en haut (ex: « Tout » ou « Choix de la bande »).</p>
                    </div>
                `;
                if (printPreviewAreaEl) printPreviewAreaEl.innerHTML = emptyHtml;
                if (printRootEl) printRootEl.innerHTML = "";
                if (confirmPrintBtn) {
                    confirmPrintBtn.disabled = true;
                    confirmPrintBtn.classList.add("opacity-40", "pointer-events-none");
                }
                return;
            }

            if (confirmPrintBtn) {
                confirmPrintBtn.disabled = false;
                confirmPrintBtn.classList.remove("opacity-40", "pointer-events-none");
            }
            if (printPreviewAreaEl) printPreviewAreaEl.innerHTML = pagesHtml;
            if (printRootEl) printRootEl.innerHTML = pagesHtml;
        }

        function openPrintModal() {
            if (!printModalEl) return;
            printState.scope = "active";
            printState.dayOverride = "active";
            printModalEl.classList.remove("hidden");
            document.body.classList.add("overflow-hidden");
            renderPrintOutput();
        }

        function closePrintModal() {
            if (!printModalEl) return;
            printModalEl.classList.add("hidden");
            document.body.classList.remove("overflow-hidden");
        }

        function resetAllFilters() {
            state.selectedDay = "Tous";
            state.selectedStages.clear();
            state.roFilter = "all";
            state.ratingFilters.clear();
            state.heartFilters.clear();
            state.showTrashInline = false;
            state.searchQuery = "";
            searchInputEl.value = "";
            updateUI();
        }

        // Écouteurs d'événements
        profileBtn.addEventListener("click", openUserModal);
        closeModalBtn.addEventListener("click", closeUserModal);
        if (closeCommentModalBtn) closeCommentModalBtn.addEventListener("click", closeCommentModal);
        if (commentModalEl) {
            commentModalEl.addEventListener("click", (e) => {
                if (e.target === commentModalEl) closeCommentModal();
            });
        }
        if (commentTextareaEl && commentCharCountEl) {
            commentTextareaEl.addEventListener("input", () => {
                commentCharCountEl.textContent = `${commentTextareaEl.value.length} / 240`;
            });
        }
        if (commentFormEl) {
            commentFormEl.addEventListener("submit", async (e) => {
                e.preventDefault();
                if (!activeCommentBandKey) return;
                const u = ensureCurrentUserRecord();
                if (!u) return;
                const cleanText = (commentTextareaEl?.value || "").trim();
                if (cleanText) {
                    u.comments[activeCommentBandKey] = cleanText;
                } else {
                    delete u.comments[activeCommentBandKey];
                }
                if (commentSeenCheckboxEl?.checked) {
                    u.seen[activeCommentBandKey] = true;
                } else {
                    delete u.seen[activeCommentBandKey];
                }
                closeCommentModal();
                updateUI();
                await saveCurrentUserData();
            });
        }
        if (clearCommentBtn) {
            clearCommentBtn.addEventListener("click", async () => {
                if (!activeCommentBandKey) return;
                const u = ensureCurrentUserRecord();
                if (!u) return;
                delete u.comments[activeCommentBandKey];
                if (commentTextareaEl) commentTextareaEl.value = "";
                if (commentCharCountEl) commentCharCountEl.textContent = "0 / 240";
                renderCommentCrewList(activeCommentBandKey);
                updateUI();
                await saveCurrentUserData();
            });
        }
        if (openPrintBtn) openPrintBtn.addEventListener("click", openPrintModal);
        if (sidebarPrintBtn) {
            sidebarPrintBtn.addEventListener("click", () => {
                if (window.innerWidth < 1024) closeMobileFilters();
                openPrintModal();
            });
        }
        if (closePrintModalBtn) closePrintModalBtn.addEventListener("click", closePrintModal);
        if (confirmPrintBtn) {
            confirmPrintBtn.addEventListener("click", () => {
                renderPrintOutput();
                window.print();
            });
        }
        document.querySelectorAll(".print-scope-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                const sc = btn.getAttribute("data-print-scope");
                if (sc === "my-ro" && !state.currentUser) openUserModal();
                printState.scope = sc;
                renderPrintOutput();
            });
        });
        document.querySelectorAll(".print-layout-btn").forEach(btn => {
            btn.addEventListener("click", () => {
                printState.layout = btn.getAttribute("data-print-layout");
                renderPrintOutput();
            });
        });
        if (printDaySelectEl) {
            printDaySelectEl.addEventListener("change", (e) => {
                printState.dayOverride = e.target.value;
                renderPrintOutput();
            });
        }
        if (printOptHideEmptyEl) printOptHideEmptyEl.addEventListener("change", (e) => { printState.hideEmptyStages = e.target.checked; renderPrintOutput(); });
        if (printOptHeartsEl) printOptHeartsEl.addEventListener("change", (e) => { printState.showHearts = e.target.checked; renderPrintOutput(); });
        if (printOptRatingsEl) printOptRatingsEl.addEventListener("change", (e) => { printState.showRatings = e.target.checked; renderPrintOutput(); });
        if (printOptCrewEl) printOptCrewEl.addEventListener("change", (e) => { printState.showCrew = e.target.checked; renderPrintOutput(); });
        if (printOptStylesEl) printOptStylesEl.addEventListener("change", (e) => { printState.showStyles = e.target.checked; renderPrintOutput(); });
        if (printOptColorsEl) printOptColorsEl.addEventListener("change", (e) => { printState.useColors = e.target.checked; renderPrintOutput(); });
        window.addEventListener("beforeprint", () => {
            if (printModalEl && printModalEl.classList.contains("hidden")) {
                printState.scope = "active";
                printState.dayOverride = "active";
                renderPrintOutput();
            }
        });
        document.addEventListener("click", (e) => {
            if (!e.target.closest(".stamp-popover") && !e.target.closest(".stamp-trigger-btn")) {
                document.querySelectorAll(".stamp-popover").forEach(m => m.classList.add("hidden"));
            }
        });
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") {
                document.querySelectorAll(".stamp-popover").forEach(m => m.classList.add("hidden"));
                if (commentModalEl && !commentModalEl.classList.contains("hidden")) {
                    closeCommentModal();
                } else if (printModalEl && !printModalEl.classList.contains("hidden")) {
                    closePrintModal();
                } else if (tileZoomModalEl && !tileZoomModalEl.classList.contains("hidden")) {
                    closeTileZoomModal();
                }
            }
        });
        if (closeTileZoomBtn) closeTileZoomBtn.addEventListener("click", closeTileZoomModal);
        if (tileZoomModalEl) {
            tileZoomModalEl.addEventListener("click", (e) => {
                if (e.target === tileZoomModalEl) closeTileZoomModal();
            });
        }
        restoreAllBtn.addEventListener("click", handleRestoreAllTrash);
        if (showTrashInlineWrapperEl) {
            showTrashInlineWrapperEl.addEventListener("click", () => {
                state.showTrashInline = !state.showTrashInline;
                updateUI();
            });
        }
        if (mobileFiltersToggle) mobileFiltersToggle.addEventListener("click", openMobileFilters);
        if (mobileFiltersBackdrop) mobileFiltersBackdrop.addEventListener("click", closeMobileFilters);
        if (closeMobileFiltersBtn) closeMobileFiltersBtn.addEventListener("click", closeMobileFilters);
        if (applyMobileFiltersBtn) applyMobileFiltersBtn.addEventListener("click", closeMobileFilters);
        userModalEl.addEventListener("click", (e) => {
            if (e.target === userModalEl) closeUserModal();
        });
        userFormEl.addEventListener("submit", async (e) => {
            e.preventDefault();
            await selectUserProfile(nicknameInputEl.value);
            closeUserModal();
        });

        searchInputEl.addEventListener("input", (e) => {
            state.searchQuery = e.target.value;
            renderLineup();
        });

        clearSearchBtn.addEventListener("click", () => {
            state.searchQuery = "";
            searchInputEl.value = "";
            searchInputEl.focus();
            renderLineup();
        });

        resetFiltersBtn.addEventListener("click", resetAllFilters);
        emptyResetBtn.addEventListener("click", resetAllFilters);

        window.addEventListener("scroll", () => {
            if (window.scrollY > 400) {
                scrollTopBtn.classList.remove("hidden");
            } else {
                scrollTopBtn.classList.add("hidden");
            }
        });

        scrollTopBtn.addEventListener("click", () => {
            window.scrollTo({ top: 0, behavior: "smooth" });
        });

        // Compte à rebours jusqu'à l'ouverture des portes (Jeudi 17 juin 2027 à 16h00)
        const HELLFEST_START = new Date("2027-06-17T16:00:00+02:00").getTime();
        const cdDaysEl = document.getElementById("cd-days");
        const cdHoursEl = document.getElementById("cd-hours");
        const cdMinsEl = document.getElementById("cd-mins");
        const cdSecsEl = document.getElementById("cd-secs");

        function updateCountdown() {
            if (!cdDaysEl || !cdHoursEl || !cdMinsEl || !cdSecsEl) return;
            const diff = HELLFEST_START - Date.now();
            if (diff <= 0) {
                cdDaysEl.textContent = "00";
                cdHoursEl.textContent = "00";
                cdMinsEl.textContent = "00";
                cdSecsEl.textContent = "00";
                return;
            }
            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
            const mins = Math.floor((diff / (1000 * 60)) % 60);
            const secs = Math.floor((diff / 1000) % 60);

            cdDaysEl.textContent = String(days).padStart(2, "0");
            cdHoursEl.textContent = String(hours).padStart(2, "0");
            cdMinsEl.textContent = String(mins).padStart(2, "0");
            cdSecsEl.textContent = String(secs).padStart(2, "0");
        }

        updateCountdown();
        setInterval(updateCountdown, 1000);

        // Initialisation au chargement
        totalCountEl.textContent = LINEUP_DATA.length;
        // Bascule vue condensée / vue horaires (choix mémorisé sur cet appareil uniquement)
        const viewModeToggleBtn = document.getElementById("view-mode-toggle");
        function applyViewModeButton() {
            if (!viewModeToggleBtn) return;
            const isTimeline = state.viewMode === "timeline";
            // L'icône montre la vue vers laquelle on bascule
            document.getElementById("view-mode-icon-cards")?.classList.toggle("hidden", !isTimeline);
            document.getElementById("view-mode-icon-timeline")?.classList.toggle("hidden", isTimeline);
            viewModeToggleBtn.title = isTimeline ? "Passer en vue condensée" : "Passer en vue horaires";
            viewModeToggleBtn.classList.toggle("bg-red-600", isTimeline);
            viewModeToggleBtn.classList.toggle("border-red-500", isTimeline);
        }
        try {
            const savedMode = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
            if (savedMode === "timeline" || savedMode === "condensed") state.viewMode = savedMode;
        } catch (e) { /* stockage indisponible : on garde la vue condensée */ }
        if (viewModeToggleBtn) {
            viewModeToggleBtn.addEventListener("click", () => {
                state.viewMode = state.viewMode === "timeline" ? "condensed" : "timeline";
                try { localStorage.setItem(VIEW_MODE_STORAGE_KEY, state.viewMode); } catch (e) { /* ignoré */ }
                applyViewModeButton();
                renderLineup();
            });
        }
        applyViewModeButton();

        updateUI();
        initFirebaseSync();

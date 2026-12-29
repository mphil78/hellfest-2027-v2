import { mountAppLayout } from "./templates/mountLayout.js";
import { state, registerUiHooks } from "./state/store.js";
import { resolveInitialEditionId, loadEdition } from "./services/editionLoader.js";
import { initFirebaseSync } from "./services/firebaseSync.js";
import { initSplash, setSplashStatus, hideSplash } from "./ui/splash.js";
import {
    applyEditionBranding,
    renderEditionSelector,
    isFestivalModalOpen,
    closeFestivalModal,
    initEditionSelectorEvents
} from "./ui/editionSwitcher.js";
import { initPwa } from "./ui/pwa.js";
import { refreshWeather, renderWeatherBox } from "./services/weather.js";
import { initHeader } from "./ui/header.js";
import {
    renderDayFilters,
    renderRoFilters,
    renderStageFilters,
    renderStyleFilters,
    renderFestivalRouteWidget,
    initFiltersEvents
} from "./ui/filters.js";
import {
    isAccountModalOpen,
    closeAccountModal,
    isCommentModalOpen,
    closeCommentModal,
    initModalsEvents
} from "./ui/modals.js";
import {
    renderLineup,
    clearLineup,
    isTileZoomModalOpen,
    closeTileZoomModal,
    initLineupEvents
} from "./ui/lineupView.js";
import {
    isPrintModalOpen,
    isPrintOpen,
    closePrintModal,
    renderPrintOutput,
    initPrintEvents
} from "./ui/print.js";
import { applyUiMode, isNouvelle, renderNouvelle, initNouvelle, isSheetOpen, closeSheet } from "./ui/nouvelle.js";
import { isFiltersOpen, closeFilters } from "./ui/nouvelleFiltres.js";
import { closePage } from "./ui/nouvellePages.js";
import { renderGate, initGateEvents } from "./ui/gate.js";
import { isNewsModalOpen, showUnreadNews, hideNewsModal, dismissNewsModal, initNewsEvents } from "./ui/news.js";
import { isAdminModalOpen, closeAdminModal, initAdminEvents } from "./ui/admin.js";

// Quand l'accès est retiré, rien ne doit rester ouvert derrière la page d'accès.
function closeAllModals() {
    closeFestivalModal();
    closeAccountModal();
    closeAdminModal();
    hideNewsModal();
    closeCommentModal();
    closePrintModal();
    closeTileZoomModal();
    closeSheet();
    closeFilters();
    closePage();
}

function renderView() {
    if (isNouvelle()) {
        clearLineup();
        renderNouvelle();
    } else {
        renderLineup();
    }
}

function updateUI() {
    if (state.access !== "active") closeAllModals();
    renderGate();
    showUnreadNews();
    renderDayFilters();
    renderRoFilters();
    renderStageFilters();
    renderStyleFilters();
    renderFestivalRouteWidget();
    renderWeatherBox();
    refreshWeather();
    renderView();
    if (isPrintOpen()) {
        renderPrintOutput();
    }
}

async function bootstrapApp() {
    const initialEditionId = resolveInitialEditionId();
    applyUiMode(); // avant l'écran d'attente, qui suit aussi l'interface choisie
    mountAppLayout();
    initSplash();

    await loadEdition(initialEditionId);
    applyEditionBranding();
    renderEditionSelector();

    registerUiHooks({ onUpdateUI: updateUI });

    document.addEventListener("click", (e) => {
        if (!e.target.closest(".stamp-popover") && !e.target.closest(".stamp-trigger-btn")) {
            document.querySelectorAll(".stamp-popover").forEach(m => m.classList.add("hidden"));
        }
    });

    document.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return;
        document.querySelectorAll(".stamp-popover").forEach(m => m.classList.add("hidden"));
        if (isNewsModalOpen()) {
            dismissNewsModal();
        } else if (isFestivalModalOpen()) {
            closeFestivalModal();
        } else if (isAdminModalOpen()) {
            closeAdminModal();
        } else if (isAccountModalOpen()) {
            closeAccountModal();
        } else if (isCommentModalOpen()) {
            closeCommentModal();
        } else if (isFiltersOpen()) {
            closeFilters();
        } else if (isSheetOpen()) {
            closeSheet();
        } else if (isPrintModalOpen()) {
            closePrintModal();
        } else if (isTileZoomModalOpen()) {
            closeTileZoomModal();
        } else {
            closePage({ back: true, refocus: true });
        }
    });

    initHeader({ onRenderLineup: renderView });
    initFiltersEvents();
    initEditionSelectorEvents({
        onEditionChanged: () => {
            if (isTileZoomModalOpen()) closeTileZoomModal();
            if (isCommentModalOpen()) closeCommentModal();
            closeSheet();
            updateUI();
        }
    });
    initModalsEvents();
    initGateEvents();
    initNewsEvents();
    initAdminEvents();
    initLineupEvents();
    initPrintEvents();
    initNouvelle();
    initPwa();

    updateUI();
    initFirebaseSync({
        onSyncStep: setSplashStatus,
        onInitialSyncSettled: () => {
            hideSplash();
            // Hors ligne sans session connue : on propose la connexion.
            if (state.access === "loading") {
                state.access = "login";
                updateUI();
            }
        }
    });
}

bootstrapApp();

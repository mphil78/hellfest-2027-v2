import { mountAppLayout } from "./templates/mountLayout.js";
import { registerUiHooks } from "./state/store.js";
import { initFirebaseSync } from "./services/firebaseSync.js";
import { initSplash, setSplashStatus, hideSplash } from "./ui/splash.js";
import { initFaviconFallback } from "./ui/favicon.js";
import { initPwa } from "./ui/pwa.js";
import { initHeader } from "./ui/header.js";
import {
    renderDayFilters,
    renderRoFilters,
    renderStageFilters,
    initFiltersEvents
} from "./ui/filters.js";
import {
    openUserModal,
    isUserModalOpen,
    renderExistingUsersInModal,
    isCommentModalOpen,
    closeCommentModal,
    initModalsEvents
} from "./ui/modals.js";
import {
    renderLineup,
    isTileZoomModalOpen,
    closeTileZoomModal,
    initLineupEvents
} from "./ui/lineupView.js";
import {
    isPrintModalOpen,
    closePrintModal,
    renderPrintOutput,
    initPrintEvents
} from "./ui/print.js";

function updateUI() {
    renderDayFilters();
    renderRoFilters();
    renderStageFilters();
    renderLineup();
    if (isPrintModalOpen()) {
        renderPrintOutput();
    }
}

initFaviconFallback();
mountAppLayout();
initSplash();

registerUiHooks({
    onUpdateUI: updateUI,
    onOpenUserModal: openUserModal
});

document.addEventListener("click", (e) => {
    if (!e.target.closest(".stamp-popover") && !e.target.closest(".stamp-trigger-btn")) {
        document.querySelectorAll(".stamp-popover").forEach(m => m.classList.add("hidden"));
    }
});

document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    document.querySelectorAll(".stamp-popover").forEach(m => m.classList.add("hidden"));
    if (isCommentModalOpen()) {
        closeCommentModal();
    } else if (isPrintModalOpen()) {
        closePrintModal();
    } else if (isTileZoomModalOpen()) {
        closeTileZoomModal();
    }
});

initHeader({ onRenderLineup: renderLineup });
initFiltersEvents();
initModalsEvents();
initLineupEvents();
initPrintEvents();
initPwa();

updateUI();
initFirebaseSync({
    onSyncStep: setSplashStatus,
    onInitialSyncSettled: () => hideSplash(),
    onSnapshotAfterUsersUpdate: () => {
        if (isUserModalOpen()) {
            renderExistingUsersInModal();
        }
    }
});

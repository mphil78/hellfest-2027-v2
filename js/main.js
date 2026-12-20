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
import { initHeader } from "./ui/header.js";
import {
    renderDayFilters,
    renderRoFilters,
    renderStageFilters,
    renderFestivalRouteWidget,
    initFiltersEvents
} from "./ui/filters.js";
import {
    openUserModal,
    isUserModalOpen,
    isAccountModalOpen,
    closeAccountModal,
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
    renderFestivalRouteWidget();
    renderLineup();
    if (isPrintModalOpen()) {
        renderPrintOutput();
    }
}

async function bootstrapApp() {
    const initialEditionId = resolveInitialEditionId();
    mountAppLayout();
    initSplash();

    await loadEdition(initialEditionId);
    applyEditionBranding();
    renderEditionSelector();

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
        if (isFestivalModalOpen()) {
            closeFestivalModal();
        } else if (isAccountModalOpen()) {
            closeAccountModal();
        } else if (isCommentModalOpen()) {
            closeCommentModal();
        } else if (isPrintModalOpen()) {
            closePrintModal();
        } else if (isTileZoomModalOpen()) {
            closeTileZoomModal();
        }
    });

    initHeader({ onRenderLineup: renderLineup });
    initFiltersEvents();
    initEditionSelectorEvents({
        onEditionChanged: () => {
            if (isTileZoomModalOpen()) closeTileZoomModal();
            if (isCommentModalOpen()) closeCommentModal();
            if (isUserModalOpen()) renderExistingUsersInModal();
            updateUI();
        }
    });
    initModalsEvents();
    initLineupEvents();
    initPrintEvents();
    initPwa();

    updateUI();
    initFirebaseSync({
        onSyncStep: setSplashStatus,
        onInitialSyncSettled: () => {
            hideSplash();
            if (!state.currentUser) {
                openUserModal();
            }
        },
        onSnapshotAfterUsersUpdate: () => {
            if (isUserModalOpen()) {
                renderExistingUsersInModal();
            }
        }
    });
}

bootstrapApp();

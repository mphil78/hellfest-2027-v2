import { getGateHtml } from "./gateTemplate.js";
import { getSplashHtml } from "./splashTemplate.js";
import { getHeaderHtml } from "./headerTemplate.js";
import { getModalsHtml } from "./modalsTemplate.js";
import { getNouvelleHtml } from "./nouvelleTemplate.js";
import { getWorkspaceHtml, getFooterHtml } from "./workspaceTemplate.js";

export function mountAppLayout() {
    const splashEl = document.getElementById("app-splash");
    const headerEl = document.getElementById("app-header");
    const modalsEl = document.getElementById("app-modals");
    const workspaceEl = document.getElementById("app-workspace");
    const footerEl = document.getElementById("app-footer");

    if (splashEl) splashEl.innerHTML = getSplashHtml();
    if (headerEl) headerEl.innerHTML = getHeaderHtml();
    if (modalsEl) modalsEl.innerHTML = getModalsHtml();
    if (workspaceEl) workspaceEl.innerHTML = getWorkspaceHtml();
    if (footerEl) footerEl.innerHTML = getFooterHtml();
    const nextEl = document.getElementById("app-next");
    if (nextEl) nextEl.innerHTML = getNouvelleHtml();
    const gateEl = document.getElementById("access-gate");
    if (gateEl) gateEl.innerHTML = getGateHtml();
}

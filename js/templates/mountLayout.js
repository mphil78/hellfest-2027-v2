import { getHeaderHtml } from "./headerTemplate.js";
import { getModalsHtml } from "./modalsTemplate.js";
import { getWorkspaceHtml, getFooterHtml } from "./workspaceTemplate.js";

export function mountAppLayout() {
    const headerEl = document.getElementById("app-header");
    const modalsEl = document.getElementById("app-modals");
    const workspaceEl = document.getElementById("app-workspace");
    const footerEl = document.getElementById("app-footer");

    if (headerEl) headerEl.innerHTML = getHeaderHtml();
    if (modalsEl) modalsEl.innerHTML = getModalsHtml();
    if (workspaceEl) workspaceEl.innerHTML = getWorkspaceHtml();
    if (footerEl) footerEl.innerHTML = getFooterHtml();
}

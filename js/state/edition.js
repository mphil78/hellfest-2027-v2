// Contexte de l'édition actuellement chargée (config + line-up), lu par tout le moteur UI.
import { STAGE_PALETTES, DEFAULT_DAY_ROLLOVER_HOUR } from "../config/uiConstants.js";

const ctx = {
    config: null,
    lineup: [],
    days: [],
    stages: [],
    stageOrder: [],
    stagesByName: new Map()
};

function normalizeStage(stage) {
    const palette = STAGE_PALETTES[stage.palette] ? stage.palette : "neutral";
    return {
        name: stage.name,
        shortName: stage.shortName || stage.name,
        palette,
        theme: `stage-palette-${palette}`
    };
}

export function setEditionContext(config, lineup) {
    ctx.config = config;
    ctx.lineup = Array.isArray(lineup) ? lineup : [];

    const derivedDays = [...new Set(ctx.lineup.map(b => b.day))];
    ctx.days = Array.isArray(config.days) && config.days.length > 0 ? [...config.days] : derivedDays;

    const declared = (config.stages || []).map(normalizeStage);
    const declaredNames = new Set(declared.map(s => s.name));
    const undeclared = [...new Set(ctx.lineup.map(b => b.stage))]
        .filter(name => !declaredNames.has(name))
        .map(name => normalizeStage({ name, palette: "neutral" }));

    ctx.stages = [...declared, ...undeclared];
    ctx.stageOrder = ctx.stages.map(s => s.name);
    ctx.stagesByName = new Map(ctx.stages.map(s => [s.name, s]));
}

export function getEditionConfig() {
    return ctx.config;
}

export function getEditionId() {
    return ctx.config?.id || null;
}

export function getEditionTitle() {
    return ctx.config ? `${ctx.config.name} ${ctx.config.year}` : "Festival";
}

export function getLineup() {
    return ctx.lineup;
}

export function getDays() {
    return ctx.days;
}

export function getStageOrder() {
    return ctx.stageOrder;
}

export function getStage(name) {
    return ctx.stagesByName.get(name) || normalizeStage({ name, palette: "neutral" });
}

export function getStagePrintColors(name) {
    return STAGE_PALETTES[getStage(name).palette];
}

export function getDayRolloverHour() {
    return ctx.config?.dayRolloverHour ?? DEFAULT_DAY_ROLLOVER_HOUR;
}

// Grandes familles musicales, déduites du texte libre `style` des line-ups ("Thrash Metal / Hardcore").
// Un groupe peut appartenir à plusieurs familles. Les motifs sont testés sur chaque partie du style.
export const STYLE_FAMILIES = [
    { id: "heavy", label: "Heavy / Power", pattern: /heavy metal|nwobhm|speed metal|\bpower\b|^speed$|^(modern |parody )?heavy$|(traditional|symphonic|melodic|modern|medieval|theatrical heavy|glam|viking|^)\s?metal( \(.*)?$/ },
    { id: "thrash", label: "Thrash", pattern: /thrash/ },
    { id: "death", label: "Death / Grind", pattern: /\bdeath\b|grind|slam|deathcore/ },
    { id: "black", label: "Black", pattern: /black/ },
    { id: "doom", label: "Doom / Stoner", pattern: /doom|stoner|sludge|drone|desert|fuzz/ },
    { id: "hardcore", label: "Hardcore / Core", pattern: /hardcore|(?<!grind)(?<!baroque)core\b|beatdown|screamo|powerviolence/ },
    { id: "punk", label: "Punk", pattern: /punk|\boi!|d-beat|uk82|crust|cowpunk/ },
    { id: "altmetal", label: "Nu / Alt / Indus", pattern: /nu[ -]|industrial|alternative metal|alt-metal|groove|rap metal|trap metal|funk metal|djent|aggrotech|\bebm\b/ },
    { id: "prog", label: "Prog / Post", pattern: /\bprog|post-(metal|rock|black|doom)|math|avant|shoegaze|blackgaze|doomgaze|synthgaze|experimental|zeuhl|krautrock|instrumental|atmospheric/ },
    { id: "goth", label: "Gothique / Wave", pattern: /goth|darkwave|coldwave|post-punk|dark rock|synth-pop/ },
    { id: "folk", label: "Folk / Pagan", pattern: /folk|pagan|viking|celtic|medieval|pirate|country|oriental|flamenco|chanson/ },
    { id: "rock", label: "Rock", pattern: /rock(?!abilly metal)|grunge|glam|sleaze|emo\b|surf|\brock\b/ },
    { id: "pop", label: "Pop", pattern: /\bpop\b|indie|r&b|neo-soul|urban|hyperpop|yéyé/ },
    { id: "rap", label: "Rap", pattern: /\brap\b|hip-hop|rapcore|reggaeton|dancehall/ },
    { id: "electro", label: "Électro", pattern: /electr|techno|house|(uk|speed) garage|uk bass|bass$|trance|rave|synthwave|darksynth|breakbeat|big beat|dance(?!-metal|hall)|eurodance|french touch|club/ }
];

const OTHER = { id: "other", label: "Autres" };

const cache = new Map();

export function getStyleFamilies(style) {
    const text = String(style || "");
    if (!cache.has(text)) {
        const parts = text.toLowerCase().split("/").map(p => p.trim()).filter(Boolean);
        const ids = STYLE_FAMILIES.filter(f => parts.some(p => f.pattern.test(p))).map(f => f.id);
        cache.set(text, ids.length ? ids : [OTHER.id]);
    }
    return cache.get(text);
}

// Familles présentes dans un line-up, avec leur nombre de groupes.
export function listStyleFamilies(lineup) {
    const counts = new Map();
    lineup.forEach(item => getStyleFamilies(item.style).forEach(id => counts.set(id, (counts.get(id) || 0) + 1)));
    return [...STYLE_FAMILIES, OTHER]
        .filter(f => counts.has(f.id))
        .map(f => ({ id: f.id, label: f.label, count: counts.get(f.id) }));
}

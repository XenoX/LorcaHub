"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deriveCoreAllowed = deriveCoreAllowed;
exports.deriveInfinityAllowed = deriveInfinityAllowed;
exports.normalizeColor = normalizeColor;
exports.normalizeColors = normalizeColors;
exports.deriveCardType = deriveCardType;
exports.deriveCardRarity = deriveCardRarity;
exports.normalizeSetCode = normalizeSetCode;
exports.mapOfficialToLorcanaSetCode = mapOfficialToLorcanaSetCode;
exports.mapLorcanaToOfficialSetCode = mapLorcanaToOfficialSetCode;
exports.splitArtists = splitArtists;
exports.constructFullName = constructFullName;
exports.extractStory = extractStory;
exports.normalizeSubtypes = normalizeSubtypes;
exports.sortColors = sortColors;
exports.extractCardNumberAndVariant = extractCardNumberAndVariant;
exports.extractCardNumber = extractCardNumber;
const client_1 = require("@prisma/client");
/**
 * Derives coreAllowed flag from official API's set_rotation_state
 */
function deriveCoreAllowed(rotationState) {
    return rotationState === 'CoreConstructed';
}
/**
 * Derives infinityAllowed flag from official API's set_rotation_state
 * Cards allowed in Core are also allowed in Infinity
 */
function deriveInfinityAllowed(rotationState) {
    return rotationState === 'InfinityConstructed' || rotationState === 'CoreConstructed';
}
/**
 * Normalizes color from official API format (AMBER) to our format (Amber)
 */
function normalizeColor(apiColor) {
    const colorMap = {
        'AMBER': 'Amber',
        'AMETHYST': 'Amethyst',
        'EMERALD': 'Emerald',
        'RUBY': 'Ruby',
        'SAPPHIRE': 'Sapphire',
        'STEEL': 'Steel',
    };
    return colorMap[apiColor] || apiColor;
}
/**
 * Normalizes array of colors from official API format
 */
function normalizeColors(apiColors) {
    return apiColors.map(normalizeColor);
}
/**
 * Derives CardType from official API category
 */
function deriveCardType(category) {
    const typeMap = {
        'characters': client_1.CardType.CHARACTER,
        'actions': client_1.CardType.ACTION,
        'items': client_1.CardType.ITEM,
        'locations': client_1.CardType.LOCATION,
        'songs': client_1.CardType.ACTION, // Songs are treated as actions
    };
    return typeMap[category.toLowerCase()] || client_1.CardType.CHARACTER;
}
/**
 * Derives CardRarity from official API rarity string
 * Handles both formats: "RARE", "Rare", "Super Rare", "SUPER_RARE", "SUPER"
 */
function deriveCardRarity(apiRarity) {
    // Normalize to uppercase and replace spaces/underscores
    const normalized = apiRarity.toUpperCase().replace(/[\s_]/g, '_');
    const rarityMap = {
        'COMMON': client_1.CardRarity.COMMON,
        'UNCOMMON': client_1.CardRarity.UNCOMMON,
        'RARE': client_1.CardRarity.RARE,
        'SUPER': client_1.CardRarity.SUPER_RARE, // Official API format
        'SUPER_RARE': client_1.CardRarity.SUPER_RARE, // LorcanaJSON format
        'LEGENDARY': client_1.CardRarity.LEGENDARY,
        'EPIC': client_1.CardRarity.EPIC,
        'ENCHANTED': client_1.CardRarity.ENCHANTED,
        'ICONIC': client_1.CardRarity.ICONIC,
        'SPECIAL': client_1.CardRarity.SPECIAL,
    };
    return rarityMap[normalized] || client_1.CardRarity.COMMON;
}
/**
 * Normalizes set code from official API format (set1) to our format (1)
 * Keeps quest/gateway prefixes as-is (quest1, gateway1, etc.)
 */
function normalizeSetCode(apiSetId) {
    if (!apiSetId || typeof apiSetId !== 'string') {
        return '';
    }
    // Strip "set" prefix first
    let normalized = apiSetId.replace(/^set/i, '');
    // Convert quest1 → Q1, quest2 → Q2
    const questMatch = normalized.match(/^quest(\d+)$/i);
    if (questMatch) {
        return `Q${questMatch[1]}`;
    }
    return normalized;
}
/**
 * Maps Official API set codes to LorcanaJSON set codes
 * Official: quest1, quest2, gateway1 → LorcanaJSON: Q1, Q2, gateway1
 */
function mapOfficialToLorcanaSetCode(officialSetCode) {
    // quest1 → Q1, quest2 → Q2
    const questMatch = officialSetCode.match(/^quest(\d+)$/i);
    if (questMatch) {
        return `Q${questMatch[1]}`;
    }
    // All other sets remain the same (1, 2, 3, gateway1, etc.)
    return officialSetCode;
}
/**
 * Maps LorcanaJSON set codes to Official API set codes
 * LorcanaJSON: Q1, Q2 → Official: quest1, quest2
 */
function mapLorcanaToOfficialSetCode(lorcanaSetCode) {
    // Q1 → quest1, Q2 → quest2
    const questMatch = lorcanaSetCode.match(/^Q(\d+)$/i);
    if (questMatch) {
        return `quest${questMatch[1]}`;
    }
    // All other sets remain the same (1, 2, 3, gateway1, etc.)
    return lorcanaSetCode;
}
/**
 * Splits artist string from official API format ("Artist1 / Artist2") to array
 */
function splitArtists(authorString) {
    if (!authorString)
        return [];
    return authorString.split(' / ').map(a => a.trim()).filter(a => a.length > 0);
}
/**
 * Constructs full card name from name and subtitle
 */
function constructFullName(name, subtitle) {
    if (!subtitle || subtitle.trim() === '') {
        return name;
    }
    return `${name} - ${subtitle}`;
}
/**
 * Extracts story from keywords array (filters out generic keywords like "Lorcana")
 */
function extractStory(keywords) {
    if (!keywords || keywords.length === 0)
        return null;
    // Filter out generic keywords
    const genericKeywords = ['Lorcana', 'Zootropolis'];
    const filteredKeywords = keywords.filter(k => !genericKeywords.some(generic => k.toLowerCase().includes(generic.toLowerCase())));
    return filteredKeywords.length > 0 ? filteredKeywords[0] : null;
}
/**
 * Normalizes subtypes array from official API
 */
function normalizeSubtypes(apiSubtypes) {
    if (!apiSubtypes)
        return [];
    return apiSubtypes.filter(s => s && s.trim().length > 0);
}
/**
 * Sorts colors according to official Lorcana color order
 * Order: Amber, Amethyst, Emerald, Ruby, Sapphire, Steel
 */
function sortColors(colors) {
    const colorOrder = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
    return [...colors].sort((a, b) => {
        const indexA = colorOrder.indexOf(a);
        const indexB = colorOrder.indexOf(b);
        return indexA - indexB;
    });
}
/**
 * Extracts card number and variant from card_identifier
 * Formats:
 * - "2/204 EN 1" → { number: 2, variant: null } (regular card)
 * - "8/C1 EN 1" → { number: 8, variant: "c1" } (promo card)
 * - "2/P3 EN 1" → { number: 2, variant: "p3" } (promo card)
 * - "15/D23 EN 1" → { number: 15, variant: "d23" } (promo card)
 * - "1TFC EN 1/P1" → { number: 1, variant: "p1" } (TFC promo special format)
 * @param cardIdentifier - Card identifier from official API
 * @returns Object with number and variant, or null if invalid format
 */
function extractCardNumberAndVariant(cardIdentifier) {
    if (!cardIdentifier || typeof cardIdentifier !== 'string') {
        return null;
    }
    // Special format for TFC promos: "1TFC EN 1/P1" or "1TFC EN 2/P1"
    // Extract the part after "EN " which contains "number/variant"
    const tfcMatch = cardIdentifier.match(/TFC\s+EN\s+(\d+)\/([A-Z0-9]+)/i);
    if (tfcMatch && tfcMatch[1] && tfcMatch[2]) {
        const number = parseInt(tfcMatch[1], 10);
        const variantCode = tfcMatch[2];
        // Variant code should always be present in this format
        const variant = variantCode.toLowerCase();
        return { number, variant };
    }
    // Parse standard format: "2/204 EN 1" or "8/C1 EN 1"
    // Capture: number before slash, then either a number or alphanumeric after slash
    const match = cardIdentifier.match(/^(\d+)\/([A-Z0-9]+)\s/i);
    if (match && match[1] && match[2]) {
        const number = parseInt(match[1], 10);
        const afterSlash = match[2];
        // If afterSlash is purely numeric, it's the total count (regular card, no variant)
        // If it contains letters, it's a variant code (promo card)
        const isNumericOnly = /^\d+$/.test(afterSlash);
        const variant = isNumericOnly ? null : afterSlash.toLowerCase();
        return { number, variant };
    }
    return null;
}
/**
 * Extracts card number from card_identifier (legacy function, kept for compatibility)
 * Format: "2/204 EN 1" → 2
 * @param cardIdentifier - Card identifier from official API (e.g., "2/204 EN 1")
 * @returns Card number in the set
 */
function extractCardNumber(cardIdentifier) {
    const result = extractCardNumberAndVariant(cardIdentifier);
    return result ? result.number : null;
}
//# sourceMappingURL=cardDataNormalizers.js.map
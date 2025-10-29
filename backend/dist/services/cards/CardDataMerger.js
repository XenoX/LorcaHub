"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.fetchLorcanaJson = fetchLorcanaJson;
exports.fetchOfficialCatalog = fetchOfficialCatalog;
exports.findLorcanaCardById = findLorcanaCardById;
exports.extractAbilityTexts = extractAbilityTexts;
exports.normalizeLorcanaColors = normalizeLorcanaColors;
exports.mergeCardData = mergeCardData;
exports.mergeSetData = mergeSetData;
const axios_1 = __importDefault(require("axios"));
const cardDataNormalizers_1 = require("../../utils/cardDataNormalizers");
const ImageSelector_1 = require("./ImageSelector");
// ============================================
// API URLs
// ============================================
const LORCANA_JSON_URLS = {
    en: 'https://lorcanajson.org/files/current/en/allCards.json',
    fr: 'https://lorcanajson.org/files/current/fr/allCards.json',
    de: 'https://lorcanajson.org/files/current/de/allCards.json',
    it: 'https://lorcanajson.org/files/current/it/allCards.json',
};
const OFFICIAL_API_BASE = 'https://api.lorcana.ravensburger.com/v3/catalog';
const LANGUAGES = ['en', 'fr', 'de', 'it'];
// ============================================
// Fetch Functions
// ============================================
async function fetchLorcanaJson(language) {
    const url = LORCANA_JSON_URLS[language];
    if (!url) {
        throw new Error(`Unsupported language: ${language}`);
    }
    console.log(`📥 Fetching LorcanaJSON ${language.toUpperCase()} from ${url}...`);
    const response = await axios_1.default.get(url);
    return response.data;
}
async function fetchOfficialCatalog(language) {
    const url = `${OFFICIAL_API_BASE}/${language}`;
    console.log(`📥 Fetching Official API ${language.toUpperCase()} from ${url}...`);
    const response = await axios_1.default.get(url);
    return response.data;
}
// ============================================
// Helper Functions
// ============================================
/**
 * Finds a LorcanaJSON card by culture_invariant_id
 */
function findLorcanaCardById(lorcanaCards, cultureInvariantId) {
    return lorcanaCards.find(c => c.id === cultureInvariantId) || null;
}
/**
 * Extracts ability texts from LorcanaJSON ability objects
 */
function extractAbilityTexts(abilities) {
    if (!abilities || !Array.isArray(abilities)) {
        return [];
    }
    return abilities
        .map(ability => ability.fullText || ability.effect || '')
        .filter(text => text.trim() !== '');
}
/**
 * Normalizes LorcanaJSON colors to array format
 */
function normalizeLorcanaColors(color) {
    if (!color)
        return [];
    if (Array.isArray(color))
        return color;
    // Handle bi-color format: "Amber-Steel" → ["Amber", "Steel"]
    if (color.includes('-')) {
        return color.split('-');
    }
    return [color];
}
/**
 * Merges data from Official API card and optional LorcanaJSON card
 * Priority:
 * - Images: LorcanaJSON > Official detail > Official thumbnail
 * - Dates/CardMarket: LorcanaJSON only
 * - Format legality: Official API (from set_rotation_state)
 * - Abilities/Keywords: LorcanaJSON only (Official API doesn't provide structured data)
 */
function mergeCardData(officialCard, lorcanaCard, category, officialSet, lorcanaSet, allLanguagesOfficial, allLanguagesLorcana) {
    const setCode = (0, cardDataNormalizers_1.normalizeSetCode)(officialCard.card_sets?.[0]);
    const cardType = (0, cardDataNormalizers_1.deriveCardType)(category);
    const rarity = (0, cardDataNormalizers_1.deriveCardRarity)(officialCard.rarity);
    // Merge colors (prefer LorcanaJSON if available, as it may have better data)
    const colors = lorcanaCard
        ? (0, cardDataNormalizers_1.sortColors)(normalizeLorcanaColors(lorcanaCard.color))
        : (0, cardDataNormalizers_1.sortColors)((0, cardDataNormalizers_1.normalizeColors)(officialCard.magic_ink_colors.map(cardDataNormalizers_1.normalizeColor)));
    // Merge artists (prefer LorcanaJSON if available)
    const artists = lorcanaCard
        ? (lorcanaCard.artists || [])
        : (0, cardDataNormalizers_1.splitArtists)(officialCard.author || '');
    // Merge subtypes (prefer LorcanaJSON if available)
    const subtypes = lorcanaCard
        ? (lorcanaCard.subtypes || [])
        : (0, cardDataNormalizers_1.normalizeSubtypes)(officialCard.subtypes);
    // Select best image
    const imageSelection = (0, ImageSelector_1.selectBestImage)({
        lorcanaJsonImageUrl: lorcanaCard?.images.full || null,
        lorcanaJsonFoilUrl: lorcanaCard?.images.foil || null,
        officialDetailImageUrl: officialCard.variants?.[0]?.detail_image_url || null,
        officialThumbnailUrl: officialCard.thumbnail_url || null,
    });
    // Format legality from card's set_rotation_state (Official API provides it at card level)
    const coreAllowed = (0, cardDataNormalizers_1.deriveCoreAllowed)(officialCard.set_rotation_state);
    const infinityAllowed = (0, cardDataNormalizers_1.deriveInfinityAllowed)(officialCard.set_rotation_state);
    // CardMarket URL only from LorcanaJSON
    const cardMarketUrl = lorcanaCard?.externalLinks?.cardmarketUrl || null;
    // Extract card number and variant from card_identifier
    // Regular: "2/204 EN 1" → { number: 2, variant: null }
    // Promo: "8/C1 EN 1" → { number: 8, variant: "c1" }
    const cardInfo = (0, cardDataNormalizers_1.extractCardNumberAndVariant)(officialCard.card_identifier);
    // Prefer LorcanaJSON data if available, otherwise use official API
    const cardNumber = lorcanaCard?.number
        ? (typeof lorcanaCard.number === 'number' ? lorcanaCard.number : parseInt(lorcanaCard.number, 10))
        : (cardInfo?.number ?? officialCard.sort_number ?? 0);
    // variant must be a string (not null) since the database field is non-nullable
    const variant = lorcanaCard?.variant || cardInfo?.variant || '';
    // Build translations for all languages
    const translations = {};
    for (const lang of LANGUAGES) {
        const officialLangCatalog = allLanguagesOfficial[lang];
        const officialLangCards = officialLangCatalog.cards[category] || [];
        const officialLangCard = officialLangCards.find(c => c.culture_invariant_id === officialCard.culture_invariant_id);
        const lorcanaLangData = allLanguagesLorcana[lang];
        const lorcanaLangCard = lorcanaLangData?.cards.find(c => c.id === officialCard.culture_invariant_id) || null;
        if (officialLangCard) {
            // Prefer LorcanaJSON translation data if available
            const name = lorcanaLangCard?.name || officialLangCard.name;
            const version = lorcanaLangCard?.version || officialLangCard.subtitle || null;
            const fullName = lorcanaLangCard?.fullName || (0, cardDataNormalizers_1.constructFullName)(officialLangCard.name, officialLangCard.subtitle);
            const text = lorcanaLangCard?.fullText || officialLangCard.rules_text || '';
            const flavorText = lorcanaLangCard?.flavorText || officialLangCard.flavor_text || null;
            const story = lorcanaLangCard?.story || (0, cardDataNormalizers_1.extractStory)(officialLangCard.searchable_keywords || []);
            // Select best image for this language
            const langImageSelection = (0, ImageSelector_1.selectBestImage)({
                lorcanaJsonImageUrl: lorcanaLangCard?.images.full || null,
                lorcanaJsonFoilUrl: lorcanaLangCard?.images.foil || null,
                officialDetailImageUrl: officialLangCard.variants?.[0]?.detail_image_url || null,
                officialThumbnailUrl: officialLangCard.thumbnail_url || null,
            });
            // Abilities and keywords only from LorcanaJSON (Official API doesn't provide structured data)
            const abilities = lorcanaLangCard ? extractAbilityTexts(lorcanaLangCard.abilities) : [];
            const keywordAbilities = lorcanaLangCard?.keywordAbilities || [];
            translations[lang] = {
                name,
                version,
                fullName,
                text,
                flavorText,
                imageUrl: langImageSelection.imageUrl || '',
                story,
                cardIdentifier: officialLangCard.card_identifier || null,
                thumbnailUrl: langImageSelection.thumbnailUrl,
                abilities,
                keywordAbilities,
            };
        }
    }
    return {
        globalId: officialCard.culture_invariant_id,
        setCode,
        number: cardNumber,
        variant,
        type: cardType,
        cost: officialCard.ink_cost,
        inkwell: officialCard.ink_convertible ?? false,
        colors,
        strength: officialCard.strength ?? null,
        willpower: officialCard.willpower ?? null,
        lore: officialCard.quest_value ?? null,
        moveCost: officialCard.move_cost ?? null,
        rarity,
        imageUrl: imageSelection.imageUrl || '',
        imageFoilUrl: imageSelection.imageFoilUrl,
        cardMarketUrl,
        coreAllowed,
        infinityAllowed,
        subtypes,
        artists,
        translations,
    };
}
/**
 * Merges set data from Official API and optional LorcanaJSON
 * Priority:
 * - Basic info: Official API (sort_number, type)
 * - Dates: LorcanaJSON only (Official API doesn't provide them)
 * - Format legality: LorcanaJSON (Official API provides it at card level, not set level)
 */
function mergeSetData(officialSet, lorcanaSet) {
    const setCode = (0, cardDataNormalizers_1.normalizeSetCode)(officialSet.id);
    // Dates only from LorcanaJSON (Official API doesn't provide them)
    const releaseDate = lorcanaSet?.releaseDate
        ? new Date(lorcanaSet.releaseDate)
        : null;
    const prereleaseDate = lorcanaSet?.prereleaseDate
        ? new Date(lorcanaSet.prereleaseDate)
        : null;
    // Format legality from LorcanaJSON (Official API has it at card level)
    const coreAllowed = lorcanaSet?.allowedInFormats?.Core?.allowed ?? true;
    const infinityAllowed = lorcanaSet?.allowedInFormats?.Infinity?.allowed ?? true;
    // Type normalization (EXPANSION → expansion)
    const setType = officialSet.type.toLowerCase();
    return {
        setCode,
        number: officialSet.sort_number,
        type: setType,
        releaseDate,
        prereleaseDate,
        hasAllCards: lorcanaSet?.hasAllCards ?? true,
        coreAllowed,
        infinityAllowed,
    };
}
//# sourceMappingURL=CardDataMerger.js.map
import axios from 'axios';
import { PrismaClient } from '@prisma/client';
import {
  deriveCoreAllowed,
  deriveInfinityAllowed,
  normalizeColor,
  normalizeColors,
  deriveCardType,
  deriveCardRarity,
  normalizeSetCode,
  selectPrimarySetCode,
  mapOfficialToLorcanaSetCode,
  mapLorcanaToOfficialSetCode,
  splitArtists,
  constructFullName,
  extractStory,
  normalizeSubtypes,
  sortColors,
  extractCardNumber,
  extractCardNumberAndVariant,
  normalizeCardMarketUrl,
  extractAbilitiesFromRulesText,
  extractKeywordAbilitiesFromRulesText,
  normalizeOfficialRulesText,
} from '../../utils/cardDataNormalizers';
import { selectBestImage } from './ImageSelector';

// ============================================
// Type Definitions
// ============================================

interface LorcanaCard {
  id: number;
  name: string;
  version?: string;
  fullName: string;
  cost: number;
  inkwell: boolean;
  color?: string | string[];
  type: string;
  strength?: number;
  willpower?: number;
  lore?: number;
  moveCost?: number;
  rarity: string;
  fullText?: string;
  flavorText?: string;
  story?: string;
  abilities?: Array<{ fullText?: string; effect?: string }>;
  keywordAbilities?: string[];
  images: {
    full: string;
    foil?: string;
  };
  foilTypes?: string[]; // Array of foil types (e.g., ["Standard", "Foil"])
  allowedInFormats: {
    Core: { allowed: boolean; bannedSinceDate?: string };
    Infinity: { allowed: boolean; bannedSinceDate?: string };
  };
  subtypes?: string[];
  artists?: string[];
  setCode: string;
  number: string | number;
  variant?: string;
  externalLinks?: {
    cardmarketUrl?: string;
  };
}

interface LorcanaSet {
  number: number;
  name: string;
  type: string;
  releaseDate: string | null;
  prereleaseDate: string | null;
  hasAllCards: boolean;
  allowedInFormats: {
    Core: { allowed: boolean };
    Infinity: { allowed: boolean };
  };
}

interface LorcanaJsonResponse {
  sets: Record<string, LorcanaSet>;
  cards: LorcanaCard[];
}

interface OfficialCardSet {
  id: string;
  sort_number: number;
  name: string;
  type: string; // "EXPANSION", "PROMO", etc.
  thumbnail_image_url?: string;
}

interface OfficialCard {
  culture_invariant_id: number;
  deck_building_id: string;
  name: string;
  subtitle?: string | null;
  title?: string;
  magic_ink_colors: string[];
  ink_convertible?: boolean;
  ink_cost: number;
  rarity: string;
  strength?: number | null;
  willpower?: number | null;
  quest_value?: number | null;
  move_cost?: number | null;
  rules_text?: string | null;
  flavor_text?: string | null;
  author?: string;
  searchable_keywords?: string[];
  subtypes?: string[];
  card_identifier?: string;
  card_sets: string[];
  sort_number?: number;
  thumbnail_url?: string;
  variants?: Array<{
    variant_id: string; // e.g., "Standard" or "Foiled"
    detail_image_url?: string;
    foil_type?: string;
    foil_mask_url?: string;
  }>;
  set_rotation_state?: string;
}

interface OfficialCatalogResponse {
  card_sets: OfficialCardSet[];
  cards: {
    characters?: OfficialCard[];
    actions?: OfficialCard[];
    items?: OfficialCard[];
    locations?: OfficialCard[];
    songs?: OfficialCard[];
  };
}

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
const LANGUAGES = ['en', 'fr', 'de', 'it'] as const;

// ============================================
// Fetch Functions
// ============================================

// Manual translation fixes for known Official API errors
// Key: culture_invariant_id, Value: { lang: { field: correctedValue } }
const TRANSLATION_FIXES: Record<number, Record<string, { name?: string; fullName?: string }>> = {
  // Official API FR returns "Force hypnotique" instead of "Qui trouve, garde" for promo 4/P2
  1183: { fr: { name: 'Qui trouve, garde', fullName: 'Qui trouve, garde' } },
};

export async function fetchLorcanaJson(language: string): Promise<LorcanaJsonResponse> {
  const url = LORCANA_JSON_URLS[language as keyof typeof LORCANA_JSON_URLS];
  if (!url) {
    throw new Error(`Unsupported language: ${language}`);
  }

  console.log(`📥 Fetching LorcanaJSON ${language.toUpperCase()} from ${url}...`);
  const response = await axios.get<LorcanaJsonResponse>(url);
  return response.data;
}

export async function fetchOfficialCatalog(language: string): Promise<OfficialCatalogResponse> {
  const url = `${OFFICIAL_API_BASE}/${language}`;
  console.log(`📥 Fetching Official API ${language.toUpperCase()} from ${url}...`);
  const response = await axios.get<OfficialCatalogResponse>(url);
  return response.data;
}

// ============================================
// Helper Functions
// ============================================

/**
 * Finds a LorcanaJSON card by culture_invariant_id
 */
export function findLorcanaCardById(
  lorcanaCards: LorcanaCard[],
  cultureInvariantId: number
): LorcanaCard | null {
  return lorcanaCards.find(c => c.id === cultureInvariantId) || null;
}

/**
 * Extracts ability texts from LorcanaJSON ability objects
 */
export function extractAbilityTexts(abilities?: Array<{ fullText?: string; effect?: string }>): string[] {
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
export function normalizeLorcanaColors(color?: string | string[]): string[] {
  if (!color) return [];
  if (Array.isArray(color)) return color;

  // Handle bi-color format: "Amber-Steel" → ["Amber", "Steel"]
  if (color.includes('-')) {
    return color.split('-');
  }

  return [color];
}

// ============================================
// Foil Detection Logic
// ============================================

/**
 * Determines if a card exists in non-foil version
 * Priority:
 * - LorcanaJSON: Check if foilTypes array includes "None"
 * - Official API: Check if variants array includes variant_id "Regular"
 */
export function deriveHasNonFoil(
  lorcanaCard: LorcanaCard | null,
  officialCard: OfficialCard
): boolean {
  // Check LorcanaJSON first (if available)
  if (lorcanaCard?.foilTypes && Array.isArray(lorcanaCard.foilTypes)) {
    return lorcanaCard.foilTypes.some(
      type => type.toLowerCase() === 'none'
    );
  }

  // Fallback to Official API variants
  if (officialCard.variants && Array.isArray(officialCard.variants)) {
    return officialCard.variants.some(
      variant => variant.variant_id?.toLowerCase() === 'regular'
    );
  }

  // Default to true if no data available
  return true;
}

/**
 * Determines if a card exists in foil version
 * Priority:
 * - LorcanaJSON: Check if foilTypes array has more than just "None"
 *   e.g., ["None", "Silver"] means foil exists, ["None"] means no foil
 * - Official API: Check if variants array includes variant_id "Foiled"
 */
export function deriveHasFoil(
  lorcanaCard: LorcanaCard | null,
  officialCard: OfficialCard
): boolean {
  // Check LorcanaJSON first (if available)
  if (lorcanaCard?.foilTypes && Array.isArray(lorcanaCard.foilTypes)) {
    // If foilTypes has more than just "None", the card has foil versions
    // e.g., ["None", "Silver"] or ["None", "Foil"] means foil exists
    return lorcanaCard.foilTypes.length > 1 ||
           (lorcanaCard.foilTypes.length === 1 && lorcanaCard.foilTypes[0].toLowerCase() !== 'none');
  }

  // Fallback to Official API variants
  if (officialCard.variants && Array.isArray(officialCard.variants)) {
    return officialCard.variants.some(
      variant => variant.variant_id?.toLowerCase() === 'foiled'
    );
  }

  return false;
}

// ============================================
// Merge Logic
// ============================================

export interface MergedCardData {
  // Core card data (from Official API or LorcanaJSON)
  globalId: number;
  setCode: string;
  number: number;
  variant: string; // Non-nullable since database field is non-nullable with default ''
  type: string;
  cost: number;
  inkwell: boolean;
  colors: string[];
  strength: number | null;
  willpower: number | null;
  lore: number | null;
  moveCost: number | null;
  rarity: string;
  imageUrl: string;
  imageFoilUrl: string | null;
  hasNonFoil: boolean; // Indicates if card exists in non-foil version
  hasFoil: boolean; // Indicates if card exists in foil version
  cardMarketUrl: string | null;
  coreAllowed: boolean;
  coreBannedSince: Date | null;
  infinityAllowed: boolean;
  infinityBannedSince: Date | null;
  artists: string[];

  // Translation data per language
  translations: Record<string, {
    name: string;
    version: string | null;
    fullName: string;
    text: string;
    flavorText: string | null;
    imageUrl: string;
    story: string | null;
    cardIdentifier: string | null;
    thumbnailUrl: string | null;
    abilities: string[];
    keywordAbilities: string[];
    subtypes: string[]; // Translated subtypes for this language
  }>;
}

/**
 * Merges data from Official API card and optional LorcanaJSON card
 * Priority:
 * - Core data (name, version, colors, artists, stats): Official API > LorcanaJSON
 * - Images: Official detail > LorcanaJSON > Official thumbnail
 * - Text/FlavorText: LorcanaJSON > Official (LorcanaJSON has Unicode symbols ⟳, ⬡)
 * - Abilities/Keywords: LorcanaJSON > parsed from Official rules_text
 * - Dates/CardMarket/FoilImages: LorcanaJSON only
 * - Format legality: Official API (from set_rotation_state)
 */
export async function mergeCardData(
  officialCard: OfficialCard,
  lorcanaCard: LorcanaCard | null,
  category: string,
  officialSet: OfficialCardSet,
  lorcanaSet: LorcanaSet | null,
  allLanguagesOfficial: Record<string, OfficialCatalogResponse>,
  allLanguagesLorcana: Record<string, LorcanaJsonResponse>,
  uploadToB2: boolean = false,
  keywordAbilitiesByLang: Record<string, string[]> = {}
): Promise<MergedCardData> {
  // Use selectPrimarySetCode to prioritize original sets over quest/gateway reprints
  const setCode = selectPrimarySetCode(officialCard.card_sets);
  const cardType = deriveCardType(category);
  const rarity = deriveCardRarity(officialCard.rarity);

  // Merge colors (prefer Official API, fallback to LorcanaJSON)
  const colors = officialCard.magic_ink_colors?.length
    ? sortColors(normalizeColors(officialCard.magic_ink_colors.map(normalizeColor)))
    : sortColors(normalizeLorcanaColors(lorcanaCard?.color));

  // Merge artists (prefer Official API, fallback to LorcanaJSON)
  const artists = officialCard.author
    ? splitArtists(officialCard.author)
    : (lorcanaCard?.artists || []);

  // Extract card number and variant BEFORE selecting images (needed for B2 upload)
  const cardInfo = extractCardNumberAndVariant(officialCard.card_identifier);
  const cardNumber = lorcanaCard?.number
    ? (typeof lorcanaCard.number === 'number' ? lorcanaCard.number : parseInt(lorcanaCard.number, 10))
    : (cardInfo?.number ?? officialCard.sort_number ?? 0);
  const variant = lorcanaCard?.variant || cardInfo?.variant || '';

  // Select best image
  const imageSelection = await selectBestImage({
    lorcanaJsonImageUrl: lorcanaCard?.images.full || null,
    lorcanaJsonFoilUrl: lorcanaCard?.images.foil || null,
    officialDetailImageUrl: officialCard.variants?.[0]?.detail_image_url || null,
    officialThumbnailUrl: officialCard.thumbnail_url || null,
    uploadToB2,
    language: 'en', // Use English for main card image
    setCode,
    cardNumber,
    variant: variant || null,
  });

  // Format legality from card's set_rotation_state (Official API provides it at card level)
  const coreAllowed = deriveCoreAllowed(officialCard.set_rotation_state);
  const infinityAllowed = deriveInfinityAllowed(officialCard.set_rotation_state);

  // Ban dates from LorcanaJSON (individual card bans, not set rotation)
  const coreBannedSince = lorcanaCard?.allowedInFormats?.Core?.bannedSinceDate
    ? new Date(lorcanaCard.allowedInFormats.Core.bannedSinceDate) : null;
  const infinityBannedSince = lorcanaCard?.allowedInFormats?.Infinity?.bannedSinceDate
    ? new Date(lorcanaCard.allowedInFormats.Infinity.bannedSinceDate) : null;

  // CardMarket URL only from LorcanaJSON (with normalization for known issues)
  const cardMarketUrl = normalizeCardMarketUrl(lorcanaCard?.externalLinks?.cardmarketUrl || null);

  // Determine if card has non-foil and foil versions
  let hasNonFoil = deriveHasNonFoil(lorcanaCard, officialCard);
  const hasFoil = deriveHasFoil(lorcanaCard, officialCard);

  // Manual override: These C1 Challenge cards exist in both non-foil and foil versions
  // Source: CardMarket listings confirm both versions exist
  if (officialCard.card_identifier) {
    const cardIdentifierLower = officialCard.card_identifier.toLowerCase();
    const c1CardsWithNonFoil = ['3/c1', '4/c1', '8/c1', '9/c1', '10/c1'];
    if (c1CardsWithNonFoil.some(id => cardIdentifierLower.includes(id))) {
      hasNonFoil = true;
    }
  }

  // Build translations for all languages
  const translations: MergedCardData['translations'] = {};

  for (const lang of LANGUAGES) {
    const officialLangCatalog = allLanguagesOfficial[lang];
    const officialLangCards = officialLangCatalog.cards[category as keyof typeof officialLangCatalog.cards] || [];
    const officialLangCard = officialLangCards.find(c => c.culture_invariant_id === officialCard.culture_invariant_id);

    const lorcanaLangData = allLanguagesLorcana[lang];
    const lorcanaLangCard = lorcanaLangData?.cards.find(c => c.id === officialCard.culture_invariant_id) || null;

    if (officialLangCard) {
      // Prefer Official API for name/version/fullName (more up-to-date)
      const name = officialLangCard.name || lorcanaLangCard?.name || '';
      const version = officialLangCard.subtitle || lorcanaLangCard?.version || null;
      const fullName = constructFullName(officialLangCard.name, officialLangCard.subtitle) || lorcanaLangCard?.fullName || '';
      // When LorcanaJSON has no data yet (e.g. a freshly released set), the Official API
      // rules_text dialect (\name\, %, <keyword>, {I} tokens) must be normalized to the
      // canonical LorcanaJSON format the extractors and frontend expect.
      const normalizedOfficialText = normalizeOfficialRulesText(officialLangCard.rules_text);
      // Prefer LorcanaJSON for text/flavorText (has Unicode symbols like ⟳, ⬡)
      const text = lorcanaLangCard?.fullText || normalizedOfficialText || '';
      const flavorText = lorcanaLangCard?.flavorText || officialLangCard.flavor_text || null;
      const story = lorcanaLangCard?.story || extractStory(officialLangCard.searchable_keywords || []);

      // Select best image for this language
      const langImageSelection = await selectBestImage({
        lorcanaJsonImageUrl: lorcanaLangCard?.images.full || null,
        lorcanaJsonFoilUrl: lorcanaLangCard?.images.foil || null,
        officialDetailImageUrl: officialLangCard.variants?.[0]?.detail_image_url || null,
        officialThumbnailUrl: officialLangCard.thumbnail_url || null,
        uploadToB2,
        language: lang,
        setCode,
        cardNumber,
        variant: variant || null,
      });

      // Abilities: LorcanaJSON > parsed from normalized Official rules_text
      const abilities = lorcanaLangCard
        ? extractAbilityTexts(lorcanaLangCard.abilities)
        : extractAbilitiesFromRulesText(normalizedOfficialText, keywordAbilitiesByLang[lang] || []);

      // Keyword abilities: LorcanaJSON > parsed from normalized Official rules_text
      const keywordAbilities = lorcanaLangCard?.keywordAbilities
        || extractKeywordAbilitiesFromRulesText(normalizedOfficialText, keywordAbilitiesByLang[lang] || []);

      // Subtypes from Official API (translated per language)
      const subtypes = normalizeSubtypes(officialLangCard.subtypes);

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
        subtypes,
      };
    }
  }

  // Apply manual translation fixes for known Official API errors
  const fixes = TRANSLATION_FIXES[officialCard.culture_invariant_id];
  if (fixes) {
    for (const [lang, fix] of Object.entries(fixes)) {
      if (translations[lang]) {
        if (fix.name) translations[lang].name = fix.name;
        if (fix.fullName) translations[lang].fullName = fix.fullName;
      }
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
    hasNonFoil,
    hasFoil,
    cardMarketUrl,
    coreAllowed,
    coreBannedSince,
    infinityAllowed,
    infinityBannedSince,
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
export function mergeSetData(
  officialSet: OfficialCardSet,
  lorcanaSet: LorcanaSet | null
): {
  setCode: string;
  number: number;
  type: string;
  releaseDate: Date | null;
  prereleaseDate: Date | null;
  hasAllCards: boolean;
  coreAllowed: boolean;
  infinityAllowed: boolean;
} {
  const setCode = normalizeSetCode(officialSet.id);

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

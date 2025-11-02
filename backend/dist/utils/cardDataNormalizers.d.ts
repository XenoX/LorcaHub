import { CardType, CardRarity } from '@prisma/client';
/**
 * Derives coreAllowed flag from official API's set_rotation_state
 */
export declare function deriveCoreAllowed(rotationState?: string | null): boolean;
/**
 * Derives infinityAllowed flag from official API's set_rotation_state
 * Cards allowed in Core are also allowed in Infinity
 */
export declare function deriveInfinityAllowed(rotationState?: string | null): boolean;
/**
 * Normalizes color from official API format (AMBER) to our format (Amber)
 */
export declare function normalizeColor(apiColor: string): string;
/**
 * Normalizes array of colors from official API format
 */
export declare function normalizeColors(apiColors: string[]): string[];
/**
 * Derives CardType from official API category
 */
export declare function deriveCardType(category: string): CardType;
/**
 * Derives CardRarity from official API rarity string
 * Handles both formats: "RARE", "Rare", "Super Rare", "SUPER_RARE", "SUPER"
 */
export declare function deriveCardRarity(apiRarity: string): CardRarity;
/**
 * Normalizes set code from official API format (set1) to our format (1)
 * Keeps quest/gateway prefixes as-is (quest1, gateway1, etc.)
 */
export declare function normalizeSetCode(apiSetId: string | undefined | null): string;
/**
 * Maps Official API set codes to LorcanaJSON set codes
 * Official: quest1, quest2, gateway1 → LorcanaJSON: Q1, Q2, gateway1
 */
export declare function mapOfficialToLorcanaSetCode(officialSetCode: string): string;
/**
 * Maps LorcanaJSON set codes to Official API set codes
 * LorcanaJSON: Q1, Q2 → Official: quest1, quest2
 */
export declare function mapLorcanaToOfficialSetCode(lorcanaSetCode: string): string;
/**
 * Splits artist string from official API format ("Artist1 / Artist2") to array
 */
export declare function splitArtists(authorString: string): string[];
/**
 * Constructs full card name from name and subtitle
 */
export declare function constructFullName(name: string, subtitle?: string | null): string;
/**
 * Extracts story from keywords array (filters out generic keywords like "Lorcana")
 */
export declare function extractStory(keywords: string[]): string | null;
/**
 * Normalizes subtypes array from official API
 */
export declare function normalizeSubtypes(apiSubtypes?: string[] | null): string[];
/**
 * Sorts colors according to official Lorcana color order
 * Order: Amber, Amethyst, Emerald, Ruby, Sapphire, Steel
 */
export declare function sortColors(colors: string[]): string[];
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
export declare function extractCardNumberAndVariant(cardIdentifier?: string | null): {
    number: number;
    variant: string | null;
} | null;
/**
 * Extracts card number from card_identifier (legacy function, kept for compatibility)
 * Format: "2/204 EN 1" → 2
 * @param cardIdentifier - Card identifier from official API (e.g., "2/204 EN 1")
 * @returns Card number in the set
 */
export declare function extractCardNumber(cardIdentifier?: string | null): number | null;
//# sourceMappingURL=cardDataNormalizers.d.ts.map
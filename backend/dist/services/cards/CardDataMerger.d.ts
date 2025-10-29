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
    abilities?: Array<{
        fullText?: string;
        effect?: string;
    }>;
    keywordAbilities?: string[];
    images: {
        full: string;
        foil?: string;
    };
    allowedInFormats: {
        Core: {
            allowed: boolean;
        };
        Infinity: {
            allowed: boolean;
        };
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
        Core: {
            allowed: boolean;
        };
        Infinity: {
            allowed: boolean;
        };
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
    type: string;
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
        variant_id: string;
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
export declare function fetchLorcanaJson(language: string): Promise<LorcanaJsonResponse>;
export declare function fetchOfficialCatalog(language: string): Promise<OfficialCatalogResponse>;
/**
 * Finds a LorcanaJSON card by culture_invariant_id
 */
export declare function findLorcanaCardById(lorcanaCards: LorcanaCard[], cultureInvariantId: number): LorcanaCard | null;
/**
 * Extracts ability texts from LorcanaJSON ability objects
 */
export declare function extractAbilityTexts(abilities?: Array<{
    fullText?: string;
    effect?: string;
}>): string[];
/**
 * Normalizes LorcanaJSON colors to array format
 */
export declare function normalizeLorcanaColors(color?: string | string[]): string[];
export interface MergedCardData {
    globalId: number;
    setCode: string;
    number: number;
    variant: string;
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
    cardMarketUrl: string | null;
    coreAllowed: boolean;
    infinityAllowed: boolean;
    subtypes: string[];
    artists: string[];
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
    }>;
}
/**
 * Merges data from Official API card and optional LorcanaJSON card
 * Priority:
 * - Images: LorcanaJSON > Official detail > Official thumbnail
 * - Dates/CardMarket: LorcanaJSON only
 * - Format legality: Official API (from set_rotation_state)
 * - Abilities/Keywords: LorcanaJSON only (Official API doesn't provide structured data)
 */
export declare function mergeCardData(officialCard: OfficialCard, lorcanaCard: LorcanaCard | null, category: string, officialSet: OfficialCardSet, lorcanaSet: LorcanaSet | null, allLanguagesOfficial: Record<string, OfficialCatalogResponse>, allLanguagesLorcana: Record<string, LorcanaJsonResponse>): MergedCardData;
/**
 * Merges set data from Official API and optional LorcanaJSON
 * Priority:
 * - Basic info: Official API (sort_number, type)
 * - Dates: LorcanaJSON only (Official API doesn't provide them)
 * - Format legality: LorcanaJSON (Official API provides it at card level, not set level)
 */
export declare function mergeSetData(officialSet: OfficialCardSet, lorcanaSet: LorcanaSet | null): {
    setCode: string;
    number: number;
    type: string;
    releaseDate: Date | null;
    prereleaseDate: Date | null;
    hasAllCards: boolean;
    coreAllowed: boolean;
    infinityAllowed: boolean;
};
export {};
//# sourceMappingURL=CardDataMerger.d.ts.map
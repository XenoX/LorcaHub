import { CardRarity } from '@prisma/client';
export interface CollectionFilters {
    foilMode?: 'all' | 'foil' | 'non-foil';
    collectionMode?: 'master' | 'play';
    playsetQuantity?: number;
    showMode?: 'all' | 'owned' | 'missing';
    query?: string;
    colors?: string[];
    rarities?: CardRarity[];
    types?: string[];
    costs?: number[];
}
export interface SetCollectionStats {
    setCode: string;
    setNumber: number;
    setName: string;
    setType: string;
    releaseDate: string | null;
    prereleaseDate: string | null;
    coreAllowed: boolean;
    standardOwned: number;
    standardTotal: number;
    specialOwned: number;
    specialTotal: number;
    isActive: boolean;
}
export declare class CollectionService {
    /**
     * Get user's collection
     */
    getUserCollection(userId: string): Promise<({
        card: {
            translations: {
                id: string;
                name: string;
                language: string;
                imageUrl: string;
                cardId: string;
                version: string | null;
                fullName: string;
                text: string;
                flavorText: string | null;
                story: string | null;
                cardIdentifier: string | null;
                thumbnailUrl: string | null;
                abilities: string[];
                keywordAbilities: string[];
            }[];
        } & {
            number: number;
            type: import(".prisma/client").$Enums.CardType;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            cost: number;
            rarity: import(".prisma/client").$Enums.CardRarity;
            inkwell: boolean;
            setCode: string;
            subtypes: string[];
            globalId: number;
            variant: string | null;
            colors: string[];
            strength: number | null;
            willpower: number | null;
            lore: number | null;
            moveCost: number | null;
            imageUrl: string;
            imageFoilUrl: string | null;
            cardMarketUrl: string | null;
            cardMarketProductId: number | null;
            coreAllowed: boolean;
            coreBannedSince: Date | null;
            infinityAllowed: boolean;
            infinityBannedSince: Date | null;
            artists: string[];
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        cardId: string;
        quantity: number;
        foilQuantity: number;
    })[]>;
    /**
     * Update card quantity in user's collection
     */
    updateCardQuantity(userId: string, cardId: string, quantity: number, foilQuantity: number): Promise<({
        card: {
            translations: {
                id: string;
                name: string;
                language: string;
                imageUrl: string;
                cardId: string;
                version: string | null;
                fullName: string;
                text: string;
                flavorText: string | null;
                story: string | null;
                cardIdentifier: string | null;
                thumbnailUrl: string | null;
                abilities: string[];
                keywordAbilities: string[];
            }[];
        } & {
            number: number;
            type: import(".prisma/client").$Enums.CardType;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            cost: number;
            rarity: import(".prisma/client").$Enums.CardRarity;
            inkwell: boolean;
            setCode: string;
            subtypes: string[];
            globalId: number;
            variant: string | null;
            colors: string[];
            strength: number | null;
            willpower: number | null;
            lore: number | null;
            moveCost: number | null;
            imageUrl: string;
            imageFoilUrl: string | null;
            cardMarketUrl: string | null;
            cardMarketProductId: number | null;
            coreAllowed: boolean;
            coreBannedSince: Date | null;
            infinityAllowed: boolean;
            infinityBannedSince: Date | null;
            artists: string[];
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        cardId: string;
        quantity: number;
        foilQuantity: number;
    }) | null>;
    /**
     * Get collection statistics by set with filters
     */
    getCollectionStats(userId: string, filters: CollectionFilters, language?: string): Promise<SetCollectionStats[]>;
    /**
     * Get card with user's collection info
     */
    getCardWithCollectionInfo(userId: string, cardId: string): Promise<{
        card: {
            translations: {
                id: string;
                name: string;
                language: string;
                imageUrl: string;
                cardId: string;
                version: string | null;
                fullName: string;
                text: string;
                flavorText: string | null;
                story: string | null;
                cardIdentifier: string | null;
                thumbnailUrl: string | null;
                abilities: string[];
                keywordAbilities: string[];
            }[];
        } & {
            number: number;
            type: import(".prisma/client").$Enums.CardType;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            cost: number;
            rarity: import(".prisma/client").$Enums.CardRarity;
            inkwell: boolean;
            setCode: string;
            subtypes: string[];
            globalId: number;
            variant: string | null;
            colors: string[];
            strength: number | null;
            willpower: number | null;
            lore: number | null;
            moveCost: number | null;
            imageUrl: string;
            imageFoilUrl: string | null;
            cardMarketUrl: string | null;
            cardMarketProductId: number | null;
            coreAllowed: boolean;
            coreBannedSince: Date | null;
            infinityAllowed: boolean;
            infinityBannedSince: Date | null;
            artists: string[];
        };
        quantity: number;
        foilQuantity: number;
    } | null>;
    /**
     * Get all cards from a chapter with user's collection quantities
     */
    getChapterCards(userId: string, setCode: string): Promise<{
        set: ({
            translations: {
                id: string;
                name: string;
                language: string;
                setId: string;
            }[];
        } & {
            number: number;
            type: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            setCode: string;
            coreAllowed: boolean;
            infinityAllowed: boolean;
            releaseDate: Date | null;
            prereleaseDate: Date | null;
            hasAllCards: boolean;
        }) | null;
        cards: {
            card: {
                translations: {
                    id: string;
                    name: string;
                    language: string;
                    imageUrl: string;
                    cardId: string;
                    version: string | null;
                    fullName: string;
                    text: string;
                    flavorText: string | null;
                    story: string | null;
                    cardIdentifier: string | null;
                    thumbnailUrl: string | null;
                    abilities: string[];
                    keywordAbilities: string[];
                }[];
                cardMarketPrices: {
                    id: string;
                    language: string;
                    cardId: string;
                    productId: number;
                    sell: import("@prisma/client/runtime/library").Decimal | null;
                    low: import("@prisma/client/runtime/library").Decimal | null;
                    lowExPlus: import("@prisma/client/runtime/library").Decimal | null;
                    lowFoil: import("@prisma/client/runtime/library").Decimal | null;
                    avg: import("@prisma/client/runtime/library").Decimal | null;
                    trend: import("@prisma/client/runtime/library").Decimal | null;
                    trendFoil: import("@prisma/client/runtime/library").Decimal | null;
                    lastUpdated: Date;
                }[];
            } & {
                number: number;
                type: import(".prisma/client").$Enums.CardType;
                id: string;
                createdAt: Date;
                updatedAt: Date;
                cost: number;
                rarity: import(".prisma/client").$Enums.CardRarity;
                inkwell: boolean;
                setCode: string;
                subtypes: string[];
                globalId: number;
                variant: string | null;
                colors: string[];
                strength: number | null;
                willpower: number | null;
                lore: number | null;
                moveCost: number | null;
                imageUrl: string;
                imageFoilUrl: string | null;
                cardMarketUrl: string | null;
                cardMarketProductId: number | null;
                coreAllowed: boolean;
                coreBannedSince: Date | null;
                infinityAllowed: boolean;
                infinityBannedSince: Date | null;
                artists: string[];
            };
            quantity: number;
            foilQuantity: number;
        }[];
    }>;
    /**
     * Check if a user's collection is public
     */
    isCollectionPublic(userId: string): Promise<boolean>;
    /**
     * Get public collection stats (only if collection is public)
     */
    getPublicCollectionStats(userId: string, filters: CollectionFilters, language?: string): Promise<SetCollectionStats[]>;
    /**
     * Get public chapter cards (only if collection is public)
     */
    getPublicChapterCards(userId: string, setCode: string): Promise<{
        set: ({
            translations: {
                id: string;
                name: string;
                language: string;
                setId: string;
            }[];
        } & {
            number: number;
            type: string;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            setCode: string;
            coreAllowed: boolean;
            infinityAllowed: boolean;
            releaseDate: Date | null;
            prereleaseDate: Date | null;
            hasAllCards: boolean;
        }) | null;
        cards: {
            card: {
                translations: {
                    id: string;
                    name: string;
                    language: string;
                    imageUrl: string;
                    cardId: string;
                    version: string | null;
                    fullName: string;
                    text: string;
                    flavorText: string | null;
                    story: string | null;
                    cardIdentifier: string | null;
                    thumbnailUrl: string | null;
                    abilities: string[];
                    keywordAbilities: string[];
                }[];
                cardMarketPrices: {
                    id: string;
                    language: string;
                    cardId: string;
                    productId: number;
                    sell: import("@prisma/client/runtime/library").Decimal | null;
                    low: import("@prisma/client/runtime/library").Decimal | null;
                    lowExPlus: import("@prisma/client/runtime/library").Decimal | null;
                    lowFoil: import("@prisma/client/runtime/library").Decimal | null;
                    avg: import("@prisma/client/runtime/library").Decimal | null;
                    trend: import("@prisma/client/runtime/library").Decimal | null;
                    trendFoil: import("@prisma/client/runtime/library").Decimal | null;
                    lastUpdated: Date;
                }[];
            } & {
                number: number;
                type: import(".prisma/client").$Enums.CardType;
                id: string;
                createdAt: Date;
                updatedAt: Date;
                cost: number;
                rarity: import(".prisma/client").$Enums.CardRarity;
                inkwell: boolean;
                setCode: string;
                subtypes: string[];
                globalId: number;
                variant: string | null;
                colors: string[];
                strength: number | null;
                willpower: number | null;
                lore: number | null;
                moveCost: number | null;
                imageUrl: string;
                imageFoilUrl: string | null;
                cardMarketUrl: string | null;
                cardMarketProductId: number | null;
                coreAllowed: boolean;
                coreBannedSince: Date | null;
                infinityAllowed: boolean;
                infinityBannedSince: Date | null;
                artists: string[];
            };
            quantity: number;
            foilQuantity: number;
        }[];
    }>;
    /**
     * Get public user collection (only if collection is public)
     */
    getPublicUserCollection(userId: string): Promise<({
        card: {
            translations: {
                id: string;
                name: string;
                language: string;
                imageUrl: string;
                cardId: string;
                version: string | null;
                fullName: string;
                text: string;
                flavorText: string | null;
                story: string | null;
                cardIdentifier: string | null;
                thumbnailUrl: string | null;
                abilities: string[];
                keywordAbilities: string[];
            }[];
        } & {
            number: number;
            type: import(".prisma/client").$Enums.CardType;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            cost: number;
            rarity: import(".prisma/client").$Enums.CardRarity;
            inkwell: boolean;
            setCode: string;
            subtypes: string[];
            globalId: number;
            variant: string | null;
            colors: string[];
            strength: number | null;
            willpower: number | null;
            lore: number | null;
            moveCost: number | null;
            imageUrl: string;
            imageFoilUrl: string | null;
            cardMarketUrl: string | null;
            cardMarketProductId: number | null;
            coreAllowed: boolean;
            coreBannedSince: Date | null;
            infinityAllowed: boolean;
            infinityBannedSince: Date | null;
            artists: string[];
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        cardId: string;
        quantity: number;
        foilQuantity: number;
    })[]>;
    /**
     * Maps a set identifier (number or code) to the actual setCode in database
     * Handles cases where CSV uses set numbers instead of set codes
     * Example: "7" might be set number 7 (gateway1) or setCode "7" (expansion 7)
     */
    private mapSetIdentifierToSetCode;
    /**
     * Preview collection import
     * Counts how many cards would be imported and returns IDs of failed cards
     */
    previewImport(userId: string, format: string, data: any[]): Promise<{
        totalSuccess: number;
        failedIds: string[];
    }>;
    /**
     * Confirm and execute collection import
     * Searches for cards again and imports them
     */
    confirmImport(userId: string, mode: 'merge' | 'replace', format: string, data: any[]): Promise<{
        success: boolean;
        imported: number;
    }>;
}
export declare const collectionService: CollectionService;
//# sourceMappingURL=CollectionService.d.ts.map
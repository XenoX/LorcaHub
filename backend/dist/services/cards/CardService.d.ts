export declare class CardService {
    private static readonly CACHE_TTL;
    private static buildNumericFilter;
    static searchCards(params: {
        query?: string;
        language?: string;
        color?: string | string[];
        bicolorOnly?: boolean;
        type?: string | string[];
        rarity?: string | string[];
        cost?: number | number[];
        inkwell?: boolean;
        setCode?: string | string[];
        setType?: string | string[];
        subtype?: string | string[];
        includeSongs?: boolean;
        format?: 'INFINITY' | 'CORE';
        strengthOperator?: 'min' | 'max' | 'equal';
        strengthValue?: number;
        willpowerOperator?: 'min' | 'max' | 'equal';
        willpowerValue?: number;
        loreOperator?: 'min' | 'max' | 'equal';
        loreValue?: number;
        limit?: number;
        offset?: number;
        sortOrder?: 'ASC' | 'DESC';
        sortBy?: 'set' | 'name' | 'cost' | 'color';
        searchMode?: 'name' | 'full';
        deduplicate?: boolean;
    }): Promise<{
        cards: any[];
        total: number;
        limit: number;
        offset: number;
    }>;
    static getCardById(cardId: string, language?: string): Promise<any>;
    static getAllCards(language?: string): Promise<({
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
    })[]>;
    /**
     * Get all reprints of a card (cards with the same fullName)
     * Returns array of {setCode, number} for each reprint
     */
    static getCardReprints(cardId: string, language?: string): Promise<{
        setCode: string;
        number: number;
        variant: string | null;
    }[]>;
}
//# sourceMappingURL=CardService.d.ts.map
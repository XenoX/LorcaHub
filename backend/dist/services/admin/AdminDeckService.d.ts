import { DeckFormat } from '@prisma/client';
export interface DeckListFilters {
    search?: string;
    format?: DeckFormat;
    colors?: string[];
    isPublic?: boolean;
    isOfficial?: boolean;
    page?: number;
    limit?: number;
}
export declare class AdminDeckService {
    /**
     * Get paginated list of decks with filters
     */
    static getAllDecks(filters?: DeckListFilters): Promise<{
        decks: {
            authorDisplayName: string;
            stats: {
                likesCount: number;
                cardsCount: number;
            };
            _count: undefined;
            user: undefined;
            id: string;
            createdAt: Date;
            updatedAt: Date;
            name: string;
            isPublic: boolean;
            format: import(".prisma/client").$Enums.DeckFormat;
            colors: string[];
            description: string | null;
            archetypes: string[];
            isOfficial: boolean;
        }[];
        pagination: {
            page: number;
            limit: number;
            total: number;
            totalPages: number;
        };
    }>;
    /**
     * Get detailed deck information by ID
     */
    static getDeckById(deckId: string): Promise<{
        authorDisplayName: string;
        stats: {
            likesCount: number;
            cardsCount: number;
        };
        user: {
            role: import(".prisma/client").$Enums.UserRole;
            discordUsername: string | null;
            avatar: string | null;
            email: string | null;
            id: string;
            username: string | null;
        };
        _count: {
            deckCards: number;
            likes: number;
        };
        deckCards: ({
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
            cardId: string;
            deckId: string;
            quantity: number;
            isSideboard: boolean;
        })[];
        likes: {
            createdAt: Date;
            userId: string;
        }[];
        id: string;
        createdAt: Date;
        updatedAt: Date;
        name: string;
        userId: string;
        isPublic: boolean;
        format: import(".prisma/client").$Enums.DeckFormat;
        colors: string[];
        description: string | null;
        youtubeUrl: string | null;
        archetypes: string[];
        isValid: boolean;
        isOfficial: boolean;
    }>;
    /**
     * Get global deck statistics
     */
    static getDeckStats(): Promise<{
        total: number;
        public: number;
        official: number;
        infinity: number;
        core: number;
        recentlyCreated: number;
        totalLikes: number;
    }>;
    /**
     * Get most liked decks
     */
    static getMostLikedDecks(limit?: number): Promise<{
        authorDisplayName: string;
        likesCount: number;
        _count: undefined;
        user: undefined;
        id: string;
        name: string;
        format: import(".prisma/client").$Enums.DeckFormat;
        colors: string[];
        isOfficial: boolean;
    }[]>;
}
//# sourceMappingURL=AdminDeckService.d.ts.map
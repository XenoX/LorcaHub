export declare class DeckService {
    /**
     * Calculate deck format based on cards
     * If all cards are core-allowed, return CORE, otherwise INFINITY
     */
    private static calculateDeckFormat;
    static createDeck(userId: string, name: string, format: 'INFINITY' | 'CORE', colors?: string[], archetypes?: string[], isPublic?: boolean, description?: string, youtubeUrl?: string): Promise<{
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
        } & {
            id: string;
            cardId: string;
            deckId: string;
            quantity: number;
            isSideboard: boolean;
        })[];
    } & {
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
    static getDeckById(deckId: string, userId?: string): Promise<({
        user: {
            discordUsername: string | null;
            id: string;
            username: string | null;
        };
        _count: {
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
        } & {
            id: string;
            cardId: string;
            deckId: string;
            quantity: number;
            isSideboard: boolean;
        })[];
        likes: {
            id: string;
            createdAt: Date;
            userId: string;
            deckId: string;
        }[];
    } & {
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
    }) | null>;
    static getUserDecks(userId: string, format?: 'INFINITY' | 'CORE', colors?: string[], archetypes?: string[], offset?: number, limit?: number): Promise<{
        decks: {
            collectionPercentage: number;
            _count: {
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
            } & {
                id: string;
                cardId: string;
                deckId: string;
                quantity: number;
                isSideboard: boolean;
            })[];
            likes: {
                id: string;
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
        }[];
        total: number;
        hasMore: boolean;
    }>;
    static getUserPublicDecks(userId: string, format?: 'INFINITY' | 'CORE', offset?: number, limit?: number): Promise<{
        decks: ({
            user: {
                discordUsername: string | null;
                id: string;
                username: string | null;
            };
            _count: {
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
            } & {
                id: string;
                cardId: string;
                deckId: string;
                quantity: number;
                isSideboard: boolean;
            })[];
        } & {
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
        })[];
        total: number;
        hasMore: boolean;
    }>;
    static getUserLikedDecks(userId: string, format?: 'INFINITY' | 'CORE', offset?: number, limit?: number): Promise<{
        decks: ({
            user: {
                discordUsername: string | null;
                id: string;
                username: string | null;
            };
            _count: {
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
            } & {
                id: string;
                cardId: string;
                deckId: string;
                quantity: number;
                isSideboard: boolean;
            })[];
        } & {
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
        })[];
        total: number;
        hasMore: boolean;
    }>;
    static addCardToDeck(deckId: string, cardId: string, quantity?: number): Promise<{
        id: string;
        cardId: string;
        deckId: string;
        quantity: number;
        isSideboard: boolean;
    }>;
    static removeCardFromDeck(deckId: string, cardId: string, quantity?: number): Promise<boolean>;
    static getPublicDecks(format?: 'INFINITY' | 'CORE', userId?: string, colors?: string[], archetypes?: string[], showOnlyLiked?: boolean, showOnlyOfficial?: boolean, offset?: number, limit?: number): Promise<{
        decks: ({
            user: {
                discordUsername: string | null;
                id: string;
                username: string | null;
            };
            _count: {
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
            } & {
                id: string;
                cardId: string;
                deckId: string;
                quantity: number;
                isSideboard: boolean;
            })[];
            likes: {
                id: string;
                createdAt: Date;
                userId: string;
                deckId: string;
            }[];
        } & {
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
        })[];
        total: number;
        hasMore: boolean;
    }>;
    static updateDeck(deckId: string, name?: string, colors?: string[], archetypes?: string[], isPublic?: boolean, description?: string, youtubeUrl?: string): Promise<{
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
        } & {
            id: string;
            cardId: string;
            deckId: string;
            quantity: number;
            isSideboard: boolean;
        })[];
    } & {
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
    static deleteDeck(deckId: string, userId: string): Promise<boolean>;
    static duplicateDeck(deckId: string, userId: string): Promise<({
        user: {
            discordUsername: string | null;
            id: string;
            username: string | null;
        };
        _count: {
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
        } & {
            id: string;
            cardId: string;
            deckId: string;
            quantity: number;
            isSideboard: boolean;
        })[];
        likes: {
            id: string;
            createdAt: Date;
            userId: string;
            deckId: string;
        }[];
    } & {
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
    }) | null>;
    static toggleLike(deckId: string, userId: string): Promise<{
        liked: boolean;
    }>;
    static getLikesCount(deckId: string): Promise<number>;
    static isLikedByUser(deckId: string, userId: string): Promise<boolean>;
    /**
     * Move a card from main deck to sideboard
     * Removes the card from main deck and adds it to sideboard with same quantity
     */
    static moveCardToSideboard(deckId: string, cardId: string, quantity?: number): Promise<boolean>;
    /**
     * Move a card from sideboard to main deck
     * Removes the card from sideboard and adds it to main deck with same quantity
     */
    static moveCardToDeck(deckId: string, cardId: string, quantity?: number): Promise<boolean>;
    /**
     * Get a tournament deck snapshot by ID
     * Used by judges/admins to view player decklists
     */
    static getTournamentDeckById(tournamentDeckId: string, language?: string): Promise<{
        id: string;
        name: string;
        format: import(".prisma/client").$Enums.DeckFormat;
        colors: string[];
        archetypes: never[];
        isValid: boolean;
        isPublic: boolean;
        description: null;
        youtubeUrl: null;
        userId: string;
        createdAt: Date;
        updatedAt: Date;
        cards: {
            id: string;
            deckId: string;
            cardId: string;
            quantity: number;
            isSideboard: boolean;
            card: {
                name: string;
                version: string | null;
                fullName: string;
                text: string;
                flavorText: string | null;
                story: string | null;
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
        }[];
        deckCards: {
            id: string;
            deckId: string;
            cardId: string;
            quantity: number;
            isSideboard: boolean;
            card: {
                name: string;
                version: string | null;
                fullName: string;
                text: string;
                flavorText: string | null;
                story: string | null;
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
        }[];
    } | null>;
}
//# sourceMappingURL=DeckService.d.ts.map
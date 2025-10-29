export declare class SetService {
    /**
     * Get all sets with translations
     */
    static getAllSets(language?: string): Promise<{
        id: string;
        number: number;
        setCode: string;
        type: string;
        name: string;
        releaseDate: Date | null;
        prereleaseDate: Date | null;
        hasAllCards: boolean;
        coreAllowed: boolean;
        infinityAllowed: boolean;
        cardCount: number;
    }[]>;
    /**
     * Get a specific set by setCode
     */
    static getSetByCode(setCode: string, language?: string): Promise<{
        id: string;
        number: number;
        setCode: string;
        type: string;
        name: string;
        releaseDate: Date | null;
        prereleaseDate: Date | null;
        hasAllCards: boolean;
        coreAllowed: boolean;
        infinityAllowed: boolean;
        cardCount: number;
    } | null>;
}
//# sourceMappingURL=SetService.d.ts.map
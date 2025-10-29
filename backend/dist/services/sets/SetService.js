"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SetService = void 0;
const database_1 = require("../../config/database");
class SetService {
    /**
     * Get all sets with translations
     */
    static async getAllSets(language = 'en') {
        const sets = await database_1.prisma.set.findMany({
            include: {
                translations: {
                    where: {
                        language,
                    },
                },
                _count: {
                    select: {
                        cards: true,
                    },
                },
            },
            orderBy: {
                number: 'asc',
            },
        });
        return sets.map((set) => ({
            id: set.id,
            number: set.number,
            setCode: set.setCode,
            type: set.type,
            name: set.translations[0]?.name || '',
            releaseDate: set.releaseDate,
            prereleaseDate: set.prereleaseDate,
            hasAllCards: set.hasAllCards,
            coreAllowed: set.coreAllowed,
            infinityAllowed: set.infinityAllowed,
            cardCount: set._count.cards,
        }));
    }
    /**
     * Get a specific set by setCode
     */
    static async getSetByCode(setCode, language = 'en') {
        const set = await database_1.prisma.set.findUnique({
            where: {
                setCode,
            },
            include: {
                translations: {
                    where: {
                        language,
                    },
                },
                _count: {
                    select: {
                        cards: true,
                    },
                },
            },
        });
        if (!set) {
            return null;
        }
        return {
            id: set.id,
            number: set.number,
            setCode: set.setCode,
            type: set.type,
            name: set.translations[0]?.name || '',
            releaseDate: set.releaseDate,
            prereleaseDate: set.prereleaseDate,
            hasAllCards: set.hasAllCards,
            coreAllowed: set.coreAllowed,
            infinityAllowed: set.infinityAllowed,
            cardCount: set._count.cards,
        };
    }
}
exports.SetService = SetService;
//# sourceMappingURL=SetService.js.map
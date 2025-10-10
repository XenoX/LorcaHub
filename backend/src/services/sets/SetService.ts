import { prisma } from '../../config/database';

export class SetService {
  /**
   * Get all sets with translations
   */
  static async getAllSets(language: string = 'en') {
    const sets = await prisma.set.findMany({
      include: {
        translations: {
          where: {
            language,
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
    }));
  }

  /**
   * Get a specific set by setCode
   */
  static async getSetByCode(setCode: string, language: string = 'en') {
    const set = await prisma.set.findUnique({
      where: {
        setCode,
      },
      include: {
        translations: {
          where: {
            language,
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
    };
  }
}

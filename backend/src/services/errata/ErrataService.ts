import { prisma } from '../../config/database';
import { Prisma, ErrataTextType, CardType, CardRarity } from '@prisma/client';

export interface ErrataFilters {
  language?: string;
  setCode?: string | string[];
  color?: string | string[];
  rarity?: string | string[];
  type?: string | string[];
  textType?: string | string[];
  isOfficial?: boolean;
  gameplayImpact?: boolean;
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface PublicErrataCard {
  id: string;
  setCode: string;
  number: number;
  variant: string | null;
  imageUrl: string;
  name: string;
  fullName: string;
}

export interface PublicErrata {
  id: string;
  language: string;
  textType: ErrataTextType;
  originalText: string;
  correctedText: string;
  isOfficial: boolean;
  gameplayImpact: boolean;
  sourceUrl: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  cards: PublicErrataCard[];
}

export interface ErrataSearchResult {
  errata: PublicErrata[];
  total: number;
  limit: number;
  offset: number;
}

const DEFAULT_LANGUAGE = 'en';
const DEFAULT_LIMIT = 24;

function toArray(value?: string | string[]): string[] | undefined {
  if (!value) return undefined;
  return Array.isArray(value) ? value : [value];
}

function mapErrata(
  errata: Prisma.ErrataGetPayload<{
    include: {
      cards: {
        include: {
          card: {
            include: { translations: true };
          };
        };
      };
    };
  }>,
  language: string
): PublicErrata {
  return {
    id: errata.id,
    language: errata.language,
    textType: errata.textType,
    originalText: errata.originalText,
    correctedText: errata.correctedText,
    isOfficial: errata.isOfficial,
    gameplayImpact: errata.gameplayImpact,
    sourceUrl: errata.sourceUrl,
    notes: errata.notes,
    createdAt: errata.createdAt,
    updatedAt: errata.updatedAt,
    cards: errata.cards.map(({ card }) => {
      const translation =
        card.translations.find((t) => t.language === language) ||
        card.translations.find((t) => t.language === DEFAULT_LANGUAGE) ||
        card.translations[0];
      return {
        id: card.id,
        setCode: card.setCode,
        number: card.number,
        variant: card.variant,
        imageUrl: translation?.imageUrl || card.imageUrl,
        name: translation?.name || '',
        fullName: translation?.fullName || '',
      };
    }),
  };
}

export class ErrataService {
  /**
   * Search/filter/paginate public errata entries, scoped to a language.
   */
  static async search(filters: ErrataFilters): Promise<ErrataSearchResult> {
    const language = filters.language || DEFAULT_LANGUAGE;
    const limit = filters.limit ?? DEFAULT_LIMIT;
    const offset = filters.offset ?? 0;

    const setCodes = toArray(filters.setCode);
    const colors = toArray(filters.color);
    const rarities = toArray(filters.rarity);
    const types = toArray(filters.type);
    const textTypes = toArray(filters.textType);

    const hasCardFilter = !!(setCodes || colors || rarities || types);

    const where: Prisma.ErrataWhereInput = {
      language,
      ...(textTypes ? { textType: { in: textTypes as ErrataTextType[] } } : {}),
      ...(filters.isOfficial !== undefined ? { isOfficial: filters.isOfficial } : {}),
      ...(filters.gameplayImpact !== undefined ? { gameplayImpact: filters.gameplayImpact } : {}),
      ...(hasCardFilter
        ? {
            cards: {
              some: {
                card: {
                  ...(setCodes ? { setCode: { in: setCodes } } : {}),
                  ...(colors ? { colors: { hasSome: colors } } : {}),
                  ...(rarities ? { rarity: { in: rarities as CardRarity[] } } : {}),
                  ...(types ? { type: { in: types as CardType[] } } : {}),
                },
              },
            },
          }
        : {}),
    };

    const [errata, total] = await Promise.all([
      prisma.errata.findMany({
        where,
        include: {
          cards: {
            include: {
              card: {
                include: {
                  translations: { where: { language: { in: [language, DEFAULT_LANGUAGE] } } },
                },
              },
            },
          },
        },
        orderBy: { createdAt: filters.sortOrder ?? 'desc' },
        take: limit,
        skip: offset,
      }),
      prisma.errata.count({ where }),
    ]);

    return {
      errata: errata.map((e) => mapErrata(e, language)),
      total,
      limit,
      offset,
    };
  }

  /**
   * All errata entries linked to a given card, optionally filtered to one language.
   */
  static async getForCard(cardId: string, language?: string): Promise<PublicErrata[]> {
    const errata = await prisma.errata.findMany({
      where: {
        cards: { some: { cardId } },
        ...(language ? { language } : {}),
      },
      include: {
        cards: {
          include: {
            card: {
              include: {
                translations: language
                  ? { where: { language: { in: [language, DEFAULT_LANGUAGE] } } }
                  : true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return errata.map((e) => mapErrata(e, language || DEFAULT_LANGUAGE));
  }
}

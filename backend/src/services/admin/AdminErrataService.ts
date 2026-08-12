import { prisma } from '../../config/database';
import { ErrataTextType, CardType, CardRarity, Prisma } from '@prisma/client';

/**
 * Thrown when one or more card IDs supplied while creating/updating an errata
 * do not correspond to an existing card.
 */
export class InvalidCardIdsError extends Error {
  constructor(public readonly missingIds: string[]) {
    super('Some card IDs do not exist');
    this.name = 'InvalidCardIdsError';
  }
}

export interface AdminErrataFilters {
  language?: string;
  setCode?: string;
  colors?: string[];
  rarity?: string;
  type?: string;
  textType?: string;
  isOfficial?: boolean;
  gameplayImpact?: boolean;
  page?: number;
  limit?: number;
}

export interface AdminErrataCardRef {
  id: string;
  setCode: string;
  number: number;
  variant: string | null;
  imageUrl: string;
  name: string;
  fullName: string;
}

export interface AdminErrata {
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
  cards: AdminErrataCardRef[];
}

export interface UpsertErrataData {
  language: string;
  textType: ErrataTextType;
  originalText: string;
  correctedText: string;
  isOfficial: boolean;
  gameplayImpact: boolean;
  sourceUrl?: string | null;
  notes?: string | null;
  cardIds: string[];
}

const ERRATA_INCLUDE = {
  cards: { include: { card: { include: { translations: true } } } },
} satisfies Prisma.ErrataInclude;

type ErrataWithCards = Prisma.ErrataGetPayload<{ include: typeof ERRATA_INCLUDE }>;

function mapErrata(errata: ErrataWithCards): AdminErrata {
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
        card.translations.find((t) => t.language === errata.language) ||
        card.translations.find((t) => t.language === 'en') ||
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

export class AdminErrataService {
  /**
   * List/filter/paginate errata for the admin panel (no language default -
   * admins may want to browse across all languages at once).
   */
  static async list(filters: AdminErrataFilters = {}) {
    const {
      language,
      setCode,
      colors,
      rarity,
      type,
      textType,
      isOfficial,
      gameplayImpact,
      page = 1,
      limit = 20,
    } = filters;
    const skip = (page - 1) * limit;

    const hasCardFilter = !!(setCode || (colors && colors.length > 0) || rarity || type);

    const where: Prisma.ErrataWhereInput = {
      ...(language ? { language } : {}),
      ...(textType ? { textType: textType as ErrataTextType } : {}),
      ...(isOfficial !== undefined ? { isOfficial } : {}),
      ...(gameplayImpact !== undefined ? { gameplayImpact } : {}),
      ...(hasCardFilter
        ? {
            cards: {
              some: {
                card: {
                  ...(setCode ? { setCode } : {}),
                  ...(colors && colors.length > 0 ? { colors: { hasSome: colors } } : {}),
                  ...(rarity ? { rarity: rarity as CardRarity } : {}),
                  ...(type ? { type: type as CardType } : {}),
                },
              },
            },
          }
        : {}),
    };

    const [errata, total] = await Promise.all([
      prisma.errata.findMany({
        where,
        include: ERRATA_INCLUDE,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip,
      }),
      prisma.errata.count({ where }),
    ]);

    return {
      errata: errata.map(mapErrata),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async getById(id: string): Promise<AdminErrata> {
    const errata = await prisma.errata.findUnique({ where: { id }, include: ERRATA_INCLUDE });
    if (!errata) throw new Error('Errata not found');
    return mapErrata(errata);
  }

  private static async validateCardIds(cardIds: string[]): Promise<void> {
    if (cardIds.length === 0) throw new Error('At least one card must be linked');

    const found = await prisma.card.findMany({
      where: { id: { in: cardIds } },
      select: { id: true },
    });
    const foundIds = new Set(found.map((c) => c.id));
    const missingIds = cardIds.filter((id) => !foundIds.has(id));

    if (missingIds.length > 0) {
      throw new InvalidCardIdsError(missingIds);
    }
  }

  static async create(data: UpsertErrataData): Promise<AdminErrata> {
    await AdminErrataService.validateCardIds(data.cardIds);

    const errata = await prisma.errata.create({
      data: {
        language: data.language,
        textType: data.textType,
        originalText: data.originalText,
        correctedText: data.correctedText,
        isOfficial: data.isOfficial,
        gameplayImpact: data.gameplayImpact,
        sourceUrl: data.sourceUrl || null,
        notes: data.notes || null,
        cards: { create: data.cardIds.map((cardId) => ({ cardId })) },
      },
      include: ERRATA_INCLUDE,
    });

    return mapErrata(errata);
  }

  static async update(id: string, data: UpsertErrataData): Promise<AdminErrata> {
    const existing = await prisma.errata.findUnique({ where: { id } });
    if (!existing) throw new Error('Errata not found');

    await AdminErrataService.validateCardIds(data.cardIds);

    const errata = await prisma.$transaction(async (tx) => {
      await tx.errataCard.deleteMany({ where: { errataId: id } });
      await tx.errataCard.createMany({
        data: data.cardIds.map((cardId) => ({ errataId: id, cardId })),
      });

      return tx.errata.update({
        where: { id },
        data: {
          language: data.language,
          textType: data.textType,
          originalText: data.originalText,
          correctedText: data.correctedText,
          isOfficial: data.isOfficial,
          gameplayImpact: data.gameplayImpact,
          sourceUrl: data.sourceUrl || null,
          notes: data.notes || null,
        },
        include: ERRATA_INCLUDE,
      });
    });

    return mapErrata(errata);
  }

  static async delete(id: string): Promise<void> {
    try {
      await prisma.errata.delete({ where: { id } });
    } catch (error: any) {
      if (error?.code === 'P2025') throw new Error('Errata not found');
      throw error;
    }
  }
}

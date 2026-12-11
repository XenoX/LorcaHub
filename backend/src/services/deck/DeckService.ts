import { prisma } from '../../config/database';
import { DeckKind, applyDeckKindFilter } from '../../utils/deckKind';
import { Prisma } from '@prisma/client';
import { DeckValidator } from './DeckValidator';
import { isValidCoconutDeck } from './CoconutValidator';
import { isCoconutKey } from '../../constants/coconut';
import type { DeckListFormat } from '../../utils/deckListFormat';
import { DeckCollectionService } from './DeckCollectionService';
import { CardPriceCacheService, CachedCardMarketPrice } from '../cards/CardPriceCacheService';
import { CardService } from '../cards/CardService';

export interface CardSearchFilter {
  type: 'name' | 'ability' | 'subtype' | 'license' | 'text';
  value: string;
}

/**
 * Build Prisma where conditions for card search filters
 * Returns an array of AND conditions, where each condition is:
 * - For 'text'/'name' filters: OR between deck name match and card match
 * - For other filters: card must match
 */
export function buildCardSearchWhereConditions(filters: CardSearchFilter[], language: string): any[] {
  const andConditions: any[] = [];

  for (const filter of filters) {
    const searchValue = filter.value;

    switch (filter.type) {
      case 'name':
        // Search in deck name OR card name
        andConditions.push({
          OR: [
            { name: { contains: searchValue, mode: 'insensitive' } },
            {
              deckCards: {
                some: {
                  card: {
                    translations: {
                      some: {
                        language,
                        OR: [
                          { name: { contains: searchValue, mode: 'insensitive' } },
                          { fullName: { contains: searchValue, mode: 'insensitive' } },
                        ],
                      },
                    },
                  },
                },
              },
            },
          ],
        });
        break;
      case 'text':
        // Search in deck name OR card name/text
        andConditions.push({
          OR: [
            { name: { contains: searchValue, mode: 'insensitive' } },
            {
              deckCards: {
                some: {
                  card: {
                    translations: {
                      some: {
                        language,
                        OR: [
                          { name: { contains: searchValue, mode: 'insensitive' } },
                          { fullName: { contains: searchValue, mode: 'insensitive' } },
                          { text: { contains: searchValue, mode: 'insensitive' } },
                        ],
                      },
                    },
                  },
                },
              },
            },
          ],
        });
        break;
      case 'ability':
        andConditions.push({
          deckCards: {
            some: {
              card: {
                translations: {
                  some: {
                    language,
                    keywordAbilities: { has: searchValue },
                  },
                },
              },
            },
          },
        });
        break;
      case 'subtype':
        andConditions.push({
          deckCards: {
            some: {
              card: {
                translations: {
                  some: {
                    language,
                    subtypes: { has: searchValue },
                  },
                },
              },
            },
          },
        });
        break;
      case 'license':
        andConditions.push({
          deckCards: {
            some: {
              card: {
                translations: {
                  some: {
                    language,
                    story: { contains: searchValue, mode: 'insensitive' },
                  },
                },
              },
            },
          },
        });
        break;
    }
  }

  return andConditions;
}

/** Card shown as the background of a deck in deck lists */
export interface DeckKeyCard {
  id: string;
  imageUrl: string;
  /** Localized images, keyed by language */
  imageUrls: Record<string, string>;
}

/**
 * Attach each deck's key card: the one chosen by its creator if it is still in the
 * main deck, otherwise the most played card (highest cost breaks ties).
 * One query for the whole list, one for the images.
 */
export async function attachKeyCards<T extends { id: string }>(decks: T[]): Promise<Array<T & { keyCard: DeckKeyCard | null }>> {
  if (decks.length === 0) return [];
  const deckIds = decks.map((d) => d.id);

  const picks = await prisma.$queryRaw<{ deckId: string; cardId: string }[]>`
    SELECT DISTINCT ON (d."id") d."id" AS "deckId", dc."cardId"
    FROM "Deck" d
    JOIN "DeckCard" dc ON dc."deckId" = d."id" AND dc."isSideboard" = false
    JOIN "Card" c ON c."id" = dc."cardId"
    WHERE d."id" IN (${Prisma.join(deckIds)})
    ORDER BY d."id", (dc."cardId" = d."keyCardId") DESC NULLS LAST, dc."quantity" DESC, c."cost" DESC, c."id"
  `;

  const cardIds = [...new Set(picks.map((p) => p.cardId))];
  const cards = cardIds.length
    ? await prisma.card.findMany({
        where: { id: { in: cardIds } },
        select: { id: true, imageUrl: true, translations: { select: { language: true, imageUrl: true } } },
      })
    : [];
  const cardsById = new Map(
    cards.map((card) => [
      card.id,
      {
        id: card.id,
        imageUrl: card.imageUrl,
        imageUrls: Object.fromEntries(card.translations.map((t) => [t.language, t.imageUrl])),
      },
    ])
  );
  const keyCardByDeck = new Map(picks.map((p) => [p.deckId, cardsById.get(p.cardId) ?? null]));

  return decks.map((deck) => ({ ...deck, keyCard: keyCardByDeck.get(deck.id) ?? null }));
}

export type { DeckListFormat };

/**
 * Apply a deck-list format filter. CORE / INFINITY filter on the stored format and only keep
 * valid decks; COCONUT keeps decks that have a Coconut card chosen (validity is shown per deck).
 */
export function applyDeckFormatFilter(where: Record<string, any>, format?: DeckListFormat | string) {
  if (!format) return;
  if (format === 'COCONUT') {
    where.coconutKey = { not: null };
    return;
  }
  where.format = format;
  where.isValid = true;
}

/**
 * Attach each deck's Coconut card and whether the deck is legal in Format Coconut.
 * One query, limited to the decks of the list that have a Coconut.
 */
export async function attachCoconut<T extends { id: string }>(
  decks: T[]
): Promise<Array<T & { coconutKey: string | null; isValidCoconut: boolean }>> {
  if (decks.length === 0) return [];
  const coconutDecks = await prisma.deck.findMany({
    where: { id: { in: decks.map((d) => d.id) }, coconutKey: { not: null } },
    select: {
      id: true,
      coconutKey: true,
      deckCards: {
        select: {
          cardId: true,
          quantity: true,
          isSideboard: true,
          card: {
            select: {
              colors: true,
              translations: {
                where: { language: 'en' },
                select: { language: true, name: true, version: true, fullName: true, subtypes: true },
              },
            },
          },
        },
      },
    },
  });
  const byId = new Map(coconutDecks.map((d) => [d.id, d]));

  return decks.map((deck) => {
    const coconutDeck = byId.get(deck.id);
    return {
      ...deck,
      coconutKey: coconutDeck?.coconutKey ?? null,
      isValidCoconut: coconutDeck ? isValidCoconutDeck(coconutDeck.deckCards, coconutDeck.coconutKey) : false,
    };
  });
}

/** Extra data shown on deck cards in lists (key card background, Coconut badge). */
export async function attachDeckListExtras<T extends { id: string }>(decks: T[]) {
  return attachCoconut(await attachKeyCards(decks));
}

export class DeckService {
  /**
   * Calculate deck format based on cards
   * If all cards are core-allowed, return CORE, otherwise INFINITY
   */
  private static calculateDeckFormat(deckCards: Array<{ card: { coreAllowed: boolean } }>): 'CORE' | 'INFINITY' {
    // If deck is empty, default to CORE
    if (deckCards.length === 0) {
      return 'CORE';
    }

    // If any card is not core-allowed, deck must be INFINITY
    const hasNonCoreCard = deckCards.some(dc => !dc.card.coreAllowed);
    return hasNonCoreCard ? 'INFINITY' : 'CORE';
  }

  /**
   * Recompute format and validity from the main deck after a card change.
   * Lists have no format rules: they are never valid and keep their format untouched.
   */
  private static async refreshDeckState(deckId: string, ownerId: string) {
    // Pass the owner to bypass the private deck access check
    const updatedDeck = await this.getDeckById(deckId, ownerId);
    if (!updatedDeck || updatedDeck.kind === 'LIST') return;

    const mainDeckCards = updatedDeck.deckCards.filter(dc => !dc.isSideboard);
    await prisma.deck.update({
      where: { id: deckId },
      data: {
        format: this.calculateDeckFormat(mainDeckCards),
        isValid: DeckValidator.validateDeck(updatedDeck),
      },
    });
  }

  /**
   * Turn a deck into a list or a list into a deck.
   * A list has no reserve: sideboard cards are merged into the main list.
   */
  private static async convertDeckKind(deckId: string, kind: 'DECK' | 'LIST') {
    const deck = await prisma.deck.findUnique({
      where: { id: deckId },
      select: { userId: true, kind: true, deckCards: { select: { id: true, cardId: true, quantity: true, isSideboard: true } } },
    });
    if (!deck) throw new Error('Deck not found');
    if (deck.kind === kind) return;

    if (kind === 'LIST') {
      const mainByCard = new Map(deck.deckCards.filter(dc => !dc.isSideboard).map(dc => [dc.cardId, dc]));
      const ops = [];
      for (const sb of deck.deckCards.filter(dc => dc.isSideboard)) {
        const main = mainByCard.get(sb.cardId);
        if (main) {
          ops.push(prisma.deckCard.update({ where: { id: main.id }, data: { quantity: main.quantity + sb.quantity } }));
          ops.push(prisma.deckCard.delete({ where: { id: sb.id } }));
        } else {
          ops.push(prisma.deckCard.update({ where: { id: sb.id }, data: { isSideboard: false } }));
        }
      }
      // A list is never a valid deck nor a Coconut deck
      ops.push(prisma.deck.update({ where: { id: deckId }, data: { kind, isValid: false, coconutKey: null } }));
      await prisma.$transaction(ops);
      return;
    }

    await prisma.deck.update({ where: { id: deckId }, data: { kind } });
    await this.refreshDeckState(deckId, deck.userId);
  }
  static async createDeck(userId: string, name: string, format: 'INFINITY' | 'CORE', colors: string[] = [], archetypes: string[] = [], isPublic: boolean = false, description?: string, youtubeUrl?: string, sharedWithTeam: boolean = true, kind: 'DECK' | 'LIST' = 'DECK') {
    const deck = await prisma.deck.create({
      data: {
        userId,
        kind,
        name,
        description,
        youtubeUrl,
        format,
        colors,
        archetypes,
        isValid: false,
        isPublic,
        sharedWithTeam,
      },
      include: {
        deckCards: {
          include: {
            card: {
              include: {
                translations: true,
                cardMarketPrices: true,
              },
            },
          },
        },
      },
    });

    return deck;
  }

  static async getDeckById(deckId: string, userId?: string, language = 'en') {
    const deck = await prisma.deck.findUnique({
      where: { id: deckId },
      include: {
        deckCards: {
          include: {
            card: {
              include: {
                translations: true,
                cardMarketPrices: true,
              },
            },
          },
        },
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
        _count: {
          select: {
            likes: true,
            playSessions: true,
          },
        },
        likes: userId ? {
          where: {
            userId,
          },
          select: {
            id: true,
          },
        } : false,
      },
    });

    if (!deck) {
      return null;
    }

    // Get match count for this deck
    const matchCount = await prisma.deckPlayMatch.count({
      where: {
        session: {
          deckId: deck.id,
        },
      },
    });

    // Unlisted model: any deck found by direct ID is viewable.
    // isPublic only gates community/profile listings, not direct-link access.
    // We still detect team membership to enrich the response (session/match counts).
    let isTeamMember = false;

    if (userId && deck.userId !== userId && deck.sharedWithTeam) {
      const sharedTeam = await prisma.teamMember.findFirst({
        where: {
          userId,
          team: {
            members: {
              some: {
                userId: deck.userId,
              },
            },
          },
        },
      });
      if (sharedTeam) {
        isTeamMember = true;
      }
    }

    // Sort translations to put requested language first
    deck.deckCards.forEach((deckCard) => {
      if (deckCard.card.translations.length > 1) {
        deckCard.card.translations.sort((a, b) => {
          if (a.language === language) return -1;
          if (b.language === language) return 1;
          return 0;
        });
      }
    });

    // Add canViewSessions field: owner or team member can view sessions
    const canViewSessions = (userId && deck.userId === userId) || isTeamMember;

    return {
      ...deck,
      canViewSessions,
      // Only include session/match counts if user can view sessions
      ...(canViewSessions ? {
        sessionCount: deck._count.playSessions,
        matchCount,
      } : {}),
    };
  }

  static async getUserDecks(
    userId: string,
    format?: DeckListFormat,
    colors?: string[],
    archetypes?: string[],
    offset: number = 0,
    limit: number = 18,
    sortBy: 'createdAt' | 'updatedAt' = 'updatedAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    cardSearchFilters?: CardSearchFilter[],
    language: string = 'en',
    folderId?: string,
    kind?: DeckKind
  ) {
    const where: any = { userId };
    applyDeckFormatFilter(where, format);
    applyDeckKindFilter(where, kind);

    // Filter by personal folder ('none' = decks in no personal folder)
    if (folderId === 'none') {
      where.folderItems = { none: { folder: { userId } } };
    } else if (folderId) {
      where.folderItems = { some: { folderId, folder: { userId } } };
    }

    // Filter by colors - hybrid approach
    if (colors && colors.length > 0) {
      // Sort colors to match the canonical order: Amber, Amethyst, Emerald, Ruby, Sapphire, Steel
      const colorOrder = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
      const sortedColors = colors.sort((a, b) => colorOrder.indexOf(a) - colorOrder.indexOf(b));

      if (colors.length === 1) {
        // 1 color: inclusive - show all decks containing this color
        where.colors = {
          hasSome: sortedColors,
        };
      } else if (colors.length === 2) {
        // 2 colors: exact match for bi-color decks
        where.colors = {
          equals: sortedColors,
        };
      } else {
        // 3+ colors: inclusive - show decks containing any of these colors
        where.colors = {
          hasSome: sortedColors,
        };
      }
    }

    // Filter by archetypes (at least one archetype must match)
    if (archetypes && archetypes.length > 0) {
      where.archetypes = {
        hasSome: archetypes,
      };
    }

    // Filter by card content (search in deck name and card translations)
    if (cardSearchFilters && cardSearchFilters.length > 0) {
      const searchConditions = buildCardSearchWhereConditions(cardSearchFilters, language);
      where.AND = searchConditions;
    }

    // Get total count for pagination
    const total = await prisma.deck.count({ where });

    // Lightweight select for DeckSummary
    const decks = await prisma.deck.findMany({
      where,
      select: {
        id: true,
        name: true,
        colors: true,
        youtubeUrl: true,
        isPublic: true,
        sharedWithTeam: true,
        isValid: true,
        updatedAt: true,
        kind: true,
        format: true,
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
        _count: {
          select: {
            likes: true,
            playSessions: true,
          },
        },
        likes: {
          where: { userId },
          select: { id: true },
        },
        folderItems: {
          where: { folder: { userId } },
          select: { folderId: true },
        },
        // Minimal deck card data for stats calculation
        deckCards: {
          select: {
            quantity: true,
            isSideboard: true,
            cardId: true,
            card: {
              select: {
                inkwell: true,
                coreAllowed: true,
              },
            },
          },
        },
      },
      orderBy: { [sortBy]: sortOrder },
      skip: offset,
      take: limit,
    });

    // Calculate collection percentages
    const deckIds = decks.map(d => d.id);
    const collectionPercentages = await DeckCollectionService.calculateMultipleDeckPercentages(userId, deckIds);

    // Collect all unique card IDs for price calculation
    const allCardIds = new Set<string>();
    decks.forEach(deck => {
      deck.deckCards.forEach(dc => {
        if (!dc.isSideboard) {
          allCardIds.add(dc.cardId);
        }
      });
    });

    // Fetch prices for all cards in batch
    const cardPrices = await CardPriceCacheService.getPricesByCardIds(Array.from(allCardIds));

    // Helper to get card price (trend price, fallback to low price)
    const getCardPrice = (cardId: string): number => {
      const prices = cardPrices.get(cardId);
      if (!prices || prices.length === 0) return 0;
      const price = prices[0];
      const trend = price.trend;
      const low = price.low;
      if (trend !== null && trend > 0) return trend;
      if (low !== null) return low;
      return 0;
    };

    // Get match counts for all decks in a single query
    const matchCounts = await prisma.deckPlayMatch.groupBy({
      by: ['sessionId'],
      _count: { id: true },
      where: {
        session: {
          deckId: { in: deckIds },
        },
      },
    });

    // Get session to deck mapping
    const sessionToDeck = await prisma.deckPlaySession.findMany({
      where: { deckId: { in: deckIds } },
      select: { id: true, deckId: true },
    });

    // Build a map of deckId -> matchCount
    const sessionToDeckMap = new Map(sessionToDeck.map(s => [s.id, s.deckId]));
    const deckMatchCounts = new Map<string, number>();
    for (const mc of matchCounts) {
      const deckId = sessionToDeckMap.get(mc.sessionId);
      if (deckId) {
        deckMatchCounts.set(deckId, (deckMatchCounts.get(deckId) || 0) + mc._count.id);
      }
    }

    // Calculate stats for each deck and build DeckSummary
    const decksWithStats = decks.map(deck => {
      const mainDeckCards = deck.deckCards.filter(dc => !dc.isSideboard);
      const totalCards = mainDeckCards.reduce((sum, dc) => sum + dc.quantity, 0);
      const nonInkableCount = mainDeckCards
        .filter(dc => !dc.card.inkwell)
        .reduce((sum, dc) => sum + dc.quantity, 0);

      // Use stored isValid from DB (complete validation including copy limits, color limits, etc.)
      // isValidCore: deck is valid AND all cards are core-legal
      const hasIllegalCoreCard = mainDeckCards.some(dc => !dc.card.coreAllowed);
      const isValidCore = deck.isValid && !hasIllegalCoreCard;
      const isValidInfinity = deck.isValid;

      // Get collection percentage for this deck
      const collectionPercentage = collectionPercentages.get(deck.id);

      // Get session and match counts
      const sessionCount = deck._count.playSessions;
      const matchCount = deckMatchCounts.get(deck.id) || 0;

      // Calculate total deck price
      const totalPrice = mainDeckCards.reduce((sum, dc) => {
        return sum + (getCardPrice(dc.cardId) * dc.quantity);
      }, 0);

      // Remove deckCards and isValid from response (we only needed them for stats)
      const { deckCards, isValid, folderItems, ...deckWithoutCards } = deck;

      return {
        ...deckWithoutCards,
        folderIds: folderItems.map(fi => fi.folderId),
        totalCards,
        nonInkableCount,
        isValidCore,
        isValidInfinity,
        collectionPercentage,
        sessionCount,
        matchCount,
        totalPrice: totalPrice > 0 ? Math.round(totalPrice) : undefined,
      };
    });

    return {
      decks: await attachDeckListExtras(decksWithStats),
      total,
      hasMore: offset + decks.length < total,
    };
  }

  static async getUserPublicDecks(
    userId: string,
    format?: DeckListFormat,
    offset: number = 0,
    limit: number = 18,
    colors?: string[],
    archetypes?: string[],
    sortBy?: 'createdAt' | 'updatedAt' | 'likes',
    sortOrder: 'asc' | 'desc' = 'desc',
    cardSearchFilters?: CardSearchFilter[],
    language: string = 'en',
    kind?: DeckKind
  ) {
    const where: any = {
      userId,
      isPublic: true,
      // Only show decks that have at least one card
      deckCards: {
        some: {},
      },
    };
    applyDeckFormatFilter(where, format);
    applyDeckKindFilter(where, kind);

    // Filter by colors - hybrid approach
    if (colors && colors.length > 0) {
      const colorOrder = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
      const sortedColors = colors.sort((a, b) => colorOrder.indexOf(a) - colorOrder.indexOf(b));

      if (colors.length === 1) {
        where.colors = { hasSome: sortedColors };
      } else if (colors.length === 2) {
        where.colors = { equals: sortedColors };
      } else {
        where.colors = { hasSome: sortedColors };
      }
    }

    // Filter by archetypes (at least one archetype must match)
    if (archetypes && archetypes.length > 0) {
      where.archetypes = { hasSome: archetypes };
    }

    // Filter by card content (search in deck name and card translations)
    if (cardSearchFilters && cardSearchFilters.length > 0) {
      const searchConditions = buildCardSearchWhereConditions(cardSearchFilters, language);
      where.AND = searchConditions;
    }

    // Get total count for pagination
    const total = await prisma.deck.count({ where });

    // Build orderBy
    let orderBy: any;
    if (sortBy === 'likes') {
      orderBy = { likes: { _count: 'desc' as const } };
    } else if (sortBy) {
      orderBy = { [sortBy]: sortOrder };
    } else {
      orderBy = { updatedAt: 'desc' };
    }

    // Get paginated decks
    const decks = await prisma.deck.findMany({
      where,
      include: {
        deckCards: {
          include: {
            card: {
              include: {
                translations: true,
                cardMarketPrices: true,
              },
            },
          },
        },
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
          },
        },
        _count: {
          select: {
            likes: true,
          },
        },
      },
      orderBy,
      skip: offset,
      take: limit,
    });

    return {
      decks: await attachDeckListExtras(decks),
      total,
      hasMore: offset + decks.length < total,
    };
  }

  static async getUserLikedDecks(
    userId: string,
    format?: DeckListFormat,
    offset: number = 0,
    limit: number = 18,
    kind?: DeckKind
  ) {
    const where: any = {
      isPublic: true,
      // Only show decks that have at least one card
      deckCards: {
        some: {},
      },
      // Only show decks liked by this user
      likes: {
        some: {
          userId,
        },
      },
    };
    applyDeckFormatFilter(where, format);
    applyDeckKindFilter(where, kind);

    // Get total count for pagination
    const total = await prisma.deck.count({ where });

    // Get paginated decks
    const decks = await prisma.deck.findMany({
      where,
      include: {
        deckCards: {
          include: {
            card: {
              include: {
                translations: true,
                cardMarketPrices: true,
              },
            },
          },
        },
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
          },
        },
        _count: {
          select: {
            likes: true,
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
      skip: offset,
      take: limit,
    });

    return {
      decks: await attachDeckListExtras(decks),
      total,
      hasMore: offset + decks.length < total,
    };
  }

  /**
   * Get all decks shared with a team (optimized with pagination and filters)
   * Returns lightweight deck summaries with pre-calculated stats
   */
  static async getTeamDecks(
    teamId: string,
    userId: string,
    options: {
      page?: number;
      limit?: number;
      search?: string;
      colors?: string[];
      folderId?: string;
      kind?: DeckKind;
    } = {}
  ) {
    const { page = 1, limit = 12, search, colors, folderId, kind } = options;
    const skip = (page - 1) * limit;

    // Get all team members
    const teamMembers = await prisma.teamMember.findMany({
      where: { teamId },
      select: { userId: true },
    });

    const memberIds = teamMembers.map(m => m.userId);

    // Build where clause with filters
    const whereClause: any = {
      userId: { in: memberIds },
      sharedWithTeam: true,
    };
    applyDeckKindFilter(whereClause, kind);

    // Search filter (name or creator)
    if (search) {
      whereClause.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { user: { username: { contains: search, mode: 'insensitive' } } },
        { user: { discordUsername: { contains: search, mode: 'insensitive' } } },
      ];
    }

    // Colors filter (deck must have ALL specified colors)
    if (colors && colors.length > 0) {
      whereClause.colors = { hasEvery: colors };
    }

    // Team folder filter
    if (folderId) {
      whereClause.folderItems = { some: { folderId, folder: { teamId } } };
    }

    // Get total count for pagination
    const total = await prisma.deck.count({ where: whereClause });

    // Get decks with lightweight data
    const decks = await prisma.deck.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        colors: true,
        youtubeUrl: true,
        isPublic: true,
        isValid: true,
        updatedAt: true,
        kind: true,
        format: true,
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
        _count: {
          select: {
            likes: true,
            playSessions: true,
          },
        },
        // Get likes for the current user to know if they liked it
        likes: {
          where: { userId },
          select: { id: true },
        },
        folderItems: {
          where: { folder: { teamId } },
          select: { folderId: true },
        },
        // Get deck cards with minimal info for stats calculation
        deckCards: {
          select: {
            quantity: true,
            isSideboard: true,
            cardId: true,
            card: {
              select: {
                inkwell: true,
                coreAllowed: true,
              },
            },
          },
        },
      },
      orderBy: {
        updatedAt: 'desc',
      },
      skip,
      take: limit,
    });

    // Get match counts for all decks in a single query
    const deckIds = decks.map(d => d.id);

    // Collect all unique card IDs for price calculation
    const allCardIds = new Set<string>();
    decks.forEach(deck => {
      deck.deckCards.forEach(dc => {
        if (!dc.isSideboard) {
          allCardIds.add(dc.cardId);
        }
      });
    });

    // Fetch prices for all cards in batch
    const cardPrices = await CardPriceCacheService.getPricesByCardIds(Array.from(allCardIds));

    // Helper to get card price (trend price, fallback to low price)
    const getCardPrice = (cardId: string): number => {
      const prices = cardPrices.get(cardId);
      if (!prices || prices.length === 0) return 0;
      const price = prices[0];
      const trend = price.trend;
      const low = price.low;
      if (trend !== null && trend > 0) return trend;
      if (low !== null) return low;
      return 0;
    };

    const matchCounts = await prisma.deckPlayMatch.groupBy({
      by: ['sessionId'],
      _count: { id: true },
      where: {
        session: {
          deckId: { in: deckIds },
        },
      },
    });

    // Get session to deck mapping
    const sessionToDeck = await prisma.deckPlaySession.findMany({
      where: { deckId: { in: deckIds } },
      select: { id: true, deckId: true },
    });

    // Build a map of deckId -> matchCount
    const sessionToDeckMap = new Map(sessionToDeck.map(s => [s.id, s.deckId]));
    const deckMatchCounts = new Map<string, number>();
    for (const mc of matchCounts) {
      const deckId = sessionToDeckMap.get(mc.sessionId);
      if (deckId) {
        deckMatchCounts.set(deckId, (deckMatchCounts.get(deckId) || 0) + mc._count.id);
      }
    }

    // Calculate stats for each deck
    const decksWithStats = decks.map(deck => {
      const mainDeckCards = deck.deckCards.filter(dc => !dc.isSideboard);
      const totalCards = mainDeckCards.reduce((sum, dc) => sum + dc.quantity, 0);
      const nonInkableCount = mainDeckCards
        .filter(dc => !dc.card.inkwell)
        .reduce((sum, dc) => sum + dc.quantity, 0);

      // Use stored isValid from DB (complete validation including copy limits, color limits, etc.)
      const hasIllegalCoreCard = mainDeckCards.some(dc => !dc.card.coreAllowed);
      const isValidCore = deck.isValid && !hasIllegalCoreCard;
      const isValidInfinity = deck.isValid;

      // Get session and match counts
      const sessionCount = deck._count.playSessions;
      const matchCount = deckMatchCounts.get(deck.id) || 0;

      // Calculate total deck price
      const totalPrice = mainDeckCards.reduce((sum, dc) => {
        return sum + (getCardPrice(dc.cardId) * dc.quantity);
      }, 0);

      // Remove deckCards and isValid from response (we only needed them for stats)
      const { deckCards, isValid, folderItems, ...deckWithoutCards } = deck;

      return {
        ...deckWithoutCards,
        folderIds: folderItems.map(fi => fi.folderId),
        totalCards,
        nonInkableCount,
        isValidCore,
        isValidInfinity,
        sessionCount,
        matchCount,
        totalPrice: totalPrice > 0 ? Math.round(totalPrice) : undefined,
      };
    });

    return {
      decks: await attachDeckListExtras(decksWithStats),
      total,
      page,
      limit,
    };
  }

  /**
   * Get all decks shared with any team the user is a member of (aggregated)
   * Returns lightweight deck summaries with pagination for infinite scroll
   */
  static async getAllTeamDecksForUser(
    userId: string,
    options: {
      offset?: number;
      limit?: number;
      format?: DeckListFormat;
      colors?: string[];
      archetypes?: string[];
      sortBy?: 'createdAt' | 'updatedAt';
      sortOrder?: 'asc' | 'desc';
      cardSearchFilters?: CardSearchFilter[];
      language?: string;
      folderId?: string;
      kind?: DeckKind;
    } = {}
  ) {
    const { offset = 0, limit = 18, format, colors, archetypes, sortBy = 'updatedAt', sortOrder = 'desc', cardSearchFilters, language = 'en', folderId, kind } = options;

    // Get all teams the user is a member of
    const userTeamMemberships = await prisma.teamMember.findMany({
      where: { userId },
      select: { teamId: true },
    });

    if (userTeamMemberships.length === 0) {
      return { decks: [], total: 0, hasMore: false };
    }

    const teamIds = userTeamMemberships.map(m => m.teamId);

    // Get all members from all these teams (to find decks shared by them)
    const allTeamMembers = await prisma.teamMember.findMany({
      where: { teamId: { in: teamIds } },
      select: { userId: true },
    });

    // Get unique member IDs (excluding the current user to avoid duplicates)
    const memberIds = [...new Set(allTeamMembers.map(m => m.userId))];

    // Build where clause with filters
    const whereClause: any = {
      userId: { in: memberIds },
      sharedWithTeam: true,
    };
    applyDeckKindFilter(whereClause, kind);

    // Format filter
    if (format === 'COCONUT') {
      whereClause.coconutKey = { not: null };
    } else if (format) {
      whereClause.format = format;
    }

    // Colors filter (deck must have ALL specified colors)
    if (colors && colors.length > 0) {
      whereClause.colors = { hasEvery: colors };
    }

    // Archetypes filter
    if (archetypes && archetypes.length > 0) {
      whereClause.archetypes = { hasSome: archetypes };
    }

    // Filter by card content (search in deck name and card translations)
    if (cardSearchFilters && cardSearchFilters.length > 0) {
      const searchConditions = buildCardSearchWhereConditions(cardSearchFilters, language);
      whereClause.AND = searchConditions;
    }

    // Team folder filter (folder must belong to one of the user's teams)
    if (folderId) {
      whereClause.folderItems = { some: { folderId, folder: { teamId: { in: teamIds } } } };
    }

    // Get total count for pagination
    const total = await prisma.deck.count({ where: whereClause });

    // Get decks with lightweight data
    const decks = await prisma.deck.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        colors: true,
        youtubeUrl: true,
        isPublic: true,
        isValid: true,
        updatedAt: true,
        kind: true,
        format: true,
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
            creatorProfile: {
              select: { id: true },
            },
          },
        },
        _count: {
          select: {
            likes: true,
            playSessions: true,
          },
        },
        // Get likes for the current user to know if they liked it
        likes: {
          where: { userId },
          select: { id: true },
        },
        folderItems: {
          where: { folder: { teamId: { in: teamIds } } },
          select: { folderId: true },
        },
        // Get deck cards with minimal info for stats calculation
        deckCards: {
          select: {
            quantity: true,
            isSideboard: true,
            cardId: true,
            card: {
              select: {
                inkwell: true,
                coreAllowed: true,
              },
            },
          },
        },
      },
      orderBy: {
        [sortBy]: sortOrder,
      },
      skip: offset,
      take: limit,
    });

    // Calculate collection percentages for all decks at once
    const deckIds = decks.map(d => d.id);
    const collectionPercentages = await DeckCollectionService.calculateMultipleDeckPercentages(userId, deckIds);

    // Collect all unique card IDs for price calculation
    const allCardIds = new Set<string>();
    decks.forEach(deck => {
      deck.deckCards.forEach(dc => {
        if (!dc.isSideboard) {
          allCardIds.add(dc.cardId);
        }
      });
    });

    // Fetch prices for all cards in batch
    const cardPrices = await CardPriceCacheService.getPricesByCardIds(Array.from(allCardIds));

    // Helper to get card price (trend price, fallback to low price)
    const getCardPrice = (cardId: string): number => {
      const prices = cardPrices.get(cardId);
      if (!prices || prices.length === 0) return 0;
      const price = prices[0];
      const trend = price.trend;
      const low = price.low;
      if (trend !== null && trend > 0) return trend;
      if (low !== null) return low;
      return 0;
    };

    // Get match counts for all decks in a single query
    const matchCounts = await prisma.deckPlayMatch.groupBy({
      by: ['sessionId'],
      _count: { id: true },
      where: {
        session: {
          deckId: { in: deckIds },
        },
      },
    });

    // Get session to deck mapping
    const sessionToDeck = await prisma.deckPlaySession.findMany({
      where: { deckId: { in: deckIds } },
      select: { id: true, deckId: true },
    });

    // Build a map of deckId -> matchCount
    const sessionToDeckMap = new Map(sessionToDeck.map(s => [s.id, s.deckId]));
    const deckMatchCounts = new Map<string, number>();
    for (const mc of matchCounts) {
      const deckId = sessionToDeckMap.get(mc.sessionId);
      if (deckId) {
        deckMatchCounts.set(deckId, (deckMatchCounts.get(deckId) || 0) + mc._count.id);
      }
    }

    // Calculate stats for each deck
    const decksWithStats = decks.map(deck => {
      const mainDeckCards = deck.deckCards.filter(dc => !dc.isSideboard);
      const totalCards = mainDeckCards.reduce((sum, dc) => sum + dc.quantity, 0);
      const nonInkableCount = mainDeckCards
        .filter(dc => !dc.card.inkwell)
        .reduce((sum, dc) => sum + dc.quantity, 0);

      // Use stored isValid from DB (complete validation including copy limits, color limits, etc.)
      const hasIllegalCoreCard = mainDeckCards.some(dc => !dc.card.coreAllowed);
      const isValidCore = deck.isValid && !hasIllegalCoreCard;
      const isValidInfinity = deck.isValid;

      // Get collection percentage for this deck
      const collectionPercentage = collectionPercentages.get(deck.id);

      // Get session and match counts
      const sessionCount = deck._count.playSessions;
      const matchCount = deckMatchCounts.get(deck.id) || 0;

      // Calculate total deck price
      const totalPrice = mainDeckCards.reduce((sum, dc) => {
        return sum + (getCardPrice(dc.cardId) * dc.quantity);
      }, 0);

      // Remove deckCards and isValid from response (we only needed them for stats)
      const { deckCards, isValid, folderItems, ...deckWithoutCards } = deck;

      // Extract isCreator from user's creatorProfile
      const { creatorProfile, ...userWithoutCreatorProfile } = deckWithoutCards.user;

      return {
        ...deckWithoutCards,
        user: userWithoutCreatorProfile,
        isCreator: !!creatorProfile,
        folderIds: folderItems.map(fi => fi.folderId),
        totalCards,
        nonInkableCount,
        isValidCore,
        isValidInfinity,
        collectionPercentage,
        sessionCount,
        matchCount,
        totalPrice: totalPrice > 0 ? Math.round(totalPrice) : undefined,
      };
    });

    return {
      decks: await attachDeckListExtras(decksWithStats),
      total,
      hasMore: offset + decks.length < total,
    };
  }

  static async addCardToDeck(deckId: string, cardId: string, quantity: number = 1, isSideboard: boolean = false) {
    // Get deck
    const deck = await prisma.deck.findUnique({
      where: { id: deckId },
      include: {
        deckCards: {
          include: {
            card: true,
          },
        },
      },
    });

    if (!deck) {
      throw new Error('Deck not found');
    }

    if (deck.kind === 'LIST' && isSideboard) {
      throw new Error('A list has no sideboard');
    }

    // Check if card exists
    const card = await prisma.card.findUnique({
      where: { id: cardId },
    });

    if (!card) {
      throw new Error('Card not found');
    }

    // Check if card already exists in the target location (main deck or sideboard)
    const existingDeckCard = await prisma.deckCard.findUnique({
      where: {
        deckId_cardId_isSideboard: {
          deckId,
          cardId,
          isSideboard,
        },
      },
    });

    let deckCard;
    if (existingDeckCard) {
      // Update quantity
      deckCard = await prisma.deckCard.update({
        where: { id: existingDeckCard.id },
        data: { quantity: existingDeckCard.quantity + quantity },
      });
    } else {
      // Create new deck card
      deckCard = await prisma.deckCard.create({
        data: {
          deckId,
          cardId,
          quantity,
          isSideboard,
        },
      });
    }

    await this.refreshDeckState(deckId, deck.userId);

    return deckCard;
  }

  /**
   * Batch add cards to deck
   * Optimized for deck import - uses a single transaction instead of multiple calls
   */
  static async addCardsToDeckBatch(
    deckId: string,
    cards: Array<{ cardId: string; quantity: number; isSideboard?: boolean }>
  ) {
    // Get deck
    const deck = await prisma.deck.findUnique({
      where: { id: deckId },
    });

    if (!deck) {
      throw new Error('Deck not found');
    }

    // Verify all cards exist
    const cardIds = cards.map(c => c.cardId);
    const existingCards = await prisma.card.findMany({
      where: { id: { in: cardIds } },
      select: { id: true },
    });
    const existingCardIds = new Set(existingCards.map(c => c.id));

    const invalidCardIds = cardIds.filter(id => !existingCardIds.has(id));
    if (invalidCardIds.length > 0) {
      throw new Error(`Cards not found: ${invalidCardIds.join(', ')}`);
    }

    // Get existing deck cards to handle upserts
    const existingDeckCards = await prisma.deckCard.findMany({
      where: { deckId },
      select: { cardId: true, isSideboard: true, quantity: true, id: true },
    });

    // Create lookup map: "cardId:isSideboard" -> deckCard
    const existingMap = new Map<string, typeof existingDeckCards[0]>();
    for (const dc of existingDeckCards) {
      existingMap.set(`${dc.cardId}:${dc.isSideboard}`, dc);
    }

    // Prepare batch operations
    const toCreate: Array<{ deckId: string; cardId: string; quantity: number; isSideboard: boolean }> = [];
    const toUpdate: Array<{ id: string; quantity: number }> = [];

    for (const card of cards) {
      // A list has no reserve: imported sideboard cards join the main list
      const isSideboard = deck.kind === 'LIST' ? false : (card.isSideboard ?? false);
      const key = `${card.cardId}:${isSideboard}`;
      const existing = existingMap.get(key);

      if (existing) {
        toUpdate.push({
          id: existing.id,
          quantity: existing.quantity + card.quantity,
        });
      } else {
        toCreate.push({
          deckId,
          cardId: card.cardId,
          quantity: card.quantity,
          isSideboard,
        });
      }
    }

    // Execute in transaction
    await prisma.$transaction([
      // Create new cards
      ...(toCreate.length > 0
        ? [prisma.deckCard.createMany({ data: toCreate })]
        : []),
      // Update existing cards
      ...toUpdate.map(update =>
        prisma.deckCard.update({
          where: { id: update.id },
          data: { quantity: update.quantity },
        })
      ),
    ]);

    await this.refreshDeckState(deckId, deck.userId);
  }

  static async removeCardFromDeck(deckId: string, cardId: string, quantity?: number, isSideboard: boolean = false) {
    const deckCard = await prisma.deckCard.findUnique({
      where: {
        deckId_cardId_isSideboard: {
          deckId,
          cardId,
          isSideboard,
        },
      },
      include: { deck: { select: { userId: true } } },
    });

    if (!deckCard) {
      throw new Error(isSideboard ? 'Card not in sideboard' : 'Card not in deck');
    }

    if (quantity && quantity < deckCard.quantity) {
      // Reduce quantity
      await prisma.deckCard.update({
        where: { id: deckCard.id },
        data: { quantity: deckCard.quantity - quantity },
      });
    } else {
      // Remove completely
      await prisma.deckCard.delete({
        where: { id: deckCard.id },
      });
    }

    await this.refreshDeckState(deckId, deckCard.deck.userId);

    return true;
  }

  static async getPublicDecks(
    format?: DeckListFormat,
    userId?: string,
    colors?: string[],
    archetypes?: string[],
    showOnlyLiked?: boolean,
    showOnlyOfficial?: boolean,
    offset: number = 0,
    limit: number = 18,
    sortBy?: 'createdAt' | 'updatedAt',
    sortOrder: 'asc' | 'desc' = 'desc',
    cardSearchFilters?: CardSearchFilter[],
    language: string = 'en',
    kind?: DeckKind
  ) {
    const where: any = {
      isPublic: true,
      // Only show decks that have at least one card
      deckCards: {
        some: {},
      },
    };
    applyDeckFormatFilter(where, format);
    applyDeckKindFilter(where, kind);

    // Filter official/community decks
    if (showOnlyOfficial !== undefined) {
      where.isOfficial = showOnlyOfficial;
    }

    // Filter by colors - hybrid approach
    if (colors && colors.length > 0) {
      // Sort colors to match the canonical order: Amber, Amethyst, Emerald, Ruby, Sapphire, Steel
      const colorOrder = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
      const sortedColors = colors.sort((a, b) => colorOrder.indexOf(a) - colorOrder.indexOf(b));

      if (colors.length === 1) {
        // 1 color: inclusive - show all decks containing this color
        where.colors = {
          hasSome: sortedColors,
        };
      } else if (colors.length === 2) {
        // 2 colors: exact match for bi-color decks
        where.colors = {
          equals: sortedColors,
        };
      } else {
        // 3+ colors: inclusive - show decks containing any of these colors
        where.colors = {
          hasSome: sortedColors,
        };
      }
    }

    // Filter by archetypes (at least one archetype must match)
    if (archetypes && archetypes.length > 0) {
      where.archetypes = {
        hasSome: archetypes,
      };
    }

    // Filter by liked decks (only if user is logged in)
    if (showOnlyLiked && userId) {
      where.likes = {
        some: {
          userId,
        },
      };
    }

    // Filter by card content (search in deck name and card translations)
    if (cardSearchFilters && cardSearchFilters.length > 0) {
      const searchConditions = buildCardSearchWhereConditions(cardSearchFilters, language);
      where.AND = searchConditions;
    }

    // Get total count for pagination
    const total = await prisma.deck.count({ where });

    // Lightweight select for DeckSummary
    const selectClause = {
      id: true,
      name: true,
      colors: true,
      youtubeUrl: true,
      isPublic: true,
      isValid: true,
      updatedAt: true,
      kind: true,
      format: true,
      user: {
        select: {
          id: true,
          username: true,
          discordUsername: true,
          avatar: true,
          creatorProfile: {
            select: { id: true },
          },
        },
      },
      _count: {
        select: {
          likes: true,
        },
      },
      likes: userId ? {
        where: { userId },
        select: { id: true },
      } : false,
      // Minimal deck card data for stats calculation
      deckCards: {
        select: {
          quantity: true,
          isSideboard: true,
          cardId: true,
          card: {
            select: {
              inkwell: true,
              coreAllowed: true,
            },
          },
        },
      },
    };

    // For official decks, we need custom sorting: Starter Deck first, then others, all in DESC order
    let decks;
    if (showOnlyOfficial) {
      // Get ALL official decks first (no pagination yet)
      const allDecks = await prisma.deck.findMany({
        where,
        select: selectClause,
      });

      // Sort: Starter Deck first (DESC by set number), then others (DESC alphabetically)
      const sortedDecks = allDecks.sort((a, b) => {
        const aIsStarter = a.name.includes('Starter Deck');
        const bIsStarter = b.name.includes('Starter Deck');

        // If one is a Starter Deck and the other is not, Starter Deck comes first
        if (aIsStarter && !bIsStarter) return -1;
        if (!aIsStarter && bIsStarter) return 1;

        // Both are Starter Decks, sort by set number DESC
        if (aIsStarter && bIsStarter) {
          // Extract set number from "S{number} Starter Deck" format
          const aMatch = a.name.match(/S(\d+)/);
          const bMatch = b.name.match(/S(\d+)/);

          if (aMatch && bMatch) {
            const aSetNum = parseInt(aMatch[1]);
            const bSetNum = parseInt(bMatch[1]);
            return bSetNum - aSetNum; // DESC order
          }
        }

        // Both are non-Starter Decks, sort alphabetically DESC
        return b.name.localeCompare(a.name);
      });

      // Apply pagination manually
      decks = sortedDecks.slice(offset, offset + limit);
    } else {
      // Community decks: use custom sort if provided, otherwise use "hot" ranking algorithm
      if (sortBy) {
        // User requested specific sort
        decks = await prisma.deck.findMany({
          where,
          select: selectClause,
          orderBy: { [sortBy]: sortOrder },
          skip: offset,
          take: limit,
        });
      } else {
        // Default "hot" ranking: combines likes with recency boost
        // Formula: hot_score = likes_count + GREATEST(0, (7 - age_in_days)) * 10
        // This gives new decks a boost of up to 70 points that decays over 7 days
        // - Brand new deck: +70 bonus
        // - 3-day-old deck: +40 bonus
        // - 7+ day-old deck: no bonus (pure likes ranking)

        // Build WHERE clause for raw SQL based on filters using Prisma.sql fragments
        const whereClauses: Prisma.Sql[] = [Prisma.sql`"isPublic" = true`, Prisma.sql`"isOfficial" = false`];

        if (kind) {
          whereClauses.push(Prisma.sql`"kind" = ${kind}::"DeckKind"`);
        }

        if (format === 'COCONUT') {
          whereClauses.push(Prisma.sql`"coconutKey" IS NOT NULL`);
        } else if (format) {
          // Cast the bound text param to the DeckFormat enum, otherwise Postgres
          // raises "operator does not exist: DeckFormat = text" (error 42883).
          whereClauses.push(Prisma.sql`"format" = ${format}::"DeckFormat"`);
          whereClauses.push(Prisma.sql`"isValid" = true`);
        }

        if (colors && colors.length > 0) {
          const colorOrder = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
          const sortedColors = colors.sort((a, b) => colorOrder.indexOf(a) - colorOrder.indexOf(b));

          if (colors.length === 2) {
            // Exact match for bi-color
            whereClauses.push(Prisma.sql`"colors" = ARRAY[${Prisma.join(sortedColors)}]::text[]`);
          } else {
            // Has some of these colors
            whereClauses.push(Prisma.sql`"colors" && ARRAY[${Prisma.join(sortedColors)}]::text[]`);
          }
        }

        if (archetypes && archetypes.length > 0) {
          whereClauses.push(Prisma.sql`"archetypes" && ARRAY[${Prisma.join(archetypes)}]::text[]`);
        }

        if (showOnlyLiked && userId) {
          whereClauses.push(Prisma.sql`EXISTS (SELECT 1 FROM "DeckLike" WHERE "deckId" = d."id" AND "userId" = ${userId})`);
        }

        // Require at least one card in deck
        whereClauses.push(Prisma.sql`EXISTS (SELECT 1 FROM "DeckCard" WHERE "deckId" = d."id")`);

        // Note: cardSearchFilters is complex and rarely used with default sort,
        // so for simplicity we fall back to standard query if card search is active
        if (cardSearchFilters && cardSearchFilters.length > 0) {
          // Fall back to standard Prisma query for complex card search
          decks = await prisma.deck.findMany({
            where,
            select: selectClause,
            orderBy: [
              { likes: { _count: 'desc' as const } },
              { createdAt: 'desc' as const },
            ],
            skip: offset,
            take: limit,
          });
        } else {
          // Use hot ranking with raw SQL for deck IDs
          const whereClause = Prisma.join(whereClauses, ' AND ');

          // Get deck IDs sorted by hot score
          const hotRankedIds = await prisma.$queryRaw<{ id: string }[]>`
            SELECT d."id"
            FROM "Deck" d
            LEFT JOIN "DeckLike" dl ON d."id" = dl."deckId"
            WHERE ${whereClause}
            GROUP BY d."id", d."createdAt"
            ORDER BY (
              COUNT(dl."id") +
              GREATEST(0, (7 - EXTRACT(DAY FROM (NOW() - d."createdAt")))) * 10
            ) DESC, d."createdAt" DESC
            LIMIT ${limit} OFFSET ${offset}
          `;

          if (hotRankedIds.length === 0) {
            decks = await prisma.deck.findMany({
              where: { id: { in: [] } },
              select: selectClause,
            });
          } else {
            // Fetch full deck data
            const idsInOrder = hotRankedIds.map(r => r.id);
            const fetchedDecks = await prisma.deck.findMany({
              where: { id: { in: idsInOrder } },
              select: selectClause,
            });

            // Restore hot score order
            const idOrderMap = new Map(idsInOrder.map((id, idx) => [id, idx]));
            decks = fetchedDecks.sort((a, b) => (idOrderMap.get(a.id) ?? 0) - (idOrderMap.get(b.id) ?? 0));
          }
        }
      }
    }

    // Calculate collection percentages if user is logged in
    const deckIds = decks.map(d => d.id);
    const collectionPercentages = userId
      ? await DeckCollectionService.calculateMultipleDeckPercentages(userId, deckIds)
      : new Map<string, number>();

    // Collect all unique card IDs for price calculation
    const allCardIds = new Set<string>();
    decks.forEach(deck => {
      deck.deckCards.forEach(dc => {
        if (!dc.isSideboard) {
          allCardIds.add(dc.cardId);
        }
      });
    });

    // Fetch prices for all cards in batch
    const cardPrices = await CardPriceCacheService.getPricesByCardIds(Array.from(allCardIds));

    // Helper to get card price (trend price, fallback to low price)
    const getCardPrice = (cardId: string): number => {
      const prices = cardPrices.get(cardId);
      if (!prices || prices.length === 0) return 0;
      // Use first available price (usually the user's language or default)
      const price = prices[0];
      const trend = price.trend;
      const low = price.low;
      if (trend !== null && trend > 0) return trend;
      if (low !== null) return low;
      return 0;
    };

    // Calculate stats for each deck and build DeckSummary
    const decksWithStats = decks.map(deck => {
      const mainDeckCards = deck.deckCards.filter(dc => !dc.isSideboard);
      const totalCards = mainDeckCards.reduce((sum, dc) => sum + dc.quantity, 0);
      const nonInkableCount = mainDeckCards
        .filter(dc => !dc.card.inkwell)
        .reduce((sum, dc) => sum + dc.quantity, 0);

      // Use stored isValid from DB (complete validation including copy limits, color limits, etc.)
      const hasIllegalCoreCard = mainDeckCards.some(dc => !dc.card.coreAllowed);
      const isValidCore = deck.isValid && !hasIllegalCoreCard;
      const isValidInfinity = deck.isValid;

      // Get collection percentage for this deck
      const collectionPercentage = collectionPercentages.get(deck.id);

      // Calculate total deck price
      const totalPrice = mainDeckCards.reduce((sum, dc) => {
        return sum + (getCardPrice(dc.cardId) * dc.quantity);
      }, 0);

      // Remove deckCards and isValid from response (we only needed them for stats)
      const { deckCards, isValid, ...deckWithoutCards } = deck;

      // Extract isCreator from user's creatorProfile
      const { creatorProfile, ...userWithoutCreatorProfile } = deckWithoutCards.user;

      return {
        ...deckWithoutCards,
        user: userWithoutCreatorProfile,
        isCreator: !!creatorProfile,
        totalCards,
        nonInkableCount,
        isValidCore,
        isValidInfinity,
        collectionPercentage,
        totalPrice: totalPrice > 0 ? Math.round(totalPrice) : undefined,
      };
    });

    return {
      decks: await attachDeckListExtras(decksWithStats),
      total,
      hasMore: offset + decks.length < total,
    };
  }

  static async updateDeck(deckId: string, name?: string, colors?: string[], archetypes?: string[], isPublic?: boolean, description?: string, youtubeUrl?: string, sharedWithTeam?: boolean, kind?: 'DECK' | 'LIST') {
    if (kind !== undefined) {
      await this.convertDeckKind(deckId, kind);
    }

    const data: any = {};
    if (name !== undefined) data.name = name;
    if (description !== undefined) data.description = description;
    if (youtubeUrl !== undefined) data.youtubeUrl = youtubeUrl;
    if (colors !== undefined) data.colors = colors;
    if (archetypes !== undefined) data.archetypes = archetypes;
    if (isPublic !== undefined) data.isPublic = isPublic;
    if (sharedWithTeam !== undefined) data.sharedWithTeam = sharedWithTeam;

    // A deck no longer shared with its teams leaves their folders
    if (sharedWithTeam === false) {
      await prisma.deckFolderItem.deleteMany({
        where: { deckId, folder: { teamId: { not: null } } },
      });
    }

    return prisma.deck.update({
      where: { id: deckId },
      data,
      include: {
        deckCards: {
          include: {
            card: {
              include: {
                translations: true,
                cardMarketPrices: true,
              },
            },
          },
        },
      },
    });
  }

  /**
   * Choose the card highlighted in deck lists (null = automatic choice).
   * The card must be in the main deck.
   */
  static async setKeyCard(deckId: string, userId: string, cardId: string | null) {
    const deck = await prisma.deck.findUnique({ where: { id: deckId }, select: { userId: true } });
    if (!deck) {
      throw new Error('Deck not found');
    }
    if (deck.userId !== userId) {
      throw new Error('Not authorized to modify this deck');
    }
    if (cardId) {
      const inDeck = await prisma.deckCard.findFirst({
        where: { deckId, cardId, isSideboard: false },
        select: { id: true },
      });
      if (!inDeck) {
        throw new Error('Card is not in this deck');
      }
    }
    await prisma.deck.update({ where: { id: deckId }, data: { keyCardId: cardId } });
    return { keyCardId: cardId };
  }

  static async setCoconut(deckId: string, userId: string, coconutKey: string | null) {
    if (coconutKey !== null && !isCoconutKey(coconutKey)) {
      throw new Error('Unknown Coconut card');
    }
    const deck = await prisma.deck.findUnique({ where: { id: deckId }, select: { userId: true, kind: true } });
    if (!deck) {
      throw new Error('Deck not found');
    }
    if (deck.userId !== userId) {
      throw new Error('Not authorized to modify this deck');
    }
    if (deck.kind === 'LIST' && coconutKey !== null) {
      throw new Error('A list cannot be a Coconut deck');
    }
    await prisma.deck.update({ where: { id: deckId }, data: { coconutKey } });
    return { coconutKey };
  }

  static async deleteDeck(deckId: string, userId: string) {
    const deck = await prisma.deck.findUnique({
      where: { id: deckId },
    });

    if (!deck || deck.userId !== userId) {
      throw new Error('Deck not found or unauthorized');
    }

    await prisma.deck.delete({
      where: { id: deckId },
    });

    return true;
  }

  static async deleteAllUserDecks(userId: string) {
    if (!userId) {
      throw new Error('userId is required');
    }

    const result = await prisma.deck.deleteMany({
      where: { userId },
    });

    return result.count;
  }

  static async duplicateDeck(deckId: string, userId: string) {
    // Try to find in regular decks first
    const regularDeck = await prisma.deck.findUnique({
      where: { id: deckId },
      include: {
        deckCards: {
          include: {
            card: true,
          },
        },
      },
    });

    let deckData: {
      kind: 'DECK' | 'LIST';
      name: string;
      format: any;
      colors: string[];
      archetypes: string[];
      isValid: boolean;
      coconutKey: string | null;
      cards: Array<{ cardId: string; quantity: number; isSideboard: boolean }>;
      isOwnDeck: boolean;
    };

    if (regularDeck) {
      // Regular deck found
      deckData = {
        kind: regularDeck.kind,
        name: regularDeck.name,
        format: regularDeck.format,
        colors: regularDeck.colors,
        archetypes: regularDeck.archetypes,
        isValid: regularDeck.isValid,
        coconutKey: regularDeck.coconutKey,
        cards: regularDeck.deckCards.map(dc => ({
          cardId: dc.cardId,
          quantity: dc.quantity,
          isSideboard: dc.isSideboard,
        })),
        isOwnDeck: regularDeck.userId === userId,
      };
    } else {
      // Try to find in tournament decks
      const tournamentDeck = await prisma.tournamentDeck.findUnique({
        where: { id: deckId },
        include: {
          cards: {
            include: {
              card: true,
            },
          },
          tournamentParticipant: {
            include: {
              tournament: {
                select: {
                  publicDecklists: true,
                  status: true,
                },
              },
            },
          },
        },
      });

      if (!tournamentDeck) {
        throw new Error('Deck not found');
      }

      // Security check: verify user has access to this tournament deck
      const participant = tournamentDeck.tournamentParticipant;
      const isOwner = participant?.userId === userId;
      const isDecklistPublic = participant?.tournament?.publicDecklists === true;
      const isTournamentCompleted = participant?.tournament?.status === 'COMPLETED';

      // Check if user is a judge for this tournament
      let isJudge = false;
      if (participant?.tournament && !isOwner && !isDecklistPublic && !isTournamentCompleted) {
        const staffEntry = await prisma.tournamentStaff.findFirst({
          where: {
            tournamentId: participant.tournamentId,
            userId,
          },
        });
        isJudge = !!staffEntry && (staffEntry.roles.includes('HEAD_JUDGE') || staffEntry.roles.includes('JUDGE'));
      }

      if (!isOwner && !isDecklistPublic && !isTournamentCompleted && !isJudge) {
        throw new Error('You do not have access to this deck');
      }

      // Tournament deck found
      deckData = {
        kind: 'DECK',
        name: tournamentDeck.name,
        format: tournamentDeck.format,
        colors: tournamentDeck.colors,
        archetypes: [], // Tournament decks don't have archetypes
        isValid: tournamentDeck.isValid,
        coconutKey: null,
        cards: tournamentDeck.cards.map(dc => ({
          cardId: dc.cardId,
          quantity: dc.quantity,
          isSideboard: dc.isSideboard,
        })),
        isOwnDeck: isOwner,
      };
    }

    // If the user is duplicating their own deck, add "Copy" to the name
    let newDeckName = deckData.name;
    if (deckData.isOwnDeck) {
      newDeckName = `${deckData.name} (Copie)`;
    }

    // Create the new deck (always private by default, not shared with team)
    const newDeck = await prisma.deck.create({
      data: {
        userId,
        kind: deckData.kind,
        name: newDeckName,
        format: deckData.format,
        colors: deckData.colors,
        archetypes: deckData.archetypes,
        isValid: deckData.isValid,
        coconutKey: deckData.coconutKey,
        isPublic: false, // Always private by default
        sharedWithTeam: false, // Not shared with team by default
      },
    });

    // Copy all cards from the original deck (including sideboard)
    if (deckData.cards.length > 0) {
      await prisma.deckCard.createMany({
        data: deckData.cards.map(dc => ({
          deckId: newDeck.id,
          cardId: dc.cardId,
          quantity: dc.quantity,
          isSideboard: dc.isSideboard,
        })),
      });
    }

    // Return the new deck with all its cards
    return this.getDeckById(newDeck.id, userId);
  }

  static async toggleLike(deckId: string, userId: string) {
    // Any existing deck can be liked (public or unlisted) — visibility only
    // gates discovery, not interactions.
    const deck = await prisma.deck.findUnique({
      where: { id: deckId },
    });

    if (!deck) {
      throw new Error('Deck not found');
    }

    // Check if user already liked this deck
    const existingLike = await prisma.deckLike.findUnique({
      where: {
        deckId_userId: {
          deckId,
          userId,
        },
      },
    });

    if (existingLike) {
      // Unlike: delete the like
      await prisma.deckLike.delete({
        where: { id: existingLike.id },
      });
      return { liked: false };
    } else {
      // Like: create a new like
      await prisma.deckLike.create({
        data: {
          deckId,
          userId,
        },
      });
      return { liked: true };
    }
  }

  static async getLikesCount(deckId: string) {
    const count = await prisma.deckLike.count({
      where: { deckId },
    });
    return count;
  }

  static async isLikedByUser(deckId: string, userId: string) {
    const like = await prisma.deckLike.findUnique({
      where: {
        deckId_userId: {
          deckId,
          userId,
        },
      },
    });
    return !!like;
  }

  /**
   * Move a card from main deck to sideboard
   * Removes the card from main deck and adds it to sideboard with same quantity
   */
  static async moveCardToSideboard(deckId: string, cardId: string, quantity: number = 1) {
    // Check if card is in main deck
    const mainDeckCard = await prisma.deckCard.findUnique({
      where: {
        deckId_cardId_isSideboard: {
          deckId,
          cardId,
          isSideboard: false,
        },
      },
      include: { deck: { select: { userId: true, kind: true } } },
    });

    if (!mainDeckCard) {
      throw new Error('Card not in main deck');
    }

    if (mainDeckCard.deck.kind === 'LIST') {
      throw new Error('A list has no sideboard');
    }

    if (quantity > mainDeckCard.quantity) {
      throw new Error('Not enough cards in main deck');
    }

    // Check sideboard limit (15 cards total)
    const sideboardCards = await prisma.deckCard.findMany({
      where: {
        deckId,
        isSideboard: true,
      },
    });

    const currentSideboardCount = sideboardCards.reduce((sum, dc) => sum + dc.quantity, 0);
    if (currentSideboardCount + quantity > 30) {
      throw new Error('Sideboard limit is 30 cards');
    }

    // Check if card already in sideboard
    const sideboardCard = await prisma.deckCard.findUnique({
      where: {
        deckId_cardId_isSideboard: {
          deckId,
          cardId,
          isSideboard: true,
        },
      },
    });

    // Remove or reduce quantity from main deck
    if (quantity < mainDeckCard.quantity) {
      await prisma.deckCard.update({
        where: { id: mainDeckCard.id },
        data: { quantity: mainDeckCard.quantity - quantity },
      });
    } else {
      await prisma.deckCard.delete({
        where: { id: mainDeckCard.id },
      });
    }

    // Add or increase quantity in sideboard
    if (sideboardCard) {
      await prisma.deckCard.update({
        where: { id: sideboardCard.id },
        data: { quantity: sideboardCard.quantity + quantity },
      });
    } else {
      await prisma.deckCard.create({
        data: {
          deckId,
          cardId,
          quantity,
          isSideboard: true,
        },
      });
    }

    await this.refreshDeckState(deckId, mainDeckCard.deck.userId);

    return true;
  }

  /**
   * Move a card from sideboard to main deck
   * Removes the card from sideboard and adds it to main deck with same quantity
   */
  static async moveCardToDeck(deckId: string, cardId: string, quantity: number = 1) {
    // Check if card is in sideboard
    const sideboardCard = await prisma.deckCard.findUnique({
      where: {
        deckId_cardId_isSideboard: {
          deckId,
          cardId,
          isSideboard: true,
        },
      },
      include: { deck: { select: { userId: true } } },
    });

    if (!sideboardCard) {
      throw new Error('Card not in sideboard');
    }

    if (quantity > sideboardCard.quantity) {
      throw new Error('Not enough cards in sideboard');
    }

    // Check if card already in main deck
    const mainDeckCard = await prisma.deckCard.findUnique({
      where: {
        deckId_cardId_isSideboard: {
          deckId,
          cardId,
          isSideboard: false,
        },
      },
    });

    // Remove or reduce quantity from sideboard
    if (quantity < sideboardCard.quantity) {
      await prisma.deckCard.update({
        where: { id: sideboardCard.id },
        data: { quantity: sideboardCard.quantity - quantity },
      });
    } else {
      await prisma.deckCard.delete({
        where: { id: sideboardCard.id },
      });
    }

    // Add or increase quantity in main deck
    if (mainDeckCard) {
      await prisma.deckCard.update({
        where: { id: mainDeckCard.id },
        data: { quantity: mainDeckCard.quantity + quantity },
      });
    } else {
      await prisma.deckCard.create({
        data: {
          deckId,
          cardId,
          quantity,
          isSideboard: false,
        },
      });
    }

    await this.refreshDeckState(deckId, sideboardCard.deck.userId);

    return true;
  }

  /**
   * Get a tournament deck snapshot by ID
   * Used by judges/admins to view player decklists
   */
  static async getTournamentDeckById(tournamentDeckId: string, language: string = 'en') {
    const tournamentDeck = await prisma.tournamentDeck.findUnique({
      where: { id: tournamentDeckId },
      include: {
        cards: {
          include: {
            card: {
              include: {
                translations: true,
                cardMarketPrices: true,
              },
            },
          },
        },
        tournamentParticipant: {
          include: {
            tournament: true,
          },
        },
      },
    });

    if (!tournamentDeck) {
      return null;
    }

    // Transform TournamentDeck to DeckWithCards format expected by frontend
    // We need to flatten the translations into the card object
    return {
      id: tournamentDeck.id,
      name: tournamentDeck.name,
      format: tournamentDeck.format,
      colors: tournamentDeck.colors,
      archetypes: [],
      isValid: tournamentDeck.isValid,
      isPublic: false,
      description: null,
      youtubeUrl: null,
      userId: tournamentDeck.tournamentParticipant?.userId || '',
      createdAt: tournamentDeck.createdAt,
      updatedAt: tournamentDeck.createdAt,
      deckCards: tournamentDeck.cards.map((tc) => {
        // Get translation in requested language (or English, or first available)
        const requestedTranslation = tc.card.translations?.find(t => t.language === language);
        const enTranslation = tc.card.translations?.find(t => t.language === 'en');
        const translation = requestedTranslation || enTranslation || tc.card.translations?.[0];

        return {
          id: tc.id,
          deckId: tournamentDeck.id,
          cardId: tc.cardId,
          quantity: tc.quantity,
          isSideboard: tc.isSideboard,
          card: {
            ...tc.card,
            // Flatten translation fields into card object
            name: translation?.name || 'Unknown Card',
            version: translation?.version || null,
            fullName: translation?.fullName || '',
            text: translation?.text || '',
            flavorText: translation?.flavorText || null,
            story: translation?.story || null,
          },
        };
      }),
    };
  }

  /**
   * Reorder deck cards by updating their positions
   * Only the deck owner can reorder cards
   */
  static async reorderDeckCards(
    deckId: string,
    userId: string,
    cardOrders: Array<{ deckCardId: string; position: number }>
  ) {
    // Check if deck exists and user owns it
    const deck = await prisma.deck.findUnique({
      where: { id: deckId },
      select: { userId: true },
    });

    if (!deck) {
      throw new Error('Deck not found');
    }

    if (deck.userId !== userId) {
      throw new Error('You do not own this deck');
    }

    // Update positions in a transaction
    await prisma.$transaction(
      cardOrders.map(({ deckCardId, position }) =>
        prisma.deckCard.update({
          where: { id: deckCardId },
          data: { position },
        })
      )
    );

    return true;
  }

  /**
   * Clear custom positions for all cards in a deck
   * Resets to default sorting (by cost)
   */
  static async clearDeckCardPositions(deckId: string, userId: string) {
    // Check if deck exists and user owns it
    const deck = await prisma.deck.findUnique({
      where: { id: deckId },
      select: { userId: true },
    });

    if (!deck) {
      throw new Error('Deck not found');
    }

    if (deck.userId !== userId) {
      throw new Error('You do not own this deck');
    }

    // Set all positions to null
    await prisma.deckCard.updateMany({
      where: { deckId },
      data: { position: null },
    });

    return true;
  }

  /**
   * Generate a share token for sessions
   */
  static async generateSessionsShareToken(deckId: string, userId: string): Promise<string> {
    // Check if deck exists and user owns it
    const deck = await prisma.deck.findUnique({
      where: { id: deckId },
      select: { userId: true, sessionsShareToken: true },
    });

    if (!deck) {
      throw new Error('Deck not found');
    }

    if (deck.userId !== userId) {
      throw new Error('You do not own this deck');
    }

    // If token already exists, return it
    if (deck.sessionsShareToken) {
      return deck.sessionsShareToken;
    }

    // Generate new UUID token
    const { randomUUID } = await import('crypto');
    const token = randomUUID();

    // Save token to deck
    await prisma.deck.update({
      where: { id: deckId },
      data: { sessionsShareToken: token },
    });

    return token;
  }

  /**
   * Revoke the sessions share token
   */
  static async revokeSessionsShareToken(deckId: string, userId: string): Promise<void> {
    // Check if deck exists and user owns it
    const deck = await prisma.deck.findUnique({
      where: { id: deckId },
      select: { userId: true },
    });

    if (!deck) {
      throw new Error('Deck not found');
    }

    if (deck.userId !== userId) {
      throw new Error('You do not own this deck');
    }

    // Remove token
    await prisma.deck.update({
      where: { id: deckId },
      data: { sessionsShareToken: null },
    });
  }

  /**
   * Get deck by sessions share token (public access)
   */
  static async getUserDecksByCard(userId: string, cardId: string) {
    // Include reprints (same card printed in other sets) so decks built with
    // a different printing of the same card still show up here.
    const reprints = await CardService.getCardReprints(cardId);
    const cardIds = reprints.length > 0 ? reprints.map((r) => r.id) : [cardId];

    const decks = await prisma.deck.findMany({
      where: {
        userId,
        deckCards: { some: { cardId: { in: cardIds } } },
      },
      select: {
        id: true,
        name: true,
        colors: true,
        kind: true,
        format: true,
        deckCards: {
          where: { cardId: { in: cardIds } },
          select: { cardId: true, isSideboard: true, quantity: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return decks.map(({ deckCards, ...deck }) => ({
      ...deck,
      quantity: deckCards.reduce((sum, dc) => sum + dc.quantity, 0),
      // Per printing / location breakdown, so the client can edit the right deck entry
      entries: deckCards.map(dc => ({ cardId: dc.cardId, isSideboard: dc.isSideboard, quantity: dc.quantity })),
    }));
  }

  static async getDeckBySessionsShareToken(shareToken: string) {
    const deck = await prisma.deck.findUnique({
      where: { sessionsShareToken: shareToken },
      include: {
        deckCards: {
          include: {
            card: {
              include: {
                translations: true,
              },
            },
          },
        },
        user: {
          select: {
            id: true,
            username: true,
          },
        },
      },
    });

    if (!deck) {
      return null;
    }

    return deck;
  }
}

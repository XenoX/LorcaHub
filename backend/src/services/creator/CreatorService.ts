import { prisma } from '../../config/database';
import { UploadService } from '../upload/UploadService';
import { DeckCollectionService } from '../deck/DeckCollectionService';
import { CardPriceCacheService } from '../cards/CardPriceCacheService';
import { CardSearchFilter, DeckListFormat, attachCoconut, buildCardSearchWhereConditions } from '../deck/DeckService';
import { DeckKind, applyDeckKindFilter } from '../../utils/deckKind';

interface CreateCreatorData {
  creatorName: string;
  description?: string;
  youtubeUrl?: string;
  twitchUrl?: string;
  instagramUrl?: string;
  languages: string[];
}

interface UpdateCreatorData {
  creatorName?: string;
  description?: string | null;
  youtubeUrl?: string | null;
  twitchUrl?: string | null;
  instagramUrl?: string | null;
  languages?: string[];
}

interface CreatorsFilters {
  query?: string;
  languages?: string[];
  sortBy?: 'followers' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
  userId?: string; // Authenticated user ID (to check isFollowing)
}

export class CreatorService {
  /**
   * Create a creator profile
   */
  static async createCreatorProfile(userId: string, data: CreateCreatorData) {
    // Check if user already has a creator profile
    const existing = await prisma.creatorProfile.findUnique({
      where: { userId },
    });
    if (existing) {
      throw new Error('USER_ALREADY_HAS_CREATOR_PROFILE');
    }

    const creator = await prisma.creatorProfile.create({
      data: {
        userId,
        creatorName: data.creatorName,
        description: data.description,
        youtubeUrl: data.youtubeUrl,
        twitchUrl: data.twitchUrl,
        instagramUrl: data.instagramUrl,
        languages: data.languages,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
        _count: {
          select: { followers: true },
        },
      },
    });

    return creator;
  }

  /**
   * Update creator profile
   */
  static async updateCreatorProfile(userId: string, data: UpdateCreatorData) {
    const profile = await prisma.creatorProfile.findUnique({
      where: { userId },
    });
    if (!profile) {
      throw new Error('CREATOR_PROFILE_NOT_FOUND');
    }

    const updateData: any = {};
    if (data.creatorName !== undefined) updateData.creatorName = data.creatorName;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.youtubeUrl !== undefined) updateData.youtubeUrl = data.youtubeUrl;
    if (data.twitchUrl !== undefined) updateData.twitchUrl = data.twitchUrl;
    if (data.instagramUrl !== undefined) updateData.instagramUrl = data.instagramUrl;
    if (data.languages !== undefined) updateData.languages = data.languages;

    const updated = await prisma.creatorProfile.update({
      where: { userId },
      data: updateData,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
        _count: {
          select: { followers: true },
        },
      },
    });

    return updated;
  }

  /**
   * Delete creator profile (hard delete, cascades follows)
   */
  static async deleteCreatorProfile(userId: string) {
    const profile = await prisma.creatorProfile.findUnique({
      where: { userId },
    });
    if (!profile) {
      throw new Error('CREATOR_PROFILE_NOT_FOUND');
    }

    // Delete logo if exists
    if (profile.logoUrl) {
      await UploadService.deleteCreatorLogo(profile.logoUrl);
    }

    await prisma.creatorProfile.delete({
      where: { userId },
    });
  }

  /**
   * List creators with filters, search, sort, pagination
   */
  static async getCreators(filters: CreatorsFilters) {
    const {
      query,
      languages,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      limit = 20,
      offset = 0,
      userId,
    } = filters;

    const where: any = {
      isActive: true,
    };

    // Search by name
    if (query) {
      where.creatorName = { contains: query, mode: 'insensitive' };
    }

    // Filter by languages (creator speaks at least one of the specified languages)
    if (languages && languages.length > 0) {
      where.languages = { hasSome: languages };
    }

    const total = await prisma.creatorProfile.count({ where });

    // Build orderBy
    let orderBy: any;
    if (sortBy === 'followers') {
      orderBy = { followers: { _count: sortOrder } };
    } else {
      orderBy = { createdAt: sortOrder };
    }

    const creators = await prisma.creatorProfile.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
        _count: {
          select: { followers: true },
        },
        // Include follow status if authenticated
        ...(userId ? {
          followers: {
            where: { userId },
            select: { id: true },
          },
        } : {}),
      },
      orderBy,
      skip: offset,
      take: limit,
    });

    // Transform to add isFollowing field
    const creatorsWithFollowing = creators.map(creator => {
      const { followers, ...rest } = creator as any;
      return {
        ...rest,
        isFollowing: userId ? (followers?.length > 0) : false,
      };
    });

    return {
      creators: creatorsWithFollowing,
      total,
      hasMore: offset + creators.length < total,
    };
  }

  /**
   * Get creator by ID
   */
  static async getCreatorById(id: string, userId?: string) {
    const creator = await prisma.creatorProfile.findUnique({
      where: { id, isActive: true },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
        _count: {
          select: { followers: true },
        },
        ...(userId ? {
          followers: {
            where: { userId },
            select: { id: true },
          },
        } : {}),
      },
    });

    if (!creator) {
      throw new Error('CREATOR_NOT_FOUND');
    }

    const { followers, ...rest } = creator as any;
    return {
      ...rest,
      isFollowing: userId ? (followers?.length > 0) : false,
    };
  }

  /**
   * Get creator profile by userId
   */
  static async getCreatorByUserId(userId: string) {
    const creator = await prisma.creatorProfile.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
        _count: {
          select: { followers: true },
        },
      },
    });

    return creator;
  }

  /**
   * Follow a creator
   */
  static async followCreator(userId: string, creatorId: string) {
    // Verify creator exists
    const creator = await prisma.creatorProfile.findUnique({
      where: { id: creatorId, isActive: true },
    });
    if (!creator) {
      throw new Error('CREATOR_NOT_FOUND');
    }

    // Can't follow yourself
    if (creator.userId === userId) {
      throw new Error('CANNOT_FOLLOW_SELF');
    }

    // Check if already following
    const existing = await prisma.creatorFollow.findUnique({
      where: {
        userId_creatorId: { userId, creatorId },
      },
    });
    if (existing) {
      throw new Error('ALREADY_FOLLOWING');
    }

    await prisma.creatorFollow.create({
      data: { userId, creatorId },
    });
  }

  /**
   * Unfollow a creator
   */
  static async unfollowCreator(userId: string, creatorId: string) {
    const existing = await prisma.creatorFollow.findUnique({
      where: {
        userId_creatorId: { userId, creatorId },
      },
    });
    if (!existing) {
      throw new Error('NOT_FOLLOWING');
    }

    await prisma.creatorFollow.delete({
      where: {
        userId_creatorId: { userId, creatorId },
      },
    });
  }

  /**
   * Get public decks from followed creators (for "Following" tab on decks page)
   */
  static async getFollowedCreatorsDecks(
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
      kind?: DeckKind;
    } = {}
  ) {
    const { offset = 0, limit = 18, format, colors, archetypes, sortBy = 'updatedAt', sortOrder = 'desc', cardSearchFilters, language = 'en', kind } = options;

    // Get followed creators' userIds
    const follows = await prisma.creatorFollow.findMany({
      where: { userId },
      include: {
        creator: {
          select: { userId: true },
        },
      },
    });

    if (follows.length === 0) {
      return { decks: [], total: 0, hasMore: false };
    }

    const creatorUserIds = follows.map(f => f.creator.userId);

    // Build where clause
    const whereClause: any = {
      userId: { in: creatorUserIds },
      isPublic: true,
      deckCards: { some: {} },
    };
    applyDeckKindFilter(whereClause, kind);

    if (format === 'COCONUT') {
      whereClause.coconutKey = { not: null };
    } else if (format) {
      whereClause.format = format;
    }

    if (colors && colors.length > 0) {
      whereClause.colors = { hasEvery: colors };
    }

    if (archetypes && archetypes.length > 0) {
      whereClause.archetypes = { hasSome: archetypes };
    }

    if (cardSearchFilters && cardSearchFilters.length > 0) {
      const searchConditions = buildCardSearchWhereConditions(cardSearchFilters, language);
      whereClause.AND = searchConditions;
    }

    const total = await prisma.deck.count({ where: whereClause });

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
        likes: {
          where: { userId },
          select: { id: true },
        },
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

    const cardPrices = await CardPriceCacheService.getPricesByCardIds(Array.from(allCardIds));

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

    // Get match counts
    const matchCounts = await prisma.deckPlayMatch.groupBy({
      by: ['sessionId'],
      _count: { id: true },
      where: {
        session: {
          deckId: { in: deckIds },
        },
      },
    });

    const sessionToDeck = await prisma.deckPlaySession.findMany({
      where: { deckId: { in: deckIds } },
      select: { id: true, deckId: true },
    });

    const sessionToDeckMap = new Map(sessionToDeck.map(s => [s.id, s.deckId]));
    const deckMatchCounts = new Map<string, number>();
    for (const mc of matchCounts) {
      const deckId = sessionToDeckMap.get(mc.sessionId);
      if (deckId) {
        deckMatchCounts.set(deckId, (deckMatchCounts.get(deckId) || 0) + mc._count.id);
      }
    }

    const decksWithStats = decks.map(deck => {
      const mainDeckCards = deck.deckCards.filter(dc => !dc.isSideboard);
      const totalCards = mainDeckCards.reduce((sum, dc) => sum + dc.quantity, 0);
      const nonInkableCount = mainDeckCards
        .filter(dc => !dc.card.inkwell)
        .reduce((sum, dc) => sum + dc.quantity, 0);

      const hasIllegalCoreCard = mainDeckCards.some(dc => !dc.card.coreAllowed);
      const isValidCore = deck.isValid && !hasIllegalCoreCard;
      const isValidInfinity = deck.isValid;

      const collectionPercentage = collectionPercentages.get(deck.id);
      const sessionCount = deck._count.playSessions;
      const matchCount = deckMatchCounts.get(deck.id) || 0;

      const totalPrice = mainDeckCards.reduce((sum, dc) => {
        return sum + (getCardPrice(dc.cardId) * dc.quantity);
      }, 0);

      const { deckCards, isValid, ...deckWithoutCards } = deck;

      return {
        ...deckWithoutCards,
        isCreator: true,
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
      decks: await attachCoconut(decksWithStats),
      total,
      hasMore: offset + decks.length < total,
    };
  }

  /**
   * Upload creator logo
   */
  static async uploadLogo(userId: string, file: Express.Multer.File) {
    const profile = await prisma.creatorProfile.findUnique({
      where: { userId },
    });
    if (!profile) {
      throw new Error('CREATOR_PROFILE_NOT_FOUND');
    }

    // Delete old logo if exists
    if (profile.logoUrl) {
      await UploadService.deleteCreatorLogo(profile.logoUrl);
    }

    const logoUrl = await UploadService.processCreatorLogo(file);

    const updated = await prisma.creatorProfile.update({
      where: { userId },
      data: { logoUrl },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
        _count: {
          select: { followers: true },
        },
      },
    });

    return updated;
  }

  /**
   * Delete creator logo
   */
  static async deleteLogo(userId: string) {
    const profile = await prisma.creatorProfile.findUnique({
      where: { userId },
    });
    if (!profile) {
      throw new Error('CREATOR_PROFILE_NOT_FOUND');
    }

    if (profile.logoUrl) {
      await UploadService.deleteCreatorLogo(profile.logoUrl);
    }

    const updated = await prisma.creatorProfile.update({
      where: { userId },
      data: { logoUrl: null },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
        _count: {
          select: { followers: true },
        },
      },
    });

    return updated;
  }
}

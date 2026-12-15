import { PrismaClient, DeckFormat, DeckKind } from '@prisma/client';

const prisma = new PrismaClient();

export interface DeckListFilters {
  search?: string; // Search in deck name or author username
  kind?: DeckKind; // DECK or LIST, both when undefined
  format?: DeckFormat;
  colors?: string[];
  isPublic?: boolean;
  isOfficial?: boolean;
  sortBy?: 'createdAt' | 'sessions' | 'matches';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export class AdminDeckService {
  /**
   * Get paginated list of decks with filters
   */
  static async getAllDecks(filters: DeckListFilters = {}) {
    const { search, kind, format, colors, isPublic, isOfficial, sortBy = 'createdAt', sortOrder = 'desc', page = 1, limit = 50 } = filters;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        {
          user: {
            OR: [
              { username: { contains: search, mode: 'insensitive' } },
              { discordUsername: { contains: search, mode: 'insensitive' } },
            ],
          },
        },
      ];
    }

    if (kind) {
      where.kind = kind;
    }

    if (format) {
      where.format = format;
    }

    if (colors && colors.length > 0) {
      where.colors = { hasEvery: colors };
    }

    if (isPublic !== undefined) {
      where.isPublic = isPublic;
    }

    if (isOfficial !== undefined) {
      where.isOfficial = isOfficial;
    }

    // Build orderBy clause
    let orderBy: any = { createdAt: 'desc' };
    if (sortBy === 'createdAt') {
      orderBy = { createdAt: sortOrder };
    } else if (sortBy === 'sessions') {
      orderBy = { playSessions: { _count: sortOrder } };
    }
    // For 'matches', we'll sort in memory after fetching

    // Get decks with counts
    const [decks, total] = await Promise.all([
      prisma.deck.findMany({
        where,
        select: {
          id: true,
          name: true,
          description: true,
          kind: true,
          format: true,
          colors: true,
          archetypes: true,
          isPublic: true,
          isOfficial: true,
          createdAt: true,
          updatedAt: true,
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
              deckCards: true,
              playSessions: true,
            },
          },
          playSessions: {
            select: {
              _count: {
                select: {
                  matches: true,
                },
              },
            },
          },
        },
        skip: sortBy === 'matches' ? undefined : skip,
        take: sortBy === 'matches' ? undefined : limit,
        orderBy: sortBy === 'matches' ? undefined : orderBy,
      }),
      prisma.deck.count({ where }),
    ]);

    // Calculate total matches for each deck
    let processedDecks = decks.map(deck => {
      const totalMatches = deck.playSessions.reduce((sum, session) => sum + session._count.matches, 0);
      return {
        ...deck,
        authorDisplayName: deck.user.username || deck.user.discordUsername || 'User',
        stats: {
          likesCount: deck._count.likes,
          cardsCount: deck._count.deckCards,
          sessionsCount: deck._count.playSessions,
          matchesCount: totalMatches,
        },
        _count: undefined,
        user: undefined,
        playSessions: undefined,
      };
    });

    // Sort by matches if needed (in memory)
    if (sortBy === 'matches') {
      processedDecks.sort((a, b) => {
        const diff = a.stats.matchesCount - b.stats.matchesCount;
        return sortOrder === 'asc' ? diff : -diff;
      });
      processedDecks = processedDecks.slice(skip, skip + limit);
    }

    return {
      decks: processedDecks,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get detailed deck information by ID
   */
  static async getDeckById(deckId: string) {
    const deck = await prisma.deck.findUnique({
      where: { id: deckId },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            email: true,
            discordUsername: true,
            avatar: true,
            role: true,
          },
        },
        deckCards: {
          include: {
            card: {
              include: {
                translations: {
                  where: { language: 'en' },
                },
              },
            },
          },
        },
        likes: {
          select: {
            userId: true,
            createdAt: true,
          },
          take: 10,
          orderBy: { createdAt: 'desc' },
        },
        _count: {
          select: {
            likes: true,
            deckCards: true,
          },
        },
      },
    });

    if (!deck) {
      throw new Error('Deck not found');
    }

    return {
      ...deck,
      authorDisplayName: deck.user.username || deck.user.discordUsername || 'User',
      stats: {
        likesCount: deck._count.likes,
        cardsCount: deck._count.deckCards,
      },
    };
  }

  /**
   * Get global deck statistics
   */
  static async getDeckStats() {
    const [
      totalDecks,
      publicDecks,
      officialDecks,
      infinityDecks,
      coreDecks,
      recentDecks,
      totalLikes,
    ] = await Promise.all([
      prisma.deck.count(),
      prisma.deck.count({ where: { isPublic: true } }),
      prisma.deck.count({ where: { isOfficial: true } }),
      prisma.deck.count({ where: { format: 'INFINITY' } }),
      prisma.deck.count({ where: { format: 'CORE' } }),
      prisma.deck.count({
        where: {
          createdAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
          },
        },
      }),
      prisma.deckLike.count(),
    ]);

    return {
      total: totalDecks,
      public: publicDecks,
      official: officialDecks,
      infinity: infinityDecks,
      core: coreDecks,
      recentlyCreated: recentDecks,
      totalLikes,
    };
  }

  /**
   * Get most liked decks
   */
  static async getMostLikedDecks(limit: number = 10) {
    const decks = await prisma.deck.findMany({
      where: { isPublic: true },
      select: {
        id: true,
        name: true,
        format: true,
        colors: true,
        isOfficial: true,
        user: {
          select: {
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
      orderBy: {
        likes: {
          _count: 'desc',
        },
      },
      take: limit,
    });

    return decks.map(deck => ({
      ...deck,
      authorDisplayName: deck.user.username || deck.user.discordUsername || 'User',
      likesCount: deck._count.likes,
      _count: undefined,
      user: undefined,
    }));
  }
}

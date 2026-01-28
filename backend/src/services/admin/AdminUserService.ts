import { PrismaClient, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

export interface UserListFilters {
  search?: string; // Search in username, email, discordUsername
  role?: 'USER' | 'MODERATOR' | 'ADMIN';
  page?: number;
  limit?: number;
  sortBy?: 'decks' | 'collection' | 'wishlist' | 'tradelist' | 'duels' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

export class AdminUserService {
  /**
   * Get paginated list of users with filters
   */
  static async getAllUsers(filters: UserListFilters = {}) {
    const { search, role, page = 1, limit = 50, sortBy = 'createdAt', sortOrder = 'desc' } = filters;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {};

    if (search) {
      where.OR = [
        { username: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { discordUsername: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (role) {
      where.role = role;
    }

    // Build orderBy clause for Prisma-supported sorting
    let orderBy: any = { createdAt: sortOrder };
    if (sortBy === 'decks') {
      orderBy = { decks: { _count: sortOrder } };
    } else if (sortBy === 'createdAt') {
      orderBy = { createdAt: sortOrder };
    }
    // For collection/wishlist/tradelist/duels, we'll sort in memory after fetching
    const inMemorySortFields = ['collection', 'wishlist', 'tradelist', 'duels'];

    // Get users with counts and team info
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          username: true,
          email: true,
          discordId: true,
          discordUsername: true,
          avatar: true,
          role: true,
          preferredLanguage: true,
          isPublicCollection: true,
          createdAt: true,
          _count: {
            select: {
              decks: true,
            },
          },
          teamMemberships: {
            select: {
              team: {
                select: {
                  name: true,
                },
              },
            },
            take: 1,
          },
        },
        skip: inMemorySortFields.includes(sortBy) ? undefined : skip,
        take: inMemorySortFields.includes(sortBy) ? undefined : limit,
        orderBy,
      }),
      prisma.user.count({ where }),
    ]);

    // Get collection/wishlist/tradelist counts in batch
    const userIds = users.map(u => u.id);
    let collectionCounts: Array<{
      userId: string;
      collectionCount: bigint;
      wishlistCount: bigint;
      tradelistCount: bigint;
    }> = [];

    if (userIds.length > 0) {
      collectionCounts = await prisma.$queryRaw<
        Array<{
          userId: string;
          collectionCount: bigint;
          wishlistCount: bigint;
          tradelistCount: bigint;
        }>
      >`
        SELECT
          "userId",
          COUNT(*) FILTER (WHERE "quantity" > 0 OR "foilQuantity" > 0) as "collectionCount",
          COUNT(*) FILTER (WHERE "wishQuantity" > 0 OR "wishFoilQuantity" > 0) as "wishlistCount",
          COUNT(*) FILTER (WHERE "tradeQuantity" > 0 OR "tradeFoilQuantity" > 0) as "tradelistCount"
        FROM "UserCardCollection"
        WHERE "userId" IN (${Prisma.join(userIds)})
        GROUP BY "userId"
      `;
    }

    // Create a map for quick lookup
    const countsMap = new Map(
      collectionCounts.map(c => [
        c.userId,
        {
          collectionCount: Number(c.collectionCount),
          wishlistCount: Number(c.wishlistCount),
          tradelistCount: Number(c.tradelistCount),
        },
      ])
    );

    // Get duel counts (as host or guest)
    let duelCounts: Array<{ odId: string; duelsCount: bigint }> = [];
    if (userIds.length > 0) {
      duelCounts = await prisma.$queryRaw<Array<{ odId: string; duelsCount: bigint }>>`
        SELECT u.id as "odId", COUNT(DISTINCT dr.id) as "duelsCount"
        FROM "User" u
        LEFT JOIN "DuelRoom" dr ON dr."hostId" = u.id OR dr."guestId" = u.id
        WHERE u.id IN (${Prisma.join(userIds)})
        GROUP BY u.id
      `;
    }

    // Create a map for duel counts
    const duelCountsMap = new Map(
      duelCounts.map(d => [d.odId, Number(d.duelsCount)])
    );

    // Map users with stats and team name
    let mappedUsers = users.map(user => ({
      id: user.id,
      username: user.username,
      email: user.email,
      discordId: user.discordId,
      discordUsername: user.discordUsername,
      avatar: user.avatar,
      role: user.role,
      preferredLanguage: user.preferredLanguage,
      isPublicCollection: user.isPublicCollection,
      createdAt: user.createdAt,
      displayName: user.username || user.discordUsername || 'User',
      stats: {
        decksCount: user._count.decks,
        collectionCount: countsMap.get(user.id)?.collectionCount ?? 0,
        wishlistCount: countsMap.get(user.id)?.wishlistCount ?? 0,
        tradelistCount: countsMap.get(user.id)?.tradelistCount ?? 0,
        duelsCount: duelCountsMap.get(user.id) ?? 0,
      },
      teamName: user.teamMemberships[0]?.team?.name ?? null,
    }));

    // Sort by collection/wishlist/tradelist/duels if needed (in memory)
    if (inMemorySortFields.includes(sortBy)) {
      const sortKey =
        sortBy === 'collection'
          ? 'collectionCount'
          : sortBy === 'wishlist'
            ? 'wishlistCount'
            : sortBy === 'tradelist'
              ? 'tradelistCount'
              : 'duelsCount';
      mappedUsers.sort((a, b) => {
        const diff = a.stats[sortKey] - b.stats[sortKey];
        return sortOrder === 'asc' ? diff : -diff;
      });
      // Apply pagination after sorting
      mappedUsers = mappedUsers.slice(skip, skip + limit);
    }

    return {
      users: mappedUsers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get detailed user information by ID
   */
  static async getUserById(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        decks: {
          select: {
            id: true,
            name: true,
            format: true,
            colors: true,
            isPublic: true,
            isOfficial: true,
            createdAt: true,
            _count: {
              select: {
                likes: true,
              },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        teamMemberships: {
          include: {
            team: {
              select: {
                id: true,
                name: true,
                tag: true,
                tagNumber: true,
              },
            },
          },
        },
        _count: {
          select: {
            decks: true,
            deckLikes: true,
            collection: true,
            teamMemberships: true,
          },
        },
      },
    });

    if (!user) {
      throw new Error('User not found');
    }

    return {
      ...user,
      displayName: user.username || user.discordUsername || 'User',
      stats: {
        decksCount: user._count.decks,
        likesCount: user._count.deckLikes,
        collectionCount: user._count.collection,
        teamsCount: user._count.teamMemberships,
      },
    };
  }

  /**
   * Get global user statistics
   */
  static async getUserStats() {
    const [
      totalUsers,
      totalAdmins,
      totalModerators,
      recentUsers,
      usersWithDecks,
      usersWithTeams,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'ADMIN' } }),
      prisma.user.count({ where: { role: 'MODERATOR' } }),
      prisma.user.count({
        where: {
          createdAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
          },
        },
      }),
      prisma.user.count({
        where: {
          decks: {
            some: {},
          },
        },
      }),
      prisma.user.count({
        where: {
          teamMemberships: {
            some: {},
          },
        },
      }),
    ]);

    return {
      total: totalUsers,
      admins: totalAdmins,
      moderators: totalModerators,
      recentRegistrations: recentUsers,
      usersWithDecks,
      usersWithTeams,
    };
  }

  /**
   * Get recent user activity (registrations over time)
   */
  static async getUserActivity(days: number = 30) {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const users = await prisma.user.findMany({
      where: {
        createdAt: {
          gte: startDate,
        },
      },
      select: {
        createdAt: true,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    // Group by date
    const activityByDate: Record<string, number> = {};
    users.forEach(user => {
      const date = user.createdAt.toISOString().split('T')[0];
      activityByDate[date] = (activityByDate[date] || 0) + 1;
    });

    return Object.entries(activityByDate).map(([date, count]) => ({
      date,
      count,
    }));
  }
}

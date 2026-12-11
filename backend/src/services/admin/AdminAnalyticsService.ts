import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class AdminAnalyticsService {
  /**
   * Get global statistics for admin dashboard
   */
  static async getGlobalStats() {
    const [
      totalUsers,
      totalDecks,
      totalTeams,
      totalTournaments,
      totalLikes,
      usersWithCollection,
      recentUsers,
      recentDecks,
      recentTeams,
      recentTournaments,
      totalDuels,
      recentDuels,
    ] = await Promise.all([
      // User stats
      prisma.user.count(),
      // Deck stats
      prisma.deck.count(),
      // Team stats
      prisma.team.count(),
      // Tournament stats
      prisma.tournament.count(),
      // Total likes
      prisma.deckLike.count(),
      // Users with at least 1 card in collection
      prisma.userCardCollection.groupBy({
        by: ['userId'],
      }).then(groups => groups.length),
      // Recent activity (last 7 days)
      prisma.user.count({
        where: {
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
      }),
      prisma.deck.count({
        where: {
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
      }),
      prisma.team.count({
        where: {
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
      }),
      prisma.tournament.count({
        where: {
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
      }),
      // Duel stats
      prisma.duelRoom.count(),
      prisma.duelRoom.count({
        where: {
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
      }),
    ]);

    return {
      overview: {
        totalUsers,
        totalDecks,
        totalTeams,
        totalTournaments,
        totalLikes,
        usersWithCollection,
        totalDuels,
      },
      recentActivity: {
        newUsersLast7Days: recentUsers,
        newDecksLast7Days: recentDecks,
        newTeamsLast7Days: recentTeams,
        newTournamentsLast7Days: recentTournaments,
        newDuelsLast7Days: recentDuels,
      },
    };
  }

  /**
   * Get user growth over time
   */
  static async getUserGrowth(days: number = 30) {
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
    const growthByDate: Record<string, number> = {};
    users.forEach(user => {
      const date = user.createdAt.toISOString().split('T')[0];
      growthByDate[date] = (growthByDate[date] || 0) + 1;
    });

    return Object.entries(growthByDate).map(([date, count]) => ({
      date,
      count,
    }));
  }

  /**
   * Get deck creation over time
   */
  static async getDeckGrowth(days: number = 30) {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const decks = await prisma.deck.findMany({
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
    const growthByDate: Record<string, number> = {};
    decks.forEach(deck => {
      const date = deck.createdAt.toISOString().split('T')[0];
      growthByDate[date] = (growthByDate[date] || 0) + 1;
    });

    return Object.entries(growthByDate).map(([date, count]) => ({
      date,
      count,
    }));
  }

  /**
   * Get most popular cards (used in decks)
   */
  static async getPopularCards(limit: number = 10) {
    const cards = await prisma.deckCard.groupBy({
      by: ['cardId'],
      where: { deck: { kind: 'DECK' } },
      _count: {
        deckId: true,
      },
      orderBy: {
        _count: {
          deckId: 'desc',
        },
      },
      take: limit,
    });

    // Get card details
    const cardIds = cards.map(c => c.cardId);
    const cardDetails = await prisma.card.findMany({
      where: {
        id: {
          in: cardIds,
        },
      },
      include: {
        translations: {
          where: { language: 'en' },
        },
      },
    });

    // Map cards with their usage count
    return cards.map(card => {
      const details = cardDetails.find(c => c.id === card.cardId);
      const translation = details?.translations[0];

      return {
        cardId: card.cardId,
        name: translation?.name || 'Unknown',
        imageUrl: details?.imageUrl,
        usageCount: card._count.deckId,
        setCode: details?.setCode,
        number: details?.number,
        rarity: details?.rarity,
        colors: details?.colors,
      };
    });
  }

  /**
   * Get format distribution
   */
  static async getFormatDistribution() {
    const [infinityCount, coreCount] = await Promise.all([
      prisma.deck.count({ where: { kind: 'DECK', format: 'INFINITY' } }),
      prisma.deck.count({ where: { kind: 'DECK', format: 'CORE' } }),
    ]);

    return {
      INFINITY: infinityCount,
      CORE: coreCount,
    };
  }

  /**
   * Get color distribution in decks
   */
  static async getColorDistribution() {
    const decks = await prisma.deck.findMany({
      where: { kind: 'DECK' },
      select: {
        colors: true,
      },
    });

    const colorCount: Record<string, number> = {};
    decks.forEach(deck => {
      deck.colors.forEach(color => {
        colorCount[color] = (colorCount[color] || 0) + 1;
      });
    });

    return Object.entries(colorCount)
      .map(([color, count]) => ({ color, count }))
      .sort((a, b) => b.count - a.count);
  }

  /**
   * Get team statistics
   */
  static async getTeamStats() {
    const [totalTeams, totalMembers, averageTeamSize] = await Promise.all([
      prisma.team.count(),
      prisma.teamMember.count(),
      prisma.teamMember.groupBy({
        by: ['teamId'],
        _count: {
          userId: true,
        },
      }).then(teams => {
        if (teams.length === 0) return 0;
        const total = teams.reduce((sum, team) => sum + team._count.userId, 0);
        return Math.round((total / teams.length) * 10) / 10; // Round to 1 decimal
      }),
    ]);

    return {
      totalTeams,
      totalMembers,
      averageTeamSize,
    };
  }

  /**
   * Get monthly growth statistics for users, decks, teams, tournaments, and duels
   */
  static async getMonthlyGrowth(months: number = 6) {
    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth() - months + 1, 1);

    const [users, decks, teams, tournaments, duels] = await Promise.all([
      prisma.user.findMany({
        where: { createdAt: { gte: startDate } },
        select: { createdAt: true },
      }),
      prisma.deck.findMany({
        where: { createdAt: { gte: startDate } },
        select: { createdAt: true },
      }),
      prisma.team.findMany({
        where: { createdAt: { gte: startDate } },
        select: { createdAt: true },
      }),
      prisma.tournament.findMany({
        where: { createdAt: { gte: startDate } },
        select: { createdAt: true },
      }),
      prisma.duelRoom.findMany({
        where: { createdAt: { gte: startDate } },
        select: { createdAt: true },
      }),
    ]);

    // Initialize months
    const monthlyData: Record<string, { month: string; users: number; decks: number; teams: number; tournaments: number; duels: number }> = {};
    for (let i = 0; i < months; i++) {
      const date = new Date(now.getFullYear(), now.getMonth() - months + 1 + i, 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      monthlyData[key] = { month: key, users: 0, decks: 0, teams: 0, tournaments: 0, duels: 0 };
    }

    // Count users per month
    users.forEach(user => {
      const key = `${user.createdAt.getFullYear()}-${String(user.createdAt.getMonth() + 1).padStart(2, '0')}`;
      if (monthlyData[key]) {
        monthlyData[key].users++;
      }
    });

    // Count decks per month
    decks.forEach(deck => {
      const key = `${deck.createdAt.getFullYear()}-${String(deck.createdAt.getMonth() + 1).padStart(2, '0')}`;
      if (monthlyData[key]) {
        monthlyData[key].decks++;
      }
    });

    // Count teams per month
    teams.forEach(team => {
      const key = `${team.createdAt.getFullYear()}-${String(team.createdAt.getMonth() + 1).padStart(2, '0')}`;
      if (monthlyData[key]) {
        monthlyData[key].teams++;
      }
    });

    // Count tournaments per month
    tournaments.forEach(tournament => {
      const key = `${tournament.createdAt.getFullYear()}-${String(tournament.createdAt.getMonth() + 1).padStart(2, '0')}`;
      if (monthlyData[key]) {
        monthlyData[key].tournaments++;
      }
    });

    // Count duels per month
    duels.forEach(duel => {
      const key = `${duel.createdAt.getFullYear()}-${String(duel.createdAt.getMonth() + 1).padStart(2, '0')}`;
      if (monthlyData[key]) {
        monthlyData[key].duels++;
      }
    });

    return Object.values(monthlyData);
  }

  /**
   * Get language distribution among users
   */
  static async getLanguageDistribution() {
    const result = await prisma.user.groupBy({
      by: ['preferredLanguage'],
      _count: { id: true },
    });
    return result.map(r => ({
      language: r.preferredLanguage,
      count: r._count.id,
    }));
  }

  /**
   * Get recent activity log
   */
  static async getRecentActivity(limit: number = 20) {
    const itemsPerType = Math.ceil(limit / 4);

    const [recentUsers, recentDecks, recentTeams, recentTournaments] = await Promise.all([
      prisma.user.findMany({
        take: itemsPerType,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          username: true,
          discordUsername: true,
          createdAt: true,
        },
      }),
      prisma.deck.findMany({
        take: itemsPerType,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          createdAt: true,
          user: {
            select: {
              username: true,
              discordUsername: true,
            },
          },
        },
      }),
      prisma.team.findMany({
        take: itemsPerType,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          tag: true,
          createdAt: true,
        },
      }),
      prisma.tournament.findMany({
        take: itemsPerType,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          createdAt: true,
          creator: {
            select: {
              username: true,
              discordUsername: true,
            },
          },
        },
      }),
    ]);

    // Combine and sort all activities
    const activities: any[] = [
      ...recentUsers.map(user => ({
        type: 'user_created',
        id: user.id,
        description: `New user: ${user.username || user.discordUsername || 'User'}`,
        timestamp: user.createdAt,
      })),
      ...recentDecks.map(deck => ({
        type: 'deck_created',
        id: deck.id,
        description: `New deck: "${deck.name}" by ${deck.user.username || deck.user.discordUsername || 'User'}`,
        timestamp: deck.createdAt,
      })),
      ...recentTeams.map(team => ({
        type: 'team_created',
        id: team.id,
        description: `New team: ${team.name} [${team.tag}]`,
        timestamp: team.createdAt,
      })),
      ...recentTournaments.map(tournament => ({
        type: 'tournament_created',
        id: tournament.id,
        description: `New tournament: "${tournament.name}" by ${tournament.creator.username || tournament.creator.discordUsername || 'User'}`,
        timestamp: tournament.createdAt,
      })),
    ];

    return activities
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit);
  }
}

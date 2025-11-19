import { prisma } from '../../config/database';
import type { DeckPlayMatch } from '@prisma/client';

interface MatchupStats {
  wins: number;
  losses: number;
  draws: number;
  total: number;
  winRate: number;
}

interface SessionStats {
  totalMatches: number;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
  matchupsByColors: Record<string, MatchupStats>;
  matchupsByArchetype: Record<string, MatchupStats>;
  byFormat: {
    BO1: { wins: number; losses: number; draws: number };
    BO3: { wins: number; losses: number; draws: number };
    BO5: { wins: number; losses: number; draws: number };
  };
}

export class DeckPlayStatsService {
  /**
   * Calculate win rate
   */
  private static calculateWinRate(wins: number, total: number): number {
    if (total === 0) return 0;
    return Math.round((wins / total) * 100);
  }

  /**
   * Process matches to extract stats
   */
  private static processMatches(matches: DeckPlayMatch[]): SessionStats {
    const stats: SessionStats = {
      totalMatches: matches.length,
      wins: 0,
      losses: 0,
      draws: 0,
      winRate: 0,
      matchupsByColors: {},
      matchupsByArchetype: {},
      byFormat: {
        BO1: { wins: 0, losses: 0, draws: 0 },
        BO3: { wins: 0, losses: 0, draws: 0 },
        BO5: { wins: 0, losses: 0, draws: 0 },
      },
    };

    for (const match of matches) {
      // Count results
      if (match.result === 'WIN') stats.wins++;
      else if (match.result === 'LOSS') stats.losses++;
      else if (match.result === 'DRAW') stats.draws++;

      // Stats by format
      if (match.format === 'BO1') {
        if (match.result === 'WIN') stats.byFormat.BO1.wins++;
        else if (match.result === 'LOSS') stats.byFormat.BO1.losses++;
        else if (match.result === 'DRAW') stats.byFormat.BO1.draws++;
      } else if (match.format === 'BO3') {
        if (match.result === 'WIN') stats.byFormat.BO3.wins++;
        else if (match.result === 'LOSS') stats.byFormat.BO3.losses++;
        else if (match.result === 'DRAW') stats.byFormat.BO3.draws++;
      } else if (match.format === 'BO5') {
        if (match.result === 'WIN') stats.byFormat.BO5.wins++;
        else if (match.result === 'LOSS') stats.byFormat.BO5.losses++;
        else if (match.result === 'DRAW') stats.byFormat.BO5.draws++;
      }

      // Stats by opponent colors
      // Create a key from sorted colors to group same color combinations
      const colorKey = match.opponentColors.sort().join('/') || 'Unknown';
      if (!stats.matchupsByColors[colorKey]) {
        stats.matchupsByColors[colorKey] = {
          wins: 0,
          losses: 0,
          draws: 0,
          total: 0,
          winRate: 0,
        };
      }
      stats.matchupsByColors[colorKey].total++;
      if (match.result === 'WIN') stats.matchupsByColors[colorKey].wins++;
      else if (match.result === 'LOSS') stats.matchupsByColors[colorKey].losses++;
      else if (match.result === 'DRAW') stats.matchupsByColors[colorKey].draws++;

      // Stats by opponent archetypes
      for (const archetype of match.opponentArchetypes) {
        if (!stats.matchupsByArchetype[archetype]) {
          stats.matchupsByArchetype[archetype] = {
            wins: 0,
            losses: 0,
            draws: 0,
            total: 0,
            winRate: 0,
          };
        }
        stats.matchupsByArchetype[archetype].total++;
        if (match.result === 'WIN') stats.matchupsByArchetype[archetype].wins++;
        else if (match.result === 'LOSS') stats.matchupsByArchetype[archetype].losses++;
        else if (match.result === 'DRAW') stats.matchupsByArchetype[archetype].draws++;
      }
    }

    // Calculate win rates
    stats.winRate = this.calculateWinRate(stats.wins, stats.totalMatches);

    for (const colorKey of Object.keys(stats.matchupsByColors)) {
      const matchup = stats.matchupsByColors[colorKey];
      matchup.winRate = this.calculateWinRate(matchup.wins, matchup.total);
    }

    for (const archetype of Object.keys(stats.matchupsByArchetype)) {
      const matchup = stats.matchupsByArchetype[archetype];
      matchup.winRate = this.calculateWinRate(matchup.wins, matchup.total);
    }

    return stats;
  }

  /**
   * Get stats for a specific session
   */
  static async getSessionStats(
    sessionId: string,
    userId: string
  ): Promise<SessionStats> {
    // Verify ownership
    const session = await prisma.deckPlaySession.findUnique({
      where: { id: sessionId },
      include: {
        deck: {
          select: { userId: true },
        },
        matches: true,
      },
    });

    if (!session) {
      throw new Error('Session not found');
    }

    if (session.deck.userId !== userId) {
      throw new Error('You do not own this session');
    }

    return this.processMatches(session.matches);
  }

  /**
   * Get global stats across multiple sessions
   */
  static async getGlobalStats(
    deckId: string,
    userId: string,
    sessionIds?: string[]
  ): Promise<SessionStats> {
    // Verify deck ownership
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

    // Build query
    const where: any = { sessionId: {} };
    if (sessionIds && sessionIds.length > 0) {
      where.sessionId.in = sessionIds;
    } else {
      // Get all sessions for this deck
      const sessions = await prisma.deckPlaySession.findMany({
        where: { deckId },
        select: { id: true },
      });
      where.sessionId.in = sessions.map((s) => s.id);
    }

    // Get all matches
    const matches = await prisma.deckPlayMatch.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return this.processMatches(matches);
  }
}

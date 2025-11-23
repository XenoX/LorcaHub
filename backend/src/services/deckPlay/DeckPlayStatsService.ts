import { prisma } from '../../config/database';
import type { DeckPlayGameResult } from '@prisma/client';
import { DeckPlayGameService } from './DeckPlayGameService';

interface MatchupStats {
  // Match stats
  wins: number;
  losses: number;
  draws: number;
  total: number;
  winRate: number;
  // Game stats
  gameWins: number;
  gameLosses: number;
  gameDraws: number;
  totalGames: number;
  gameWinRate: number;
  // Turn order stats for games
  wentFirstWins: number;
  wentFirstLosses: number;
  wentFirstTotal: number;
  wentFirstWinRate: number;
  wentSecondWins: number;
  wentSecondLosses: number;
  wentSecondTotal: number;
  wentSecondWinRate: number;
}

interface TurnOrderStats {
  wins: number;
  losses: number;
  draws: number;
  total: number;
  winRate: number;
}

interface SessionStats {
  // Match stats
  totalMatches: number;
  matchWins: number;
  matchLosses: number;
  matchDraws: number;
  matchWinRate: number;
  // Game stats
  totalGames: number;
  gameWins: number;
  gameLosses: number;
  gameDraws: number;
  gameWinRate: number;
  // Matchups
  matchupsByColors: Record<string, MatchupStats>;
  matchupsByArchetype: Record<string, MatchupStats>;
  byFormat: {
    BO1: {
      wins: number;
      losses: number;
      draws: number;
      wentFirstWins: number;
      wentFirstLosses: number;
      wentFirstTotal: number;
      wentFirstWinRate: number;
      wentSecondWins: number;
      wentSecondLosses: number;
      wentSecondTotal: number;
      wentSecondWinRate: number;
    };
    BO3: {
      wins: number;
      losses: number;
      draws: number;
      wentFirstWins: number;
      wentFirstLosses: number;
      wentFirstTotal: number;
      wentFirstWinRate: number;
      wentSecondWins: number;
      wentSecondLosses: number;
      wentSecondTotal: number;
      wentSecondWinRate: number;
    };
    BO5: {
      wins: number;
      losses: number;
      draws: number;
      wentFirstWins: number;
      wentFirstLosses: number;
      wentFirstTotal: number;
      wentFirstWinRate: number;
      wentSecondWins: number;
      wentSecondLosses: number;
      wentSecondTotal: number;
      wentSecondWinRate: number;
    };
  };
  // Turn order stats
  byTurnOrder: {
    first: TurnOrderStats;
    second: TurnOrderStats;
  };
}

interface MatchWithGames {
  id: string;
  format: string;
  opponentColors: string[];
  opponentArchetypes: string[];
  games: Array<{
    result: DeckPlayGameResult;
    wentFirst: boolean | null;
  }>;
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
  private static processMatches(matches: MatchWithGames[]): SessionStats {
    const stats: SessionStats = {
      totalMatches: matches.length,
      matchWins: 0,
      matchLosses: 0,
      matchDraws: 0,
      matchWinRate: 0,
      totalGames: 0,
      gameWins: 0,
      gameLosses: 0,
      gameDraws: 0,
      gameWinRate: 0,
      matchupsByColors: {},
      matchupsByArchetype: {},
      byFormat: {
        BO1: {
          wins: 0, losses: 0, draws: 0,
          wentFirstWins: 0, wentFirstLosses: 0, wentFirstTotal: 0, wentFirstWinRate: 0,
          wentSecondWins: 0, wentSecondLosses: 0, wentSecondTotal: 0, wentSecondWinRate: 0,
        },
        BO3: {
          wins: 0, losses: 0, draws: 0,
          wentFirstWins: 0, wentFirstLosses: 0, wentFirstTotal: 0, wentFirstWinRate: 0,
          wentSecondWins: 0, wentSecondLosses: 0, wentSecondTotal: 0, wentSecondWinRate: 0,
        },
        BO5: {
          wins: 0, losses: 0, draws: 0,
          wentFirstWins: 0, wentFirstLosses: 0, wentFirstTotal: 0, wentFirstWinRate: 0,
          wentSecondWins: 0, wentSecondLosses: 0, wentSecondTotal: 0, wentSecondWinRate: 0,
        },
      },
      byTurnOrder: {
        first: { wins: 0, losses: 0, draws: 0, total: 0, winRate: 0 },
        second: { wins: 0, losses: 0, draws: 0, total: 0, winRate: 0 },
      },
    };

    for (const match of matches) {
      // Calculate match result from games
      const { result: matchResult } = DeckPlayGameService.calculateMatchResult(match.games);

      // Count game results
      for (const game of match.games) {
        stats.totalGames++;
        if (game.result === 'WIN') stats.gameWins++;
        else if (game.result === 'LOSS') stats.gameLosses++;
        else if (game.result === 'DRAW') stats.gameDraws++;

        // Track turn order stats
        if (game.wentFirst === true) {
          stats.byTurnOrder.first.total++;
          if (game.result === 'WIN') stats.byTurnOrder.first.wins++;
          else if (game.result === 'LOSS') stats.byTurnOrder.first.losses++;
          else if (game.result === 'DRAW') stats.byTurnOrder.first.draws++;
        } else if (game.wentFirst === false) {
          stats.byTurnOrder.second.total++;
          if (game.result === 'WIN') stats.byTurnOrder.second.wins++;
          else if (game.result === 'LOSS') stats.byTurnOrder.second.losses++;
          else if (game.result === 'DRAW') stats.byTurnOrder.second.draws++;
        }
      }

      // Count match results (only if match has games)
      if (matchResult) {
        if (matchResult === 'WIN') stats.matchWins++;
        else if (matchResult === 'LOSS') stats.matchLosses++;
        else if (matchResult === 'DRAW') stats.matchDraws++;

        // Stats by format
        // Get first game's wentFirst status
        const firstGame = match.games.length > 0 ? match.games[0] : null;
        const wentFirstInMatch = firstGame?.wentFirst;

        if (match.format === 'BO1') {
          if (matchResult === 'WIN') stats.byFormat.BO1.wins++;
          else if (matchResult === 'LOSS') stats.byFormat.BO1.losses++;
          else if (matchResult === 'DRAW') stats.byFormat.BO1.draws++;
          // Track turn order for first game
          if (wentFirstInMatch === true) {
            stats.byFormat.BO1.wentFirstTotal++;
            if (matchResult === 'WIN') stats.byFormat.BO1.wentFirstWins++;
            else if (matchResult === 'LOSS') stats.byFormat.BO1.wentFirstLosses++;
          } else if (wentFirstInMatch === false) {
            stats.byFormat.BO1.wentSecondTotal++;
            if (matchResult === 'WIN') stats.byFormat.BO1.wentSecondWins++;
            else if (matchResult === 'LOSS') stats.byFormat.BO1.wentSecondLosses++;
          }
        } else if (match.format === 'BO3') {
          if (matchResult === 'WIN') stats.byFormat.BO3.wins++;
          else if (matchResult === 'LOSS') stats.byFormat.BO3.losses++;
          else if (matchResult === 'DRAW') stats.byFormat.BO3.draws++;
          // Track turn order for first game
          if (wentFirstInMatch === true) {
            stats.byFormat.BO3.wentFirstTotal++;
            if (matchResult === 'WIN') stats.byFormat.BO3.wentFirstWins++;
            else if (matchResult === 'LOSS') stats.byFormat.BO3.wentFirstLosses++;
          } else if (wentFirstInMatch === false) {
            stats.byFormat.BO3.wentSecondTotal++;
            if (matchResult === 'WIN') stats.byFormat.BO3.wentSecondWins++;
            else if (matchResult === 'LOSS') stats.byFormat.BO3.wentSecondLosses++;
          }
        } else if (match.format === 'BO5') {
          if (matchResult === 'WIN') stats.byFormat.BO5.wins++;
          else if (matchResult === 'LOSS') stats.byFormat.BO5.losses++;
          else if (matchResult === 'DRAW') stats.byFormat.BO5.draws++;
          // Track turn order for first game
          if (wentFirstInMatch === true) {
            stats.byFormat.BO5.wentFirstTotal++;
            if (matchResult === 'WIN') stats.byFormat.BO5.wentFirstWins++;
            else if (matchResult === 'LOSS') stats.byFormat.BO5.wentFirstLosses++;
          } else if (wentFirstInMatch === false) {
            stats.byFormat.BO5.wentSecondTotal++;
            if (matchResult === 'WIN') stats.byFormat.BO5.wentSecondWins++;
            else if (matchResult === 'LOSS') stats.byFormat.BO5.wentSecondLosses++;
          }
        }

        // Stats by opponent colors
        const colorKey = match.opponentColors.sort().join('/') || 'Unknown';
        if (!stats.matchupsByColors[colorKey]) {
          stats.matchupsByColors[colorKey] = {
            wins: 0,
            losses: 0,
            draws: 0,
            total: 0,
            winRate: 0,
            gameWins: 0,
            gameLosses: 0,
            gameDraws: 0,
            totalGames: 0,
            gameWinRate: 0,
            wentFirstWins: 0,
            wentFirstLosses: 0,
            wentFirstTotal: 0,
            wentFirstWinRate: 0,
            wentSecondWins: 0,
            wentSecondLosses: 0,
            wentSecondTotal: 0,
            wentSecondWinRate: 0,
          };
        }
        stats.matchupsByColors[colorKey].total++;
        if (matchResult === 'WIN') stats.matchupsByColors[colorKey].wins++;
        else if (matchResult === 'LOSS') stats.matchupsByColors[colorKey].losses++;
        else if (matchResult === 'DRAW') stats.matchupsByColors[colorKey].draws++;

        // Count games for this matchup
        for (const game of match.games) {
          stats.matchupsByColors[colorKey].totalGames++;
          if (game.result === 'WIN') stats.matchupsByColors[colorKey].gameWins++;
          else if (game.result === 'LOSS') stats.matchupsByColors[colorKey].gameLosses++;
          else if (game.result === 'DRAW') stats.matchupsByColors[colorKey].gameDraws++;

          // Track went first stats
          if (game.wentFirst === true) {
            stats.matchupsByColors[colorKey].wentFirstTotal++;
            if (game.result === 'WIN') stats.matchupsByColors[colorKey].wentFirstWins++;
            else if (game.result === 'LOSS') stats.matchupsByColors[colorKey].wentFirstLosses++;
          } else if (game.wentFirst === false) {
            stats.matchupsByColors[colorKey].wentSecondTotal++;
            if (game.result === 'WIN') stats.matchupsByColors[colorKey].wentSecondWins++;
            else if (game.result === 'LOSS') stats.matchupsByColors[colorKey].wentSecondLosses++;
          }
        }

        // Stats by opponent archetypes
        for (const archetype of match.opponentArchetypes) {
          if (!stats.matchupsByArchetype[archetype]) {
            stats.matchupsByArchetype[archetype] = {
              wins: 0,
              losses: 0,
              draws: 0,
              total: 0,
              winRate: 0,
              gameWins: 0,
              gameLosses: 0,
              gameDraws: 0,
              totalGames: 0,
              gameWinRate: 0,
              wentFirstWins: 0,
              wentFirstLosses: 0,
              wentFirstTotal: 0,
              wentFirstWinRate: 0,
              wentSecondWins: 0,
              wentSecondLosses: 0,
              wentSecondTotal: 0,
              wentSecondWinRate: 0,
            };
          }
          stats.matchupsByArchetype[archetype].total++;
          if (matchResult === 'WIN') stats.matchupsByArchetype[archetype].wins++;
          else if (matchResult === 'LOSS') stats.matchupsByArchetype[archetype].losses++;
          else if (matchResult === 'DRAW') stats.matchupsByArchetype[archetype].draws++;

          // Count games for this archetype matchup
          for (const game of match.games) {
            stats.matchupsByArchetype[archetype].totalGames++;
            if (game.result === 'WIN') stats.matchupsByArchetype[archetype].gameWins++;
            else if (game.result === 'LOSS') stats.matchupsByArchetype[archetype].gameLosses++;
            else if (game.result === 'DRAW') stats.matchupsByArchetype[archetype].gameDraws++;

            // Track went first stats
            if (game.wentFirst === true) {
              stats.matchupsByArchetype[archetype].wentFirstTotal++;
              if (game.result === 'WIN') stats.matchupsByArchetype[archetype].wentFirstWins++;
              else if (game.result === 'LOSS') stats.matchupsByArchetype[archetype].wentFirstLosses++;
            } else if (game.wentFirst === false) {
              stats.matchupsByArchetype[archetype].wentSecondTotal++;
              if (game.result === 'WIN') stats.matchupsByArchetype[archetype].wentSecondWins++;
              else if (game.result === 'LOSS') stats.matchupsByArchetype[archetype].wentSecondLosses++;
            }
          }
        }
      }
    }

    // Calculate win rates
    const completedMatches = stats.matchWins + stats.matchLosses + stats.matchDraws;
    stats.matchWinRate = this.calculateWinRate(stats.matchWins, completedMatches);
    stats.gameWinRate = this.calculateWinRate(stats.gameWins, stats.totalGames);

    // Calculate turn order win rates
    stats.byTurnOrder.first.winRate = this.calculateWinRate(
      stats.byTurnOrder.first.wins,
      stats.byTurnOrder.first.total
    );
    stats.byTurnOrder.second.winRate = this.calculateWinRate(
      stats.byTurnOrder.second.wins,
      stats.byTurnOrder.second.total
    );

    // Calculate format turn order win rates
    stats.byFormat.BO1.wentFirstWinRate = this.calculateWinRate(stats.byFormat.BO1.wentFirstWins, stats.byFormat.BO1.wentFirstTotal);
    stats.byFormat.BO1.wentSecondWinRate = this.calculateWinRate(stats.byFormat.BO1.wentSecondWins, stats.byFormat.BO1.wentSecondTotal);
    stats.byFormat.BO3.wentFirstWinRate = this.calculateWinRate(stats.byFormat.BO3.wentFirstWins, stats.byFormat.BO3.wentFirstTotal);
    stats.byFormat.BO3.wentSecondWinRate = this.calculateWinRate(stats.byFormat.BO3.wentSecondWins, stats.byFormat.BO3.wentSecondTotal);
    stats.byFormat.BO5.wentFirstWinRate = this.calculateWinRate(stats.byFormat.BO5.wentFirstWins, stats.byFormat.BO5.wentFirstTotal);
    stats.byFormat.BO5.wentSecondWinRate = this.calculateWinRate(stats.byFormat.BO5.wentSecondWins, stats.byFormat.BO5.wentSecondTotal);

    for (const colorKey of Object.keys(stats.matchupsByColors)) {
      const matchup = stats.matchupsByColors[colorKey];
      matchup.winRate = this.calculateWinRate(matchup.wins, matchup.total);
      matchup.gameWinRate = this.calculateWinRate(matchup.gameWins, matchup.totalGames);
      matchup.wentFirstWinRate = this.calculateWinRate(matchup.wentFirstWins, matchup.wentFirstTotal);
      matchup.wentSecondWinRate = this.calculateWinRate(matchup.wentSecondWins, matchup.wentSecondTotal);
    }

    for (const archetype of Object.keys(stats.matchupsByArchetype)) {
      const matchup = stats.matchupsByArchetype[archetype];
      matchup.winRate = this.calculateWinRate(matchup.wins, matchup.total);
      matchup.gameWinRate = this.calculateWinRate(matchup.gameWins, matchup.totalGames);
      matchup.wentFirstWinRate = this.calculateWinRate(matchup.wentFirstWins, matchup.wentFirstTotal);
      matchup.wentSecondWinRate = this.calculateWinRate(matchup.wentSecondWins, matchup.wentSecondTotal);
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
    // Verify ownership or team membership
    const session = await prisma.deckPlaySession.findUnique({
      where: { id: sessionId },
      include: {
        deck: {
          select: { userId: true, sharedWithTeam: true },
        },
        matches: {
          include: {
            games: true,
          },
        },
      },
    });

    if (!session) {
      throw new Error('Session not found');
    }

    // Check if user is owner or team member with access
    if (session.deck.userId !== userId) {
      if (session.deck.sharedWithTeam) {
        const sharedTeam = await prisma.teamMember.findFirst({
          where: {
            userId,
            team: {
              members: {
                some: {
                  userId: session.deck.userId,
                },
              },
            },
          },
        });

        if (!sharedTeam) {
          throw new Error('You do not have access to this session');
        }
      } else {
        throw new Error('You do not have access to this session');
      }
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
    // Verify deck ownership or team membership
    const deck = await prisma.deck.findUnique({
      where: { id: deckId },
      select: { userId: true, sharedWithTeam: true },
    });

    if (!deck) {
      throw new Error('Deck not found');
    }

    // Check if user is owner or team member with access
    if (deck.userId !== userId) {
      if (deck.sharedWithTeam) {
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

        if (!sharedTeam) {
          throw new Error('You do not have access to this deck');
        }
      } else {
        throw new Error('You do not have access to this deck');
      }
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

    // Get all matches with games
    const matches = await prisma.deckPlayMatch.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        games: true,
      },
    });

    return this.processMatches(matches);
  }

  /**
   * Get stats for a session by share token (public access)
   */
  static async getSessionStatsByShareToken(
    sessionId: string,
    shareToken: string
  ): Promise<SessionStats> {
    // Find deck by share token
    const deck = await prisma.deck.findUnique({
      where: { sessionsShareToken: shareToken },
      select: { id: true },
    });

    if (!deck) {
      throw new Error('Invalid share token');
    }

    const session = await prisma.deckPlaySession.findUnique({
      where: { id: sessionId },
      include: {
        matches: {
          include: {
            games: true,
          },
        },
      },
    });

    if (!session) {
      throw new Error('Session not found');
    }

    // Verify session belongs to the deck
    if (session.deckId !== deck.id) {
      throw new Error('Session does not belong to this deck');
    }

    return this.processMatches(session.matches);
  }

  /**
   * Get global stats by share token (public access)
   */
  static async getGlobalStatsByShareToken(shareToken: string): Promise<SessionStats> {
    // Find deck by share token
    const deck = await prisma.deck.findUnique({
      where: { sessionsShareToken: shareToken },
      select: { id: true },
    });

    if (!deck) {
      throw new Error('Invalid share token');
    }

    // Get all sessions for this deck
    const sessions = await prisma.deckPlaySession.findMany({
      where: { deckId: deck.id },
      select: { id: true },
    });

    // Get all matches with games
    const matches = await prisma.deckPlayMatch.findMany({
      where: {
        sessionId: {
          in: sessions.map((s) => s.id),
        },
      },
      orderBy: { createdAt: 'desc' },
      include: {
        games: true,
      },
    });

    return this.processMatches(matches);
  }
}

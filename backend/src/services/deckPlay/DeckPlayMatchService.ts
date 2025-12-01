import { prisma } from '../../config/database';
import type { DeckPlayMatch, DeckPlayGameResult, MatchFormat } from '@prisma/client';
import { DeckPlayGameService } from './DeckPlayGameService';
import { DeckPlaySessionService } from './DeckPlaySessionService';

export interface MatchWithGames extends DeckPlayMatch {
  games: Array<{
    id: string;
    gameNumber: number;
    result: DeckPlayGameResult;
    notes: string | null;
    createdAt: Date;
  }>;
}

export class DeckPlayMatchService {
  /**
   * Verify session access (owner or team member if shared)
   */
  private static async verifySessionAccess(
    sessionId: string,
    userId: string
  ): Promise<void> {
    const session = await prisma.deckPlaySession.findUnique({
      where: { id: sessionId },
      select: { deckId: true },
    });

    if (!session) {
      throw new Error('Session not found');
    }

    const hasAccess = await DeckPlaySessionService.hasWriteAccess(session.deckId, userId);

    if (!hasAccess) {
      throw new Error('You do not have access to this session');
    }
  }

  /**
   * Create a new match (optionally with games)
   */
  static async createMatch(
    sessionId: string,
    userId: string,
    data: {
      opponentName?: string;
      opponentColors: string[];
      opponentArchetypes: string[];
      format: MatchFormat;
      games?: Array<{
        result: DeckPlayGameResult;
        wentFirst?: boolean;
        notes?: string;
      }>;
    }
  ): Promise<MatchWithGames> {
    // Verify access
    await this.verifySessionAccess(sessionId, userId);

    // Validate games count
    if (data.games && data.games.length > 0) {
      const maxGames = DeckPlayGameService.getMaxGames(data.format);
      if (data.games.length > maxGames) {
        throw new Error(`Too many games for ${data.format} (max: ${maxGames})`);
      }
    }

    // Create match with games in transaction
    const match = await prisma.deckPlayMatch.create({
      data: {
        sessionId,
        opponentName: data.opponentName,
        opponentColors: data.opponentColors,
        opponentArchetypes: data.opponentArchetypes,
        format: data.format,
        games: data.games && data.games.length > 0 ? {
          create: data.games.map((game, index) => ({
            gameNumber: index + 1,
            result: game.result,
            wentFirst: game.wentFirst,
            notes: game.notes,
          })),
        } : undefined,
      },
      include: {
        games: {
          orderBy: { gameNumber: 'asc' },
        },
      },
    });

    return match;
  }

  /**
   * Get all matches for a session
   */
  static async getMatches(
    sessionId: string,
    userId: string
  ): Promise<MatchWithGames[]> {
    // Verify access
    await this.verifySessionAccess(sessionId, userId);

    const matches = await prisma.deckPlayMatch.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'desc' },
      include: {
        games: {
          orderBy: { gameNumber: 'asc' },
        },
      },
    });

    return matches;
  }

  /**
   * Get a single match by ID
   */
  static async getMatch(matchId: string, userId: string): Promise<MatchWithGames> {
    const match = await prisma.deckPlayMatch.findUnique({
      where: { id: matchId },
      include: {
        session: {
          select: { deckId: true },
        },
        games: {
          orderBy: { gameNumber: 'asc' },
        },
      },
    });

    if (!match) {
      throw new Error('Match not found');
    }

    const hasAccess = await DeckPlaySessionService.hasWriteAccess(match.session.deckId, userId);

    if (!hasAccess) {
      throw new Error('You do not have access to this match');
    }

    return match;
  }

  /**
   * Update a match
   */
  static async updateMatch(
    matchId: string,
    userId: string,
    data: {
      opponentName?: string;
      opponentColors?: string[];
      opponentArchetypes?: string[];
      format?: MatchFormat;
    }
  ): Promise<MatchWithGames> {
    // Verify ownership
    await this.getMatch(matchId, userId);

    const match = await prisma.deckPlayMatch.update({
      where: { id: matchId },
      data: {
        opponentName: data.opponentName,
        opponentColors: data.opponentColors,
        opponentArchetypes: data.opponentArchetypes,
        format: data.format,
      },
      include: {
        games: {
          orderBy: { gameNumber: 'asc' },
        },
      },
    });

    return match;
  }

  /**
   * Delete a match
   */
  static async deleteMatch(matchId: string, userId: string): Promise<void> {
    // Verify ownership
    await this.getMatch(matchId, userId);

    await prisma.deckPlayMatch.delete({
      where: { id: matchId },
    });
  }
}

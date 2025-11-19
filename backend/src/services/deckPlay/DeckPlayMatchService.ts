import { prisma } from '../../config/database';
import type { DeckPlayMatch, DeckPlayMatchResult, MatchFormat } from '@prisma/client';

export class DeckPlayMatchService {
  /**
   * Verify session ownership
   */
  private static async verifySessionOwnership(
    sessionId: string,
    userId: string
  ): Promise<void> {
    const session = await prisma.deckPlaySession.findUnique({
      where: { id: sessionId },
      include: {
        deck: {
          select: { userId: true },
        },
      },
    });

    if (!session) {
      throw new Error('Session not found');
    }

    if (session.deck.userId !== userId) {
      throw new Error('You do not own this session');
    }
  }

  /**
   * Create a new match
   */
  static async createMatch(
    sessionId: string,
    userId: string,
    data: {
      opponentName?: string;
      opponentColors: string[];
      opponentArchetypes: string[];
      result: DeckPlayMatchResult;
      format: MatchFormat;
      score?: string;
      notes?: string;
    }
  ): Promise<DeckPlayMatch> {
    // Verify ownership
    await this.verifySessionOwnership(sessionId, userId);

    const match = await prisma.deckPlayMatch.create({
      data: {
        sessionId,
        opponentName: data.opponentName,
        opponentColors: data.opponentColors,
        opponentArchetypes: data.opponentArchetypes,
        result: data.result,
        format: data.format,
        score: data.score,
        notes: data.notes,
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
  ): Promise<DeckPlayMatch[]> {
    // Verify ownership
    await this.verifySessionOwnership(sessionId, userId);

    const matches = await prisma.deckPlayMatch.findMany({
      where: { sessionId },
      orderBy: { createdAt: 'desc' },
    });

    return matches;
  }

  /**
   * Get a single match by ID
   */
  static async getMatch(matchId: string, userId: string): Promise<DeckPlayMatch> {
    const match = await prisma.deckPlayMatch.findUnique({
      where: { id: matchId },
      include: {
        session: {
          include: {
            deck: {
              select: { userId: true },
            },
          },
        },
      },
    });

    if (!match) {
      throw new Error('Match not found');
    }

    if (match.session.deck.userId !== userId) {
      throw new Error('You do not own this match');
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
      result?: DeckPlayMatchResult;
      format?: MatchFormat;
      score?: string;
      notes?: string;
    }
  ): Promise<DeckPlayMatch> {
    // Verify ownership
    await this.getMatch(matchId, userId);

    const match = await prisma.deckPlayMatch.update({
      where: { id: matchId },
      data: {
        opponentName: data.opponentName,
        opponentColors: data.opponentColors,
        opponentArchetypes: data.opponentArchetypes,
        result: data.result,
        format: data.format,
        score: data.score,
        notes: data.notes,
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

import { prisma } from '../../config/database';
import type { DeckPlayGame, DeckPlayGameResult } from '@prisma/client';
import { DeckPlaySessionService } from './DeckPlaySessionService';

export class DeckPlayGameService {
  /**
   * Verify match access (owner or team member if shared)
   */
  private static async verifyMatchAccess(
    matchId: string,
    userId: string
  ): Promise<void> {
    const match = await prisma.deckPlayMatch.findUnique({
      where: { id: matchId },
      include: {
        session: {
          select: { deckId: true },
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
  }

  /**
   * Get max games allowed for a format
   */
  static getMaxGames(format: string): number {
    switch (format) {
      case 'BO1':
        return 1;
      case 'BO3':
        return 3;
      case 'BO5':
        return 5;
      default:
        return 1;
    }
  }

  /**
   * Create a new game
   */
  static async createGame(
    matchId: string,
    userId: string,
    data: {
      result: DeckPlayGameResult;
      wentFirst?: boolean;
      notes?: string;
    }
  ): Promise<DeckPlayGame> {
    // Verify access
    await this.verifyMatchAccess(matchId, userId);

    // Get existing games count and match format
    const match = await prisma.deckPlayMatch.findUnique({
      where: { id: matchId },
      include: {
        games: {
          orderBy: { gameNumber: 'desc' },
          take: 1,
        },
      },
    });

    if (!match) {
      throw new Error('Match not found');
    }

    // Check if max games reached
    const maxGames = this.getMaxGames(match.format);
    const gamesCount = await prisma.deckPlayGame.count({
      where: { matchId },
    });

    if (gamesCount >= maxGames) {
      throw new Error(`Maximum games (${maxGames}) reached for ${match.format}`);
    }

    // Get next game number
    const lastGameNumber = match.games[0]?.gameNumber || 0;
    const gameNumber = lastGameNumber + 1;

    const game = await prisma.deckPlayGame.create({
      data: {
        matchId,
        gameNumber,
        result: data.result,
        wentFirst: data.wentFirst,
        notes: data.notes,
      },
    });

    return game;
  }

  /**
   * Create multiple games at once
   */
  static async createGames(
    matchId: string,
    userId: string,
    games: Array<{
      result: DeckPlayGameResult;
      wentFirst?: boolean;
      notes?: string;
    }>
  ): Promise<DeckPlayGame[]> {
    // Verify access
    await this.verifyMatchAccess(matchId, userId);

    // Get match format
    const match = await prisma.deckPlayMatch.findUnique({
      where: { id: matchId },
    });

    if (!match) {
      throw new Error('Match not found');
    }

    // Check if games count is valid
    const maxGames = this.getMaxGames(match.format);
    if (games.length > maxGames) {
      throw new Error(`Too many games for ${match.format} (max: ${maxGames})`);
    }

    // Create games with transaction
    const createdGames = await prisma.$transaction(
      games.map((game, index) =>
        prisma.deckPlayGame.create({
          data: {
            matchId,
            gameNumber: index + 1,
            result: game.result,
            wentFirst: game.wentFirst,
            notes: game.notes,
          },
        })
      )
    );

    return createdGames;
  }

  /**
   * Get a single game by ID
   */
  static async getGame(gameId: string, userId: string): Promise<DeckPlayGame> {
    const game = await prisma.deckPlayGame.findUnique({
      where: { id: gameId },
      include: {
        match: {
          include: {
            session: {
              select: { deckId: true },
            },
          },
        },
      },
    });

    if (!game) {
      throw new Error('Game not found');
    }

    const hasAccess = await DeckPlaySessionService.hasWriteAccess(game.match.session.deckId, userId);

    if (!hasAccess) {
      throw new Error('You do not have access to this game');
    }

    return game;
  }

  /**
   * Update a game
   */
  static async updateGame(
    gameId: string,
    userId: string,
    data: {
      result?: DeckPlayGameResult;
      wentFirst?: boolean | null;
      notes?: string;
    }
  ): Promise<DeckPlayGame> {
    // Verify ownership
    await this.getGame(gameId, userId);

    const game = await prisma.deckPlayGame.update({
      where: { id: gameId },
      data: {
        result: data.result,
        wentFirst: data.wentFirst,
        notes: data.notes,
      },
    });

    return game;
  }

  /**
   * Delete a game
   */
  static async deleteGame(gameId: string, userId: string): Promise<void> {
    // Verify ownership
    await this.getGame(gameId, userId);

    await prisma.deckPlayGame.delete({
      where: { id: gameId },
    });
  }

  /**
   * Calculate match result based on games
   */
  static calculateMatchResult(
    games: Array<{ result: DeckPlayGameResult }>
  ): { result: 'WIN' | 'LOSS' | 'DRAW' | null; score: string } {
    if (games.length === 0) {
      return { result: null, score: '0-0' };
    }

    let wins = 0;
    let losses = 0;
    let draws = 0;

    for (const game of games) {
      if (game.result === 'WIN') wins++;
      else if (game.result === 'LOSS') losses++;
      else draws++;
    }

    let result: 'WIN' | 'LOSS' | 'DRAW' | null = null;

    if (wins > losses) {
      result = 'WIN';
    } else if (losses > wins) {
      result = 'LOSS';
    } else if (wins === losses && games.length > 0) {
      result = 'DRAW';
    }

    return {
      result,
      score: `${wins}-${losses}${draws > 0 ? `-${draws}` : ''}`,
    };
  }
}

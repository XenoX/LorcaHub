import { describe, it, expect } from 'vitest';
import { calculateStatsFromMatches } from './sessionStatsCalculator';
import { DeckPlayGameResult, MatchFormat } from '@/types/deckPlay.types';
import type { DeckPlayMatch, DeckPlayGame } from '@/types/deckPlay.types';

function createGame(overrides: Partial<DeckPlayGame> = {}): DeckPlayGame {
  return {
    id: 'game-1',
    matchId: 'match-1',
    gameNumber: 1,
    result: DeckPlayGameResult.WIN,
    wentFirst: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

function createMatch(overrides: Partial<DeckPlayMatch> = {}): DeckPlayMatch {
  return {
    id: 'match-1',
    sessionId: 'session-1',
    opponentColors: ['Amber', 'Steel'],
    opponentArchetypes: [],
    format: MatchFormat.BO1,
    games: [createGame()],
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

describe('calculateStatsFromMatches', () => {
  it('should return zeroed stats for empty matches', () => {
    const stats = calculateStatsFromMatches([]);
    expect(stats.totalMatches).toBe(0);
    expect(stats.matchWins).toBe(0);
    expect(stats.matchWinRate).toBe(0);
    expect(stats.totalGames).toBe(0);
    expect(stats.gameWinRate).toBe(0);
  });

  it('should skip matches with no games', () => {
    const stats = calculateStatsFromMatches([
      createMatch({ games: [] }),
    ]);
    expect(stats.totalMatches).toBe(0);
  });

  describe('match results', () => {
    it('should count wins correctly', () => {
      const stats = calculateStatsFromMatches([
        createMatch({ games: [createGame({ result: DeckPlayGameResult.WIN })] }),
        createMatch({ id: 'm2', games: [createGame({ result: DeckPlayGameResult.WIN })] }),
      ]);
      expect(stats.totalMatches).toBe(2);
      expect(stats.matchWins).toBe(2);
      expect(stats.matchLosses).toBe(0);
      expect(stats.matchWinRate).toBe(100);
    });

    it('should count losses correctly', () => {
      const stats = calculateStatsFromMatches([
        createMatch({ games: [createGame({ result: DeckPlayGameResult.LOSS })] }),
      ]);
      expect(stats.matchWins).toBe(0);
      expect(stats.matchLosses).toBe(1);
      expect(stats.matchWinRate).toBe(0);
    });

    it('should count draws correctly', () => {
      const stats = calculateStatsFromMatches([
        createMatch({
          games: [
            createGame({ result: DeckPlayGameResult.WIN, gameNumber: 1 }),
            createGame({ result: DeckPlayGameResult.LOSS, gameNumber: 2 }),
          ],
        }),
      ]);
      expect(stats.matchDraws).toBe(1);
    });
  });

  describe('BO3 match result determination', () => {
    it('should determine BO3 win (2 wins, 1 loss)', () => {
      const stats = calculateStatsFromMatches([
        createMatch({
          format: MatchFormat.BO3,
          games: [
            createGame({ result: DeckPlayGameResult.WIN, gameNumber: 1 }),
            createGame({ result: DeckPlayGameResult.LOSS, gameNumber: 2 }),
            createGame({ result: DeckPlayGameResult.WIN, gameNumber: 3 }),
          ],
        }),
      ]);
      expect(stats.matchWins).toBe(1);
      expect(stats.matchLosses).toBe(0);
      expect(stats.totalGames).toBe(3);
      expect(stats.gameWins).toBe(2);
      expect(stats.gameLosses).toBe(1);
    });

    it('should determine BO3 loss (1 win, 2 losses)', () => {
      const stats = calculateStatsFromMatches([
        createMatch({
          format: MatchFormat.BO3,
          games: [
            createGame({ result: DeckPlayGameResult.WIN, gameNumber: 1 }),
            createGame({ result: DeckPlayGameResult.LOSS, gameNumber: 2 }),
            createGame({ result: DeckPlayGameResult.LOSS, gameNumber: 3 }),
          ],
        }),
      ]);
      expect(stats.matchWins).toBe(0);
      expect(stats.matchLosses).toBe(1);
    });
  });

  describe('format stats (BO1/BO3/BO5)', () => {
    it('should track wins by format', () => {
      const stats = calculateStatsFromMatches([
        createMatch({ format: MatchFormat.BO1, games: [createGame({ result: DeckPlayGameResult.WIN })] }),
        createMatch({ id: 'm2', format: MatchFormat.BO3, games: [
          createGame({ result: DeckPlayGameResult.WIN, gameNumber: 1 }),
          createGame({ result: DeckPlayGameResult.WIN, gameNumber: 2 }),
        ] }),
      ]);
      expect(stats.byFormat.BO1.wins).toBe(1);
      expect(stats.byFormat.BO3.wins).toBe(1);
      expect(stats.byFormat.BO5.wins).toBe(0);
    });
  });

  describe('turn order stats', () => {
    it('should track going first stats', () => {
      const stats = calculateStatsFromMatches([
        createMatch({
          games: [createGame({ result: DeckPlayGameResult.WIN, wentFirst: true })],
        }),
      ]);
      expect(stats.byTurnOrder.first.total).toBe(1);
      expect(stats.byTurnOrder.first.wins).toBe(1);
      expect(stats.byTurnOrder.first.winRate).toBe(100);
      expect(stats.byTurnOrder.second.total).toBe(0);
    });

    it('should track going second stats', () => {
      const stats = calculateStatsFromMatches([
        createMatch({
          games: [createGame({ result: DeckPlayGameResult.LOSS, wentFirst: false })],
        }),
      ]);
      expect(stats.byTurnOrder.second.total).toBe(1);
      expect(stats.byTurnOrder.second.losses).toBe(1);
      expect(stats.byTurnOrder.second.winRate).toBe(0);
      expect(stats.byTurnOrder.first.total).toBe(0);
    });

    it('should track turn order stats per format', () => {
      const stats = calculateStatsFromMatches([
        createMatch({
          format: MatchFormat.BO1,
          games: [createGame({ result: DeckPlayGameResult.WIN, wentFirst: true })],
        }),
      ]);
      expect(stats.byFormat.BO1.wentFirstTotal).toBe(1);
      expect(stats.byFormat.BO1.wentFirstWins).toBe(1);
      expect(stats.byFormat.BO1.wentFirstWinRate).toBe(100);
    });
  });

  describe('color matchup stats', () => {
    it('should track matchups by opponent colors', () => {
      const stats = calculateStatsFromMatches([
        createMatch({
          opponentColors: ['Amber', 'Steel'],
          games: [createGame({ result: DeckPlayGameResult.WIN })],
        }),
        createMatch({
          id: 'm2',
          opponentColors: ['Amber', 'Steel'],
          games: [createGame({ result: DeckPlayGameResult.LOSS })],
        }),
      ]);

      const key = 'Amber/Steel';
      expect(stats.matchupsByColors[key]).toBeDefined();
      expect(stats.matchupsByColors[key].total).toBe(2);
      expect(stats.matchupsByColors[key].wins).toBe(1);
      expect(stats.matchupsByColors[key].losses).toBe(1);
      expect(stats.matchupsByColors[key].winRate).toBe(50);
    });

    it('should sort colors in matchup key', () => {
      const stats = calculateStatsFromMatches([
        createMatch({
          opponentColors: ['Steel', 'Amber'],
          games: [createGame({ result: DeckPlayGameResult.WIN })],
        }),
      ]);

      expect(stats.matchupsByColors['Amber/Steel']).toBeDefined();
    });

    it('should track game-level stats per matchup', () => {
      const stats = calculateStatsFromMatches([
        createMatch({
          opponentColors: ['Ruby'],
          format: MatchFormat.BO3,
          games: [
            createGame({ result: DeckPlayGameResult.WIN, gameNumber: 1 }),
            createGame({ result: DeckPlayGameResult.LOSS, gameNumber: 2 }),
            createGame({ result: DeckPlayGameResult.WIN, gameNumber: 3 }),
          ],
        }),
      ]);

      const matchup = stats.matchupsByColors['Ruby'];
      expect(matchup.totalGames).toBe(3);
      expect(matchup.gameWins).toBe(2);
      expect(matchup.gameLosses).toBe(1);
      expect(matchup.gameWinRate).toBe(67);
    });

    it('should track turn order stats per matchup', () => {
      const stats = calculateStatsFromMatches([
        createMatch({
          opponentColors: ['Emerald'],
          games: [createGame({ result: DeckPlayGameResult.WIN, wentFirst: true })],
        }),
      ]);

      const matchup = stats.matchupsByColors['Emerald'];
      expect(matchup.wentFirstTotal).toBe(1);
      expect(matchup.wentFirstWins).toBe(1);
      expect(matchup.wentFirstWinRate).toBe(100);
    });
  });

  describe('archetype matchup stats', () => {
    it('should track matchups by archetype', () => {
      const stats = calculateStatsFromMatches([
        createMatch({
          opponentArchetypes: ['Aggro'],
          games: [createGame({ result: DeckPlayGameResult.WIN })],
        }),
      ]);

      expect(stats.matchupsByArchetype['Aggro']).toBeDefined();
      expect(stats.matchupsByArchetype['Aggro'].total).toBe(1);
      expect(stats.matchupsByArchetype['Aggro'].wins).toBe(1);
    });

    it('should track same match in multiple archetypes', () => {
      const stats = calculateStatsFromMatches([
        createMatch({
          opponentArchetypes: ['Aggro', 'Control'],
          games: [createGame({ result: DeckPlayGameResult.WIN })],
        }),
      ]);

      expect(stats.matchupsByArchetype['Aggro'].wins).toBe(1);
      expect(stats.matchupsByArchetype['Control'].wins).toBe(1);
    });
  });

  describe('win rate calculations', () => {
    it('should calculate match win rate correctly', () => {
      const stats = calculateStatsFromMatches([
        createMatch({ games: [createGame({ result: DeckPlayGameResult.WIN })] }),
        createMatch({ id: 'm2', games: [createGame({ result: DeckPlayGameResult.WIN })] }),
        createMatch({ id: 'm3', games: [createGame({ result: DeckPlayGameResult.LOSS })] }),
      ]);

      expect(stats.matchWinRate).toBe(67); // Math.round(2/3 * 100)
    });

    it('should calculate game win rate correctly', () => {
      const stats = calculateStatsFromMatches([
        createMatch({
          format: MatchFormat.BO3,
          games: [
            createGame({ result: DeckPlayGameResult.WIN, gameNumber: 1 }),
            createGame({ result: DeckPlayGameResult.LOSS, gameNumber: 2 }),
            createGame({ result: DeckPlayGameResult.WIN, gameNumber: 3 }),
          ],
        }),
      ]);

      expect(stats.gameWinRate).toBe(67); // Math.round(2/3 * 100)
    });
  });
});

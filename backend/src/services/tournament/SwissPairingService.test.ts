import { describe, it, expect } from 'vitest';
import { SwissPairingService } from './SwissPairingService';

describe('SwissPairingService', () => {
  describe('calculateNumberOfRounds', () => {
    it('should return 3 rounds for 2-8 players', () => {
      expect(SwissPairingService.calculateNumberOfRounds(2)).toBe(3);
      expect(SwissPairingService.calculateNumberOfRounds(4)).toBe(3);
      expect(SwissPairingService.calculateNumberOfRounds(8)).toBe(3);
    });

    it('should return 4 rounds for 9-16 players', () => {
      expect(SwissPairingService.calculateNumberOfRounds(9)).toBe(4);
      expect(SwissPairingService.calculateNumberOfRounds(16)).toBe(4);
    });

    it('should return 5 rounds for 17-32 players', () => {
      expect(SwissPairingService.calculateNumberOfRounds(17)).toBe(5);
      expect(SwissPairingService.calculateNumberOfRounds(32)).toBe(5);
    });

    it('should return 6 rounds for 33-64 players', () => {
      expect(SwissPairingService.calculateNumberOfRounds(33)).toBe(6);
      expect(SwissPairingService.calculateNumberOfRounds(64)).toBe(6);
    });

    it('should return 7 rounds for 65-128 players', () => {
      expect(SwissPairingService.calculateNumberOfRounds(65)).toBe(7);
      expect(SwissPairingService.calculateNumberOfRounds(128)).toBe(7);
    });

    it('should return 8 rounds for 129-226 players', () => {
      expect(SwissPairingService.calculateNumberOfRounds(129)).toBe(8);
      expect(SwissPairingService.calculateNumberOfRounds(226)).toBe(8);
    });

    it('should return 9 rounds for 227+ players', () => {
      expect(SwissPairingService.calculateNumberOfRounds(227)).toBe(9);
      expect(SwissPairingService.calculateNumberOfRounds(500)).toBe(9);
    });
  });

  describe('assignTableNumbers', () => {
    it('should assign sequential table numbers starting at 1', () => {
      const pairings = [
        { player1Id: 'p1', player2Id: 'p2' },
        { player1Id: 'p3', player2Id: 'p4' },
        { player1Id: 'p5', player2Id: null },
      ];

      const tableNumbers = SwissPairingService.assignTableNumbers(pairings);

      expect(tableNumbers.get(pairings[0])).toBe(1);
      expect(tableNumbers.get(pairings[1])).toBe(2);
      expect(tableNumbers.get(pairings[2])).toBe(3);
    });

    it('should return empty map for empty pairings', () => {
      const tableNumbers = SwissPairingService.assignTableNumbers([]);
      expect(tableNumbers.size).toBe(0);
    });
  });

  describe('pairPlayers (rematch avoidance)', () => {
    type TestPlayer = {
      id: string;
      participantId: string;
      matchPoints: number;
      omwPercent: number;
      gwPercent: number;
      ogwPercent: number;
      previousOpponentIds: Set<string>;
      hasHadBye: boolean;
      teamId: string | null;
    };
    type TestPairing = { player1Id: string; player2Id: string | null };

    const pairPlayers = (
      players: TestPlayer[],
      isFirstRound: boolean,
      isLastRound: boolean,
      isInterTeam = false
    ): TestPairing[] =>
      (SwissPairingService as any).pairPlayers(players, isFirstRound, isLastRound, isInterTeam);

    const makePlayer = (id: string, matchPoints = 0, omwPercent = 0, teamId: string | null = null): TestPlayer => ({
      id,
      participantId: id,
      matchPoints,
      omwPercent,
      gwPercent: 0,
      ogwPercent: 0,
      previousOpponentIds: new Set(),
      hasHadBye: false,
      teamId,
    });

    const haveMet = (a: TestPlayer, b: TestPlayer) => {
      a.previousOpponentIds.add(b.id);
      b.previousOpponentIds.add(a.id);
    };

    const countRematches = (pairings: TestPairing[], byId: Map<string, TestPlayer>) =>
      pairings.filter(p => p.player2Id && byId.get(p.player1Id)!.previousOpponentIds.has(p.player2Id)).length;

    it('backtracks in the last round instead of forcing a rematch at the bottom', () => {
      // Ranking A > B > C > D; C and D already played: greedy 1v2 / 3v4 would force C-D
      const players = [makePlayer('A', 9, 0.9), makePlayer('B', 9, 0.8), makePlayer('C', 6, 0.7), makePlayer('D', 6, 0.6)];
      haveMet(players[2], players[3]);
      const byId = new Map(players.map(p => [p.id, p]));

      const pairings = pairPlayers(players, false, true);

      expect(pairings).toHaveLength(2);
      expect(countRematches(pairings, byId)).toBe(0);
    });

    it('backtracks in intermediate rounds when the leftover floaters already played each other', () => {
      // A and B alone in the top bracket but already played; C-D also played.
      const players = [makePlayer('A', 6), makePlayer('B', 6), makePlayer('C', 3), makePlayer('D', 3)];
      haveMet(players[0], players[1]);
      haveMet(players[2], players[3]);
      const byId = new Map(players.map(p => [p.id, p]));

      for (let i = 0; i < 20; i++) {
        expect(countRematches(pairPlayers(players.map(p => ({ ...p })), false, false), byId)).toBe(0);
      }
    });

    it('never pairs a rematch over full simulated tournaments', () => {
      const playerCounts = [16, 24, 33, 64, 100];
      for (const count of playerCounts) {
        for (let run = 0; run < 5; run++) {
          const players = Array.from({ length: count }, (_, i) => makePlayer(`p${i}`));
          const byId = new Map(players.map(p => [p.id, p]));
          const totalRounds = 8;

          for (let round = 1; round <= totalRounds; round++) {
            // Simuler des tie-breakers distincts pour la dernière ronde
            players.forEach(p => { p.omwPercent = Math.random(); });

            const pairings = pairPlayers(players, round === 1, round === totalRounds);

            expect(countRematches(pairings, byId)).toBe(0);
            const seen = pairings.flatMap(p => [p.player1Id, p.player2Id]).filter(Boolean);
            expect(new Set(seen).size).toBe(count);

            for (const p of pairings) {
              const p1 = byId.get(p.player1Id)!;
              if (!p.player2Id) {
                p1.hasHadBye = true;
                p1.matchPoints += 3;
                continue;
              }
              const p2 = byId.get(p.player2Id)!;
              haveMet(p1, p2);
              (Math.random() < 0.5 ? p1 : p2).matchPoints += 3;
            }
          }
        }
      }
    });

    it('avoids same-team pairings in inter-team tournaments when possible', () => {
      const players = [
        makePlayer('A', 9, 0.9, 't1'),
        makePlayer('B', 9, 0.8, 't1'),
        makePlayer('C', 6, 0.7, 't2'),
        makePlayer('D', 6, 0.6, 't2'),
      ];
      const pairings = pairPlayers(players, false, true, true);
      const team = new Map(players.map(p => [p.id, p.teamId]));
      for (const p of pairings) {
        expect(team.get(p.player1Id)).not.toBe(team.get(p.player2Id!));
      }
    });
  });
});


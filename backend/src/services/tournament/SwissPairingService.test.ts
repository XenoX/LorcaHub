import { describe, it, expect } from 'vitest';
import {
  SwissPairingService,
  NO_PAIRING_WITHOUT_REMATCH,
  type Pairing,
  type Player,
} from './SwissPairingService';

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

  describe('pairPlayers', () => {
    const makePlayer = (
      id: string,
      matchPoints = 0,
      opts: { hasHadBye?: boolean; teamId?: string | null; omwPercent?: number } = {}
    ): Player => ({
      id,
      participantId: id,
      matchPoints,
      omwPercent: opts.omwPercent ?? 0,
      gwPercent: 0,
      ogwPercent: 0,
      previousOpponentIds: new Set<string>(),
      hasHadBye: opts.hasHadBye ?? false,
      teamId: opts.teamId ?? null,
    });

    const played = (a: Player, b: Player) => {
      a.previousOpponentIds.add(b.id);
      b.previousOpponentIds.add(a.id);
    };

    const isRematch = (players: Player[], pairing: Pairing) => {
      if (pairing.player2Id === null) return false;
      const p1 = players.find((p) => p.id === pairing.player1Id)!;
      return p1.previousOpponentIds.has(pairing.player2Id);
    };

    const pairKeys = (pairings: Pairing[]) =>
      pairings.map((p) => [p.player1Id, p.player2Id ?? 'BYE'].sort().join('-')).sort();

    const expectEveryonePairedOnce = (players: Player[], pairings: Pairing[]) => {
      const ids = pairings.flatMap((p) => [p.player1Id, p.player2Id]).filter((id): id is string => id !== null);
      expect(ids.sort()).toEqual(players.map((p) => p.id).sort());
    };

    const middleRound = { isFirstRound: false, isLastRound: false };
    const lastRound = { isFirstRound: false, isLastRound: true };

    it('avoids a rematch the greedy pairing used to force in the last round', () => {
      // Classement A > B > C > D. A-B et B-D ont déjà joué.
      // L'ancien algorithme faisait A-C puis forçait le rematch B-D.
      const a = makePlayer('A', 9);
      const b = makePlayer('B', 6);
      const c = makePlayer('C', 3);
      const d = makePlayer('D', 0);
      played(a, b);
      played(b, d);
      const players = [a, b, c, d];

      const pairings = SwissPairingService.pairPlayers(players, lastRound);

      expect(pairKeys(pairings)).toEqual(['A-D', 'B-C']);
    });

    it('keeps the strict 1v2, 3v4 order in the last round when there is no conflict', () => {
      const players = [makePlayer('A', 9), makePlayer('B', 6), makePlayer('C', 3), makePlayer('D', 0)];

      const pairings = SwissPairingService.pairPlayers(players, lastRound);

      expect(pairings).toEqual([
        { player1Id: 'A', player2Id: 'B' },
        { player1Id: 'C', player2Id: 'D' },
      ]);
    });

    it('never forces a rematch in middle rounds when a rematch-free pairing exists', () => {
      for (let attempt = 0; attempt < 50; attempt++) {
        // 6 joueurs à égalité : seul le pairage A-D, B-E, C-F est possible
        const players = ['A', 'B', 'C', 'D', 'E', 'F'].map((id) => makePlayer(id, 3));
        const [a, b, c, d, e, f] = players;
        played(a, b); played(a, c); played(a, e); played(a, f);
        played(b, c); played(b, d); played(b, f);
        played(c, d); played(c, e);
        played(d, e); played(d, f);
        played(e, f);

        const pairings = SwissPairingService.pairPlayers(players, middleRound);

        expect(pairKeys(pairings)).toEqual(['A-D', 'B-E', 'C-F']);
      }
    });

    it('keeps players in their points bracket when possible', () => {
      for (let attempt = 0; attempt < 20; attempt++) {
        const players = [
          makePlayer('W1', 6), makePlayer('W2', 6),
          makePlayer('M1', 3), makePlayer('M2', 3),
          makePlayer('L1', 0), makePlayer('L2', 0),
        ];

        const pairings = SwissPairingService.pairPlayers(players, middleRound);

        expect(pairKeys(pairings)).toEqual(['L1-L2', 'M1-M2', 'W1-W2']);
      }
    });

    it(`throws ${NO_PAIRING_WITHOUT_REMATCH} when every pairing contains a rematch`, () => {
      const players = ['A', 'B', 'C', 'D'].map((id) => makePlayer(id, 3));
      for (let i = 0; i < players.length; i++) {
        for (let j = i + 1; j < players.length; j++) played(players[i], players[j]);
      }

      expect(() => SwissPairingService.pairPlayers(players, middleRound)).toThrow(NO_PAIRING_WITHOUT_REMATCH);
      expect(() => SwissPairingService.pairPlayers(players, lastRound)).toThrow(NO_PAIRING_WITHOUT_REMATCH);
    });

    it('pairs with the fewest possible rematches when rematches are allowed', () => {
      for (let attempt = 0; attempt < 20; attempt++) {
        // A, B, C, D ont tous joué entre eux ; E et F ont joué ensemble.
        // Minimum : un seul rematch (ex. A-E, B-F, C-D).
        const players = ['A', 'B', 'C', 'D', 'E', 'F'].map((id) => makePlayer(id, 3));
        const [a, b, c, d, e, f] = players;
        played(a, b); played(a, c); played(a, d); played(b, c); played(b, d); played(c, d);
        played(e, f);

        expect(() => SwissPairingService.pairPlayers(players, middleRound)).toThrow(NO_PAIRING_WITHOUT_REMATCH);

        const pairings = SwissPairingService.pairPlayers(players, { ...middleRound, allowRematches: true });

        expectEveryonePairedOnce(players, pairings);
        expect(pairings.filter((p) => isRematch(players, p))).toHaveLength(1);
      }
    });

    it('gives the bye to the lowest-ranked player without a previous bye', () => {
      for (let attempt = 0; attempt < 20; attempt++) {
        const players = [
          makePlayer('A', 6),
          makePlayer('B', 3),
          makePlayer('C', 0, { hasHadBye: true }),
          makePlayer('D', 3),
          makePlayer('E', 6),
        ];

        const pairings = SwissPairingService.pairPlayers(players, middleRound);

        const bye = pairings.find((p) => p.player2Id === null)!;
        expect(['B', 'D']).toContain(bye.player1Id);
        expectEveryonePairedOnce(players, pairings);
      }
    });

    it('falls back to the next bye candidate when the normal one makes a rematch unavoidable', () => {
      for (let attempt = 0; attempt < 20; attempt++) {
        // A devrait avoir le BYE, mais alors B et C (qui ont déjà joué) devraient se rejouer
        const a = makePlayer('A', 0);
        const b = makePlayer('B', 3);
        const c = makePlayer('C', 6);
        played(b, c);
        const players = [a, b, c];

        const pairings = SwissPairingService.pairPlayers(players, middleRound);

        const bye = pairings.find((p) => p.player2Id === null)!;
        expect(bye.player1Id).toBe('B');
        expect(pairings.some((p) => isRematch(players, p))).toBe(false);
      }
    });

    it('never gives a second bye to avoid a rematch', () => {
      const a = makePlayer('A', 0);
      const b = makePlayer('B', 3, { hasHadBye: true });
      const c = makePlayer('C', 6, { hasHadBye: true });
      played(b, c);
      const players = [a, b, c];

      expect(() => SwissPairingService.pairPlayers(players, middleRound)).toThrow(NO_PAIRING_WITHOUT_REMATCH);

      const pairings = SwissPairingService.pairPlayers(players, { ...middleRound, allowRematches: true });
      expect(pairings).toContainEqual({ player1Id: 'A', player2Id: null });
    });

    it('avoids teammates in inter-team tournaments, but never at the cost of a rematch', () => {
      for (let attempt = 0; attempt < 20; attempt++) {
        const players = [
          makePlayer('A1', 3, { teamId: 'A' }),
          makePlayer('A2', 3, { teamId: 'A' }),
          makePlayer('B1', 3, { teamId: 'B' }),
          makePlayer('B2', 3, { teamId: 'B' }),
        ];

        let pairings = SwissPairingService.pairPlayers(players, { ...middleRound, isInterTeam: true });
        expect(pairings.every((p) => p.player1Id[0] !== p.player2Id![0])).toBe(true);

        // Les deux seuls adversaires d'une autre équipe ont déjà été affrontés : on accepte un coéquipier
        played(players[0], players[2]);
        played(players[0], players[3]);
        pairings = SwissPairingService.pairPlayers(players, { ...middleRound, isInterTeam: true });
        expect(pairKeys(pairings)).toEqual(['A1-A2', 'B1-B2']);
      }
    });

    it('never pairs players twice across a whole simulated Swiss phase', () => {
      const simulate = (playerCount: number, rounds: number) => {
        const players = Array.from({ length: playerCount }, (_, i) => makePlayer(`P${i}`));
        for (let round = 1; round <= rounds; round++) {
          const pairings = SwissPairingService.pairPlayers(players, {
            isFirstRound: round === 1,
            isLastRound: round === rounds,
          });
          expectEveryonePairedOnce(players, pairings);
          expect(pairings.filter((p) => isRematch(players, p))).toEqual([]);

          for (const pairing of pairings) {
            const p1 = players.find((p) => p.id === pairing.player1Id)!;
            if (pairing.player2Id === null) {
              p1.hasHadBye = true;
              p1.matchPoints += 3;
              continue;
            }
            const p2 = players.find((p) => p.id === pairing.player2Id)!;
            played(p1, p2);
            (Math.random() < 0.5 ? p1 : p2).matchPoints += 3;
          }
        }
      };

      for (let attempt = 0; attempt < 20; attempt++) {
        simulate(8, 3);
        simulate(9, 3);
        simulate(6, 3);
        simulate(33, SwissPairingService.calculateNumberOfRounds(33));
      }
      simulate(250, SwissPairingService.calculateNumberOfRounds(250));
    });
  });
});

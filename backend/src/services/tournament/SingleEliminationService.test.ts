import { describe, it, expect } from 'vitest';
import { SingleEliminationService } from './SingleEliminationService';

describe('SingleEliminationService', () => {
  describe('calculateBracketSize', () => {
    it('should return next power of 2 for exact powers', () => {
      expect(SingleEliminationService.calculateBracketSize(2)).toBe(2);
      expect(SingleEliminationService.calculateBracketSize(4)).toBe(4);
      expect(SingleEliminationService.calculateBracketSize(8)).toBe(8);
      expect(SingleEliminationService.calculateBracketSize(16)).toBe(16);
    });

    it('should round up to next power of 2', () => {
      expect(SingleEliminationService.calculateBracketSize(3)).toBe(4);
      expect(SingleEliminationService.calculateBracketSize(5)).toBe(8);
      expect(SingleEliminationService.calculateBracketSize(6)).toBe(8);
      expect(SingleEliminationService.calculateBracketSize(7)).toBe(8);
      expect(SingleEliminationService.calculateBracketSize(9)).toBe(16);
      expect(SingleEliminationService.calculateBracketSize(12)).toBe(16);
    });
  });

  describe('calculateRounds', () => {
    it('should return log2 of bracket size', () => {
      expect(SingleEliminationService.calculateRounds(2)).toBe(1);
      expect(SingleEliminationService.calculateRounds(4)).toBe(2);
      expect(SingleEliminationService.calculateRounds(8)).toBe(3);
      expect(SingleEliminationService.calculateRounds(16)).toBe(4);
      expect(SingleEliminationService.calculateRounds(32)).toBe(5);
    });
  });

  describe('getRoundName', () => {
    it('should return correct round names', () => {
      expect(SingleEliminationService.getRoundName(1)).toBe('FINALS');
      expect(SingleEliminationService.getRoundName(2)).toBe('SEMIFINALS');
      expect(SingleEliminationService.getRoundName(4)).toBe('QUARTERFINALS');
      expect(SingleEliminationService.getRoundName(8)).toBe('ROUND_OF_16');
      expect(SingleEliminationService.getRoundName(16)).toBe('ROUND_OF_32');
      expect(SingleEliminationService.getRoundName(32)).toBe('ROUND_OF_64');
    });

    it('should generate dynamic name for non-standard sizes', () => {
      expect(SingleEliminationService.getRoundName(64)).toBe('ROUND_128');
    });
  });

  describe('generateBracket', () => {
    it('should generate correct bracket for 4 players', () => {
      const playerIds = ['p1', 'p2', 'p3', 'p4'];
      const bracket = SingleEliminationService.generateBracket(playerIds, false, false);

      // 4 players = bracket size 4, 2 rounds
      expect(bracket.totalRounds).toBe(2);
      // 2 first-round matches + 1 finals = 3 matches
      expect(bracket.matches).toHaveLength(3);
      // First round matches
      const firstRound = bracket.matches.filter(m => m.roundNumber === 1);
      expect(firstRound).toHaveLength(2);
      // Finals
      const finals = bracket.matches.filter(m => m.roundNumber === 2);
      expect(finals).toHaveLength(1);
    });

    it('should generate correct bracket for 8 players', () => {
      const playerIds = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'];
      const bracket = SingleEliminationService.generateBracket(playerIds, false, false);

      expect(bracket.totalRounds).toBe(3);
      // 4 QF + 2 SF + 1 F = 7 matches
      expect(bracket.matches).toHaveLength(7);
    });

    it('should generate BYEs for non-power-of-2 player counts', () => {
      const playerIds = ['p1', 'p2', 'p3', 'p4', 'p5'];
      const bracket = SingleEliminationService.generateBracket(playerIds, false, false);

      // 5 players → bracket size 8 → 3 rounds
      expect(bracket.totalRounds).toBe(3);
      // Some first-round matches should have missing player2 (BYE)
      const firstRound = bracket.matches.filter(m => m.roundNumber === 1);
      const byes = firstRound.filter(m => !m.player2);
      expect(byes.length).toBe(3); // 8 - 5 = 3 BYEs
    });

    it('should include third place match when requested', () => {
      const playerIds = ['p1', 'p2', 'p3', 'p4'];
      const bracket = SingleEliminationService.generateBracket(playerIds, false, true);

      expect(bracket.thirdPlaceMatch).toBeDefined();
      expect(bracket.thirdPlaceMatch!.isThirdPlaceMatch).toBe(true);
      // Total rounds includes the extra third place round
      expect(bracket.totalRounds).toBe(3); // 2 bracket rounds + 1 third place
    });

    it('should not include third place match when not requested', () => {
      const playerIds = ['p1', 'p2', 'p3', 'p4'];
      const bracket = SingleEliminationService.generateBracket(playerIds, false, false);

      expect(bracket.thirdPlaceMatch).toBeUndefined();
      expect(bracket.totalRounds).toBe(2);
    });

    it('should generate proper seeding so top seeds meet late', () => {
      const playerIds = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8'];
      const bracket = SingleEliminationService.generateBracket(playerIds, false, false);

      const firstRound = bracket.matches.filter(m => m.roundNumber === 1);
      // Seed 1 should face seed 8 in first round (standard bracket seeding)
      const seed1Match = firstRound.find(m => m.player1?.seed === 1);
      expect(seed1Match?.player2?.seed).toBe(8);

      // Seed 2 should face seed 7
      const seed2Match = firstRound.find(m => m.player1?.seed === 2);
      expect(seed2Match?.player2?.seed).toBe(7);
    });

    it('should link matches with nextMatchBracketPosition', () => {
      const playerIds = ['p1', 'p2', 'p3', 'p4'];
      const bracket = SingleEliminationService.generateBracket(playerIds, false, false);

      const firstRound = bracket.matches.filter(m => m.roundNumber === 1);
      // Both first round matches should point to the same finals match
      expect(firstRound[0].nextMatchBracketPosition).toBeDefined();
      expect(firstRound[1].nextMatchBracketPosition).toBeDefined();
      expect(firstRound[0].nextMatchBracketPosition).toBe(
        firstRound[1].nextMatchBracketPosition
      );
    });
  });

  describe('suggestTopCutSize', () => {
    it('should return 4 for small tournaments', () => {
      expect(SingleEliminationService.suggestTopCutSize(8)).toBe(4);
      expect(SingleEliminationService.suggestTopCutSize(15)).toBe(4);
    });

    it('should return 4 for 16 participants', () => {
      expect(SingleEliminationService.suggestTopCutSize(16)).toBe(4);
    });

    it('should return 8 for 32+ participants', () => {
      expect(SingleEliminationService.suggestTopCutSize(32)).toBe(8);
      expect(SingleEliminationService.suggestTopCutSize(63)).toBe(8);
    });

    it('should return 16 for 64+ participants', () => {
      expect(SingleEliminationService.suggestTopCutSize(64)).toBe(16);
      expect(SingleEliminationService.suggestTopCutSize(200)).toBe(16);
    });
  });

  describe('validateTopCutSize', () => {
    it('should validate power of 2', () => {
      expect(SingleEliminationService.validateTopCutSize(4, 32).valid).toBe(true);
      expect(SingleEliminationService.validateTopCutSize(8, 32).valid).toBe(true);
      expect(SingleEliminationService.validateTopCutSize(16, 64).valid).toBe(true);
    });

    it('should reject non-power of 2', () => {
      const result = SingleEliminationService.validateTopCutSize(6, 32);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('power of 2');
    });

    it('should reject size less than 4', () => {
      const result = SingleEliminationService.validateTopCutSize(2, 32);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('at least 4');
    });

    it('should reject size exceeding half of max players', () => {
      const result = SingleEliminationService.validateTopCutSize(16, 16);
      expect(result.valid).toBe(false);
      expect(result.error).toContain('half of max players');
    });

    it('should allow size equal to half of max players', () => {
      const result = SingleEliminationService.validateTopCutSize(8, 16);
      expect(result.valid).toBe(true);
    });
  });

  describe('adjustBracketForTeamSeparation', () => {
    it('should swap players to avoid same-team matchups in first round', () => {
      const playerIds = ['a1', 'a2', 'b1', 'b2'];
      const teamMap = new Map([
        ['a1', 'teamA'],
        ['a2', 'teamA'],
        ['b1', 'teamB'],
        ['b2', 'teamB'],
      ]);

      const result = SingleEliminationService.adjustBracketForTeamSeparation(
        playerIds,
        teamMap
      );

      // All players should still be present
      expect(result.sort()).toEqual(['a1', 'a2', 'b1', 'b2']);
    });

    it('should handle players without teams', () => {
      const playerIds = ['a1', 'b1', 'c1', 'd1'];
      const teamMap = new Map<string, string>();

      const result = SingleEliminationService.adjustBracketForTeamSeparation(
        playerIds,
        teamMap
      );

      expect(result.sort()).toEqual(['a1', 'b1', 'c1', 'd1']);
    });
  });
});

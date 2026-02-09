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
});

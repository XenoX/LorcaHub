import { describe, it, expect } from 'vitest';
import { isSpecialCard, matchesRarityFilter } from './cardUtils';
import { CardRarity } from '@/types/card.types';

describe('isSpecialCard', () => {
  describe('special rarities', () => {
    it.each([
      CardRarity.EPIC,
      CardRarity.ENCHANTED,
      CardRarity.ICONIC,
      CardRarity.SPECIAL,
    ])('should return true for %s rarity', (rarity) => {
      expect(isSpecialCard({ number: 1, rarity })).toBe(true);
    });

    it.each([
      CardRarity.EPIC,
      CardRarity.ENCHANTED,
      CardRarity.ICONIC,
      CardRarity.SPECIAL,
    ])('should return true for %s rarity even with number > 204', (rarity) => {
      expect(isSpecialCard({ number: 250, rarity })).toBe(true);
    });
  });

  describe('classic rarities', () => {
    it.each([
      CardRarity.COMMON,
      CardRarity.UNCOMMON,
      CardRarity.RARE,
      CardRarity.SUPER_RARE,
      CardRarity.LEGENDARY,
    ])('should return false for %s rarity with number <= 204', (rarity) => {
      expect(isSpecialCard({ number: 100, rarity })).toBe(false);
      expect(isSpecialCard({ number: 204, rarity })).toBe(false);
    });

    it.each([
      CardRarity.COMMON,
      CardRarity.UNCOMMON,
      CardRarity.RARE,
      CardRarity.SUPER_RARE,
      CardRarity.LEGENDARY,
    ])(
      'should return true for %s rarity with number > 204 (promo card)',
      (rarity) => {
        expect(isSpecialCard({ number: 205, rarity })).toBe(true);
        expect(isSpecialCard({ number: 300, rarity })).toBe(true);
      }
    );
  });

  it('should handle rarity as string', () => {
    expect(isSpecialCard({ number: 1, rarity: 'ENCHANTED' })).toBe(true);
    expect(isSpecialCard({ number: 1, rarity: 'COMMON' })).toBe(false);
  });
});

describe('matchesRarityFilter', () => {
  it('should return true when no filter is provided', () => {
    expect(
      matchesRarityFilter({ number: 1, rarity: CardRarity.COMMON }, undefined)
    ).toBe(true);
  });

  it('should return true when filter is empty array', () => {
    expect(
      matchesRarityFilter({ number: 1, rarity: CardRarity.COMMON }, [])
    ).toBe(true);
  });

  it('should match normal cards by their actual rarity', () => {
    expect(
      matchesRarityFilter({ number: 100, rarity: CardRarity.COMMON }, [
        CardRarity.COMMON,
      ])
    ).toBe(true);
    expect(
      matchesRarityFilter({ number: 100, rarity: CardRarity.RARE }, [
        CardRarity.COMMON,
      ])
    ).toBe(false);
  });

  it('should match promo cards with SPECIAL filter only', () => {
    // Promo card (classic rarity, number > 204)
    const promoCard = { number: 210, rarity: CardRarity.COMMON };

    expect(matchesRarityFilter(promoCard, [CardRarity.SPECIAL])).toBe(true);
    expect(matchesRarityFilter(promoCard, [CardRarity.COMMON])).toBe(false);
  });

  it('should not match promo cards with their actual classic rarity', () => {
    expect(
      matchesRarityFilter({ number: 250, rarity: CardRarity.LEGENDARY }, [
        CardRarity.LEGENDARY,
      ])
    ).toBe(false);
  });

  it('should match inherently special cards with their actual rarity', () => {
    expect(
      matchesRarityFilter({ number: 100, rarity: CardRarity.ENCHANTED }, [
        CardRarity.ENCHANTED,
      ])
    ).toBe(true);
  });

  it('should handle multiple rarities in filter', () => {
    expect(
      matchesRarityFilter({ number: 100, rarity: CardRarity.RARE }, [
        CardRarity.COMMON,
        CardRarity.RARE,
      ])
    ).toBe(true);
    expect(
      matchesRarityFilter({ number: 100, rarity: CardRarity.LEGENDARY }, [
        CardRarity.COMMON,
        CardRarity.RARE,
      ])
    ).toBe(false);
  });
});

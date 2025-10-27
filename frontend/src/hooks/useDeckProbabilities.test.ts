import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useDeckProbabilities } from './useDeckProbabilities';
import type { CardInGame } from '@/types/simulator.types';
import { CardType, CardRarity } from '@/types/card.types';

// Helper to create a mock card
const createMockCard = (globalId: number, name: string) => ({
  id: `card-${globalId}`,
  globalId,
  setCode: 'TEST',
  number: globalId,
  variant: null,
  name,
  type: CardType.CHARACTER,
  cost: 3,
  inkwell: true,
  colors: ['Amber'],
  strength: null,
  willpower: null,
  lore: null,
  moveCost: null,
  rarity: CardRarity.COMMON,
  imageUrl: `/card-${globalId}.png`,
  imageFoilUrl: null,
  coreAllowed: true,
  coreBannedSince: null,
  infinityAllowed: true,
  infinityBannedSince: null,
  subtypes: [],
  artists: ['Test Artist'],
  translations: [
    {
      id: `trans-${globalId}-fr`,
      cardId: `card-${globalId}`,
      language: 'fr',
      name: `${name} FR`,
      version: null,
      fullName: `${name} FR`,
      text: 'Test',
      flavorText: '',
      imageUrl: `/card-${globalId}.png`,
      abilities: [],
      keywordAbilities: [],
    },
  ],
  createdAt: new Date(),
  updatedAt: new Date(),
});

// Helper to create a CardInGame
const createCardInGame = (globalId: number, name: string, instanceId: string): CardInGame => ({
  instanceId,
  deckCardId: `deck-card-${globalId}`,
  card: createMockCard(globalId, name),
});

describe('useDeckProbabilities', () => {
  it('should return empty array for empty deck', () => {
    const { result } = renderHook(() => useDeckProbabilities([]));

    expect(result.current).toEqual([]);
  });

  it('should calculate probabilities for deck', () => {
    const deck: CardInGame[] = [
      createCardInGame(1, 'Mickey', 'id1'),
      createCardInGame(1, 'Mickey', 'id2'),
      createCardInGame(2, 'Elsa', 'id3'),
      createCardInGame(3, 'Stitch', 'id4'),
    ];

    const { result } = renderHook(() => useDeckProbabilities(deck));

    expect(result.current).toHaveLength(3);

    const mickeyProb = result.current.find((p) => p.card.globalId === 1);
    expect(mickeyProb?.count).toBe(2);
    expect(mickeyProb?.probability).toBeCloseTo(50, 0);
  });

  it('should memoize results when deck does not change', () => {
    const deck: CardInGame[] = [
      createCardInGame(1, 'Mickey', 'id1'),
      createCardInGame(2, 'Elsa', 'id2'),
    ];

    const { result, rerender } = renderHook(() => useDeckProbabilities(deck));

    const firstResult = result.current;
    rerender();
    const secondResult = result.current;

    // Should be the same reference (memoized)
    expect(firstResult).toBe(secondResult);
  });

  it('should recalculate when deck changes', () => {
    const deck1: CardInGame[] = [
      createCardInGame(1, 'Mickey', 'id1'),
      createCardInGame(2, 'Elsa', 'id2'),
    ];

    const deck2: CardInGame[] = [
      createCardInGame(1, 'Mickey', 'id1'),
      createCardInGame(1, 'Mickey', 'id2'),
      createCardInGame(2, 'Elsa', 'id3'),
    ];

    const { result, rerender } = renderHook(
      ({ deck }) => useDeckProbabilities(deck),
      { initialProps: { deck: deck1 } }
    );

    const firstResult = result.current;
    expect(firstResult).toHaveLength(2);

    rerender({ deck: deck2 });

    const secondResult = result.current;
    expect(secondResult).toHaveLength(2);

    // Should be different references
    expect(firstResult).not.toBe(secondResult);

    // Probabilities should be different
    const mickeyProb1 = firstResult.find((p) => p.card.globalId === 1);
    const mickeyProb2 = secondResult.find((p) => p.card.globalId === 1);

    expect(mickeyProb1?.probability).toBeCloseTo(50, 0);
    expect(mickeyProb2?.probability).toBeCloseTo(66.67, 0);
  });

  it('should handle cards with isSeen flag', () => {
    const deck: CardInGame[] = [
      { ...createCardInGame(1, 'Mickey', 'id1'), isSeen: true },
      createCardInGame(2, 'Elsa', 'id2'),
      createCardInGame(3, 'Stitch', 'id3'),
    ];

    const { result } = renderHook(() => useDeckProbabilities(deck));

    const mickeyProb = result.current.find((p) => p.card.globalId === 1);
    expect(mickeyProb?.probability).toBe(100);
    expect(mickeyProb?.nextDrawPosition).toBe(1);

    const elsaProb = result.current.find((p) => p.card.globalId === 2);
    expect(elsaProb?.probability).toBe(0);
  });

  it('should handle cards with isSeenBottom flag', () => {
    const deck: CardInGame[] = [
      createCardInGame(1, 'Mickey', 'id1'),
      createCardInGame(2, 'Elsa', 'id2'),
      { ...createCardInGame(3, 'Stitch', 'id3'), isSeenBottom: true },
    ];

    const { result } = renderHook(() => useDeckProbabilities(deck));

    const mickeyProb = result.current.find((p) => p.card.globalId === 1);
    expect(mickeyProb?.probability).toBeCloseTo(50, 0); // 1/2 excluding bottom card

    const stitchProb = result.current.find((p) => p.card.globalId === 3);
    expect(stitchProb?.bottomCount).toBe(1);
  });
});

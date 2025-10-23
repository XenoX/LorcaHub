import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { SimulatorHand } from './SimulatorHand';
import type { CardInGame } from '@/types/simulator.types';
import { DndContext } from '@dnd-kit/core';
import { createMockCard, createMockCardTranslation } from '@/test/mockHelpers';
import { CardType, CardRarity } from '@/types/card.types';

// Mock LanguageContext
vi.mock('@/i18n/LanguageContext', () => ({
  useLanguage: () => ({
    t: {
      simulator: {
        hand: 'Hand',
        emptyHand: 'No cards in hand',
      },
    },
    language: 'en',
  }),
}));

describe('SimulatorHand', () => {
  const mockCard: CardInGame = {
    instanceId: 'card-1',
    deckCardId: 'deck-card-1',
    card: createMockCard({
      globalId: 1,
      imageUrl: 'https://example.com/card1.jpg',
      cost: 3,
      inkwell: true,
      type: CardType.CHARACTER,
      rarity: CardRarity.COMMON,
      colors: ['Amber'],
      translations: [
        createMockCardTranslation({
          language: 'en',
          name: 'Card One',
          fullName: 'Card One - Hero',
          version: 'Hero',
          imageUrl: 'https://example.com/card1.jpg',
        }),
      ],
    }),
  };

  const mockCard2: CardInGame = {
    instanceId: 'card-2',
    deckCardId: 'deck-card-2',
    card: createMockCard({
      globalId: 2,
      imageUrl: 'https://example.com/card2.jpg',
      cost: 5,
      inkwell: false,
      type: CardType.ACTION,
      rarity: CardRarity.RARE,
      colors: ['Ruby'],
      translations: [
        createMockCardTranslation({
          language: 'en',
          name: 'Card Two',
          fullName: 'Card Two - Action',
          version: 'Action',
          imageUrl: 'https://example.com/card2.jpg',
        }),
      ],
    }),
  };

  it('renders hand title with card count', () => {
    render(
      <DndContext>
        <SimulatorHand hand={[mockCard, mockCard2]} />
      </DndContext>
    );

    expect(screen.getByText(/Hand \(2\)/)).toBeInTheDocument();
  });

  it('renders empty hand message when hand is empty', () => {
    render(
      <DndContext>
        <SimulatorHand hand={[]} />
      </DndContext>
    );

    expect(screen.getByText('No cards in hand')).toBeInTheDocument();
  });

  it('renders all cards in hand', () => {
    render(
      <DndContext>
        <SimulatorHand hand={[mockCard, mockCard2]} />
      </DndContext>
    );

    expect(screen.getByAltText('Card One - Hero')).toBeInTheDocument();
    expect(screen.getByAltText('Card Two - Action')).toBeInTheDocument();
  });

  it('renders cards with correct image URLs', () => {
    render(
      <DndContext>
        <SimulatorHand hand={[mockCard, mockCard2]} />
      </DndContext>
    );

    const card1Image = screen.getByAltText('Card One - Hero');
    const card2Image = screen.getByAltText('Card Two - Action');

    expect(card1Image).toHaveAttribute('src', 'https://example.com/card1.jpg');
    expect(card2Image).toHaveAttribute('src', 'https://example.com/card2.jpg');
  });

  it('renders empty hand message when count is zero', () => {
    render(
      <DndContext>
        <SimulatorHand hand={[]} />
      </DndContext>
    );

    expect(screen.getByText('No cards in hand')).toBeInTheDocument();
  });

  it('renders hand with correct count for single card', () => {
    render(
      <DndContext>
        <SimulatorHand hand={[mockCard]} />
      </DndContext>
    );

    expect(screen.getByText(/Hand \(1\)/)).toBeInTheDocument();
  });
});

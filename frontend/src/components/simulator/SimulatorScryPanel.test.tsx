import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { SimulatorScryPanel } from './SimulatorScryPanel';
import type { ScryState, CardInGame } from '@/types/simulator.types';
import { DndContext } from '@dnd-kit/core';
import userEvent from '@testing-library/user-event';
import { createMockCard, createMockCardTranslation } from '@/test/mockHelpers';
import { CardType, CardRarity } from '@/types/card.types';

// Mock LanguageContext
vi.mock('@/i18n/LanguageContext', () => ({
  useLanguage: () => ({
    t: {
      simulator: {
        scryTitle: 'Regarder les cartes du deck',
        scryInstruction: 'Glissez les cartes vers leur destination',
        scryViewedCards: 'Cartes à trier',
        scryToHand: 'Main',
        scryToTop: 'Dessus du deck',
        scryToBottom: 'Dessous du deck',
        scryValidate: 'Valider',
        scryCancel: 'Annuler',
        scryDropHere: 'Déposez des cartes ici',
        scryTopHint: 'Remettre dessus (1ère carte = dessus)',
        scryBottomHint: 'Remettre dessous (1ère carte = dessous)',
        scryMustSortAll: 'Toutes les cartes doivent être triées',
      },
    },
    language: 'fr',
  }),
}));

describe('SimulatorScryPanel', () => {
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

  const mockScryState: ScryState = {
    viewedCards: [mockCard],
    toHand: [],
    toTop: [],
    toBottom: [],
    isActive: false,
  };

  it('renders scry panel with title', () => {
    render(
      <DndContext>
        <SimulatorScryPanel scryState={mockScryState} onComplete={vi.fn()} onCancel={vi.fn()} />
      </DndContext>
    );

    expect(screen.getByText('Regarder les cartes du deck')).toBeInTheDocument();
  });

  it('renders all scry zones', () => {
    render(
      <DndContext>
        <SimulatorScryPanel scryState={mockScryState} onComplete={vi.fn()} onCancel={vi.fn()} />
      </DndContext>
    );

    expect(screen.getByText('Cartes à trier')).toBeInTheDocument();
    expect(screen.getByText(/Main/)).toBeInTheDocument();
    expect(screen.getByText(/Dessus du deck/)).toBeInTheDocument();
    expect(screen.getByText(/Dessous du deck/)).toBeInTheDocument();
  });

  it('renders viewed cards', () => {
    render(
      <DndContext>
        <SimulatorScryPanel scryState={mockScryState} onComplete={vi.fn()} onCancel={vi.fn()} />
      </DndContext>
    );

    expect(screen.getByAltText('Card One - Hero')).toBeInTheDocument();
  });

  it('calls onComplete when confirm button is clicked', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();

    // Need empty viewedCards for the button to be enabled
    const emptyScryState: ScryState = {
      viewedCards: [],
      toHand: [],
      toTop: [],
      toBottom: [],
      isActive: false,
    };

    render(
      <DndContext>
        <SimulatorScryPanel scryState={emptyScryState} onComplete={onComplete} onCancel={vi.fn()} />
      </DndContext>
    );

    const confirmButton = screen.getByRole('button', { name: /valider/i });
    await user.click(confirmButton);

    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('calls onCancel when cancel button is clicked', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();

    render(
      <DndContext>
        <SimulatorScryPanel scryState={mockScryState} onComplete={vi.fn()} onCancel={onCancel} />
      </DndContext>
    );

    const cancelButtons = screen.getAllByRole('button', { name: /annuler/i });
    await user.click(cancelButtons[0]);

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('renders cards in different zones', () => {
    const scryStateWithMultipleZones: ScryState = {
      viewedCards: [],
      toHand: [mockCard],
      toTop: [{ ...mockCard, instanceId: 'card-2', deckCardId: 'deck-card-2' }],
      toBottom: [{ ...mockCard, instanceId: 'card-3', deckCardId: 'deck-card-3' }],
      isActive: false,
    };

    render(
      <DndContext>
        <SimulatorScryPanel scryState={scryStateWithMultipleZones} onComplete={vi.fn()} onCancel={vi.fn()} />
      </DndContext>
    );

    // Should render 3 cards in total
    const images = screen.getAllByAltText('Card One - Hero');
    expect(images).toHaveLength(3);
  });
});

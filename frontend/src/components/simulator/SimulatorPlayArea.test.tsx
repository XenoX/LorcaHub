import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { SimulatorPlayArea } from './SimulatorPlayArea';
import type { CardInGame } from '@/types/simulator.types';
import { DndContext } from '@dnd-kit/core';
import userEvent from '@testing-library/user-event';
import { createMockCard, createMockCardTranslation } from '@/test/mockHelpers';
import { CardType, CardRarity } from '@/types/card.types';

// Mock LanguageContext
vi.mock('@/i18n/LanguageContext', () => ({
  useLanguage: () => ({
    t: {
      simulator: {
        board: 'Board',
        inkZone: 'Ink Zone',
        deck: 'Deck',
        discard: 'Discard',
        draw: 'Draw',
        shuffle: 'Shuffle Deck',
        nextTurn: 'Next Turn',
        scry: 'Scry',
        emptyBoard: 'No cards on board',
        emptyDeck: 'Empty',
        emptyDiscard: 'Empty',
        dropToInk: 'Drop to ink',
      },
    },
    language: 'en',
  }),
}));

describe('SimulatorPlayArea', () => {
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

  const defaultProps = {
    board: [],
    inkZone: [],
    deckCount: 0,
    discard: [],
    canDraw: false,
    onDraw: vi.fn(),
    onShuffle: vi.fn(),
    onNextTurn: vi.fn(),
    onStartScry: vi.fn(),
  };

  it('renders board section', () => {
    render(
      <DndContext>
        <SimulatorPlayArea {...defaultProps} />
      </DndContext>
    );

    expect(screen.getByText('Board')).toBeInTheDocument();
  });

  it('renders ink zone section', () => {
    render(
      <DndContext>
        <SimulatorPlayArea {...defaultProps} />
      </DndContext>
    );

    expect(screen.getByText('Ink Zone')).toBeInTheDocument();
  });

  it('renders deck section with count', () => {
    render(
      <DndContext>
        <SimulatorPlayArea {...defaultProps} deckCount={40} />
      </DndContext>
    );

    expect(screen.getByText(/Deck \(40\)/)).toBeInTheDocument();
  });

  it('renders discard section with count', () => {
    render(
      <DndContext>
        <SimulatorPlayArea {...defaultProps} discard={[mockCard]} />
      </DndContext>
    );

    expect(screen.getByText(/Discard \(1\)/)).toBeInTheDocument();
  });

  it('calls onDraw when draw button is clicked', async () => {
    const user = userEvent.setup();
    const onDraw = vi.fn();

    render(
      <DndContext>
        <SimulatorPlayArea {...defaultProps} canDraw={true} onDraw={onDraw} />
      </DndContext>
    );

    const drawButton = screen.getByRole('button', { name: /draw/i });
    await user.click(drawButton);

    expect(onDraw).toHaveBeenCalledTimes(1);
  });

  it('disables draw button when cannot draw', () => {
    render(
      <DndContext>
        <SimulatorPlayArea {...defaultProps} canDraw={false} />
      </DndContext>
    );

    const drawButton = screen.getByRole('button', { name: /draw/i });
    expect(drawButton).toBeDisabled();
  });

  it('calls onShuffle when shuffle button is clicked', async () => {
    const user = userEvent.setup();
    const onShuffle = vi.fn();

    render(
      <DndContext>
        <SimulatorPlayArea {...defaultProps} onShuffle={onShuffle} />
      </DndContext>
    );

    const shuffleButton = screen.getByRole('button', { name: /shuffle deck/i });
    await user.click(shuffleButton);

    expect(onShuffle).toHaveBeenCalledTimes(1);
  });

  it('calls onNextTurn when next turn button is clicked', async () => {
    const user = userEvent.setup();
    const onNextTurn = vi.fn();

    render(
      <DndContext>
        <SimulatorPlayArea {...defaultProps} onNextTurn={onNextTurn} />
      </DndContext>
    );

    const nextTurnButton = screen.getByRole('button', { name: /next turn/i });
    await user.click(nextTurnButton);

    expect(onNextTurn).toHaveBeenCalledTimes(1);
  });

  it('renders cards on board', () => {
    render(
      <DndContext>
        <SimulatorPlayArea {...defaultProps} board={[mockCard]} />
      </DndContext>
    );

    expect(screen.getByAltText('Card One - Hero')).toBeInTheDocument();
  });

  it('shows empty board message when no cards on board', () => {
    render(
      <DndContext>
        <SimulatorPlayArea {...defaultProps} board={[]} />
      </DndContext>
    );

    expect(screen.getByText('No cards on board')).toBeInTheDocument();
  });

  it('displays ink zone count', () => {
    render(
      <DndContext>
        <SimulatorPlayArea {...defaultProps} inkZone={[mockCard, mockCard]} />
      </DndContext>
    );

    expect(screen.getByText('⚡ 2')).toBeInTheDocument();
  });

  it('shows empty deck message when deck is empty', () => {
    render(
      <DndContext>
        <SimulatorPlayArea {...defaultProps} deckCount={0} />
      </DndContext>
    );

    expect(screen.getAllByText('Empty')[0]).toBeInTheDocument();
  });

  it('renders discard top card image', () => {
    render(
      <DndContext>
        <SimulatorPlayArea {...defaultProps} discard={[mockCard]} />
      </DndContext>
    );

    const discardImages = screen.getAllByAltText('Card One - Hero');
    expect(discardImages.length).toBeGreaterThan(0);
  });
});

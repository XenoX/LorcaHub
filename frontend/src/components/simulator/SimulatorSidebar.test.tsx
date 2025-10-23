import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { SimulatorSidebar } from './SimulatorSidebar';
import type { CardInGame } from '@/types/simulator.types';
import userEvent from '@testing-library/user-event';
import { createMockCard, createMockCardTranslation } from '@/test/mockHelpers';
import { CardType, CardRarity } from '@/types/card.types';

// Mock LanguageContext
vi.mock('@/i18n/LanguageContext', () => ({
  useLanguage: () => ({
    t: {
      simulator: {
        deck: 'Deck',
        discard: 'Discard',
        history: 'History',
        emptyDeck: 'Deck is empty',
        emptyDiscard: 'No cards in discard',
        noHistory: 'No actions yet',
        clickToReturn: 'Click to return',
        drawProbabilities: 'Draw probabilities:',
      },
    },
    language: 'en',
  }),
}));

// Mock useDeckProbabilities hook
vi.mock('@/hooks/useDeckProbabilities', () => ({
  useDeckProbabilities: () => [],
}));

describe('SimulatorSidebar', () => {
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
    deck: [],
    discard: [],
    history: [],
    onDiscardCardClick: vi.fn(),
  };

  it('renders all three tabs', () => {
    render(<SimulatorSidebar {...defaultProps} />);

    expect(screen.getByText(/Deck \(0\)/)).toBeInTheDocument();
    expect(screen.getByText(/Discard \(0\)/)).toBeInTheDocument();
    expect(screen.getByText(/History \(0\)/)).toBeInTheDocument();
  });

  it('shows deck tab content by default', () => {
    render(<SimulatorSidebar {...defaultProps} deck={[]} />);

    expect(screen.getByText('Deck is empty')).toBeInTheDocument();
  });

  it('switches to discard tab when clicked', async () => {
    const user = userEvent.setup();

    render(<SimulatorSidebar {...defaultProps} discard={[]} />);

    const discardTab = screen.getByText(/Discard \(0\)/);
    await user.click(discardTab);

    expect(screen.getByText('No cards in discard')).toBeInTheDocument();
  });

  it('switches to history tab when clicked', async () => {
    const user = userEvent.setup();

    render(<SimulatorSidebar {...defaultProps} history={[]} />);

    const historyTab = screen.getByText(/History \(0\)/);
    await user.click(historyTab);

    expect(screen.getByText('No actions yet')).toBeInTheDocument();
  });

  it('displays correct count for each tab', () => {
    render(
      <SimulatorSidebar
        {...defaultProps}
        deck={[mockCard]}
        discard={[mockCard, mockCard]}
        history={[
          { type: 'draw', turn: 1, translationKey: 'draw', timestamp: new Date() },
          { type: 'draw', turn: 1, translationKey: 'draw', timestamp: new Date() },
          { type: 'draw', turn: 1, translationKey: 'draw', timestamp: new Date() },
        ]}
      />
    );

    expect(screen.getByText(/Deck \(1\)/)).toBeInTheDocument();
    expect(screen.getByText(/Discard \(2\)/)).toBeInTheDocument();
    expect(screen.getByText(/History \(3\)/)).toBeInTheDocument();
  });

  it('renders discard cards and calls onClick when clicked', async () => {
    const user = userEvent.setup();
    const onDiscardCardClick = vi.fn();

    render(
      <SimulatorSidebar {...defaultProps} discard={[mockCard]} onDiscardCardClick={onDiscardCardClick} />
    );

    // Switch to discard tab
    const discardTab = screen.getByText(/Discard \(1\)/);
    await user.click(discardTab);

    // Click on card
    const cardImage = screen.getByAltText('Card One - Hero');
    await user.click(cardImage);

    expect(onDiscardCardClick).toHaveBeenCalledWith(mockCard);
  });

  it('shows click to return message in discard tab', async () => {
    const user = userEvent.setup();

    render(<SimulatorSidebar {...defaultProps} discard={[mockCard]} />);

    const discardTab = screen.getByText(/Discard \(1\)/);
    await user.click(discardTab);

    expect(screen.getByText('Click to return')).toBeInTheDocument();
  });
});

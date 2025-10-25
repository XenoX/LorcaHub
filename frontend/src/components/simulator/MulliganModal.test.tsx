import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MulliganModal } from './MulliganModal';
import type { CardInGame } from '@/types/simulator.types';
import userEvent from '@testing-library/user-event';
import { createMockCard, createMockCardTranslation } from '@/test/mockHelpers';
import { CardType, CardRarity } from '@/types/card.types';

// Mock LanguageContext
vi.mock('@/i18n/LanguageContext', () => ({
  useLanguage: () => ({
    t: {
      simulator: {
        mulliganTitle: 'Mulligan Phase',
        mulliganDescription: 'Choose which cards to mulligan.',
        openingHand: 'Opening Hand',
        cards: 'cards',
        selected: 'selected',
        keepHand: 'Keep Hand',
        mulliganSelected: 'Mulligan Selected',
        mulliganAll: 'Mulligan All',
      },
    },
    language: 'en',
  }),
}));

describe('MulliganModal', () => {
  const mockCard1: CardInGame = {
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

  const mockDeckCard: CardInGame = {
    instanceId: 'deck-1',
    deckCardId: 'deck-card-3',
    card: createMockCard({
      globalId: 3,
      imageUrl: 'https://example.com/card3.jpg',
      cost: 2,
      inkwell: true,
      type: CardType.CHARACTER,
      rarity: CardRarity.COMMON,
      colors: ['Sapphire'],
      translations: [
        createMockCardTranslation({
          language: 'en',
          name: 'Deck Card',
          fullName: 'Deck Card - Support',
          version: 'Support',
          imageUrl: 'https://example.com/card3.jpg',
        }),
      ],
    }),
  };

  const mockDeck: CardInGame[] = [mockDeckCard, mockDeckCard, mockDeckCard];

  it('returns null when isOpen is false', () => {
    const { container } = render(
      <MulliganModal isOpen={false} hand={[mockCard1]} deck={mockDeck} onComplete={vi.fn()} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('renders modal when isOpen is true', () => {
    render(<MulliganModal isOpen={true} hand={[mockCard1, mockCard2]} deck={mockDeck} onComplete={vi.fn()} />);

    expect(screen.getByText('Mulligan Phase')).toBeInTheDocument();
    expect(screen.getByText('Choose which cards to mulligan.')).toBeInTheDocument();
  });

  it('renders all cards in hand', () => {
    render(<MulliganModal isOpen={true} hand={[mockCard1, mockCard2]} deck={mockDeck} onComplete={vi.fn()} />);

    expect(screen.getByAltText('Card One - Hero')).toBeInTheDocument();
    expect(screen.getByAltText('Card Two - Action')).toBeInTheDocument();
  });

  it('displays correct hand count', () => {
    render(<MulliganModal isOpen={true} hand={[mockCard1, mockCard2]} deck={mockDeck} onComplete={vi.fn()} />);

    expect(screen.getByText(/Opening Hand \(2 cards\)/)).toBeInTheDocument();
  });

  it('calls onComplete with "keep" when keep button is clicked', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();

    render(<MulliganModal isOpen={true} hand={[mockCard1, mockCard2]} deck={mockDeck} onComplete={onComplete} />);

    const keepButton = screen.getByRole('button', { name: /keep all/i });
    await user.click(keepButton);

    expect(onComplete).toHaveBeenCalledWith('keep');
  });

  it('calls onComplete with "all" when mulligan all button is clicked', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();

    render(<MulliganModal isOpen={true} hand={[mockCard1, mockCard2]} deck={mockDeck} onComplete={onComplete} />);

    const mulliganAllButton = screen.getByRole('button', { name: /mulligan all/i });
    await user.click(mulliganAllButton);

    expect(onComplete).toHaveBeenCalledWith('all');
  });

  it('allows selecting cards and mulligan selected', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();

    render(<MulliganModal isOpen={true} hand={[mockCard1, mockCard2]} deck={mockDeck} onComplete={onComplete} />);

    // Click on first card to select it
    const card1Image = screen.getByAltText('Card One - Hero');
    await user.click(card1Image);

    // Click mulligan selected button
    const mulliganSelectedButton = screen.getByRole('button', { name: /mulligan selected/i });
    await user.click(mulliganSelectedButton);

    expect(onComplete).toHaveBeenCalledWith('partial', [mockCard1]);
  });

  it('shows selected count when cards are selected', async () => {
    const user = userEvent.setup();

    render(<MulliganModal isOpen={true} hand={[mockCard1, mockCard2]} deck={mockDeck} onComplete={vi.fn()} />);

    // Select first card
    const card1Image = screen.getByAltText('Card One - Hero');
    await user.click(card1Image);

    expect(screen.getByText(/1 selected/)).toBeInTheDocument();
  });

  it('allows deselecting cards', async () => {
    const user = userEvent.setup();

    render(<MulliganModal isOpen={true} hand={[mockCard1, mockCard2]} deck={mockDeck} onComplete={vi.fn()} />);

    // Select card
    const card1Image = screen.getByAltText('Card One - Hero');
    await user.click(card1Image);
    expect(screen.getByText(/1 selected/)).toBeInTheDocument();

    // Deselect card
    await user.click(card1Image);
    expect(screen.queryByText(/selected/)).not.toBeInTheDocument();
  });
});

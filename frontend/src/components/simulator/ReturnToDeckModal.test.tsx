import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { ReturnToDeckModal } from './ReturnToDeckModal';
import type { CardInGame } from '@/types/simulator.types';
import userEvent from '@testing-library/user-event';
import { createMockCard, createMockCardTranslation } from '@/test/mockHelpers';
import { CardType, CardRarity } from '@/types/card.types';

// Mock LanguageContext
vi.mock('@/i18n/LanguageContext', () => ({
  useLanguage: () => ({
    t: {
      simulator: {
        returnCardTitle: 'Return Card',
        returnCardDescription: 'Choose where to return this card',
        returnToHand: 'Return to Hand',
        returnToTop: 'Top',
        returnToRandom: 'Random',
        returnToBottom: 'Bottom',
        cancel: 'Cancel',
      },
    },
    language: 'en',
  }),
}));

describe('ReturnToDeckModal', () => {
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
    onReturnToHand: vi.fn(),
    onReturnToDeck: vi.fn(),
    onCancel: vi.fn(),
  };

  it('returns null when isOpen is false', () => {
    const { container } = render(
      <ReturnToDeckModal isOpen={false} card={mockCard} {...defaultProps} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('returns null when card is null', () => {
    const { container } = render(
      <ReturnToDeckModal isOpen={true} card={null} {...defaultProps} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('renders modal when isOpen is true and card is provided', () => {
    render(<ReturnToDeckModal isOpen={true} card={mockCard} {...defaultProps} />);

    expect(screen.getByText('Return Card')).toBeInTheDocument();
  });

  it('renders all position options', () => {
    render(<ReturnToDeckModal isOpen={true} card={mockCard} {...defaultProps} />);

    expect(screen.getByRole('button', { name: /hand/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /top/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /random/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /bottom/i })).toBeInTheDocument();
  });

  it('calls onReturnToDeck with "top" when top button is clicked', async () => {
    const user = userEvent.setup();
    const onReturnToDeck = vi.fn();

    render(<ReturnToDeckModal isOpen={true} card={mockCard} {...defaultProps} onReturnToDeck={onReturnToDeck} />);

    const topButton = screen.getByRole('button', { name: /top/i });
    await user.click(topButton);

    expect(onReturnToDeck).toHaveBeenCalledWith(mockCard, 'top');
  });

  it('calls onReturnToDeck with "random" when random button is clicked', async () => {
    const user = userEvent.setup();
    const onReturnToDeck = vi.fn();

    render(<ReturnToDeckModal isOpen={true} card={mockCard} {...defaultProps} onReturnToDeck={onReturnToDeck} />);

    const randomButton = screen.getByRole('button', { name: /random/i });
    await user.click(randomButton);

    expect(onReturnToDeck).toHaveBeenCalledWith(mockCard, 'random');
  });

  it('calls onReturnToDeck with "bottom" when bottom button is clicked', async () => {
    const user = userEvent.setup();
    const onReturnToDeck = vi.fn();

    render(<ReturnToDeckModal isOpen={true} card={mockCard} {...defaultProps} onReturnToDeck={onReturnToDeck} />);

    const bottomButton = screen.getByRole('button', { name: /bottom/i });
    await user.click(bottomButton);

    expect(onReturnToDeck).toHaveBeenCalledWith(mockCard, 'bottom');
  });

  it('calls onReturnToHand when hand button is clicked', async () => {
    const user = userEvent.setup();
    const onReturnToHand = vi.fn();

    render(<ReturnToDeckModal isOpen={true} card={mockCard} {...defaultProps} onReturnToHand={onReturnToHand} />);

    const handButton = screen.getByRole('button', { name: /hand/i });
    await user.click(handButton);

    expect(onReturnToHand).toHaveBeenCalledWith(mockCard);
  });

  it('calls onCancel when cancel button is clicked', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();

    render(<ReturnToDeckModal isOpen={true} card={mockCard} {...defaultProps} onCancel={onCancel} />);

    const cancelButton = screen.getByRole('button', { name: /cancel/i });
    await user.click(cancelButton);

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('renders card image', () => {
    render(<ReturnToDeckModal isOpen={true} card={mockCard} {...defaultProps} />);

    const cardImage = screen.getByAltText('Card One - Hero');
    expect(cardImage).toBeInTheDocument();
    expect(cardImage).toHaveAttribute('src', 'https://example.com/card1.jpg');
  });
});

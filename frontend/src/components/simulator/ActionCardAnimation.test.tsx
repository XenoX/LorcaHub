import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ActionCardAnimation } from './ActionCardAnimation';
import type { CardInGame } from '@/types/simulator.types';
import { createMockCard, createMockCardTranslation } from '@/test/mockHelpers';
import { CardType, CardRarity } from '@/types/card.types';

// Mock LanguageContext
vi.mock('@/i18n/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'en',
  }),
}));

describe('ActionCardAnimation', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const mockCard: CardInGame = {
    instanceId: 'card-1',
    deckCardId: 'deck-card-1',
    card: createMockCard({
      type: CardType.ACTION,
      rarity: CardRarity.COMMON,
      translations: [
        createMockCardTranslation({
          language: 'en',
          name: 'Test Card',
          fullName: 'Test Card - Action',
          version: 'Action',
          imageUrl: 'https://example.com/card.jpg',
        }),
        createMockCardTranslation({
          id: 'trans-2',
          cardId: '1',
          language: 'fr',
          name: 'Carte Test',
          fullName: 'Carte Test - Action',
          version: 'Action',
          imageUrl: 'https://example.com/card-fr.jpg',
        }),
      ],
    }),
  };

  it('returns null when card is null', () => {
    const { container } = render(<ActionCardAnimation card={null} onComplete={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders card image when card is provided', () => {
    render(<ActionCardAnimation card={mockCard} onComplete={vi.fn()} />);

    const image = screen.getByAltText('Test Card - Action');
    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute('src', 'https://example.com/card.jpg');
  });

  it('calls onComplete after 500ms', () => {
    const onComplete = vi.fn();
    render(<ActionCardAnimation card={mockCard} onComplete={onComplete} />);

    expect(onComplete).not.toHaveBeenCalled();

    // Fast-forward time by 500ms
    vi.advanceTimersByTime(500);

    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('does not call onComplete before 500ms', () => {
    const onComplete = vi.fn();
    render(<ActionCardAnimation card={mockCard} onComplete={onComplete} />);

    // Fast-forward time by 400ms (not enough)
    vi.advanceTimersByTime(400);

    expect(onComplete).not.toHaveBeenCalled();
  });

  it('cleans up timer when unmounted before completion', () => {
    const onComplete = vi.fn();
    const { unmount } = render(<ActionCardAnimation card={mockCard} onComplete={onComplete} />);

    // Advance time partially
    vi.advanceTimersByTime(200);

    // Unmount before timer completes
    unmount();

    // Advance time beyond the original 500ms
    vi.advanceTimersByTime(500);

    // onComplete should not be called
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('uses fallback translation when language-specific translation is not found', () => {
    vi.doUnmock('@/i18n/LanguageContext');
    vi.doMock('@/i18n/LanguageContext', () => ({
      useLanguage: () => ({
        language: 'de', // German not available in mockCard
      }),
    }));

    render(<ActionCardAnimation card={mockCard} onComplete={vi.fn()} />);

    // Should use first translation as fallback
    const image = screen.getByAltText('Test Card - Action');
    expect(image).toBeInTheDocument();
  });

  it('restarts timer when card changes', () => {
    const onComplete = vi.fn();
    const { rerender } = render(<ActionCardAnimation card={mockCard} onComplete={onComplete} />);

    // Advance time partially
    vi.advanceTimersByTime(300);

    // Change card
    const newCard: CardInGame = {
      ...mockCard,
      instanceId: 'card-2',
    };
    rerender(<ActionCardAnimation card={newCard} onComplete={onComplete} />);

    // Old timer should be cancelled, new timer started
    vi.advanceTimersByTime(300);
    expect(onComplete).not.toHaveBeenCalled();

    // Complete new timer
    vi.advanceTimersByTime(200);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });
});

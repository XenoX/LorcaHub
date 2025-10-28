import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DeckCardList } from './DeckCardList';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { CardType, CardRarity } from '@/types/card.types';
import type { DeckCard } from '@/types/deck.types';

const renderWithProviders = (component: React.ReactElement) => {
  return render(
    <LanguageProvider defaultLanguage="en">
      {component}
    </LanguageProvider>
  );
};

const createMockDeckCard = (
  id: string,
  cardId: string,
  quantity: number,
  type: 'ACTION' | 'CHARACTER' | 'ITEM' | 'LOCATION',
  subtypes: string[] = [],
  name: string = 'Test Card'
): DeckCard => ({
  id,
  deckId: 'deck-1',
  cardId,
  quantity,
  isSideboard: false,
  card: {
    id: cardId,
    globalId: parseInt(cardId.split('-')[1]),
    setCode: '1',
    number: 1,
    variant: null,
    type: type as CardType,
    cost: 2,
    inkwell: true,
    colors: ['Amber'],
    strength: type === 'CHARACTER' ? 2 : null,
    willpower: type === 'CHARACTER' ? 3 : null,
    lore: type === 'CHARACTER' ? 1 : null,
    moveCost: null,
    rarity: CardRarity.COMMON,
    imageUrl: 'https://example.com/card.jpg',
    imageFoilUrl: null,
    coreAllowed: true,
    coreBannedSince: null,
    infinityAllowed: true,
    infinityBannedSince: null,
    subtypes,
    artists: ['Artist 1'],
    createdAt: new Date('2024-01-01T00:00:00.000Z'),
    updatedAt: new Date('2024-01-01T00:00:00.000Z'),
    translations: [
      {
        id: 'trans-1',
        cardId,
        language: 'en',
        name,
        version: null,
        fullName: name,
        text: 'Card text',
        flavorText: null,
        imageUrl: 'https://example.com/card.jpg',
        abilities: [],
        keywordAbilities: [],
      },
    ],
  },
});

describe('DeckCardList - Song Counter', () => {
  const mockOnRemoveCard = vi.fn();
  const mockOnAddCard = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should display song count when deck contains songs', async () => {
    const deckCards: DeckCard[] = [
      createMockDeckCard('dc-1', 'card-1', 3, CardType.ACTION, ['song'], 'A Whole New World'),
      createMockDeckCard('dc-2', 'card-2', 2, CardType.ACTION, [], 'Fan the Flames'),
    ];

    const user = userEvent.setup();

    renderWithProviders(
      <DeckCardList
        deckCards={deckCards}
        onRemoveCard={mockOnRemoveCard}
        onAddCard={mockOnAddCard}
      />
    );

    // Click on Statistics tab to view song counter
    const statsTab = screen.getByRole('button', { name: /statistics/i });
    await user.click(statsTab);

    // Check that song count is displayed
    // Total actions: 5 (3 songs + 2 regular actions)
    // Songs: 3
    await waitFor(() => {
      const bodyText = document.body.textContent || '';
      expect(bodyText).toContain('♪');
      expect(bodyText).toContain('3'); // Song count
      expect(bodyText).toContain('5'); // Total actions
    });
  });

  it('should not display song count when deck has no songs', async () => {
    const deckCards: DeckCard[] = [
      createMockDeckCard('dc-1', 'card-1', 4, CardType.ACTION, [], 'Fan the Flames'),
      createMockDeckCard('dc-2', 'card-2', 2, CardType.CHARACTER, [], 'Mickey Mouse'),
    ];

    renderWithProviders(
      <DeckCardList
        deckCards={deckCards}
        onRemoveCard={mockOnRemoveCard}
        onAddCard={mockOnAddCard}
      />
    );

    // Song count should not be displayed (no ♪ symbol)
    const bodyText = document.body.textContent || '';
    expect(bodyText).not.toContain('♪');
  });

  it('should calculate correct song count with multiple song cards', async () => {
    const deckCards: DeckCard[] = [
      createMockDeckCard('dc-1', 'card-1', 4, CardType.ACTION, ['song'], 'Let It Go'),
      createMockDeckCard('dc-2', 'card-2', 3, CardType.ACTION, ['song'], 'Part of Your World'),
    ];

    const user = userEvent.setup();

    renderWithProviders(
      <DeckCardList
        deckCards={deckCards}
        onRemoveCard={mockOnRemoveCard}
        onAddCard={mockOnAddCard}
      />
    );

    // Click on Statistics tab to view song counter
    const statsTab = screen.getByRole('button', { name: /statistics/i });
    await user.click(statsTab);

    // Total actions: 7 (4 + 3)
    // All are songs: 7
    await waitFor(() => {
      const bodyText = document.body.textContent || '';
      expect(bodyText).toContain('♪');
      expect(bodyText).toContain('7'); // Both total actions and song count are 7
    });
  });

  it('should handle mixed songs and regular actions', async () => {
    const deckCards: DeckCard[] = [
      createMockDeckCard('dc-1', 'card-1', 2, CardType.ACTION, ['Song'], 'Let It Go'),
      createMockDeckCard('dc-2', 'card-2', 4, CardType.ACTION, ['SONG'], 'Part of Your World'),
      createMockDeckCard('dc-3', 'card-3', 3, CardType.ACTION, [], 'Smash'),
      createMockDeckCard('dc-4', 'card-4', 1, CardType.ACTION, [], 'Be Prepared'),
    ];

    const user = userEvent.setup();

    renderWithProviders(
      <DeckCardList
        deckCards={deckCards}
        onRemoveCard={mockOnRemoveCard}
        onAddCard={mockOnAddCard}
      />
    );

    // Click on Statistics tab to view song counter
    const statsTab = screen.getByRole('button', { name: /statistics/i });
    await user.click(statsTab);

    // Total actions: 10 (2 + 4 + 3 + 1)
    // Songs: 6 (2 + 4)
    await waitFor(() => {
      const bodyText = document.body.textContent || '';
      expect(bodyText).toContain('♪');
      expect(bodyText).toContain('6'); // Song count
      expect(bodyText).toContain('10'); // Total actions
    });
  });

  it('should handle case-insensitive song subtype detection', async () => {
    const deckCards: DeckCard[] = [
      createMockDeckCard('dc-1', 'card-1', 1, CardType.ACTION, ['SoNg'], 'Test Song 1'),
      createMockDeckCard('dc-2', 'card-2', 2, CardType.ACTION, ['SONG'], 'Test Song 2'),
      createMockDeckCard('dc-3', 'card-3', 1, CardType.ACTION, ['song'], 'Test Song 3'),
    ];

    const user = userEvent.setup();

    renderWithProviders(
      <DeckCardList
        deckCards={deckCards}
        onRemoveCard={mockOnRemoveCard}
        onAddCard={mockOnAddCard}
      />
    );

    // Click on Statistics tab to view song counter
    const statsTab = screen.getByRole('button', { name: /statistics/i });
    await user.click(statsTab);

    // All should be detected as songs despite different cases
    await waitFor(() => {
      const bodyText = document.body.textContent || '';
      expect(bodyText).toContain('♪');
      expect(bodyText).toContain('4'); // Both total actions and song count are 4
    });
  });

  it('should display song count in statistics tab', async () => {
    const deckCards: DeckCard[] = [
      createMockDeckCard('dc-1', 'card-1', 3, CardType.ACTION, ['song'], 'A Whole New World'),
      createMockDeckCard('dc-2', 'card-2', 2, CardType.ACTION, [], 'Fan the Flames'),
    ];

    const user = userEvent.setup();

    renderWithProviders(
      <DeckCardList
        deckCards={deckCards}
        onRemoveCard={mockOnRemoveCard}
        onAddCard={mockOnAddCard}
      />
    );

    // Click on Statistics tab to view song counter
    const statsTab = screen.getByRole('button', { name: /statistics/i });
    await user.click(statsTab);

    // Song count should be visible in stats
    await waitFor(() => {
      const bodyText = document.body.textContent || '';
      expect(bodyText).toContain('♪');
      expect(bodyText).toContain('3'); // Song count
      expect(bodyText).toContain('5'); // Total actions
    });
  });

  it('should not count non-ACTION cards as songs even if they have song subtype', async () => {
    const deckCards: DeckCard[] = [
      createMockDeckCard('dc-1', 'card-1', 3, CardType.ACTION, ['song'], 'A Whole New World'),
      // This CHARACTER card has 'song' subtype but shouldn't be counted
      createMockDeckCard('dc-2', 'card-2', 2, CardType.CHARACTER, ['song'], 'Weird Character'),
    ];

    const user = userEvent.setup();

    renderWithProviders(
      <DeckCardList
        deckCards={deckCards}
        onRemoveCard={mockOnRemoveCard}
        onAddCard={mockOnAddCard}
      />
    );

    // Click on Statistics tab to view song counter
    const statsTab = screen.getByRole('button', { name: /statistics/i });
    await user.click(statsTab);

    // Only ACTION cards with song subtype should be counted
    // Total actions: 3
    // Songs: 3
    await waitFor(() => {
      const bodyText = document.body.textContent || '';
      expect(bodyText).toContain('♪');
      expect(bodyText).toContain('3'); // Both total actions and song count are 3
    });
  });

  it('should handle empty deck', async () => {
    const deckCards: DeckCard[] = [];

    renderWithProviders(
      <DeckCardList
        deckCards={deckCards}
        onRemoveCard={mockOnRemoveCard}
        onAddCard={mockOnAddCard}
      />
    );

    // Should show empty state
    expect(screen.getByText(/Click on a card to add it/i)).toBeInTheDocument();

    // No song count should be displayed
    const bodyText = document.body.textContent || '';
    expect(bodyText).not.toContain('♪');
  });

  it('should handle deck with only songs', async () => {
    const deckCards: DeckCard[] = [
      createMockDeckCard('dc-1', 'card-1', 4, CardType.ACTION, ['song'], 'Let It Go'),
      createMockDeckCard('dc-2', 'card-2', 4, CardType.ACTION, ['song'], 'Part of Your World'),
      createMockDeckCard('dc-3', 'card-3', 4, CardType.ACTION, ['song'], 'A Whole New World'),
    ];

    const user = userEvent.setup();

    renderWithProviders(
      <DeckCardList
        deckCards={deckCards}
        onRemoveCard={mockOnRemoveCard}
        onAddCard={mockOnAddCard}
      />
    );

    // Click on Statistics tab to view song counter
    const statsTab = screen.getByRole('button', { name: /statistics/i });
    await user.click(statsTab);

    // Total actions: 12
    // Songs: 12 (all actions are songs)
    await waitFor(() => {
      const bodyText = document.body.textContent || '';
      expect(bodyText).toContain('♪');
      expect(bodyText).toContain('12'); // Both total actions and song count are 12
    });
  });

  it('should handle single song card', async () => {
    const deckCards: DeckCard[] = [
      createMockDeckCard('dc-1', 'card-1', 1, CardType.ACTION, ['song'], 'A Whole New World'),
    ];

    const user = userEvent.setup();

    renderWithProviders(
      <DeckCardList
        deckCards={deckCards}
        onRemoveCard={mockOnRemoveCard}
        onAddCard={mockOnAddCard}
      />
    );

    // Click on Statistics tab to view song counter
    const statsTab = screen.getByRole('button', { name: /statistics/i });
    await user.click(statsTab);

    // Total actions: 1
    // Songs: 1
    await waitFor(() => {
      const bodyText = document.body.textContent || '';
      expect(bodyText).toContain('♪');
      expect(bodyText).toContain('1'); // Both total actions and song count are 1
    });
  });
});

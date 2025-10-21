import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DeckImageExporter } from './DeckImageExporter';
import type { DeckWithCards, DeckCollectionStats } from '@/types/deck.types';

// Mock html2canvas
vi.mock('html2canvas', () => ({
  default: vi.fn(() => {
    const canvas = document.createElement('canvas');
    canvas.toBlob = vi.fn((callback) => {
      const blob = new Blob(['fake-image'], { type: 'image/png' });
      callback(blob);
    });
    return Promise.resolve(canvas);
  }),
}));

// Mock image proxy
vi.mock('@/utils/imageProxy', () => ({
  getProxiedImageUrl: (url: string) => url,
}));

describe('DeckImageExporter', () => {
  const mockDeck: DeckWithCards = {
    id: 1,
    userId: 'user-1',
    name: 'Test Deck',
    description: 'Test description',
    format: 'Standard',
    colors: ['Amber', 'Amethyst'],
    isPublic: true,
    createdAt: '2024-01-01',
    updatedAt: '2024-01-01',
    deckCards: [
      {
        cardId: 1,
        quantity: 2,
        card: {
          globalId: 1,
          imageUrl: 'https://example.com/card1.jpg',
          cost: 3,
          inkwell: true,
          type: 'CHARACTER',
          rarity: 'COMMON',
          colors: ['Amber'],
          translations: [
            {
              language: 'en',
              name: 'Card One',
              fullName: 'Card One - Hero',
              version: 'Hero',
              imageUrl: 'https://example.com/card1.jpg',
            },
          ],
        },
      },
      {
        cardId: 2,
        quantity: 3,
        card: {
          globalId: 2,
          imageUrl: 'https://example.com/card2.jpg',
          cost: 1,
          inkwell: false,
          type: 'ACTION',
          rarity: 'RARE',
          colors: ['Amethyst'],
          translations: [
            {
              language: 'en',
              name: 'Card Two',
              fullName: 'Card Two - Action',
              version: 'Action',
              imageUrl: 'https://example.com/card2.jpg',
            },
          ],
        },
      },
    ],
  };

  beforeEach(() => {
    // Mock URL methods
    global.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
    global.URL.revokeObjectURL = vi.fn();
  });

  it('renders hidden preview element', () => {
    render(<DeckImageExporter deck={mockDeck} language="en" />);

    const preview = document.getElementById('deck-export-preview');
    expect(preview).toBeInTheDocument();
  });

  it('renders deck name in preview', () => {
    render(<DeckImageExporter deck={mockDeck} language="en" />);

    expect(screen.getByText('Test Deck')).toBeInTheDocument();
  });

  it('renders deck format and card count', () => {
    render(<DeckImageExporter deck={mockDeck} language="en" />);

    expect(screen.getByText('Standard')).toBeInTheDocument();
    expect(screen.getByText('5 cards')).toBeInTheDocument();
  });

  it('renders color icons for deck colors', () => {
    render(<DeckImageExporter deck={mockDeck} language="en" />);

    const colorIcons = screen.getAllByAltText(/Amber|Amethyst/);
    expect(colorIcons).toHaveLength(2);
  });

  it('renders cards in stack view mode by default', () => {
    render(<DeckImageExporter deck={mockDeck} language="en" />);

    const card1Images = screen.getAllByAltText(/Card One - Hero/);
    const card2Images = screen.getAllByAltText(/Card Two - Action/);

    expect(card1Images.length).toBeGreaterThanOrEqual(2);
    expect(card2Images.length).toBeGreaterThanOrEqual(3);
  });

  it('renders cards in badge view mode', () => {
    render(<DeckImageExporter deck={mockDeck} language="en" viewMode="badge" />);

    const card1Images = screen.getAllByAltText('Card One - Hero');
    const card2Images = screen.getAllByAltText('Card Two - Action');

    expect(card1Images).toHaveLength(1);
    expect(card2Images).toHaveLength(1);
  });

  it('renders cards in list view mode', () => {
    render(<DeckImageExporter deck={mockDeck} language="en" viewMode="list" />);

    expect(screen.getByText('Card One - Hero')).toBeInTheDocument();
    expect(screen.getByText('Card Two - Action')).toBeInTheDocument();
  });

  it('filters cards when exportOnlyMissing is true', () => {
    const collectionStats: DeckCollectionStats = {
      totalCards: 2,
      ownedCards: 1,
      missingCards: 1,
      collectionPercentage: 50,
      totalCost: 0,
      cards: [
        {
          cardId: 1,
          quantityInDeck: 2,
          quantityOwned: 2,
          foilQuantityOwned: 0,
          isMissing: false,
        },
        {
          cardId: 2,
          quantityInDeck: 3,
          quantityOwned: 1,
          foilQuantityOwned: 0,
          isMissing: true,
        },
      ],
    };

    render(
      <DeckImageExporter
        deck={mockDeck}
        language="en"
        viewMode="list"
        collectionStats={collectionStats}
        exportOnlyMissing={true}
      />
    );

    expect(screen.queryByText('Card One - Hero')).not.toBeInTheDocument();
    expect(screen.getByText('Card Two - Action')).toBeInTheDocument();
  });

  it('renders footer with LorcaHub branding', () => {
    render(<DeckImageExporter deck={mockDeck} language="en" />);

    expect(screen.getByText(/LorcaHub/)).toBeInTheDocument();
  });
});

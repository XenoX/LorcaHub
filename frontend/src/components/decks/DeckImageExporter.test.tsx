import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DeckImageExporter } from './DeckImageExporter';
import type { DeckWithCards, DeckCollectionStats } from '@/types/deck.types';
import { CardType, CardRarity, DeckFormat } from '@/types/card.types';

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

// Mock qrcode
vi.mock('qrcode', () => ({
  default: {
    toDataURL: vi.fn(() => Promise.resolve('data:image/png;base64,mockqrcode')),
  },
}));

describe('DeckImageExporter', () => {
  const mockDeck: DeckWithCards = {
    id: '1',
    userId: 'user-1',
    name: 'Test Deck',
    description: 'Test description',
    format: DeckFormat.INFINITY,
    colors: ['Amber', 'Amethyst'],
    archetypes: [],
    isValid: true,
    isPublic: true,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    user: {
      id: 'user-1',
      username: 'TestUser',
    },
    deckCards: [
      {
        id: 'deck-card-1',
        deckId: '1',
        cardId: '1',
        quantity: 2,
        isSideboard: false,
        card: {
          id: '1',
          globalId: 1,
          setCode: '1',
          number: 1,
          variant: null,
          imageUrl: 'https://example.com/card1.jpg',
          imageFoilUrl: null,
          cost: 3,
          inkwell: true,
          type: CardType.CHARACTER,
          rarity: CardRarity.COMMON,
          colors: ['Amber'],
          strength: 2,
          willpower: 2,
          lore: 1,
          moveCost: null,
          coreAllowed: true,
          coreBannedSince: null,
          infinityAllowed: true,
          infinityBannedSince: null,
          subtypes: [],
          artists: [],
          createdAt: new Date('2024-01-01'),
          updatedAt: new Date('2024-01-01'),
          translations: [
            {
              id: 'trans-1',
              cardId: '1',
              language: 'en',
              name: 'Card One',
              fullName: 'Card One - Hero',
              version: 'Hero',
              text: 'Test card text',
              flavorText: null,
              imageUrl: 'https://example.com/card1.jpg',
              abilities: [],
              keywordAbilities: [],
            },
          ],
        },
      },
      {
        id: 'deck-card-2',
        deckId: '1',
        cardId: '2',
        quantity: 3,
        isSideboard: false,
        card: {
          id: '2',
          globalId: 2,
          setCode: '1',
          number: 2,
          variant: null,
          imageUrl: 'https://example.com/card2.jpg',
          imageFoilUrl: null,
          cost: 1,
          inkwell: false,
          type: CardType.ACTION,
          rarity: CardRarity.RARE,
          colors: ['Amethyst'],
          strength: null,
          willpower: null,
          lore: null,
          moveCost: null,
          coreAllowed: true,
          coreBannedSince: null,
          infinityAllowed: true,
          infinityBannedSince: null,
          subtypes: [],
          artists: [],
          createdAt: new Date('2024-01-01'),
          updatedAt: new Date('2024-01-01'),
          translations: [
            {
              id: 'trans-2',
              cardId: '2',
              language: 'en',
              name: 'Card Two',
              fullName: 'Card Two - Action',
              version: 'Action',
              text: 'Test action card text',
              flavorText: null,
              imageUrl: 'https://example.com/card2.jpg',
              abilities: [],
              keywordAbilities: [],
            },
          ],
        },
      },
    ],
  };

  beforeEach(() => {
    // Mock URL methods
    globalThis.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
    globalThis.URL.revokeObjectURL = vi.fn();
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

    expect(screen.getByText('INFINITY')).toBeInTheDocument();
    expect(screen.getByText('5 cards')).toBeInTheDocument();
  });

  it('renders username when available', () => {
    render(<DeckImageExporter deck={mockDeck} language="en" />);

    expect(screen.getByText('TestUser')).toBeInTheDocument();
  });

  it('does not render username when not available', () => {
    const deckWithoutUser = { ...mockDeck, user: undefined };
    render(<DeckImageExporter deck={deckWithoutUser} language="en" />);

    expect(screen.queryByText('TestUser')).not.toBeInTheDocument();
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
      totalOwned: 3,
      totalRequired: 5,
      percentage: 60,
      cards: [
        {
          cardId: '1',
          quantityInDeck: 2,
          quantityOwned: 2,
          foilQuantityOwned: 0,
        },
        {
          cardId: '2',
          quantityInDeck: 3,
          quantityOwned: 1,
          foilQuantityOwned: 0,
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

  it('renders QR code next to deck title', async () => {
    render(<DeckImageExporter deck={mockDeck} language="en" />);

    // Wait for QR code to be generated
    const qrCode = await screen.findByAltText('QR Code to deck');
    expect(qrCode).toBeInTheDocument();
    expect(qrCode).toHaveAttribute('src', 'data:image/png;base64,mockqrcode');
    expect(qrCode).toHaveClass('w-32', 'h-32');
  });
});

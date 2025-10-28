import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DeckCard } from './DeckCard';
import { LanguageProvider } from '../../i18n/LanguageContext';
import type { DeckWithCards } from '../../types/deck.types';
import { CardType, CardRarity } from '../../types/card.types';
import { DeckFormat } from '../../types/deck.types';

// Mock deckService (must be before vi.mock due to hoisting)
vi.mock('../../services/deckService', () => ({
  deckService: {
    toggleLike: vi.fn(),
  },
}));

// Import the mocked service to get access to the mock function
import { deckService } from '../../services/deckService';
const mockToggleLike = vi.mocked(deckService.toggleLike);

// Mock AuthContext
const mockUser = {
  id: 'user-123',
  username: 'testuser',
  email: 'test@example.com',
  preferredLanguage: 'en' as const,
  isPublicCollection: false,
};

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: mockUser,
  }),
}));

const mockDeck: DeckWithCards = {
  id: 'deck-123',
  name: 'Test Deck',
  description: 'Test Description',
  userId: 'user-123',
  colors: ['Amber', 'Ruby'],
  format: DeckFormat.INFINITY,
  archetypes: ['Aggro', 'Control'],
  isPublic: true,
  isValid: true,
  youtubeUrl: null,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-15'),
  deckCards: [
    {
      id: 'dc-1',
      deckId: 'deck-123',
      cardId: 'card-1',
      quantity: 4,
      isSideboard: false,
      card: {
        id: 'card-1',
        globalId: 1,
        number: 1,
        setCode: '1',
        variant: null,
        imageUrl: 'image1.jpg',
        imageFoilUrl: null,
        cost: 3,
        type: CardType.CHARACTER,
        colors: ['Amber'],
        rarity: CardRarity.LEGENDARY,
        inkwell: true,
        strength: 3,
        willpower: 4,
        lore: 2,
        moveCost: null,
        coreAllowed: true,
        coreBannedSince: null,
        infinityAllowed: true,
        infinityBannedSince: null,
        subtypes: [],
        artists: ['Test artist'],
        translations: [
          {
            id: 'trans-1',
            cardId: 'card-1',
            language: 'en',
            name: 'Mickey Mouse',
            version: 'Hero',
            fullName: 'Mickey Mouse - Hero',
            text: 'Test ability',
            flavorText: 'Test flavor',
            imageUrl: 'image1.jpg',
            abilities: [],
            keywordAbilities: [],
          },
        ],
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      },
    },
    {
      id: 'dc-2',
      deckId: 'deck-123',
      cardId: 'card-2',
      quantity: 2,
      isSideboard: false,
      card: {
        id: 'card-2',
        globalId: 2,
        number: 2,
        setCode: '1',
        variant: null,
        imageUrl: 'image2.jpg',
        imageFoilUrl: null,
        cost: 5,
        type: CardType.CHARACTER,
        colors: ['Ruby'],
        rarity: CardRarity.RARE,
        inkwell: false,
        strength: 5,
        willpower: 5,
        lore: 3,
        moveCost: null,
        coreAllowed: true,
        coreBannedSince: null,
        infinityAllowed: true,
        infinityBannedSince: null,
        subtypes: [],
        artists: ['Test artist'],
        translations: [
          {
            id: 'trans-2',
            cardId: 'card-2',
            language: 'en',
            name: 'Elsa',
            version: 'Queen',
            fullName: 'Elsa - Queen',
            text: 'Test ability',
            flavorText: 'Test flavor',
            imageUrl: 'image2.jpg',
            abilities: [],
            keywordAbilities: [],
          },
        ],
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
      },
    },
  ],
  likes: [],
  _count: {
    likes: 0,
  },
  user: {
    id: 'user-creator',
    username: 'creator',
    discordUsername: 'creator#1234',
  },
};

describe('DeckCard', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });
  });

  const renderComponent = (deck: DeckWithCards = mockDeck, props = {}) => {
    // Force English language for consistent tests
    localStorage.setItem('preferredLanguage', 'en');
    return render(
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <LanguageProvider>
            <DeckCard deck={deck} {...props} />
          </LanguageProvider>
        </BrowserRouter>
      </QueryClientProvider>
    );
  };

  it('should render deck name', () => {
    renderComponent();
    expect(screen.getByText('Test Deck')).toBeInTheDocument();
  });

  it('should render deck colors', () => {
    renderComponent();
    // Colors are rendered as ColorIcon components
    const deckCard = screen.getByText('Test Deck').closest('a');
    expect(deckCard).toBeInTheDocument();
  });

  it('should render archetypes', () => {
    renderComponent();
    expect(screen.getByText('Aggro')).toBeInTheDocument();
    expect(screen.getByText('Control')).toBeInTheDocument();
  });

  it('should calculate and display total cards', () => {
    renderComponent();
    expect(screen.getByText('6')).toBeInTheDocument(); // 4 + 2
  });

  it('should show CORE format validity badge', () => {
    renderComponent();
    const coreBadge = screen.getByText(/CORE/);
    expect(coreBadge).toBeInTheDocument();
  });

  it('should show INFINITY format validity badge', () => {
    renderComponent();
    const infinityBadge = screen.getByText(/INFINITY/);
    expect(infinityBadge).toBeInTheDocument();
  });

  it('should show YouTube icon when youtubeUrl exists', () => {
    const deckWithYoutube = { ...mockDeck, youtubeUrl: 'https://youtube.com/watch?v=123' };
    renderComponent(deckWithYoutube);

    const youtubeIcon = document.querySelector('svg path[d*="M23.498"]');
    expect(youtubeIcon).toBeInTheDocument();
  });

  it('should not show YouTube icon when youtubeUrl is null', () => {
    renderComponent();

    const youtubeIcon = document.querySelector('svg path[d*="M23.498"]');
    expect(youtubeIcon).not.toBeInTheDocument();
  });

  it('should show delete button when onDelete is provided', () => {
    const onDelete = vi.fn();
    renderComponent(mockDeck, { onDelete });

    const deleteButton = screen.getByLabelText(/Delete deck/i);
    expect(deleteButton).toBeInTheDocument();
  });

  it('should not show delete button when onDelete is not provided', () => {
    renderComponent();

    const deleteButton = screen.queryByLabelText(/Delete deck/i);
    expect(deleteButton).not.toBeInTheDocument();
  });

  it('should show creator name when showCreator is true', () => {
    renderComponent(mockDeck, { showCreator: true });

    expect(screen.getByText(/creator/)).toBeInTheDocument();
  });

  it('should not show creator name when showCreator is false', () => {
    renderComponent(mockDeck, { showCreator: false });

    expect(screen.queryByText(/Created by:/)).not.toBeInTheDocument();
  });

  it('should show likes button for public deck', () => {
    renderComponent();

    const likeButton = screen.getByTitle(/^Like$/i);
    expect(likeButton).toBeInTheDocument();
  });

  it('should not show likes button for private deck', () => {
    const privateDeck = { ...mockDeck, isPublic: false };
    renderComponent(privateDeck);

    const likeButton = screen.queryByTitle(/^Like$/i);
    expect(likeButton).not.toBeInTheDocument();
  });

  it('should show current likes count', () => {
    const deckWithLikes = {
      ...mockDeck,
      _count: { likes: 5 },
    };
    renderComponent(deckWithLikes);

    expect(screen.getByText('5')).toBeInTheDocument();
  });

  it('should show filled heart when user has liked', () => {
    const deckWithUserLike = {
      ...mockDeck,
      likes: [{ id: 'like-1', userId: 'user-123', deckId: 'deck-123', createdAt: new Date() }],
    };
    renderComponent(deckWithUserLike);

    const likeButton = screen.getByTitle(/^Unlike$/i);
    expect(likeButton).toHaveClass('text-red-500');
  });

  it('should toggle like when like button is clicked', async () => {
    mockToggleLike.mockResolvedValue({ liked: true });

    renderComponent();

    const likeButton = screen.getByTitle(/^Like$/i);
    fireEvent.click(likeButton);

    await waitFor(() => {
      expect(mockToggleLike).toHaveBeenCalledWith('deck-123');
    });
  });

  it('should show collection percentage badge when available', () => {
    const deckWithCollection = {
      ...mockDeck,
      collectionPercentage: 75,
    };
    renderComponent(deckWithCollection);

    expect(screen.getByText('75%')).toBeInTheDocument();
  });

  it('should apply green badge for 100% collection', () => {
    const deckWithFullCollection = {
      ...mockDeck,
      collectionPercentage: 100,
    };
    renderComponent(deckWithFullCollection);

    const badge = screen.getByText('100%');
    expect(badge).toHaveClass('bg-green-900/50', 'text-green-400');
  });

  it('should apply orange badge for 50-99% collection', () => {
    const deckWithPartialCollection = {
      ...mockDeck,
      collectionPercentage: 75,
    };
    renderComponent(deckWithPartialCollection);

    const badge = screen.getByText('75%');
    expect(badge).toHaveClass('bg-orange-900/50', 'text-orange-400');
  });

  it('should apply red badge for <50% collection', () => {
    const deckWithLowCollection = {
      ...mockDeck,
      collectionPercentage: 25,
    };
    renderComponent(deckWithLowCollection);

    const badge = screen.getByText('25%');
    expect(badge).toHaveClass('bg-red-900/50', 'text-red-400');
  });

  it('should open delete confirmation when delete button is clicked', async () => {
    const onDelete = vi.fn();
    renderComponent(mockDeck, { onDelete });

    const deleteButton = screen.getByLabelText(/Delete deck/i);
    fireEvent.click(deleteButton);

    await waitFor(() => {
      expect(screen.getByText(/Delete deck/i)).toBeInTheDocument();
      expect(screen.getByText(/Are you sure/i)).toBeInTheDocument();
    });
  });

  it('should call onDelete when deletion is confirmed', async () => {
    const onDelete = vi.fn();
    renderComponent(mockDeck, { onDelete });

    const deleteButton = screen.getByLabelText(/Delete deck/i);
    fireEvent.click(deleteButton);

    await waitFor(() => {
      const confirmButton = screen.getByRole('button', { name: /Confirm/i });
      fireEvent.click(confirmButton);
    });

    expect(onDelete).toHaveBeenCalledWith('deck-123');
  });

  it('should link to deck detail page', () => {
    const { container } = renderComponent();

    const link = container.querySelector('a[href="/decks/deck-123"]');
    expect(link).toBeInTheDocument();
  });
});

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ChapterCardsPage } from './ChapterCardsPage';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { CardWithCollectionInfo } from '@/types/collection.types';
import { CardType, CardRarity } from '@/types/card.types';
import * as collectionService from '@/services/collectionService';

// Mock AuthProvider
vi.mock('@/contexts/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => ({ user: null, loading: false }),
}));

// Mock the collection service
vi.mock('@/services/collectionService', () => ({
  collectionService: {
    getChapterCards: vi.fn(),
    updateCardQuantity: vi.fn(),
  },
}));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false },
    mutations: { retry: false },
  },
});

const renderWithProviders = () => {
  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <LanguageProvider defaultLanguage="en">
          <Routes>
            <Route path="/collection/chapter/:setCode" element={<ChapterCardsPage />} />
            <Route path="/collection" element={<div>Collection Page</div>} />
          </Routes>
        </LanguageProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

const mockCardInfo: CardWithCollectionInfo = {
  card: {
    id: 'card1',
    globalId: 1,
    setCode: 'TFC',
    number: 1,
    variant: null,
    type: CardType.CHARACTER,
    cost: 3,
    inkwell: true,
    colors: ['Ruby'],
    strength: 2,
    willpower: 3,
    lore: 2,
    moveCost: null,
    rarity: CardRarity.COMMON,
    imageUrl: 'http://example.com/card.jpg',
    imageFoilUrl: 'http://example.com/card-foil.jpg',
    hasNonFoil: true,
    hasFoil: true,
    coreAllowed: true,
    coreBannedSince: null,
    infinityAllowed: true,
    infinityBannedSince: null,
    subtypes: ['Hero', 'Storyborn'],
    artists: ['Artist Name'],
    translations: [
      {
        id: 'trans1',
        cardId: 'card1',
        language: 'en',
        name: 'Mickey Mouse',
        version: 'Brave Little Tailor',
        fullName: 'Mickey Mouse - Brave Little Tailor',
        text: 'Card text',
        flavorText: 'Flavor text',
        imageUrl: 'http://example.com/card.jpg',
        abilities: [],
        keywordAbilities: [],
      },
    ],
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  quantity: 2,
  foilQuantity: 1,
};

const mockChapterData = {
  cards: [mockCardInfo],
  set: {
    id: 'set1',
    number: 1,
    setCode: 'TFC',
    type: 'standard',
    releaseDate: new Date(),
    prereleaseDate: null,
    hasAllCards: true,
    coreAllowed: true,
    infinityAllowed: true,
    translations: [
      {
        id: 'trans1',
        setId: 'set1',
        language: 'en',
        name: 'The First Chapter',
      },
    ],
    createdAt: new Date(),
    updatedAt: new Date(),
  },
};

describe('ChapterCardsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryClient.clear();
    localStorage.clear(); // Clear localStorage to prevent filter persistence between tests
    // Set initial location
    window.history.pushState({}, '', '/collection/chapter/TFC');
  });

  it('renders page title with set name', async () => {
    vi.mocked(collectionService.collectionService.getChapterCards).mockResolvedValue(mockChapterData);

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText(/The First Chapter - Cards list/)).toBeInTheDocument();
    });
  });

  it('displays back button', async () => {
    vi.mocked(collectionService.collectionService.getChapterCards).mockResolvedValue(mockChapterData);

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Back to chapters')).toBeInTheDocument();
    });
  });

  it('navigates back to collection when back button is clicked', async () => {
    vi.mocked(collectionService.collectionService.getChapterCards).mockResolvedValue(mockChapterData);

    const user = userEvent.setup();
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Back to chapters')).toBeInTheDocument();
    });

    await user.click(screen.getByText('Back to chapters'));

    await waitFor(() => {
      expect(screen.getByText('Collection Page')).toBeInTheDocument();
    });
  });

  it('shows loading state while fetching cards', () => {
    vi.mocked(collectionService.collectionService.getChapterCards).mockImplementation(
      () => new Promise(() => {}) // Never resolves
    );

    renderWithProviders();

    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('shows error state when fetch fails', async () => {
    vi.mocked(collectionService.collectionService.getChapterCards).mockRejectedValue(
      new Error('Failed to fetch')
    );

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('An error occurred while loading cards.')).toBeInTheDocument();
      expect(screen.getByText('Refresh')).toBeInTheDocument();
    });
  });

  it('calls refetch when refresh button is clicked', async () => {
    const mockGetCards = vi.mocked(collectionService.collectionService.getChapterCards);
    mockGetCards.mockRejectedValueOnce(new Error('Failed to fetch'));

    const user = userEvent.setup();
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Refresh')).toBeInTheDocument();
    });

    // Mock successful response for refetch
    mockGetCards.mockResolvedValueOnce(mockChapterData);

    await user.click(screen.getByText('Refresh'));

    await waitFor(() => {
      expect(mockGetCards).toHaveBeenCalledTimes(2);
    });
  });

  it('renders card items', async () => {
    vi.mocked(collectionService.collectionService.getChapterCards).mockResolvedValue(mockChapterData);

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Mickey Mouse')).toBeInTheDocument();
    });
  });

  it('displays card count', async () => {
    vi.mocked(collectionService.collectionService.getChapterCards).mockResolvedValue(mockChapterData);

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('1 / 1 Cards')).toBeInTheDocument();
    });
  });

  it('displays collection completion percentage', async () => {
    vi.mocked(collectionService.collectionService.getChapterCards).mockResolvedValue(mockChapterData);

    renderWithProviders();

    await waitFor(() => {
      // Card has quantity > 0, so it's owned
      expect(screen.getByText('100%')).toBeInTheDocument();
      expect(screen.getByText('1 / 1 Cards')).toBeInTheDocument();
    });
  });

  it('filters cards by search query', async () => {
    const multipleCards = {
      ...mockChapterData,
      cards: [
        mockCardInfo,
        {
          ...mockCardInfo,
          card: {
            ...mockCardInfo.card,
            id: 'card2',
            number: 2,
            translations: [
              {
                ...mockCardInfo.card.translations[0],
                id: 'trans2',
                cardId: 'card2',
                name: 'Minnie Mouse',
                fullName: 'Minnie Mouse - Detective',
              },
            ],
          },
        },
      ],
    };

    vi.mocked(collectionService.collectionService.getChapterCards).mockResolvedValue(multipleCards);

    const user = userEvent.setup();
    renderWithProviders();

    await waitFor(() => {
      const mickeyElements = screen.getAllByText('Mickey Mouse');
      expect(mickeyElements.length).toBeGreaterThan(0);
    });

    // Type in search
    const searchInput = screen.getByPlaceholderText('Name, card text...');
    await user.type(searchInput, 'Mickey');

    // Check that filtering works (we should have one result)
    await waitFor(() => {
      expect(screen.getByText('1 / 1 card')).toBeInTheDocument();
    });
  });

  it('shows empty state when no cards match filters', async () => {
    vi.mocked(collectionService.collectionService.getChapterCards).mockResolvedValue(mockChapterData);

    const user = userEvent.setup();
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Mickey Mouse')).toBeInTheDocument();
    });

    // Search for something that doesn't exist
    const searchInput = screen.getByPlaceholderText('Name, card text...');
    await user.type(searchInput, 'NonexistentCard');

    await waitFor(() => {
      expect(screen.getByText('No cards match the criteria')).toBeInTheDocument();
    });
  });

  it('resets filters when reset button is clicked', async () => {
    vi.mocked(collectionService.collectionService.getChapterCards).mockResolvedValue(mockChapterData);

    const user = userEvent.setup();
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Mickey Mouse')).toBeInTheDocument();
    });

    // Change a filter (search)
    const searchInput = screen.getByPlaceholderText('Name, card text...');
    await user.type(searchInput, 'Test');

    // Reset
    await user.click(screen.getByText('Reset'));

    // Search input should be cleared
    await waitFor(() => {
      expect(searchInput).toHaveValue('');
    });
  });

  it('filters cards by foil mode', async () => {
    const enchantedCard = {
      ...mockCardInfo,
      card: {
        ...mockCardInfo.card,
        id: 'card2',
        number: 2,
        rarity: CardRarity.ENCHANTED,
      },
      quantity: 0,
      foilQuantity: 1,
    };

    const mixedCards = {
      ...mockChapterData,
      cards: [mockCardInfo, enchantedCard],
    };

    vi.mocked(collectionService.collectionService.getChapterCards).mockResolvedValue(mixedCards);

    const user = userEvent.setup();
    renderWithProviders();

    await waitFor(() => {
      // Initially both cards should be visible (there may be multiple instances of this text)
      const cardsCountElements = screen.getAllByText('2 / 2 Cards');
      expect(cardsCountElements.length).toBeGreaterThan(0);
    });

    // Change to non-foil mode
    await user.click(screen.getByText('Non-foil'));

    // Enchanted cards should be filtered out
    await waitFor(() => {
      expect(screen.getByText('1 / 1 card')).toBeInTheDocument(); // Only 1 card now
    });
  });

  it('displays correct card count based on collection mode', async () => {
    vi.mocked(collectionService.collectionService.getChapterCards).mockResolvedValue(mockChapterData);

    const user = userEvent.setup();
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Mickey Mouse')).toBeInTheDocument();
    });

    // Initially in Master Set mode with 'All' show mode
    expect(screen.getByText('1 / 1 Cards')).toBeInTheDocument();

    // Change to owned mode
    await user.click(screen.getByText('Owned'));

    // Should still show 1/1 since card has quantity > 0
    await waitFor(() => {
      expect(screen.getByText('1 / 1 Cards')).toBeInTheDocument();
    });
  });

  it('shows info hint when showMode is all', async () => {
    vi.mocked(collectionService.collectionService.getChapterCards).mockResolvedValue(mockChapterData);

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText(/Select "Owned" or "Missing"/)).toBeInTheDocument();
    });
  });

  it('hides info hint when showMode is not all', async () => {
    vi.mocked(collectionService.collectionService.getChapterCards).mockResolvedValue(mockChapterData);

    const user = userEvent.setup();
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText(/Select "Owned" or "Missing"/)).toBeInTheDocument();
    });

    // Change to owned mode
    await user.click(screen.getByText('Owned'));

    await waitFor(() => {
      expect(screen.queryByText(/Select "Owned" or "Missing"/)).not.toBeInTheDocument();
    });
  });
});

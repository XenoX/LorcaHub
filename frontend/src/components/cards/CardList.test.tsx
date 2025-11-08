import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { CardList } from './CardList';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { ProxyProvider } from '@/contexts/ProxyContext';
import * as cardService from '@/services/cardService';
import type { Card } from '@/types/card.types';
import { CardType, CardRarity } from '@/types/card.types';

// Mock card service
vi.mock('@/services/cardService', () => ({
  cardService: {
    searchCards: vi.fn(),
  },
}));

// Mock AuthContext
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    isAuthenticated: false,
    loading: false,
  }),
}));

const mockCards: Card[] = [
  {
    id: '1',
    globalId: 1,
    type: CardType.CHARACTER,
    colors: ['Amber'],
    cost: 3,
    inkwell: true,
    strength: 2,
    willpower: 3,
    lore: 1,
    rarity: CardRarity.COMMON,
    setCode: 'TFC',
    number: 1,
    variant: null,
    moveCost: null,
    imageUrl: 'https://example.com/mickey.jpg',
    imageFoilUrl: null,
    hasNonFoil: true,
    hasFoil: false,
    artists: ['Artist Name'],
    subtypes: ['Hero'],
    coreAllowed: true,
    infinityAllowed: true,
    coreBannedSince: null,
    infinityBannedSince: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    translations: [
      {
        id: '1',
        cardId: '1',
        language: 'en',
        name: 'Mickey Mouse',
        version: 'Brave Little Tailor',
        fullName: 'Mickey Mouse - Brave Little Tailor',
        text: 'Card text',
        flavorText: 'Flavor text',
        imageUrl: 'https://example.com/mickey.jpg',
        abilities: [],
        keywordAbilities: [],
        story: 'Mickey Mouse',
      },
    ],
  },
];

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
    },
  });

const renderWithProviders = (ui: React.ReactElement) => {
  const queryClient = createTestQueryClient();
  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <LanguageProvider defaultLanguage="en">
          <ProxyProvider>{ui}</ProxyProvider>
        </LanguageProvider>
      </QueryClientProvider>
    </MemoryRouter>
  );
};

describe('CardList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(cardService.cardService.searchCards).mockResolvedValue({
      cards: mockCards,
      total: 1,
      limit: 40,
      offset: 0,
    });
  });

  it('renders page title and subtitle', async () => {
    renderWithProviders(<CardList />);

    expect(screen.getByText('Lorcana Collection')).toBeInTheDocument();
    expect(
      screen.getByText('Explore all Disney Lorcana cards')
    ).toBeInTheDocument();
  });

  it('displays loading state initially', () => {
    renderWithProviders(<CardList />);
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('renders cards after loading', async () => {
    renderWithProviders(<CardList />);

    await waitFor(() => {
      expect(screen.getByAltText('Mickey Mouse - Brave Little Tailor')).toBeInTheDocument();
    });
  });

  it('displays card count', async () => {
    renderWithProviders(<CardList />);

    await waitFor(() => {
      expect(screen.getByText(/1.*card found/i)).toBeInTheDocument();
    });
  });

  it('renders filter component', () => {
    renderWithProviders(<CardList />);
    expect(screen.getByText('Filters')).toBeInTheDocument();
  });

  it('calls searchCards with correct initial filters', async () => {
    renderWithProviders(<CardList />);

    await waitFor(() => {
      expect(cardService.cardService.searchCards).toHaveBeenCalledWith(
        expect.objectContaining({
          language: 'en',
          limit: 40,
          offset: 0,
          sortOrder: 'ASC',
        })
      );
    });
  });

  it('opens modal when card is clicked', async () => {
    const user = userEvent.setup();
    renderWithProviders(<CardList />);

    await waitFor(() => {
      expect(screen.getByAltText('Mickey Mouse - Brave Little Tailor')).toBeInTheDocument();
    });

    const cardImage = screen.getByAltText('Mickey Mouse - Brave Little Tailor');
    const cardContainer = cardImage.closest('div');
    await user.click(cardContainer!);

    // Modal should show card details - check for the fullName in the modal heading
    await waitFor(() => {
      const modalHeading = screen.getByText('Mickey Mouse - Brave Little Tailor');
      expect(modalHeading.tagName).toBe('H2');
    });
  });

  it('closes modal when X button is clicked', async () => {
    const user = userEvent.setup();
    renderWithProviders(<CardList />);

    await waitFor(() => {
      expect(screen.getByAltText('Mickey Mouse - Brave Little Tailor')).toBeInTheDocument();
    });

    // Open modal
    const cardImage = screen.getByAltText('Mickey Mouse - Brave Little Tailor');
    const cardContainer = cardImage.closest('div');
    await user.click(cardContainer!);

    // Wait for modal to appear
    await waitFor(() => {
      const modalHeading = screen.getByRole('heading', { name: 'Mickey Mouse - Brave Little Tailor' });
      expect(modalHeading).toBeInTheDocument();
    });

    // Close modal
    const closeButton = screen.getByText('×');
    await user.click(closeButton);

    // Wait for modal to disappear
    await waitFor(() => {
      const modalHeading = screen.queryByRole('heading', { name: 'Mickey Mouse - Brave Little Tailor' });
      expect(modalHeading).not.toBeInTheDocument();
    });
  });

  it('shows "Load More" button when there are more cards', async () => {
    vi.mocked(cardService.cardService.searchCards).mockResolvedValue({
      cards: mockCards,
      total: 100,
      limit: 40,
      offset: 0,
    });

    renderWithProviders(<CardList />);

    await waitFor(() => {
      expect(screen.getByText(/Load More/i)).toBeInTheDocument();
    });
  });

  it('hides "Load More" button when all cards are loaded', async () => {
    vi.mocked(cardService.cardService.searchCards).mockResolvedValue({
      cards: mockCards,
      total: 1,
      limit: 40,
      offset: 0,
    });

    renderWithProviders(<CardList />);

    await waitFor(() => {
      expect(screen.queryByText(/Load More/i)).not.toBeInTheDocument();
    });
  });

  it('displays error message on API error', async () => {
    vi.mocked(cardService.cardService.searchCards).mockRejectedValue(
      new Error('API Error')
    );

    renderWithProviders(<CardList />);

    await waitFor(() => {
      expect(
        screen.getByText('An error occurred while loading cards.')
      ).toBeInTheDocument();
    });
  });

  it('shows fallback notice for non-English languages', async () => {
    vi.mocked(cardService.cardService.searchCards).mockResolvedValue({
      cards: mockCards,
      total: 1,
      limit: 40,
      offset: 0,
    });

    const queryClient = createTestQueryClient();
    render(
      <MemoryRouter>
        <QueryClientProvider client={queryClient}>
          <LanguageProvider defaultLanguage="fr">
            <ProxyProvider>
              <CardList />
            </ProxyProvider>
          </LanguageProvider>
        </QueryClientProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Certaines cartes sont affichées en anglais/i)
      ).toBeInTheDocument();
    });
  });

  it('renders cards per page selector with default value', async () => {
    const user = userEvent.setup();
    renderWithProviders(<CardList />);

    // Open the dropdown
    const dropdownButton = screen.getByText(/Display options/i);
    await user.click(dropdownButton);

    const selector = screen.getByLabelText(/Cards per page/i);
    expect(selector).toBeInTheDocument();
    expect(selector).toHaveValue('40');
  });

  it('renders all cards per page options', async () => {
    const user = userEvent.setup();
    renderWithProviders(<CardList />);

    // Open the dropdown
    const dropdownButton = screen.getByText(/Display options/i);
    await user.click(dropdownButton);

    const selector = screen.getByLabelText(/Cards per page/i) as HTMLSelectElement;
    const options = Array.from(selector.options).map(opt => opt.value);

    expect(options).toEqual(['40', '80', '120', '160']);
  });

  it('changes cards per page and triggers new search', async () => {
    const user = userEvent.setup();
    renderWithProviders(<CardList />);

    // Wait for initial load
    await waitFor(() => {
      expect(cardService.cardService.searchCards).toHaveBeenCalledWith(
        expect.objectContaining({
          limit: 40,
        })
      );
    });

    // Open the dropdown
    const dropdownButton = screen.getByText(/Display options/i);
    await user.click(dropdownButton);

    // Change limit to 80
    const selector = screen.getByLabelText(/Cards per page/i);
    await user.selectOptions(selector, '80');

    // Verify new search is triggered with new limit
    await waitFor(() => {
      expect(cardService.cardService.searchCards).toHaveBeenCalledWith(
        expect.objectContaining({
          limit: 80,
          offset: 0,
        })
      );
    });
  });

  it('changes cards per page from 80 to 120 and triggers new search', async () => {
    const user = userEvent.setup();
    vi.mocked(cardService.cardService.searchCards).mockResolvedValue({
      cards: mockCards,
      total: 150,
      limit: 80,
      offset: 0,
    });

    renderWithProviders(<CardList />);

    // Wait for initial load
    await waitFor(() => {
      expect(cardService.cardService.searchCards).toHaveBeenCalled();
    });

    // Open the dropdown
    const dropdownButton = screen.getByText(/Display options/i);
    await user.click(dropdownButton);

    // Change limit to 120
    const selector = screen.getByLabelText(/Cards per page/i);
    await user.selectOptions(selector, '120');

    // Verify new search is triggered with new limit
    await waitFor(() => {
      expect(cardService.cardService.searchCards).toHaveBeenCalledWith(
        expect.objectContaining({
          limit: 120,
          offset: 0,
        })
      );
    });
  });

  it('displays cards per page label', async () => {
    const user = userEvent.setup();
    renderWithProviders(<CardList />);

    // Open the dropdown
    const dropdownButton = screen.getByText(/Display options/i);
    await user.click(dropdownButton);

    expect(screen.getByText(/Cards per page/i)).toBeInTheDocument();
  });

  it('reduces displayed cards when changing from 80 to 40', async () => {
    const user = userEvent.setup();

    // Create 80 mock cards
    const manyCards: Card[] = Array.from({ length: 80 }, (_, i) => ({
      id: `${i + 1}`,
      globalId: i + 1,
      type: CardType.CHARACTER,
      colors: ['Amber'],
      cost: 3,
      inkwell: true,
      strength: 2,
      willpower: 3,
      lore: 1,
      rarity: CardRarity.COMMON,
      setCode: 'TFC',
      number: i + 1,
      variant: null,
      moveCost: null,
      imageUrl: `https://example.com/card${i + 1}.jpg`,
      imageFoilUrl: null,
    hasNonFoil: true,
    hasFoil: false,
      artists: ['Artist Name'],
      subtypes: ['Hero'],
      coreAllowed: true,
      infinityAllowed: true,
      coreBannedSince: null,
      infinityBannedSince: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      translations: [
        {
          id: `${i + 1}`,
          cardId: `${i + 1}`,
          language: 'en',
          name: `Card ${i + 1}`,
          version: 'Title',
          fullName: `Card ${i + 1} - Title`,
          text: 'Card text',
          flavorText: 'Flavor text',
          imageUrl: `https://example.com/card${i + 1}.jpg`,
          abilities: [],
          keywordAbilities: [],
          story: 'Test Story',
        },
      ],
    }));

    // Initial load with 40 cards (default)
    vi.mocked(cardService.cardService.searchCards).mockResolvedValue({
      cards: manyCards.slice(0, 40),
      total: 150,
      limit: 40,
      offset: 0,
    });

    renderWithProviders(<CardList />);

    // Wait for initial 40 cards to load
    await waitFor(() => {
      const cardImages = screen.getAllByAltText(/Card \d+ - Title/);
      expect(cardImages.length).toBe(40);
    });

    // Open the dropdown
    const dropdownButton = screen.getByText(/Display options/i);
    await user.click(dropdownButton);

    // Change limit to 80
    const selector = screen.getByLabelText(/Cards per page/i);

    // Mock the response with 80 cards
    vi.mocked(cardService.cardService.searchCards).mockResolvedValue({
      cards: manyCards,
      total: 150,
      limit: 80,
      offset: 0,
    });

    await user.selectOptions(selector, '80');

    // Wait for 80 cards to load
    await waitFor(() => {
      const cardImages = screen.getAllByAltText(/Card \d+ - Title/);
      expect(cardImages.length).toBe(80);
    });

    // Now change limit back to 40
    vi.mocked(cardService.cardService.searchCards).mockResolvedValue({
      cards: manyCards.slice(0, 40),
      total: 150,
      limit: 40,
      offset: 0,
    });

    await user.selectOptions(selector, '40');

    // Verify only 40 cards are displayed
    await waitFor(() => {
      const cardImages = screen.getAllByAltText(/Card \d+ - Title/);
      expect(cardImages.length).toBe(40);
    });

    // Verify the search was called with the new limit
    expect(cardService.cardService.searchCards).toHaveBeenCalledWith(
      expect.objectContaining({
        limit: 40,
        offset: 0,
      })
    );
  });

  describe('Sort Order', () => {
    it('renders sort button with ascending icon by default', async () => {
      const user = userEvent.setup();
      renderWithProviders(<CardList />);

      // Open the dropdown
      const dropdownButton = screen.getByText(/Display options/i);
      await user.click(dropdownButton);

      // Find the ascending button (should be highlighted)
      const ascendingButton = screen.getByText(/Ascending/i);
      expect(ascendingButton).toBeInTheDocument();
      expect(ascendingButton.parentElement?.textContent).toContain('↑');
    });

    it('calls searchCards with ASC sort order by default', async () => {
      renderWithProviders(<CardList />);

      await waitFor(() => {
        expect(cardService.cardService.searchCards).toHaveBeenCalledWith(
          expect.objectContaining({
            sortOrder: 'ASC',
          })
        );
      });
    });

    it('toggles sort order from ASC to DESC when clicked', async () => {
      const user = userEvent.setup();
      renderWithProviders(<CardList />);

      // Wait for initial load
      await waitFor(() => {
        expect(cardService.cardService.searchCards).toHaveBeenCalled();
      });

      // Open the dropdown
      const dropdownButton = screen.getByText(/Display options/i);
      await user.click(dropdownButton);

      // Click descending button
      const descendingButton = screen.getByText(/Descending/i);
      await user.click(descendingButton);

      // Verify searchCards was called with DESC
      await waitFor(() => {
        expect(cardService.cardService.searchCards).toHaveBeenCalledWith(
          expect.objectContaining({
            sortOrder: 'DESC',
          })
        );
      });
    });

    it('toggles sort order from DESC to ASC when clicked again', async () => {
      const user = userEvent.setup();
      renderWithProviders(<CardList />);

      // Wait for initial load
      await waitFor(() => {
        expect(cardService.cardService.searchCards).toHaveBeenCalled();
      });

      // Open the dropdown
      const dropdownButton = screen.getByText(/Display options/i);
      await user.click(dropdownButton);

      // Click descending button to change to DESC
      const descendingButton = screen.getByText(/Descending/i);
      await user.click(descendingButton);

      await waitFor(() => {
        expect(cardService.cardService.searchCards).toHaveBeenCalledWith(
          expect.objectContaining({
            sortOrder: 'DESC',
          })
        );
      });

      // Click ascending button to change back to ASC
      const ascendingButton = screen.getByText(/Ascending/i);
      await user.click(ascendingButton);

      // Verify searchCards was called with ASC
      await waitFor(() => {
        expect(cardService.cardService.searchCards).toHaveBeenCalledWith(
          expect.objectContaining({
            sortOrder: 'ASC',
          })
        );
      });
    });

    it('resets offset when sort order changes', async () => {
      const user = userEvent.setup();

      // Set up initial state with offset > 0
      vi.mocked(cardService.cardService.searchCards).mockResolvedValue({
        cards: mockCards,
        total: 100,
        limit: 40,
        offset: 40,
      });

      renderWithProviders(<CardList />);

      // Wait for initial load
      await waitFor(() => {
        expect(cardService.cardService.searchCards).toHaveBeenCalled();
      });

      // Open the dropdown
      const dropdownButton = screen.getByText(/Display options/i);
      await user.click(dropdownButton);

      // Click descending button
      const descendingButton = screen.getByText(/Descending/i);
      await user.click(descendingButton);

      // Verify searchCards was called with offset: 0
      await waitFor(() => {
        expect(cardService.cardService.searchCards).toHaveBeenCalledWith(
          expect.objectContaining({
            sortOrder: 'DESC',
            offset: 0,
          })
        );
      });
    });
  });
});

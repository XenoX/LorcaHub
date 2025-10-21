import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DecksPage } from './DecksPage';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../i18n/LanguageContext';
import { AuthProvider } from '../contexts/AuthContext';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DECK_ARCHETYPES, DeckFormat } from '../types/deck.types';

// Mock deckService
vi.mock('../services/deckService', () => ({
  deckService: {
    getAllDecks: vi.fn(),
    getPublicDecks: vi.fn(),
    deleteDeck: vi.fn(),
    toggleLike: vi.fn(),
  },
}));

// Mock AuthContext
vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'user1',
      username: 'testuser',
      email: 'test@test.com',
    },
    loading: false,
  }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// Mock data
const mockDecks = [
  {
    id: '1',
    userId: 'user1',
    name: 'Aggro Ruby',
    format: DeckFormat.INFINITY,
    colors: ['Ruby'],
    archetypes: ['Aggro'],
    isValid: true,
    isPublic: false,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    deckCards: [],
  },
  {
    id: '2',
    userId: 'user1',
    name: 'Control Sapphire',
    format: DeckFormat.CORE,
    colors: ['Sapphire'],
    archetypes: ['Control'],
    isValid: true,
    isPublic: false,
    createdAt: new Date('2024-01-02'),
    updatedAt: new Date('2024-01-02'),
    deckCards: [],
  },
  {
    id: '3',
    userId: 'user1',
    name: 'Midrange Amber Steel',
    format: DeckFormat.INFINITY,
    colors: ['Amber', 'Steel'],
    archetypes: ['Midrange', 'Competitive'],
    isValid: true,
    isPublic: false,
    createdAt: new Date('2024-01-03'),
    updatedAt: new Date('2024-01-03'),
    deckCards: [],
  },
  {
    id: '4',
    userId: 'user1',
    name: 'Combo Emerald',
    format: DeckFormat.CORE,
    colors: ['Emerald'],
    archetypes: ['Combo', 'Fun'],
    isValid: true,
    isPublic: false,
    createdAt: new Date('2024-01-04'),
    updatedAt: new Date('2024-01-04'),
    deckCards: [],
  },
];

const mockPublicDecks = [
  {
    id: '5',
    userId: 'user2',
    name: 'Public Aggro Deck',
    format: DeckFormat.INFINITY,
    colors: ['Ruby', 'Amber'],
    archetypes: ['Aggro', 'Budget'],
    isValid: true,
    isPublic: true,
    createdAt: new Date('2024-01-05'),
    updatedAt: new Date('2024-01-05'),
    deckCards: [],
    user: {
      id: 'user2',
      username: 'player2',
    },
    _count: {
      likes: 5,
    },
    likes: [],
  },
  {
    id: '6',
    userId: 'user3',
    name: 'Public Control Deck',
    format: DeckFormat.CORE,
    colors: ['Sapphire', 'Steel'],
    archetypes: ['Control', 'Competitive'],
    isValid: true,
    isPublic: true,
    createdAt: new Date('2024-01-06'),
    updatedAt: new Date('2024-01-06'),
    deckCards: [],
    user: {
      id: 'user3',
      username: 'player3',
    },
    _count: {
      likes: 3,
    },
    likes: [],
  },
];

const renderWithProviders = (component: React.ReactElement) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/decks']} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <LanguageProvider defaultLanguage="en">
          <AuthProvider>{component}</AuthProvider>
        </LanguageProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
};

describe('DecksPage - Tag Filters', () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    const { deckService } = await import('../services/deckService');

    // Mock getAllDecks with pagination and filtering
    vi.mocked(deckService.getAllDecks).mockImplementation((params) => {
      let filtered = mockDecks;

      // Filter by format
      if (params.format) {
        filtered = filtered.filter(deck => deck.format === params.format);
      }

      // Filter by colors - hybrid approach
      if (params.colors && params.colors.length > 0) {
        const colorOrder = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
        const sortedParamsColors = [...params.colors].sort((a, b) => colorOrder.indexOf(a) - colorOrder.indexOf(b));

        if (params.colors.length <= 2) {
          // Exclusive: exact match for 1-2 colors
          filtered = filtered.filter(deck => {
            const sortedDeckColors = [...deck.colors].sort((a, b) => colorOrder.indexOf(a) - colorOrder.indexOf(b));
            return JSON.stringify(sortedDeckColors) === JSON.stringify(sortedParamsColors);
          });
        } else {
          // Inclusive: at least one color matches for 3+ colors
          filtered = filtered.filter(deck =>
            deck.colors.some(color => params.colors!.includes(color))
          );
        }
      }

      // Filter by archetypes
      if (params.archetypes && params.archetypes.length > 0) {
        filtered = filtered.filter(deck =>
          deck.archetypes.some(archetype => params.archetypes!.includes(archetype))
        );
      }

      return Promise.resolve({
        decks: filtered,
        total: filtered.length,
        hasMore: false,
      });
    });

    // Mock getPublicDecks with pagination and filtering
    vi.mocked(deckService.getPublicDecks).mockImplementation((params) => {
      let filtered = mockPublicDecks;

      // Filter by format
      if (params.format) {
        filtered = filtered.filter(deck => deck.format === params.format);
      }

      // Filter by colors - hybrid approach
      if (params.colors && params.colors.length > 0) {
        const colorOrder = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
        const sortedParamsColors = [...params.colors].sort((a, b) => colorOrder.indexOf(a) - colorOrder.indexOf(b));

        if (params.colors.length <= 2) {
          // Exclusive: exact match for 1-2 colors
          filtered = filtered.filter(deck => {
            const sortedDeckColors = [...deck.colors].sort((a, b) => colorOrder.indexOf(a) - colorOrder.indexOf(b));
            return JSON.stringify(sortedDeckColors) === JSON.stringify(sortedParamsColors);
          });
        } else {
          // Inclusive: at least one color matches for 3+ colors
          filtered = filtered.filter(deck =>
            deck.colors.some(color => params.colors!.includes(color))
          );
        }
      }

      // Filter by archetypes
      if (params.archetypes && params.archetypes.length > 0) {
        filtered = filtered.filter(deck =>
          deck.archetypes.some(archetype => params.archetypes!.includes(archetype))
        );
      }

      return Promise.resolve({
        decks: filtered,
        total: filtered.length,
        hasMore: false,
      });
    });
  });

  it('renders tags filter section with all tags', async () => {
    renderWithProviders(<DecksPage />);

    await waitFor(() => {
      expect(screen.getByText('Tags')).toBeInTheDocument();
    });

    // Check that all DECK_ARCHETYPES are rendered
    DECK_ARCHETYPES.forEach((tag) => {
      expect(screen.getByText(tag)).toBeInTheDocument();
    });
  });

  it('renders "All" button for tags filter', async () => {
    renderWithProviders(<DecksPage />);

    await waitFor(() => {
      // Get all "All" buttons (one for colors, one for format, one for tags)
      const allButtons = screen.getAllByText('All');
      expect(allButtons.length).toBeGreaterThanOrEqual(3);
    });
  });

  it('shows all public decks when no tag filter is selected (community tab default)', async () => {
    renderWithProviders(<DecksPage />);

    await waitFor(() => {
      // Default tab is "community", so we should see public decks
      expect(screen.getByText('Public Aggro Deck')).toBeInTheDocument();
      expect(screen.getByText('Public Control Deck')).toBeInTheDocument();
    });
  });

  it('filters decks when a single tag is selected', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DecksPage />);

    // Switch to "My decks" tab
    const myDecksTab = screen.getByRole('button', { name: 'My decks' });
    await user.click(myDecksTab);

    await waitFor(() => {
      expect(screen.getByText('Aggro Ruby')).toBeInTheDocument();
    });

    // Click on "Aggro" tag
    const aggroButton = screen.getByRole('button', { name: 'Aggro' });
    await user.click(aggroButton);

    await waitFor(() => {
      // Should show only Aggro deck
      expect(screen.getByText('Aggro Ruby')).toBeInTheDocument();

      // Should not show other decks
      expect(screen.queryByText('Control Sapphire')).not.toBeInTheDocument();
      expect(screen.queryByText('Midrange Amber Steel')).not.toBeInTheDocument();
      expect(screen.queryByText('Combo Emerald')).not.toBeInTheDocument();
    }, { timeout: 10000 });
  }, 15000);

  it('filters decks when multiple tags are selected (OR logic)', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DecksPage />);

    // Switch to "My decks" tab
    const myDecksTab = screen.getByRole('button', { name: 'My decks' });
    await user.click(myDecksTab);

    await waitFor(() => {
      expect(screen.getByText('Aggro Ruby')).toBeInTheDocument();
    });

    // Click on "Aggro" tag
    const aggroButton = screen.getByRole('button', { name: 'Aggro' });
    await user.click(aggroButton);

    // Click on "Control" tag
    const controlButton = screen.getByRole('button', { name: 'Control' });
    await user.click(controlButton);

    await waitFor(() => {
      // Should show Aggro and Control decks
      expect(screen.getByText('Aggro Ruby')).toBeInTheDocument();
      expect(screen.getByText('Control Sapphire')).toBeInTheDocument();

      // Should not show other decks
      expect(screen.queryByText('Midrange Amber Steel')).not.toBeInTheDocument();
      expect(screen.queryByText('Combo Emerald')).not.toBeInTheDocument();
    }, { timeout: 10000 });
  }, 15000);

  it('shows decks with multiple tags when one of them matches the filter', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DecksPage />);

    // Switch to "My decks" tab
    const myDecksTab = screen.getByRole('button', { name: 'My decks' });
    await user.click(myDecksTab);

    await waitFor(() => {
      expect(screen.getByText('Midrange Amber Steel')).toBeInTheDocument();
    });

    // Click on "Competitive" tag
    const competitiveButton = screen.getByRole('button', { name: 'Competitive' });
    await user.click(competitiveButton);

    await waitFor(() => {
      // Should show deck with Competitive tag (even if it has other tags)
      expect(screen.getByText('Midrange Amber Steel')).toBeInTheDocument();

      // Should not show other decks
      expect(screen.queryByText('Aggro Ruby')).not.toBeInTheDocument();
      expect(screen.queryByText('Control Sapphire')).not.toBeInTheDocument();
      expect(screen.queryByText('Combo Emerald')).not.toBeInTheDocument();
    }, { timeout: 10000 });
  }, 15000);

  it('deselects a tag when clicking it again', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DecksPage />);

    // Switch to "My decks" tab
    const myDecksTab = screen.getByRole('button', { name: 'My decks' });
    await user.click(myDecksTab);

    await waitFor(() => {
      expect(screen.getByText('Aggro Ruby')).toBeInTheDocument();
    });

    // Click on "Aggro" tag to select it
    const aggroButton = screen.getByRole('button', { name: 'Aggro' });
    await user.click(aggroButton);

    await waitFor(() => {
      // Only Aggro deck should be visible
      expect(screen.getByText('Aggro Ruby')).toBeInTheDocument();
      expect(screen.queryByText('Control Sapphire')).not.toBeInTheDocument();
    }, { timeout: 10000 });

    // Click on "Aggro" tag again to deselect it
    await user.click(aggroButton);

    await waitFor(() => {
      // All decks should be visible again
      expect(screen.getByText('Aggro Ruby')).toBeInTheDocument();
      expect(screen.getByText('Control Sapphire')).toBeInTheDocument();
      expect(screen.getByText('Midrange Amber Steel')).toBeInTheDocument();
      expect(screen.getByText('Combo Emerald')).toBeInTheDocument();
    }, { timeout: 10000 });
  }, 15000);

  it('resets tag filter when "All" button is clicked', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DecksPage />);

    // Switch to "My decks" tab
    const myDecksTab = screen.getByRole('button', { name: 'My decks' });
    await user.click(myDecksTab);

    await waitFor(() => {
      expect(screen.getByText('Aggro Ruby')).toBeInTheDocument();
    });

    // Click on "Aggro" tag
    const aggroButton = screen.getByRole('button', { name: 'Aggro' });
    await user.click(aggroButton);

    await waitFor(() => {
      expect(screen.queryByText('Control Sapphire')).not.toBeInTheDocument();
    });

    // Click on "All" button for tags (it's the third "All" button)
    const allButtons = screen.getAllByText('All');
    const tagsAllButton = allButtons[2]; // First is colors, second is format, third is tags
    await user.click(tagsAllButton);

    await waitFor(() => {
      // All decks should be visible again
      expect(screen.getByText('Aggro Ruby')).toBeInTheDocument();
      expect(screen.getByText('Control Sapphire')).toBeInTheDocument();
      expect(screen.getByText('Midrange Amber Steel')).toBeInTheDocument();
      expect(screen.getByText('Combo Emerald')).toBeInTheDocument();
    });
  });

  it('clears all tag filters when all tags are selected', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DecksPage />);

    // Switch to "My decks" tab
    const myDecksTab = screen.getByRole('button', { name: 'My decks' });
    await user.click(myDecksTab);

    await waitFor(() => {
      expect(screen.getByText('Aggro Ruby')).toBeInTheDocument();
    });

    // Select all tags one by one
    for (const tag of DECK_ARCHETYPES) {
      const tagButton = screen.getByRole('button', { name: tag });
      await user.click(tagButton);
    }

    // After selecting all tags, it should reset to show all decks
    await waitFor(() => {
      expect(screen.getByText('Aggro Ruby')).toBeInTheDocument();
      expect(screen.getByText('Control Sapphire')).toBeInTheDocument();
      expect(screen.getByText('Midrange Amber Steel')).toBeInTheDocument();
      expect(screen.getByText('Combo Emerald')).toBeInTheDocument();
    }, { timeout: 10000 }); // Increased timeout for clicking all 8 tags

    // The "All" button should be active (bg-purple-600)
    const allButtons = screen.getAllByText('All');
    const tagsAllButton = allButtons[2];
    expect(tagsAllButton.className).toContain('bg-purple-600');
  }, 15000); // Increased test timeout to 15 seconds

  it('shows selected tag with purple background and ring', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DecksPage />);

    // Switch to "My decks" tab
    const myDecksTab = screen.getByRole('button', { name: 'My decks' });
    await user.click(myDecksTab);

    await waitFor(() => {
      expect(screen.getByText('Aggro Ruby')).toBeInTheDocument();
    });

    // Click on "Aggro" tag
    const aggroButton = screen.getByRole('button', { name: 'Aggro' });
    await user.click(aggroButton);

    await waitFor(() => {
      // Check that the Aggro button has the active styling
      expect(aggroButton.className).toContain('bg-purple-600');
      expect(aggroButton.className).toContain('ring-2');
      expect(aggroButton.className).toContain('ring-purple-400');
    });
  });

  it('combines tag filters with color filters', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DecksPage />);

    // Switch to "My decks" tab
    const myDecksTab = screen.getByRole('button', { name: 'My decks' });
    await user.click(myDecksTab);

    await waitFor(() => {
      expect(screen.getByText('Aggro Ruby')).toBeInTheDocument();
    });

    // Select "Midrange" tag
    const midrangeButton = screen.getByRole('button', { name: 'Midrange' });
    await user.click(midrangeButton);

    await waitFor(() => {
      // Only Midrange deck should be visible
      expect(screen.getByText('Midrange Amber Steel')).toBeInTheDocument();
      expect(screen.queryByText('Aggro Ruby')).not.toBeInTheDocument();
    });

    // Now also filter by Ruby color (which should show no decks)
    const colorButtons = screen.getAllByRole('button');
    // Find Ruby color button by its title attribute
    const rubyButton = colorButtons.find(btn => btn.getAttribute('title') === 'Ruby');

    if (rubyButton) {
      await user.click(rubyButton);

      await waitFor(() => {
        // No deck should match (Midrange deck is not Ruby)
        expect(screen.queryByText('Midrange Amber Steel')).not.toBeInTheDocument();
        expect(screen.queryByText('Aggro Ruby')).not.toBeInTheDocument();
      });
    }
  });

  it('combines tag filters with format filters', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DecksPage />);

    // Switch to "My decks" tab
    const myDecksTab = screen.getByRole('button', { name: 'My decks' });
    await user.click(myDecksTab);

    await waitFor(() => {
      expect(screen.getByText('Aggro Ruby')).toBeInTheDocument();
    });

    // Select "Combo" tag
    const comboButton = screen.getByRole('button', { name: 'Combo' });
    await user.click(comboButton);

    await waitFor(() => {
      // Only Combo deck should be visible
      expect(screen.getByText('Combo Emerald')).toBeInTheDocument();
      expect(screen.queryByText('Aggro Ruby')).not.toBeInTheDocument();
    });

    // Now also filter by INFINITY format
    const infinityButton = screen.getByRole('button', { name: 'Infinity' });
    await user.click(infinityButton);

    await waitFor(() => {
      // No deck should match (Combo deck is CORE format)
      expect(screen.queryByText('Combo Emerald')).not.toBeInTheDocument();
    });
  });

  it('should filter decks by collection percentage (frontend)', async () => {
    const { deckService } = await import('../services/deckService');
    const decksWithCollection = mockDecks.map((deck, index) => ({
      ...deck,
      collectionPercentage: index * 25, // 0%, 25%, 50%, 75%
    }));

    vi.mocked(deckService.getAllDecks).mockResolvedValue({
      decks: decksWithCollection,
      total: decksWithCollection.length,
      hasMore: false,
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/?tab=myDecks']}>
          <LanguageProvider>
            <DecksPage />
          </LanguageProvider>
        </MemoryRouter>
      </QueryClientProvider>
    );

    // Wait for decks to load
    await waitFor(() => {
      expect(screen.getByText('Aggro Ruby')).toBeInTheDocument();
    });

    // All decks should be visible initially
    expect(screen.getByText('Aggro Ruby')).toBeInTheDocument(); // 0%
    expect(screen.getByText('Control Sapphire')).toBeInTheDocument(); // 25%
    expect(screen.getByText('Midrange Amber Steel')).toBeInTheDocument(); // 50%
    expect(screen.getByText('Combo Emerald')).toBeInTheDocument(); // 75%

    // Find and adjust the min range slider to 30%
    const rangeSliders = screen.getAllByRole('slider');
    const minSlider = rangeSliders[0];

    // Simulate changing the min slider to 30 (step of 5)
    fireEvent.change(minSlider, { target: { value: '30' } });

    await waitFor(() => {
      // Only decks with collectionPercentage >= 30% should be visible
      expect(screen.queryByText('Aggro Ruby')).not.toBeInTheDocument(); // 0%
      expect(screen.queryByText('Control Sapphire')).not.toBeInTheDocument(); // 25%
      expect(screen.getByText('Midrange Amber Steel')).toBeInTheDocument(); // 50%
      expect(screen.getByText('Combo Emerald')).toBeInTheDocument(); // 75%
    });
  });

  it('should filter decks by max collection percentage (frontend)', async () => {
    const { deckService } = await import('../services/deckService');
    const decksWithCollection = mockDecks.map((deck, index) => ({
      ...deck,
      collectionPercentage: index * 25, // 0%, 25%, 50%, 75%
    }));

    vi.mocked(deckService.getAllDecks).mockResolvedValue({
      decks: decksWithCollection,
      total: decksWithCollection.length,
      hasMore: false,
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/?tab=myDecks']}>
          <LanguageProvider>
            <DecksPage />
          </LanguageProvider>
        </MemoryRouter>
      </QueryClientProvider>
    );

    // Wait for decks to load
    await waitFor(() => {
      expect(screen.getByText('Aggro Ruby')).toBeInTheDocument();
    });

    // Find and adjust the max range slider to 50%
    const rangeSliders = screen.getAllByRole('slider');
    const maxSlider = rangeSliders[1];

    // Simulate changing the max slider to 50
    fireEvent.change(maxSlider, { target: { value: '50' } });

    await waitFor(() => {
      // Only decks with collectionPercentage <= 50% should be visible
      expect(screen.getByText('Aggro Ruby')).toBeInTheDocument(); // 0%
      expect(screen.getByText('Control Sapphire')).toBeInTheDocument(); // 25%
      expect(screen.getByText('Midrange Amber Steel')).toBeInTheDocument(); // 50%
      expect(screen.queryByText('Combo Emerald')).not.toBeInTheDocument(); // 75%
    });
  });

  it('should show all decks when collectionPercentage is undefined', async () => {
    const { deckService } = await import('../services/deckService');
    const decksWithMixedCollection = [
      { ...mockDecks[0], collectionPercentage: 10 },
      { ...mockDecks[1], collectionPercentage: undefined }, // No collection data
      { ...mockDecks[2], collectionPercentage: 90 },
    ];

    vi.mocked(deckService.getAllDecks).mockResolvedValue({
      decks: decksWithMixedCollection,
      total: decksWithMixedCollection.length,
      hasMore: false,
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/?tab=myDecks']}>
          <LanguageProvider>
            <DecksPage />
          </LanguageProvider>
        </MemoryRouter>
      </QueryClientProvider>
    );

    // Wait for decks to load
    await waitFor(() => {
      expect(screen.getByText('Aggro Ruby')).toBeInTheDocument();
    });

    // Find and adjust the min range slider to 50%
    const rangeSliders = screen.getAllByRole('slider');
    const minSlider = rangeSliders[0];

    fireEvent.change(minSlider, { target: { value: '50' } });

    await waitFor(() => {
      // Decks without collection data should still be visible
      expect(screen.queryByText('Aggro Ruby')).not.toBeInTheDocument(); // 10%
      expect(screen.getByText('Control Sapphire')).toBeInTheDocument(); // undefined - always shown
      expect(screen.getByText('Midrange Amber Steel')).toBeInTheDocument(); // 90%
    });
  });
});

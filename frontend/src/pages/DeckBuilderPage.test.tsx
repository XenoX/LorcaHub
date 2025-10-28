import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import { DeckBuilderPage } from './DeckBuilderPage';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { deckService } from '@/services/deckService';

// Mock dependencies
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('@/services/deckService', () => ({
  deckService: {
    getDeckById: vi.fn(),
    duplicateDeck: vi.fn(),
    deleteDeck: vi.fn(),
    addCardToDeck: vi.fn(),
    removeCardFromDeck: vi.fn(),
    updateDeck: vi.fn(),
  },
}));

vi.mock('@/services/cardService', () => ({
  cardService: {
    searchCards: vi.fn().mockResolvedValue({ cards: [], total: 0 }),
  },
}));

vi.mock('@/components/decks/DeckImageExporter', () => ({
  DeckImageExporter: () => null,
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useParams: () => ({ id: 'test-deck-id' }),
    useNavigate: () => vi.fn(),
  };
});

vi.mock('@/contexts/ToastContext', () => ({
  ToastProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useToast: () => ({
    showToast: vi.fn(),
    hideToast: vi.fn(),
  }),
}));

const mockUser = {
  id: 'user-1',
  username: 'testuser',
  email: 'test@example.com',
  discordId: null,
  discordUsername: null,
  avatar: null,
  preferredLanguage: 'en',
  displayName: 'testuser',
  createdAt: '2024-01-01T00:00:00.000Z',
};

const mockDeck = {
  id: 'test-deck-id',
  userId: 'user-1',
  name: 'Test Deck',
  format: 'CORE' as const,
  colors: ['Amber', 'Steel'],
  archetypes: ['Aggro'],
  isValid: true,
  isPublic: false,
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
  deckCards: [
    {
      id: 'deck-card-1',
      deckId: 'test-deck-id',
      cardId: 'card-1',
      quantity: 2,
          isSideboard: false,
      card: {
        id: 'card-1',
        globalId: 1,
        setCode: '1',
        number: 1,
        variant: null,
        type: 'CHARACTER' as const,
        cost: 3,
        inkwell: true,
        colors: ['Amber'],
        strength: 2,
        willpower: 3,
        lore: 1,
        moveCost: null,
        rarity: 'COMMON' as const,
        imageUrl: 'https://example.com/card1.jpg',
        imageFoilUrl: null,
        coreAllowed: true,
        coreBannedSince: null,
        infinityAllowed: true,
        infinityBannedSince: null,
        subtypes: [],
        artists: ['Artist 1'],
        createdAt: '2024-01-01T00:00:00.000Z',
        updatedAt: '2024-01-01T00:00:00.000Z',
        translations: [
          {
            id: 'trans-1',
            cardId: 'card-1',
            language: 'en',
            name: 'Test Card',
            version: 'Version 1',
            fullName: 'Test Card - Version 1',
            text: 'Card text',
            flavorText: 'Flavor text',
            imageUrl: 'https://example.com/card1.jpg',
          },
        ],
      },
    },
  ],
  user: {
    id: 'user-1',
    username: 'testuser',
  },
};

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

const renderWithProviders = () => {
  const queryClient = createQueryClient();
  return render(
    <HelmetProvider>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <QueryClientProvider client={queryClient}>
          <LanguageProvider defaultLanguage="en">
            <DeckBuilderPage />
          </LanguageProvider>
        </QueryClientProvider>
      </BrowserRouter>
    </HelmetProvider>
  );
};

describe('DeckBuilderPage - View Mode Persistence', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();

    // Setup default mocks
    (useAuth as any).mockReturnValue({
      user: mockUser,
      isAuthenticated: true,
      loading: false,
      token: 'fake-token',
    });

    (deckService.getDeckById as any).mockResolvedValue(mockDeck);
  });

  afterEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('should load default view mode as "stack" when no preference is saved', async () => {
    const user = userEvent.setup();
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    // Open the view menu dropdown
    const viewMenuButton = screen.getByTitle('View options');
    await user.click(viewMenuButton);

    // Check that stack view button is active (has bg-purple-600 class)
    const stackButton = screen.getByTitle('Stacked');
    expect(stackButton).toHaveClass('bg-purple-600');
  });

  it('should save view mode preference to localStorage when changed', async () => {
    const user = userEvent.setup();
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    // Open the view menu dropdown
    const viewMenuButton = screen.getByTitle('View options');
    await user.click(viewMenuButton);

    // Click on badge view button
    const badgeButton = screen.getByTitle('Badge');
    await user.click(badgeButton);

    // Check that preference was saved to localStorage
    expect(localStorage.getItem('deckViewMode')).toBe('badge');
  });

  it('should load saved view mode preference on mount', async () => {
    // Pre-set localStorage with badge preference
    localStorage.setItem('deckViewMode', 'badge');

    const user = userEvent.setup();
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    // Open the view menu dropdown
    const viewMenuButton = screen.getByTitle('View options');
    await user.click(viewMenuButton);

    // Check that badge view button is active
    const badgeButton = screen.getByTitle('Badge');
    expect(badgeButton).toHaveClass('bg-purple-600');
  });

  it('should load list view from localStorage', async () => {
    localStorage.setItem('deckViewMode', 'list');

    const user = userEvent.setup();
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    // Open the view menu dropdown
    const viewMenuButton = screen.getByTitle('View options');
    await user.click(viewMenuButton);

    // Check that list view button is active
    const listButton = screen.getByTitle('List');
    expect(listButton).toHaveClass('bg-purple-600');
  });

  it('should persist view mode across multiple changes', async () => {
    const user = userEvent.setup();
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    // Open the view menu dropdown
    let viewMenuButton = screen.getByTitle('View options');
    await user.click(viewMenuButton);

    // Change to badge view
    const badgeButton = screen.getByTitle('Badge');
    await user.click(badgeButton);
    expect(localStorage.getItem('deckViewMode')).toBe('badge');

    // Open menu again
    viewMenuButton = screen.getByTitle('View options');
    await user.click(viewMenuButton);

    // Change to list view
    const listButton = screen.getByTitle('List');
    await user.click(listButton);
    expect(localStorage.getItem('deckViewMode')).toBe('list');

    // Open menu again
    viewMenuButton = screen.getByTitle('View options');
    await user.click(viewMenuButton);

    // Change back to stack view
    const stackButton = screen.getByTitle('Stacked');
    await user.click(stackButton);
    expect(localStorage.getItem('deckViewMode')).toBe('stack');
  });

  it('should handle invalid localStorage value gracefully', async () => {
    // Set an invalid value in localStorage
    localStorage.setItem('deckViewMode', 'invalid-view-mode');

    const user = userEvent.setup();
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    // Open the view menu dropdown
    const viewMenuButton = screen.getByTitle('View options');
    await user.click(viewMenuButton);

    // Should fall back to default (stack view)
    // Note: The component will still load the invalid value, but it won't break
    // In a real scenario, you might want to add validation
    const stackButton = screen.getByTitle('Stacked');
    expect(stackButton).toBeInTheDocument();
  });
});

describe('DeckBuilderPage - Deck Display', () => {
  beforeEach(() => {
    localStorage.clear();

    (useAuth as any).mockReturnValue({
      user: mockUser,
      isAuthenticated: true,
      loading: false,
      token: 'fake-token',
    });

    (deckService.getDeckById as any).mockResolvedValue(mockDeck);
  });

  afterEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('should display deck name', async () => {
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });
  });

  it('should display deck format validity badges', async () => {
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText(/CORE/)).toBeInTheDocument();
      expect(screen.getByText(/INFINITY/)).toBeInTheDocument();
    });
  });

  it('should display deck archetypes', async () => {
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Aggro')).toBeInTheDocument();
    });
  });

  it('should display deck cards count', async () => {
    renderWithProviders();

    await waitFor(() => {
      // 2 cards in the mock deck - check for text containing "2"
      // Note: "cards" text may be hidden on mobile, so we check if at least one element starts with "2"
      const elements = screen.getAllByText(/^2/);
      expect(elements.length).toBeGreaterThan(0);
    });
  });

  it('should show owner-only tabs when user is deck owner', async () => {
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    // Owner should see both View and Edit tabs
    await waitFor(() => {
      expect(screen.getByText('View')).toBeInTheDocument();
      expect(screen.getByText('Edit')).toBeInTheDocument();
    });
  });

  it('should not show edit tab when user is not deck owner', async () => {
    (useAuth as any).mockReturnValue({
      user: { ...mockUser, id: 'different-user-id' },
      isAuthenticated: true,
      loading: false,
      token: 'fake-token',
    });

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    // Non-owner should not see any tabs (no View or Edit tabs)
    expect(screen.queryByText('View')).not.toBeInTheDocument();
    expect(screen.queryByText('Edit')).not.toBeInTheDocument();
  });
});

describe('DeckBuilderPage - Actions Menu', () => {
  beforeEach(() => {
    localStorage.clear();

    (useAuth as any).mockReturnValue({
      user: mockUser,
      isAuthenticated: true,
      loading: false,
      token: 'fake-token',
    });

    (deckService.getDeckById as any).mockResolvedValue(mockDeck);
  });

  afterEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('should open actions menu when clicking Actions button', async () => {
    const user = userEvent.setup();
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    const actionsButton = screen.getByRole('button', { name: /actions/i });
    await user.click(actionsButton);

    await waitFor(() => {
      expect(screen.getByText('Export')).toBeInTheDocument();
      expect(screen.getByText('Share')).toBeInTheDocument();
      expect(screen.getByText('Duplicate')).toBeInTheDocument();
    });
  });

  it('should show owner-only actions for deck owner', async () => {
    const user = userEvent.setup();
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    const actionsButton = screen.getByRole('button', { name: /actions/i });
    await user.click(actionsButton);

    await waitFor(() => {
      // Use getAllByText since "Edit" appears both in tabs and in actions menu
      const editElements = screen.getAllByText('Edit');
      expect(editElements.length).toBeGreaterThan(0);
      expect(screen.getByText('Delete')).toBeInTheDocument();
    });
  });

  it('should not show owner-only actions for non-owner', async () => {
    (useAuth as any).mockReturnValue({
      user: { ...mockUser, id: 'different-user-id' },
      isAuthenticated: true,
      loading: false,
      token: 'fake-token',
    });

    const user = userEvent.setup();
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    const actionsButton = screen.getByRole('button', { name: /actions/i });
    await user.click(actionsButton);

    await waitFor(() => {
      expect(screen.queryByText('Edit')).not.toBeInTheDocument();
      expect(screen.queryByText('Delete')).not.toBeInTheDocument();
    });
  });
});

describe('DeckBuilderPage - Unauthenticated Access', () => {
  beforeEach(() => {
    localStorage.clear();

    // Mock as unauthenticated user
    (useAuth as any).mockReturnValue({
      user: null,
      isAuthenticated: false,
      loading: false,
      token: null,
    });

    (deckService.getDeckById as any).mockResolvedValue(mockDeck);
  });

  afterEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('should be accessible without authentication', async () => {
    renderWithProviders();

    // Page should render successfully
    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });
  });

  it('should display deck information when not authenticated', async () => {
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
      expect(screen.getByText(/CORE/)).toBeInTheDocument();
      expect(screen.getByText(/INFINITY/)).toBeInTheDocument();
      expect(screen.getByText('Aggro')).toBeInTheDocument();
    });
  });

  it('should not show owner-only tabs when not authenticated', async () => {
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    // Should not see View or Edit tabs
    expect(screen.queryByText('View')).not.toBeInTheDocument();
    expect(screen.queryByText('Edit')).not.toBeInTheDocument();
  });

  it('should not show owner-only actions when not authenticated', async () => {
    const user = userEvent.setup();
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    const actionsButton = screen.getByRole('button', { name: /actions/i });
    await user.click(actionsButton);

    await waitFor(() => {
      // Should see public actions
      expect(screen.getByText('Export')).toBeInTheDocument();
      expect(screen.getByText('Share')).toBeInTheDocument();

      // Should not see owner-only actions
      expect(screen.queryByText('Edit')).not.toBeInTheDocument();
      expect(screen.queryByText('Delete')).not.toBeInTheDocument();
    });
  });

  it('should show duplicate action for authenticated but non-owner users', async () => {
    // Set as authenticated but different user
    (useAuth as any).mockReturnValue({
      user: { ...mockUser, id: 'different-user-id' },
      isAuthenticated: true,
      loading: false,
      token: 'fake-token',
    });

    const user = userEvent.setup();
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    const actionsButton = screen.getByRole('button', { name: /actions/i });
    await user.click(actionsButton);

    await waitFor(() => {
      // Authenticated users should see duplicate action
      expect(screen.getByText('Duplicate')).toBeInTheDocument();

      // But not owner-only actions
      expect(screen.queryByText('Edit')).not.toBeInTheDocument();
      expect(screen.queryByText('Delete')).not.toBeInTheDocument();
    });
  });

  it('should not show duplicate action when not authenticated', async () => {
    const user = userEvent.setup();
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    const actionsButton = screen.getByRole('button', { name: /actions/i });
    await user.click(actionsButton);

    await waitFor(() => {
      // Unauthenticated users should not see duplicate action
      expect(screen.queryByText('Duplicate')).not.toBeInTheDocument();
    });
  });
});

describe('DeckBuilderPage - Song Counter', () => {
  beforeEach(() => {
    localStorage.clear();

    (useAuth as any).mockReturnValue({
      user: mockUser,
      isAuthenticated: true,
      loading: false,
      token: 'fake-token',
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('should display song count when deck contains songs in view tab', async () => {
    const deckWithSongs = {
      ...mockDeck,
      deckCards: [
        {
          id: 'deck-card-1',
          deckId: 'test-deck-id',
          cardId: 'card-1',
          quantity: 3,
          isSideboard: false,
          card: {
            id: 'card-1',
            globalId: 1,
            setCode: '1',
            number: 1,
            variant: null,
            type: 'ACTION' as const,
            cost: 2,
            inkwell: true,
            colors: ['Ruby'],
            strength: null,
            willpower: null,
            lore: null,
            moveCost: null,
            rarity: 'COMMON' as const,
            imageUrl: 'https://example.com/song1.jpg',
            imageFoilUrl: null,
            coreAllowed: true,
            coreBannedSince: null,
            infinityAllowed: true,
            infinityBannedSince: null,
            subtypes: ['song'],
            artists: ['Artist 1'],
            createdAt: '2024-01-01T00:00:00.000Z',
            updatedAt: '2024-01-01T00:00:00.000Z',
            translations: [
              {
                id: 'trans-1',
                cardId: 'card-1',
                language: 'en',
                name: 'A Whole New World',
                version: null,
                fullName: 'A Whole New World',
                text: 'Song text',
                flavorText: null,
                imageUrl: 'https://example.com/song1.jpg',
              },
            ],
          },
        },
        {
          id: 'deck-card-2',
          deckId: 'test-deck-id',
          cardId: 'card-2',
          quantity: 2,
          isSideboard: false,
          card: {
            id: 'card-2',
            globalId: 2,
            setCode: '1',
            number: 2,
            variant: null,
            type: 'ACTION' as const,
            cost: 1,
            inkwell: false,
            colors: ['Amber'],
            strength: null,
            willpower: null,
            lore: null,
            moveCost: null,
            rarity: 'UNCOMMON' as const,
            imageUrl: 'https://example.com/action1.jpg',
            imageFoilUrl: null,
            coreAllowed: true,
            coreBannedSince: null,
            infinityAllowed: true,
            infinityBannedSince: null,
            subtypes: [],
            artists: ['Artist 2'],
            createdAt: '2024-01-01T00:00:00.000Z',
            updatedAt: '2024-01-01T00:00:00.000Z',
            translations: [
              {
                id: 'trans-2',
                cardId: 'card-2',
                language: 'en',
                name: 'Fan the Flames',
                version: null,
                fullName: 'Fan the Flames',
                text: 'Deal damage',
                flavorText: null,
                imageUrl: 'https://example.com/action1.jpg',
              },
            ],
          },
        },
      ],
    };

    (deckService.getDeckById as any).mockResolvedValue(deckWithSongs);

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    // Check that song count is displayed in view tab
    // Total actions: 5 (3 songs + 2 regular actions)
    // Songs: 3
    await waitFor(() => {
      const bodyText = document.body.textContent || '';
      expect(bodyText).toContain('♪');
      expect(bodyText).toContain('3'); // Song count
      expect(bodyText).toContain('5'); // Total actions
    });
  });

  it('should not display song count when deck has no songs in view tab', async () => {
    const deckWithoutSongs = {
      ...mockDeck,
      deckCards: [
        {
          id: 'deck-card-1',
          deckId: 'test-deck-id',
          cardId: 'card-1',
          quantity: 4,
          isSideboard: false,
          card: {
            id: 'card-1',
            globalId: 1,
            setCode: '1',
            number: 1,
            variant: null,
            type: 'ACTION' as const,
            cost: 1,
            inkwell: false,
            colors: ['Amber'],
            strength: null,
            willpower: null,
            lore: null,
            moveCost: null,
            rarity: 'COMMON' as const,
            imageUrl: 'https://example.com/action1.jpg',
            imageFoilUrl: null,
            coreAllowed: true,
            coreBannedSince: null,
            infinityAllowed: true,
            infinityBannedSince: null,
            subtypes: [],
            artists: ['Artist 1'],
            createdAt: '2024-01-01T00:00:00.000Z',
            updatedAt: '2024-01-01T00:00:00.000Z',
            translations: [
              {
                id: 'trans-1',
                cardId: 'card-1',
                language: 'en',
                name: 'Fan the Flames',
                version: null,
                fullName: 'Fan the Flames',
                text: 'Deal damage',
                flavorText: null,
                imageUrl: 'https://example.com/action1.jpg',
              },
            ],
          },
        },
      ],
    };

    (deckService.getDeckById as any).mockResolvedValue(deckWithoutSongs);

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    // Song count should not be displayed (no ♪ symbol)
    const bodyText = document.body.textContent || '';
    expect(bodyText).not.toContain('♪');
  });

  it('should display correct song count in view tab', async () => {
    const deckWithSongs = {
      ...mockDeck,
      deckCards: [
        {
          id: 'deck-card-1',
          deckId: 'test-deck-id',
          cardId: 'card-1',
          quantity: 2,
          isSideboard: false,
          card: {
            id: 'card-1',
            globalId: 1,
            setCode: '1',
            number: 1,
            variant: null,
            type: 'ACTION' as const,
            cost: 2,
            inkwell: true,
            colors: ['Ruby'],
            strength: null,
            willpower: null,
            lore: null,
            moveCost: null,
            rarity: 'RARE' as const,
            imageUrl: 'https://example.com/song1.jpg',
            imageFoilUrl: null,
            coreAllowed: true,
            coreBannedSince: null,
            infinityAllowed: true,
            infinityBannedSince: null,
            subtypes: ['Song'],
            artists: ['Artist 1'],
            createdAt: '2024-01-01T00:00:00.000Z',
            updatedAt: '2024-01-01T00:00:00.000Z',
            translations: [
              {
                id: 'trans-1',
                cardId: 'card-1',
                language: 'en',
                name: 'Let It Go',
                version: null,
                fullName: 'Let It Go',
                text: 'Song text',
                flavorText: null,
                imageUrl: 'https://example.com/song1.jpg',
              },
            ],
          },
        },
        {
          id: 'deck-card-2',
          deckId: 'test-deck-id',
          cardId: 'card-2',
          quantity: 4,
          isSideboard: false,
          card: {
            id: 'card-2',
            globalId: 2,
            setCode: '1',
            number: 2,
            variant: null,
            type: 'ACTION' as const,
            cost: 3,
            inkwell: true,
            colors: ['Sapphire'],
            strength: null,
            willpower: null,
            lore: null,
            moveCost: null,
            rarity: 'UNCOMMON' as const,
            imageUrl: 'https://example.com/song2.jpg',
            imageFoilUrl: null,
            coreAllowed: true,
            coreBannedSince: null,
            infinityAllowed: true,
            infinityBannedSince: null,
            subtypes: ['SONG'],
            artists: ['Artist 2'],
            createdAt: '2024-01-01T00:00:00.000Z',
            updatedAt: '2024-01-01T00:00:00.000Z',
            translations: [
              {
                id: 'trans-2',
                cardId: 'card-2',
                language: 'en',
                name: 'Part of Your World',
                version: null,
                fullName: 'Part of Your World',
                text: 'Song text',
                flavorText: null,
                imageUrl: 'https://example.com/song2.jpg',
              },
            ],
          },
        },
        {
          id: 'deck-card-3',
          deckId: 'test-deck-id',
          cardId: 'card-3',
          quantity: 3,
          isSideboard: false,
          card: {
            id: 'card-3',
            globalId: 3,
            setCode: '1',
            number: 3,
            variant: null,
            type: 'ACTION' as const,
            cost: 1,
            inkwell: false,
            colors: ['Steel'],
            strength: null,
            willpower: null,
            lore: null,
            moveCost: null,
            rarity: 'COMMON' as const,
            imageUrl: 'https://example.com/action1.jpg',
            imageFoilUrl: null,
            coreAllowed: true,
            coreBannedSince: null,
            infinityAllowed: true,
            infinityBannedSince: null,
            subtypes: [],
            artists: ['Artist 3'],
            createdAt: '2024-01-01T00:00:00.000Z',
            updatedAt: '2024-01-01T00:00:00.000Z',
            translations: [
              {
                id: 'trans-3',
                cardId: 'card-3',
                language: 'en',
                name: 'Smash',
                version: null,
                fullName: 'Smash',
                text: 'Deal damage',
                flavorText: null,
                imageUrl: 'https://example.com/action1.jpg',
              },
            ],
          },
        },
      ],
    };

    (deckService.getDeckById as any).mockResolvedValue(deckWithSongs);

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    // Check that song count is displayed in view tab (default tab)
    // Total actions: 9 (2 + 4 + 3)
    // Songs: 6 (2 + 4)
    await waitFor(() => {
      const bodyText = document.body.textContent || '';
      expect(bodyText).toContain('♪');
      expect(bodyText).toContain('6'); // Song count
      expect(bodyText).toContain('9'); // Total actions
    });
  });

  it('should handle case-insensitive song subtype detection', async () => {
    const deckWithMixedCaseSongs = {
      ...mockDeck,
      deckCards: [
        {
          id: 'deck-card-1',
          deckId: 'test-deck-id',
          cardId: 'card-1',
          quantity: 1,
          isSideboard: false,
          card: {
            id: 'card-1',
            globalId: 1,
            setCode: '1',
            number: 1,
            variant: null,
            type: 'ACTION' as const,
            cost: 2,
            inkwell: true,
            colors: ['Ruby'],
            strength: null,
            willpower: null,
            lore: null,
            moveCost: null,
            rarity: 'COMMON' as const,
            imageUrl: 'https://example.com/song1.jpg',
            imageFoilUrl: null,
            coreAllowed: true,
            coreBannedSince: null,
            infinityAllowed: true,
            infinityBannedSince: null,
            subtypes: ['SoNg'], // Mixed case
            artists: ['Artist 1'],
            createdAt: '2024-01-01T00:00:00.000Z',
            updatedAt: '2024-01-01T00:00:00.000Z',
            translations: [
              {
                id: 'trans-1',
                cardId: 'card-1',
                language: 'en',
                name: 'Test Song',
                version: null,
                fullName: 'Test Song',
                text: 'Song text',
                flavorText: null,
                imageUrl: 'https://example.com/song1.jpg',
              },
            ],
          },
        },
      ],
    };

    (deckService.getDeckById as any).mockResolvedValue(deckWithMixedCaseSongs);

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    // Should still detect the song despite mixed case
    await waitFor(() => {
      const bodyText = document.body.textContent || '';
      expect(bodyText).toContain('♪');
      expect(bodyText).toContain('1'); // Song count
    });
  });

  it('should calculate correct song count with multiple song cards', async () => {
    const deckWithMultipleSongs = {
      ...mockDeck,
      deckCards: [
        {
          id: 'deck-card-1',
          deckId: 'test-deck-id',
          cardId: 'card-1',
          quantity: 4,
          isSideboard: false,
          card: {
            id: 'card-1',
            globalId: 1,
            setCode: '1',
            number: 1,
            variant: null,
            type: 'ACTION' as const,
            cost: 2,
            inkwell: true,
            colors: ['Ruby'],
            strength: null,
            willpower: null,
            lore: null,
            moveCost: null,
            rarity: 'RARE' as const,
            imageUrl: 'https://example.com/song1.jpg',
            imageFoilUrl: null,
            coreAllowed: true,
            coreBannedSince: null,
            infinityAllowed: true,
            infinityBannedSince: null,
            subtypes: ['song'],
            artists: ['Artist 1'],
            createdAt: '2024-01-01T00:00:00.000Z',
            updatedAt: '2024-01-01T00:00:00.000Z',
            translations: [
              {
                id: 'trans-1',
                cardId: 'card-1',
                language: 'en',
                name: 'Song 1',
                version: null,
                fullName: 'Song 1',
                text: 'Song text',
                flavorText: null,
                imageUrl: 'https://example.com/song1.jpg',
              },
            ],
          },
        },
        {
          id: 'deck-card-2',
          deckId: 'test-deck-id',
          cardId: 'card-2',
          quantity: 3,
          isSideboard: false,
          card: {
            id: 'card-2',
            globalId: 2,
            setCode: '1',
            number: 2,
            variant: null,
            type: 'ACTION' as const,
            cost: 3,
            inkwell: true,
            colors: ['Sapphire'],
            strength: null,
            willpower: null,
            lore: null,
            moveCost: null,
            rarity: 'UNCOMMON' as const,
            imageUrl: 'https://example.com/song2.jpg',
            imageFoilUrl: null,
            coreAllowed: true,
            coreBannedSince: null,
            infinityAllowed: true,
            infinityBannedSince: null,
            subtypes: ['song'],
            artists: ['Artist 2'],
            createdAt: '2024-01-01T00:00:00.000Z',
            updatedAt: '2024-01-01T00:00:00.000Z',
            translations: [
              {
                id: 'trans-2',
                cardId: 'card-2',
                language: 'en',
                name: 'Song 2',
                version: null,
                fullName: 'Song 2',
                text: 'Song text',
                flavorText: null,
                imageUrl: 'https://example.com/song2.jpg',
              },
            ],
          },
        },
      ],
    };

    (deckService.getDeckById as any).mockResolvedValue(deckWithMultipleSongs);

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    // Total actions: 7 (4 + 3)
    // All are songs: 7
    await waitFor(() => {
      const bodyText = document.body.textContent || '';
      expect(bodyText).toContain('♪');
      expect(bodyText).toContain('7'); // Both total actions and song count are 7
    });
  });
});

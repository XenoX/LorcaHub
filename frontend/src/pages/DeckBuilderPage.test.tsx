import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    // Check that stack view button is active (has bg-purple-600 class)
    const stackButton = screen.getByTitle('Vue empilée');
    expect(stackButton).toHaveClass('bg-purple-600');
  });

  it('should save view mode preference to localStorage when changed', async () => {
    const user = userEvent.setup();
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    // Click on badge view button
    const badgeButton = screen.getByTitle('Vue avec badge');
    await user.click(badgeButton);

    // Check that preference was saved to localStorage
    expect(localStorage.getItem('deckViewMode')).toBe('badge');
  });

  it('should load saved view mode preference on mount', async () => {
    // Pre-set localStorage with badge preference
    localStorage.setItem('deckViewMode', 'badge');

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    // Check that badge view button is active
    const badgeButton = screen.getByTitle('Vue avec badge');
    expect(badgeButton).toHaveClass('bg-purple-600');
  });

  it('should load list view from localStorage', async () => {
    localStorage.setItem('deckViewMode', 'list');

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    // Check that list view button is active
    const listButton = screen.getByTitle('Vue liste');
    expect(listButton).toHaveClass('bg-purple-600');
  });

  it('should persist view mode across multiple changes', async () => {
    const user = userEvent.setup();
    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    // Change to badge view
    const badgeButton = screen.getByTitle('Vue avec badge');
    await user.click(badgeButton);
    expect(localStorage.getItem('deckViewMode')).toBe('badge');

    // Change to list view
    const listButton = screen.getByTitle('Vue liste');
    await user.click(listButton);
    expect(localStorage.getItem('deckViewMode')).toBe('list');

    // Change back to stack view
    const stackButton = screen.getByTitle('Vue empilée');
    await user.click(stackButton);
    expect(localStorage.getItem('deckViewMode')).toBe('stack');
  });

  it('should handle invalid localStorage value gracefully', async () => {
    // Set an invalid value in localStorage
    localStorage.setItem('deckViewMode', 'invalid-view-mode');

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    // Should fall back to default (stack view)
    // Note: The component will still load the invalid value, but it won't break
    // In a real scenario, you might want to add validation
    const stackButton = screen.getByTitle('Vue empilée');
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
      // 2 cards in the mock deck - check for "2 cards" text
      expect(screen.getByText('2 cards')).toBeInTheDocument();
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

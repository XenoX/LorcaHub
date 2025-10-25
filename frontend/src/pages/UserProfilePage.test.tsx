import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { UserProfilePage } from './UserProfilePage';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { LanguageProvider } from '../i18n/LanguageContext';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Mock Header component
vi.mock('../components/layout/Header', () => ({
  Header: () => <div>Header</div>,
}));

// Mock Footer component
vi.mock('../components/layout/Footer', () => ({
  Footer: () => <div>Footer</div>,
}));

// Mock DeckCard component
vi.mock('../components/decks/DeckCard', () => ({
  DeckCard: ({ deck }: any) => <div data-testid="deck-card">{deck.name}</div>,
}));

// Mock services
const { mockGetPublicProfile, mockGetUserPublicDecks, mockGetUserLikedDecks } = vi.hoisted(() => ({
  mockGetPublicProfile: vi.fn(),
  mockGetUserPublicDecks: vi.fn(),
  mockGetUserLikedDecks: vi.fn(),
}));

vi.mock('../services/userService', () => ({
  userService: {
    getPublicProfile: mockGetPublicProfile,
  },
}));

vi.mock('../services/deckService', () => ({
  deckService: {
    getUserPublicDecks: mockGetUserPublicDecks,
    getUserLikedDecks: mockGetUserLikedDecks,
  },
}));

const mockUserProfile = {
  id: 'user123',
  displayName: 'TestUser',
  avatar: 'https://example.com/avatar.png',
  isPublicCollection: true,
  createdAt: '2024-01-15T10:00:00.000Z',
  authProvider: 'discord' as const,
};

const mockDeck = {
  id: 'deck1',
  name: 'Test Deck',
  description: 'A test deck',
  format: 'INFINITY',
  colors: ['Amber'],
  archetypes: [],
  isPublic: true,
  isOfficial: false,
  isValid: true,
  userId: 'user123',
  createdAt: '2024-01-15T10:00:00.000Z',
  updatedAt: '2024-01-15T10:00:00.000Z',
  deckCards: [],
  user: {
    id: 'user123',
    username: 'TestUser',
    discordUsername: null,
  },
  _count: { likes: 5 },
  youtubeUrl: null,
};

const renderWithProviders = (initialRoute = '/profile/user123') => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return render(
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <LanguageProvider defaultLanguage="en">
          <Routes>
            <Route path="/profile/:userId" element={<UserProfilePage />} />
          </Routes>
        </LanguageProvider>
      </QueryClientProvider>
    </BrowserRouter>,
    { wrapper: ({ children }) => {
      window.history.pushState({}, '', initialRoute);
      return <>{children}</>;
    }}
  );
};

describe('UserProfilePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders user profile with basic information', async () => {
    mockGetPublicProfile.mockResolvedValue(mockUserProfile);
    mockGetUserPublicDecks.mockResolvedValue({ decks: [], total: 0, hasMore: false });
    mockGetUserLikedDecks.mockResolvedValue({ decks: [], total: 0, hasMore: false });

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('TestUser')).toBeInTheDocument();
    });

    expect(screen.getByText(/Member since/i)).toBeInTheDocument();
    expect(screen.getByText(/Authenticated with/i)).toBeInTheDocument();
    expect(screen.getByText('Discord')).toBeInTheDocument();
  });

  it('renders user profile with email authentication', async () => {
    mockGetPublicProfile.mockResolvedValue({
      ...mockUserProfile,
      authProvider: 'email',
    });
    mockGetUserPublicDecks.mockResolvedValue({ decks: [], total: 0, hasMore: false });
    mockGetUserLikedDecks.mockResolvedValue({ decks: [], total: 0, hasMore: false });

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('Email/Password')).toBeInTheDocument();
    });
  });

  it('displays link to public collection when isPublicCollection is true', async () => {
    mockGetPublicProfile.mockResolvedValue(mockUserProfile);
    mockGetUserPublicDecks.mockResolvedValue({ decks: [], total: 0, hasMore: false });
    mockGetUserLikedDecks.mockResolvedValue({ decks: [], total: 0, hasMore: false });

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('View Public Collection')).toBeInTheDocument();
    });

    const collectionLink = screen.getByText('View Public Collection').closest('a');
    expect(collectionLink).toHaveAttribute('href', '/collection/public/user123');
  });

  it('does not display public collection link when isPublicCollection is false', async () => {
    mockGetPublicProfile.mockResolvedValue({
      ...mockUserProfile,
      isPublicCollection: false,
    });
    mockGetUserPublicDecks.mockResolvedValue({ decks: [], total: 0, hasMore: false });
    mockGetUserLikedDecks.mockResolvedValue({ decks: [], total: 0, hasMore: false });

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('TestUser')).toBeInTheDocument();
    });

    expect(screen.queryByText('View Public Collection')).not.toBeInTheDocument();
  });

  it('displays public decks list', async () => {
    mockGetPublicProfile.mockResolvedValue(mockUserProfile);
    mockGetUserPublicDecks.mockResolvedValue({
      decks: [mockDeck, { ...mockDeck, id: 'deck2', name: 'Another Deck' }],
      total: 2,
      hasMore: false,
    });
    mockGetUserLikedDecks.mockResolvedValue({ decks: [], total: 0, hasMore: false });

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText(/Public Decks/i)).toBeInTheDocument();
      expect(screen.getByText('(2)')).toBeInTheDocument();
    });

    const deckCards = screen.getAllByTestId('deck-card');
    expect(deckCards).toHaveLength(2);
  });

  it('displays "no public decks" message when user has no public decks', async () => {
    mockGetPublicProfile.mockResolvedValue(mockUserProfile);
    mockGetUserPublicDecks.mockResolvedValue({ decks: [], total: 0, hasMore: false });
    mockGetUserLikedDecks.mockResolvedValue({ decks: [], total: 0, hasMore: false });

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText(/No public decks yet/i)).toBeInTheDocument();
    });
  });

  it('displays liked decks list', async () => {
    mockGetPublicProfile.mockResolvedValue(mockUserProfile);
    mockGetUserPublicDecks.mockResolvedValue({ decks: [], total: 0, hasMore: false });
    mockGetUserLikedDecks.mockResolvedValue({
      decks: [mockDeck],
      total: 1,
      hasMore: false,
    });

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText(/Liked Decks/i)).toBeInTheDocument();
      expect(screen.getByText('(1)')).toBeInTheDocument();
    });

    const deckCards = screen.getAllByTestId('deck-card');
    expect(deckCards).toHaveLength(1);
  });

  it('displays "no liked decks" message when user has not liked any decks', async () => {
    mockGetPublicProfile.mockResolvedValue(mockUserProfile);
    mockGetUserPublicDecks.mockResolvedValue({ decks: [], total: 0, hasMore: false });
    mockGetUserLikedDecks.mockResolvedValue({ decks: [], total: 0, hasMore: false });

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText(/No liked decks yet/i)).toBeInTheDocument();
    });
  });

  it('displays error message when user is not found', async () => {
    mockGetPublicProfile.mockRejectedValue(new Error('User not found'));
    mockGetUserPublicDecks.mockResolvedValue({ decks: [], total: 0, hasMore: false });
    mockGetUserLikedDecks.mockResolvedValue({ decks: [], total: 0, hasMore: false });

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('User not found')).toBeInTheDocument();
    }, { timeout: 3000 });

    expect(screen.getByText('The user you are looking for does not exist.')).toBeInTheDocument();
    expect(screen.getByText('Back to decks')).toBeInTheDocument();
  });

  it('displays loading state initially', () => {
    mockGetPublicProfile.mockImplementation(() => new Promise(() => {})); // Never resolves
    mockGetUserPublicDecks.mockImplementation(() => new Promise(() => {}));
    mockGetUserLikedDecks.mockImplementation(() => new Promise(() => {}));

    renderWithProviders();

    expect(screen.getByText(/Loading/i)).toBeInTheDocument();
  });

  it('renders user avatar when provided', async () => {
    mockGetPublicProfile.mockResolvedValue(mockUserProfile);
    mockGetUserPublicDecks.mockResolvedValue({ decks: [], total: 0, hasMore: false });
    mockGetUserLikedDecks.mockResolvedValue({ decks: [], total: 0, hasMore: false });

    renderWithProviders();

    await waitFor(() => {
      const avatar = screen.getByAltText('TestUser');
      expect(avatar).toBeInTheDocument();
      expect(avatar).toHaveAttribute('src', 'https://example.com/avatar.png');
    });
  });

  it('renders user initials when avatar is not provided', async () => {
    mockGetPublicProfile.mockResolvedValue({
      ...mockUserProfile,
      avatar: null,
    });
    mockGetUserPublicDecks.mockResolvedValue({ decks: [], total: 0, hasMore: false });
    mockGetUserLikedDecks.mockResolvedValue({ decks: [], total: 0, hasMore: false });

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByText('T')).toBeInTheDocument(); // First letter of TestUser
    });
  });
});

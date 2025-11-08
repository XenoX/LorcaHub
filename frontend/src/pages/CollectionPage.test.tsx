import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { CollectionPage } from './CollectionPage';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { SetCollectionStats } from '@/types/collection.types';
import * as collectionService from '@/services/collectionService';

// Mock AuthProvider
vi.mock('@/contexts/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => ({ user: null, loading: false }),
}));

// Mock the collection service
vi.mock('@/services/collectionService', () => ({
  collectionService: {
    getCollectionStats: vi.fn(),
    getSpecialCards: vi.fn(),
  },
}));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false },
    mutations: { retry: false },
  },
});

const renderWithProviders = (ui: React.ReactElement) => {
  return render(
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <LanguageProvider defaultLanguage="en">{ui}</LanguageProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
};

const mockStats: SetCollectionStats[] = [
  {
    setName: 'The First Chapter',
    setNumber: 1,
    setCode: 'TFC',
    setType: 'expansion',
    releaseDate: new Date().toISOString(),
    prereleaseDate: new Date('2023-01-01').toISOString(), // Past date
    coreAllowed: true,
    standardOwned: 50,
    standardTotal: 100,
    specialOwned: 5,
    specialTotal: 20,
    isActive: true,
  },
  {
    setName: 'Rise of the Floodborn',
    setNumber: 2,
    setCode: 'ROF',
    setType: 'expansion',
    releaseDate: new Date().toISOString(),
    prereleaseDate: new Date('2023-06-01').toISOString(), // Past date
    coreAllowed: true,
    standardOwned: 30,
    standardTotal: 100,
    specialOwned: 2,
    specialTotal: 20,
    isActive: true,
  },
];

describe('CollectionPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryClient.clear();
    localStorage.clear(); // Clear localStorage to prevent filter persistence between tests
    // Mock getSpecialCards to return empty array by default
    vi.mocked(collectionService.collectionService.getSpecialCards).mockResolvedValue([]);
  });

  it('renders page title', async () => {
    vi.mocked(collectionService.collectionService.getCollectionStats).mockResolvedValue(mockStats);

    renderWithProviders(<CollectionPage />);

    await waitFor(() => {
      expect(screen.getByText('My Collection')).toBeInTheDocument();
    });
  });

  it('calculates and displays overall completion percentage', async () => {
    vi.mocked(collectionService.collectionService.getCollectionStats).mockResolvedValue(mockStats);

    renderWithProviders(<CollectionPage />);

    await waitFor(() => {
      // Total owned: 50 + 5 + 30 + 2 = 87
      // Total cards: 100 + 20 + 100 + 20 = 240
      // Percentage: 87/240 = 36.25% = 36% rounded
      expect(screen.getByText('36%')).toBeInTheDocument();
    });
  });

  it('displays total owned and total cards', async () => {
    vi.mocked(collectionService.collectionService.getCollectionStats).mockResolvedValue(mockStats);

    renderWithProviders(<CollectionPage />);

    await waitFor(() => {
      expect(screen.getByText('87 / 240 Cards')).toBeInTheDocument();
    });
  });

  it('shows loading state while fetching data', () => {
    vi.mocked(collectionService.collectionService.getCollectionStats).mockImplementation(
      () => new Promise(() => {}) // Never resolves
    );

    renderWithProviders(<CollectionPage />);

    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('shows error state when fetch fails', async () => {
    vi.mocked(collectionService.collectionService.getCollectionStats).mockRejectedValue(
      new Error('Failed to fetch')
    );

    renderWithProviders(<CollectionPage />);

    await waitFor(() => {
      expect(screen.getByText('An error occurred while loading cards.')).toBeInTheDocument();
      expect(screen.getByText('Refresh')).toBeInTheDocument();
    });
  });

  it('calls refetch when refresh button is clicked', async () => {
    const mockGetStats = vi.mocked(collectionService.collectionService.getCollectionStats);
    mockGetStats.mockRejectedValueOnce(new Error('Failed to fetch'));

    const user = userEvent.setup();
    renderWithProviders(<CollectionPage />);

    await waitFor(() => {
      expect(screen.getByText('Refresh')).toBeInTheDocument();
    });

    // Mock successful response for refetch
    mockGetStats.mockResolvedValueOnce(mockStats);

    await user.click(screen.getByText('Refresh'));

    await waitFor(() => {
      expect(mockGetStats).toHaveBeenCalledTimes(2);
    });
  });

  it('renders collection blocks for each set', async () => {
    vi.mocked(collectionService.collectionService.getCollectionStats).mockResolvedValue(mockStats);

    renderWithProviders(<CollectionPage />);

    await waitFor(() => {
      expect(screen.getByText(/TFC - The First Chapter/)).toBeInTheDocument();
      expect(screen.getByText(/ROF - Rise of the Floodborn/)).toBeInTheDocument();
    });
  });

  it('separates regular sets from quest sets', async () => {
    const statsWithQuests: SetCollectionStats[] = [
      ...mockStats,
      {
        setName: 'Quest 1',
        setNumber: 99,
        setCode: 'Q1',
        setType: 'quest',
        releaseDate: new Date().toISOString(),
        prereleaseDate: new Date('2023-03-01').toISOString(), // Past date
        coreAllowed: false,
        standardOwned: 10,
        standardTotal: 20,
        specialOwned: 0,
        specialTotal: 0,
        isActive: true,
      },
    ];

    vi.mocked(collectionService.collectionService.getCollectionStats).mockResolvedValue(statsWithQuests);

    renderWithProviders(<CollectionPage />);

    await waitFor(() => {
      expect(screen.getByText('Quests')).toBeInTheDocument();
    });
  });

  it('hides sets without prereleaseDate', async () => {
    const statsWithoutPrerelease: SetCollectionStats[] = [
      {
        setName: 'Set Without Prerelease',
        setNumber: 3,
        setCode: 'SWP',
        setType: 'expansion',
        releaseDate: new Date().toISOString(),
        prereleaseDate: null, // No prerelease date
        coreAllowed: true,
        standardOwned: 20,
        standardTotal: 100,
        specialOwned: 0,
        specialTotal: 20,
        isActive: true,
      },
    ];

    vi.mocked(collectionService.collectionService.getCollectionStats).mockResolvedValue(statsWithoutPrerelease);

    renderWithProviders(<CollectionPage />);

    await waitFor(() => {
      // Set should not be displayed
      expect(screen.queryByText(/SWP - Set Without Prerelease/)).not.toBeInTheDocument();
      // But the page should still render (with filters, help text, etc.)
      expect(screen.getByText('How does it work?')).toBeInTheDocument();
    });
  });

  it('hides sets with future prereleaseDate', async () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 30); // 30 days in the future

    const statsWithFutureRelease: SetCollectionStats[] = [
      {
        setName: 'Future Set',
        setNumber: 4,
        setCode: 'FS',
        setType: 'expansion',
        releaseDate: futureDate.toISOString(),
        prereleaseDate: futureDate.toISOString(), // Future date
        coreAllowed: true,
        standardOwned: 0,
        standardTotal: 100,
        specialOwned: 0,
        specialTotal: 20,
        isActive: true,
      },
    ];

    vi.mocked(collectionService.collectionService.getCollectionStats).mockResolvedValue(statsWithFutureRelease);

    renderWithProviders(<CollectionPage />);

    await waitFor(() => {
      // Set should not be displayed
      expect(screen.queryByText(/FS - Future Set/)).not.toBeInTheDocument();
      // But the page should still render (with filters, help text, etc.)
      expect(screen.getByText('How does it work?')).toBeInTheDocument();
    });
  });

  it('shows empty state when no sets are available', async () => {
    vi.mocked(collectionService.collectionService.getCollectionStats).mockResolvedValue([]);

    renderWithProviders(<CollectionPage />);

    await waitFor(() => {
      expect(screen.getByText('No chapters found')).toBeInTheDocument();
    });
  });

  it('renders help section', async () => {
    vi.mocked(collectionService.collectionService.getCollectionStats).mockResolvedValue(mockStats);

    renderWithProviders(<CollectionPage />);

    await waitFor(() => {
      expect(screen.getByText('How does it work?')).toBeInTheDocument();
      expect(screen.getByText(/Master Set Mode/)).toBeInTheDocument();
      expect(screen.getByText(/Play Set Mode/)).toBeInTheDocument();
    });
  });

  it('resets filters when reset button is clicked', async () => {
    vi.mocked(collectionService.collectionService.getCollectionStats).mockResolvedValue(mockStats);

    const user = userEvent.setup();
    renderWithProviders(<CollectionPage />);

    await waitFor(() => {
      expect(screen.getByText('Filters')).toBeInTheDocument();
    });

    // Expand filters
    await user.click(screen.getByLabelText('Expand'));

    // Change foil mode
    const foilButtons = screen.getAllByText('Foil');
    await user.click(foilButtons[0]);

    // Reset filters
    await user.click(screen.getByText('Reset'));

    // After reset, 'All' should be selected (default)
    const allButtons = screen.getAllByText('All');
    expect(allButtons.length).toBeGreaterThan(0);
  });

  it('displays both standard and special progress bars', async () => {
    vi.mocked(collectionService.collectionService.getCollectionStats).mockResolvedValue(mockStats);

    renderWithProviders(<CollectionPage />);

    await waitFor(() => {
      // Check that set blocks are rendered
      expect(screen.getByText(/TFC - The First Chapter/)).toBeInTheDocument();
    });

    // Both standard and special progress bars should always be visible
    // (there will be multiple - one for each set)
    const standardCards = screen.getAllByText('Standard cards');
    expect(standardCards.length).toBeGreaterThan(0);
    const specialCards = screen.getAllByText('Special cards');
    expect(specialCards.length).toBeGreaterThan(0);
  });

  it('updates query when filters change', async () => {
    const mockGetStats = vi.mocked(collectionService.collectionService.getCollectionStats);
    mockGetStats.mockResolvedValue(mockStats);

    const user = userEvent.setup();
    renderWithProviders(<CollectionPage />);

    await waitFor(() => {
      expect(screen.getByText('Filters')).toBeInTheDocument();
    });

    // Initial call with default filters
    expect(mockGetStats).toHaveBeenCalledWith(
      expect.objectContaining({
        foilMode: 'all',
        collectionMode: 'master',
        playsetQuantity: 4,
      }),
      'en'
    );

    // Expand filters and change foil mode
    await user.click(screen.getByLabelText('Expand'));
    const foilButtons = screen.getAllByText('Foil');
    await user.click(foilButtons[0]);

    // Should trigger new query with updated filters
    await waitFor(() => {
      expect(mockGetStats).toHaveBeenCalledWith(
        expect.objectContaining({
          foilMode: 'foil',
        }),
        'en'
      );
    });
  });
});

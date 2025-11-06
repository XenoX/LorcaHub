import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { TournamentsPage } from './TournamentsPage';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../i18n/LanguageContext';
import { AuthProvider } from '../contexts/AuthContext';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import { TournamentStatus, TournamentFormat, TournamentPlayType } from '../types/tournament.types';
import { tournamentService } from '../services/tournamentService';

// Mock tournamentService
vi.mock('../services/tournamentService', () => ({
  tournamentService: {
    getTournaments: vi.fn(),
    getAllTournaments: vi.fn(),
  },
}));

// Mock AuthContext
vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: {
      id: 'user1',
      username: 'testuser',
      email: 'test@test.com',
      displayName: 'Test User',
    },
    isAuthenticated: true,
    loading: false,
  }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// Mock data
const mockTournaments = [
  {
    id: 'tournament1',
    name: 'Weekly Tournament',
    description: 'A weekly competitive tournament',
    format: TournamentFormat.CORE,
    status: TournamentStatus.PUBLISHED,
    playType: TournamentPlayType.PHYSICAL,
    maxPlayers: 32,
    startDate: new Date('2025-12-01T10:00:00Z'),
    timezone: 'Europe/Paris',
    location: 'Paris',
    requireDeckRegistration: true,
    allowLateRegistration: false,
    creatorId: 'creator1',
    creator: {
      id: 'creator1',
      username: 'organizer',
      discordUsername: 'organizer#1234',
      avatar: null,
    },
    participants: [],
    createdAt: new Date('2025-11-01'),
    updatedAt: new Date('2025-11-01'),
  },
  {
    id: 'tournament2',
    name: 'Monthly Championship',
    description: 'Monthly championship event',
    format: TournamentFormat.INFINITY,
    status: TournamentStatus.ONGOING,
    playType: TournamentPlayType.REMOTE,
    maxPlayers: 64,
    startDate: new Date('2025-11-15T14:00:00Z'),
    timezone: 'America/New_York',
    location: null,
    requireDeckRegistration: true,
    allowLateRegistration: false,
    creatorId: 'creator2',
    creator: {
      id: 'creator2',
      username: 'admin',
      discordUsername: 'admin#5678',
      avatar: null,
    },
    participants: [],
    createdAt: new Date('2025-10-15'),
    updatedAt: new Date('2025-10-15'),
  },
];

describe('TournamentsPage', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });
    vi.clearAllMocks();
  });

  const renderComponent = () => {
    return render(
      <HelmetProvider>
        <MemoryRouter>
          <QueryClientProvider client={queryClient}>
            <LanguageProvider defaultLanguage="en">
              <AuthProvider>
                <TournamentsPage />
              </AuthProvider>
            </LanguageProvider>
          </QueryClientProvider>
        </MemoryRouter>
      </HelmetProvider>
    );
  };

  it('renders the tournaments page title', async () => {
    vi.mocked(tournamentService.getTournaments).mockResolvedValue({ tournaments: mockTournaments, total: mockTournaments.length } as any);

    renderComponent();

    await waitFor(() => {
      // "Tournaments" appears multiple times (nav + page title)
      const tournamentsElements = screen.getAllByText(/Tournaments|Tournois/i);
      expect(tournamentsElements.length).toBeGreaterThan(0);
    });
  });

  it('displays tournaments list', async () => {
    vi.mocked(tournamentService.getTournaments).mockResolvedValue({ tournaments: mockTournaments, total: mockTournaments.length } as any);

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Weekly Tournament')).toBeInTheDocument();
      expect(screen.getByText('Monthly Championship')).toBeInTheDocument();
    });
  });

  it('displays tournament format badges', async () => {
    vi.mocked(tournamentService.getTournaments).mockResolvedValue({ tournaments: mockTournaments, total: mockTournaments.length } as any);

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('CORE')).toBeInTheDocument();
      expect(screen.getByText('INFINITY')).toBeInTheDocument();
    });
  });

  it('displays tournament status badges', async () => {
    vi.mocked(tournamentService.getTournaments).mockResolvedValue({ tournaments: mockTournaments, total: mockTournaments.length } as any);

    renderComponent();

    await waitFor(() => {
      // Check for status text (both English and French)
      const statusElements = screen.getAllByText(/Publié|Published|En cours|Ongoing/i);
      expect(statusElements.length).toBeGreaterThan(0);
    });
  });

  it('displays play type (in-person vs remote)', async () => {
    vi.mocked(tournamentService.getTournaments).mockResolvedValue({ tournaments: mockTournaments, total: mockTournaments.length } as any);

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Paris')).toBeInTheDocument();
      const remoteElements = screen.getAllByText(/En ligne|Remote/i);
      expect(remoteElements.length).toBeGreaterThan(0);
    });
  });

  it('shows loading state initially', async () => {
    vi.mocked(tournamentService.getTournaments).mockImplementation(
      () => new Promise(() => {}) // Never resolves
    );

    renderComponent();

    expect(screen.getByAltText(/Loading/i)).toBeInTheDocument();
  });

  it('displays empty state when no tournaments', async () => {
    vi.mocked(tournamentService.getTournaments).mockResolvedValue({ tournaments: [], total: 0 } as any);

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText(/Aucun tournoi|No tournaments/i)).toBeInTheDocument();
    });
  });

  it('displays create tournament button for authenticated users', async () => {
    vi.mocked(tournamentService.getTournaments).mockResolvedValue({ tournaments: mockTournaments, total: mockTournaments.length } as any);

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText(/Créer un tournoi|Create Tournament/i)).toBeInTheDocument();
    });
  });

  it('displays participant count', async () => {
    const tournamentsWithParticipants = [
      {
        ...mockTournaments[0],
        approvedPlayers: 2,
        participants: [
          { id: '1', userId: 'user1', role: 'PLAYER', status: 'APPROVED' },
          { id: '2', userId: 'user2', role: 'PLAYER', status: 'APPROVED' },
        ],
      },
    ];
    vi.mocked(tournamentService.getTournaments).mockResolvedValue({ tournaments: tournamentsWithParticipants, total: tournamentsWithParticipants.length } as any);

    renderComponent();

    await waitFor(() => {
      // Component displays "2 / 32 Players" (with spaces)
      expect(screen.getByText(/2\s*\/\s*32/)).toBeInTheDocument();
    });
  });
});

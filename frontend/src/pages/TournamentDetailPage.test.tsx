import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { TournamentDetailPage } from './TournamentDetailPage';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LanguageProvider } from '../i18n/LanguageContext';
import { AuthProvider } from '../contexts/AuthContext';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import { TournamentStatus, TournamentFormat, TournamentPlayType, ParticipantRole, ParticipantStatus } from '../types/tournament.types';
import { tournamentService } from '../services/tournamentService';

// Mock services
vi.mock('../services/tournamentService', () => ({
  tournamentService: {
    getTournamentById: vi.fn(),
    getStandings: vi.fn(),
    getMatches: vi.fn(),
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
      avatar: null,
    },
    isAuthenticated: true,
    loading: false,
  }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

// Mock ToastContext
vi.mock('../contexts/ToastContext', () => ({
  useToast: () => ({
    showToast: vi.fn(),
  }),
}));

// Mock data
const mockTournament = {
  id: 'tournament1',
  name: 'Test Tournament',
  description: 'A test tournament for testing',
  format: TournamentFormat.CORE,
  status: TournamentStatus.ONGOING,
  playType: TournamentPlayType.PHYSICAL,
  maxPlayers: 32,
  startDate: new Date('2025-12-01T10:00:00Z'),
  timezone: 'Europe/Paris',
  location: 'Paris, France',
  address: '123 Test Street',
  requireDeckRegistration: true,
  allowLateRegistration: false,
  proxiesAllowed: false,
  isPublic: true,
  matchFormat: 'BO3' as any,
  creatorId: 'creator1',
  creator: {
    id: 'creator1',
    username: 'organizer',
    discordUsername: 'organizer#1234',
    avatar: null,
  },
  participants: [
    {
      id: 'participant1',
      userId: 'user1',
      role: ParticipantRole.PLAYER,
      status: ParticipantStatus.APPROVED,
      user: {
        id: 'user1',
        username: 'testuser',
        discordUsername: 'testuser#5678',
        avatar: null,
      },
    },
    {
      id: 'participant2',
      userId: 'user2',
      role: ParticipantRole.PLAYER,
      status: ParticipantStatus.APPROVED,
      user: {
        id: 'user2',
        username: 'player2',
        discordUsername: 'player2#9012',
        avatar: null,
      },
    },
  ],
  userParticipation: {
    id: 'participant1',
    userId: 'user1',
    role: ParticipantRole.PLAYER,
    status: ParticipantStatus.APPROVED,
  },
  roundDurationMinutes: 50,
  createdAt: new Date('2025-11-01'),
  updatedAt: new Date('2025-11-01'),
};

describe('TournamentDetailPage', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
      },
    });
    vi.clearAllMocks();
  });

  const renderComponent = (tournamentId = 'tournament1') => {
    return render(
      <HelmetProvider>
        <MemoryRouter initialEntries={[`/tournaments/${tournamentId}`]}>
          <QueryClientProvider client={queryClient}>
            <LanguageProvider>
              <AuthProvider>
                <Routes>
                  <Route path="/tournaments/:id" element={<TournamentDetailPage />} />
                </Routes>
              </AuthProvider>
            </LanguageProvider>
          </QueryClientProvider>
        </MemoryRouter>
      </HelmetProvider>
    );
  };

  it('renders tournament name and description', async () => {
    vi.mocked(tournamentService.getTournamentById).mockResolvedValue(mockTournament as any);
    vi.mocked(tournamentService.getStandings).mockResolvedValue([]);
    vi.mocked(tournamentService.getMatches).mockResolvedValue([]);

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Test Tournament')).toBeInTheDocument();
      expect(screen.getByText('A test tournament for testing')).toBeInTheDocument();
    });
  });

  it('displays tournament format badge', async () => {
    vi.mocked(tournamentService.getTournamentById).mockResolvedValue(mockTournament as any);
    vi.mocked(tournamentService.getStandings).mockResolvedValue([]);
    vi.mocked(tournamentService.getMatches).mockResolvedValue([]);

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('CORE')).toBeInTheDocument();
    });
  });

  it('displays tournament status', async () => {
    vi.mocked(tournamentService.getTournamentById).mockResolvedValue(mockTournament as any);
    vi.mocked(tournamentService.getStandings).mockResolvedValue([]);
    vi.mocked(tournamentService.getMatches).mockResolvedValue([]);

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText(/En cours|Ongoing/i)).toBeInTheDocument();
    });
  });

  it('displays location for in-person tournaments', async () => {
    vi.mocked(tournamentService.getTournamentById).mockResolvedValue(mockTournament as any);
    vi.mocked(tournamentService.getStandings).mockResolvedValue([]);
    vi.mocked(tournamentService.getMatches).mockResolvedValue([]);

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('Paris, France')).toBeInTheDocument();
    });
  });

  it('displays participant count', async () => {
    vi.mocked(tournamentService.getTournamentById).mockResolvedValue(mockTournament as any);
    vi.mocked(tournamentService.getStandings).mockResolvedValue([]);
    vi.mocked(tournamentService.getMatches).mockResolvedValue([]);

    renderComponent();

    await waitFor(() => {
      // Component displays "2 / 32" (with spaces)
      expect(screen.getByText(/2\s*\/\s*32/)).toBeInTheDocument();
    });
  });

  it('shows registration button for published tournaments', async () => {
    const notRegisteredTournament = {
      ...mockTournament,
      status: TournamentStatus.PUBLISHED,
      userParticipation: undefined,
      participants: [
        {
          id: 'participant2',
          userId: 'user2',
          role: ParticipantRole.PLAYER,
          status: ParticipantStatus.APPROVED,
          user: {
            id: 'user2',
            username: 'player2',
            discordUsername: 'player2#9012',
            avatar: null,
          },
        },
      ],
    };
    vi.mocked(tournamentService.getTournamentById).mockResolvedValue(notRegisteredTournament as any);
    vi.mocked(tournamentService.getStandings).mockResolvedValue([]);
    vi.mocked(tournamentService.getMatches).mockResolvedValue([]);

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText(/S'inscrire|Register/i)).toBeInTheDocument();
    });
  });

  it('displays user participation status when registered', async () => {
    const mockStandings = [
      {
        id: 'standing1',
        tournamentId: 'tournament1',
        participantId: 'participant1',
        participant: {
          userId: 'user1',
        },
        matchPoints: 3,
        matchWins: 1,
        matchLosses: 0,
        matchDraws: 0,
        gameWins: 2,
        gameLosses: 1,
        gwPercent: 0.667,
        omwPercent: 0.5,
        ogwPercent: 0.5,
        isDropped: false,
        droppedAfterRound: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];
    vi.mocked(tournamentService.getTournamentById).mockResolvedValue(mockTournament as any);
    vi.mocked(tournamentService.getStandings).mockResolvedValue(mockStandings as any);
    vi.mocked(tournamentService.getMatches).mockResolvedValue([]);

    renderComponent();

    await waitFor(() => {
      // User is participant1, should see "My Participation" section with "Active" status
      expect(screen.getByText(/Ma participation|My Participation/i)).toBeInTheDocument();
      expect(screen.getByText(/Active|Actif/i)).toBeInTheDocument();
    });
  });

  it('displays organizer information', async () => {
    vi.mocked(tournamentService.getTournamentById).mockResolvedValue(mockTournament as any);
    vi.mocked(tournamentService.getStandings).mockResolvedValue([]);
    vi.mocked(tournamentService.getMatches).mockResolvedValue([]);

    renderComponent();

    await waitFor(() => {
      expect(screen.getByText('organizer')).toBeInTheDocument();
    });
  });

  it('shows loading state initially', () => {
    vi.mocked(tournamentService.getTournamentById).mockImplementation(
      () => new Promise(() => {}) // Never resolves
    );

    renderComponent();

    expect(screen.getByAltText(/Loading/i)).toBeInTheDocument();
  });

  it('displays not found message for invalid tournament ID', async () => {
    vi.mocked(tournamentService.getTournamentById).mockRejectedValue(new Error('Not found'));

    renderComponent('invalid-id');

    await waitFor(() => {
      expect(screen.getByText(/Tournoi non trouvé/)).toBeInTheDocument();
    });
  });

  it('displays tabs (info, rounds, standings)', async () => {
    vi.mocked(tournamentService.getTournamentById).mockResolvedValue(mockTournament as any);
    vi.mocked(tournamentService.getStandings).mockResolvedValue([]);
    vi.mocked(tournamentService.getMatches).mockResolvedValue([]);

    renderComponent();

    await waitFor(() => {
      // Check for actual tab labels from translations
      const infoTabs = screen.getAllByText(/Informations|Information|Info/i);
      expect(infoTabs.length).toBeGreaterThan(0);
      const standingsTabs = screen.getAllByText(/Classement|Standings/i);
      expect(standingsTabs.length).toBeGreaterThan(0);
      const roundsTabs = screen.getAllByText(/Rondes|Rounds/i);
      expect(roundsTabs.length).toBeGreaterThan(0);
    });
  });
});

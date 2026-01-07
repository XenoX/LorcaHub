import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { tournamentService } from '../services/tournamentService';
import { setService } from '../services/setService';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from '../i18n/LanguageContext';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { TournamentCard } from '../components/tournaments/TournamentCard';
import { getDefaultTournamentBanner } from '../utils/tournamentImages';
import {
  TournamentFormat,
  TournamentStatus,
  UserTournamentRole,
  MyTournamentsFilters,
} from '../types/tournament.types';
import { Plus, Filter } from 'lucide-react';

export function MyTournamentsPage() {
  const { user } = useAuth();
  const t = useTranslation();
  const navigate = useNavigate();

  const [filters, setFilters] = useState<MyTournamentsFilters>({
    role: 'all',
    status: 'all',
    format: 'all',
  });

  // Fetch user's tournaments
  const {
    data: tournaments,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['myTournaments'],
    queryFn: () => tournamentService.getMyTournaments(),
    enabled: !!user,
  });

  // Fetch sets for default tournament banners
  const { data: sets = [] } = useQuery({
    queryKey: ['sets'],
    queryFn: () => setService.getAllSets(),
    staleTime: 1000 * 60 * 60, // 1 hour
  });

  // Filter tournaments based on selected filters
  const filteredTournaments = useMemo(() => {
    if (!tournaments) return [];

    let filtered = [...tournaments];

    // Filter by role
    if (filters.role && filters.role !== 'all') {
      filtered = filtered.filter((tournament) =>
        tournament.userRoles.includes(filters.role as UserTournamentRole)
      );
    }

    // Filter by status
    if (filters.status && filters.status !== 'all') {
      filtered = filtered.filter((tournament) => tournament.status === filters.status);
    }

    // Filter by format
    if (filters.format && filters.format !== 'all') {
      filtered = filtered.filter((tournament) => tournament.format === filters.format);
    }

    // Sort: DRAFT first, then ONGOING, PUBLISHED, COMPLETED, CANCELLED last
    filtered.sort((a, b) => {
      // Priority order: DRAFT (0), ONGOING (1), PUBLISHED (2), COMPLETED (3), CANCELLED (4)
      const getPriority = (status: TournamentStatus) => {
        switch (status) {
          case TournamentStatus.DRAFT: return 0;
          case TournamentStatus.ONGOING: return 1;
          case TournamentStatus.PUBLISHED: return 2;
          case TournamentStatus.COMPLETED: return 3;
          case TournamentStatus.CANCELLED: return 4;
          default: return 5;
        }
      };

      const priorityA = getPriority(a.status);
      const priorityB = getPriority(b.status);

      if (priorityA !== priorityB) {
        return priorityA - priorityB;
      }

      // Within same priority, sort by startDate
      // For COMPLETED/CANCELLED: most recent first (descending)
      // For others: upcoming first (ascending)
      if (a.status === TournamentStatus.COMPLETED || a.status === TournamentStatus.CANCELLED) {
        return new Date(b.startDate).getTime() - new Date(a.startDate).getTime();
      }
      return new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
    });

    return filtered;
  }, [tournaments, filters]);

  // Count tournaments by role
  const roleCounts = useMemo(() => {
    if (!tournaments) return { all: 0, creator: 0, admin: 0, headJudge: 0, judge: 0, participant: 0 };

    return {
      all: tournaments.length,
      creator: tournaments.filter((t) => t.userRoles.includes('creator')).length,
      admin: tournaments.filter((t) => t.userRoles.includes('admin')).length,
      headJudge: tournaments.filter((t) => t.userRoles.includes('headJudge')).length,
      judge: tournaments.filter((t) => t.userRoles.includes('judge')).length,
      participant: tournaments.filter((t) => t.userRoles.includes('participant')).length,
    };
  }, [tournaments]);

  const handleCreateTournament = () => {
    navigate('/tournaments/new');
  };

  if (!user) {
    navigate('/login');
    return null;
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-900 text-white">
      <SEO
        title={t.tournaments.myTournaments.title}
        description={t.tournaments.myTournaments.description}
        path="/profile/tournaments"
      />
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-600 bg-clip-text text-transparent">
              {t.tournaments.myTournaments.title}
            </h1>
            <p className="text-gray-400 mt-2">
              {t.tournaments.myTournaments.description}
            </p>
          </div>
          <button
            onClick={handleCreateTournament}
            className="mt-4 sm:mt-0 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg transition flex items-center gap-2"
          >
            <Plus size={20} />
            {t.tournaments.myTournaments.createTournament}
          </button>
        </div>

        {/* Filters - Only show if user has at least 4 tournaments */}
        {tournaments && tournaments.length >= 4 && (
        <div className="bg-gray-800 rounded-lg border border-gray-700 p-6 mb-6">
          <div className="flex items-center gap-2 mb-4">
            <Filter size={20} className="text-purple-400" />
            <h2 className="text-lg font-semibold">{t.tournaments.myTournaments.filters}</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Role Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                {t.tournaments.myTournaments.roleFilter}
              </label>
              <select
                value={filters.role || 'all'}
                onChange={(e) => setFilters({ ...filters, role: e.target.value as any })}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-white"
              >
                <option value="all">{t.tournaments.myTournaments.allRoles} ({roleCounts.all})</option>
                <option value="creator">{t.tournaments.myTournaments.created} ({roleCounts.creator})</option>
                <option value="admin">{t.tournaments.roles.admin || 'Admin'} ({roleCounts.admin})</option>
                <option value="headJudge">{t.tournaments.myTournaments.headJudge} ({roleCounts.headJudge})</option>
                <option value="judge">{t.tournaments.roles.judge} ({roleCounts.judge})</option>
                <option value="participant">{t.tournaments.myTournaments.participant} ({roleCounts.participant})</option>
              </select>
            </div>

            {/* Status Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                {t.tournaments.myTournaments.statusFilter}
              </label>
              <select
                value={filters.status || 'all'}
                onChange={(e) => setFilters({ ...filters, status: e.target.value as any })}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-white"
              >
                <option value="all">{t.tournaments.myTournaments.allRoles}</option>
                <option value={TournamentStatus.DRAFT}>{t.tournaments.statuses.draft}</option>
                <option value={TournamentStatus.PUBLISHED}>{t.tournaments.statuses.published}</option>
                <option value={TournamentStatus.ONGOING}>{t.tournaments.statuses.ongoing}</option>
                <option value={TournamentStatus.COMPLETED}>{t.tournaments.statuses.completed}</option>
                <option value={TournamentStatus.CANCELLED}>{t.tournaments.statuses.cancelled}</option>
              </select>
            </div>

            {/* Format Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                {t.tournaments.myTournaments.formatFilter}
              </label>
              <select
                value={filters.format || 'all'}
                onChange={(e) => setFilters({ ...filters, format: e.target.value as any })}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-white"
              >
                <option value="all">{t.tournaments.myTournaments.allRoles}</option>
                <option value={TournamentFormat.CORE}>Core</option>
                <option value={TournamentFormat.INFINITY}>Infinity</option>
              </select>
            </div>
          </div>
        </div>
        )}

        {/* Content */}
        {isLoading ? (
          <div className="flex justify-center py-12">
            <LoadingSpinner />
          </div>
        ) : error ? (
          <div className="bg-red-900/20 border border-red-500 rounded-lg p-6 text-center">
            <p className="text-red-400">
              {t.tournaments.myTournaments.errorLoading}
            </p>
          </div>
        ) : filteredTournaments.length === 0 ? (
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-12 text-center">
            <p className="text-gray-400 text-lg mb-4">
              {tournaments && tournaments.length > 0
                ? t.tournaments.myTournaments.noTournamentsWithFilters
                : t.tournaments.myTournaments.noTournaments}
            </p>
            {(!tournaments || tournaments.length === 0) && (
              <button
                onClick={handleCreateTournament}
                className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg transition inline-flex items-center gap-2"
              >
                <Plus size={20} />
                {t.tournaments.myTournaments.createFirstTournament}
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredTournaments.map((tournament) => (
              <TournamentCard
                key={tournament.id}
                tournament={tournament}
                defaultImageUrl={getDefaultTournamentBanner(tournament.startDate, sets)}
              />
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

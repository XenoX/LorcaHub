import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '../../components/layout/Header';
import { Footer } from '../../components/layout/Footer';
import { Avatar } from '../../components/common/Avatar';
import { ColorIcons } from '../../components/cards/ColorIcon';
import {
  getGlobalStats,
  getReportStats,
  getUsers,
  getDecks,
  getTeams,
  getTournaments,
  getCacheStats,
  reloadCache,
  type GlobalStats,
  type ReportStats,
  type AdminUser,
  type AdminDeck,
  type AdminTeam,
  type CacheStats,
} from '../../services/adminService';
import { cardService } from '../../services/cardService';
import { useLanguage } from '../../i18n/LanguageContext';
import { Trophy, User, Layers, Users, ExternalLink, Database, RefreshCw } from 'lucide-react';
import { slugify } from '../../utils/slugUtils';

interface AdminTournament {
  id: string;
  name: string;
  startDate: string;
  status: string;
  format: string;
  playType: string;
  maxPlayers: number;
  _count?: {
    participants: number;
  };
}

export function AdminDashboard() {
  const { t } = useLanguage();
  const [stats, setStats] = useState<GlobalStats | null>(null);
  const [reportStats, setReportStats] = useState<ReportStats | null>(null);
  const [cacheStats, setCacheStats] = useState<CacheStats | null>(null);
  const [latestUsers, setLatestUsers] = useState<AdminUser[]>([]);
  const [latestDecks, setLatestDecks] = useState<AdminDeck[]>([]);
  const [latestTeams, setLatestTeams] = useState<AdminTeam[]>([]);
  const [latestTournaments, setLatestTournaments] = useState<AdminTournament[]>([]);
  const [totalCards, setTotalCards] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [cacheReloading, setCacheReloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [statsData, reportsData, cardsCount, cacheData, usersData, decksData, teamsData, tournamentsData] = await Promise.all([
        getGlobalStats(),
        getReportStats(),
        cardService.getTotalCardCount(),
        getCacheStats().catch(() => null),
        getUsers({ limit: 5 }),
        getDecks({ limit: 5, sortBy: 'createdAt', sortOrder: 'desc' }),
        getTeams({ limit: 5, sortBy: 'createdAt' }),
        getTournaments({ limit: 5 }),
      ]);

      setStats(statsData);
      setReportStats(reportsData);
      setTotalCards(cardsCount);
      setCacheStats(cacheData);
      setLatestUsers(usersData.users);
      setLatestDecks(decksData.decks);
      setLatestTeams(teamsData.teams);
      setLatestTournaments(tournamentsData.tournaments);
    } catch (err: any) {
      console.error('Error loading dashboard data:', err);
      setError(err.response?.data?.error || t.admin.dashboard.error);
    } finally {
      setLoading(false);
    }
  };

  const handleReloadCache = async () => {
    try {
      setCacheReloading(true);
      const result = await reloadCache();
      setCacheStats(result.stats);
    } catch (err: any) {
      console.error('Error reloading cache:', err);
    } finally {
      setCacheReloading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      month: 'short',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col">
        <Header />
        <main className="flex-grow container mx-auto px-4 py-8">
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto">
                <svg
                  className="animate-spin text-purple-500"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
              </div>
              <h2 className="mt-4 text-xl text-gray-400">{t.admin.dashboard.loading}</h2>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col">
        <Header />
        <main className="flex-grow container mx-auto px-4 py-8">
          <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-4">
            <p className="text-red-400">{error || t.admin.dashboard.error}</p>
            <button
              onClick={loadDashboardData}
              className="mt-4 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400 transition-colors"
            >
              {t.admin.dashboard.retry}
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">{t.admin.dashboard.title}</h1>
          <p className="text-gray-400">{t.admin.dashboard.subtitle}</p>
        </div>

        {/* Navigation */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          <Link
            to="/admin/users"
            className="bg-gray-800 hover:bg-gray-750 rounded-lg p-4 border border-gray-700 hover:border-purple-500/50 transition-all"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">{t.admin.dashboard.users}</p>
                <p className="text-2xl font-bold text-white">{stats.overview.totalUsers}</p>
              </div>
              <svg className="w-8 h-8 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
          </Link>

          <Link
            to="/admin/decks"
            className="bg-gray-800 hover:bg-gray-750 rounded-lg p-4 border border-gray-700 hover:border-purple-500/50 transition-all"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">{t.admin.dashboard.decks}</p>
                <p className="text-2xl font-bold text-white">{stats.overview.totalDecks}</p>
              </div>
              <svg className="w-8 h-8 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
          </Link>

          <Link
            to="/admin/teams"
            className="bg-gray-800 hover:bg-gray-750 rounded-lg p-4 border border-gray-700 hover:border-purple-500/50 transition-all"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">{t.admin.dashboard.teams}</p>
                <p className="text-2xl font-bold text-white">{stats.overview.totalTeams}</p>
              </div>
              <svg className="w-8 h-8 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
          </Link>

          <Link
            to="/admin/tournaments"
            className="bg-gray-800 hover:bg-gray-750 rounded-lg p-4 border border-gray-700 hover:border-purple-500/50 transition-all"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">{t.admin.dashboard.tournaments || 'Tournois'}</p>
                <p className="text-2xl font-bold text-white">{stats.overview.totalTournaments}</p>
              </div>
              <Trophy size={32} className="text-yellow-400" />
            </div>
          </Link>

          <Link
            to="/admin/reports"
            className="bg-gray-800 hover:bg-gray-750 rounded-lg p-4 border border-gray-700 hover:border-purple-500/50 transition-all"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">{t.admin.dashboard.reports}</p>
                <p className="text-2xl font-bold text-white">{reportStats ? (reportStats.pending + reportStats.underReview) : 0}</p>
              </div>
              <svg className="w-8 h-8 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
          </Link>

          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">{t.admin.dashboard.cards}</p>
                <p className="text-2xl font-bold text-white">{totalCards}</p>
              </div>
              <svg className="w-8 h-8 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
              </svg>
            </div>
          </div>
        </div>

        {/* Recent Activity Card */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-8">
          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <h3 className="text-sm font-medium text-gray-400 mb-2">{t.admin.dashboard.users}</h3>
            <p className="text-3xl font-bold text-blue-400">+{stats.recentActivity.newUsersLast7Days} <span className="text-sm text-gray-500">(7j)</span></p>
          </div>

          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <h3 className="text-sm font-medium text-gray-400 mb-2">{t.admin.dashboard.decks}</h3>
            <p className="text-3xl font-bold text-purple-400">+{stats.recentActivity.newDecksLast7Days} <span className="text-sm text-gray-500">(7j)</span></p>
          </div>

          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <h3 className="text-sm font-medium text-gray-400 mb-2">{t.admin.dashboard.teams}</h3>
            <p className="text-3xl font-bold text-green-400">+{stats.recentActivity.newTeamsLast7Days} <span className="text-sm text-gray-500">(7j)</span></p>
          </div>

          <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
            <h3 className="text-sm font-medium text-gray-400 mb-2">{t.admin.dashboard.tournaments || 'Tournois'}</h3>
            <p className="text-3xl font-bold text-yellow-400">+{stats.recentActivity.newTournamentsLast7Days} <span className="text-sm text-gray-500">(7j)</span></p>
          </div>
        </div>

        {/* Cache Stats */}
        {cacheStats && (
          <div className="bg-gray-800 rounded-lg border border-gray-700 mb-8">
            <div className="p-4 border-b border-gray-700 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database size={18} className="text-cyan-400" />
                <h3 className="font-semibold text-white">Cache Redis</h3>
              </div>
              <button
                onClick={handleReloadCache}
                disabled={cacheReloading}
                className="flex items-center gap-2 px-3 py-1.5 bg-cyan-600 hover:bg-cyan-700 disabled:bg-cyan-800 disabled:cursor-not-allowed text-white text-sm rounded-lg transition-colors"
              >
                <RefreshCw size={14} className={cacheReloading ? 'animate-spin' : ''} />
                {cacheReloading ? 'Rechargement...' : 'Recharger'}
              </button>
            </div>
            <div className="p-4 grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-gray-400 mb-1">Cartes en cache</p>
                <p className="text-xl font-bold text-white">{cacheStats.cardCount.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-1">Taille mémoire</p>
                <p className="text-xl font-bold text-white">
                  {(cacheStats.memorySizeBytes / (1024 * 1024)).toFixed(1)} MB
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-1">Statut</p>
                <p className={`text-xl font-bold ${cacheStats.isWarmedUp ? 'text-green-400' : 'text-orange-400'}`}>
                  {cacheStats.isWarmedUp ? 'Actif' : 'Froid'}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-1">Dernier rechargement</p>
                <p className="text-sm font-medium text-white">
                  {cacheStats.lastReload
                    ? new Date(cacheStats.lastReload).toLocaleString('fr-FR', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : 'Jamais'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Latest Items Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Latest Users */}
          <div className="bg-gray-800 rounded-lg border border-gray-700">
            <div className="p-4 border-b border-gray-700 flex items-center gap-2">
              <User size={18} className="text-blue-400" />
              <h3 className="font-semibold text-white">Derniers utilisateurs</h3>
            </div>
            <div className="p-4 space-y-3">
              {latestUsers.length === 0 ? (
                <p className="text-gray-500 text-sm text-center py-4">Aucune donnée</p>
              ) : (
                latestUsers.map((user) => (
                  <a
                    key={user.id}
                    href={`/profile/${user.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-700/50 transition-colors group"
                  >
                    <Avatar
                      src={user.avatar}
                      alt={user.displayName}
                      size="sm"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white truncate group-hover:text-blue-400 transition-colors">{user.displayName}</p>
                      <p className="text-xs text-gray-500">{formatDate(user.createdAt)}</p>
                    </div>
                    <ExternalLink size={14} className="text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                ))
              )}
            </div>
          </div>

          {/* Latest Decks */}
          <div className="bg-gray-800 rounded-lg border border-gray-700">
            <div className="p-4 border-b border-gray-700 flex items-center gap-2">
              <Layers size={18} className="text-purple-400" />
              <h3 className="font-semibold text-white">Derniers decks</h3>
            </div>
            <div className="p-4 space-y-3">
              {latestDecks.length === 0 ? (
                <p className="text-gray-500 text-sm text-center py-4">Aucune donnée</p>
              ) : (
                latestDecks.map((deck) => (
                  <a
                    key={deck.id}
                    href={`/decks/${deck.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-700/50 transition-colors group"
                  >
                    <div className="flex-shrink-0">
                      <ColorIcons colors={deck.colors} size="sm" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white truncate group-hover:text-purple-400 transition-colors">{deck.name}</p>
                      <p className="text-xs text-gray-500">{deck.authorDisplayName} • {formatDate(deck.createdAt)}</p>
                    </div>
                    <ExternalLink size={14} className="text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                ))
              )}
            </div>
          </div>

          {/* Latest Teams */}
          <div className="bg-gray-800 rounded-lg border border-gray-700">
            <div className="p-4 border-b border-gray-700 flex items-center gap-2">
              <Users size={18} className="text-green-400" />
              <h3 className="font-semibold text-white">Dernières équipes</h3>
            </div>
            <div className="p-4 space-y-3">
              {latestTeams.length === 0 ? (
                <p className="text-gray-500 text-sm text-center py-4">Aucune donnée</p>
              ) : (
                latestTeams.map((team) => (
                  <a
                    key={team.id}
                    href={`/teams/${team.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-700/50 transition-colors group"
                  >
                    {team.avatarUrl ? (
                      <img src={team.avatarUrl} alt={team.name} className="w-8 h-8 rounded-full object-cover" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center">
                        <Users size={14} className="text-green-400" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white truncate group-hover:text-green-400 transition-colors">
                        {team.name} <span className="text-gray-500">#{team.tag}{team.tagNumber}</span>
                      </p>
                      <p className="text-xs text-gray-500">{team._count.members} membres • {formatDate(team.createdAt)}</p>
                    </div>
                    <ExternalLink size={14} className="text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                ))
              )}
            </div>
          </div>

          {/* Latest Tournaments */}
          <div className="bg-gray-800 rounded-lg border border-gray-700">
            <div className="p-4 border-b border-gray-700 flex items-center gap-2">
              <Trophy size={18} className="text-yellow-400" />
              <h3 className="font-semibold text-white">Derniers tournois</h3>
            </div>
            <div className="p-4 space-y-3">
              {latestTournaments.length === 0 ? (
                <p className="text-gray-500 text-sm text-center py-4">Aucune donnée</p>
              ) : (
                latestTournaments.map((tournament) => (
                  <a
                    key={tournament.id}
                    href={`/tournaments/${tournament.id}/${slugify(tournament.name)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-700/50 transition-colors group"
                  >
                    <div className="w-8 h-8 rounded-full bg-yellow-500/20 flex items-center justify-center flex-shrink-0">
                      <Trophy size={14} className="text-yellow-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white truncate group-hover:text-yellow-400 transition-colors">{tournament.name}</p>
                      <p className="text-xs text-gray-500">{tournament.format} • {formatDate(tournament.startDate)}</p>
                    </div>
                    <ExternalLink size={14} className="text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </a>
                ))
              )}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

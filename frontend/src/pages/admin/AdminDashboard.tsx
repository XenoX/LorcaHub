import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '../../components/layout/Header';
import { Footer } from '../../components/layout/Footer';
import { Avatar } from '../../components/common/Avatar';
import { ColorIcons } from '../../components/cards/ColorIcon';
import {
  getGlobalStats,
  getReportStats,
  getCardMarketUrlChangeStats,
  getUsers,
  getDecks,
  getTeams,
  getTournaments,
  getTodayTournaments,
  getCacheStats,
  getRefDataCacheStats,
  getPopularCardsCacheStats,
  getPriceCacheStats,
  getStatisticsCacheStats,
  reloadCache,
  reloadRefDataCache,
  reloadPriceCache,
  reloadPopularCardsCache,
  reloadStatisticsCache,
  getRoomStats,
  cleanupDuelRooms,
  broadcastUpdate,
  getUpdatesClientsCount,
  getMonthlyGrowth,
  getLanguageDistribution,
  getAdminErrata,
  type GlobalStats,
  type ReportStats,
  type CardMarketUrlChangeStats,
  type AdminUser,
  type AdminDeck,
  type AdminTeam,
  type CacheStats,
  type RefDataCacheStats,
  type PopularCardsCacheStats,
  type PriceCacheStats,
  type StatisticsCacheStats,
  type RoomStats,
  type MonthlyGrowthData,
  type LanguageDistribution,
} from '../../services/adminService';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { cardService } from '../../services/cardService';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import { Trophy, User, Layers, Users, ExternalLink, Database, RefreshCw, AlertTriangle, CreditCard, Calendar, Play, Gamepad2, Hash, Trash2, Euro, Star, Radio, TrendingUp, BookOpen, Swords, Link2, FileWarning } from 'lucide-react';
import { slugify } from '../../utils/slugUtils';

interface AdminTournament {
  id: string;
  name: string;
  startDate: string;
  status: string;
  format: string;
  playType: string;
  maxPlayers: number;
  createdAt?: string;
  _count?: {
    participants: number;
  };
}

interface RecentItem {
  id: string;
  type: 'user' | 'deck' | 'team' | 'tournament';
  name: string;
  subtitle?: string;
  createdAt: string;
  avatar?: string | null;
  colors?: string[];
  href: string;
  isPublic?: boolean;
}

export function AdminDashboard() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const [stats, setStats] = useState<GlobalStats | null>(null);
  const [reportStats, setReportStats] = useState<ReportStats | null>(null);
  const [cardMarketUrlStats, setCardMarketUrlStats] = useState<CardMarketUrlChangeStats | null>(null);
  const [cacheStats, setCacheStats] = useState<CacheStats | null>(null);
  const [refDataCacheStats, setRefDataCacheStats] = useState<RefDataCacheStats | null>(null);
  const [popularCardsCacheStats, setPopularCardsCacheStats] = useState<PopularCardsCacheStats | null>(null);
  const [priceCacheStats, setPriceCacheStats] = useState<PriceCacheStats | null>(null);
  const [statisticsCacheStats, setStatisticsCacheStats] = useState<StatisticsCacheStats | null>(null);
  const [latestUsers, setLatestUsers] = useState<AdminUser[]>([]);
  const [latestDecks, setLatestDecks] = useState<AdminDeck[]>([]);
  const [latestTeams, setLatestTeams] = useState<AdminTeam[]>([]);
  const [latestTournaments, setLatestTournaments] = useState<AdminTournament[]>([]);
  const [todayTournaments, setTodayTournaments] = useState<AdminTournament[]>([]);
  const [roomStats, setRoomStats] = useState<RoomStats | null>(null);
  const [totalCards, setTotalCards] = useState<number>(0);
  const [totalErrata, setTotalErrata] = useState<number>(0);
  const [updatesClientsCount, setUpdatesClientsCount] = useState<number>(0);
  const [monthlyGrowth, setMonthlyGrowth] = useState<MonthlyGrowthData[]>([]);
  const [languageDistribution, setLanguageDistribution] = useState<LanguageDistribution[]>([]);
  const [growthType, setGrowthType] = useState<'users' | 'decks' | 'teams' | 'tournaments' | 'duels'>('decks');
  const [chartTab, setChartTab] = useState<'growth' | 'languages'>('growth');
  const [loading, setLoading] = useState(true);
  const [cacheReloading, setCacheReloading] = useState(false);
  const [priceCacheReloading, setPriceCacheReloading] = useState(false);
  const [popularCacheReloading, setPopularCacheReloading] = useState(false);
  const [statisticsCacheReloading, setStatisticsCacheReloading] = useState(false);
  const [roomsReloading, setRoomsReloading] = useState(false);
  const [duelCleaning, setDuelCleaning] = useState(false);
  const [broadcasting, setBroadcasting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [statsData, reportsData, cardMarketUrlStatsData, cardsCount, errataData, cacheData, refDataCacheData, popularCardsCacheData, priceCacheData, statisticsCacheData, usersData, decksData, teamsData, tournamentsData, todayTournamentsData, roomStatsData, updatesClientsData, monthlyGrowthData, languageDistributionData] = await Promise.all([
        getGlobalStats(),
        getReportStats(),
        getCardMarketUrlChangeStats().catch(() => null),
        cardService.getTotalCardCount(),
        getAdminErrata({ limit: 1 }).catch(() => null),
        getCacheStats().catch(() => null),
        getRefDataCacheStats().catch(() => null),
        getPopularCardsCacheStats().catch(() => null),
        getPriceCacheStats().catch(() => null),
        getStatisticsCacheStats().catch(() => null),
        getUsers({ limit: 5 }),
        getDecks({ limit: 8, sortBy: 'createdAt', sortOrder: 'desc' }),
        getTeams({ limit: 5, sortBy: 'createdAt' }),
        getTournaments({ limit: 5 }),
        getTodayTournaments().catch(() => []),
        getRoomStats().catch(() => null),
        getUpdatesClientsCount().catch(() => ({ count: 0 })),
        getMonthlyGrowth(12).catch(() => []),
        getLanguageDistribution().catch(() => []),
      ]);

      setStats(statsData);
      setReportStats(reportsData);
      setCardMarketUrlStats(cardMarketUrlStatsData);
      setTotalCards(cardsCount);
      setTotalErrata(errataData?.pagination.total ?? 0);
      setCacheStats(cacheData);
      setRefDataCacheStats(refDataCacheData);
      setPopularCardsCacheStats(popularCardsCacheData);
      setPriceCacheStats(priceCacheData);
      setStatisticsCacheStats(statisticsCacheData);
      setLatestUsers(usersData.users);
      setLatestDecks(decksData.decks);
      setLatestTeams(teamsData.teams);
      setLatestTournaments(tournamentsData.tournaments);
      setTodayTournaments(todayTournamentsData);
      setRoomStats(roomStatsData);
      setUpdatesClientsCount(updatesClientsData.count);
      setMonthlyGrowth(monthlyGrowthData);
      setLanguageDistribution(languageDistributionData);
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
      // Reload reference data first (sets, abilities, subtypes)
      const refDataResult = await reloadRefDataCache();
      setRefDataCacheStats(refDataResult.stats);
      // Then reload cards cache
      const cardsResult = await reloadCache();
      setCacheStats(cardsResult.stats);
    } catch (err: any) {
      console.error('Error reloading cache:', err);
    } finally {
      setCacheReloading(false);
    }
  };

  const handleReloadPopularCardsCache = async () => {
    try {
      setPopularCacheReloading(true);
      const result = await reloadPopularCardsCache();
      setPopularCardsCacheStats(result.stats);
    } catch (err: any) {
      console.error('Error reloading popular cards cache:', err);
    } finally {
      setPopularCacheReloading(false);
    }
  };

  const handleReloadPriceCache = async () => {
    try {
      setPriceCacheReloading(true);
      const result = await reloadPriceCache();
      setPriceCacheStats(result.stats);
    } catch (err: any) {
      console.error('Error reloading price cache:', err);
    } finally {
      setPriceCacheReloading(false);
    }
  };

  const handleReloadStatisticsCache = async () => {
    try {
      setStatisticsCacheReloading(true);
      const result = await reloadStatisticsCache();
      setStatisticsCacheStats(result.stats);
    } catch (err: any) {
      console.error('Error reloading statistics cache:', err);
    } finally {
      setStatisticsCacheReloading(false);
    }
  };

  const handleRefreshRooms = async () => {
    try {
      setRoomsReloading(true);
      const data = await getRoomStats();
      setRoomStats(data);
    } catch (err: any) {
      console.error('Error refreshing room stats:', err);
    } finally {
      setRoomsReloading(false);
    }
  };

  const handleCleanupDuelRooms = async () => {
    try {
      setDuelCleaning(true);
      const result = await cleanupDuelRooms();
      // Refresh room stats after cleanup
      const data = await getRoomStats();
      setRoomStats(data);
      if (result.totalCleaned > 0) {
        alert(`${result.totalCleaned} room(s) inactive(s) nettoyée(s)`);
      } else {
        alert('Aucune room inactive à nettoyer');
      }
    } catch (err: any) {
      console.error('Error cleaning up duel rooms:', err);
      alert('Erreur lors du nettoyage des rooms');
    } finally {
      setDuelCleaning(false);
    }
  };

  const handleBroadcastUpdate = async () => {
    try {
      setBroadcasting(true);
      await broadcastUpdate();
      alert('Notification de mise à jour envoyée à tous les utilisateurs connectés');
    } catch (err: any) {
      console.error('Error broadcasting update:', err);
      alert('Erreur lors de l\'envoi de la notification');
    } finally {
      setBroadcasting(false);
    }
  };

  // Merge all recent items into a single chronological list
  const recentItems = useMemo<RecentItem[]>(() => {
    const items: RecentItem[] = [];

    latestUsers.forEach(user => {
      items.push({
        id: user.id,
        type: 'user',
        name: user.displayName,
        createdAt: user.createdAt,
        avatar: user.avatar,
        href: `/profile/${user.id}`,
      });
    });

    latestDecks.forEach(deck => {
      items.push({
        id: deck.id,
        type: 'deck',
        name: deck.name,
        subtitle: deck.authorDisplayName,
        createdAt: deck.createdAt,
        colors: deck.colors,
        href: `/decks/${deck.id}`,
        isPublic: deck.isPublic,
      });
    });

    latestTeams.forEach(team => {
      items.push({
        id: team.id,
        type: 'team',
        name: `${team.name}`,
        subtitle: `#${team.tag}${team.tagNumber} • ${team._count.members} membres`,
        createdAt: team.createdAt,
        avatar: team.avatarUrl,
        href: `/teams/${team.id}`,
      });
    });

    latestTournaments.forEach(tournament => {
      items.push({
        id: tournament.id,
        type: 'tournament',
        name: tournament.name,
        subtitle: tournament.format,
        createdAt: tournament.createdAt || tournament.startDate,
        href: `/tournaments/${tournament.id}/${slugify(tournament.name)}`,
      });
    });

    // Sort by createdAt descending
    return items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 15);
  }, [latestUsers, latestDecks, latestTeams, latestTournaments]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getTypeIcon = (type: RecentItem['type']) => {
    switch (type) {
      case 'user':
        return <User size={16} className="text-blue-400" />;
      case 'deck':
        return <Layers size={16} className="text-purple-400" />;
      case 'team':
        return <Users size={16} className="text-green-400" />;
      case 'tournament':
        return <Trophy size={16} className="text-yellow-400" />;
    }
  };

  const getTypeColor = (type: RecentItem['type']) => {
    switch (type) {
      case 'user':
        return 'text-blue-400';
      case 'deck':
        return 'text-purple-400';
      case 'team':
        return 'text-green-400';
      case 'tournament':
        return 'text-yellow-400';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col">
        <Header />
        <main className="flex-grow container mx-auto py-8">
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
        <main className="flex-grow container mx-auto py-8">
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
      <main className="flex-grow container mx-auto py-8">
        {/* Stats Grid - Merged navigation + recent activity */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-8 gap-4 mb-8">
          <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
            <Link
              to="/admin/users"
              className="block p-4 hover:bg-gray-750 transition-all border-b border-gray-700"
            >
              <div className="flex items-center justify-between mb-1">
                <p className="text-gray-400 text-sm">{t.admin.dashboard.users}</p>
                <User size={16} className="text-blue-400" />
              </div>
              <p className="text-xl font-bold text-white">{stats.overview.totalUsers.toLocaleString()} <span className="text-xs font-normal text-blue-400">+{stats.recentActivity.newUsersLast7Days} (7j)</span></p>
            </Link>
            <Link
              to="/admin/teams"
              className="block p-4 hover:bg-gray-750 transition-all"
            >
              <div className="flex items-center justify-between mb-1">
                <p className="text-gray-400 text-sm">{t.admin.dashboard.teams}</p>
                <Users size={16} className="text-green-400" />
              </div>
              <p className="text-xl font-bold text-white">{stats.overview.totalTeams.toLocaleString()} <span className="text-xs font-normal text-green-400">+{stats.recentActivity.newTeamsLast7Days} (7j)</span></p>
            </Link>
          </div>

          <Link
            to="/admin/decks"
            className="bg-gray-800 hover:bg-gray-750 rounded-lg p-4 border border-gray-700 hover:border-purple-500/50 transition-all group"
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-gray-400 text-sm">{t.admin.dashboard.decks}</p>
              <Layers size={20} className="text-purple-400" />
            </div>
            <p className="text-2xl font-bold text-white">{stats.overview.totalDecks.toLocaleString()}</p>
            <p className="text-xs text-purple-400 mt-1">+{stats.recentActivity.newDecksLast7Days} (7j)</p>
          </Link>

          <Link
            to="/admin/tournaments"
            className="bg-gray-800 hover:bg-gray-750 rounded-lg p-4 border border-gray-700 hover:border-yellow-500/50 transition-all group"
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-gray-400 text-sm">{t.admin.dashboard.tournaments || 'Tournois'}</p>
              <Trophy size={20} className="text-yellow-400" />
            </div>
            <p className="text-2xl font-bold text-white">{stats.overview.totalTournaments.toLocaleString()}</p>
            <p className="text-xs text-yellow-400 mt-1">+{stats.recentActivity.newTournamentsLast7Days} (7j)</p>
          </Link>

          <Link
            to="/admin/duels"
            className="bg-gray-800 hover:bg-gray-750 rounded-lg p-4 border border-gray-700 hover:border-orange-500/50 transition-all group"
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-gray-400 text-sm">Duels</p>
              <Swords size={20} className="text-orange-400" />
            </div>
            <p className="text-2xl font-bold text-white">{stats.overview.totalDuels?.toLocaleString() ?? 0}</p>
            <p className="text-xs text-orange-400 mt-1">+{stats.recentActivity.newDuelsLast7Days ?? 0} (7j)</p>
          </Link>

          <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
            <Link
              to="/admin/reports"
              className="block p-4 hover:bg-gray-750 transition-all border-b border-gray-700"
            >
              <div className="flex items-center justify-between mb-1">
                <p className="text-gray-400 text-sm">{t.admin.dashboard.reports}</p>
                <AlertTriangle size={16} className="text-red-400" />
              </div>
              <p className="text-xl font-bold text-white">{reportStats ? (reportStats.pending + reportStats.underReview) : 0} <span className="text-xs font-normal text-red-400">en attente</span></p>
            </Link>
            <Link
              to="/admin/cardmarket-urls"
              className="block p-4 hover:bg-gray-750 transition-all"
            >
              <div className="flex items-center justify-between mb-1">
                <p className="text-gray-400 text-sm">{t.admin.dashboard.cardMarketUrls}</p>
                <Link2 size={16} className="text-teal-400" />
              </div>
              <p className="text-xl font-bold text-white">{cardMarketUrlStats ? cardMarketUrlStats.pending : 0} <span className="text-xs font-normal text-teal-400">{t.admin.cardMarketUrls.pending}</span></p>
            </Link>
          </div>

          <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
            <Link
              to="/admin/cards"
              className="block p-4 hover:bg-gray-750 transition-all border-b border-gray-700"
            >
              <div className="flex items-center justify-between mb-1">
                <p className="text-gray-400 text-sm">{t.admin.dashboard.cards}</p>
                <CreditCard size={16} className="text-amber-400" />
              </div>
              <p className="text-xl font-bold text-white">{totalCards.toLocaleString()} <span className="text-xs font-normal text-amber-400">{stats.overview.usersWithCollection.toLocaleString()} collectionneurs</span></p>
            </Link>
            <Link
              to="/admin/data"
              className="block p-4 hover:bg-gray-750 transition-all"
            >
              <div className="flex items-center justify-between mb-1">
                <p className="text-gray-400 text-sm">{t.admin.dashboard.data || 'Données'}</p>
                <BookOpen size={16} className="text-cyan-400" />
              </div>
              <p className="text-xl font-bold text-white">{refDataCacheStats?.setCount ?? '-'} <span className="text-xs font-normal text-cyan-400">{refDataCacheStats?.abilityCount ?? '-'} abilities, {refDataCacheStats?.subtypeCount ?? '-'} classif.</span></p>
            </Link>
          </div>

          <Link
            to="/admin/errata"
            className="bg-gray-800 hover:bg-gray-750 rounded-lg p-4 border border-gray-700 hover:border-red-500/50 transition-all group"
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-gray-400 text-sm">{t.admin.dashboard.errata}</p>
              <FileWarning size={20} className="text-red-400" />
            </div>
            <p className="text-2xl font-bold text-white">{totalErrata.toLocaleString()}</p>
          </Link>
        </div>

        {/* Charts Section */}
        {(monthlyGrowth.length > 0 || languageDistribution.length > 0) && (
          <div className="xl:flex xl:gap-6 mb-8">
            {/* Tab switcher — visible only on < xl */}
            <div className="xl:hidden flex mb-4 bg-gray-800 rounded-lg border border-gray-700 p-1">
              <button
                onClick={() => setChartTab('growth')}
                className={`flex-1 px-3 py-2 text-sm font-medium rounded-md transition-all ${
                  chartTab === 'growth'
                    ? 'bg-gray-700 text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Croissance mensuelle
              </button>
              <button
                onClick={() => setChartTab('languages')}
                className={`flex-1 px-3 py-2 text-sm font-medium rounded-md transition-all ${
                  chartTab === 'languages'
                    ? 'bg-gray-700 text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Langues
              </button>
            </div>

            {/* Monthly Growth — always visible on xl, conditional on < xl */}
            {monthlyGrowth.length > 0 && (
              <div className={`xl:flex-[2] ${chartTab !== 'growth' ? 'hidden xl:block' : ''}`}>
                <div className="bg-gray-800 rounded-lg border border-gray-700">
                  <div className="p-4 border-b border-gray-700 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <TrendingUp size={18} className="text-emerald-400" />
                      <h3 className="font-semibold text-white hidden sm:block">Croissance mensuelle</h3>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setGrowthType('users')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                          growthType === 'users'
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-700 text-gray-400 hover:bg-gray-600 hover:text-white'
                        }`}
                      >
                        Utilisateurs
                      </button>
                      <button
                        onClick={() => setGrowthType('decks')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                          growthType === 'decks'
                            ? 'bg-purple-600 text-white'
                            : 'bg-gray-700 text-gray-400 hover:bg-gray-600 hover:text-white'
                        }`}
                      >
                        Decks
                      </button>
                      <button
                        onClick={() => setGrowthType('teams')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                          growthType === 'teams'
                            ? 'bg-green-600 text-white'
                            : 'bg-gray-700 text-gray-400 hover:bg-gray-600 hover:text-white'
                        }`}
                      >
                        Équipes
                      </button>
                      <button
                        onClick={() => setGrowthType('tournaments')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                          growthType === 'tournaments'
                            ? 'bg-yellow-600 text-white'
                            : 'bg-gray-700 text-gray-400 hover:bg-gray-600 hover:text-white'
                        }`}
                      >
                        Tournois
                      </button>
                      <button
                        onClick={() => setGrowthType('duels')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                          growthType === 'duels'
                            ? 'bg-orange-600 text-white'
                            : 'bg-gray-700 text-gray-400 hover:bg-gray-600 hover:text-white'
                        }`}
                      >
                        Duels
                      </button>
                    </div>
                  </div>
                  <div className="p-4">
                    {(() => {
                      const chartData = monthlyGrowth.map((d, index) => {
                        const isLastMonth = index === monthlyGrowth.length - 1;
                        const monthDate = new Date(d.month + '-01');
                        const now = new Date();
                        const isCurrentMonth = monthDate.getMonth() === now.getMonth() && monthDate.getFullYear() === now.getFullYear();

                        let forecast = 0;
                        if (isLastMonth && isCurrentMonth) {
                          const dayOfMonth = now.getDate();
                          const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
                          const remainingDays = daysInMonth - dayOfMonth;
                          const currentValue = d[growthType];
                          const avgPerDay = currentValue / dayOfMonth;
                          forecast = Math.round(avgPerDay * remainingDays);
                        }

                        return {
                          ...d,
                          month: monthDate.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }),
                          forecast,
                          isCurrentMonth,
                        };
                      });

                      const barColor = growthType === 'users' ? '#3B82F6' : growthType === 'decks' ? '#A855F7' : growthType === 'teams' ? '#22C55E' : growthType === 'tournaments' ? '#EAB308' : '#F97316';

                      return (
                        <ResponsiveContainer width="100%" height={300}>
                          <BarChart
                            data={chartData}
                            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                          >
                            <defs>
                              <pattern id="forecastPattern" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)">
                                <line x1="0" y1="0" x2="0" y2="6" stroke={barColor} strokeWidth="3" strokeOpacity="0.4" />
                              </pattern>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                            <XAxis dataKey="month" stroke="#9CA3AF" fontSize={12} />
                            <YAxis stroke="#9CA3AF" fontSize={12} />
                            <Tooltip
                              contentStyle={{
                                backgroundColor: '#1F2937',
                                border: '1px solid #374151',
                                borderRadius: '8px',
                                color: '#F9FAFB',
                              }}
                              labelStyle={{ color: '#F9FAFB' }}
                              formatter={(value, name) => {
                                const label = growthType === 'users' ? 'Utilisateurs' : growthType === 'decks' ? 'Decks' : growthType === 'teams' ? 'Équipes' : growthType === 'tournaments' ? 'Tournois' : 'Duels';
                                if (name === 'forecast') {
                                  return [value ?? 0, `Prévision ${label}`];
                                }
                                return [value ?? 0, label];
                              }}
                            />
                            <Bar
                              dataKey={growthType}
                              stackId="stack"
                              fill={barColor}
                              radius={[0, 0, 0, 0]}
                            />
                            <Bar
                              dataKey="forecast"
                              stackId="stack"
                              fill="url(#forecastPattern)"
                              radius={[4, 4, 0, 0]}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      );
                    })()}
                  </div>
                </div>
              </div>
            )}

            {/* Language Distribution — always visible on xl, conditional on < xl */}
            {languageDistribution.length > 0 && (
              <div className={`xl:flex-[1] ${chartTab !== 'languages' ? 'hidden xl:block' : ''} mt-4 xl:mt-0`}>
                <div className="bg-gray-800 rounded-lg border border-gray-700">
                  <div className="p-4 border-b border-gray-700">
                    <h3 className="font-semibold text-white">Langues utilisateurs</h3>
                  </div>
                  <div className="p-4">
                    {(() => {
                      const LANGUAGE_COLORS: Record<string, string> = {
                        fr: '#3B82F6',
                        en: '#EF4444',
                        de: '#FBBF24',
                        it: '#22C55E',
                        es: '#F97316',
                      };

                      const LANGUAGE_FLAGS: Record<string, string> = {
                        fr: '\uD83C\uDDEB\uD83C\uDDF7',
                        en: '\uD83C\uDDEC\uD83C\uDDE7',
                        de: '\uD83C\uDDE9\uD83C\uDDEA',
                        it: '\uD83C\uDDEE\uD83C\uDDF9',
                        es: '\uD83C\uDDEA\uD83C\uDDF8',
                      };

                      const LANGUAGE_NAMES: Record<string, string> = {
                        fr: 'Fran\u00E7ais',
                        en: 'English',
                        de: 'Deutsch',
                        it: 'Italiano',
                        es: 'Espa\u00F1ol',
                      };

                      const total = languageDistribution.reduce((sum, d) => sum + d.count, 0);

                      const sortedData = [...languageDistribution].sort((a, b) => b.count - a.count);

                      return (
                        <>
                          <ResponsiveContainer width="100%" height={200}>
                            <PieChart>
                              <Pie
                                data={sortedData as any[]}
                                cx="50%"
                                cy="50%"
                                innerRadius={50}
                                outerRadius={80}
                                dataKey="count"
                                nameKey="language"
                                stroke="#1F2937"
                                strokeWidth={2}
                              >
                                {sortedData.map((entry) => (
                                  <Cell
                                    key={entry.language}
                                    fill={LANGUAGE_COLORS[entry.language] || '#6B7280'}
                                  />
                                ))}
                              </Pie>
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: '#1F2937',
                                  border: '1px solid #374151',
                                  borderRadius: '8px',
                                  color: '#F9FAFB',
                                }}
                                formatter={(value, name) => {
                                  const v = (value as number) ?? 0;
                                  const n = (name as string) ?? '';
                                  const pct = total > 0 ? ((v / total) * 100).toFixed(1) : '0';
                                  return [`${v} (${pct}%)`, LANGUAGE_NAMES[n] || n];
                                }}
                              />
                            </PieChart>
                          </ResponsiveContainer>
                          <div className="mt-3 space-y-2">
                            {sortedData.map((entry) => {
                              const pct = total > 0 ? ((entry.count / total) * 100).toFixed(1) : '0';
                              return (
                                <div key={entry.language} className="flex items-center justify-between text-sm">
                                  <div className="flex items-center gap-2">
                                    <div
                                      className="w-3 h-3 rounded-full flex-shrink-0"
                                      style={{ backgroundColor: LANGUAGE_COLORS[entry.language] || '#6B7280' }}
                                    />
                                    <span>{LANGUAGE_FLAGS[entry.language] || ''}</span>
                                    <span className="text-gray-300">{LANGUAGE_NAMES[entry.language] || entry.language}</span>
                                  </div>
                                  <span className="text-gray-400">{entry.count} ({pct}%)</span>
                                </div>
                              );
                            })}
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Main Content: Activity + System */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Activity - 2/3 */}
          <div className="lg:col-span-2 bg-gray-800 rounded-lg border border-gray-700">
            <div className="p-4 border-b border-gray-700">
              <h3 className="font-semibold text-white">Activité récente</h3>
            </div>
            <div className="divide-y divide-gray-700/50">
              {recentItems.length === 0 ? (
                <p className="text-gray-500 text-sm text-center py-8">Aucune activité récente</p>
              ) : (
                recentItems.map((item) => (
                  <a
                    key={`${item.type}-${item.id}`}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 p-3 hover:bg-gray-700/30 transition-colors group"
                  >
                    {/* Icon or Avatar */}
                    <div className="flex-shrink-0">
                      {item.type === 'user' && item.avatar ? (
                        <Avatar src={item.avatar} alt={item.name} size="sm" />
                      ) : item.type === 'deck' && item.colors ? (
                        <div className="w-10 h-8 flex items-center">
                          <ColorIcons colors={item.colors} size="sm" />
                        </div>
                      ) : item.type === 'team' && item.avatar ? (
                        <img src={item.avatar} alt={item.name} className="w-8 h-8 rounded-full object-cover" />
                      ) : (
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          item.type === 'user' ? 'bg-blue-500/20' :
                          item.type === 'deck' ? 'bg-purple-500/20' :
                          item.type === 'team' ? 'bg-green-500/20' :
                          'bg-yellow-500/20'
                        }`}>
                          {getTypeIcon(item.type)}
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm text-white truncate group-hover:${getTypeColor(item.type)} transition-colors`}>
                        {item.name}
                      </p>
                      {item.subtitle && (
                        <p className="text-xs text-gray-500 truncate">{item.subtitle}</p>
                      )}
                    </div>

                    {/* Type badge + Date */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`text-xs px-2 py-0.5 rounded ${
                        item.type === 'user' ? 'bg-blue-500/20 text-blue-400' :
                        item.type === 'deck' ? 'bg-purple-500/20 text-purple-400' :
                        item.type === 'team' ? 'bg-green-500/20 text-green-400' :
                        'bg-yellow-500/20 text-yellow-400'
                      }`}>
                        {item.type === 'user' ? 'User' :
                         item.type === 'deck' ? 'Deck' :
                         item.type === 'team' ? 'Team' : 'Tournoi'}
                      </span>
                      {item.type === 'deck' && item.isPublic && (
                        <span className="text-xs px-2 py-0.5 rounded bg-green-500/20 text-green-400">
                          Public
                        </span>
                      )}
                      <span className="text-xs text-gray-500 hidden sm:inline">{formatDate(item.createdAt)}</span>
                      <ExternalLink size={14} className="text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </a>
                ))
              )}
            </div>
          </div>

          {/* System - 1/3 */}
          <div className="space-y-6">
            {/* Tournois du jour */}
            <div className="bg-gray-800 rounded-lg border border-gray-700">
              <div className="p-4 border-b border-gray-700 flex items-center gap-2">
                <Calendar size={18} className="text-yellow-400" />
                <h3 className="font-semibold text-white">Tournois du jour</h3>
              </div>
              {todayTournaments.length === 0 ? (
                <div className="p-4 text-center text-gray-500 text-sm">
                  Aucun tournoi aujourd'hui
                </div>
              ) : (
                <div className="divide-y divide-gray-700/50">
                  {todayTournaments.map((tournament) => (
                    <a
                      key={tournament.id}
                      href={`/tournaments/${tournament.id}/${slugify(tournament.name)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-3 hover:bg-gray-700/30 transition-colors group"
                    >
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                        tournament.status === 'ONGOING' ? 'bg-green-500/20' : 'bg-yellow-500/20'
                      }`}>
                        {tournament.status === 'ONGOING' ? (
                          <Play size={14} className="text-green-400" />
                        ) : (
                          <Trophy size={14} className="text-yellow-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-white truncate group-hover:text-yellow-400 transition-colors">
                          {tournament.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {tournament.format} • {tournament._count?.participants || 0} joueurs
                        </p>
                      </div>
                      <span className={`text-xs px-2 py-0.5 rounded flex-shrink-0 ${
                        tournament.status === 'ONGOING'
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-yellow-500/20 text-yellow-400'
                      }`}>
                        {tournament.status === 'ONGOING' ? 'En cours' : 'Prévu'}
                      </span>
                    </a>
                  ))}
                </div>
              )}
            </div>

            {/* Rooms actives (Admin only) */}
            {isAdmin && roomStats && (
              <div className="bg-gray-800 rounded-lg border border-gray-700">
                <div className="p-4 border-b border-gray-700 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Gamepad2 size={18} className="text-pink-400" />
                    <h3 className="font-semibold text-white">Rooms actives</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleCleanupDuelRooms}
                      disabled={duelCleaning}
                      className="flex items-center justify-center h-6 px-2 bg-orange-600 hover:bg-orange-700 disabled:bg-orange-800 disabled:cursor-not-allowed text-white rounded transition-colors"
                      title="Nettoyer les rooms inactives (WAITING > 2h, autres > 1h, IN_PROGRESS > 48h)"
                    >
                      <Trash2 size={12} className={duelCleaning ? 'animate-pulse' : ''} />
                    </button>
                    <button
                      onClick={handleRefreshRooms}
                      disabled={roomsReloading}
                      className="flex items-center gap-1.5 px-2.5 py-1 bg-pink-600 hover:bg-pink-700 disabled:bg-pink-800 disabled:cursor-not-allowed text-white text-xs rounded transition-colors"
                    >
                      <RefreshCw size={12} className={roomsReloading ? 'animate-spin' : ''} />
                      {roomsReloading ? '...' : 'Refresh'}
                    </button>
                  </div>
                </div>
                <div className="p-4 space-y-4">
                  {/* Lore Counter */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Hash size={16} className="text-amber-400" />
                      <span className="text-sm text-gray-300">Compteur de Lore</span>
                    </div>
                    <div className="text-right">
                      <span className="text-lg font-bold text-white">{roomStats.loreCounter.activeRooms}</span>
                      <span className="text-xs text-gray-500 ml-1">
                        ({roomStats.loreCounter.totalParticipants} joueurs)
                      </span>
                    </div>
                  </div>

                  {/* Duel */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Gamepad2 size={16} className="text-purple-400" />
                      <span className="text-sm text-gray-300">Duel</span>
                    </div>
                    <span className="text-lg font-bold text-white">{roomStats.duel.activeRooms}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Cache Redis (Admin only) */}
            {isAdmin && (
              <div className="bg-gray-800 rounded-lg border border-gray-700">
                <div className="p-4 border-b border-gray-700 flex items-center gap-2">
                  <Database size={18} className="text-cyan-400" />
                  <h3 className="font-semibold text-white">Cache Redis</h3>
                  <span className={`w-2 h-2 rounded-full ${cacheStats?.isWarmedUp ? 'bg-green-400' : 'bg-orange-400'}`} />
                </div>

                <div className="p-3 grid grid-cols-2 gap-2">
                  {/* Card: Cartes & Ref Data */}
                  <div className="col-span-2 bg-gray-900/50 rounded-lg p-3 border border-gray-700/50">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        <Layers size={14} className="text-blue-400" />
                        <span className="text-xs font-medium text-gray-300">Cartes & Données</span>
                      </div>
                      <button
                        onClick={handleReloadCache}
                        disabled={cacheReloading}
                        className="p-1 text-gray-400 hover:text-cyan-400 disabled:text-gray-600 transition-colors"
                        title="Recharger le cache"
                      >
                        <RefreshCw size={12} className={cacheReloading ? 'animate-spin' : ''} />
                      </button>
                    </div>
                    <div className="flex items-baseline gap-4">
                      <div className="text-lg font-bold text-white">{cacheStats?.cardCount.toLocaleString() ?? '-'} <span className="text-xs font-normal text-gray-400">cartes</span></div>
                      <div className="text-sm text-gray-300">{refDataCacheStats?.setCount ?? '-'} sets</div>
                      <div className="text-sm text-gray-300">{refDataCacheStats?.abilityCount ?? '-'} abilities</div>
                      <div className="text-sm text-gray-300">{refDataCacheStats?.subtypeCount ?? '-'} classif.</div>
                    </div>
                    <div className="text-[10px] text-gray-500 mt-1">
                      {cacheStats?.lastReload ? new Date(cacheStats.lastReload).toLocaleString('fr-FR', {
                        day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
                      }) : '-'}
                    </div>
                  </div>

                  {/* Card: Prix */}
                  <div className="bg-gray-900/50 rounded-lg p-3 border border-gray-700/50">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        <Euro size={14} className="text-green-400" />
                        <span className="text-xs font-medium text-gray-300">Prix</span>
                      </div>
                      <button
                        onClick={handleReloadPriceCache}
                        disabled={priceCacheReloading}
                        className="p-1 text-gray-400 hover:text-cyan-400 disabled:text-gray-600 transition-colors"
                        title="Recharger le cache des prix"
                      >
                        <RefreshCw size={12} className={priceCacheReloading ? 'animate-spin' : ''} />
                      </button>
                    </div>
                    <div className="text-lg font-bold text-white">{priceCacheStats?.priceEntryCount.toLocaleString() ?? '-'}</div>
                    <div className="text-[10px] text-gray-500">
                      {priceCacheStats?.lastReload ? new Date(priceCacheStats.lastReload).toLocaleString('fr-FR', {
                        day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
                      }) : '-'}
                    </div>
                  </div>

                  {/* Card: Popular */}
                  <div className="bg-gray-900/50 rounded-lg p-3 border border-gray-700/50">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        <Star size={14} className="text-yellow-400" />
                        <span className="text-xs font-medium text-gray-300">Populaires</span>
                      </div>
                      <button
                        onClick={handleReloadPopularCardsCache}
                        disabled={popularCacheReloading}
                        className="p-1 text-gray-400 hover:text-cyan-400 disabled:text-gray-600 transition-colors"
                        title="Recharger le cache"
                      >
                        <RefreshCw size={12} className={popularCacheReloading ? 'animate-spin' : ''} />
                      </button>
                    </div>
                    <div className="text-lg font-bold text-white">{popularCardsCacheStats?.cardCount ?? '-'}</div>
                    <div className="text-[10px] text-gray-500">
                      {popularCardsCacheStats?.lastReload ? new Date(popularCardsCacheStats.lastReload).toLocaleString('fr-FR', {
                        day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
                      }) : '-'}
                    </div>
                  </div>

                  {/* Card: Statistics */}
                  <div className="bg-gray-900/50 rounded-lg p-3 border border-gray-700/50">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        <TrendingUp size={14} className="text-emerald-400" />
                        <span className="text-xs font-medium text-gray-300">Statistiques</span>
                      </div>
                      <button
                        onClick={handleReloadStatisticsCache}
                        disabled={statisticsCacheReloading}
                        className="p-1 text-gray-400 hover:text-cyan-400 disabled:text-gray-600 transition-colors"
                        title="Recharger le cache des statistiques"
                      >
                        <RefreshCw size={12} className={statisticsCacheReloading ? 'animate-spin' : ''} />
                      </button>
                    </div>
                    <div className="text-lg font-bold text-white">{statisticsCacheStats?.keyCount ?? '-'} <span className="text-xs font-normal text-gray-400">clés</span></div>
                    <div className="text-[10px] text-gray-500">
                      TTL: {statisticsCacheStats?.ttl ? `${Math.round(statisticsCacheStats.ttl / 3600)}h` : '-'}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Broadcast Update (Admin only) */}
            {isAdmin && (
              <div className="bg-gray-800 rounded-lg border border-gray-700">
                <div className="p-4 border-b border-gray-700 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Radio size={18} className="text-blue-400" />
                    <h3 className="font-semibold text-white">Mise à jour</h3>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm">
                    <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                    <span className="text-gray-300">{updatesClientsCount}</span>
                    <span className="text-gray-500">connecté{updatesClientsCount > 1 ? 's' : ''}</span>
                  </div>
                </div>
                <div className="p-4">
                  <p className="text-xs text-gray-400 mb-3">
                    Envoyer une notification à tous les utilisateurs connectés pour les inviter à rafraîchir la page.
                  </p>
                  <button
                    onClick={handleBroadcastUpdate}
                    disabled={broadcasting}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
                  >
                    <Radio size={16} className={broadcasting ? 'animate-pulse' : ''} />
                    {broadcasting ? 'Envoi en cours...' : 'Notifier les utilisateurs'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

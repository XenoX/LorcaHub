import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '../../components/layout/Header';
import { Footer } from '../../components/layout/Footer';
import { getGlobalStats, getRecentActivity, getReportStats, type GlobalStats, type RecentActivity, type ReportStats } from '../../services/adminService';
import { cardService } from '../../services/cardService';
import { useLanguage } from '../../i18n/LanguageContext';
import { Trophy } from 'lucide-react';

export function AdminDashboard() {
  const { t } = useLanguage();
  const [stats, setStats] = useState<GlobalStats | null>(null);
  const [reportStats, setReportStats] = useState<ReportStats | null>(null);
  const [activity, setActivity] = useState<RecentActivity[]>([]);
  const [totalCards, setTotalCards] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [statsData, activityData, reportsData, cardsCount] = await Promise.all([
        getGlobalStats(),
        getRecentActivity(10),
        getReportStats(),
        cardService.getTotalCardCount(),
      ]);

      setStats(statsData);
      setActivity(activityData);
      setReportStats(reportsData);
      setTotalCards(cardsCount);
    } catch (err: any) {
      console.error('Error loading dashboard data:', err);
      setError(err.response?.data?.error || t.admin.dashboard.error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getActivityIcon = (type: RecentActivity['type']) => {
    switch (type) {
      case 'user_created':
        return (
          <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
            <svg className="w-5 h-5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
          </div>
        );
      case 'deck_created':
        return (
          <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center">
            <svg className="w-5 h-5 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
        );
      case 'team_created':
        return (
          <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
            <svg className="w-5 h-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
        );
      case 'tournament_created':
        return (
          <div className="w-10 h-10 rounded-full bg-yellow-500/20 flex items-center justify-center">
            <Trophy size={20} className="text-yellow-400" />
          </div>
        );
    }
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
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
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

        {/* Recent Activity List */}
        <div className="bg-gray-800 rounded-lg border border-gray-700">
          <div className="p-6 border-b border-gray-700">
            <h2 className="text-xl font-semibold text-white">{t.admin.dashboard.recentActivity}</h2>
          </div>
          <div className="p-6">
            {activity.length === 0 ? (
              <p className="text-gray-400 text-center py-8">{t.admin.dashboard.noRecentActivity}</p>
            ) : (
              <div className="space-y-4">
                {activity.map((item) => (
                  <div key={`${item.type}-${item.id}`} className="flex items-start space-x-3">
                    {getActivityIcon(item.type)}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white">{item.description}</p>
                      <p className="text-xs text-gray-500 mt-1">{formatDate(item.timestamp)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '../../components/layout/Header';
import { Footer } from '../../components/layout/Footer';
import { useLanguage } from '../../i18n/LanguageContext';
import { api } from '../../services/api';

interface AdminTeam {
  id: string;
  name: string;
  tag: string;
  tagNumber: number;
  description: string | null;
  shortDescription: string | null;
  logoUrl: string | null;
  isPrivate: boolean;
  isRecruiting: boolean;
  createdAt: string;
  _count: {
    members: number;
  };
  creator: {
    id: string;
    username: string | null;
    discordUsername: string | null;
  };
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export function AdminTeamsPage() {
  const { t } = useLanguage();
  const [teams, setTeams] = useState<AdminTeam[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [recruitingFilter, setRecruitingFilter] = useState<'all' | 'yes' | 'no'>('all');
  const [sortBy, setSortBy] = useState<'members' | 'createdAt'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    loadTeams();
  }, [search, recruitingFilter, sortBy, sortOrder, currentPage]);

  const loadTeams = async () => {
    try {
      setLoading(true);
      setError(null);

      const params: any = {
        limit: 20,
        offset: (currentPage - 1) * 20,
        sortBy,
        sortOrder,
      };

      if (search) params.query = search;
      if (recruitingFilter !== 'all') params.isRecruiting = recruitingFilter === 'yes';

      const response = await api.get<{ teams: AdminTeam[]; total: number; limit: number; offset: number }>(
        '/admin/teams',
        { params }
      );

      setTeams(response.data.teams);
      const total = response.data.total;
      const limit = response.data.limit;
      setPagination({
        page: currentPage,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      });
    } catch (err: any) {
      console.error('Error loading teams:', err);
      setError(err.response?.data?.error || t.admin.teams.loading);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleSort = (column: 'members' | 'createdAt') => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
    setCurrentPage(1);
  };

  const getSortIcon = (column: 'members' | 'createdAt') => {
    if (sortBy !== column) return '↕';
    return sortOrder === 'asc' ? '↑' : '↓';
  };

  const getCreatorDisplayName = (creator: AdminTeam['creator']) => {
    return creator.username || creator.discordUsername || 'User';
  };

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto py-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">{t.admin.teams.title}</h1>
              <p className="text-gray-400">{t.admin.teams.subtitle}</p>
            </div>
            <Link
              to="/admin"
              className="px-4 py-2 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 transition-colors"
            >
              {t.admin.teams.backToDashboard}
            </Link>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.teams.search}</label>
              <input
                type="text"
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder={t.admin.teams.searchPlaceholder}
                className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.teams.recruit}</label>
              <select
                value={recruitingFilter}
                onChange={(e) => {
                  setRecruitingFilter(e.target.value as 'all' | 'yes' | 'no');
                  setCurrentPage(1);
                }}
                className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
              >
                <option value="all">{t.admin.teams.allRecruitment}</option>
                <option value="yes">{t.admin.teams.yes}</option>
                <option value="no">{t.admin.teams.no}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Stats Summary */}
        {pagination && (
          <div className="mb-6 bg-gray-800 rounded-lg p-4 border border-gray-700">
            <p className="text-gray-400">
              {t.admin.teams.showingOf.replace('{count}', teams.length.toString()).replace('{total}', pagination.total.toString())}
            </p>
          </div>
        )}

        {/* Teams Table */}
        {loading ? (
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
              <h2 className="mt-4 text-xl text-gray-400">{t.admin.teams.loading}</h2>
            </div>
          </div>
        ) : error ? (
          <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-4">
            <p className="text-red-400">{error}</p>
            <button
              onClick={loadTeams}
              className="mt-4 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400 transition-colors"
            >
              {t.admin.common.retry}
            </button>
          </div>
        ) : teams.length === 0 ? (
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-8 text-center">
            <p className="text-gray-400">{t.admin.teams.noTeamsFound}</p>
          </div>
        ) : (
          <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-750">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.teams.team}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.teams.tag}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.teams.creator}
                    </th>
                    <th
                      className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider cursor-pointer hover:text-white transition-colors"
                      onClick={() => handleSort('members')}
                    >
                      {t.admin.teams.members} {getSortIcon('members')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.teams.visibility || 'Visibility'}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.teams.recruit}
                    </th>
                    <th
                      className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider cursor-pointer hover:text-white transition-colors"
                      onClick={() => handleSort('createdAt')}
                    >
                      {t.admin.teams.createdAt} {getSortIcon('createdAt')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.teams.actions}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {teams.map((team) => (
                    <tr key={team.id} className="hover:bg-gray-750 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          {team.logoUrl ? (
                            <img
                              src={team.logoUrl}
                              alt={team.name}
                              className="w-10 h-10 rounded-full mr-3"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center mr-3">
                              <span className="text-green-400 font-semibold">
                                {team.name[0].toUpperCase()}
                              </span>
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-medium text-white">{team.name}</p>
                            {team.shortDescription && (
                              <p className="text-xs text-gray-400 max-w-xs truncate">
                                {team.shortDescription}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-2 py-1 text-xs font-mono font-medium rounded bg-green-500/20 text-green-400 border border-green-500/50">
                          {team.tag}#{team.tagNumber}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <Link
                          to={`/admin/users/${team.creator.id}`}
                          className="text-purple-400 hover:text-purple-300 transition-colors"
                        >
                          {getCreatorDisplayName(team.creator)}
                        </Link>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                        {team._count.members}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {team.isPrivate ? (
                          <span className="px-2 py-1 text-xs font-medium rounded-full border bg-red-500/20 text-red-400 border-red-500/50">
                            {t.admin.teams.private || 'Private'}
                          </span>
                        ) : (
                          <span className="px-2 py-1 text-xs font-medium rounded-full border bg-green-500/20 text-green-400 border-green-500/50">
                            {t.admin.teams.public || 'Public'}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {team.isRecruiting ? (
                          <span className="px-2 py-1 text-xs font-medium rounded-full border bg-green-500/20 text-green-400 border-green-500/50">
                            {t.admin.teams.yes}
                          </span>
                        ) : (
                          <span className="px-2 py-1 text-xs font-medium rounded-full border bg-gray-500/20 text-gray-400 border-gray-500/50">
                            {t.admin.teams.no}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                        {new Date(team.createdAt).toLocaleDateString('fr-FR')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <Link
                          to={`/teams/${team.id}`}
                          className="text-purple-400 hover:text-purple-300 transition-colors"
                          target="_blank"
                        >
                          {t.admin.teams.view}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="mt-6 flex items-center justify-between">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {t.admin.common.previous}
            </button>

            <span className="text-gray-400">
              {t.admin.common.page} {currentPage} {t.admin.common.of} {pagination.totalPages}
            </span>

            <button
              onClick={() => setCurrentPage((p) => Math.min(pagination.totalPages, p + 1))}
              disabled={currentPage === pagination.totalPages}
              className="px-4 py-2 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {t.admin.common.next}
            </button>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

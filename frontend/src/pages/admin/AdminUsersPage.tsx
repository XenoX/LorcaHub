import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '../../components/layout/Header';
import { Footer } from '../../components/layout/Footer';
import { getUsers, type AdminUser, type Pagination } from '../../services/adminService';
import { useLanguage } from '../../i18n/LanguageContext';

type SortByType = 'decks' | 'collection' | 'wishlist' | 'tradelist' | 'duels' | 'createdAt';

export function AdminUsersPage() {
  const { t } = useLanguage();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'USER' | 'MODERATOR' | 'ADMIN' | ''>('');
  const [currentPage, setCurrentPage] = useState(1);

  // Sorting
  const [sortBy, setSortBy] = useState<SortByType>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  useEffect(() => {
    loadUsers();
  }, [search, roleFilter, currentPage, sortBy, sortOrder]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      setError(null);

      const params: any = {
        page: currentPage,
        limit: 20,
        sortBy,
        sortOrder,
      };

      if (search) params.search = search;
      if (roleFilter) params.role = roleFilter;

      const data = await getUsers(params);
      setUsers(data.users);
      setPagination(data.pagination);
    } catch (err: any) {
      console.error('Error loading users:', err);
      setError(err.response?.data?.error || t.admin.users.loading);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleRoleFilterChange = (value: string) => {
    setRoleFilter(value as any);
    setCurrentPage(1);
  };

  const handleSort = (column: SortByType) => {
    if (sortBy === column) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
    setCurrentPage(1);
  };

  const SortableHeader = ({ column, label }: { column: SortByType; label: string }) => (
    <th
      className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider cursor-pointer hover:bg-gray-700 select-none transition-colors"
      onClick={() => handleSort(column)}
    >
      <span className="flex items-center gap-1">
        {label}
        {sortBy === column && (
          <span className="text-purple-400">{sortOrder === 'asc' ? '↑' : '↓'}</span>
        )}
      </span>
    </th>
  );

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">{t.admin.users.title}</h1>
              <p className="text-gray-400">{t.admin.users.subtitle}</p>
            </div>
            <Link
              to="/admin"
              className="px-4 py-2 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 transition-colors"
            >
              {t.admin.users.backToDashboard}
            </Link>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.users.search}</label>
              <input
                type="text"
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder={t.admin.users.searchPlaceholder}
                className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.users.role}</label>
              <select
                value={roleFilter}
                onChange={(e) => handleRoleFilterChange(e.target.value)}
                className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
              >
                <option value="">{t.admin.users.allRoles}</option>
                <option value="USER">{t.admin.users.user}</option>
                <option value="MODERATOR">{t.admin.users.moderator}</option>
                <option value="ADMIN">{t.admin.users.admin}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Stats Summary */}
        {pagination && (
          <div className="mb-6 bg-gray-800 rounded-lg p-4 border border-gray-700">
            <p className="text-gray-400">
              {t.admin.users.showingOf.replace('{count}', users.length.toString()).replace('{total}', pagination.total.toString())}
            </p>
          </div>
        )}

        {/* Users Table */}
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
              <h2 className="mt-4 text-xl text-gray-400">{t.admin.users.loading}</h2>
            </div>
          </div>
        ) : error ? (
          <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-4">
            <p className="text-red-400">{error}</p>
            <button
              onClick={loadUsers}
              className="mt-4 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400 transition-colors"
            >
              {t.admin.common.retry}
            </button>
          </div>
        ) : users.length === 0 ? (
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-8 text-center">
            <p className="text-gray-400">{t.admin.users.noUsersFound}</p>
          </div>
        ) : (
          <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-750">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.users.username}
                    </th>
                    <SortableHeader column="decks" label={t.admin.users.decksCount} />
                    <SortableHeader column="collection" label={t.admin.users.collection} />
                    <SortableHeader column="wishlist" label={t.admin.users.wishlist} />
                    <SortableHeader column="tradelist" label={t.admin.users.tradelist} />
                    <SortableHeader column="duels" label={t.admin.users.duels || 'Duels'} />
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.users.team}
                    </th>
                    <SortableHeader column="createdAt" label={t.admin.users.createdAt} />
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.users.actions}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-gray-750 transition-colors">
                      <td className="px-4 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          {user.avatar ? (
                            <img
                              src={user.avatar}
                              alt={user.displayName}
                              className="w-10 h-10 rounded-full mr-3"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center mr-3">
                              <span className="text-purple-400 font-semibold">
                                {user.displayName[0].toUpperCase()}
                              </span>
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-medium text-white">{user.displayName}</p>
                            <p className="text-xs text-gray-400">{user.email || user.discordUsername}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-300">
                        {user.stats.decksCount}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-300">
                        {user.stats.collectionCount}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-300">
                        {user.stats.wishlistCount}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-300">
                        {user.stats.tradelistCount}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-300">
                        {user.stats.duelsCount}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-300">
                        {user.teamName || t.admin.users.noTeam}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-400">
                        {new Date(user.createdAt).toLocaleDateString('fr-FR')}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm">
                        <Link
                          to={`/admin/users/${user.id}`}
                          className="text-purple-400 hover:text-purple-300 transition-colors"
                        >
                          {t.admin.users.viewDetails}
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

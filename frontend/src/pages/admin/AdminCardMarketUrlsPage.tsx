import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '../../components/layout/Header';
import { Footer } from '../../components/layout/Footer';
import {
  getCardMarketUrlChanges,
  getCardMarketUrlChangeStats,
  approveCardMarketUrlChange,
  revertCardMarketUrlChange,
  type AdminCardMarketUrlChange,
  type CardMarketUrlChangeStats,
  type CardMarketUrlChangeStatus,
} from '../../services/adminService';
import { useToast } from '../../contexts/ToastContext';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { useLanguage } from '../../i18n/LanguageContext';

export function AdminCardMarketUrlsPage() {
  const { showToast } = useToast();
  const { t } = useLanguage();

  const [changes, setChanges] = useState<AdminCardMarketUrlChange[]>([]);
  const [stats, setStats] = useState<CardMarketUrlChangeStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<CardMarketUrlChangeStatus | ''>('');
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    loadStats();
  }, []);

  useEffect(() => {
    loadChanges();
  }, [statusFilter, search, currentPage]);

  const loadStats = async () => {
    try {
      const data = await getCardMarketUrlChangeStats();
      setStats(data);
    } catch (err: any) {
      console.error('Error loading CardMarket URL change stats:', err);
    }
  };

  const loadChanges = async () => {
    try {
      setLoading(true);
      setError(null);

      const params: any = {
        page: currentPage,
        limit: 20,
      };

      if (statusFilter) params.status = statusFilter;
      if (search) params.search = search;

      const data = await getCardMarketUrlChanges(params);
      setChanges(data.changes);
      setTotalPages(data.totalPages);
    } catch (err: any) {
      console.error('Error loading CardMarket URL changes:', err);
      setError(err.response?.data?.error || 'Failed to load changes');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleApprove = async (changeId: string) => {
    try {
      setIsProcessing(true);
      await approveCardMarketUrlChange(changeId);
      showToast(t.admin.cardMarketUrls.approveSuccess, 'success');
      await loadChanges();
      await loadStats();
    } catch (err: any) {
      showToast(err.response?.data?.error || t.admin.cardMarketUrls.approveFailed, 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRevert = async (changeId: string) => {
    try {
      setIsProcessing(true);
      await revertCardMarketUrlChange(changeId);
      showToast(t.admin.cardMarketUrls.revertSuccess, 'success');
      await loadChanges();
      await loadStats();
    } catch (err: any) {
      showToast(err.response?.data?.error || t.admin.cardMarketUrls.revertFailed, 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const getStatusBadge = (status: CardMarketUrlChangeStatus) => {
    const badges = {
      PENDING: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50',
      APPROVED: 'bg-green-500/20 text-green-400 border-green-500/50',
      REVERTED: 'bg-red-500/20 text-red-400 border-red-500/50',
    };
    return badges[status] || badges.PENDING;
  };

  const getStatusLabel = (status: CardMarketUrlChangeStatus) => {
    const labels = {
      PENDING: t.admin.cardMarketUrls.statusPending,
      APPROVED: t.admin.cardMarketUrls.statusApproved,
      REVERTED: t.admin.cardMarketUrls.statusReverted,
    };
    return labels[status] || status;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const truncateUrl = (url: string | null) => {
    if (!url) return t.admin.cardMarketUrls.noUrl;
    // Show last path segment
    const parts = url.split('/');
    const lastPart = parts[parts.length - 1];
    return lastPart.length > 30 ? lastPart.slice(0, 27) + '...' : lastPart;
  };

  const getCardName = (change: AdminCardMarketUrlChange) => {
    return change.card.translations[0]?.fullName || `${change.card.setCode}-${change.card.number}`;
  };

  const getCardThumbnail = (change: AdminCardMarketUrlChange) => {
    return change.card.translations[0]?.thumbnailUrl || change.card.translations[0]?.imageUrl;
  };

  const getUserName = (user: { username: string | null; discordUsername: string | null }) => {
    return user.username || user.discordUsername || 'Unknown';
  };

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto py-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">{t.admin.cardMarketUrls.title}</h1>
              <p className="text-gray-400">{t.admin.cardMarketUrls.subtitle}</p>
            </div>
            <Link
              to="/admin"
              className="px-4 py-2 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 transition-colors"
            >
              {t.admin.cardMarketUrls.backToDashboard}
            </Link>
          </div>

          {/* Stats */}
          {stats && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-gray-800 border border-gray-700 rounded-lg p-4">
                <div className="text-gray-400 text-sm mb-1">{t.admin.cardMarketUrls.totalChanges}</div>
                <div className="text-2xl font-bold text-white">{stats.total}</div>
              </div>
              <div className="bg-gray-800 border border-yellow-700/50 rounded-lg p-4">
                <div className="text-gray-400 text-sm mb-1">{t.admin.cardMarketUrls.pendingReview}</div>
                <div className="text-2xl font-bold text-yellow-400">{stats.pending}</div>
              </div>
              <div className="bg-gray-800 border border-green-700/50 rounded-lg p-4">
                <div className="text-gray-400 text-sm mb-1">{t.admin.cardMarketUrls.approvedToday}</div>
                <div className="text-2xl font-bold text-green-400">{stats.approvedToday}</div>
              </div>
              <div className="bg-gray-800 border border-red-700/50 rounded-lg p-4">
                <div className="text-gray-400 text-sm mb-1">{t.admin.cardMarketUrls.revertedToday}</div>
                <div className="text-2xl font-bold text-red-400">{stats.revertedToday}</div>
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.cardMarketUrls.search}</label>
              <input
                type="text"
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder={t.admin.cardMarketUrls.searchPlaceholder}
                className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.cardMarketUrls.status}</label>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as any);
                  setCurrentPage(1);
                }}
                className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
              >
                <option value="">{t.admin.cardMarketUrls.allStatus}</option>
                <option value="PENDING">{t.admin.cardMarketUrls.statusPending}</option>
                <option value="APPROVED">{t.admin.cardMarketUrls.statusApproved}</option>
                <option value="REVERTED">{t.admin.cardMarketUrls.statusReverted}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <LoadingSpinner />
          </div>
        ) : error ? (
          <div className="bg-red-900/20 border border-red-700 rounded-lg p-4 text-red-400">
            {error}
          </div>
        ) : changes.length === 0 ? (
          <div className="bg-gray-800 border border-gray-700 rounded-lg p-8 text-center">
            <p className="text-gray-400">{t.admin.cardMarketUrls.noChangesFound}</p>
          </div>
        ) : (
          <>
            {/* Table */}
            <div className="bg-gray-800 border border-gray-700 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-750 border-b border-gray-700">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">{t.admin.cardMarketUrls.tableCard}</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">{t.admin.cardMarketUrls.tableChangedBy}</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">{t.admin.cardMarketUrls.tableOldUrl}</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">{t.admin.cardMarketUrls.tableNewUrl}</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">{t.admin.cardMarketUrls.tableStatus}</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">{t.admin.cardMarketUrls.tableDate}</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">{t.admin.cardMarketUrls.tableActions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700">
                    {changes.map((change) => (
                      <tr key={change.id} className="hover:bg-gray-750/50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            {getCardThumbnail(change) && (
                              <img
                                src={getCardThumbnail(change)!}
                                alt=""
                                className="w-8 h-11 rounded object-cover"
                              />
                            )}
                            <Link
                              to={`/cards/${change.card.id}`}
                              target="_blank"
                              className="text-blue-400 hover:text-blue-300 text-sm"
                            >
                              {getCardName(change)}
                            </Link>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Link
                            to={`/admin/users/${change.user.id}`}
                            className="text-blue-400 hover:text-blue-300 text-sm"
                          >
                            {getUserName(change.user)}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-400">
                          {change.oldUrl ? (
                            <a
                              href={change.oldUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-gray-400 hover:text-gray-300"
                              title={change.oldUrl}
                            >
                              {truncateUrl(change.oldUrl)}
                            </a>
                          ) : (
                            <span className="text-gray-600">{t.admin.cardMarketUrls.noUrl}</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-400">
                          {change.newUrl ? (
                            <a
                              href={change.newUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-gray-400 hover:text-gray-300"
                              title={change.newUrl}
                            >
                              {truncateUrl(change.newUrl)}
                            </a>
                          ) : (
                            <span className="text-gray-600">{t.admin.cardMarketUrls.noUrl}</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 text-xs font-medium rounded border ${getStatusBadge(change.status)}`}>
                            {getStatusLabel(change.status)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-400">
                          {formatDate(change.createdAt)}
                        </td>
                        <td className="px-4 py-3">
                          {change.status === 'PENDING' && (
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleApprove(change.id)}
                                disabled={isProcessing}
                                className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white text-xs rounded transition disabled:opacity-50"
                              >
                                {t.admin.cardMarketUrls.approveButton}
                              </button>
                              <button
                                onClick={() => handleRevert(change.id)}
                                disabled={isProcessing}
                                className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white text-xs rounded transition disabled:opacity-50"
                              >
                                {t.admin.cardMarketUrls.revertButton}
                              </button>
                            </div>
                          )}
                          {change.status !== 'PENDING' && change.reviewedBy && (
                            <span className="text-xs text-gray-500">
                              {getUserName(change.reviewedBy)}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-6 flex justify-center items-center gap-2">
                <button
                  onClick={() => setCurrentPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-750"
                >
                  {t.admin.common.previous}
                </button>
                <span className="text-gray-400">
                  {t.admin.common.page} {currentPage} {t.admin.common.of} {totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage(currentPage + 1)}
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-750"
                >
                  {t.admin.common.next}
                </button>
              </div>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}

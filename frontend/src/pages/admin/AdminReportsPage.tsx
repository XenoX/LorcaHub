import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '../../components/layout/Header';
import { Footer } from '../../components/layout/Footer';
import {
  getReports,
  getReportStats,
  resolveReport,
  dismissReport,
  markReportUnderReview,
  type AdminReport,
  type ReportStats,
  type ReportStatus,
  type ReportableType,
  type Pagination,
} from '../../services/adminService';
import { useToast } from '../../contexts/ToastContext';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { useLanguage } from '../../i18n/LanguageContext';

export function AdminReportsPage() {
  const { showToast } = useToast();
  const { t } = useLanguage();

  const [reports, setReports] = useState<AdminReport[]>([]);
  const [stats, setStats] = useState<ReportStats | null>(null);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<ReportStatus | ''>('');
  const [typeFilter, setTypeFilter] = useState<ReportableType | ''>('');
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // Selected report for modal
  const [selectedReport, setSelectedReport] = useState<AdminReport | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [resolutionNote, setResolutionNote] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    loadStats();
  }, []);

  useEffect(() => {
    loadReports();
  }, [statusFilter, typeFilter, search, currentPage]);

  const loadStats = async () => {
    try {
      const data = await getReportStats();
      setStats(data);
    } catch (err: any) {
      console.error('Error loading report stats:', err);
    }
  };

  const loadReports = async () => {
    try {
      setLoading(true);
      setError(null);

      const params: any = {
        page: currentPage,
        limit: 20,
      };

      if (statusFilter) params.status = statusFilter;
      if (typeFilter) params.type = typeFilter;
      if (search) params.search = search;

      const data = await getReports(params);
      setReports(data.reports);
      setPagination(data.pagination);
    } catch (err: any) {
      console.error('Error loading reports:', err);
      setError(err.response?.data?.error || 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleOpenModal = (report: AdminReport) => {
    setSelectedReport(report);
    setResolutionNote('');
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setSelectedReport(null);
    setResolutionNote('');
  };

  const handleMarkUnderReview = async (reportId: string) => {
    try {
      setIsProcessing(true);
      await markReportUnderReview(reportId);
      showToast(t.admin.reports.markedUnderReview, 'success');
      await loadReports();
      await loadStats();
    } catch (err: any) {
      showToast(err.response?.data?.error || t.admin.reports.updateFailed, 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleResolve = async () => {
    if (!selectedReport) return;

    try {
      setIsProcessing(true);
      await resolveReport(selectedReport.id, resolutionNote || undefined);
      showToast(t.admin.reports.resolvedSuccess, 'success');
      handleCloseModal();
      await loadReports();
      await loadStats();
    } catch (err: any) {
      showToast(err.response?.data?.error || t.admin.reports.resolveFailed, 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDismiss = async () => {
    if (!selectedReport) return;

    try {
      setIsProcessing(true);
      await dismissReport(selectedReport.id, resolutionNote || undefined);
      showToast(t.admin.reports.dismissedSuccess, 'success');
      handleCloseModal();
      await loadReports();
      await loadStats();
    } catch (err: any) {
      showToast(err.response?.data?.error || t.admin.reports.dismissFailed, 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const getStatusBadge = (status: ReportStatus) => {
    const badges = {
      PENDING: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50',
      UNDER_REVIEW: 'bg-blue-500/20 text-blue-400 border-blue-500/50',
      RESOLVED: 'bg-green-500/20 text-green-400 border-green-500/50',
      DISMISSED: 'bg-gray-500/20 text-gray-400 border-gray-500/50',
    };
    return badges[status] || badges.PENDING;
  };

  const getTypeBadge = (type: ReportableType) => {
    const badges = {
      DECK: 'bg-purple-500/20 text-purple-400 border-purple-500/50',
      TEAM: 'bg-amber-500/20 text-amber-400 border-amber-500/50',
      TOURNAMENT: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/50',
    };
    return badges[type] || badges.DECK;
  };

  const getResourceLink = (report: AdminReport) => {
    switch (report.reportableType) {
      case 'DECK':
        return `/decks/${report.reportableId}`;
      case 'TEAM':
        return `/teams/${report.reportableId}`;
      case 'TOURNAMENT':
        return `/tournaments/${report.reportableId}`;
      default:
        return '#';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">{t.admin.reports.title}</h1>
              <p className="text-gray-400">{t.admin.reports.subtitle}</p>
            </div>
            <Link
              to="/admin"
              className="px-4 py-2 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 transition-colors"
            >
              {t.admin.reports.backToDashboard}
            </Link>
          </div>

          {/* Stats */}
          {stats && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-gray-800 border border-gray-700 rounded-lg p-4">
                <div className="text-gray-400 text-sm mb-1">{t.admin.reports.totalReports}</div>
                <div className="text-2xl font-bold text-white">{stats.total}</div>
              </div>
              <div className="bg-gray-800 border border-yellow-700/50 rounded-lg p-4">
                <div className="text-gray-400 text-sm mb-1">{t.admin.reports.pending}</div>
                <div className="text-2xl font-bold text-yellow-400">{stats.pending}</div>
              </div>
              <div className="bg-gray-800 border border-blue-700/50 rounded-lg p-4">
                <div className="text-gray-400 text-sm mb-1">{t.admin.reports.underReview}</div>
                <div className="text-2xl font-bold text-blue-400">{stats.underReview}</div>
              </div>
              <div className="bg-gray-800 border border-green-700/50 rounded-lg p-4">
                <div className="text-gray-400 text-sm mb-1">{t.admin.reports.resolvedToday}</div>
                <div className="text-2xl font-bold text-green-400">{stats.resolvedToday}</div>
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.reports.search}</label>
              <input
                type="text"
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder={t.admin.reports.searchPlaceholder}
                className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.reports.status}</label>
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as any);
                  setCurrentPage(1);
                }}
                className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
              >
                <option value="">{t.admin.reports.allStatus}</option>
                <option value="PENDING">{t.admin.reports.statusPending}</option>
                <option value="UNDER_REVIEW">{t.admin.reports.statusUnderReview}</option>
                <option value="RESOLVED">{t.admin.reports.statusResolved}</option>
                <option value="DISMISSED">{t.admin.reports.statusDismissed}</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.reports.type}</label>
              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value as any);
                  setCurrentPage(1);
                }}
                className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
              >
                <option value="">{t.admin.reports.allTypes}</option>
                <option value="DECK">{t.admin.reports.typeDeck}</option>
                <option value="TEAM">{t.admin.reports.typeTeam}</option>
                <option value="TOURNAMENT">{t.admin.reports.typeTournament}</option>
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
        ) : reports.length === 0 ? (
          <div className="bg-gray-800 border border-gray-700 rounded-lg p-8 text-center">
            <p className="text-gray-400">{t.admin.reports.noReportsFound}</p>
          </div>
        ) : (
          <>
            {/* Reports Table */}
            <div className="bg-gray-800 border border-gray-700 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-750 border-b border-gray-700">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">{t.admin.reports.tableType}</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">{t.admin.reports.tableResource}</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">{t.admin.reports.tableReporter}</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">{t.admin.reports.tableStatus}</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">{t.admin.reports.tableCreated}</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">{t.admin.reports.tableActions}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-700">
                    {reports.map((report) => (
                      <tr key={report.id} className="hover:bg-gray-750/50">
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 text-xs font-medium rounded border ${getTypeBadge(report.reportableType)}`}>
                            {report.reportableType}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <Link
                            to={getResourceLink(report)}
                            target="_blank"
                            className="text-blue-400 hover:text-blue-300 text-sm"
                          >
                            {report.reportableId.slice(0, 8)}...
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-300">
                          {report.reporter.username || report.reporter.discordUsername || 'Unknown'}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 text-xs font-medium rounded border ${getStatusBadge(report.status)}`}>
                            {report.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-400">
                          {formatDate(report.createdAt)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleOpenModal(report)}
                              className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white text-xs rounded transition"
                            >
                              {t.admin.reports.viewButton}
                            </button>
                            {report.status === 'PENDING' && (
                              <button
                                onClick={() => handleMarkUnderReview(report.id)}
                                disabled={isProcessing}
                                className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded transition disabled:opacity-50"
                              >
                                {t.admin.reports.reviewButton}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pagination */}
            {pagination && pagination.totalPages > 1 && (
              <div className="mt-6 flex justify-center items-center gap-2">
                <button
                  onClick={() => setCurrentPage(currentPage - 1)}
                  disabled={currentPage === 1}
                  className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-750"
                >
                  {t.admin.common.previous}
                </button>
                <span className="text-gray-400">
                  {t.admin.common.page} {currentPage} {t.admin.common.of} {pagination.totalPages}
                </span>
                <button
                  onClick={() => setCurrentPage(currentPage + 1)}
                  disabled={currentPage === pagination.totalPages}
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

      {/* Report Detail Modal */}
      {showModal && selectedReport && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50"
          onClick={handleCloseModal}
        >
          <div
            className="bg-gray-800 rounded-xl p-6 max-w-2xl w-full border border-gray-700 shadow-2xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-white">{t.admin.reports.reportDetails}</h2>
              <button
                onClick={handleCloseModal}
                className="text-gray-400 hover:text-white transition"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Content */}
            <div className="space-y-4">
              {/* Status and Type */}
              <div className="flex gap-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">{t.admin.reports.tableStatus}</label>
                  <span className={`px-3 py-1 text-sm font-medium rounded border ${getStatusBadge(selectedReport.status)}`}>
                    {selectedReport.status}
                  </span>
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">{t.admin.reports.tableType}</label>
                  <span className={`px-3 py-1 text-sm font-medium rounded border ${getTypeBadge(selectedReport.reportableType)}`}>
                    {selectedReport.reportableType}
                  </span>
                </div>
              </div>

              {/* Reporter */}
              <div>
                <label className="block text-sm text-gray-400 mb-1">{t.admin.reports.reporter}</label>
                <div className="text-white">
                  {selectedReport.reporter.username || selectedReport.reporter.discordUsername || 'Unknown'}
                </div>
              </div>

              {/* Resource */}
              <div>
                <label className="block text-sm text-gray-400 mb-1">{t.admin.reports.reportedResource}</label>
                <Link
                  to={getResourceLink(selectedReport)}
                  target="_blank"
                  className="text-blue-400 hover:text-blue-300 inline-flex items-center gap-1"
                >
                  {t.admin.reports.viewResource}
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                </Link>
              </div>

              {/* Reason */}
              {selectedReport.reason && (
                <div>
                  <label className="block text-sm text-gray-400 mb-1">{t.admin.reports.reason}</label>
                  <div className="bg-gray-700 rounded-lg p-3 text-gray-300">
                    {selectedReport.reason}
                  </div>
                </div>
              )}

              {/* Created At */}
              <div>
                <label className="block text-sm text-gray-400 mb-1">{t.admin.reports.createdAt}</label>
                <div className="text-white">{formatDate(selectedReport.createdAt)}</div>
              </div>

              {/* Resolution Info */}
              {(selectedReport.status === 'RESOLVED' || selectedReport.status === 'DISMISSED') && (
                <>
                  {selectedReport.resolvedBy && (
                    <div>
                      <label className="block text-sm text-gray-400 mb-1">{t.admin.reports.resolvedBy}</label>
                      <div className="text-white">
                        {selectedReport.resolvedBy.username || selectedReport.resolvedBy.discordUsername || 'Unknown'}
                      </div>
                    </div>
                  )}
                  {selectedReport.resolvedAt && (
                    <div>
                      <label className="block text-sm text-gray-400 mb-1">{t.admin.reports.resolvedAt}</label>
                      <div className="text-white">{formatDate(selectedReport.resolvedAt)}</div>
                    </div>
                  )}
                  {selectedReport.resolutionNote && (
                    <div>
                      <label className="block text-sm text-gray-400 mb-1">{t.admin.reports.resolutionNote}</label>
                      <div className="bg-gray-700 rounded-lg p-3 text-gray-300">
                        {selectedReport.resolutionNote}
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* Resolution Note Input (for pending/under review) */}
              {(selectedReport.status === 'PENDING' || selectedReport.status === 'UNDER_REVIEW') && (
                <div>
                  <label className="block text-sm text-gray-400 mb-2">{t.admin.reports.resolutionNoteOptional}</label>
                  <textarea
                    value={resolutionNote}
                    onChange={(e) => setResolutionNote(e.target.value)}
                    placeholder={t.admin.reports.resolutionNotePlaceholder}
                    rows={3}
                    className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                  />
                </div>
              )}
            </div>

            {/* Actions */}
            {(selectedReport.status === 'PENDING' || selectedReport.status === 'UNDER_REVIEW') && (
              <div className="flex gap-3 mt-6">
                <button
                  onClick={handleResolve}
                  disabled={isProcessing}
                  className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold transition disabled:opacity-50"
                >
                  {isProcessing ? t.admin.reports.processing : t.admin.reports.resolveButton}
                </button>
                <button
                  onClick={handleDismiss}
                  disabled={isProcessing}
                  className="flex-1 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-semibold transition disabled:opacity-50"
                >
                  {isProcessing ? t.admin.reports.processing : t.admin.reports.dismissButton}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

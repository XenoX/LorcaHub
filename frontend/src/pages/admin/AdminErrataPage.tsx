import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '../../components/layout/Header';
import { Footer } from '../../components/layout/Footer';
import { getAdminErrata, type AdminErrata, type Pagination } from '../../services/adminService';
import { useLanguage } from '../../i18n/LanguageContext';
import { ERRATA_TEXT_TYPES, type ErrataTextType } from '../../types/errata.types';

const LANGUAGES = ['en', 'fr', 'de', 'it'] as const;

export function AdminErrataPage() {
  const { t } = useLanguage();
  const [errata, setErrata] = useState<AdminErrata[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [language, setLanguage] = useState('');
  const [textType, setTextType] = useState('');
  const [isOfficial, setIsOfficial] = useState<boolean | undefined>(undefined);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    loadErrata();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, textType, isOfficial, currentPage]);

  const loadErrata = async () => {
    try {
      setLoading(true);
      setError(null);

      const params: any = { page: currentPage, limit: 20 };
      if (language) params.language = language;
      if (textType) params.textType = textType;
      if (isOfficial !== undefined) params.isOfficial = isOfficial;

      const data = await getAdminErrata(params);
      setErrata(data.errata);
      setPagination(data.pagination);
    } catch (err: any) {
      console.error('Error loading errata:', err);
      setError(err.response?.data?.error || t.admin.errata.loadError);
    } finally {
      setLoading(false);
    }
  };

  const getTextTypeLabel = (type: ErrataTextType): string => t.errata.textType[type];

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto py-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">{t.admin.errata.title}</h1>
              <p className="text-gray-400">{t.admin.errata.subtitle}</p>
            </div>
            <div className="flex gap-3">
              <Link
                to="/admin/errata/new"
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg text-white transition-colors"
              >
                {t.admin.errata.createButton}
              </Link>
              <Link
                to="/admin"
                className="px-4 py-2 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 transition-colors"
              >
                {t.admin.errata.backToDashboard}
              </Link>
            </div>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.errata.language}</label>
              <select
                value={language}
                onChange={(e) => {
                  setLanguage(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
              >
                <option value="">{t.admin.errata.allLanguages}</option>
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.errata.textType}</label>
              <select
                value={textType}
                onChange={(e) => {
                  setTextType(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
              >
                <option value="">{t.admin.errata.allTextTypes}</option>
                {ERRATA_TEXT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {getTextTypeLabel(type)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.errata.official}</label>
              <select
                value={isOfficial === undefined ? '' : isOfficial ? 'true' : 'false'}
                onChange={(e) => {
                  setIsOfficial(e.target.value === '' ? undefined : e.target.value === 'true');
                  setCurrentPage(1);
                }}
                className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
              >
                <option value="">{t.admin.errata.allOfficial}</option>
                <option value="true">{t.admin.errata.yes}</option>
                <option value="false">{t.admin.errata.no}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Stats Summary */}
        {pagination && (
          <div className="mb-6 bg-gray-800 rounded-lg p-4 border border-gray-700">
            <p className="text-gray-400">
              {t.admin.errata.showingOf.replace('{count}', errata.length.toString()).replace('{total}', pagination.total.toString())}
            </p>
          </div>
        )}

        {/* Errata Table */}
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <h2 className="text-xl text-gray-400">{t.admin.errata.loading}</h2>
          </div>
        ) : error ? (
          <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-4">
            <p className="text-red-400">{error}</p>
            <button
              onClick={loadErrata}
              className="mt-4 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400 transition-colors"
            >
              {t.admin.common.retry}
            </button>
          </div>
        ) : errata.length === 0 ? (
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-8 text-center">
            <p className="text-gray-400">{t.admin.errata.noErrataFound}</p>
          </div>
        ) : (
          <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-750">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.errata.tableLanguage}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.errata.tableTextType}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.errata.tableCards}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.errata.tableOfficial}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.errata.tableGameplayImpact}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.errata.tableActions}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {errata.map((entry) => (
                    <tr key={entry.id} className="hover:bg-gray-750 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300 uppercase">{entry.language}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">{getTextTypeLabel(entry.textType)}</td>
                      <td className="px-6 py-4 text-sm text-gray-300">
                        {entry.cards.map((c) => c.fullName).join(', ') || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span
                          className={`px-2 py-0.5 text-xs font-semibold rounded ${
                            entry.isOfficial ? 'bg-green-500/20 text-green-400' : 'bg-gray-600/40 text-gray-300'
                          }`}
                        >
                          {entry.isOfficial ? t.admin.errata.yes : t.admin.errata.no}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                        {entry.gameplayImpact ? t.admin.errata.yes : t.admin.errata.no}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <Link
                          to={`/admin/errata/${entry.id}`}
                          className="text-purple-400 hover:text-purple-300 transition-colors"
                        >
                          {t.admin.errata.view}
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

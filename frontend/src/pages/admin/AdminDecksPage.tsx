import { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ListChecks } from 'lucide-react';
import { Header } from '../../components/layout/Header';
import { Footer } from '../../components/layout/Footer';
import { getDecks, type AdminDeck, type Pagination } from '../../services/adminService';
import { useLanguage } from '../../i18n/LanguageContext';
import { ColorIcons, ColorIcon } from '../../components/cards/ColorIcon';
import { DeckKindToggle } from '../../components/decks/DeckKindToggle';
import { toApiKind, type DeckKindFilter } from '../../utils/deckKind';

const COLORS = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];

export function AdminDecksPage() {
  const { t } = useLanguage();
  const [decks, setDecks] = useState<AdminDeck[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters (the kind lives in the URL: /admin/decks?kind=LIST shows the lists only)
  const [searchParams, setSearchParams] = useSearchParams();
  const kindParam = searchParams.get('kind');
  const kindFilter: DeckKindFilter = kindParam === 'DECK' || kindParam === 'LIST' ? kindParam : 'ALL';
  const [search, setSearch] = useState('');
  const [formatFilter, setFormatFilter] = useState<'INFINITY' | 'CORE' | ''>('');
  const [publicFilter, setPublicFilter] = useState<'all' | 'public' | 'private'>('all');
  const [officialFilter, setOfficialFilter] = useState<'all' | 'official' | 'community'>('all');
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'createdAt' | 'sessions' | 'matches'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    loadDecks();
  }, [search, kindFilter, formatFilter, publicFilter, officialFilter, selectedColors, sortBy, sortOrder, currentPage]);

  const loadDecks = async () => {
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
      const kind = toApiKind(kindFilter);
      if (kind) params.kind = kind;
      if (formatFilter) params.format = formatFilter;
      if (publicFilter !== 'all') params.isPublic = publicFilter === 'public';
      if (officialFilter !== 'all') params.isOfficial = officialFilter === 'official';
      if (selectedColors.length > 0) params.colors = selectedColors;

      const data = await getDecks(params);
      setDecks(data.decks);
      setPagination(data.pagination);
    } catch (err: any) {
      console.error('Error loading decks:', err);
      setError(err.response?.data?.error || t.admin.decks.loading);
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (column: 'createdAt' | 'sessions' | 'matches') => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
    setCurrentPage(1);
  };

  const getSortIcon = (column: 'createdAt' | 'sessions' | 'matches') => {
    if (sortBy !== column) return '↕';
    return sortOrder === 'asc' ? '↑' : '↓';
  };

  const handleKindChange = (value: DeckKindFilter) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value === 'ALL') next.delete('kind');
      else next.set('kind', value);
      return next;
    }, { replace: true });
    setCurrentPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleColorToggle = useCallback((color: string) => {
    setSelectedColors(prev => {
      if (prev.includes(color)) {
        return prev.filter(c => c !== color);
      }
      return [...prev, color];
    });
    setCurrentPage(1);
  }, []);

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto py-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">{t.admin.decks.title}</h1>
              <p className="text-gray-400">{t.admin.decks.subtitle}</p>
            </div>
            <Link
              to="/admin"
              className="px-4 py-2 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 transition-colors"
            >
              {t.admin.decks.backToDashboard}
            </Link>
          </div>

          <div className="mb-4">
            <DeckKindToggle value={kindFilter} onChange={handleKindChange} />
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.decks.search}</label>
              <input
                type="text"
                value={search}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder={t.admin.decks.searchPlaceholder}
                className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.decks.format}</label>
              <select
                value={formatFilter}
                onChange={(e) => {
                  setFormatFilter(e.target.value as any);
                  setCurrentPage(1);
                }}
                className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
              >
                <option value="">{t.admin.decks.allFormats}</option>
                <option value="INFINITY">Infinity</option>
                <option value="CORE">Core</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.decks.colors}</label>
              <div className="flex flex-wrap gap-1">
                {COLORS.map((color) => {
                  const isSelected = selectedColors.includes(color);

                  return (
                    <button
                      key={color}
                      onClick={() => handleColorToggle(color)}
                      className={`p-1 rounded transition-all ${
                        isSelected
                          ? 'ring-2 ring-purple-500 bg-gray-700'
                          : 'opacity-50 hover:opacity-100'
                      }`}
                    >
                      <ColorIcon color={color} size="sm" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.decks.visibility}</label>
              <select
                value={publicFilter}
                onChange={(e) => {
                  setPublicFilter(e.target.value as any);
                  setCurrentPage(1);
                }}
                className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
              >
                <option value="all">{t.admin.decks.allVisibility}</option>
                <option value="public">{t.admin.decks.public}</option>
                <option value="private">{t.admin.decks.private}</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Type</label>
              <select
                value={officialFilter}
                onChange={(e) => {
                  setOfficialFilter(e.target.value as any);
                  setCurrentPage(1);
                }}
                className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
              >
                <option value="all">All</option>
                <option value="official">Official</option>
                <option value="community">Community</option>
              </select>
            </div>
          </div>
        </div>

        {/* Stats Summary */}
        {pagination && (
          <div className="mb-6 bg-gray-800 rounded-lg p-4 border border-gray-700">
            <p className="text-gray-400">
              {t.admin.decks.showingOf.replace('{count}', decks.length.toString()).replace('{total}', pagination.total.toString())}
            </p>
          </div>
        )}

        {/* Decks Table */}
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
              <h2 className="mt-4 text-xl text-gray-400">{t.admin.decks.loading}</h2>
            </div>
          </div>
        ) : error ? (
          <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-4">
            <p className="text-red-400">{error}</p>
            <button
              onClick={loadDecks}
              className="mt-4 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400 transition-colors"
            >
              {t.admin.common.retry}
            </button>
          </div>
        ) : decks.length === 0 ? (
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-8 text-center">
            <p className="text-gray-400">{t.admin.decks.noDecksFound}</p>
          </div>
        ) : (
          <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-750">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.decks.deckName}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.decks.format}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.decks.colors}
                    </th>
                    <th
                      className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider cursor-pointer hover:text-white transition-colors"
                      onClick={() => handleSort('sessions')}
                    >
                      Sessions {getSortIcon('sessions')}
                    </th>
                    <th
                      className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider cursor-pointer hover:text-white transition-colors"
                      onClick={() => handleSort('matches')}
                    >
                      Matchs {getSortIcon('matches')}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Stats
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.decks.actions}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {decks.map((deck) => {
                    // Lists are free card lists: no format rules, no play sessions, shown in teal
                    const isList = deck.kind === 'LIST';
                    return (
                    <tr
                      key={deck.id}
                      className={`transition-colors ${isList ? 'bg-teal-500/[0.04] hover:bg-teal-500/10' : 'hover:bg-gray-750'}`}
                    >
                      <td className={`px-6 py-4 ${isList ? 'shadow-[inset_4px_0_0_#14b8a6]' : ''}`}>
                        <div className="flex items-start gap-3">
                          {isList && (
                            <span className="mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md bg-teal-500/20 text-teal-300" title={t.decks.lists.typeList}>
                              <ListChecks className="h-4 w-4" />
                            </span>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-medium text-white">{deck.name}</p>
                              {isList && (
                                <span className="px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide rounded bg-teal-500/20 text-teal-300 border border-teal-500/40">
                                  {t.decks.lists.typeList}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-gray-400 mt-1">
                              {deck.authorDisplayName}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {isList ? (
                          <span className="text-sm text-gray-500">—</span>
                        ) : (
                          <span className="px-2 py-1 text-xs font-medium rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/50">
                            {deck.format}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <ColorIcons colors={deck.colors} size="sm" />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                        {isList ? <span className="text-gray-500">—</span> : deck.stats.sessionsCount}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                        {isList ? <span className="text-gray-500">—</span> : deck.stats.matchesCount}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">
                        <div className="flex gap-3">
                          <span title="Cards">{deck.stats.cardsCount} cards</span>
                          <span title="Likes">{deck.stats.likesCount} ❤️</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-col gap-1">
                          {deck.isOfficial && (
                            <span className="px-2 py-0.5 text-xs font-medium rounded border bg-amber-500/20 text-amber-400 border-amber-500/50">
                              Official
                            </span>
                          )}
                          {deck.isPublic ? (
                            <span className="px-2 py-0.5 text-xs font-medium rounded border bg-green-500/20 text-green-400 border-green-500/50">
                              Public
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 text-xs font-medium rounded border bg-gray-500/20 text-gray-400 border-gray-500/50">
                              Private
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <Link
                          to={`/decks/${deck.id}`}
                          className={`${isList ? 'text-teal-400 hover:text-teal-300' : 'text-purple-400 hover:text-purple-300'} transition-colors`}
                          target="_blank"
                        >
                          {t.admin.decks.view}
                        </Link>
                      </td>
                    </tr>
                    );
                  })}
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

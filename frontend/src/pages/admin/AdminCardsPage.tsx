import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '../../components/layout/Header';
import { Footer } from '../../components/layout/Footer';
import { getAdminCards, type AdminCard, type Pagination } from '../../services/adminService';
import { setService, type Set } from '../../services/setService';
import { useLanguage } from '../../i18n/LanguageContext';
import { ColorIcons, ColorIcon } from '../../components/cards/ColorIcon';
import { RarityIcon } from '../../components/cards/RarityIcon';

const COLORS = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
const RARITIES = ['COMMON', 'UNCOMMON', 'RARE', 'SUPER_RARE', 'LEGENDARY', 'ENCHANTED', 'SPECIAL'];

export function AdminCardsPage() {
  const { t, language } = useLanguage();
  const [cards, setCards] = useState<AdminCard[]>([]);
  const [sets, setSets] = useState<Set[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [setCode, setSetCode] = useState('');
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [rarity, setRarity] = useState('');
  const [customOnly, setCustomOnly] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // Debounce query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  // Load sets on mount
  useEffect(() => {
    loadSets();
  }, [language]);

  // Load cards when filters change
  useEffect(() => {
    loadCards();
  }, [debouncedQuery, setCode, selectedColors, rarity, customOnly, currentPage]);

  const loadSets = async () => {
    try {
      const data = await setService.getAllSets(language);
      // Sort by number descending (newest first)
      data.sort((a, b) => b.number - a.number);
      setSets(data);
    } catch (err) {
      console.error('Error loading sets:', err);
    }
  };

  const loadCards = async () => {
    try {
      setLoading(true);
      setError(null);

      const params: any = {
        page: currentPage,
        limit: 20,
      };

      if (debouncedQuery) params.query = debouncedQuery;
      if (setCode) params.setCode = setCode;
      if (selectedColors.length > 0) params.colors = selectedColors;
      if (rarity) params.rarity = rarity;
      if (customOnly) params.isCustom = true;

      const data = await getAdminCards(params);
      setCards(data.cards);
      setPagination(data.pagination);
    } catch (err: any) {
      console.error('Error loading cards:', err);
      setError(err.response?.data?.error || t.admin.cards.loadError);
    } finally {
      setLoading(false);
    }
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

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setCurrentPage(1);
  };

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <Header />
      <main className="flex-grow container mx-auto py-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-white mb-2">{t.admin.cards.title}</h1>
              <p className="text-gray-400">{t.admin.cards.subtitle}</p>
            </div>
            <div className="flex gap-3">
              <Link
                to="/admin/cards/new"
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg text-white transition-colors"
              >
                + {t.admin.cards.createCard}
              </Link>
              <Link
                to="/admin"
                className="px-4 py-2 bg-gray-800 hover:bg-gray-750 rounded-lg text-white border border-gray-700 transition-colors"
              >
                {t.admin.cards.backToDashboard}
              </Link>
            </div>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.cards.search}</label>
              <input
                type="text"
                value={query}
                onChange={(e) => handleQueryChange(e.target.value)}
                placeholder={t.admin.cards.searchPlaceholder}
                className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.cards.set}</label>
              <select
                value={setCode}
                onChange={(e) => {
                  setSetCode(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-purple-500"
              >
                <option value="">{t.admin.cards.allSets}</option>
                {sets.map((set) => (
                  <option key={set.setCode} value={set.setCode}>
                    [{set.setCode}] {set.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.cards.rarity}</label>
              <div className="flex flex-wrap gap-1">
                {RARITIES.map((r) => {
                  const isSelected = rarity === r;

                  return (
                    <button
                      key={r}
                      onClick={() => {
                        setRarity(isSelected ? '' : r);
                        setCurrentPage(1);
                      }}
                      title={t.rarity[r as keyof typeof t.rarity] || r}
                      className={`p-1 rounded transition-all ${
                        isSelected
                          ? 'ring-2 ring-purple-500 bg-gray-700'
                          : 'opacity-50 hover:opacity-100'
                      }`}
                    >
                      <RarityIcon rarity={r} size="sm" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.cards.colors}</label>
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
              <label className="block text-sm font-medium text-gray-400 mb-2">{t.admin.cards.customBadge || 'Custom'}</label>
              <button
                onClick={() => {
                  setCustomOnly(prev => !prev);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  customOnly
                    ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                    : 'bg-gray-800 text-gray-400 border border-gray-700 hover:border-gray-600'
                }`}
              >
                {t.admin.cards.customBadge || 'Custom'}
              </button>
            </div>
          </div>
        </div>

        {/* Stats Summary */}
        {pagination && (
          <div className="mb-6 bg-gray-800 rounded-lg p-4 border border-gray-700">
            <p className="text-gray-400">
              {t.admin.cards.showingOf.replace('{count}', cards.length.toString()).replace('{total}', pagination.total.toString())}
            </p>
          </div>
        )}

        {/* Cards Table */}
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
              <h2 className="mt-4 text-xl text-gray-400">{t.admin.cards.loading}</h2>
            </div>
          </div>
        ) : error ? (
          <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-4">
            <p className="text-red-400">{error}</p>
            <button
              onClick={loadCards}
              className="mt-4 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400 transition-colors"
            >
              {t.admin.common.retry}
            </button>
          </div>
        ) : cards.length === 0 ? (
          <div className="bg-gray-800 rounded-lg border border-gray-700 p-8 text-center">
            <p className="text-gray-400">{t.admin.cards.noCardsFound}</p>
          </div>
        ) : (
          <div className="bg-gray-800 rounded-lg border border-gray-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-750">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.cards.image}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.cards.name}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.cards.set}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.cards.colors}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.cards.rarity}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.cards.type}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.cards.cost}
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
                      {t.admin.cards.actions}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {cards.map((card) => (
                    <tr key={card.id} className="hover:bg-gray-750 transition-colors">
                      <td className="px-6 py-4">
                        <img
                          src={card.thumbnailUrl || card.imageUrl}
                          alt={card.name}
                          className="w-12 h-16 object-cover rounded"
                          loading="lazy"
                        />
                      </td>
                      <td className="px-6 py-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium text-white">{card.name}</p>
                            {card.isCustom && (
                              <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-purple-500/20 text-purple-400 border border-purple-500/30">
                                {t.admin.cards.customBadge}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-400 mt-1">
                            #{card.number}
                          </p>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                        {card.setCode}
                      </td>
                      <td className="px-6 py-4">
                        <ColorIcons colors={card.colors} size="sm" />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <RarityIcon rarity={card.rarity} size="sm" />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                        {card.type}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-300">
                        {card.cost}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <Link
                          to={`/admin/cards/${card.id}`}
                          className="text-purple-400 hover:text-purple-300 transition-colors"
                        >
                          {t.admin.cards.view}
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

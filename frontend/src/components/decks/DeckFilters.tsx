import { useState, useEffect } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { DeckFormat, DECK_ARCHETYPES } from '@/types/deck.types';
import { LORCANA_COLORS } from '@/types/card.types';
import { ColorIcon } from '@/components/cards/ColorIcon';

export interface DeckFiltersType {
  format?: DeckFormat;
  colors: string[];
  tags: string[];
  liked: boolean;
  collectionRange: [number, number];
}

interface DeckFiltersProps {
  filters: DeckFiltersType;
  onChange: (filters: DeckFiltersType) => void;
  onReset: () => void;
  showLikedFilter: boolean;
  showCollectionFilter: boolean;
}

// Count active filters (non-default values)
function countActiveFilters(filters: DeckFiltersType, showLikedFilter: boolean, showCollectionFilter: boolean): number {
  let count = 0;

  if (filters.format !== undefined) count++;
  if (filters.colors.length > 0) count++;
  if (filters.tags.length > 0) count++;
  if (showLikedFilter && filters.liked) count++;
  if (showCollectionFilter && (filters.collectionRange[0] > 0 || filters.collectionRange[1] < 100)) count++;

  return count;
}

export function DeckFilters({ filters, onChange, onReset, showLikedFilter, showCollectionFilter }: DeckFiltersProps) {
  const { t } = useLanguage();
  const [isExpanded, setIsExpanded] = useState(() => {
    const stored = localStorage.getItem('deckFiltersExpanded');
    if (stored !== null) {
      return JSON.parse(stored);
    }
    // Default: collapsed on mobile, expanded on desktop
    return window.innerWidth >= 768;
  });
  const activeFiltersCount = countActiveFilters(filters, showLikedFilter, showCollectionFilter);

  // Persist expand/collapse state to localStorage
  useEffect(() => {
    localStorage.setItem('deckFiltersExpanded', JSON.stringify(isExpanded));
  }, [isExpanded]);

  // On mobile, collapse by default; on desktop, expand by default
  useEffect(() => {
    const handleResize = () => {
      const isMobile = window.innerWidth < 768;
      if (!isMobile) {
        setIsExpanded(true);
      }
    };

    // Add resize listener
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const toggleColorFilter = (color: string) => {
    const newColors = filters.colors.includes(color)
      ? filters.colors.filter(c => c !== color)
      : [...filters.colors, color];

    // If all colors are selected, clear filters (equivalent to "All")
    if (newColors.length === LORCANA_COLORS.length) {
      onChange({ ...filters, colors: [] });
    } else {
      onChange({ ...filters, colors: newColors });
    }
  };

  const toggleTagFilter = (tag: string) => {
    const newTags = filters.tags.includes(tag)
      ? filters.tags.filter(t => t !== tag)
      : [...filters.tags, tag];

    // If all tags are selected, clear filters (equivalent to "All")
    if (newTags.length === DECK_ARCHETYPES.length) {
      onChange({ ...filters, tags: [] });
    } else {
      onChange({ ...filters, tags: newTags });
    }
  };

  return (
    <div className="bg-gradient-to-br from-gray-800 via-gray-800 to-gray-700 rounded-xl p-4 space-y-4 shadow-xl border border-gray-700">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
            {t.filters?.title || 'Filtres'}
          </h2>
          {activeFiltersCount > 0 && (
            <span className="inline-flex items-center justify-center min-w-[1.75rem] h-7 px-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-sm font-bold rounded-full shadow-lg">
              {activeFiltersCount}
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <button
            onClick={onReset}
            className={`px-4 py-2 text-sm rounded-lg transition-all transform hover:scale-105 shadow-lg text-white ${
              activeFiltersCount > 0
                ? 'bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700'
                : 'bg-gradient-to-r from-gray-500 to-gray-600 hover:from-gray-600 hover:to-gray-700'
            }`}
          >
            {t.filters?.reset || 'Reset'}
          </button>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="px-4 py-2 text-sm bg-gradient-to-r from-blue-400 to-blue-500 hover:from-blue-500 hover:to-blue-600 text-white rounded-lg transition-all transform hover:scale-105 shadow-lg"
            aria-label={isExpanded ? t.filters?.collapse || 'Collapse' : t.filters?.expand || 'Expand'}
          >
            <svg
              className={`w-5 h-5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M19 9l-7 7-7-7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="space-y-4">
          {/* Format and Color filters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Color filter */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-300">
                {t.filters?.colors || 'Couleurs'}
              </label>
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={() => onChange({ ...filters, colors: [] })}
                  className={`px-3 py-2 rounded-lg font-semibold transition text-sm ${
                    filters.colors.length === 0
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  {t.common?.all || 'All'}
                </button>
                {LORCANA_COLORS.map((color) => (
                  <button
                    key={color}
                    onClick={() => toggleColorFilter(color)}
                    className={`p-2 rounded-lg transition ${
                      filters.colors.includes(color)
                        ? 'bg-purple-600 ring-2 ring-purple-400'
                        : 'bg-gray-700 hover:bg-gray-600'
                    }`}
                    title={color}
                  >
                    <ColorIcon color={color} size="md" />
                  </button>
                ))}
              </div>
            </div>

            {/* Format filter */}
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-gray-300">
                {t.filters?.format || 'Format'}
              </label>
              <div className="flex bg-gray-700 rounded-lg p-1">
                <button
                  onClick={() => onChange({ ...filters, format: undefined })}
                  className={`flex-1 px-3 py-2 rounded-md font-semibold transition-all duration-200 text-sm ${
                    filters.format === undefined
                      ? 'bg-purple-600 text-white shadow-lg'
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  {t.common?.all || 'All'}
                </button>
                <button
                  onClick={() => onChange({ ...filters, format: DeckFormat.INFINITY })}
                  className={`flex-1 px-3 py-2 rounded-md font-semibold transition-all duration-200 text-sm ${
                    filters.format === DeckFormat.INFINITY
                      ? 'bg-purple-600 text-white shadow-lg'
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  Infinity
                </button>
                <button
                  onClick={() => onChange({ ...filters, format: DeckFormat.CORE })}
                  className={`flex-1 px-3 py-2 rounded-md font-semibold transition-all duration-200 text-sm ${
                    filters.format === DeckFormat.CORE
                      ? 'bg-purple-600 text-white shadow-lg'
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  Core
                </button>
              </div>
            </div>
          </div>

          {/* Tags filter */}
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-gray-300">
              Tags
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => onChange({ ...filters, tags: [] })}
                className={`px-3 py-2 rounded-lg font-semibold transition text-sm ${
                  filters.tags.length === 0
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                {t.common?.all || 'All'}
              </button>
              {DECK_ARCHETYPES.map((tag) => (
                <button
                  key={tag}
                  onClick={() => toggleTagFilter(tag)}
                  className={`px-3 py-2 rounded-lg font-semibold transition text-sm ${
                    filters.tags.includes(tag)
                      ? 'bg-purple-600 text-white ring-2 ring-purple-400'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Liked and Collection filters */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Liked filter */}
            {showLikedFilter && (
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-gray-300">
                  {t.decks?.myLikes || 'Mes Likes'}
                </label>
                <button
                  onClick={() => onChange({ ...filters, liked: !filters.liked })}
                  className={`px-4 py-3 rounded-lg font-semibold transition flex items-center gap-2 justify-center ${
                    filters.liked
                      ? 'bg-red-600 text-white ring-2 ring-red-400'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  <svg
                    className="w-5 h-5"
                    fill={filters.liked ? 'currentColor' : 'none'}
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                    />
                  </svg>
                  {filters.liked ? (t.decks?.showAll || 'Tous') : (t.decks?.showLiked || 'Mes Likes')}
                </button>
              </div>
            )}

            {/* Collection percentage filter */}
            {showCollectionFilter && (
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-gray-300">
                  {t.decks?.collectionPercentage || 'Pourcentage de possession'}
                </label>
                <div className="flex flex-col gap-2 bg-gray-700 p-3 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-300 text-xs">{filters.collectionRange[0]}%</span>
                    <span className="text-gray-400 text-xs">→</span>
                    <span className="text-gray-300 text-xs">{filters.collectionRange[1]}%</span>
                  </div>
                  <div className="relative h-1.5">
                    <div className="absolute w-full h-1.5 bg-gray-600 rounded"></div>
                    <div
                      className="absolute h-1.5 bg-purple-600 rounded"
                      style={{
                        left: `${filters.collectionRange[0]}%`,
                        width: `${filters.collectionRange[1] - filters.collectionRange[0]}%`,
                      }}
                    ></div>
                  </div>
                  <div className="flex gap-2 items-center">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      value={filters.collectionRange[0]}
                      onChange={(e) => {
                        const newMin = Number(e.target.value);
                        if (newMin <= filters.collectionRange[1]) {
                          onChange({ ...filters, collectionRange: [newMin, filters.collectionRange[1]] });
                        }
                      }}
                      className="flex-1 h-1.5 bg-gray-600 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-purple-600 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:bg-purple-600 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:cursor-pointer"
                    />
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      value={filters.collectionRange[1]}
                      onChange={(e) => {
                        const newMax = Number(e.target.value);
                        if (newMax >= filters.collectionRange[0]) {
                          onChange({ ...filters, collectionRange: [filters.collectionRange[0], newMax] });
                        }
                      }}
                      className="flex-1 h-1.5 bg-gray-600 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:bg-purple-600 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:w-3 [&::-moz-range-thumb]:h-3 [&::-moz-range-thumb]:bg-purple-600 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:cursor-pointer"
                    />
                  </div>
                  {(filters.collectionRange[0] > 0 || filters.collectionRange[1] < 100) && (
                    <button
                      onClick={() => onChange({ ...filters, collectionRange: [0, 100] })}
                      className="text-[10px] text-purple-400 hover:text-purple-300 transition text-left"
                    >
                      {t.common?.reset || 'Réinitialiser'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

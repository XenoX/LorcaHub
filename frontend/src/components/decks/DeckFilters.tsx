import { useState } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { DeckFormat, DECK_ARCHETYPES, type DeckListFormat } from '@/types/deck.types';
import { LORCANA_COLORS } from '@/types/card.types';
import { ColorIcon } from '@/components/cards/ColorIcon';
import { CollectionThreshold } from './CollectionThreshold';
import { CardSearchAutocomplete, type SelectedFilter } from '@/components/cards/CardSearchAutocomplete';
import { Filter, ThumbsUp, RotateCcw, ChevronDown, X, ArrowUpDown } from 'lucide-react';
import { DeckKindToggle } from './DeckKindToggle';
import type { DeckKindFilter } from '@/utils/deckKind';

export interface DeckFiltersType {
  format?: DeckListFormat;
  colors: string[];
  tags: string[];
  liked: boolean;
  collectionMin: number;
  cardSearch: SelectedFilter[];
}

export type SortOption = 'default' | 'updatedAt_desc' | 'updatedAt_asc' | 'createdAt_desc' | 'createdAt_asc' | 'likes_desc';

interface DeckFiltersProps {
  filters: DeckFiltersType;
  onChange: (filters: DeckFiltersType) => void;
  onReset: () => void;
  showLikedFilter: boolean;
  showCollectionFilter: boolean;
  sortOption?: SortOption;
  onSortChange?: (sort: SortOption) => void;
  showSortFilter?: boolean;
  /** Decks / lists toggle (hidden when not given) */
  kind?: DeckKindFilter;
  onKindChange?: (kind: DeckKindFilter) => void;
}

// Count all active filters (exported for use in mobile bar)
export function countAllActiveDeckFilters(filters: DeckFiltersType, showLikedFilter: boolean, showCollectionFilter: boolean): number {
  let count = 0;
  if (filters.format !== undefined) count++;
  if (filters.colors.length > 0) count++;
  if (filters.tags.length > 0) count++;
  if (showLikedFilter && filters.liked) count++;
  if (showCollectionFilter && filters.collectionMin > 0) count++;
  if (filters.cardSearch.length > 0) count++;
  return count;
}

export function DeckFilters({ filters, onChange, onReset, showLikedFilter, showCollectionFilter, sortOption, onSortChange, showSortFilter, kind, onKindChange }: DeckFiltersProps) {
  const { t, language } = useLanguage();
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showSortDropdown, setShowSortDropdown] = useState(false);

  const handleCardSearchChange = (cardFilters: SelectedFilter[]) => {
    onChange({ ...filters, cardSearch: cardFilters });
  };

  const allActiveFiltersCount = countAllActiveDeckFilters(filters, showLikedFilter, showCollectionFilter);

  const handleFormatChange = (format: DeckListFormat | undefined) => {
    onChange({ ...filters, format });
  };

  const toggleColor = (color: string) => {
    const newColors = filters.colors.includes(color)
      ? filters.colors.filter(c => c !== color)
      : [...filters.colors, color];
    // If all colors are selected, clear (equivalent to "All")
    if (newColors.length === LORCANA_COLORS.length) {
      onChange({ ...filters, colors: [] });
    } else {
      onChange({ ...filters, colors: newColors });
    }
  };

  const clearColors = () => {
    onChange({ ...filters, colors: [] });
  };

  const handleCollectionChange = (value: number) => {
    onChange({ ...filters, collectionMin: value });
  };

  const toggleTag = (tag: string) => {
    const newTags = filters.tags.includes(tag)
      ? filters.tags.filter(t => t !== tag)
      : [...filters.tags, tag];
    onChange({ ...filters, tags: newTags });
  };

  const toggleLiked = () => {
    onChange({ ...filters, liked: !filters.liked });
  };

  // Check if we need to show the advanced panel toggle (always true now since format is in the panel)
  const hasAdvancedFilters = true;

  return (
    <div className="space-y-3">
      {/* Main filter row - always visible */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Card search */}
        <div className="flex-1 min-w-[280px] max-w-[500px]">
          <CardSearchAutocomplete
            selectedFilters={filters.cardSearch}
            onFiltersChange={handleCardSearchChange}
            language={language}
            placeholder={t.decks?.searchByCard || 'Search by card...'}
          />
        </div>

        {/* Color icons */}
        <div className="flex items-center gap-1">
          {LORCANA_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => toggleColor(color)}
              className={`
                p-1.5 rounded-lg transition-all
                ${filters.colors.includes(color)
                  ? 'bg-purple-600/30 ring-2 ring-purple-500'
                  : 'hover:bg-gray-700/50'
                }
              `}
              title={color}
            >
              <ColorIcon color={color} size="sm" />
            </button>
          ))}
          {filters.colors.length > 0 && (
            <button
              type="button"
              onClick={clearColors}
              className="p-1 text-gray-400 hover:text-white transition-colors"
              title={t.common?.reset || 'Reset'}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Decks / lists */}
        {kind !== undefined && onKindChange && (
          <DeckKindToggle value={kind} onChange={onKindChange} />
        )}

        {/* Spacer to push right-side elements */}
        <div className="flex-1" />

        {/* Right side: Liked + Advanced filters + Sort */}
        <div className="flex items-center gap-2">
          {/* Liked filter button */}
          {showLikedFilter && (
            <button
              type="button"
              onClick={toggleLiked}
              className={`
                flex items-center justify-center px-3 py-3 rounded-lg text-sm font-medium transition-all
                ${filters.liked
                  ? 'bg-gray-800 border border-blue-500/50 text-blue-400'
                  : 'bg-gray-800 border border-gray-700 text-gray-300 hover:border-gray-600 hover:text-white'
                }
              `}
              title={t.decks?.showLiked || 'Mes favoris uniquement'}
            >
              <ThumbsUp className={`w-4 h-4 ${filters.liked ? 'fill-current' : ''}`} />
            </button>
          )}

          {/* Advanced filters toggle */}
          {hasAdvancedFilters && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className={`
                  flex items-center justify-center px-3 py-3 rounded-lg text-sm font-medium transition-all
                  ${showAdvanced || allActiveFiltersCount > 0
                    ? 'bg-gray-800 border border-purple-500/50 text-white'
                    : 'bg-gray-800 border border-gray-700 text-gray-300 hover:border-gray-600 hover:text-white'
                  }
                `}
              >
                <Filter className="w-4 h-4" />
              </button>
              {allActiveFiltersCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex items-center justify-center w-4 h-4 bg-purple-600 text-white text-[10px] font-bold rounded-full">
                  {allActiveFiltersCount}
                </span>
              )}
            </div>
          )}

          {/* Reset button (if filters active) */}
          {allActiveFiltersCount > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="flex items-center justify-center px-3 py-3 rounded-lg transition-all bg-transparent border border-orange-500 text-orange-500 hover:bg-orange-500/10"
              title={t.filters?.reset || 'Reset'}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}

          {/* Sort button with dropdown */}
          {showSortFilter && sortOption !== undefined && onSortChange && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowSortDropdown(!showSortDropdown)}
                className={`
                  flex items-center gap-2 px-3 py-3 rounded-lg text-sm font-medium transition-all
                  ${showSortDropdown || sortOption !== 'default'
                    ? 'bg-gray-800 border border-purple-500/50 text-white'
                    : 'bg-gray-800 border border-gray-700 text-gray-300 hover:border-gray-600 hover:text-white'
                  }
                `}
              >
                <ArrowUpDown className="w-4 h-4" />
                <ChevronDown className={`w-4 h-4 transition-transform ${showSortDropdown ? 'rotate-180' : ''}`} />
              </button>

              {/* Sort dropdown menu */}
              {showSortDropdown && (
                <div className="absolute right-0 top-full mt-2 w-56 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-50">
                  {[
                    { value: 'default', label: t.decks?.sort?.default || 'Default' },
                    { value: 'likes_desc', label: t.decks?.sort?.popularity || 'Popularity' },
                    { value: 'updatedAt_desc', label: t.decks?.sort?.lastModifiedDesc || 'Last modified (newest)' },
                    { value: 'updatedAt_asc', label: t.decks?.sort?.lastModifiedAsc || 'Last modified (oldest)' },
                    { value: 'createdAt_desc', label: t.decks?.sort?.createdDesc || 'Created (newest)' },
                    { value: 'createdAt_asc', label: t.decks?.sort?.createdAsc || 'Created (oldest)' },
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => {
                        onSortChange(option.value as SortOption);
                        setShowSortDropdown(false);
                      }}
                      className={`
                        w-full px-4 py-2.5 text-left text-sm transition-colors first:rounded-t-lg last:rounded-b-lg
                        ${sortOption === option.value
                          ? 'bg-purple-600/20 text-purple-400'
                          : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                        }
                      `}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Advanced filters panel - collapsible */}
      {showAdvanced && (
        <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700/50 space-y-4">
          {/* Format */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Format
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleFormatChange(undefined)}
                className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  filters.format === undefined
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-white'
                }`}
              >
                {t.common?.all || 'Tous'}
              </button>
              <button
                type="button"
                onClick={() => handleFormatChange(DeckFormat.INFINITY)}
                className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  filters.format === DeckFormat.INFINITY
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-white'
                }`}
              >
                Infinity
              </button>
              <button
                type="button"
                onClick={() => handleFormatChange(DeckFormat.CORE)}
                className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  filters.format === DeckFormat.CORE
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-white'
                }`}
              >
                Core
              </button>
              <button
                type="button"
                onClick={() => handleFormatChange('COCONUT')}
                className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  filters.format === 'COCONUT'
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-white'
                }`}
              >
                Coconut
              </button>
            </div>
          </div>

          {/* Archetypes */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              {t.filters?.archetypes || 'Archétypes'}
            </label>
            <div className="flex flex-wrap gap-2">
              {DECK_ARCHETYPES.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`
                    px-3 py-1.5 rounded-full text-sm font-medium transition-all
                    ${filters.tags.includes(tag)
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-white'
                    }
                  `}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Collection threshold */}
          {showCollectionFilter && (
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">
                {t.filters?.collectionPercent || '% Collection'} min.
              </label>
              <CollectionThreshold
                value={filters.collectionMin}
                onChange={handleCollectionChange}
                fullWidth
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

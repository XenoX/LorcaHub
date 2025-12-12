import { useState } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import { DeckFormat, DECK_ARCHETYPES } from '@/types/deck.types';
import { LORCANA_COLORS } from '@/types/card.types';
import { ColorIcon } from '@/components/cards/ColorIcon';
import { FilterDropdown, type FilterOption } from './FilterDropdown';
import { CollectionThreshold } from './CollectionThreshold';
import { SlidersHorizontal, Heart, RotateCcw, ChevronDown, X } from 'lucide-react';

export interface DeckFiltersType {
  format?: DeckFormat;
  colors: string[];
  tags: string[];
  liked: boolean;
  collectionMin: number;
}

interface DeckFiltersProps {
  filters: DeckFiltersType;
  onChange: (filters: DeckFiltersType) => void;
  onReset: () => void;
  showLikedFilter: boolean;
  showCollectionFilter: boolean;
}

// Count active filters in advanced panel only
function countAdvancedFilters(filters: DeckFiltersType, showLikedFilter: boolean): number {
  let count = 0;
  if (filters.tags.length > 0) count++;
  if (showLikedFilter && filters.liked) count++;
  return count;
}

// Count all active filters (exported for use in mobile bar)
export function countAllActiveDeckFilters(filters: DeckFiltersType, showLikedFilter: boolean, showCollectionFilter: boolean): number {
  let count = 0;
  if (filters.format !== undefined) count++;
  if (filters.colors.length > 0) count++;
  if (filters.tags.length > 0) count++;
  if (showLikedFilter && filters.liked) count++;
  if (showCollectionFilter && filters.collectionMin > 0) count++;
  return count;
}

export function DeckFilters({ filters, onChange, onReset, showLikedFilter, showCollectionFilter }: DeckFiltersProps) {
  const { t } = useLanguage();
  const [showAdvanced, setShowAdvanced] = useState(false);

  const advancedFiltersCount = countAdvancedFilters(filters, showLikedFilter);
  const allActiveFiltersCount = countAllActiveDeckFilters(filters, showLikedFilter, showCollectionFilter);

  // Format options
  const formatOptions: FilterOption[] = [
    { value: '', label: t.common?.all || 'Tous' },
    { value: DeckFormat.INFINITY, label: 'Infinity' },
    { value: DeckFormat.CORE, label: 'Core' },
  ];

  const handleFormatChange = (value: string | string[]) => {
    const formatValue = Array.isArray(value) ? value[0] : value;
    onChange({ ...filters, format: formatValue ? (formatValue as DeckFormat) : undefined });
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

  // Check if we need to show the advanced panel toggle
  const hasAdvancedFilters = showLikedFilter || DECK_ARCHETYPES.length > 0;

  return (
    <div className="space-y-3">
      {/* Main filter row - always visible */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Format dropdown */}
        <FilterDropdown
          label="Format"
          options={formatOptions}
          value={filters.format || ''}
          onChange={handleFormatChange}
          placeholder="Format"
        />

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

        {/* Reset button (if filters active) */}
        {allActiveFiltersCount > 0 && (
          <button
            type="button"
            onClick={onReset}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium bg-gray-800 border border-gray-700 text-gray-300 hover:border-red-500/50 hover:text-red-400 transition-all"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="hidden sm:inline">{t.filters?.reset || 'Reset'}</span>
          </button>
        )}

        {/* Spacer to push right-side elements */}
        <div className="flex-1" />

        {/* Right side: Collection threshold + Advanced filters */}
        <div className="flex items-center gap-2">
          {/* Collection threshold (if authenticated) */}
          {showCollectionFilter && (
            <CollectionThreshold
              value={filters.collectionMin}
              onChange={handleCollectionChange}
            />
          )}

          {/* Advanced filters toggle */}
          {hasAdvancedFilters && (
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className={`
                flex items-center gap-2 px-3 py-3 rounded-lg text-sm font-medium transition-all
                ${showAdvanced || advancedFiltersCount > 0
                  ? 'bg-gray-800 border border-purple-500/50 text-white'
                  : 'bg-gray-800 border border-gray-700 text-gray-300 hover:border-gray-600 hover:text-white'
                }
              `}
            >
              <SlidersHorizontal className="w-4 h-4" />
              {advancedFiltersCount > 0 && (
                <span className="flex items-center justify-center w-5 h-5 bg-purple-600 text-white text-xs font-bold rounded-full">
                  {advancedFiltersCount}
                </span>
              )}
              <ChevronDown className={`w-4 h-4 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {/* Advanced filters panel - collapsible */}
      {showAdvanced && (
        <div className="bg-gray-800/50 rounded-lg p-4 border border-gray-700/50 space-y-4">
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

          {/* Liked filter */}
          {showLikedFilter && (
            <div>
              <button
                type="button"
                onClick={toggleLiked}
                className={`
                  flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all
                  ${filters.liked
                    ? 'bg-red-600/20 border border-red-500/50 text-red-400'
                    : 'bg-gray-700/50 border border-transparent text-gray-400 hover:bg-gray-700 hover:text-white'
                  }
                `}
              >
                <Heart className={`w-4 h-4 ${filters.liked ? 'fill-current' : ''}`} />
                {t.decks?.showLiked || 'Mes favoris uniquement'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

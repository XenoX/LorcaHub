import { useState } from 'react';
import { Filter, ArrowUpDown, RotateCcw } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';
import { CardSearchAutocomplete, type SelectedFilter } from './CardSearchAutocomplete';
import { SortOrder } from '@/types/card.types';
import type { CardSortBy } from '@/types/card.types';

interface MobileCardsBarProps {
  activeFiltersCount: number;
  onFilterClick: () => void;
  isFilterOpen?: boolean;
  selectedFilters: SelectedFilter[];
  onFiltersChange: (filters: SelectedFilter[]) => void;
  sortBy: CardSortBy;
  sortOrder: SortOrder;
  onSortByChange: (sortBy: CardSortBy) => void;
  onSortOrderChange: (sortOrder: SortOrder) => void;
  onReset: () => void;
}

export function MobileCardsBar({
  activeFiltersCount,
  onFilterClick,
  isFilterOpen,
  selectedFilters,
  onFiltersChange,
  sortBy,
  sortOrder,
  onSortByChange,
  onSortOrderChange,
  onReset,
}: MobileCardsBarProps) {
  const { t, language } = useLanguage();
  const [showSortDropdown, setShowSortDropdown] = useState(false);

  const isSortActive = sortBy !== 'set' || sortOrder !== SortOrder.DESC;
  const hasAnyFilters = activeFiltersCount > 0 || selectedFilters.length > 0;

  const sortOptions = [
    { by: 'popularity' as const, label: t.cardList?.sortByPopularity || 'Popularité' },
    { by: 'set' as const, label: t.cardList?.sortBySet || 'Extension' },
    { by: 'name' as const, label: t.cardList?.sortByName || 'Nom' },
    { by: 'cost' as const, label: t.cardList?.sortByCost || 'Coût' },
    { by: 'color' as const, label: t.cardList?.sortByColor || 'Couleur' },
  ];

  return (
    <>
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-gray-900/95 backdrop-blur border-t border-gray-700 px-3 py-3" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0.75rem))' }}>
        <div className="flex gap-2 items-center">
          {/* Autocomplete search */}
          <div className="flex-1">
            <CardSearchAutocomplete
              selectedFilters={selectedFilters}
              onFiltersChange={onFiltersChange}
              language={language}
              placeholder={t.filters?.search?.placeholder || 'Rechercher...'}
              openUpward={true}
            />
          </div>

          {/* Reset button - only show when there are active filters */}
          {hasAnyFilters && (
            <button
              onClick={onReset}
              className="flex items-center justify-center px-3 py-2.5 rounded-lg transition shrink-0 bg-transparent border border-orange-500 text-orange-500 hover:bg-orange-500/10"
              title={t.filters?.reset || 'Reset'}
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          )}

          {/* Filter button */}
          <button
            onClick={onFilterClick}
            className={`relative flex items-center justify-center px-3 py-2.5 rounded-lg transition shrink-0 ${
              isFilterOpen
                ? 'bg-purple-600 text-white'
                : 'bg-gray-800 border border-gray-700 text-gray-300 hover:text-white hover:border-gray-600'
            }`}
          >
            <Filter className="w-5 h-5" />
            {activeFiltersCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-amber-500 text-white text-[10px] min-w-5 h-5 px-1 rounded-full flex items-center justify-center font-bold">
                {activeFiltersCount}
              </span>
            )}
          </button>

          {/* Sort button */}
          <button
            onClick={() => setShowSortDropdown(!showSortDropdown)}
            className={`relative flex items-center justify-center px-3 py-2.5 rounded-lg transition shrink-0 ${
              showSortDropdown || isSortActive
                ? 'bg-purple-600 text-white'
                : 'bg-gray-800 border border-gray-700 text-gray-300 hover:text-white hover:border-gray-600'
            }`}
          >
            <ArrowUpDown className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Sort dropdown */}
      {showSortDropdown && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-30"
            onClick={() => setShowSortDropdown(false)}
          />
          {/* Dropdown menu */}
          <div className="fixed bottom-16 right-3 z-50 w-56 bg-gray-800 border border-gray-700 rounded-lg shadow-xl overflow-hidden">
            {/* Sort by options */}
            <div className="p-2 border-b border-gray-700">
              <div className="text-xs text-gray-500 px-2 py-1 mb-1">{t.cardList?.sortBy || 'Trier par'}</div>
              {sortOptions.map((option) => (
                <button
                  key={option.by}
                  type="button"
                  onClick={() => {
                    onSortByChange(option.by);
                  }}
                  className={`w-full px-3 py-2 text-left text-sm rounded transition-colors ${
                    sortBy === option.by
                      ? 'bg-purple-600/20 text-purple-400'
                      : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            {/* Sort order options */}
            <div className="p-2">
              <div className="text-xs text-gray-500 px-2 py-1 mb-1">{t.cardList?.sortOrder || 'Ordre'}</div>
              <button
                type="button"
                onClick={() => {
                  onSortOrderChange(SortOrder.DESC);
                }}
                className={`w-full px-3 py-2 text-left text-sm rounded transition-colors ${
                  sortOrder === SortOrder.DESC
                    ? 'bg-purple-600/20 text-purple-400'
                    : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                }`}
              >
                {t.cardList?.descending || 'Décroissant'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onSortOrderChange(SortOrder.ASC);
                }}
                className={`w-full px-3 py-2 text-left text-sm rounded transition-colors ${
                  sortOrder === SortOrder.ASC
                    ? 'bg-purple-600/20 text-purple-400'
                    : 'text-gray-300 hover:bg-gray-700 hover:text-white'
                }`}
              >
                {t.cardList?.ascending || 'Croissant'}
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}

// Helper function to count active filters (excluding search-related ones that are shown in the bar)
export function countActiveCardFilters(filters: {
  colors?: string[];
  bicolorOnly?: boolean;
  rarities?: string[];
  costs?: number[];
  inkwell?: boolean;
  types?: string[];
  includeSongs?: boolean;
  format?: string;
  setCodes?: string[];
  strength?: { operator: string; value: number };
  willpower?: { operator: string; value: number };
  lore?: { operator: string; value: number };
}): number {
  let count = 0;

  if (filters.colors && filters.colors.length > 0) count++;
  if (filters.bicolorOnly) count++;
  if (filters.rarities && filters.rarities.length > 0) count++;
  if (filters.costs && filters.costs.length > 0) count++;
  if (filters.inkwell !== undefined) count++;
  if (filters.types && filters.types.length > 0) count++;
  if (filters.includeSongs) count++;
  if (filters.format) count++;
  if (filters.setCodes && filters.setCodes.length > 0) count++;
  if (filters.strength) count++;
  if (filters.willpower) count++;
  if (filters.lore) count++;

  return count;
}

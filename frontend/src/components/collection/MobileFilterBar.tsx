import { useLanguage } from '@/i18n/LanguageContext';
import { Search, Filter, RotateCcw, X } from 'lucide-react';

interface MobileFilterBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  activeFiltersCount: number;
  onFilterClick: () => void;
  isFilterOpen?: boolean;
  onReset?: () => void;
}

export function MobileFilterBar({
  searchQuery,
  onSearchChange,
  activeFiltersCount,
  onFilterClick,
  isFilterOpen,
  onReset,
}: MobileFilterBarProps) {
  const { t } = useLanguage();

  const hasAnyFilters = activeFiltersCount > 0 || searchQuery.length > 0;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-gray-900/95 backdrop-blur border-t border-gray-700 px-3 py-3" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0.75rem))' }}>
      <div className="flex gap-2 items-center">
        {/* Search input */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t.filters?.searchPlaceholder || 'Rechercher...'}
            className="w-full pl-9 pr-8 py-2.5 bg-gray-800 text-white rounded-lg border border-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent placeholder-gray-500 text-sm"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-white transition-colors"
              aria-label={t.filters?.reset || 'Clear'}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Reset button - only show when there are active filters */}
        {hasAnyFilters && onReset && (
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
      </div>
    </div>
  );
}

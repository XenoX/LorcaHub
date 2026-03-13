import { Search, Filter, X, RotateCcw } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';

interface MobileTournamentFilterBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  activeFiltersCount: number;
  onFilterClick: () => void;
  onReset: () => void;
}

export function MobileTournamentFilterBar({
  searchQuery,
  onSearchChange,
  activeFiltersCount,
  onFilterClick,
  onReset,
}: MobileTournamentFilterBarProps) {
  const { t } = useLanguage();

  const hasAnyFilters = activeFiltersCount > 0 || searchQuery.length > 0;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-gray-900/95 backdrop-blur border-t border-gray-700 px-3 py-3" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0.75rem))' }}>
      <div className="flex gap-2">
        {/* Search input */}
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t.tournaments?.list?.searchPlaceholder || 'Rechercher...'}
            className="w-full pl-10 pr-10 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-400 focus:border-purple-500 focus:outline-none"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition"
              aria-label={t.tournaments?.list?.clearSearch || 'Effacer'}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Reset button - only show when there are active filters */}
        {hasAnyFilters && (
          <button
            onClick={() => {
              onSearchChange('');
              onReset();
            }}
            className="flex items-center justify-center px-3 py-2.5 rounded-lg transition shrink-0 bg-transparent border border-orange-500 text-orange-500 hover:bg-orange-500/10"
            title={t.filters?.reset || 'Reset'}
          >
            <RotateCcw className="w-5 h-5" />
          </button>
        )}

        {/* Filter button */}
        <button
          onClick={onFilterClick}
          className="relative px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-gray-400 hover:text-white hover:border-gray-600 transition"
          aria-label={t.collection?.filters || 'Filtres'}
        >
          <Filter className="w-5 h-5" />
          {activeFiltersCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 bg-amber-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-bold">
              {activeFiltersCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}

import { useLanguage } from '@/i18n/LanguageContext';
import { Search, SlidersHorizontal, X } from 'lucide-react';

interface MobileFilterBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  activeFiltersCount: number;
  onFilterClick: () => void;
}

export function MobileFilterBar({
  searchQuery,
  onSearchChange,
  activeFiltersCount,
  onFilterClick,
}: MobileFilterBarProps) {
  const { t } = useLanguage();

  return (
    <div className="fixed bottom-0 left-0 right-0 z-30 bg-gray-900/95 backdrop-blur-lg border-t border-gray-700 px-4 py-3 pb-safe">
      <div className="flex gap-3">
        {/* Search input */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t.filters?.searchPlaceholder || 'Search...'}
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

        {/* Filter button */}
        <button
          onClick={onFilterClick}
          className="relative flex items-center justify-center px-4 py-2.5 bg-purple-500/20 hover:bg-purple-500/30 text-purple-400 rounded-lg transition-colors border border-purple-500/30"
          aria-label={t.filters?.title || 'Filters'}
        >
          <SlidersHorizontal className="w-5 h-5" />
          {activeFiltersCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 min-w-[1.25rem] h-5 flex items-center justify-center px-1 bg-amber-500 text-white text-xs font-bold rounded-full">
              {activeFiltersCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}

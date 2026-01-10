import { CardRarity, CardType } from '@/types/card.types';
import { useLanguage } from '@/i18n/LanguageContext';
import { SlidePanel } from '@/components/common/SlidePanel';
import { BottomSheet } from './BottomSheet';
import { FilterDrawerContent } from './FilterDrawerContent';
import { countActiveChapterFilters } from '@/utils/collectionFiltersUtils';
import { SlidersHorizontal, RotateCcw, Search, X } from 'lucide-react';

export type FoilMode = 'all' | 'foil' | 'non-foil';
export type CollectionMode = 'master' | 'play';
export type ShowMode = 'all' | 'owned' | 'missing';

export interface ChapterFiltersType {
  query?: string;
  colors?: string[];
  rarities?: CardRarity[];
  types?: CardType[];
  costs?: number[];
  foilMode?: FoilMode;
  collectionMode?: CollectionMode;
  playsetQuantity?: number;
  showMode?: ShowMode;
  considerReprints?: boolean;
}

interface ChapterFiltersProps {
  filters: ChapterFiltersType;
  onChange: (filters: ChapterFiltersType) => void;
  onReset: () => void;
  // Mobile control (managed by parent)
  isMobile?: boolean;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function ChapterFilters({
  filters,
  onChange,
  onReset,
  isMobile = false,
  isOpen = false,
  onOpenChange,
}: ChapterFiltersProps) {
  const { t } = useLanguage();
  const activeFiltersCount = countActiveChapterFilters(filters);

  const handleOpen = () => onOpenChange?.(true);
  const handleClose = () => onOpenChange?.(false);

  const resetButton = (
    <button
      onClick={onReset}
      className={`flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg transition-colors ${
        activeFiltersCount > 0
          ? 'bg-orange-500/20 text-orange-400 hover:bg-orange-500/30'
          : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
      }`}
    >
      <RotateCcw className="w-4 h-4" />
      {t.filters?.reset || 'Reset'}
    </button>
  );

  // Mobile: render BottomSheet (controlled by parent)
  if (isMobile) {
    return (
      <BottomSheet
        isOpen={isOpen}
        onClose={handleClose}
        title={t.collection?.filters || 'Filtres'}
        headerRight={resetButton}
      >
        <FilterDrawerContent
          type="chapter"
          filters={filters}
          onChange={(f) => onChange(f as ChapterFiltersType)}
          hideSearch={true}
        />
      </BottomSheet>
    );
  }

  // Desktop: render search + button + SlidePanel
  return (
    <>
      <div className="flex items-center gap-3 w-full">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={filters.query || ''}
            onChange={(e) => onChange({ ...filters, query: e.target.value || undefined })}
            placeholder={t.filters?.searchPlaceholder || 'Rechercher...'}
            className="w-full pl-10 pr-10 py-2.5 bg-gray-800 text-white rounded-lg border border-gray-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent placeholder-gray-500"
          />
          {filters.query && (
            <button
              onClick={() => onChange({ ...filters, query: undefined })}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filter Button */}
        <button
          onClick={handleOpen}
          className="flex items-center gap-2 px-4 py-2.5 bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 rounded-lg transition-colors border border-purple-500/30"
        >
          <SlidersHorizontal className="w-5 h-5" />
          <span className="font-medium">{t.collection?.filters || 'Filtres'}</span>
          {activeFiltersCount > 0 && (
            <span className="min-w-[1.5rem] h-6 flex items-center justify-center px-1.5 bg-amber-500 text-white text-sm font-bold rounded-full">
              {activeFiltersCount}
            </span>
          )}
        </button>
      </div>

      {/* Side Panel */}
      <SlidePanel
        isOpen={isOpen}
        onClose={handleClose}
        title={t.collection?.filters || 'Filtres'}
        width="md"
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-700">
          {resetButton}
          {activeFiltersCount > 0 && (
            <span className="text-sm text-gray-400">
              {activeFiltersCount} {activeFiltersCount === 1 ? t.collection?.activeFilter || 'filtre actif' : t.collection?.activeFilters || 'filtres actifs'}
            </span>
          )}
        </div>
        <FilterDrawerContent
          type="chapter"
          filters={filters}
          onChange={(f) => onChange(f as ChapterFiltersType)}
          hideSearch={true}
        />
      </SlidePanel>
    </>
  );
}

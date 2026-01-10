import { CollectionFilters as CollectionFiltersType } from '@/types/collection.types';
import { CardRarity, CardType } from '@/types/card.types';
import { useLanguage } from '@/i18n/LanguageContext';
import { FoilModeFilter } from './filters/FoilModeFilter';
import { CollectionModeFilter } from './filters/CollectionModeFilter';
import { ReprintModeFilter } from './filters/ReprintModeFilter';
import { CardTypesFilter } from './filters/CardTypesFilter';
import { ColorsFilter } from './filters/ColorsFilter';
import { RaritiesFilter } from './filters/RaritiesFilter';
import { InkCostsFilter } from './filters/InkCostsFilter';
import { ShowModeFilter } from './filters/ShowModeFilter';
import { Search, X } from 'lucide-react';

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

interface FilterDrawerContentProps {
  type: 'collection' | 'chapter';
  filters: CollectionFiltersType | ChapterFiltersType;
  onChange: (filters: CollectionFiltersType | ChapterFiltersType) => void;
  hideSearch?: boolean;
}

export function FilterDrawerContent({
  type,
  filters,
  onChange,
  hideSearch = false,
}: FilterDrawerContentProps) {
  const { t } = useLanguage();
  const isChapter = type === 'chapter';
  const chapterFilters = filters as ChapterFiltersType;

  const handleChange = (newFilters: Partial<CollectionFiltersType | ChapterFiltersType>) => {
    onChange({ ...filters, ...newFilters });
  };

  return (
    <div className="p-4 space-y-6">
      {/* Search (hidden on mobile since it's in the bottom bar) */}
      {!hideSearch && (
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            {t.filters?.search?.label || 'Recherche'}
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={filters.query || ''}
              onChange={(e) => handleChange({ query: e.target.value || undefined })}
              placeholder={t.filters?.searchPlaceholder || 'Search...'}
              className="w-full pl-10 pr-10 py-3 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent placeholder-gray-400"
            />
            {filters.query && (
              <button
                onClick={() => handleChange({ query: undefined })}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Collection Modes Section */}
      <div className="space-y-4">
        <h3 className="text-sm font-medium text-gray-300 uppercase tracking-wider">
          {t.collection?.collectionMode || 'Mode de collection'}
        </h3>

        {/* Foil Mode */}
        <FoilModeFilter
          value={filters.foilMode || 'all'}
          onChange={(value) => handleChange({ foilMode: value })}
        />

        {/* Collection Mode */}
        <CollectionModeFilter
          value={filters.collectionMode || 'master'}
          playsetQuantity={filters.playsetQuantity || 4}
          onChange={(value) => handleChange({ collectionMode: value })}
          onPlaysetQuantityChange={(quantity) => handleChange({ playsetQuantity: quantity })}
        />

        {/* Reprint Mode */}
        <ReprintModeFilter
          value={filters.considerReprints || false}
          onChange={(value) => handleChange({ considerReprints: value || undefined })}
        />

        {/* Show Mode (Chapter only) */}
        {isChapter && (
          <>
            <ShowModeFilter
              value={chapterFilters.showMode || 'all'}
              onChange={(value) => handleChange({ showMode: value })}
            />

            {/* Info message when showMode is 'all' */}
            {(chapterFilters.showMode === 'all' || !chapterFilters.showMode) && (
              <div className="flex items-start gap-2 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                <span className="text-blue-400 text-lg flex-shrink-0">💡</span>
                <p className="text-sm text-blue-300 pt-0.5">
                  {t.collection?.collectionModeHint || 'Sélectionnez "Possédées" ou "Manquantes" pour voir l\'effet du mode de collection'}
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Card Filters Section */}
      <div className="space-y-4">
        <h3 className="text-sm font-medium text-gray-300 uppercase tracking-wider">
          {t.filters?.title || 'Filtres'}
        </h3>

        {/* Colors */}
        <div>
          <label className="block text-xs text-gray-400 mb-2">
            {t.filters?.colors || 'Couleurs'}
          </label>
          <ColorsFilter
            value={filters.colors || []}
            onChange={(colors) => handleChange({ colors: colors.length > 0 ? colors : undefined })}
          />
        </div>

        {/* Rarities */}
        <div>
          <label className="block text-xs text-gray-400 mb-2">
            {t.filters?.rarities || 'Raretés'}
          </label>
          <RaritiesFilter
            value={filters.rarities || []}
            onChange={(rarities) => handleChange({ rarities: rarities.length > 0 ? rarities : undefined })}
          />
        </div>

        {/* Types */}
        <div>
          <label className="block text-xs text-gray-400 mb-2">
            {t.filters?.types || 'Types'}
          </label>
          <CardTypesFilter
            value={filters.types ?? []}
            onChange={(types) => handleChange({ types: types.length > 0 ? types : undefined })}
          />
        </div>

        {/* Costs */}
        <div>
          <label className="block text-xs text-gray-400 mb-2">
            {t.filters?.inkCost || 'Coût'}
          </label>
          <InkCostsFilter
            value={filters.costs || []}
            onChange={(costs) => handleChange({ costs: costs.length > 0 ? costs : undefined })}
          />
        </div>
      </div>
    </div>
  );
}

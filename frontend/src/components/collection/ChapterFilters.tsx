import { useState } from 'react';
import { CardRarity, CardType } from '@/types/card.types';
import { useLanguage } from '@/i18n/LanguageContext';
import { FoilModeFilter } from './filters/FoilModeFilter';
import { CollectionModeFilter } from './filters/CollectionModeFilter';
import { CardTypesFilter } from './filters/CardTypesFilter';
import { ColorsFilter } from './filters/ColorsFilter';
import { RaritiesFilter } from './filters/RaritiesFilter';
import { InkCostsFilter } from './filters/InkCostsFilter';
import { ShowModeFilter } from './filters/ShowModeFilter';
import { countActiveChapterFilters } from '@/utils/collectionFiltersUtils';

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
}

interface ChapterFiltersProps {
  filters: ChapterFiltersType;
  onChange: (filters: ChapterFiltersType) => void;
  onReset: () => void;
}

export function ChapterFilters({ filters, onChange, onReset }: ChapterFiltersProps) {
  const { t } = useLanguage();
  const [isExpanded, setIsExpanded] = useState(true);
  const activeFiltersCount = countActiveChapterFilters(filters);

  return (
    <div className="bg-gradient-to-br from-gray-800 via-gray-800 to-gray-700 rounded-xl p-4 space-y-4 shadow-xl border border-gray-700">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
            {t.collection?.filters || 'Filtres'}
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
            className="px-4 py-2 text-sm bg-gradient-to-r from-gray-500 to-gray-600 hover:from-gray-600 hover:to-gray-700 text-white rounded-lg transition-all transform hover:scale-105 shadow-lg"
          >
            {t.filters.reset}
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
          {/* Collection Modes */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Foil Mode */}
            <FoilModeFilter
              value={filters.foilMode || 'all'}
              onChange={(value) => onChange({ ...filters, foilMode: value })}
            />

            {/* Collection Mode */}
            <CollectionModeFilter
              value={filters.collectionMode || 'master'}
              playsetQuantity={filters.playsetQuantity || 4}
              onChange={(value) => onChange({ ...filters, collectionMode: value })}
              onPlaysetQuantityChange={(quantity) => onChange({ ...filters, playsetQuantity: quantity })}
            />

            {/* Show Mode */}
            <ShowModeFilter
              value={filters.showMode || 'all'}
              onChange={(value) => onChange({ ...filters, showMode: value })}
            />
          </div>

          {/* Info message when showMode is 'all' */}
          {(filters.showMode === 'all' || !filters.showMode) && (
            <div className="flex items-start gap-2 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
              <span className="text-blue-400 text-lg flex-shrink-0">💡</span>
              <p className="text-sm text-blue-300 pt-0.5">
                {t.collection?.collectionModeHint || 'Sélectionnez "Possédées" ou "Manquantes" pour voir l\'effet du mode de collection'}
              </p>
            </div>
          )}

          {/* Search and Types */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Search */}
            <div>
              <label className="sr-only">
                {t.filters.search.label}
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={filters.query || ''}
                  onChange={(e) => onChange({ ...filters, query: e.target.value || undefined })}
                  placeholder={t.filters.searchPlaceholder}
                  className="w-full px-4 py-3 pr-10 bg-gray-700 text-white rounded-lg border-2 border-gray-600 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all placeholder-gray-400"
                />
                {filters.query && (
                  <button
                    onClick={() => onChange({ ...filters, query: undefined })}
                    className="absolute right-3 inset-y-0 my-auto text-gray-400 hover:text-white transition-colors flex items-center justify-center w-6 h-6"
                    aria-label="Vider la recherche"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            {/* Types */}
            <CardTypesFilter
              value={filters.types || []}
              onChange={(types) => onChange({ ...filters, types: types.length > 0 ? types : undefined })}
              className="flex items-center"
            />
          </div>

          {/* Colors, Rarities, and Costs */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Colors */}
            <ColorsFilter
              value={filters.colors || []}
              onChange={(colors) => onChange({ ...filters, colors: colors.length > 0 ? colors : undefined })}
            />

            {/* Rarities */}
            <RaritiesFilter
              value={filters.rarities || []}
              onChange={(rarities) => onChange({ ...filters, rarities: rarities.length > 0 ? rarities : undefined })}
            />

            {/* Costs */}
            <InkCostsFilter
              value={filters.costs || []}
              onChange={(costs) => onChange({ ...filters, costs: costs.length > 0 ? costs : undefined })}
            />
          </div>
        </div>
      )}
    </div>
  );
}

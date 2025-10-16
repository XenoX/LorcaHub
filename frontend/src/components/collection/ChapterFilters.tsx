import { useState } from 'react';
import { CardRarity, CardType } from '@/types/card.types';
import { useLanguage } from '@/i18n/LanguageContext';
import { FoilModeFilter } from './filters/FoilModeFilter';
import { CollectionModeFilter } from './filters/CollectionModeFilter';
import { CardTypesFilter } from './filters/CardTypesFilter';
import { ColorsFilter } from './filters/ColorsFilter';
import { RaritiesFilter } from './filters/RaritiesFilter';
import { InkCostsFilter } from './filters/InkCostsFilter';

export type FoilMode = 'all' | 'foil' | 'non-foil';
export type CollectionMode = 'master' | 'play';
export type ShowMode = 'owned' | 'missing';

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

  return (
    <div className="bg-gradient-to-br from-gray-800 via-gray-800 to-gray-700 rounded-xl p-4 space-y-4 shadow-xl border border-gray-700">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">
          {t.collection?.filters || 'Filtres'}
        </h2>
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
          >
            {isExpanded ? '▲' : '▼'}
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
            <div>
              <label className="sr-only">
                Affichage
              </label>
              <div className="flex bg-gray-700 rounded-lg p-1">
                {(['owned', 'missing'] as ShowMode[]).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => onChange({ ...filters, showMode: mode })}
                    className={`flex-1 px-3 py-2 rounded-md text-sm font-semibold transition-all duration-200 ${
                      (filters.showMode || 'owned') === mode
                        ? 'bg-green-600 text-white shadow-lg'
                        : 'text-gray-300 hover:text-white'
                    }`}
                  >
                    {mode === 'owned' ? 'Possédées' : 'Manquantes'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Search and Types */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Search */}
            <div>
              <label className="sr-only">
                {t.filters.search}
              </label>
              <input
                type="text"
                value={filters.query || ''}
                onChange={(e) => onChange({ ...filters, query: e.target.value || undefined })}
                placeholder={t.filters.searchPlaceholder}
                className="w-full px-4 py-3 bg-gray-700 text-white rounded-lg border-2 border-gray-600 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all placeholder-gray-400"
              />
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

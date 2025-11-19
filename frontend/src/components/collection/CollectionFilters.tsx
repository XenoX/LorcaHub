import { useState } from 'react';
import { CollectionFilters as CollectionFiltersType } from '@/types/collection.types';
import { useLanguage } from '@/i18n/LanguageContext';
import { FoilModeFilter } from './filters/FoilModeFilter';
import { CollectionModeFilter } from './filters/CollectionModeFilter';
import { CardTypesFilter } from './filters/CardTypesFilter';
import { ColorsFilter } from './filters/ColorsFilter';
import { RaritiesFilter } from './filters/RaritiesFilter';
import { InkCostsFilter } from './filters/InkCostsFilter';
import { countActiveCollectionFilters } from '@/utils/collectionFiltersUtils';

interface CollectionFiltersProps {
  filters: CollectionFiltersType;
  onChange: (filters: CollectionFiltersType) => void;
  onReset: () => void;
}

export function CollectionFilters({ filters, onChange, onReset }: CollectionFiltersProps) {
  const { t } = useLanguage();
  const [isExpanded, setIsExpanded] = useState(false);
  const activeFiltersCount = countActiveCollectionFilters(filters);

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
            className={`px-4 py-2 text-sm rounded-lg transition-all transform hover:scale-105 shadow-lg text-white ${
              activeFiltersCount > 0
                ? 'bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700'
                : 'bg-gradient-to-r from-gray-500 to-gray-600 hover:from-gray-600 hover:to-gray-700'
            }`}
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
          {/* Desktop (XL): Ligne 1 = Recherche | Modes | Types (3ème colonne réduite) */}
          {/* Tablette (MD): Ligne 1 = Recherche (50%) | Modes empilés (50%) */}
          {/* Mobile: Colonnes séparées */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-10 gap-4">
            {/* Search */}
            <div className="md:col-span-1 xl:col-span-3">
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

            {/* Foil Mode */}
            <FoilModeFilter
              value={filters.foilMode || 'all'}
              onChange={(value) => onChange({ ...filters, foilMode: value })}
              className="md:hidden"
            />

            {/* Collection Mode */}
            <CollectionModeFilter
              value={filters.collectionMode || 'master'}
              playsetQuantity={filters.playsetQuantity || 4}
              onChange={(value) => onChange({ ...filters, collectionMode: value })}
              onPlaysetQuantityChange={(quantity) => onChange({ ...filters, playsetQuantity: quantity })}
              className="md:hidden"
            />

            {/* Modes stacked (Tablet & Desktop) */}
            <div className="hidden md:block md:col-span-1 xl:col-span-4 space-y-2">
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
            </div>

            {/* Types (Desktop only - 3ème colonne réduite avec flex-end) */}
            <CardTypesFilter
              value={filters.types ?? []}
              onChange={(types) => onChange({ ...filters, types: types.length > 0 ? types : undefined })}
              className="hidden xl:block xl:col-span-3"
            />
          </div>

          {/* Desktop (XL): Ligne 2 = Couleurs | Raretés (centré) | Coûts (flex-end, 3ème colonne réduite) */}
          {/* Tablette (MD): Ligne 2 = Couleurs (50%) | Raretés (50%) */}
          {/* Mobile: Une ligne par filtre */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-10 gap-4">
            {/* Colors */}
            <ColorsFilter
              value={filters.colors || []}
              onChange={(colors) => onChange({ ...filters, colors: colors.length > 0 ? colors : undefined })}
              className="md:col-span-1 xl:col-span-3"
            />

            {/* Rarities */}
            <RaritiesFilter
              value={filters.rarities || []}
              onChange={(rarities) => onChange({ ...filters, rarities: rarities.length > 0 ? rarities : undefined })}
              className="md:col-span-1 xl:col-span-4"
            />

            {/* Costs (Desktop only - 3ème colonne réduite avec flex-end) */}
            <InkCostsFilter
              value={filters.costs || []}
              onChange={(costs) => onChange({ ...filters, costs: costs.length > 0 ? costs : undefined })}
              className="hidden xl:block xl:col-span-3"
            />
          </div>

          {/* Tablette (MD): Ligne 3 = Coûts (60%) | Types (40% alignés à droite) */}
          <div className="hidden md:grid xl:hidden grid-cols-5 gap-4">
            {/* Costs */}
            <InkCostsFilter
              value={filters.costs || []}
              onChange={(costs) => onChange({ ...filters, costs: costs.length > 0 ? costs : undefined })}
              className="col-span-3"
            />

            {/* Types (aligned right and bottom) */}
            <CardTypesFilter
              value={filters.types ?? []}
              onChange={(types) => onChange({ ...filters, types: types.length > 0 ? types : undefined })}
              className="col-span-2 self-end"
            />
          </div>

          {/* Mobile: Coûts et Types en lignes séparées */}
          <div className="md:hidden space-y-4">
            {/* Costs */}
            <InkCostsFilter
              value={filters.costs || []}
              onChange={(costs) => onChange({ ...filters, costs: costs.length > 0 ? costs : undefined })}
            />

            {/* Types */}
            <CardTypesFilter
              value={filters.types ?? []}
              onChange={(types) => onChange({ ...filters, types: types.length > 0 ? types : undefined })}
            />
          </div>
        </div>
      )}
    </div>
  );
}

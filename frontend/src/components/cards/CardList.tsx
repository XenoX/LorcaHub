import { useState, useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { cardService } from '@/services/cardService.ts';
import type { CardFilters, Card } from '@/types/card.types.ts';
import { SortOrder } from '@/types/card.types.ts';
import { CardItem } from './CardItem';
import { CardFiltersComponent } from './CardFilters';
import { CardDetailsModal } from './CardDetailsModal';
import { FloatingProxyButton } from './FloatingProxyButton';
import { ProxyModal } from './ProxyModal';
import { useLanguage } from '@/i18n/LanguageContext';

// Helper functions to sync filters with URL
const filtersToSearchParams = (filters: CardFilters): URLSearchParams => {
  const params = new URLSearchParams();

  if (filters.query) params.set('q', filters.query);
  if (filters.colors?.length) params.set('colors', filters.colors.join(','));
  if (filters.rarities?.length) params.set('rarities', filters.rarities.join(','));
  if (filters.costs?.length) params.set('costs', filters.costs.join(','));
  if (filters.inkwell !== undefined) params.set('inkwell', filters.inkwell.toString());
  if (filters.setCodes?.length) params.set('sets', filters.setCodes.join(','));
  if (filters.types?.length) params.set('types', filters.types.join(','));
  if (filters.format) params.set('format', filters.format);
  if (filters.subtypes?.length) params.set('subtypes', filters.subtypes.join(','));
  if (filters.includeSongs !== undefined) params.set('songs', filters.includeSongs.toString());
  if (filters.searchMode) params.set('mode', filters.searchMode);
  if (filters.sortOrder && filters.sortOrder !== SortOrder.ASC) params.set('sort', filters.sortOrder);

  // Advanced numeric filters
  if (filters.strength) {
    params.set('strengthOp', filters.strength.operator);
    params.set('strengthVal', filters.strength.value.toString());
  }
  if (filters.willpower) {
    params.set('willpowerOp', filters.willpower.operator);
    params.set('willpowerVal', filters.willpower.value.toString());
  }
  if (filters.lore) {
    params.set('loreOp', filters.lore.operator);
    params.set('loreVal', filters.lore.value.toString());
  }

  return params;
};

const searchParamsToFilters = (params: URLSearchParams, language: string): CardFilters => {
  const filters: CardFilters = {
    language,
    limit: 40,
    offset: 0,
    sortOrder: (params.get('sort') as SortOrder) || SortOrder.ASC,
  };

  const query = params.get('q');
  if (query) filters.query = query;

  const colors = params.get('colors');
  if (colors) filters.colors = colors.split(',');

  const rarities = params.get('rarities');
  if (rarities) filters.rarities = rarities.split(',') as any[];

  const costs = params.get('costs');
  if (costs) filters.costs = costs.split(',').map(Number);

  const inkwell = params.get('inkwell');
  if (inkwell) filters.inkwell = inkwell === 'true';

  const sets = params.get('sets');
  if (sets) filters.setCodes = sets.split(',');

  const types = params.get('types');
  if (types) filters.types = types.split(',') as any[];

  const format = params.get('format');
  if (format) filters.format = format as any;

  const subtypes = params.get('subtypes');
  if (subtypes) filters.subtypes = subtypes.split(',');

  const songs = params.get('songs');
  if (songs) filters.includeSongs = songs === 'true';

  const mode = params.get('mode');
  if (mode) filters.searchMode = mode as 'name' | 'full';

  // Advanced numeric filters
  const strengthOp = params.get('strengthOp');
  const strengthVal = params.get('strengthVal');
  if (strengthOp && strengthVal) {
    filters.strength = { operator: strengthOp as any, value: Number(strengthVal) };
  }

  const willpowerOp = params.get('willpowerOp');
  const willpowerVal = params.get('willpowerVal');
  if (willpowerOp && willpowerVal) {
    filters.willpower = { operator: willpowerOp as any, value: Number(willpowerVal) };
  }

  const loreOp = params.get('loreOp');
  const loreVal = params.get('loreVal');
  if (loreOp && loreVal) {
    filters.lore = { operator: loreOp as any, value: Number(loreVal) };
  }

  return filters;
};

export function CardList() {
  const { language, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isInitialized, setIsInitialized] = useState(false);
  const queryClient = useQueryClient();

  const [filters, setFilters] = useState<CardFilters>({
    language,
    limit: 40,
    offset: 0,
    sortOrder: SortOrder.ASC,
  });
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [allCards, setAllCards] = useState<Card[]>([]);
  const [isProxyModalOpen, setIsProxyModalOpen] = useState(false);
  const lastLoadedOffsetRef = useRef<number>(-1);

  // Initialize filters from URL on mount
  useEffect(() => {
    const urlFilters = searchParamsToFilters(searchParams, language);
    setFilters(urlFilters);
    setIsInitialized(true);
  }, []); // Only run once on mount

  // Update filters when language changes
  useEffect(() => {
    if (isInitialized) {
      lastLoadedOffsetRef.current = -1;
      setFilters((prev) => ({ ...prev, language, offset: 0 }));
      setAllCards([]);
    }
  }, [language, isInitialized]);

  // Update URL when filters change
  useEffect(() => {
    if (isInitialized) {
      const params = filtersToSearchParams(filters);
      setSearchParams(params, { replace: true });
    }
  }, [filters, isInitialized, setSearchParams]);

  // Fetch cards avec React Query
  const { data, isLoading, error, isFetching } = useQuery({
    queryKey: ['cards', filters],
    queryFn: () => cardService.searchCards(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Accumulate cards when data changes
  useEffect(() => {
    // Don't process data while fetching
    if (isFetching) return;
    if (!data) return;

    // Handle React Query cache issue: empty cards with positive total
    if (data.cards.length === 0 && data.total > 0) {
      // Invalid cache data detected - invalidate and refetch
      queryClient.invalidateQueries({ queryKey: ['cards', filters] });
      setAllCards([]);
      lastLoadedOffsetRef.current = -1;
      return;
    }

    // Check if this is a "load more" operation
    // If the offset is different from the last loaded offset and greater than 0, it's a load more
    const isAppending = data.offset > 0 && data.offset !== lastLoadedOffsetRef.current;

    if (isAppending) {
      // Load more - append cards
      setAllCards(prev => {
        // Avoid duplicates by checking if we already have these cards
        const existingIds = new Set(prev.map(c => c.id));
        const newCards = data.cards.filter(c => !existingIds.has(c.id));
        return [...prev, ...newCards];
      });
    } else {
      // New search or filter change - replace cards
      setAllCards(data.cards);
    }

    // Update the last loaded offset only if we have cards
    if (data.cards.length > 0) {
      lastLoadedOffsetRef.current = data.offset;
    }
  }, [data, isFetching, filters, queryClient]);

  const handleFiltersChange = (newFilters: CardFilters) => {
    lastLoadedOffsetRef.current = -1;
    setFilters({ ...newFilters, limit: filters.limit, offset: 0 });
    setAllCards([]);
  };

  const handleResetFilters = () => {
    lastLoadedOffsetRef.current = -1;
    setFilters({
      language,
      limit: 40,
      offset: 0,
      sortOrder: SortOrder.ASC,
    });
  };

  const handleLoadMore = () => {
    if (data && data.offset + data.limit < data.total) {
      setFilters({
        ...filters,
        offset: data.offset + data.limit,
      });
    }
  };

  const handleLimitChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const newLimit = parseInt(event.target.value, 10);

    // Réinitialiser la liste et charger avec la nouvelle limite
    lastLoadedOffsetRef.current = -1;
    setAllCards([]);
    setFilters(prev => ({ ...prev, limit: newLimit, offset: 0 }));
  };

  const handleSortOrderToggle = () => {
    const newSortOrder = filters.sortOrder === SortOrder.ASC ? SortOrder.DESC : SortOrder.ASC;
    lastLoadedOffsetRef.current = -1;
    setFilters(prev => ({ ...prev, sortOrder: newSortOrder, offset: 0 }));
    setAllCards([]);
  };

  const handleCardClick = (card: Card) => {
    setSelectedCard(card);
  };

  const handleCloseModal = () => {
    setSelectedCard(null);
  };

  return (
    <div className="p-6 bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 min-h-screen">
      <div className="container mx-auto space-y-6">
        {/* Header */}
        <div className="text-center animate-fade-in">
          <h1 className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 mb-2 animate-pulse-subtle">
            {t.cardList.title}
          </h1>
          <p className="text-gray-300 text-lg">
            {t.cardList.subtitle}
          </p>
        </div>

        {/* Filtres */}
        <CardFiltersComponent
          filters={filters}
          onChange={handleFiltersChange}
          onReset={handleResetFilters}
        />

        {/* Résultats */}
        <div className="bg-gradient-to-br from-gray-800 via-gray-800 to-gray-700 rounded-xl p-6 shadow-2xl border border-gray-700">
          {/* Info */}
          <div className="mb-4 flex flex-col md:flex-row items-start justify-between gap-4">
            <div className="space-y-2 flex-1">
              <p className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400 font-semibold text-lg">
                {isLoading && allCards.length === 0 ? (
                  <span className="animate-pulse">{t.cardList.loading}</span>
                ) : data ? (
                  <>
                    {data.total} {data.total > 1 ? t.cardList.cardsFoundPlural : t.cardList.cardsFound}
                    {data.total > allCards.length && (
                      <span className="ml-2 text-gray-300">
                        ({t.cardList.showing} 1 {t.cardList.to} {allCards.length})
                      </span>
                    )}
                  </>
                ) : (
                  t.cardList.noResults
                )}
              </p>
              {language !== 'en' && (
                <p className="text-xs text-gray-400 italic">
                  ℹ️ {t.cardList.fallbackNotice}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
              <label htmlFor="cards-per-page" className="text-gray-400 text-sm whitespace-nowrap">
                {t.cardList.cardsPerPage} :
              </label>
              <select
                id="cards-per-page"
                value={filters.limit}
                onChange={handleLimitChange}
                className="bg-gray-700 text-white rounded px-3 py-1.5 border border-gray-600 focus:border-amber-500 focus:outline-none cursor-pointer hover:bg-gray-600 transition-colors"
              >
                <option value={40}>40</option>
                <option value={80}>80</option>
                <option value={120}>120</option>
                <option value={160}>160</option>
              </select>
              <button
                onClick={handleSortOrderToggle}
                className="bg-gray-700 text-white rounded border border-gray-600 hover:bg-gray-600 hover:border-amber-500 focus:border-amber-500 focus:outline-none cursor-pointer transition-colors px-3 py-1 text-xl"
                title={filters.sortOrder === SortOrder.ASC ? t.cardList.sortAsc : t.cardList.sortDesc}
                aria-label={filters.sortOrder === SortOrder.ASC ? t.cardList.changeSortToDesc : t.cardList.changeSortToAsc}
              >
                {filters.sortOrder === SortOrder.ASC ? '↑' : '↓'}
              </button>
            </div>
          </div>

          {/* Erreur */}
          {error && (
            <div className="p-4 bg-red-900/50 border border-red-600 rounded text-red-200 mb-4">
              {t.cardList.error}
            </div>
          )}

          {/* Grille de cartes */}
          {isLoading && allCards.length === 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-4">
              {[...Array(10)].map((_, i) => (
                <div
                  key={i}
                  className="aspect-[2/3] bg-gradient-to-br from-gray-700 via-gray-600 to-gray-700 rounded-xl animate-pulse shadow-lg"
                  style={{ animationDelay: `${i * 0.1}s` }}
                />
              ))}
            </div>
          ) : allCards.length > 0 ? (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-4">
                {allCards.map((card) => (
                  <div
                    key={card.id}
                    className="h-full"
                  >
                    <CardItem
                      card={card}
                      onClick={handleCardClick}
                    />
                  </div>
                ))}
              </div>

              {/* Bouton "Charger plus" */}
              {data && data.offset + data.limit < data.total && (
                <div className="mt-6 text-center">
                  <button
                    onClick={handleLoadMore}
                    disabled={isLoading}
                    className="px-8 py-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 disabled:from-gray-500 disabled:to-gray-600 disabled:cursor-not-allowed text-white font-bold rounded-lg shadow-lg hover:shadow-xl transform hover:scale-105 disabled:hover:scale-100 transition-all duration-200"
                  >
                    {isLoading ? '⏳ Chargement...' : `✨ ${t.cardList.loadMore}`}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-12 text-transparent bg-clip-text bg-gradient-to-r from-gray-400 to-gray-500 text-xl">
              {t.cardList.noResults}
            </div>
          )}
        </div>
      </div>

      {/* Modal de détails de carte */}
      <CardDetailsModal card={selectedCard} onClose={handleCloseModal} />

      {/* Floating proxy button */}
      <FloatingProxyButton onOpenModal={() => setIsProxyModalOpen(true)} />

      {/* Proxy modal */}
      <ProxyModal isOpen={isProxyModalOpen} onClose={() => setIsProxyModalOpen(false)} />
    </div>
  );
}

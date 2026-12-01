import { useState, useEffect, useRef, useMemo } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { cardService } from '../services/cardService';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { PopularCardItem } from '../components/popularCards/PopularCardItem';
import { CardFiltersComponent } from '../components/cards/CardFilters';
import { CardFiltersContent } from '../components/cards/CardFiltersContent';
import { CardDetailsModal } from '../components/cards/CardDetailsModal';
import { BottomSheet } from '../components/collection/BottomSheet';
import { countActiveCardFilters } from '../components/cards/MobileCardsBar';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { useIsMobileDevice } from '../hooks/useIsMobileDevice';
import { filterPopularCards } from '../utils/popularCardFilter';
import { TrendingUp, Info, Filter, RotateCcw, Search } from 'lucide-react';
import type { PopularCardFormat, CardRarity, CardFilters, Card } from '../types/card.types';
import { SortOrder } from '../types/card.types';
import { PageHeader } from '../components/common/PageHeader';
import { useCardsPerRow, IMAGE_GRID_BREAKPOINTS } from '@/hooks/useCardsPerRow';
import { CardsPerRowControl } from '@/components/cards/CardsPerRowControl';

// Helper functions to sync filters with URL
const filtersToSearchParams = (
  format: PopularCardFormat,
  cardFilters: CardFilters,
): URLSearchParams => {
  const params = new URLSearchParams();

  if (format !== 'CORE') params.set('format', format);
  if (cardFilters.colors && cardFilters.colors.length > 0) params.set('colors', cardFilters.colors.join(','));
  if (cardFilters.rarities && cardFilters.rarities.length > 0) params.set('rarities', cardFilters.rarities.join(','));
  if (cardFilters.query) params.set('query', cardFilters.query);
  if (cardFilters.costs && cardFilters.costs.length > 0) params.set('costs', cardFilters.costs.join(','));
  if (cardFilters.types && cardFilters.types.length > 0) params.set('types', cardFilters.types.join(','));
  if (cardFilters.setCodes && cardFilters.setCodes.length > 0) params.set('setCodes', cardFilters.setCodes.join(','));

  return params;
};

const searchParamsToFilters = (params: URLSearchParams): { format: PopularCardFormat; cardFilters: Partial<CardFilters> } => {
  const format = (params.get('format') as PopularCardFormat) || 'CORE';
  const colors = params.get('colors')?.split(',').filter(Boolean) || [];
  const rarities = (params.get('rarities')?.split(',').filter(Boolean) || []) as CardRarity[];
  const query = params.get('query') || undefined;
  const costs = params.get('costs')?.split(',').filter(Boolean).map(Number) || [];
  const types = params.get('types')?.split(',').filter(Boolean) || [];
  const setCodes = params.get('setCodes')?.split(',').filter(Boolean) || [];

  return {
    format,
    cardFilters: {
      colors: colors.length > 0 ? colors : undefined,
      rarities: rarities.length > 0 ? rarities : undefined,
      query,
      costs: costs.length > 0 ? costs : undefined,
      types: types.length > 0 ? types as CardFilters['types'] : undefined,
      setCodes: setCodes.length > 0 ? setCodes : undefined,
    },
  };
};

export function PopularCardsPage() {
  // Number of cards per row, adjustable by the user (shared with /cards)
  const cardsPerRow = useCardsPerRow({ storageKey: 'cards', breakpoints: IMAGE_GRID_BREAKPOINTS });
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isInitialized, setIsInitialized] = useState(false);
  const isMobile = useIsMobileDevice();

  // Filter state
  const [format, setFormat] = useState<PopularCardFormat>('CORE');
  const [cardFilters, setCardFilters] = useState<CardFilters>({
    sortBy: 'set',
    sortOrder: SortOrder.DESC,
  });
  const [missingOnly, setMissingOnly] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);

  // Sync filters from URL (on mount and when URL changes externally)
  useEffect(() => {
    const urlFilters = searchParamsToFilters(searchParams);
    setFormat(urlFilters.format);
    setCardFilters(prev => ({
      ...prev,
      ...urlFilters.cardFilters,
    }));
    if (!isInitialized) {
      setIsInitialized(true);
    }
  }, [searchParams]);

  // Update URL when filters change
  useEffect(() => {
    if (isInitialized) {
      const newParams = filtersToSearchParams(format, cardFilters);
      const currentParams = new URLSearchParams(window.location.search);
      if (newParams.toString() !== currentParams.toString()) {
        setSearchParams(newParams, { replace: true });
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [format, cardFilters.colors?.join(','), cardFilters.rarities?.join(','), cardFilters.query,
      cardFilters.costs?.join(','), cardFilters.types?.join(','), cardFilters.setCodes?.join(','),
      isInitialized, setSearchParams]);

  // Ref for infinite scroll observer
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Extract colors and rarities for server-side query
  const queryParams = {
    format,
    colors: cardFilters.colors && cardFilters.colors.length > 0 ? cardFilters.colors : undefined,
    rarities: cardFilters.rarities && cardFilters.rarities.length > 0 ? cardFilters.rarities : undefined,
    language,
    limit: 50,
  };

  // Fetch popular cards with pagination
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
  } = useInfiniteQuery({
    queryKey: ['popularCards', queryParams, user?.id],
    queryFn: ({ pageParam = 0 }) => {
      const filters = { ...queryParams, offset: pageParam };
      // Use authenticated endpoint if user is logged in
      if (user) {
        return cardService.getPopularCardsWithCollection(filters);
      }
      return cardService.getPopularCards(filters);
    },
    getNextPageParam: (lastPage, allPages) => {
      const totalFetched = allPages.reduce((acc, page) => acc + page.cards.length, 0);
      if (totalFetched >= lastPage.total) return undefined;
      return totalFetched;
    },
    initialPageParam: 0,
  });

  // Flatten all pages into a single array
  const allCards = data?.pages.flatMap(page => page.cards) ?? [];
  const total = data?.pages[0]?.total ?? 0;

  // Apply client-side filters (query, costs, types, etc.) that aren't handled by the server
  const clientFilteredCards = useMemo(() => {
    // Build a CardFilters with only non-server fields for client-side filtering
    const clientFilters: CardFilters = {
      query: cardFilters.query,
      costs: cardFilters.costs,
      types: cardFilters.types,
      setCodes: cardFilters.setCodes,
      format: cardFilters.format,
      // colors and rarities are already handled server-side, don't double-filter
    };
    const hasClientFilters = clientFilters.query || (clientFilters.costs && clientFilters.costs.length > 0) ||
      (clientFilters.types && clientFilters.types.length > 0) || (clientFilters.setCodes && clientFilters.setCodes.length > 0) ||
      clientFilters.format;

    if (!hasClientFilters) return allCards;
    return filterPopularCards(allCards, clientFilters, language);
  }, [allCards, cardFilters.query, cardFilters.costs, cardFilters.types, cardFilters.setCodes, cardFilters.format, language]);

  // Apply "missing only" filter
  const hasCollectionInfo = (card: typeof allCards[0]): card is typeof allCards[0] & { owned: number; foilOwned: number } => {
    return 'owned' in card;
  };

  const filteredCards = missingOnly
    ? clientFilteredCards.filter(card => {
        if (!hasCollectionInfo(card)) return false;
        const totalOwned = card.owned + card.foilOwned;
        return totalOwned < 4;
      })
    : clientFilteredCards;

  const hasClientSideFilters = cardFilters.query || (cardFilters.costs && cardFilters.costs.length > 0) ||
    (cardFilters.types && cardFilters.types.length > 0) || missingOnly;
  const displayedTotal = hasClientSideFilters ? filteredCards.length : total;

  // Infinite scroll observer
  useEffect(() => {
    if (!loadMoreRef.current || !hasNextPage || isFetchingNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(loadMoreRef.current);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <SEO
        title={t.popularCards.seoTitle}
        description={t.popularCards.seoDescription}
        path="/popular-cards"
      />
      <Header />

      <main className={`flex-1 min-h-screen container mx-auto py-8 ${isMobile ? 'pb-24' : ''}`}>
        {/* Title */}
        <PageHeader
          className={isMobile ? 'hidden' : ''}
          icon={TrendingUp}
          title={t.popularCards.title}
          subtitle={
            <>
              {t.popularCards.subtitle}
              {!isLoading && displayedTotal > 0 && (
                <span className="text-gray-500">
                  {' · '}
                  {displayedTotal === 1
                    ? t.popularCards.cardCountSingular
                    : t.popularCards.cardCount.replace('{count}', displayedTotal.toString())}
                </span>
              )}
            </>
          }
        >
          {/* Legend */}
          <div className="flex flex-col gap-1 text-sm text-gray-500">
            <div className="flex items-center gap-2">
              <Info size={14} className="flex-shrink-0" />
              <span>{t.popularCards.percentageLegend}</span>
            </div>
            <span className="text-gray-600">{t.popularCards.recencyNote}</span>
          </div>
        </PageHeader>

        {/* Format Tabs + cards per row */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
          <div className="inline-flex rounded-lg bg-gray-800 p-1">
            {(['CORE', 'INFINITY', 'ALL'] as PopularCardFormat[]).map((f) => (
              <button
                key={f}
                onClick={() => setFormat(f)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  format === f
                    ? 'bg-indigo-600 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700'
                }`}
              >
                {f === 'CORE' && t.popularCards.formatCore}
                {f === 'INFINITY' && t.popularCards.formatInfinity}
                {f === 'ALL' && t.popularCards.formatAll}
              </button>
            ))}
          </div>
          <CardsPerRowControl cardsPerRow={cardsPerRow} />
        </div>

        {/* Card Filters + Missing Only button - Desktop only */}
        {!isMobile && (
          <div className="mb-6">
            <div className="flex gap-2 items-start">
              <div className="flex-1">
                <CardFiltersComponent
                  filters={cardFilters}
                  onChange={setCardFilters}
                  hideFormat
                  hideInkwell
                  hideStats
                />
              </div>
              {/* Missing Only toggle - only if logged in */}
              {user && (
                <button
                  onClick={() => setMissingOnly(!missingOnly)}
                  className={`flex items-center gap-1.5 px-3 h-[42px] rounded-lg text-sm font-medium transition-all flex-shrink-0 ${
                    missingOnly
                      ? 'bg-orange-600 border border-orange-500 text-white'
                      : 'bg-gray-800 border border-gray-700 text-gray-300 hover:border-gray-600 hover:text-white'
                  }`}
                  title={t.popularCards.filterMissingOnly}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                  <span>{t.popularCards.filterMissingOnly}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Loading state */}
        {isLoading && (
          <div className="flex justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        )}

        {/* Cards Grid */}
        {!isLoading && filteredCards.length > 0 && (
          <div ref={cardsPerRow.ref} className="grid gap-4" style={cardsPerRow.gridStyle}>
            {filteredCards.map((card, index) => (
              <PopularCardItem
                key={card.cardId}
                card={card}
                priority={index < 6}
                showCollection={!!user}
                onClick={(cardId) => setSelectedCard({ id: cardId } as Card)}
              />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && filteredCards.length === 0 && (
          <div className="text-center py-12">
            <TrendingUp size={48} className="mx-auto mb-4 text-gray-600" />
            <p className="text-gray-400 text-lg">{t.popularCards.noCards}</p>
            <p className="text-gray-500 text-sm mt-2">{t.popularCards.tryDifferentFilters}</p>
          </div>
        )}

        {/* Load more trigger */}
        <div ref={loadMoreRef} className="h-10 flex items-center justify-center">
          {isFetchingNextPage && <LoadingSpinner size="sm" />}
        </div>
      </main>

      <Footer />

      {/* Card Details Modal */}
      <CardDetailsModal
        card={selectedCard}
        onClose={() => setSelectedCard(null)}
      />

      {/* Mobile bottom bar and filter sheet */}
      {isMobile && (
        <>
          <div className="fixed bottom-0 left-0 right-0 z-40 bg-gray-900/95 backdrop-blur border-t border-gray-700 px-3 py-3" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0.75rem))' }}>
            <div className="flex gap-2 items-center">
              {/* Search input */}
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  type="text"
                  value={cardFilters.query || ''}
                  onChange={(e) => setCardFilters({ ...cardFilters, query: e.target.value || undefined })}
                  placeholder={t.filters?.search?.placeholder || 'Search...'}
                  className="w-full pl-9 pr-3 py-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm placeholder-gray-500 focus:outline-none focus:border-purple-500"
                />
              </div>

              {/* Reset button - only show when there are active filters */}
              {(countActiveCardFilters(cardFilters) > 0 || cardFilters.query || missingOnly) && (
                <button
                  onClick={() => {
                    setCardFilters({ sortBy: 'set', sortOrder: SortOrder.DESC });
                    setMissingOnly(false);
                  }}
                  className="flex items-center justify-center px-3 py-2.5 rounded-lg transition shrink-0 bg-transparent border border-orange-500 text-orange-500 hover:bg-orange-500/10"
                  title={t.filters?.reset || 'Reset'}
                >
                  <RotateCcw className="w-5 h-5" />
                </button>
              )}

              {/* Missing Only toggle - only if logged in */}
              {user && (
                <button
                  onClick={() => setMissingOnly(!missingOnly)}
                  className={`flex items-center justify-center px-3 py-2.5 rounded-lg transition shrink-0 ${
                    missingOnly
                      ? 'bg-orange-600 text-white'
                      : 'bg-gray-800 border border-gray-700 text-gray-300 hover:text-white hover:border-gray-600'
                  }`}
                  title={t.popularCards.filterMissingOnly}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </button>
              )}

              {/* Filter button */}
              <button
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                className={`relative flex items-center justify-center px-3 py-2.5 rounded-lg transition shrink-0 ${
                  isFilterOpen
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-800 border border-gray-700 text-gray-300 hover:text-white hover:border-gray-600'
                }`}
              >
                <Filter className="w-5 h-5" />
                {countActiveCardFilters(cardFilters) > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-amber-500 text-white text-[10px] min-w-5 h-5 px-1 rounded-full flex items-center justify-center font-bold">
                    {countActiveCardFilters(cardFilters)}
                  </span>
                )}
              </button>
            </div>
          </div>

          <BottomSheet
            isOpen={isFilterOpen}
            onClose={() => setIsFilterOpen(false)}
            title={t.collection?.filters || 'Filtres'}
            contentClassName="pb-24"
          >
            <CardFiltersContent
              filters={cardFilters}
              onChange={setCardFilters}
              hideFormat
              hideInkwell
              hideStats
            />
          </BottomSheet>
        </>
      )}
    </div>
  );
}

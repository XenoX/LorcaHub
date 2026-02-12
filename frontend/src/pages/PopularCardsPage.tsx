import { useState, useEffect, useRef } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { cardService } from '../services/cardService';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { PopularCardItem } from '../components/popularCards/PopularCardItem';
import { PopularCardsFilters } from '../components/popularCards/PopularCardsFilters';
import { PopularCardsFiltersContent } from '../components/popularCards/PopularCardsFiltersContent';
import { MobilePopularCardsBar } from '../components/popularCards/MobilePopularCardsBar';
import { BottomSheet } from '../components/collection/BottomSheet';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { useIsMobileDevice } from '../hooks/useIsMobileDevice';
import { TrendingUp, Info } from 'lucide-react';
import type { PopularCardFormat, CardRarity } from '../types/card.types';

// Helper functions to sync filters with URL
const filtersToSearchParams = (
  format: PopularCardFormat,
  colors: string[],
  rarities: CardRarity[]
): URLSearchParams => {
  const params = new URLSearchParams();

  if (format !== 'CORE') params.set('format', format);
  if (colors.length > 0) params.set('colors', colors.join(','));
  if (rarities.length > 0) params.set('rarities', rarities.join(','));

  return params;
};

const searchParamsToFilters = (params: URLSearchParams) => {
  const format = (params.get('format') as PopularCardFormat) || 'CORE';
  const colors = params.get('colors')?.split(',').filter(Boolean) || [];
  const rarities = (params.get('rarities')?.split(',').filter(Boolean) || []) as CardRarity[];

  return { format, colors, rarities };
};

export function PopularCardsPage() {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isInitialized, setIsInitialized] = useState(false);
  const isMobile = useIsMobileDevice();
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // Filter state
  const [format, setFormat] = useState<PopularCardFormat>('CORE');
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedRarities, setSelectedRarities] = useState<CardRarity[]>([]);
  const [missingOnly, setMissingOnly] = useState(false);

  // Sync filters from URL (on mount and when URL changes externally)
  useEffect(() => {
    const urlFilters = searchParamsToFilters(searchParams);
    setFormat(urlFilters.format);
    setSelectedColors(urlFilters.colors);
    setSelectedRarities(urlFilters.rarities);
    if (!isInitialized) {
      setIsInitialized(true);
    }
  }, [searchParams]);

  // Update URL when filters change
  useEffect(() => {
    if (isInitialized) {
      const newParams = filtersToSearchParams(format, selectedColors, selectedRarities);
      const currentParams = new URLSearchParams(window.location.search);
      if (newParams.toString() !== currentParams.toString()) {
        setSearchParams(newParams, { replace: true });
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [format, selectedColors, selectedRarities, isInitialized, setSearchParams]);

  // Ref for infinite scroll observer
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Query parameters
  const queryParams = {
    format,
    colors: selectedColors.length > 0 ? selectedColors : undefined,
    rarities: selectedRarities.length > 0 ? selectedRarities : undefined,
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

  // Reset all filters
  const handleResetFilters = () => {
    setSelectedColors([]);
    setSelectedRarities([]);
    setMissingOnly(false);
  };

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

  const hasActiveFilters = selectedColors.length > 0 || selectedRarities.length > 0 || missingOnly;

  // Count active filters for mobile badge
  const activeFiltersCount = selectedColors.length + selectedRarities.length + (missingOnly ? 1 : 0);

  // Filter cards client-side for "missing only" filter
  // Type guard to check if card has collection info
  const hasCollectionInfo = (card: typeof allCards[0]): card is typeof allCards[0] & { owned: number; foilOwned: number } => {
    return 'owned' in card;
  };

  const filteredCards = missingOnly
    ? allCards.filter(card => {
        if (!hasCollectionInfo(card)) return false;
        const totalOwned = card.owned + card.foilOwned;
        return totalOwned < 4;
      })
    : allCards;

  const displayedTotal = missingOnly ? filteredCards.length : total;

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <SEO
        title={t.popularCards.seoTitle}
        description={t.popularCards.seoDescription}
        path="/popular-cards"
      />
      <Header />

      <main className={`flex-1 container mx-auto py-8 ${isMobile ? 'pb-24' : ''}`}>
        {/* Title */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-2">
            <TrendingUp className="text-indigo-400" size={32} />
            <h1 className="text-3xl font-bold text-white">{t.popularCards.title}</h1>
          </div>
          <p className="text-gray-400">
            {t.popularCards.subtitle}
            {!isLoading && displayedTotal > 0 && (
              <span className="text-gray-500">
                {' · '}
                {displayedTotal === 1
                  ? t.popularCards.cardCountSingular
                  : t.popularCards.cardCount.replace('{count}', displayedTotal.toString())}
              </span>
            )}
          </p>
          {/* Legend */}
          <div className="flex flex-col items-center gap-1 mt-3 text-sm text-gray-500">
            <div className="flex items-center gap-2">
              <Info size={14} className="flex-shrink-0" />
              <span>{t.popularCards.percentageLegend}</span>
            </div>
            <span className="text-gray-600">{t.popularCards.recencyNote}</span>
          </div>
        </div>

        {/* Format Tabs - Desktop only */}
        {!isMobile && (
          <div className="flex justify-center mb-6">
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
          </div>
        )}

        {/* Filters - Desktop only */}
        {!isMobile && (
          <PopularCardsFilters
            selectedColors={selectedColors}
            selectedRarities={selectedRarities}
            missingOnly={missingOnly}
            showMissingFilter={!!user}
            onColorsChange={setSelectedColors}
            onRaritiesChange={setSelectedRarities}
            onMissingOnlyChange={setMissingOnly}
            onReset={handleResetFilters}
            hasActiveFilters={hasActiveFilters}
          />
        )}

        {/* Loading state */}
        {isLoading && (
          <div className="flex justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        )}

        {/* Cards Grid */}
        {!isLoading && filteredCards.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8 min-[2560px]:grid-cols-9 gap-4">
            {filteredCards.map((card) => (
              <PopularCardItem
                key={card.cardId}
                card={card}
                showCollection={!!user}
              />
            ))}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && filteredCards.length === 0 && (
          <div className="text-center py-12">
            <TrendingUp size={48} className="mx-auto mb-4 text-gray-600" />
            <p className="text-gray-400 text-lg">{t.popularCards.noCards}</p>
            {hasActiveFilters && (
              <p className="text-gray-500 text-sm mt-2">{t.popularCards.tryDifferentFilters}</p>
            )}
          </div>
        )}

        {/* Load more trigger */}
        <div ref={loadMoreRef} className="h-10 flex items-center justify-center">
          {isFetchingNextPage && <LoadingSpinner size="sm" />}
        </div>
      </main>

      {/* Mobile bottom bar and filter sheet */}
      {isMobile && (
        <>
          <MobilePopularCardsBar
            format={format}
            onFormatChange={setFormat}
            activeFiltersCount={activeFiltersCount}
            onFilterClick={() => setIsFilterOpen((prev) => !prev)}
          />
          <BottomSheet
            isOpen={isFilterOpen}
            onClose={() => setIsFilterOpen(false)}
            title={t.collection?.filters || 'Filtres'}
            contentClassName="pb-8"
          >
            <PopularCardsFiltersContent
              selectedColors={selectedColors}
              selectedRarities={selectedRarities}
              missingOnly={missingOnly}
              showMissingFilter={!!user}
              onColorsChange={setSelectedColors}
              onRaritiesChange={setSelectedRarities}
              onMissingOnlyChange={setMissingOnly}
              onReset={handleResetFilters}
              hasActiveFilters={hasActiveFilters}
            />
          </BottomSheet>
        </>
      )}

      <Footer />

      {/* Spacer for fixed bottom bar on mobile */}
      {isMobile && <div className="h-16" />}
    </div>
  );
}

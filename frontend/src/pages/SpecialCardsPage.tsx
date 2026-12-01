import { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { List, LayoutGrid } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { ChapterCardItem } from '@/components/collection/ChapterCardItem';
import { ChapterCardImageItem } from '@/components/collection/ChapterCardImageItem';
import { CardFiltersComponent } from '@/components/cards/CardFilters';
import { CardDetailsModal } from '@/components/cards/CardDetailsModal';
import { ExportCollectionModal } from '@/components/collection/ExportCollectionModal';
import { CollectionModeFilter } from '@/components/collection/filters/CollectionModeFilter';
import { ShowModeFilter } from '@/components/collection/filters/ShowModeFilter';
import { collectionService } from '@/services/collectionService';
import { useLanguage } from '@/i18n/LanguageContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { useListFilters } from '@/hooks/useListFilters';
import { filterAndSortCollectionCards } from '@/utils/collectionCardFilter';
import { useCollectionOwner, useRedirectIfCollectionNotPublic } from '@/hooks/useCollectionOwner';
import { PublicCollectionBadge } from '@/components/collection/PublicCollectionBadge';
import type { Card } from '@/types/card.types';
import { SortOrder, type CardFilters, type CardRarity, type CardSortBy, type ComparisonOperator } from '@/types/card.types';
import type { CollectionFilters, CollectionMode, ShowMode } from '@/types/collection.types';
import { useCardsPerRow, IMAGE_GRID_BREAKPOINTS } from '@/hooks/useCardsPerRow';
import { CardsPerRowControl } from '@/components/cards/CardsPerRowControl';

type ViewMode = 'list' | 'image';

const COLLECTION_FILTERS_KEY = 'collectionFilters';

interface SpecialCollectionFilters {
  collectionMode: CollectionMode;
  playsetQuantity: number;
  showMode: ShowMode;
}

const DEFAULT_SPECIAL_COLLECTION: SpecialCollectionFilters = {
  collectionMode: 'master',
  playsetQuantity: 4,
  showMode: 'all',
};

function loadSpecialCollectionFilters(): SpecialCollectionFilters {
  try {
    const stored = localStorage.getItem(COLLECTION_FILTERS_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return {
        collectionMode: parsed.collectionMode || DEFAULT_SPECIAL_COLLECTION.collectionMode,
        playsetQuantity: parsed.playsetQuantity || DEFAULT_SPECIAL_COLLECTION.playsetQuantity,
        showMode: parsed.showMode || DEFAULT_SPECIAL_COLLECTION.showMode,
      };
    }
  } catch {
    // ignore
  }
  return DEFAULT_SPECIAL_COLLECTION;
}

function loadCardFilters(): Partial<CardFilters> {
  try {
    const stored = localStorage.getItem(COLLECTION_FILTERS_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      const result: Partial<CardFilters> = {};
      if (parsed.sortBy) result.sortBy = parsed.sortBy;
      if (parsed.sortOrder) result.sortOrder = parsed.sortOrder;
      if (parsed.colors?.length) result.colors = parsed.colors;
      if (parsed.rarities?.length) result.rarities = parsed.rarities;
      if (parsed.costs?.length) result.costs = parsed.costs;
      if (parsed.types?.length) result.types = parsed.types;
      if (parsed.inkwell !== undefined && parsed.inkwell !== null) result.inkwell = parsed.inkwell;
      if (parsed.strength) result.strength = parsed.strength;
      if (parsed.willpower) result.willpower = parsed.willpower;
      if (parsed.lore) result.lore = parsed.lore;
      if (parsed.query) result.query = parsed.query;
      if (parsed.keyword) result.keyword = parsed.keyword;
      if (parsed.subtypes?.length) result.subtypes = parsed.subtypes;
      if (parsed.licenses?.length) result.licenses = parsed.licenses;
      if (parsed.searchMode) result.searchMode = parsed.searchMode;
      return result;
    }
  } catch {
    // ignore
  }
  return {};
}

const filtersToSearchParams = (
  cardFilters: CardFilters,
  collectionSpecific: SpecialCollectionFilters,
): URLSearchParams => {
  const params = new URLSearchParams();
  if (cardFilters.colors && cardFilters.colors.length > 0) params.set('colors', cardFilters.colors.join(','));
  if (cardFilters.rarities && cardFilters.rarities.length > 0) params.set('rarities', cardFilters.rarities.join(','));
  if (cardFilters.query) params.set('query', cardFilters.query);
  if (cardFilters.costs && cardFilters.costs.length > 0) params.set('costs', cardFilters.costs.join(','));
  if (cardFilters.types && cardFilters.types.length > 0) params.set('types', cardFilters.types.join(','));
  if (cardFilters.inkwell !== undefined) params.set('inkwell', String(cardFilters.inkwell));
  if (cardFilters.strength) params.set('strength', `${cardFilters.strength.operator}:${cardFilters.strength.value}`);
  if (cardFilters.willpower) params.set('willpower', `${cardFilters.willpower.operator}:${cardFilters.willpower.value}`);
  if (cardFilters.lore) params.set('lore', `${cardFilters.lore.operator}:${cardFilters.lore.value}`);
  if (collectionSpecific.collectionMode !== 'master') params.set('collectionMode', collectionSpecific.collectionMode);
  if (collectionSpecific.collectionMode === 'play' && collectionSpecific.playsetQuantity !== 4) params.set('playsetQuantity', String(collectionSpecific.playsetQuantity));
  if (collectionSpecific.showMode !== 'all') params.set('showMode', collectionSpecific.showMode);
  if (cardFilters.sortBy && cardFilters.sortBy !== 'set') params.set('sortBy', cardFilters.sortBy);
  if (cardFilters.sortOrder && cardFilters.sortOrder !== SortOrder.ASC) params.set('sortOrder', cardFilters.sortOrder);
  return params;
};

const searchParamsToFilters = (params: URLSearchParams): {
  cardFilters: Partial<CardFilters>;
  collectionSpecific: Partial<SpecialCollectionFilters>;
} => {
  const colors = params.get('colors')?.split(',').filter(Boolean) || [];
  const rarities = (params.get('rarities')?.split(',').filter(Boolean) || []) as CardRarity[];
  const query = params.get('query') || undefined;
  const costs = params.get('costs')?.split(',').filter(Boolean).map(Number) || [];
  const types = params.get('types')?.split(',').filter(Boolean) || [];
  const inkwell = params.get('inkwell');
  const parseNumeric = (raw: string | null) => {
    if (!raw) return undefined;
    const [op, val] = raw.split(':');
    if (!op || val === undefined) return undefined;
    return { operator: op as ComparisonOperator, value: Number(val) };
  };
  const strength = parseNumeric(params.get('strength'));
  const willpower = parseNumeric(params.get('willpower'));
  const lore = parseNumeric(params.get('lore'));
  const sortBy = params.get('sortBy') as CardSortBy | null;
  const sortOrder = params.get('sortOrder') as SortOrder | null;

  const collectionSpecific: Partial<SpecialCollectionFilters> = {};
  if (params.has('collectionMode')) collectionSpecific.collectionMode = params.get('collectionMode') as CollectionMode;
  if (params.has('playsetQuantity')) collectionSpecific.playsetQuantity = Number(params.get('playsetQuantity'));
  if (params.has('showMode')) collectionSpecific.showMode = params.get('showMode') as ShowMode;

  return {
    cardFilters: {
      colors: colors.length > 0 ? colors : undefined,
      rarities: rarities.length > 0 ? rarities : undefined,
      query,
      costs: costs.length > 0 ? costs : undefined,
      types: types.length > 0 ? types as CardFilters['types'] : undefined,
      ...(inkwell !== null ? { inkwell: inkwell === 'true' } : {}),
      ...(strength ? { strength } : {}),
      ...(willpower ? { willpower } : {}),
      ...(lore ? { lore } : {}),
      ...(sortBy ? { sortBy } : {}),
      ...(sortOrder ? { sortOrder } : {}),
    },
    collectionSpecific,
  };
};

export function SpecialCardsPage() {
  // Number of cards per row in image view, adjustable by the user (shared by collection pages)
  const cardsPerRow = useCardsPerRow({ storageKey: 'collection', breakpoints: IMAGE_GRID_BREAKPOINTS });
  // Same page for my collection and for someone else's public collection (read-only)
  const { userId: publicUserId, isPublic, basePath, profile } = useCollectionOwner();
  const navigate = useNavigate();
  const { t, cardLanguage } = useLanguage();
  const { formatPrice } = useCurrency();
  const [searchParams, setSearchParams] = useSearchParams();
  const { filters: cardFilters, setFilters: setCardFilters, displayOptions } = useListFilters({ hiddenSortOptions: ['popularity'], defaultSortOrder: SortOrder.ASC });
  const [collectionFiltersState, setCollectionFiltersState] = useState<SpecialCollectionFilters>(loadSpecialCollectionFilters);
  const [isInitialized, setIsInitialized] = useState(false);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    const saved = localStorage.getItem('specialViewMode');
    return (saved === 'list' || saved === 'image') ? saved : 'list';
  });

  // Persist collection-specific filters to localStorage
  useEffect(() => {
    try {
      // Merge with existing localStorage data to not overwrite chapter-specific fields
      const existing = JSON.parse(localStorage.getItem(COLLECTION_FILTERS_KEY) || '{}');
      localStorage.setItem(COLLECTION_FILTERS_KEY, JSON.stringify({
        ...existing,
        collectionMode: collectionFiltersState.collectionMode,
        playsetQuantity: collectionFiltersState.playsetQuantity,
        showMode: collectionFiltersState.showMode,
      }));
    } catch {
      // ignore
    }
  }, [collectionFiltersState]);

  // Persist card filters to localStorage
  useEffect(() => {
    if (!isInitialized) return;
    try {
      const existing = JSON.parse(localStorage.getItem(COLLECTION_FILTERS_KEY) || '{}');
      localStorage.setItem(COLLECTION_FILTERS_KEY, JSON.stringify({
        ...existing,
        sortBy: cardFilters.sortBy,
        sortOrder: cardFilters.sortOrder,
        colors: cardFilters.colors,
        rarities: cardFilters.rarities,
        costs: cardFilters.costs,
        types: cardFilters.types,
        inkwell: cardFilters.inkwell,
        strength: cardFilters.strength,
        willpower: cardFilters.willpower,
        lore: cardFilters.lore,
        query: cardFilters.query,
        keyword: cardFilters.keyword,
        subtypes: cardFilters.subtypes,
        licenses: cardFilters.licenses,
        searchMode: cardFilters.searchMode,
      }));
    } catch {
      // ignore
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isInitialized, cardFilters.sortBy, cardFilters.sortOrder, cardFilters.colors?.join(','),
      cardFilters.rarities?.join(','), cardFilters.costs?.join(','), cardFilters.types?.join(','),
      cardFilters.inkwell, cardFilters.strength?.operator, cardFilters.strength?.value,
      cardFilters.willpower?.operator, cardFilters.willpower?.value,
      cardFilters.lore?.operator, cardFilters.lore?.value,
      cardFilters.query, cardFilters.keyword, cardFilters.subtypes?.join(','),
      cardFilters.licenses?.join(','), cardFilters.searchMode]);

  // Sync filters from URL (on mount)
  useEffect(() => {
    const urlFilters = searchParamsToFilters(searchParams);

    // If URL has card filter params, use them; otherwise fallback to localStorage
    const hasUrlCardFilters = ['colors', 'rarities', 'costs', 'types', 'inkwell', 'strength', 'willpower', 'lore', 'sortBy', 'sortOrder', 'query'].some(key => searchParams.has(key));
    if (hasUrlCardFilters) {
      setCardFilters(prev => ({ ...prev, ...urlFilters.cardFilters }));
    } else {
      const savedCardFilters = loadCardFilters();
      setCardFilters(prev => ({ ...prev, ...urlFilters.cardFilters, ...savedCardFilters }));
    }

    if (Object.keys(urlFilters.collectionSpecific).length > 0) {
      setCollectionFiltersState(prev => ({ ...prev, ...urlFilters.collectionSpecific }));
    }
    if (!isInitialized) {
      setIsInitialized(true);
    }
  }, [searchParams]);

  // Update URL when filters change
  useEffect(() => {
    if (isInitialized) {
      const newParams = filtersToSearchParams(cardFilters, collectionFiltersState);
      const currentParams = new URLSearchParams(window.location.search);
      if (newParams.toString() !== currentParams.toString()) {
        setSearchParams(newParams, { replace: true });
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardFilters.colors?.join(','), cardFilters.rarities?.join(','), cardFilters.query,
      cardFilters.costs?.join(','), cardFilters.types?.join(','), cardFilters.inkwell,
      cardFilters.strength?.operator, cardFilters.strength?.value,
      cardFilters.willpower?.operator, cardFilters.willpower?.value,
      cardFilters.lore?.operator, cardFilters.lore?.value,
      cardFilters.sortBy, cardFilters.sortOrder,
      collectionFiltersState.collectionMode, collectionFiltersState.playsetQuantity,
      collectionFiltersState.showMode,
      isInitialized, setSearchParams]);

  const updateCollectionFilter = <K extends keyof SpecialCollectionFilters>(key: K, value: SpecialCollectionFilters[K]) => {
    setCollectionFiltersState(prev => ({ ...prev, [key]: value }));
  };

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    localStorage.setItem('specialViewMode', mode);
  };

  // Load all special cards
  const { data: sections, isLoading, isError, error, refetch } = useQuery({
    queryKey: isPublic ? ['publicSpecialCards', publicUserId, cardLanguage] : ['specialCards', cardLanguage],
    queryFn: () => isPublic
      ? collectionService.getPublicSpecialCards(publicUserId!, cardLanguage)
      : collectionService.getSpecialCards(cardLanguage),
    retry: isPublic ? false : undefined,
  });
  const isNotPublic = useRedirectIfCollectionNotPublic(isPublic, error);

  // Flatten all cards from all sections
  const allCards = useMemo(() => {
    if (!sections) return [];
    return sections.flatMap(section => section.cards);
  }, [sections]);

  // Step 1: Apply card-level filters via unified filter utility
  const cardFilteredCards = useMemo(() => {
    if (!allCards.length) return [];
    return filterAndSortCollectionCards(allCards, cardFilters, cardLanguage);
  }, [allCards, cardFilters, cardLanguage]);

  // Step 2: Apply collection-level filters (showMode, collectionMode)
  const filteredCards = useMemo(() => {
    return cardFilteredCards.filter((cardInfo) => {
      const { foilQuantity } = cardInfo;
      const { collectionMode, playsetQuantity, showMode } = collectionFiltersState;

      // Special cards only have foil versions
      const ownedQuantity = foilQuantity;

      if (showMode === 'all') return true;

      const requiredQuantity = collectionMode === 'master' ? 1 : playsetQuantity;

      if (showMode === 'owned') {
        return ownedQuantity >= requiredQuantity;
      } else {
        return ownedQuantity < requiredQuantity;
      }
    });
  }, [cardFilteredCards, collectionFiltersState]);

  // Group filtered cards by section
  const filteredSections = useMemo(() => {
    if (!sections) return [];

    return sections
      .map(section => ({
        section: section.section,
        cards: filteredCards.filter(cardInfo => {
          return section.cards.some(c => c.card.id === cardInfo.card.id);
        }),
      }))
      .filter(section => section.cards.length > 0);
  }, [sections, filteredCards]);

  const handleCardClick = (card: Card) => {
    setSelectedCard(card);
  };

  const handleCloseModal = () => {
    setSelectedCard(null);
  };

  // Calculate collection percentage
  const ownedCards = allCards?.filter(cardInfo => cardInfo.foilQuantity > 0).length || 0;
  const totalCards = allCards?.length || 0;
  const percentage = totalCards > 0 ? Math.round((ownedCards / totalCards) * 100) : 0;

  // Helper to get card prices with fallback (trendFoil -> lowFoil)
  const getCardFoilPrice = (card: Card): number | null => {
    const prices = card.cardMarketPrices?.find(p => p.language === cardLanguage)
      || card.cardMarketPrices?.[0];

    const trendFoil = prices?.trendFoil ?? null;
    const lowFoil = prices?.lowFoil ?? null;

    if (trendFoil !== null && Number(trendFoil) > 0) return Number(trendFoil);
    if (lowFoil !== null) return Number(lowFoil);
    return null;
  };

  // Calculate total price of owned special cards (foil only)
  const calcOwnedFoilPrice = (cards: typeof allCards) => {
    if (!cards) return 0;
    return cards.reduce((sum, cardInfo) => {
      if (cardInfo.foilQuantity <= 0) return sum;
      const price = getCardFoilPrice(cardInfo.card);
      if (price === null) return sum;
      return sum + (price * cardInfo.foilQuantity);
    }, 0);
  };

  const totalPrice = useMemo(() => calcOwnedFoilPrice(allCards), [allCards, cardLanguage]);
  const filteredPrice = useMemo(() => calcOwnedFoilPrice(filteredCards), [filteredCards, cardLanguage]);

  // Convert to collection filters for export
  const exportFilters: CollectionFilters = {
    foilMode: 'foil', // Special cards are always foil
    collectionMode: collectionFiltersState.collectionMode,
    playsetQuantity: collectionFiltersState.playsetQuantity,
    showMode: collectionFiltersState.showMode,
    query: cardFilters.query,
    colors: cardFilters.colors,
    rarities: cardFilters.rarities,
    types: cardFilters.types,
    costs: cardFilters.costs,
  };

  // Format section name for display
  const formatSectionName = (section: string) => {
    if (section === 'OTHER') {
      return t.collection?.otherCards || 'Autres';
    }
    return section.toUpperCase();
  };

  return (
    <div className="min-h-screen page-bg flex flex-col">
      <Header />

      <div className="container mx-auto py-8">
        {/* Back button and title */}
        <div className="mb-8">
          {isPublic && publicUserId && <PublicCollectionBadge userId={publicUserId} profile={profile} />}
          <button
            onClick={() => navigate(basePath)}
            className="mb-4 flex items-center gap-2 text-gray-400 hover:text-white transition"
          >
            <span className="text-xl">←</span>
            <span>{t.collection?.backToCollection || 'Retour à la collection'}</span>
          </button>

          <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4 mb-4">
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-2">
                {t.collection?.specialCategory || 'Spéciales'} - {t.collection?.cardsList || 'Liste des cartes'}
              </h1>

              {allCards && (
                <p className="text-lg md:text-xl text-gray-400">
                  {filteredCards.length} / {cardFilteredCards.length} {cardFilteredCards.length === 1 ? t.collection?.card || 'carte' : t.collection?.cards || 'cartes'}
                </p>
              )}
            </div>

            {allCards && (
              <div className="flex items-center gap-4 self-end md:self-auto">
                {/* View mode toggle */}
                <div className="flex items-center gap-1 bg-gray-700 rounded-lg p-1">
                  <button
                    onClick={() => handleViewModeChange('list')}
                    className={`p-2 rounded transition ${viewMode === 'list' ? 'bg-gray-600 text-white' : 'text-gray-400 hover:text-white'}`}
                    title={t.collection?.viewMode?.list || 'List view'}
                  >
                    <List className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleViewModeChange('image')}
                    className={`p-2 rounded transition ${viewMode === 'image' ? 'bg-gray-600 text-white' : 'text-gray-400 hover:text-white'}`}
                    title={t.collection?.viewMode?.image || 'Image view'}
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                </div>

                {viewMode === 'image' && <CardsPerRowControl cardsPerRow={cardsPerRow} />}

                {/* Export button */}
                <button
                  onClick={() => setIsExportModalOpen(true)}
                  className="px-3 py-1.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white text-sm rounded-lg font-medium transition-all transform hover:scale-105 shadow-lg flex items-center gap-1.5"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  {t.collection?.exportButton || 'Export'}
                </button>

                {/* Stats */}
                <div className="text-right">
                  <div className="text-3xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500">
                    {percentage}%
                  </div>
                  <p className="text-gray-400 text-sm">
                    {ownedCards} / {totalCards} {t.collection?.cards || 'cartes'}
                  </p>
                  {allCards && (() => {
                    const totalCardsQuantity = allCards.reduce((sum, c) => sum + c.foilQuantity, 0);
                    return totalCardsQuantity > 0 ? (
                      <p className="text-gray-500 text-xs">
                        {(t.collection?.totalCopies || '{count} cartes au total').replace('{count}', String(totalCardsQuantity))}
                      </p>
                    ) : null;
                  })()}
                  {totalPrice > 0 && (
                    <div className="flex items-center justify-end gap-1.5 mt-1">
                      <p className="text-amber-400 text-sm font-medium">
                        {formatPrice(filteredPrice, { decimals: false }) !== formatPrice(totalPrice, { decimals: false }) && (
                          <><span>{formatPrice(filteredPrice, { decimals: false })}</span><span className="text-gray-500"> / </span></>
                        )}
                        {formatPrice(totalPrice, { decimals: false })}
                      </p>
                      <div className="relative group">
                        <svg className="w-4 h-4 text-gray-500 cursor-help" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <div className="absolute bottom-full right-0 mb-2 hidden group-hover:block z-50">
                          <div className="bg-gray-800 text-white text-xs rounded-lg py-2 px-3 whitespace-nowrap shadow-lg border border-gray-700">
                            {t.collection?.totalPriceTooltip || 'Prix basé sur CardMarket (trend price)'}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Card Filters */}
        <div className="mb-4">
          <CardFiltersComponent
            filters={cardFilters}
            onChange={setCardFilters}
            displayOptions={displayOptions}
          />
        </div>

        {/* Collection-specific filters (no foilMode or reprint for special cards) */}
        <div className="mb-6 bg-gray-800/50 rounded-lg p-4 border border-gray-700 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CollectionModeFilter
              value={collectionFiltersState.collectionMode}
              playsetQuantity={collectionFiltersState.playsetQuantity}
              onChange={(value) => updateCollectionFilter('collectionMode', value)}
              onPlaysetQuantityChange={(quantity) => updateCollectionFilter('playsetQuantity', quantity)}
            />
            <ShowModeFilter
              value={collectionFiltersState.showMode}
              onChange={(value) => updateCollectionFilter('showMode', value)}
            />
          </div>
          {/* Info message when showMode is 'all' */}
          {collectionFiltersState.showMode === 'all' && (
            <div className="flex items-start gap-2 p-3 bg-blue-500/10 border border-blue-500/30 rounded-lg">
              <span className="text-blue-400 text-lg flex-shrink-0">💡</span>
              <p className="text-sm text-blue-300 pt-0.5">
                {t.collection?.collectionModeHint || 'Sélectionnez "Possédées" ou "Manquantes" pour voir l\'effet du mode de collection'}
              </p>
            </div>
          )}
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="text-center py-12">
            <LoadingSpinner size="lg" text={t.cardList.loading} />
          </div>
        )}

        {/* Error State */}
        {isError && !isNotPublic && (
          <div className="text-center py-12">
            <div className="text-red-400 text-xl mb-4">{t.cardList.error}</div>
            <button
              onClick={() => refetch()}
              className="px-6 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold transition"
            >
              {t.cardList.refresh}
            </button>
          </div>
        )}

        {/* Cards by Section */}
        {filteredSections.length > 0 && (
          <div className="space-y-8">
            {filteredSections.map((section) => (
              <div key={section.section}>
                {/* Section Header */}
                <div className="mb-4">
                  <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500">
                    {t.collection?.section || 'Section'} {formatSectionName(section.section)}
                  </h2>
                  <p className="text-gray-400">
                    {section.cards.length} {section.cards.length === 1 ? t.collection?.card || 'carte' : t.collection?.cards || 'cartes'}
                  </p>
                </div>

                {/* Section Cards Grid */}
                {viewMode === 'list' ? (
                  <div className="columns-1 md:columns-2 xl:columns-3 2xl:columns-4 min-[2560px]:columns-5">
                    {section.cards.map((cardInfo) => (
                      <div key={cardInfo.card.id} className="break-inside-avoid">
                        <ChapterCardItem cardInfo={cardInfo} readOnly={isPublic} onCardClick={handleCardClick} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div ref={cardsPerRow.ref} className="gap-4" style={{ columnCount: cardsPerRow.columns }}>
                    {section.cards.map((cardInfo) => (
                      <div key={cardInfo.card.id} className="break-inside-avoid mb-4">
                        <ChapterCardImageItem cardInfo={cardInfo} readOnly={isPublic} onCardClick={handleCardClick} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Empty State */}
        {allCards && filteredCards.length === 0 && (
          <div className="text-center py-16">
            <div className="text-gray-400 text-xl mb-4">
              {t.collection?.noCardsMatchCriteria || 'Aucune carte ne correspond aux critères'}
            </div>
          </div>
        )}
      </div>

      <Footer />

      {/* Card Details Modal */}
      <CardDetailsModal card={selectedCard} onClose={handleCloseModal} />

      {/* Export Collection Modal */}
      <ExportCollectionModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        userId={publicUserId}
        userDisplayName={profile?.displayName}
        filters={exportFilters}
        collection={allCards}
        setName={t.collection?.specialCategory || 'Spéciales'}
      />
    </div>
  );
}

import { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Layers, Library } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { CardFiltersComponent } from '@/components/cards/CardFilters';
import { SetCollectionBlock } from '@/components/collection/SetCollectionBlock';
import { CollectionVisibilityToggle } from '@/components/collection/CollectionVisibilityToggle';
import { CollectionProgressBar } from '@/components/collection/CollectionProgressBar';
import { ShareCollectionModal } from '@/components/collection/ShareCollectionModal';
import { ExportCollectionModal } from '@/components/collection/ExportCollectionModal';
import { ImportCollectionModal } from '@/components/collection/ImportCollectionModal';
import { WishlistTab } from '@/components/collection/WishlistTab';
import { ForTradeTab } from '@/components/collection/ForTradeTab';
import { FoilModeFilter } from '@/components/collection/filters/FoilModeFilter';
import { CollectionModeFilter } from '@/components/collection/filters/CollectionModeFilter';
import { ReprintModeFilter } from '@/components/collection/filters/ReprintModeFilter';
import { collectionService } from '@/services/collectionService';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { useCurrency } from '@/contexts/CurrencyContext';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { useListFilters } from '@/hooks/useListFilters';
import { filterAndSortCollectionCards } from '@/utils/collectionCardFilter';
import { SEO } from '@/components/common/SEO';
import type { CollectionFilters, FoilMode, CollectionMode } from '@/types/collection.types';
import { SortOrder, type CardFilters, type CardRarity, type CardSortBy, type DeckFormat, type ComparisonOperator } from '@/types/card.types';
import specialIcon from '@/assets/icons/rarity/promo.webp';
import { PageTitle } from '../components/common/PageHeader';
import { useCollectionOwner, useRedirectIfCollectionNotPublic } from '@/hooks/useCollectionOwner';
import { PublicCollectionBadge } from '@/components/collection/PublicCollectionBadge';

type CollectionTabType = 'collection' | 'wishlist' | 'trade';

const COLLECTION_FILTERS_KEY = 'collectionFilters';

interface CollectionSpecificFilters {
  foilMode: FoilMode;
  collectionMode: CollectionMode;
  playsetQuantity: number;
  considerReprints: boolean;
  includeAlternateVersions: boolean;
}

const DEFAULT_COLLECTION_SPECIFIC: CollectionSpecificFilters = {
  foilMode: 'all',
  collectionMode: 'master',
  playsetQuantity: 4,
  considerReprints: false,
  includeAlternateVersions: false,
};

function loadCollectionSpecificFilters(): CollectionSpecificFilters {
  try {
    const stored = localStorage.getItem(COLLECTION_FILTERS_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return {
        foilMode: parsed.foilMode || DEFAULT_COLLECTION_SPECIFIC.foilMode,
        collectionMode: parsed.collectionMode || DEFAULT_COLLECTION_SPECIFIC.collectionMode,
        playsetQuantity: parsed.playsetQuantity || DEFAULT_COLLECTION_SPECIFIC.playsetQuantity,
        considerReprints: parsed.considerReprints || false,
        includeAlternateVersions: parsed.includeAlternateVersions || false,
      };
    }
  } catch {
    // ignore
  }
  return DEFAULT_COLLECTION_SPECIFIC;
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

// Helper functions to sync filters with URL
const filtersToSearchParams = (
  tab: CollectionTabType,
  cardFilters: CardFilters,
  collectionSpecific: CollectionSpecificFilters,
): URLSearchParams => {
  const params = new URLSearchParams();

  if (tab !== 'collection') params.set('tab', tab);
  if (cardFilters.colors && cardFilters.colors.length > 0) params.set('colors', cardFilters.colors.join(','));
  if (cardFilters.rarities && cardFilters.rarities.length > 0) params.set('rarities', cardFilters.rarities.join(','));
  if (cardFilters.query) params.set('query', cardFilters.query);
  if (cardFilters.costs && cardFilters.costs.length > 0) params.set('costs', cardFilters.costs.join(','));
  if (cardFilters.types && cardFilters.types.length > 0) params.set('types', cardFilters.types.join(','));
  if (cardFilters.format) params.set('format', cardFilters.format);
  if (cardFilters.setCodes && cardFilters.setCodes.length > 0) params.set('setCodes', cardFilters.setCodes.join(','));
  if (cardFilters.inkwell !== undefined) params.set('inkwell', String(cardFilters.inkwell));
  if (cardFilters.strength) params.set('strength', `${cardFilters.strength.operator}:${cardFilters.strength.value}`);
  if (cardFilters.willpower) params.set('willpower', `${cardFilters.willpower.operator}:${cardFilters.willpower.value}`);
  if (cardFilters.lore) params.set('lore', `${cardFilters.lore.operator}:${cardFilters.lore.value}`);
  if (collectionSpecific.foilMode !== 'all') params.set('foilMode', collectionSpecific.foilMode);
  if (collectionSpecific.collectionMode !== 'master') params.set('collectionMode', collectionSpecific.collectionMode);
  if (collectionSpecific.collectionMode === 'play' && collectionSpecific.playsetQuantity !== 4) params.set('playsetQuantity', String(collectionSpecific.playsetQuantity));
  if (collectionSpecific.considerReprints) params.set('considerReprints', 'true');
  if (collectionSpecific.considerReprints && collectionSpecific.includeAlternateVersions) params.set('includeAlternateVersions', 'true');
  if (cardFilters.sortBy && cardFilters.sortBy !== 'set') params.set('sortBy', cardFilters.sortBy);
  if (cardFilters.sortOrder && cardFilters.sortOrder !== SortOrder.ASC) params.set('sortOrder', cardFilters.sortOrder);

  return params;
};

const searchParamsToFilters = (params: URLSearchParams): {
  tab: CollectionTabType;
  cardFilters: Partial<CardFilters>;
  collectionSpecific: Partial<CollectionSpecificFilters>;
} => {
  const tab = (params.get('tab') as CollectionTabType) || 'collection';
  const colors = params.get('colors')?.split(',').filter(Boolean) || [];
  const rarities = (params.get('rarities')?.split(',').filter(Boolean) || []) as CardRarity[];
  const query = params.get('query') || undefined;
  const costs = params.get('costs')?.split(',').filter(Boolean).map(Number) || [];
  const types = params.get('types')?.split(',').filter(Boolean) || [];
  const format = params.get('format') as DeckFormat | null;
  const setCodes = params.get('setCodes')?.split(',').filter(Boolean) || [];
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

  const collectionSpecific: Partial<CollectionSpecificFilters> = {};
  if (params.has('foilMode')) collectionSpecific.foilMode = params.get('foilMode') as FoilMode;
  if (params.has('collectionMode')) collectionSpecific.collectionMode = params.get('collectionMode') as CollectionMode;
  if (params.has('playsetQuantity')) collectionSpecific.playsetQuantity = Number(params.get('playsetQuantity'));
  if (params.has('considerReprints')) collectionSpecific.considerReprints = params.get('considerReprints') === 'true';
  if (params.has('includeAlternateVersions')) collectionSpecific.includeAlternateVersions = params.get('includeAlternateVersions') === 'true';

  return {
    tab,
    cardFilters: {
      colors: colors.length > 0 ? colors : undefined,
      rarities: rarities.length > 0 ? rarities : undefined,
      query,
      costs: costs.length > 0 ? costs : undefined,
      types: types.length > 0 ? types as CardFilters['types'] : undefined,
      ...(format ? { format } : {}),
      setCodes: setCodes.length > 0 ? setCodes : undefined,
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

export function CollectionPage() {
  const { t, cardLanguage } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  // Same page for my collection and for someone else's public collection (read-only)
  const { userId: publicUserId, isPublic, basePath, profile } = useCollectionOwner();
  const { formatPrice } = useCurrency();
  const [searchParams, setSearchParams] = useSearchParams();
  const { filters: cardFilters, setFilters: setCardFilters } = useListFilters({ defaultSortOrder: SortOrder.ASC });
  const [collectionFiltersState, setCollectionFiltersState] = useState<CollectionSpecificFilters>(loadCollectionSpecificFilters);
  const [activeTab, setActiveTab] = useState<CollectionTabType>('collection');
  const [isInitialized, setIsInitialized] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  // Persist collection-specific filters to localStorage
  useEffect(() => {
    try {
      const existing = JSON.parse(localStorage.getItem(COLLECTION_FILTERS_KEY) || '{}');
      localStorage.setItem(COLLECTION_FILTERS_KEY, JSON.stringify({
        ...existing,
        foilMode: collectionFiltersState.foilMode,
        collectionMode: collectionFiltersState.collectionMode,
        playsetQuantity: collectionFiltersState.playsetQuantity,
        considerReprints: collectionFiltersState.considerReprints,
        includeAlternateVersions: collectionFiltersState.includeAlternateVersions,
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

  const updateCollectionFilter = <K extends keyof CollectionSpecificFilters>(key: K, value: CollectionSpecificFilters[K]) => {
    setCollectionFiltersState(prev => ({ ...prev, [key]: value }));
  };

  // Sync filters from URL (on mount and when URL changes externally)
  useEffect(() => {
    const urlFilters = searchParamsToFilters(searchParams);
    setActiveTab(isPublic ? 'collection' : urlFilters.tab);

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
      const newParams = filtersToSearchParams(activeTab, cardFilters, collectionFiltersState);
      const currentParams = new URLSearchParams(window.location.search);
      if (newParams.toString() !== currentParams.toString()) {
        setSearchParams(newParams, { replace: true });
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, cardFilters.colors?.join(','), cardFilters.rarities?.join(','), cardFilters.query,
      cardFilters.costs?.join(','), cardFilters.types?.join(','), cardFilters.format, cardFilters.setCodes?.join(','),
      cardFilters.inkwell, cardFilters.strength?.operator, cardFilters.strength?.value,
      cardFilters.willpower?.operator, cardFilters.willpower?.value, cardFilters.lore?.operator, cardFilters.lore?.value,
      cardFilters.sortBy, cardFilters.sortOrder,
      collectionFiltersState.foilMode, collectionFiltersState.collectionMode,
      collectionFiltersState.playsetQuantity, collectionFiltersState.considerReprints,
      collectionFiltersState.includeAlternateVersions,
      isInitialized, setSearchParams]);

  // Build server-side CollectionFilters from card filters + collection-specific filters
  const serverFilters: CollectionFilters = {
    foilMode: collectionFiltersState.foilMode,
    collectionMode: collectionFiltersState.collectionMode,
    playsetQuantity: collectionFiltersState.playsetQuantity,
    considerReprints: collectionFiltersState.considerReprints,
    includeAlternateVersions: collectionFiltersState.considerReprints && collectionFiltersState.includeAlternateVersions,
    query: cardFilters.query,
    colors: cardFilters.colors,
    rarities: cardFilters.rarities,
    types: cardFilters.types,
    costs: cardFilters.costs,
    inkwell: cardFilters.inkwell,
  };

  // Fetch collection stats
  const { data: stats, isLoading, isError, error, refetch } = useQuery({
    queryKey: isPublic
      ? ['publicCollectionStats', publicUserId, serverFilters, cardLanguage]
      : ['collectionStats', serverFilters, cardLanguage],
    queryFn: () => isPublic
      ? collectionService.getPublicCollectionStats(publicUserId!, serverFilters, cardLanguage)
      : collectionService.getCollectionStats(serverFilters, cardLanguage),
    retry: isPublic ? false : undefined,
  });
  const isNotPublic = useRedirectIfCollectionNotPublic(isPublic, error);

  // Fetch special cards stats
  const { data: specialCards } = useQuery({
    queryKey: isPublic ? ['publicSpecialCards', publicUserId, cardLanguage] : ['specialCards', cardLanguage],
    queryFn: () => isPublic
      ? collectionService.getPublicSpecialCards(publicUserId!, cardLanguage)
      : collectionService.getSpecialCards(cardLanguage),
    retry: isPublic ? false : undefined,
  });

  // Calculate overall stats
  const totalOwned = stats?.reduce(
    (acc, set) => acc + set.standardOwned + set.specialOwned,
    0
  ) || 0;

  const totalCards = stats?.reduce(
    (acc, set) => acc + set.standardTotal + set.specialTotal,
    0
  ) || 0;

  const overallPercentage = totalCards > 0 ? Math.round((totalOwned / totalCards) * 100) : 0;

  // Calculate total price of collection
  const totalPrice = stats?.reduce(
    (acc, set) => acc + (set.totalPrice || 0),
    0
  ) || 0;

  // Calculate total quantity of copies (normal + foil)
  const totalQuantity = stats?.reduce(
    (acc, set) => acc + set.totalQuantity,
    0
  ) || 0;

  // Calculate special cards stats (applying card filters)
  const filteredSpecialCards = useMemo(() => {
    if (!specialCards) return [];
    const allSpecial = specialCards.flatMap(section => section.cards);
    return filterAndSortCollectionCards(allSpecial, cardFilters, cardLanguage);
  }, [specialCards, cardFilters, cardLanguage]);

  const specialCardsTotal = filteredSpecialCards.length;
  const specialCardsOwned = filteredSpecialCards.filter(
    card => card.quantity > 0 || card.foilQuantity > 0
  ).length;

  return (
    <div className="min-h-screen page-bg flex flex-col">
      {!isPublic && (
        <SEO
          title={t.seo.collection.title}
          description={t.seo.collection.description}
          path="/collection"
          keywords={t.seo.collection.keywords}
        />
      )}
      <Header />

      <div className="container mx-auto py-8">
        {isPublic && publicUserId && <PublicCollectionBadge userId={publicUserId} profile={profile} />}

        {/* Title and Overall Stats */}
        <div className="mb-6">
          <div className="flex justify-between items-center gap-4 min-h-[60px] md:min-h-[76px]">
            <PageTitle
              icon={Library}
              title={isPublic ? (t.collection?.publicTitle || 'Public Collection') : (t.collection?.title || 'Ma collection')}
            />

            {/* Overall stats - only show on collection tab */}
            {activeTab === 'collection' && (
              <div className="text-right flex-shrink-0">
                <div className="text-3xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-blue-500">
                  {overallPercentage}%
                </div>
                <p className="text-gray-400 text-xs md:text-sm">
                  {totalOwned} / {totalCards} {t.collection?.cards || 'cartes'}
                </p>
                {totalQuantity > 0 && (
                  <p className="text-gray-500 text-xs">
                    {(t.collection?.totalCopies || '{count} cartes au total').replace('{count}', String(totalQuantity))}
                  </p>
                )}
                {totalPrice > 0 && (
                  <div className="flex items-center justify-end gap-1">
                    <p className="text-amber-400 text-xs md:text-sm font-medium">
                      {formatPrice(totalPrice, { decimals: false })}
                    </p>
                    <div className="relative group">
                      <svg
                        className="w-3.5 h-3.5 text-gray-400 hover:text-gray-300 cursor-help"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <div className="absolute bottom-full right-0 mb-2 w-48 p-2 bg-gray-800 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                        <p className="text-xs text-gray-300">
                          {t.collection?.totalPriceTooltip}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Tabs */}
        {(isPublic ? (profile?.isPublicWishlist || profile?.isPublicForTrade) : user) && (
          <div className="mb-6">
            <div className="flex gap-1 p-1 bg-gray-800/50 rounded-lg w-fit">
              <button
                onClick={() => setActiveTab('collection')}
                className={`px-3 sm:px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${
                  activeTab === 'collection'
                    ? 'bg-purple-600 text-white shadow-lg'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                }`}
              >
                <svg className="w-5 h-5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
                <span className="hidden sm:inline">{t.collection?.tabCollection || 'Collection'}</span>
              </button>
              {(!isPublic || profile?.isPublicWishlist) && <button
                onClick={() => (isPublic ? navigate(`${basePath}/wishlist`) : setActiveTab('wishlist'))}
                className={`px-3 sm:px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${
                  activeTab === 'wishlist'
                    ? 'bg-pink-600 text-white shadow-lg'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                }`}
              >
                <svg className="w-5 h-5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
                <span className="hidden sm:inline">{t.collection?.tabWishlist || 'Wishlist'}</span>
              </button>}
              {(!isPublic || profile?.isPublicForTrade) && <button
                onClick={() => (isPublic ? navigate(`${basePath}/trade`) : setActiveTab('trade'))}
                className={`px-3 sm:px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${
                  activeTab === 'trade'
                    ? 'bg-green-600 text-white shadow-lg'
                    : 'text-gray-400 hover:text-white hover:bg-gray-700/50'
                }`}
              >
                <svg className="w-5 h-5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                </svg>
                <span className="hidden sm:inline">{t.collection?.tabTrade || 'À échanger'}</span>
              </button>}
            </div>
          </div>
        )}

        {/* Import/Export and Collection Sharing Settings - only on collection tab */}
        {(isPublic || user) && activeTab === 'collection' && (
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
            {/* Import/Export buttons */}
            <div className="flex gap-2">
              {!isPublic && <button
                onClick={() => setIsImportModalOpen(true)}
                className="px-3 py-1.5 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white rounded-lg text-sm font-medium transition flex items-center gap-1.5"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
                {t.collection?.importButton || 'Import'}
              </button>}
              <button
                onClick={() => setIsExportModalOpen(true)}
                className="px-3 py-1.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-lg text-sm font-medium transition flex items-center gap-1.5"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                {t.collection?.exportButton || 'Export'}
              </button>
              <Link
                to={`${basePath}/all`}
                className="px-3 py-1.5 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white rounded-lg text-sm font-medium transition flex items-center gap-1.5"
              >
                <Layers className="w-4 h-4" />
                {t.collection?.allChaptersTitle || 'Tous les chapitres'}
              </Link>
            </div>

            {/* Collection visibility and share (my collection only) */}
            {!isPublic && user && <div className="flex items-center gap-4">
              <CollectionVisibilityToggle />
              {user.isPublicCollection && (
                <button
                  onClick={() => setIsShareModalOpen(true)}
                  className="p-1.5 sm:px-3 sm:py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-lg font-medium transition flex items-center gap-1.5"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                  </svg>
                  <span className="hidden sm:inline">{t.collection?.shareButton || 'Share'}</span>
                </button>
              )}
            </div>}
          </div>
        )}

        {/* Collection Tab Content */}
        {activeTab === 'collection' && (
          <>
            {/* Card Filters */}
            <div className="mb-4">
              <CardFiltersComponent
                filters={cardFilters}
                onChange={setCardFilters}
                hideFormat
                hideStats
                hideChapters
              />
            </div>

            {/* Collection-specific filters */}
            <div className="mb-6 bg-gray-800/50 rounded-lg p-4 border border-gray-700">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <FoilModeFilter
                  value={collectionFiltersState.foilMode}
                  onChange={(value) => updateCollectionFilter('foilMode', value)}
                />
                <CollectionModeFilter
                  value={collectionFiltersState.collectionMode}
                  playsetQuantity={collectionFiltersState.playsetQuantity}
                  onChange={(value) => updateCollectionFilter('collectionMode', value)}
                  onPlaysetQuantityChange={(quantity) => updateCollectionFilter('playsetQuantity', quantity)}
                />
                <div className="flex items-center sm:col-span-2 lg:col-span-2">
                  <ReprintModeFilter
                    value={collectionFiltersState.considerReprints}
                    onChange={(value) => updateCollectionFilter('considerReprints', value)}
                    includeAlternateVersions={collectionFiltersState.includeAlternateVersions}
                    onIncludeAlternateVersionsChange={(value) => updateCollectionFilter('includeAlternateVersions', value)}
                  />
                </div>
              </div>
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

            {/* Collection Blocks */}
            {stats && stats.length > 0 && (
              <>
                {/* Regular Sets (non-Quest) - Only show sets with at least 1 card */}
                {stats.filter(s => s.setType !== 'quest' && (s.standardTotal > 0 || s.specialTotal > 0)).length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6">
                    {/* All chapters view - always first */}
                    <Link
                      to={`${basePath}/all`}
                      className="relative block rounded-xl overflow-hidden shadow-xl border border-gray-700/50 transition-all duration-300 hover:scale-[1.03] hover:border-amber-500/50 hover:shadow-amber-500/20 hover:shadow-2xl"
                    >
                      <div
                        className="absolute inset-0 flex items-center justify-center overflow-hidden pointer-events-none"
                        aria-hidden="true"
                      >
                        <Layers className="h-40 w-40 text-white opacity-10" />
                      </div>
                      <div className="absolute inset-0 bg-gradient-to-b from-gray-900/40 via-gray-900/20 to-gray-900/60" />
                      <div className="relative z-10 p-5 flex flex-col min-h-[180px]">
                        <div className="min-w-0 mb-3">
                          <h3 className="text-base font-bold text-white drop-shadow-sm">
                            {t.collection?.allChaptersTitle || 'Tous les chapitres'}
                          </h3>
                          <p className="text-xs text-gray-400 mt-0.5">
                            {t.collection?.allChaptersSubtitle || 'Toutes les cartes, tous chapitres confondus'}
                          </p>
                        </div>
                        <div className="flex-grow"></div>
                        <div className="mt-3">
                          <CollectionProgressBar
                            owned={totalOwned}
                            total={totalCards}
                            label={t.collection?.cards || 'Cartes'}
                            color="amber"
                          />
                        </div>
                      </div>
                    </Link>

                    {stats
                      .filter(s => s.setType !== 'quest' && (s.standardTotal > 0 || s.specialTotal > 0))
                      .sort((a, b) => b.setNumber - a.setNumber)
                      .map((setStats) => (
                        <SetCollectionBlock
                          key={setStats.setCode}
                          stats={setStats}
                          userId={publicUserId}
                        />
                      ))}

                    {/* Special Cards Category - Always last (hidden when 0/0 with filters) */}
                    {specialCardsTotal > 0 && <Link
                      to={`${basePath}/special`}
                      className="relative block rounded-xl overflow-hidden shadow-xl border border-gray-700/50 transition-all duration-300 hover:scale-[1.03] hover:border-purple-500/50 hover:shadow-purple-500/20 hover:shadow-2xl"
                    >
                      {/* Background icon with blur effect */}
                      <div
                        className="absolute inset-0 flex items-center justify-center overflow-hidden pointer-events-none"
                        aria-hidden="true"
                      >
                        <img
                          src={specialIcon}
                          alt=""
                          className="h-48 w-auto opacity-10"
                        />
                      </div>

                      {/* Dark overlay for readability */}
                      <div className="absolute inset-0 bg-gradient-to-b from-gray-900/40 via-gray-900/20 to-gray-900/60" />

                      {/* Content */}
                      <div className="relative z-10 p-5 flex flex-col min-h-[180px]">
                        {/* Header */}
                        <div className="flex items-start justify-between mb-3">
                          <div className="min-w-0">
                            <h3 className="text-base font-bold text-white drop-shadow-sm">
                              {t.collection?.specialCategory || 'Spéciales'}
                            </h3>
                            <p className="text-xs text-gray-400 mt-0.5">
                              {t.collection?.allSpecialCards || 'Toutes les cartes spéciales'}
                            </p>
                          </div>
                        </div>

                        {/* Spacer */}
                        <div className="flex-grow"></div>

                        {/* Progress bar */}
                        <div className="mt-3">
                          <CollectionProgressBar
                            owned={specialCardsOwned}
                            total={specialCardsTotal}
                            label={t.collection?.cards || 'Cartes'}
                            color="purple"
                          />
                        </div>
                      </div>
                    </Link>}
                  </div>
                )}

                {/* Separator between regular sets and quests */}
                {stats.filter(s => s.setType !== 'quest' && (s.standardTotal > 0 || s.specialTotal > 0)).length > 0 &&
                 stats.filter(s => s.setType === 'quest' && (s.standardTotal > 0 || s.specialTotal > 0)).length > 0 && (
                  <div className="my-8">
                    <hr className="border-gray-700" />
                    <div className="text-center -mt-4">
                      <span className="bg-gray-900 px-4 py-2 text-gray-400 text-sm font-semibold">
                        {t.collection?.quests || 'Quêtes'}
                      </span>
                    </div>
                  </div>
                )}

                {/* Quest Sets - Only show sets with at least 1 card */}
                {stats.filter(s => s.setType === 'quest' && (s.standardTotal > 0 || s.specialTotal > 0)).length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-6">
                    {stats
                      .filter(s => s.setType === 'quest' && (s.standardTotal > 0 || s.specialTotal > 0))
                      .sort((a, b) => b.setNumber - a.setNumber)
                      .map((setStats) => (
                        <SetCollectionBlock
                          key={setStats.setCode}
                          stats={setStats}
                          userId={publicUserId}
                        />
                      ))}
                  </div>
                )}
              </>
            )}

            {/* Empty State */}
            {stats && stats.length === 0 && (
              <div className="text-center py-16">
                <div className="text-gray-400 text-xl mb-4">
                  {t.collection?.noSets || 'Aucun chapitre trouvé'}
                </div>
              </div>
            )}

            {/* Help Text */}
            <div className="mt-12 bg-gray-800 rounded-xl p-6 border border-gray-700">
              <h3 className="text-lg font-bold text-white mb-3">
                {t.collection?.helpTitle || 'Comment ça marche ?'}
              </h3>
              <ul className="space-y-2 text-gray-300">
                <li className="flex items-start gap-2">
                  <span className="text-amber-500 font-bold">•</span>
                  <span>
                    {t.collection?.helpMaster ||
                      'Mode Master Set : Vous avez besoin d\'une seule carte pour la "valider"'}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-amber-500 font-bold">•</span>
                  <span>
                    {t.collection?.helpPlay ||
                      'Mode Play Set : Vous avez besoin de 4 cartes (ou un nombre personnalisé) pour la "valider"'}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-amber-500 font-bold">•</span>
                  <span>
                    {t.collection?.helpStandard ||
                      'Cartes standard : Common, Uncommon, Rare, Super Rare, Legendary'}
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-amber-500 font-bold">•</span>
                  <span>
                    {t.collection?.helpSpecial ||
                      'Cartes spéciales : Epic, Enchanted, Iconic, Special (inclut les versions foil)'}
                  </span>
                </li>
              </ul>
            </div>
          </>
        )}

        {/* Wishlist Tab Content */}
        {activeTab === 'wishlist' && <WishlistTab />}

        {/* Trade Tab Content */}
        {activeTab === 'trade' && <ForTradeTab />}
      </div>

      {/* Share Collection Modal */}
      <ShareCollectionModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
      />

      {/* Export Collection Modal */}
      <ExportCollectionModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        userId={publicUserId}
        userDisplayName={profile?.displayName}
        filters={serverFilters}
      />

      {/* Import Collection Modal */}
      <ImportCollectionModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onSuccess={() => {
          // Refresh collection stats after import
          refetch();
        }}
      />

      <Footer />
    </div>
  );
}

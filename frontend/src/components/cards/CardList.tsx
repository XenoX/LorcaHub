import { useState, useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { cardService } from '@/services/cardService.ts';
import type { CardFilters, Card, CardSortBy, ComparisonOperator, CardRarity, CardType } from '@/types/card.types.ts';
import { SortOrder, DeckFormat } from '@/types/card.types.ts';
import { CardItem } from './CardItem';
import { CardFiltersComponent } from './CardFilters';
import { CardFiltersContent } from './CardFiltersContent';
import { MobileCardsBar, countActiveCardFilters } from './MobileCardsBar';
import { CardDetailsModal } from './CardDetailsModal';
import { FloatingProxyButton } from './FloatingProxyButton';
import { ProxyModal } from './ProxyModal';
import { BottomSheet } from '@/components/collection/BottomSheet';
import { useLanguage } from '@/i18n/LanguageContext';
import { useIsMobileDevice } from '@/hooks/useIsMobileDevice';
import { Loader2, Layers } from 'lucide-react';
import type { SelectedFilter } from './CardSearchAutocomplete';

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
  if (filters.sortOrder && filters.sortOrder !== SortOrder.DESC) params.set('sort', filters.sortOrder);
  if (filters.sortBy && filters.sortBy !== 'set') params.set('sortBy', filters.sortBy);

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
    sortOrder: (params.get('sort') as SortOrder) || SortOrder.DESC,
    sortBy: (params.get('sortBy') as CardSortBy) || 'set',
    minimal: true,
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

// Helper to convert CardFilters to SelectedFilter[] for the autocomplete
function filtersToSelectedFilters(filters: CardFilters, t: Record<string, unknown>): SelectedFilter[] {
  const selected: SelectedFilter[] = [];
  const filterTypes = (t.filters as Record<string, unknown>)?.filterTypes as Record<string, string> | undefined;

  if (filters.query) {
    const isNameSearch = filters.searchMode === 'name';
    const filterType = isNameSearch ? 'name' : 'text';
    const label = filterTypes?.[filterType] || (isNameSearch ? 'Name' : 'Text');

    const parts: string[] = [];
    const remaining = filters.query.replace(/"[^"]+"/g, (match) => {
      parts.push(match);
      return '';
    });
    remaining.split(/\s+/).filter(w => w.length > 0).forEach(w => {
      parts.push(w);
    });

    parts.forEach(part => {
      selected.push({
        type: filterType,
        value: part,
        displayLabel: `${label}: ${part}`,
      });
    });
  }

  if (filters.keyword) {
    selected.push({
      type: 'ability',
      value: filters.keyword,
      displayLabel: `${filterTypes?.ability || 'Ability'}: ${filters.keyword}`,
    });
  }

  if (filters.subtypes && filters.subtypes.length > 0) {
    filters.subtypes.forEach(subtype => {
      selected.push({
        type: 'subtype',
        value: subtype,
        displayLabel: `${filterTypes?.subtype || 'Subtype'}: ${subtype}`,
      });
    });
  }

  if (filters.licenses && filters.licenses.length > 0) {
    filters.licenses.forEach(license => {
      selected.push({
        type: 'license',
        value: license,
        displayLabel: `${filterTypes?.license || 'License'}: ${license}`,
      });
    });
  }

  // Convert colors to color chips
  if (filters.colors && filters.colors.length > 0) {
    const colorTranslations = (t as Record<string, unknown>).color as Record<string, string> | undefined;
    filters.colors.forEach(color => {
      selected.push({
        type: 'color',
        value: color,
        displayLabel: `${filterTypes?.color || 'Color'}: ${colorTranslations?.[color] || color}`,
      });
    });
  }

  // Bicolor only
  if (filters.bicolorOnly) {
    const filtersT = t.filters as Record<string, unknown>;
    selected.push({
      type: 'bicolor',
      value: 'true',
      displayLabel: (filtersT?.bicolorOnly as string) || 'Bicolor only',
    });
  }

  // Rarities
  if (filters.rarities && filters.rarities.length > 0) {
    const rarityTranslations = (t as Record<string, unknown>).rarity as Record<string, string> | undefined;
    filters.rarities.forEach(rarity => {
      selected.push({
        type: 'rarity',
        value: rarity,
        displayLabel: `${filterTypes?.rarity || 'Rarity'}: ${rarityTranslations?.[rarity] || rarity}`,
      });
    });
  }

  // Costs
  if (filters.costs && filters.costs.length > 0) {
    filters.costs.forEach(cost => {
      selected.push({
        type: 'cost',
        value: String(cost),
        displayLabel: `${filterTypes?.cost || 'Cost'}: ${cost === 10 ? '10+' : cost}`,
      });
    });
  }

  // Inkwell
  if (filters.inkwell !== undefined) {
    const filtersT = t.filters as Record<string, unknown>;
    selected.push({
      type: 'inkwell',
      value: String(filters.inkwell),
      displayLabel: filters.inkwell
        ? (filtersT?.inkableYes as string) || 'Inkable'
        : (filtersT?.inkableNo as string) || 'Not Inkable',
    });
  }

  // Types
  if (filters.types && filters.types.length > 0) {
    const cardTypeTranslations = (t as Record<string, unknown>).cardType as Record<string, string> | undefined;
    filters.types.forEach(type => {
      selected.push({
        type: 'cardType',
        value: type,
        displayLabel: `${filterTypes?.cardType || 'Type'}: ${cardTypeTranslations?.[type] || type}`,
      });
    });
  }

  // Songs
  if (filters.includeSongs) {
    const cardTypeTranslations = (t as Record<string, unknown>).cardType as Record<string, string> | undefined;
    selected.push({
      type: 'cardType',
      value: 'SONG',
      displayLabel: `${filterTypes?.cardType || 'Type'}: ${cardTypeTranslations?.SONG || 'Song'}`,
    });
  }

  // Format
  if (filters.format) {
    selected.push({
      type: 'format',
      value: filters.format,
      displayLabel: `${filterTypes?.format || 'Format'}: ${filters.format === 'INFINITY' ? 'Infinity' : 'Core'}`,
    });
  }

  // Chapters (setCodes)
  if (filters.setCodes && filters.setCodes.length > 0) {
    filters.setCodes.forEach(setCode => {
      selected.push({
        type: 'chapter',
        value: setCode,
        displayLabel: `${filterTypes?.chapter || 'Chapter'}: ${setCode}`,
      });
    });
  }

  // Stats
  const operatorSymbol = (op: string) => {
    switch (op) {
      case 'min': return '≥';
      case 'max': return '≤';
      default: return '=';
    }
  };

  if (filters.strength) {
    selected.push({
      type: 'strength',
      value: `${filters.strength.operator}:${filters.strength.value}`,
      displayLabel: `${filterTypes?.strength || 'Strength'}: ${operatorSymbol(filters.strength.operator)}${filters.strength.value}`,
    });
  }

  if (filters.willpower) {
    selected.push({
      type: 'willpower',
      value: `${filters.willpower.operator}:${filters.willpower.value}`,
      displayLabel: `${filterTypes?.willpower || 'Willpower'}: ${operatorSymbol(filters.willpower.operator)}${filters.willpower.value}`,
    });
  }

  if (filters.lore) {
    selected.push({
      type: 'lore',
      value: `${filters.lore.operator}:${filters.lore.value}`,
      displayLabel: `${filterTypes?.lore || 'Lore'}: ${operatorSymbol(filters.lore.operator)}${filters.lore.value}`,
    });
  }

  return selected;
}

export function CardList() {
  const { language, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isInitialized, setIsInitialized] = useState(false);
  const queryClient = useQueryClient();
  const isMobileDevice = useIsMobileDevice();

  const [filters, setFilters] = useState<CardFilters>({
    language,
    limit: 40,
    offset: 0,
    sortOrder: SortOrder.DESC,
    sortBy: 'set',
    minimal: true,
  });
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [allCards, setAllCards] = useState<Card[]>([]);
  const [isProxyModalOpen, setIsProxyModalOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedFilters, setSelectedFilters] = useState<SelectedFilter[]>([]);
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

  // Sync selectedFilters when filters prop changes
  useEffect(() => {
    const newSelectedFilters = filtersToSelectedFilters(filters, t);
    const currentValues = selectedFilters.map(f => `${f.type}:${f.value}`).sort().join(',');
    const newValues = newSelectedFilters.map(f => `${f.type}:${f.value}`).sort().join(',');
    if (currentValues !== newValues) {
      setSelectedFilters(newSelectedFilters);
    }
  }, [filters.query, filters.keyword, filters.subtypes?.join(','), filters.licenses?.join(','), filters.searchMode, // eslint-disable-line react-hooks/exhaustive-deps
    filters.colors?.join(','), filters.bicolorOnly, filters.rarities?.join(','), filters.costs?.join(','),
    filters.inkwell, filters.types?.join(','), filters.includeSongs, filters.format, filters.setCodes?.join(','),
    filters.strength?.operator, filters.strength?.value, filters.willpower?.operator, filters.willpower?.value,
    filters.lore?.operator, filters.lore?.value, t]);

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
    setFilters({ ...newFilters, limit: filters.limit, offset: 0, minimal: true });
    setAllCards([]);
  };

  const handleLoadMore = () => {
    if (data && data.offset + data.limit < data.total) {
      setFilters({
        ...filters,
        offset: data.offset + data.limit,
      });
    }
  };

  const handleSortByChange = (newSortBy: CardSortBy) => {
    lastLoadedOffsetRef.current = -1;
    setAllCards([]);
    setFilters(prev => ({ ...prev, sortBy: newSortBy, offset: 0 }));
  };

  const handleSortOrderChange = (newSortOrder: SortOrder) => {
    lastLoadedOffsetRef.current = -1;
    setAllCards([]);
    setFilters(prev => ({ ...prev, sortOrder: newSortOrder, offset: 0 }));
  };

  const handleDisplayLimitChange = (newLimit: number) => {
    lastLoadedOffsetRef.current = -1;
    setAllCards([]);
    setFilters(prev => ({ ...prev, limit: newLimit, offset: 0 }));
  };

  const handleCardClick = (card: Card) => {
    setSelectedCard(card);
  };

  const handleCloseModal = () => {
    setSelectedCard(null);
  };

  // Handle autocomplete filter changes from mobile bar
  const handleSearchFiltersChange = (newFilters: SelectedFilter[]) => {
    setSelectedFilters(newFilters);

    const names: string[] = [];
    const abilities: string[] = [];
    const subtypes: string[] = [];
    const licenses: string[] = [];
    const textQueries: string[] = [];
    const colors: string[] = [];
    let bicolorOnly = false;
    const rarities: string[] = [];
    const costs: number[] = [];
    let inkwell: boolean | undefined;
    const types: string[] = [];
    let includeSongs = false;
    let format: string | undefined;
    const setCodes: string[] = [];
    let strength: { operator: ComparisonOperator; value: number } | undefined;
    let willpower: { operator: ComparisonOperator; value: number } | undefined;
    let lore: { operator: ComparisonOperator; value: number } | undefined;

    newFilters.forEach(filter => {
      switch (filter.type) {
        case 'name':
          names.push(filter.value);
          break;
        case 'ability':
          abilities.push(filter.value);
          break;
        case 'subtype':
          subtypes.push(filter.value);
          break;
        case 'license':
          licenses.push(filter.value);
          break;
        case 'text':
          textQueries.push(filter.value);
          break;
        case 'color':
          colors.push(filter.value);
          break;
        case 'bicolor':
          bicolorOnly = true;
          break;
        case 'rarity':
          rarities.push(filter.value);
          break;
        case 'cost':
          costs.push(Number(filter.value));
          break;
        case 'inkwell':
          inkwell = filter.value === 'true';
          break;
        case 'cardType':
          if (filter.value === 'SONG') includeSongs = true;
          else types.push(filter.value);
          break;
        case 'format':
          format = filter.value;
          break;
        case 'chapter':
          setCodes.push(filter.value);
          break;
        case 'strength': {
          const [op, val] = filter.value.split(':');
          strength = { operator: op as ComparisonOperator, value: Number(val) };
          break;
        }
        case 'willpower': {
          const [op, val] = filter.value.split(':');
          willpower = { operator: op as ComparisonOperator, value: Number(val) };
          break;
        }
        case 'lore': {
          const [op, val] = filter.value.split(':');
          lore = { operator: op as ComparisonOperator, value: Number(val) };
          break;
        }
      }
    });

    const hasNames = names.length > 0;
    const hasTextQueries = textQueries.length > 0;
    let searchMode: 'name' | 'full' | undefined;
    if (hasNames && !hasTextQueries) {
      searchMode = 'name';
    } else if (hasTextQueries) {
      searchMode = 'full';
    }

    lastLoadedOffsetRef.current = -1;
    setAllCards([]);
    setFilters(prev => ({
      ...prev,
      query: textQueries.length > 0 ? textQueries.join(' ') : names.length > 0 ? names.join(' ') : undefined,
      keyword: abilities.length > 0 ? abilities.join(' ') : undefined,
      subtypes: subtypes.length > 0 ? subtypes : undefined,
      licenses: licenses.length > 0 ? licenses : undefined,
      searchMode,
      colors: colors.length > 0 ? colors : undefined,
      bicolorOnly: bicolorOnly || undefined,
      rarities: rarities.length > 0 ? rarities as CardRarity[] : undefined,
      costs: costs.length > 0 ? costs : undefined,
      inkwell,
      types: types.length > 0 ? types as CardType[] : undefined,
      includeSongs: includeSongs || undefined,
      format: format as DeckFormat | undefined,
      setCodes: setCodes.length > 0 ? setCodes : undefined,
      strength,
      willpower,
      lore,
      offset: 0,
    }));
  };

  // Reset all filters
  const handleResetFilters = () => {
    setSelectedFilters([]);
    lastLoadedOffsetRef.current = -1;
    setAllCards([]);
    setFilters({
      language,
      limit: filters.limit || 40,
      offset: 0,
      sortOrder: filters.sortOrder || SortOrder.DESC,
      sortBy: filters.sortBy || 'set',
      minimal: true,
    });
  };

  return (
    <div className={`w-full py-8 bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 min-h-screen ${isMobileDevice ? 'pb-24' : ''}`}>
      <div className="container mx-auto space-y-6">
        {/* Header */}
        <div className="hidden md:block text-center mb-2">
          <div className="flex items-center justify-center gap-3 mb-2">
            <Layers className="text-amber-400" size={32} />
            <h1 className="text-3xl font-bold text-white">{t.cardList.title}</h1>
          </div>
          <p className="text-gray-400">
            {t.cardList.subtitle}
          </p>
        </div>

        {/* Résultats */}
        <div>
          {/* Filtres - Desktop ou non-mobile */}
          {!isMobileDevice && (
            <div className="mb-4">
              <CardFiltersComponent
                filters={filters}
                onChange={handleFiltersChange}
                alwaysShowAdvanced
                showFilterChips
                displayOptions={{
                  limit: filters.limit || 40,
                  sortBy: filters.sortBy || 'set',
                  sortOrder: filters.sortOrder || SortOrder.DESC,
                  onLimitChange: handleDisplayLimitChange,
                  onSortByChange: handleSortByChange,
                  onSortOrderChange: handleSortOrderChange,
                }}
              />
            </div>
          )}

          {/* Info */}
          <div className="mb-4 flex flex-col md:flex-row items-start justify-between gap-4">
            <div className="space-y-2 flex-1">
              <p className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400 font-semibold text-lg min-h-[28px]">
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
          </div>

          {/* Erreur */}
          {error && (
            <div className="p-4 bg-red-900/50 border border-red-600 rounded text-red-200 mb-4">
              {t.cardList.error}
            </div>
          )}

          {/* Grille de cartes */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-8 min-[2560px]:grid-cols-9 gap-4">
            {allCards.length > 0 ? (
              allCards.map((card) => (
                <div key={card.id} className="h-full">
                  <CardItem
                    card={card}
                    onClick={handleCardClick}
                  />
                </div>
              ))
            ) : isLoading ? (
              [...Array(filters.limit || 40)].map((_, i) => (
                <div
                  key={i}
                  className="aspect-[2/3] bg-gradient-to-br from-gray-700 via-gray-600 to-gray-700 rounded-xl animate-pulse shadow-lg flex items-center justify-center"
                  style={{ animationDelay: `${(i % 10) * 0.1}s` }}
                >
                  <Loader2 className="w-8 h-8 text-gray-500 animate-spin" />
                </div>
              ))
            ) : !error ? (
              <div className="col-span-full text-center py-12 text-transparent bg-clip-text bg-gradient-to-r from-gray-400 to-gray-500 text-xl">
                {t.cardList.noResults}
              </div>
            ) : null}
          </div>

          {/* Bouton "Charger plus" */}
          {allCards.length > 0 && data && data.offset + data.limit < data.total && (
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
        </div>
      </div>

      {/* Modal de détails de carte */}
      <CardDetailsModal card={selectedCard} onClose={handleCloseModal} />

      {/* Floating proxy button */}
      <FloatingProxyButton onOpenModal={() => setIsProxyModalOpen(true)} />

      {/* Proxy modal */}
      <ProxyModal isOpen={isProxyModalOpen} onClose={() => setIsProxyModalOpen(false)} />

      {/* Mobile bottom bar and filter sheet */}
      {isMobileDevice && (
        <>
          <MobileCardsBar
            activeFiltersCount={countActiveCardFilters(filters)}
            onFilterClick={() => setIsFilterOpen((prev) => !prev)}
            isFilterOpen={isFilterOpen}
            selectedFilters={selectedFilters}
            onFiltersChange={handleSearchFiltersChange}
            sortBy={filters.sortBy || 'set'}
            sortOrder={filters.sortOrder || SortOrder.DESC}
            onSortByChange={handleSortByChange}
            onSortOrderChange={handleSortOrderChange}
            onReset={handleResetFilters}
          />
          <BottomSheet
            isOpen={isFilterOpen}
            onClose={() => setIsFilterOpen(false)}
            title={t.collection?.filters || 'Filtres'}
            contentClassName="pb-24"
          >
            <CardFiltersContent
              filters={filters}
              onChange={handleFiltersChange}
            />
          </BottomSheet>
        </>
      )}
    </div>
  );
}

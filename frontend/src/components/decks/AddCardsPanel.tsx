import { useLanguage } from '@/i18n/LanguageContext';
import { CardFiltersComponent } from '../cards/CardFilters';
import { CardWithLoader } from './CardWithLoader';
import { useIsMobileDevice } from '@/hooks/useIsMobileDevice';
import type { Card, CardFilters, CardSortBy } from '@/types/card.types';
import { SortOrder } from '@/types/card.types';

interface AddCardsPanelProps {
  // Filter state
  filters: CardFilters;
  onFiltersChange: (filters: CardFilters) => void;

  // Display options
  onDisplayLimitChange: (limit: number) => void;
  onSortByChange: (sortBy: CardSortBy) => void;
  onSortOrderChange: (sortOrder: SortOrder) => void;

  // Cards data
  cards: Card[];
  isLoading: boolean;
  hasMore: boolean;
  isLoadingMore: boolean;
  sentinelRef: React.RefObject<HTMLDivElement | null>;

  // Deck data
  deckCards: Array<{ cardId: string; quantity: number; isSideboard?: boolean }>;
  optimisticQuantities: Record<string, number>;

  // Actions
  onAddCard: (cardId: string) => void;
  onViewCard: (card: Card) => void;

  // Undo functionality
  actionHistoryCount: number;
  onUndo: () => void;

  // Warnings
  nonCoreSetsWarning?: Array<{ name: string }>;

  /** Editing a list: no 60-card target */
  isList?: boolean;

  // Auto focus search input
  autoFocus?: boolean;

  // Collection data (for "show only owned" filter)
  collectionMap?: Map<string, { quantity: number; foilQuantity: number }>;

  // Default filters for reset (deck colors, format, and standard rarities)
  defaultFilters?: Partial<CardFilters>;
}

export function AddCardsPanel({
  filters,
  onFiltersChange,
  onDisplayLimitChange,
  onSortByChange,
  onSortOrderChange,
  cards,
  isLoading,
  hasMore,
  isLoadingMore,
  sentinelRef,
  deckCards,
  optimisticQuantities,
  onAddCard,
  onViewCard,
  actionHistoryCount,
  onUndo,
  nonCoreSetsWarning,
  isList = false,
  autoFocus,
  collectionMap,
  defaultFilters,
}: AddCardsPanelProps) {
  const { t } = useLanguage();
  const isMobileDevice = useIsMobileDevice();

  // Calculate total cards in deck (excluding sideboard)
  const totalCardsInDeck = deckCards
    .filter(dc => !dc.isSideboard)
    .reduce((sum, dc) => {
      const quantity = optimisticQuantities[dc.cardId] ?? dc.quantity;
      return sum + quantity;
    }, 0);

  // Cards are now filtered by the backend when showOnlyOwned is active
  const filteredCards = cards;

  // Check if collection is empty (for showing appropriate message)
  const hasNoCollection = !collectionMap || collectionMap.size === 0;

  const filtersSection = (
    <div className={`p-4 @container/filters ${isMobileDevice ? 'border-t' : 'border-b'} border-gray-700`}>
      <CardFiltersComponent
        filters={filters}
        onChange={onFiltersChange}
        autoFocus={!isMobileDevice && autoFocus}
        useContainerQueries
        openFiltersUpward={isMobileDevice}
        displayOptions={{
          limit: filters.limit || 40,
          sortBy: filters.sortBy || 'set',
          sortOrder: filters.sortOrder || SortOrder.ASC,
          onLimitChange: onDisplayLimitChange,
          onSortByChange: onSortByChange,
          onSortOrderChange: onSortOrderChange,
          showLimitOption: false,
          openUpward: isMobileDevice,
        }}
        showOwnedFilter
        defaultFilters={defaultFilters}
      />
    </div>
  );

  return (
    <div className="flex flex-col h-full">
      {/* Filters - top on desktop */}
      {!isMobileDevice && filtersSection}

      {/* Deck card count indicator and undo button */}
      <div className="px-4 pt-3 pb-1 @container/header">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className={`text-sm font-medium ${!isList && totalCardsInDeck >= 60 ? 'text-green-400' : 'text-gray-400'}`}>
              {t.decks.cardsInDeck || 'Cards in deck'}: <span className="font-bold">{isList ? totalCardsInDeck : `${totalCardsInDeck}/60`}</span>
            </span>
            {/* Badge legend - hidden when narrow */}
            <div className="hidden @[400px]/header:flex items-center gap-1.5 text-xs text-gray-500">
              <div className="bg-gray-800 rounded px-1.5 py-0.5 text-green-400">
                X / Y
              </div>
              <span>= {t.decks?.badgeLegend || 'in deck / owned'}</span>
            </div>
          </div>
          {/* Undo button - full width on narrow panels */}
          <div className="w-full @[400px]/header:w-auto flex justify-end">
            <button
              onClick={onUndo}
              disabled={actionHistoryCount === 0}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-sm font-medium rounded-lg transition-all ${
                actionHistoryCount > 0
                  ? 'text-gray-300 hover:text-white bg-gray-700 hover:bg-gray-600'
                  : 'opacity-0 pointer-events-none'
              }`}
              title={t.common?.undo || 'Undo'}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
              </svg>
              <span>{t.common?.undo || 'Undo'}</span>
              <span className="bg-gray-600 text-gray-300 text-xs px-1.5 py-0.5 rounded-full min-w-[20px] text-center">
                {actionHistoryCount || 0}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Warning for non-CORE sets */}
      {nonCoreSetsWarning && nonCoreSetsWarning.length > 0 && (
        <div className="mx-4 mt-2 bg-orange-900/30 border border-orange-600/50 rounded-lg p-3">
          <div className="flex items-start gap-2">
            <svg className="w-5 h-5 text-orange-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div className="flex-1 text-sm">
              <p className="text-orange-200 font-semibold">
                {t.decks?.nonCoreWarningTitle || 'Non-CORE chapter(s)'}
              </p>
              <p className="text-orange-300 text-xs mt-1">
                {nonCoreSetsWarning.map(s => s.name).join(', ')}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Cards grid */}
      <div className="flex-1 overflow-y-auto p-4 @container">
        {/* Show empty collection message immediately without loading */}
        {filters.showOnlyOwned && hasNoCollection ? (
          <div className="text-center text-gray-400 py-8">
            {t.decks?.noCardsInCollection || 'No cards in your collection'}
          </div>
        ) : isLoading && filters.offset === 0 ? (
          <div className="text-center text-white py-8">{t.cardList.loading}</div>
        ) : (
          <>
            <div className="grid grid-cols-2 @[500px]:grid-cols-3 @[700px]:grid-cols-4 gap-3">
              {filteredCards.map((card) => {
                const deckCard = deckCards.find((dc) => dc.cardId === card.id);
                const serverQuantity = deckCard?.quantity ?? 0;
                const quantity = optimisticQuantities[card.id] ?? serverQuantity;
                const translation = card.translations[0];
                const imageUrl = translation?.imageUrl || '';
                const cardName = translation?.fullName ?? 'Card';

                // Get collection info (0 if no collection)
                const collectionInfo = collectionMap?.get(card.id);
                const ownedQuantity = collectionInfo
                  ? collectionInfo.quantity + collectionInfo.foilQuantity
                  : 0;

                return (
                  <CardWithLoader
                    key={card.id}
                    card={card}
                    imageUrl={imageUrl}
                    cardName={cardName}
                    quantity={quantity}
                    onAddCard={() => onAddCard(card.id)}
                    onViewCard={() => onViewCard(card)}
                    ownedQuantity={ownedQuantity}
                  />
                );
              })}
            </div>

            {/* Sentinel for infinite scroll */}
            {hasMore && (
              <div ref={sentinelRef as React.RefObject<HTMLDivElement>} className="py-8 text-center">
                {isLoadingMore && (
                  <div className="text-white text-sm">{t.cardList.loading}</div>
                )}
              </div>
            )}

            {!hasMore && filteredCards.length > 0 && (
              <div className="text-center text-gray-400 py-4 text-sm">
                {t.cardList.noMoreCards}
              </div>
            )}

            {!isLoading && filteredCards.length === 0 && (
              <div className="text-center text-gray-400 py-8">
                {filters.showOnlyOwned
                  ? (t.decks?.noOwnedCardsFound || 'No owned cards match your filters')
                  : (t.cardList.noResults || 'No cards found')}
              </div>
            )}
          </>
        )}
      </div>

      {/* Filters - bottom on mobile */}
      {isMobileDevice && filtersSection}
    </div>
  );
}

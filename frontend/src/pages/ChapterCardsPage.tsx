import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { List, LayoutGrid } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { ChapterCardItem } from '@/components/collection/ChapterCardItem';
import { ChapterCardImageItem } from '@/components/collection/ChapterCardImageItem';
import { ChapterFilters } from '@/components/collection/ChapterFilters';
import { MobileFilterBar } from '@/components/collection/MobileFilterBar';
import { CardDetailsModal } from '@/components/cards/CardDetailsModal';
import { ExportCollectionModal } from '@/components/collection/ExportCollectionModal';
import { collectionService } from '@/services/collectionService';
import { useLanguage } from '@/i18n/LanguageContext';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { useCollectionFilters } from '@/hooks/useCollectionFilters';
import { useIsMobileDevice } from '@/hooks/useIsMobileDevice';
import { countActiveChapterFilters } from '@/utils/collectionFiltersUtils';
import type { Card } from '@/types/card.types';
import type { CollectionFilters } from '@/types/collection.types';
import { isSpecialCard, matchesRarityFilter } from '@/utils/cardUtils';

type ViewMode = 'list' | 'image';

export function ChapterCardsPage() {
  const { setCode } = useParams<{ setCode: string }>();
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const queryClient = useQueryClient();
  const [filters, setFilters, resetFilters] = useCollectionFilters('chapter');
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    const saved = localStorage.getItem('chapterViewMode');
    return (saved === 'list' || saved === 'image') ? saved : 'list';
  });
  const isMobile = useIsMobileDevice();

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    localStorage.setItem('chapterViewMode', mode);
  };
  const activeFiltersCount = countActiveChapterFilters(filters);

  // Load all cards once
  const { data: chapterData, isLoading, isError, refetch } = useQuery({
    queryKey: ['chapterCards', setCode, filters.considerReprints],
    queryFn: () => collectionService.getChapterCards(setCode!, filters.considerReprints || false),
    enabled: !!setCode,
  });

  const allCards = chapterData?.cards;
  const set = chapterData?.set;

  // Batch update mutation
  const batchMutation = useMutation({
    mutationFn: (updates: Array<{ cardId: string; delta: number; foilDelta: number }>) =>
      collectionService.batchUpdateQuantities(updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chapterCards', setCode] });
      queryClient.invalidateQueries({ queryKey: ['collectionStats'] });
    },
  });

  // Calculate available cards (all cards matching filters except showMode)
  // This is used for the total count
  const availableCards = useMemo(() => {
    if (!allCards) return [];

    return allCards.filter((cardInfo) => {
      const { card } = cardInfo;

      // Search filter
      if (filters.query && filters.query.trim() !== '') {
        const translation = card.translations.find(t => t.language === language) || card.translations[0];
        const fullName = translation?.fullName || '';
        if (!fullName.toLowerCase().includes(filters.query.toLowerCase())) {
          return false;
        }
      }

      // Colors filter
      if (filters.colors && filters.colors.length > 0) {
        if (!filters.colors.some(color => card.colors.includes(color))) {
          return false;
        }
      }

      // Rarities filter (excludes promo cards from classic rarity filters)
      if (!matchesRarityFilter(card, filters.rarities)) {
        return false;
      }

      // Types filter
      if (filters.types && filters.types.length > 0) {
        if (!filters.types.includes(card.type)) {
          return false;
        }
      }

      // Costs filter
      if (filters.costs && filters.costs.length > 0) {
        const costMatches = filters.costs.some(cost => {
          if (cost === 10) {
            return card.cost >= 10;
          }
          return card.cost === cost;
        });
        if (!costMatches) {
          return false;
        }
      }

      // FoilMode filter
      const foilMode = filters.foilMode || 'all';
      const isSpecial = isSpecialCard(card);

      if (foilMode === 'non-foil') {
        // In non-foil mode, exclude special cards (they are always foil)
        if (isSpecial) {
          return false;
        }
      }
      // For 'all' and 'foil' modes, include all cards

      return true;
    });
  }, [allCards, filters, language]);

  // Filter cards client-side (includes showMode filter)
  const filteredCards = useMemo(() => {
    return availableCards.filter((cardInfo) => {
      const { card, quantity, foilQuantity, ownedViaReprint } = cardInfo;

      // Collection filters (foilMode, collectionMode, showMode)
      const foilMode = filters.foilMode || 'all';
      const collectionMode = filters.collectionMode || 'master';
      const playsetQuantity = filters.playsetQuantity || 4;
      const showMode = filters.showMode || 'owned';

      const isSpecial = isSpecialCard(card);

      // Calculate owned quantity based on foilMode and card type
      let ownedQuantity = 0;
      if (isSpecial) {
        // Special cards only have foil versions
        ownedQuantity = foilQuantity;
      } else {
        // Standard rarities have both normal and foil versions
        if (foilMode === 'all') {
          ownedQuantity = quantity + foilQuantity;
        } else if (foilMode === 'foil') {
          ownedQuantity = foilQuantity;
        } else { // 'non-foil'
          ownedQuantity = quantity;
        }
      }

      // Add ownedViaReprint if considerReprints is enabled
      if (filters.considerReprints && ownedViaReprint) {
        ownedQuantity += ownedViaReprint;
      }

      // Filter based on showMode
      if (showMode === 'all') {
        // In 'all' mode, show all cards regardless of quantity
        return true;
      }

      // Calculate required quantity based on collectionMode
      const requiredQuantity = collectionMode === 'master' ? 1 : playsetQuantity;

      if (showMode === 'owned') {
        // In 'owned' mode, show cards with enough quantity
        return ownedQuantity >= requiredQuantity;
      } else { // 'missing'
        // In 'missing' mode, show cards with insufficient quantity
        return ownedQuantity < requiredQuantity;
      }
    });
  }, [availableCards, filters]);

  const handleResetFilters = () => {
    resetFilters();
  };

  const handleCardClick = (card: Card) => {
    setSelectedCard(card);
  };

  // Handler for batch +1/-1 on all filtered cards
  const handleBatchUpdate = (amount: number, isFoil: boolean) => {
    if (filteredCards.length === 0) return;

    const updates = filteredCards.map(({ card }) => ({
      cardId: card.id,
      delta: isFoil ? 0 : amount,
      foilDelta: isFoil ? amount : 0,
    }));
    batchMutation.mutate(updates);
  };

  const handleCloseModal = () => {
    setSelectedCard(null);
  };

  if (!setCode) {
    return null;
  }

  // Get set name from set translations (or use setCode as fallback)
  const setTranslation = set?.translations.find(t => t.language === language) || set?.translations[0];
  const setName = setTranslation?.name || setCode;

  // Calculate collection percentage for this chapter
  const ownedCards = allCards?.filter(cardInfo =>
    cardInfo.quantity > 0 || cardInfo.foilQuantity > 0
  ).length || 0;
  const totalCards = allCards?.length || 0;
  const chapterPercentage = totalCards > 0 ? Math.round((ownedCards / totalCards) * 100) : 0;

  // Convert chapter filters to collection filters for export
  const collectionFilters: CollectionFilters = {
    foilMode: filters.foilMode || 'all',
    collectionMode: filters.collectionMode || 'master',
    playsetQuantity: filters.playsetQuantity || 4,
    showMode: filters.showMode,
    query: filters.query,
    colors: filters.colors,
    rarities: filters.rarities,
    types: filters.types,
    costs: filters.costs,
    considerReprints: filters.considerReprints,
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
      <Header />

      <div className={`container mx-auto py-8 ${isMobile ? 'pb-24' : ''}`}>
        {/* Back button and title */}
        <div className="mb-8">
          <button
            onClick={() => navigate('/collection')}
            className="mb-4 flex items-center gap-2 text-gray-400 hover:text-white transition"
          >
            <span className="text-xl">←</span>
            <span>{t.collection?.backToCollection || 'Retour à la collection'}</span>
          </button>

          <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4 mb-4">
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-2">
                {setName} - {t.collection?.cardsList || 'Liste des cartes'}
              </h1>

              {allCards && (
                <p className="text-lg md:text-xl text-gray-400">
                  {filteredCards.length} / {availableCards.length} {availableCards.length === 1 ? t.collection?.card || 'carte' : t.collection?.cards || 'cartes'}
                </p>
              )}
            </div>

            {allCards && (
              <div className="flex items-center gap-4 self-end md:self-auto">
                {/* View mode toggle */}
                <div className="flex items-center gap-1 bg-gray-700 rounded-lg p-1">
                  <button
                    onClick={() => handleViewModeChange('list')}
                    className={`p-1.5 rounded transition ${
                      viewMode === 'list'
                        ? 'bg-gray-600 text-white'
                        : 'text-gray-400 hover:text-white'
                    }`}
                    title={t.collection?.viewMode?.list || 'List view'}
                  >
                    <List className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleViewModeChange('image')}
                    className={`p-1.5 rounded transition ${
                      viewMode === 'image'
                        ? 'bg-gray-600 text-white'
                        : 'text-gray-400 hover:text-white'
                    }`}
                    title={t.collection?.viewMode?.image || 'Image view'}
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                </div>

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
                  <div className="text-3xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-blue-500">
                    {chapterPercentage}%
                  </div>
                  <p className="text-gray-400 text-sm">
                    {ownedCards} / {totalCards} {t.collection?.cards || 'cartes'}
                  </p>
                  {allCards && (() => {
                    const totalCardsQuantity = allCards.reduce((sum, c) => sum + c.quantity + c.foilQuantity, 0);
                    return totalCardsQuantity > 0 ? (
                      <p className="text-gray-500 text-xs">
                        {(t.collection?.totalCopies || '{count} cartes au total').replace('{count}', String(totalCardsQuantity))}
                      </p>
                    ) : null;
                  })()}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Filters - Desktop only */}
        {!isMobile && (
          <div className="mb-6">
            <ChapterFilters
              filters={filters}
              onChange={setFilters}
              onReset={handleResetFilters}
              isOpen={isFilterOpen}
              onOpenChange={setIsFilterOpen}
            />
          </div>
        )}

        {/* Batch +1/-1 buttons */}
        {filteredCards.length > 0 && (
          <div className="mb-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 bg-gray-800/50 rounded-lg border border-gray-700">
              <div className="flex items-center gap-4">
                {/* Normal quantity buttons */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleBatchUpdate(-1, false)}
                    disabled={batchMutation.isPending}
                    className="w-10 h-10 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-bold transition-all flex items-center justify-center text-xl bg-gray-700 hover:bg-gray-600"
                  >
                    −
                  </button>
                  <span className="px-3 text-sm font-medium text-gray-300">
                    {t.collection?.batchQuantity || 'Quantity'}
                  </span>
                  <button
                    onClick={() => handleBatchUpdate(1, false)}
                    disabled={batchMutation.isPending}
                    className="w-10 h-10 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-bold transition-all flex items-center justify-center text-xl bg-gray-700 hover:bg-gray-600"
                  >
                    +
                  </button>
                </div>
                {/* Foil quantity buttons */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleBatchUpdate(-1, true)}
                    disabled={batchMutation.isPending}
                    className="w-10 h-10 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-bold transition-all flex items-center justify-center text-xl bg-gradient-to-r from-purple-500/40 via-blue-500/40 to-emerald-500/40 hover:from-purple-500/50 hover:via-blue-500/50 hover:to-emerald-500/50"
                  >
                    −
                  </button>
                  <span className="px-3 text-sm font-medium text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-blue-400 to-emerald-400">
                    {t.collection?.batchFoil || 'Foil'}
                  </span>
                  <button
                    onClick={() => handleBatchUpdate(1, true)}
                    disabled={batchMutation.isPending}
                    className="w-10 h-10 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg font-bold transition-all flex items-center justify-center text-xl bg-gradient-to-r from-purple-500/40 via-blue-500/40 to-emerald-500/40 hover:from-purple-500/50 hover:via-blue-500/50 hover:to-emerald-500/50"
                  >
                    +
                  </button>
                </div>
              </div>
              <p className="text-sm text-gray-400">
                {(t.collection?.batchUpdateMessage || 'Modifies the {count} card(s) displayed below').replace('{count}', String(filteredCards.length))}
              </p>
            </div>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="text-center py-12">
            <LoadingSpinner size="lg" text={t.cardList.loading} />
          </div>
        )}

        {/* Error State */}
        {isError && (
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

        {/* Cards Grid */}
        {filteredCards.length > 0 && (
          viewMode === 'list' ? (
            <div className="columns-1 md:columns-2 lg:columns-3 xl:columns-4 2xl:columns-5 min-[2560px]:columns-6">
              {filteredCards.map((cardInfo) => (
                <div key={cardInfo.card.id} className="break-inside-avoid">
                  <ChapterCardItem cardInfo={cardInfo} onCardClick={handleCardClick} showReprintIndicator={filters.considerReprints} />
                </div>
              ))}
            </div>
          ) : (
            <div className="columns-2 sm:columns-3 md:columns-4 lg:columns-5 xl:columns-6 2xl:columns-8 min-[2560px]:columns-9 gap-4">
              {filteredCards.map((cardInfo) => (
                <div key={cardInfo.card.id} className="break-inside-avoid mb-4">
                  <ChapterCardImageItem cardInfo={cardInfo} onCardClick={handleCardClick} />
                </div>
              ))}
            </div>
          )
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

      {/* Mobile Filter Bar */}
      {isMobile && (
        <>
          <MobileFilterBar
            searchQuery={filters.query || ''}
            onSearchChange={(query) => setFilters({ ...filters, query: query || undefined })}
            activeFiltersCount={activeFiltersCount}
            onFilterClick={() => setIsFilterOpen(true)}
          />
          <ChapterFilters
            filters={filters}
            onChange={setFilters}
            onReset={handleResetFilters}
            isMobile={true}
            isOpen={isFilterOpen}
            onOpenChange={setIsFilterOpen}
          />
        </>
      )}

      <Footer />

      {/* Card Details Modal */}
      <CardDetailsModal card={selectedCard} onClose={handleCloseModal} />

      {/* Export Collection Modal */}
      <ExportCollectionModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        filters={collectionFilters}
        collection={allCards}
        setName={setName}
      />
    </div>
  );
}

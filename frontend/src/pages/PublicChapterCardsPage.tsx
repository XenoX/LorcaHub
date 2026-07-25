import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { ChapterCardItem } from '@/components/collection/ChapterCardItem';
import { ChapterFilters, ChapterFiltersType } from '@/components/collection/ChapterFilters';
import { MobileFilterBar } from '@/components/collection/MobileFilterBar';
import { CardDetailsModal } from '@/components/cards/CardDetailsModal';
import { ExportCollectionModal } from '@/components/collection/ExportCollectionModal';
import { collectionService } from '@/services/collectionService';
import { userService } from '@/services/userService';
import { useLanguage } from '@/i18n/LanguageContext';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { useIsMobileDevice } from '@/hooks/useIsMobileDevice';
import { countActiveChapterFilters } from '@/utils/collectionFiltersUtils';
import type { Card } from '@/types/card.types';
import type { CollectionFilters } from '@/types/collection.types';
import { isSpecialCard, matchesRarityFilter } from '@/utils/cardUtils';

const DEFAULT_FILTERS: ChapterFiltersType = {
  foilMode: 'all',
  collectionMode: 'master',
  playsetQuantity: 4,
  showMode: 'all',
};

export function PublicChapterCardsPage() {
  const { userId, setCode } = useParams<{ userId: string; setCode: string }>();
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const [filters, setFilters] = useState<ChapterFiltersType>(DEFAULT_FILTERS);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const isMobile = useIsMobileDevice();
  const activeFiltersCount = countActiveChapterFilters(filters);

  // Fetch public user profile
  const { data: userProfile } = useQuery({
    queryKey: ['publicUserProfile', userId],
    queryFn: () => {
      if (!userId) throw new Error('User ID is required');
      return userService.getPublicProfile(userId);
    },
    enabled: !!userId,
    retry: false,
  });

  // Load all cards once (public version)
  const { data: chapterData, isLoading, isError, error } = useQuery({
    queryKey: ['publicChapterCards', userId, setCode],
    queryFn: () => {
      if (!userId || !setCode) throw new Error('User ID and Set Code are required');
      return collectionService.getPublicChapterCards(userId, setCode);
    },
    enabled: !!userId && !!setCode,
    retry: false,
  });

  const allCards = chapterData?.cards;
  const set = chapterData?.set;

  // Check if error is because collection is not public
  const isNotPublicError = error &&
    (error as any)?.response?.status === 403 &&
    (error as any)?.response?.data?.error === 'Collection is not public';

  // Redirect to error page if collection is not public or not found
  if (isError && isNotPublicError) {
    navigate('/collection/not-found', { replace: true });
    return null;
  }

  // Calculate available cards (all cards matching filters except showMode)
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
        // In non-foil mode, exclude special cards that have no non-foil printing
        if (isSpecial && !card.hasNonFoil) {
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
      const { card, quantity, foilQuantity } = cardInfo;

      // Collection filters (foilMode, collectionMode, showMode)
      const foilMode = filters.foilMode || 'all';
      const collectionMode = filters.collectionMode || 'master';
      const playsetQuantity = filters.playsetQuantity || 4;
      const showMode = filters.showMode || 'owned';

      const isSpecial = isSpecialCard(card);

      // Calculate owned quantity based on foilMode and card type
      let ownedQuantity = 0;
      if (isSpecial) {
        // Use hasNonFoil/hasFoil flags to determine which quantities to count
        if (card.hasNonFoil && !card.hasFoil) {
          ownedQuantity = quantity;
        } else if (!card.hasNonFoil && card.hasFoil) {
          ownedQuantity = foilQuantity;
        } else {
          ownedQuantity = quantity + foilQuantity;
        }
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
    setFilters(DEFAULT_FILTERS);
  };

  const handleCardClick = (card: Card) => {
    setSelectedCard(card);
  };

  const handleCloseModal = () => {
    setSelectedCard(null);
  };

  if (!userId || !setCode) {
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
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
      <Header />

      <div className={`container mx-auto py-8 ${isMobile ? 'pb-24' : ''}`}>
        {/* Public Collection Badge */}
        <div className="mb-4 flex items-center gap-2">
          <span className="inline-flex items-center gap-2 px-3 py-1 bg-purple-600 bg-opacity-30 border border-purple-500 rounded-lg text-purple-200 text-sm font-semibold">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            {userProfile?.displayName
              ? `${t.collection?.publicViewOf || 'Public Collection of'} ${userProfile.displayName} (${t.collection?.readOnly || 'Read-Only'})`
              : (t.collection?.publicView || 'Public Collection (Read-Only)')}
          </span>
        </div>

        {/* Back button and title */}
        <div className="mb-8">
          <button
            onClick={() => navigate(`/collection/public/${userId}`)}
            className="mb-4 flex items-center gap-2 text-gray-400 hover:text-white transition"
          >
            <span className="text-xl">←</span>
            <span>{t.collection?.backToCollection || 'Back to Collection'}</span>
          </button>

          <div className="flex justify-between items-start mb-4">
            <div>
              <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-purple-600 mb-2">
                {setName} - {t.collection?.cardsList || 'Cards List'}
              </h1>

              {allCards && (
                <p className="text-xl text-gray-400">
                  {filteredCards.length} / {availableCards.length} {availableCards.length === 1 ? t.collection?.card || 'card' : t.collection?.cards || 'cards'}
                </p>
              )}
            </div>

            {allCards && (
              <div className="flex items-center gap-4">
                {/* Export button */}
                <button
                  onClick={() => setIsExportModalOpen(true)}
                  className="px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg flex items-center gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  {t.collection?.exportButton || 'Export'}
                </button>

                {/* Stats */}
                <div className="text-right">
                  <div className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-blue-500">
                    {chapterPercentage}%
                  </div>
                  <p className="text-gray-400 text-sm">
                    {ownedCards} / {totalCards} {t.collection?.cards || 'cards'}
                  </p>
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

        {/* Loading State */}
        {isLoading && (
          <div className="text-center py-12">
            <LoadingSpinner size="lg" text={t.cardList.loading} />
          </div>
        )}

        {/* Error State (generic errors, not "not public") */}
        {isError && !isNotPublicError && (
          <div className="text-center py-12">
            <div className="text-red-400 text-xl mb-4">{t.cardList.error}</div>
            <button
              onClick={() => navigate(`/collection/public/${userId}`)}
              className="px-6 py-3 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold transition"
            >
              {t.collection?.backToCollection || 'Back to Collection'}
            </button>
          </div>
        )}

        {/* Cards Grid (read-only) */}
        {filteredCards.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-0.5">
            {filteredCards.map((cardInfo) => (
              <ChapterCardItem key={cardInfo.card.id} cardInfo={cardInfo} readOnly={true} onCardClick={handleCardClick} />
            ))}
          </div>
        )}

        {/* Empty State */}
        {allCards && filteredCards.length === 0 && (
          <div className="text-center py-16">
            <div className="text-gray-400 text-xl mb-4">
              {t.collection?.noCardsMatchCriteria || 'No cards match the criteria'}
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
        userId={userId}
        userDisplayName={userProfile?.displayName}
        filters={collectionFilters}
        collection={allCards}
        setName={setName}
      />
    </div>
  );
}

import { useState, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { ChapterCardItem } from '@/components/collection/ChapterCardItem';
import { ChapterFilters } from '@/components/collection/ChapterFilters';
import { MobileFilterBar } from '@/components/collection/MobileFilterBar';
import { CardDetailsModal } from '@/components/cards/CardDetailsModal';
import { collectionService } from '@/services/collectionService';
import { useLanguage } from '@/i18n/LanguageContext';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { useCollectionFilters } from '@/hooks/useCollectionFilters';
import { useIsMobileDevice } from '@/hooks/useIsMobileDevice';
import { countActiveChapterFilters } from '@/utils/collectionFiltersUtils';
import type { Card } from '@/types/card.types';

export function PublicSpecialCardsPage() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const [filters, setFilters, resetFilters] = useCollectionFilters('chapter');
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const isMobile = useIsMobileDevice();
  const activeFiltersCount = countActiveChapterFilters(filters);

  // Load all special cards
  const { data: sections, isLoading, isError, refetch } = useQuery({
    queryKey: ['publicSpecialCards', userId],
    queryFn: () => collectionService.getPublicSpecialCards(userId!),
    enabled: !!userId,
  });

  // Flatten all cards from all sections
  const allCards = useMemo(() => {
    if (!sections) return [];
    return sections.flatMap(section => section.cards);
  }, [sections]);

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

      // Rarities filter
      if (filters.rarities && filters.rarities.length > 0) {
        if (!filters.rarities.includes(card.rarity)) {
          return false;
        }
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

      return true;
    });
  }, [allCards, filters, language]);

  // Filter cards client-side (includes showMode filter)
  const filteredCards = useMemo(() => {
    return availableCards.filter((cardInfo) => {
      const { foilQuantity } = cardInfo;

      // Collection filters
      const collectionMode = filters.collectionMode || 'master';
      const playsetQuantity = filters.playsetQuantity || 4;
      const showMode = filters.showMode || 'owned';

      // Special cards only have foil versions
      const ownedQuantity = foilQuantity;

      // Filter based on showMode
      if (showMode === 'all') {
        return true;
      }

      // Calculate required quantity based on collectionMode
      const requiredQuantity = collectionMode === 'master' ? 1 : playsetQuantity;

      if (showMode === 'owned') {
        return ownedQuantity >= requiredQuantity;
      } else { // 'missing'
        return ownedQuantity < requiredQuantity;
      }
    });
  }, [availableCards, filters]);

  // Group filtered cards by section
  const filteredSections = useMemo(() => {
    if (!sections) return [];

    return sections
      .map(section => ({
        section: section.section,
        cards: filteredCards.filter(cardInfo => {
          // Find the card in the original section
          return section.cards.some(c => c.card.id === cardInfo.card.id);
        }),
      }))
      .filter(section => section.cards.length > 0);
  }, [sections, filteredCards]);

  const handleResetFilters = () => {
    resetFilters();
  };

  const handleCardClick = (card: Card) => {
    setSelectedCard(card);
  };

  const handleCloseModal = () => {
    setSelectedCard(null);
  };

  if (!userId) {
    return null;
  }

  // Calculate collection percentage
  const ownedCards = allCards?.filter(cardInfo => cardInfo.foilQuantity > 0).length || 0;
  const totalCards = allCards?.length || 0;
  const percentage = totalCards > 0 ? Math.round((ownedCards / totalCards) * 100) : 0;

  // Format section name for display
  const formatSectionName = (section: string) => {
    if (section === 'OTHER') {
      return t.collection?.otherCards || 'Autres';
    }
    return section.toUpperCase();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
      <Header />

      <div className={`container mx-auto py-8 ${isMobile ? 'pb-24' : ''}`}>
        {/* Back button and title */}
        <div className="mb-8">
          <button
            onClick={() => navigate(`/collection/public/${userId}`)}
            className="mb-4 flex items-center gap-2 text-gray-400 hover:text-white transition"
          >
            <span className="text-xl">←</span>
            <span>{t.collection?.backToCollection || 'Retour à la collection'}</span>
          </button>

          <div className="flex justify-between items-start mb-4">
            <div>
              <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600 mb-2">
                {t.collection?.specialCategory || 'Spéciales'} - {t.collection?.cardsList || 'Liste des cartes'}
              </h1>

              {allCards && (
                <p className="text-xl text-gray-400">
                  {filteredCards.length} / {availableCards.length} {availableCards.length === 1 ? t.collection?.card || 'carte' : t.collection?.cards || 'cartes'}
                </p>
              )}
            </div>

            {allCards && (
              <div className="flex items-center gap-4">
                {/* Stats */}
                <div className="text-right">
                  <div className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500">
                    {percentage}%
                  </div>
                  <p className="text-gray-400 text-sm">
                    {ownedCards} / {totalCards} {t.collection?.cards || 'cartes'}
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
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-0.5">
                  {section.cards.map((cardInfo) => (
                    <ChapterCardItem key={cardInfo.card.id} cardInfo={cardInfo} readOnly={true} onCardClick={handleCardClick} />
                  ))}
                </div>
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
    </div>
  );
}

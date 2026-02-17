import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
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
import { useCurrency } from '@/contexts/CurrencyContext';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { useCollectionFilters } from '@/hooks/useCollectionFilters';
import { useIsMobileDevice } from '@/hooks/useIsMobileDevice';
import { countActiveChapterFilters } from '@/utils/collectionFiltersUtils';
import type { Card } from '@/types/card.types';
import type { CollectionFilters } from '@/types/collection.types';

type ViewMode = 'list' | 'image';

export function SpecialCardsPage() {
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const { formatPrice } = useCurrency();
  const [filters, setFilters, resetFilters] = useCollectionFilters('chapter');
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const isMobile = useIsMobileDevice();
  const activeFiltersCount = countActiveChapterFilters(filters);
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    const saved = localStorage.getItem('specialViewMode');
    return (saved === 'list' || saved === 'image') ? saved : 'list';
  });

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    localStorage.setItem('specialViewMode', mode);
  };

  // Load all special cards
  const { data: sections, isLoading, isError, refetch } = useQuery({
    queryKey: ['specialCards', language],
    queryFn: () => collectionService.getSpecialCards(language),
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

  // Calculate collection percentage
  const ownedCards = allCards?.filter(cardInfo => cardInfo.foilQuantity > 0).length || 0;
  const totalCards = allCards?.length || 0;
  const percentage = totalCards > 0 ? Math.round((ownedCards / totalCards) * 100) : 0;


  // Helper to get card prices with fallback (trendFoil -> lowFoil)
  const getCardFoilPrice = (card: Card): number | null => {
    const prices = card.cardMarketPrices?.find(p => p.language === language)
      || card.cardMarketPrices?.[0];

    const trendFoil = prices?.trendFoil ?? null;
    const lowFoil = prices?.lowFoil ?? null;

    if (trendFoil !== null && Number(trendFoil) > 0) return Number(trendFoil);
    if (lowFoil !== null) return Number(lowFoil);
    return null;
  };

  // Calculate total price of owned special cards (foil only)
  const totalPrice = useMemo(() => {
    if (!allCards) return 0;
    return allCards.reduce((sum, cardInfo) => {
      if (cardInfo.foilQuantity <= 0) return sum;
      const price = getCardFoilPrice(cardInfo.card);
      if (price === null) return sum;
      return sum + (price * cardInfo.foilQuantity);
    }, 0);
  }, [allCards, language]);

  // Convert chapter filters to collection filters for export
  const collectionFilters: CollectionFilters = {
    foilMode: 'foil', // Special cards are always foil
    collectionMode: filters.collectionMode || 'master',
    playsetQuantity: filters.playsetQuantity || 4,
    showMode: filters.showMode,
    query: filters.query,
    colors: filters.colors,
    rarities: filters.rarities,
    types: filters.types,
    costs: filters.costs,
  };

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
            onClick={() => navigate('/collection')}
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
                {viewMode === 'list' ? (
                  <div className="columns-1 md:columns-2 xl:columns-3 2xl:columns-4 min-[2560px]:columns-5">
                    {section.cards.map((cardInfo) => (
                      <div key={cardInfo.card.id} className="break-inside-avoid">
                        <ChapterCardItem cardInfo={cardInfo} onCardClick={handleCardClick} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="columns-2 sm:columns-3 md:columns-4 lg:columns-5 xl:columns-6 2xl:columns-8 min-[2560px]:columns-9 gap-4">
                    {section.cards.map((cardInfo) => (
                      <div key={cardInfo.card.id} className="break-inside-avoid mb-4">
                        <ChapterCardImageItem cardInfo={cardInfo} onCardClick={handleCardClick} />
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
        setName={t.collection?.specialCategory || 'Spéciales'}
      />
    </div>
  );
}

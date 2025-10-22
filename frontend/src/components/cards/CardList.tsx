import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { cardService } from '@/services/cardService.ts';
import type { CardFilters, Card } from '@/types/card.types.ts';
import { SortOrder } from '@/types/card.types.ts';
import { CardItem } from './CardItem';
import { CardFiltersComponent } from './CardFilters';
import { ColorIcons } from './ColorIcon';
import { RarityIcon } from './RarityIcon';
import { InkCost } from './InkCost';
import { useLanguage } from '@/i18n/LanguageContext';

export function CardList() {
  const { language, t } = useLanguage();

  const [filters, setFilters] = useState<CardFilters>({
    language,
    limit: 40,
    offset: 0,
    sortOrder: SortOrder.ASC,
  });
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [allCards, setAllCards] = useState<Card[]>([]);

  // Update filters when language changes
  useEffect(() => {
    setFilters((prev) => ({ ...prev, language, offset: 0 }));
    setAllCards([]);
  }, [language]);

  // Fetch cards avec React Query
  const { data, isLoading, error } = useQuery({
    queryKey: ['cards', filters],
    queryFn: () => cardService.searchCards(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Accumulate cards when data changes
  useEffect(() => {
    if (data) {
      if (filters.offset === 0) {
        // New search or filter change - replace cards
        setAllCards(data.cards);
      } else {
        // Load more - append cards
        setAllCards(prev => [...prev, ...data.cards]);
      }
    }
  }, [data, filters.offset]);

  const handleFiltersChange = (newFilters: CardFilters) => {
    setFilters({ ...newFilters, limit: filters.limit, offset: 0 });
    setAllCards([]);
  };

  const handleResetFilters = () => {
    setFilters({
      language,
      limit: 40,
      offset: 0,
      sortOrder: SortOrder.ASC,
    });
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

  const handleLimitChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const newLimit = parseInt(event.target.value, 10);

    // Si on réduit le nombre de cartes, on les coupe immédiatement pour un feedback visuel
    if (newLimit < allCards.length) {
      setAllCards(prev => prev.slice(0, newLimit));
    }

    // Mettre à jour les filtres (déclenche une nouvelle requête)
    setFilters(prev => ({ ...prev, limit: newLimit, offset: 0 }));
  };

  const handleSortOrderToggle = () => {
    const newSortOrder = filters.sortOrder === SortOrder.ASC ? SortOrder.DESC : SortOrder.ASC;
    setFilters(prev => ({ ...prev, sortOrder: newSortOrder, offset: 0 }));
    setAllCards([]);
  };

  const handleCardClick = (card: Card) => {
    setSelectedCard(card);
  };

  const handleCloseModal = () => {
    setSelectedCard(null);
  };

  return (
    <div className="p-6 bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 min-h-screen">
      <div className="container mx-auto space-y-6">
        {/* Header */}
        <div className="text-center animate-fade-in">
          <h1 className="text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 mb-2 animate-pulse-subtle">
            {t.cardList.title}
          </h1>
          <p className="text-gray-300 text-lg">
            {t.cardList.subtitle}
          </p>
        </div>

        {/* Filtres */}
        <CardFiltersComponent
          filters={filters}
          onChange={handleFiltersChange}
          onReset={handleResetFilters}
        />

        {/* Résultats */}
        <div className="bg-gradient-to-br from-gray-800 via-gray-800 to-gray-700 rounded-xl p-6 shadow-2xl border border-gray-700">
          {/* Info */}
          <div className="mb-4 flex flex-col md:flex-row items-start justify-between gap-4">
            <div className="space-y-2 flex-1">
              <p className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400 font-semibold text-lg">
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

            <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
              <label htmlFor="cards-per-page" className="text-gray-400 text-sm whitespace-nowrap">
                {t.cardList.cardsPerPage} :
              </label>
              <select
                id="cards-per-page"
                value={filters.limit}
                onChange={handleLimitChange}
                className="bg-gray-700 text-white rounded px-3 py-1.5 border border-gray-600 focus:border-amber-500 focus:outline-none cursor-pointer hover:bg-gray-600 transition-colors"
              >
                <option value={40}>40</option>
                <option value={80}>80</option>
                <option value={120}>120</option>
                <option value={160}>160</option>
              </select>
              <button
                onClick={handleSortOrderToggle}
                className="bg-gray-700 text-white rounded border border-gray-600 hover:bg-gray-600 hover:border-amber-500 focus:border-amber-500 focus:outline-none cursor-pointer transition-colors px-3 py-1 text-xl"
                title={filters.sortOrder === SortOrder.ASC ? t.cardList.sortAsc : t.cardList.sortDesc}
                aria-label={filters.sortOrder === SortOrder.ASC ? t.cardList.changeSortToDesc : t.cardList.changeSortToAsc}
              >
                {filters.sortOrder === SortOrder.ASC ? '↑' : '↓'}
              </button>
            </div>
          </div>

          {/* Erreur */}
          {error && (
            <div className="p-4 bg-red-900/50 border border-red-600 rounded text-red-200 mb-4">
              {t.cardList.error}
            </div>
          )}

          {/* Grille de cartes */}
          {isLoading && allCards.length === 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-4">
              {[...Array(10)].map((_, i) => (
                <div
                  key={i}
                  className="aspect-[2/3] bg-gradient-to-br from-gray-700 via-gray-600 to-gray-700 rounded-xl animate-pulse shadow-lg"
                  style={{ animationDelay: `${i * 0.1}s` }}
                />
              ))}
            </div>
          ) : allCards.length > 0 ? (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-4">
                {allCards.map((card) => (
                  <div
                    key={card.id}
                    className="h-full"
                  >
                    <CardItem
                      card={card}
                      onClick={handleCardClick}
                    />
                  </div>
                ))}
              </div>

              {/* Bouton "Charger plus" */}
              {data && data.offset + data.limit < data.total && (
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
            </>
          ) : (
            <div className="text-center py-12 text-transparent bg-clip-text bg-gradient-to-r from-gray-400 to-gray-500 text-xl">
              {t.cardList.noResults}
            </div>
          )}
        </div>
      </div>

      {/* Modal de détails de carte */}
      {selectedCard && (
        <div
          className="fixed inset-0 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in"
          onClick={handleCloseModal}
        >
          <div
            className="bg-gradient-to-br from-gray-800 via-gray-800 to-gray-700 rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-amber-500/30 animate-scale-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-start mb-4">
              <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-yellow-300">
                {selectedCard.translations[0]?.fullName}
              </h2>
              <button
                onClick={handleCloseModal}
                className="text-gray-400 hover:text-amber-400 text-3xl transition-colors hover:rotate-90 transform duration-200"
              >
                ×
              </button>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              {/* Image */}
              <div>
                <img
                  src={selectedCard.translations[0]?.imageUrl}
                  alt={selectedCard.translations[0]?.fullName}
                  className="w-full rounded-lg"
                />
              </div>

              {/* Détails */}
              <div className="space-y-4 text-white">
                <div>
                  <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.type}</h3>
                  <p>{t.cardType[selectedCard.type]}</p>
                </div>

                <div>
                  <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.cost}</h3>
                  <InkCost cost={selectedCard.cost} size="lg" />
                </div>

                {selectedCard.colors.length > 0 && (
                  <div>
                    <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.colors}</h3>
                    <ColorIcons colors={selectedCard.colors} size="md" />
                  </div>
                )}

                <div className="grid grid-cols-3 gap-4">
                  {selectedCard.strength !== null && (
                    <div>
                      <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.strength}</h3>
                      <p>{selectedCard.strength}</p>
                    </div>
                  )}
                  {selectedCard.willpower !== null && (
                    <div>
                      <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.willpower}</h3>
                      <p>{selectedCard.willpower}</p>
                    </div>
                  )}
                  {selectedCard.lore !== null && (
                    <div>
                      <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.lore}</h3>
                      <p>{selectedCard.lore}</p>
                    </div>
                  )}
                </div>

                {selectedCard.translations[0]?.text && (
                  <div>
                    <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.text}</h3>
                    <p className="text-sm">{selectedCard.translations[0].text}</p>
                  </div>
                )}

                {selectedCard.translations[0]?.flavorText && (
                  <div>
                    <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.flavorText}</h3>
                    <p className="text-sm italic text-gray-300">
                      {selectedCard.translations[0].flavorText}
                    </p>
                  </div>
                )}

                <div>
                  <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.rarity}</h3>
                  <RarityIcon rarity={selectedCard.rarity} size="md" />
                </div>

                <div>
                  <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.set}</h3>
                  <p>{selectedCard.setCode} #{selectedCard.number}</p>
                </div>

                {selectedCard.subtypes.length > 0 && (
                  <div>
                    <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.subtypes}</h3>
                    <p>{selectedCard.subtypes.join(', ')}</p>
                  </div>
                )}

                {selectedCard.artists.length > 0 && (
                  <div>
                    <h3 className="font-bold text-gray-400 mb-1">{t.cardDetails.artists}</h3>
                    <p>{selectedCard.artists.join(', ')}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

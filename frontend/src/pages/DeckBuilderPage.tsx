import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { deckService } from '../services/deckService';
import { cardService } from '../services/cardService';
import { Header } from '../components/layout/Header';
import { useLanguage } from '../i18n/LanguageContext';
import { CardFiltersComponent } from '../components/cards/CardFilters';
import { DeckCardList } from '../components/decks/DeckCardList';
import { CardModal } from '../components/cards/CardModal';
import { ColorIcons, ColorIcon } from '../components/cards/ColorIcon';
import { CardStackIcon } from '../components/cards/CardStackIcon';
import { LORCANA_COLORS } from '../types/card.types';
import type { CardFilters, Card } from '../types/card.types';
import { CardRarity } from '../types/card.types';

// Component to handle card image loading
interface CardWithLoaderProps {
  card: Card;
  imageUrl: string;
  cardName: string;
  quantity: number;
  onAddCard: () => void;
  onViewCard: () => void;
}

function CardWithLoader({
  imageUrl,
  cardName,
  quantity,
  onAddCard,
  onViewCard
}: CardWithLoaderProps) {
  const [isLoaded, setIsLoaded] = useState(false);

  return (
    <div className="relative">
      <img
        src={imageUrl}
        alt={cardName}
        className="w-full rounded-lg shadow-lg hover:scale-105 transition-transform cursor-pointer"
        onClick={onAddCard}
        onLoad={() => setIsLoaded(true)}
      />
      {quantity > 0 && (
        <div className="absolute top-2 right-2 bg-purple-600 text-white rounded-full w-8 h-8 flex items-center justify-center font-bold shadow-lg">
          {quantity}
        </div>
      )}
      {isLoaded && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onViewCard();
          }}
          className="absolute bottom-2 right-2 bg-gray-800/90 hover:bg-gray-700 text-white rounded-full w-8 h-8 flex items-center justify-center shadow-lg transition"
          title="Voir la carte"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-5 h-5"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
        </button>
      )}
    </div>
  );
}

export function DeckBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const queryClient = useQueryClient();

  // Modal state for card preview
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);

  // Modal state for color confirmation
  const [colorConfirmCard, setColorConfirmCard] = useState<{ card: Card; newColors: string[] } | null>(null);

  // Modal state for edit deck
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editDeckName, setEditDeckName] = useState('');
  const [editDeckColors, setEditDeckColors] = useState<string[]>([]);

  // Accumulated cards for infinite scroll
  const [allCards, setAllCards] = useState<Card[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Sentinel ref for infinite scroll
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Fetch deck details
  const { data: deck, isLoading: deckLoading } = useQuery({
    queryKey: ['deck', id],
    queryFn: () => deckService.getDeckById(id!),
    enabled: !!id,
  });

  // Filters for available cards (based on deck colors and format)
  const [filters, setFilters] = useState<CardFilters>({
    language,
    limit: 40,
    offset: 0,
  });

  // Track if filters have been initialized to prevent reset on deck updates
  const filtersInitialized = useRef(false);
  const currentDeckId = useRef<string | undefined>(undefined);

  // Reset filtersInitialized when deck ID changes
  useEffect(() => {
    if (id !== currentDeckId.current) {
      filtersInitialized.current = false;
      currentDeckId.current = id;
    }
  }, [id]);

  // Update filters when deck is loaded (only once per deck)
  useEffect(() => {
    if (deck && !filtersInitialized.current) {
      setAllCards([]);
      setHasMore(true);
      setFilters({
        language,
        limit: 40,
        offset: 0,
        colors: deck.colors.length > 0 ? deck.colors : undefined,
        format: deck.format,
        rarities: [
          CardRarity.COMMON,
          CardRarity.UNCOMMON,
          CardRarity.RARE,
          CardRarity.SUPER_RARE,
          CardRarity.LEGENDARY,
        ],
      });
      filtersInitialized.current = true;
    }
  }, [deck, language]);

  // Fetch available cards
  const { data: cardsData, isLoading: cardsLoading } = useQuery({
    queryKey: ['cards', filters],
    queryFn: () => cardService.searchCards(filters),
  });

  // Update accumulated cards when new data arrives
  useEffect(() => {
    if (cardsData) {
      if (filters.offset === 0) {
        // Reset: new search or filter change
        setAllCards(cardsData.cards);
        setHasMore(cardsData.cards.length === filters.limit);
      } else {
        // Append: loading more cards
        setAllCards(prev => [...prev, ...cardsData.cards]);
        setHasMore(cardsData.cards.length === filters.limit);
        setIsLoadingMore(false);
      }
    }
  }, [cardsData, filters.offset, filters.limit]);

  // Handle filter changes and reset pagination
  const handleFiltersChange = (newFilters: CardFilters) => {
    // Reset pagination when filters change
    setFilters({ ...newFilters, offset: 0 });
    setAllCards([]);
    setHasMore(true);
  };

  // Infinite scroll with IntersectionObserver
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || isLoadingMore || cardsLoading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isLoadingMore) {
          setIsLoadingMore(true);
          setFilters(prev => ({
            ...prev,
            offset: prev.offset + prev.limit,
          }));
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(sentinel);

    return () => {
      observer.disconnect();
    };
  }, [hasMore, isLoadingMore, cardsLoading]);

  // Add card mutation
  const addCardMutation = useMutation({
    mutationFn: ({ cardId, quantity }: { cardId: string; quantity?: number }) =>
      deckService.addCardToDeck(id!, { cardId, quantity }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deck', id] });
    },
  });

  // Remove card mutation
  const removeCardMutation = useMutation({
    mutationFn: ({ cardId, quantity }: { cardId: string; quantity?: number }) =>
      deckService.removeCardFromDeck(id!, cardId, quantity),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deck', id] });
    },
  });

  // Update deck mutation
  const updateDeckMutation = useMutation({
    mutationFn: (data: { name?: string; colors?: string[] }) =>
      deckService.updateDeck(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deck', id] });
      setIsEditModalOpen(false);
    },
  });

  const handleAddCard = (cardId: string) => {
    if (!deck) return;

    // Find the card to add
    const card = allCards.find(c => c.id === cardId);
    if (!card) return;

    // Check if card has colors that are not in the deck
    const newColors = card.colors.filter(color => !deck.colors.includes(color));

    if (newColors.length > 0 && deck.colors.length > 0) {
      // Show confirmation modal
      const updatedColors = [...new Set([...deck.colors, ...newColors])].sort();
      setColorConfirmCard({ card, newColors: updatedColors });
    } else {
      // Add card directly
      addCardMutation.mutate({ cardId, quantity: 1 });
    }
  };

  const handleConfirmAddCardWithColors = async () => {
    if (!colorConfirmCard || !deck) return;

    try {
      // Update deck colors first
      await deckService.updateDeck(deck.id, { colors: colorConfirmCard.newColors });

      // Then add the card
      await addCardMutation.mutateAsync({ cardId: colorConfirmCard.card.id, quantity: 1 });

      // Refresh deck data
      queryClient.invalidateQueries({ queryKey: ['deck', id] });

      // Close modal
      setColorConfirmCard(null);
    } catch (error) {
      console.error('Error adding card with new colors:', error);
    }
  };

  const handleAddCardFromDeck = (cardId: string) => {
    // When adding from deck list, card is already in the deck
    // so we just increase the quantity without color check
    addCardMutation.mutate({ cardId, quantity: 1 });
  };

  const handleRemoveCard = (cardId: string, removeAll: boolean = false) => {
    if (removeAll) {
      removeCardMutation.mutate({ cardId });
    } else {
      removeCardMutation.mutate({ cardId, quantity: 1 });
    }
  };

  const handleResetFilters = () => {
    setAllCards([]);
    setHasMore(true);
    setFilters({
      language,
      limit: 40,
      offset: 0,
      colors: deck?.colors && deck.colors.length > 0 ? deck.colors : undefined,
      format: deck?.format,
      rarities: [
        CardRarity.COMMON,
        CardRarity.UNCOMMON,
        CardRarity.RARE,
        CardRarity.SUPER_RARE,
        CardRarity.LEGENDARY,
      ],
    });
  };

  const handleOpenEditModal = () => {
    if (!deck) return;
    setEditDeckName(deck.name);
    setEditDeckColors([...deck.colors]);
    setIsEditModalOpen(true);
  };

  const handleSubmitEditDeck = (e: React.FormEvent) => {
    e.preventDefault();
    if (editDeckName.trim()) {
      updateDeckMutation.mutate({
        name: editDeckName,
        colors: editDeckColors,
      });
    }
  };

  const toggleEditColor = (color: string) => {
    setEditDeckColors((prev) =>
      prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color]
    );
  };

  // Calculate total cards in deck
  const totalCards =
    deck?.deckCards.reduce((sum, deckCard) => sum + deckCard.quantity, 0) ?? 0;

  if (deckLoading) {
    return (
      <div className="min-h-screen bg-gray-900">
        <Header />
        <div className="container mx-auto px-4 py-8 text-center text-white">
          {t.cardList.loading}
        </div>
      </div>
    );
  }

  if (!deck) {
    return (
      <div className="min-h-screen bg-gray-900">
        <Header />
        <div className="container mx-auto px-4 py-8 text-center text-white">
          Deck not found
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <Header />

      <div className="container mx-auto px-4 py-8">
        {/* Deck header */}
        <div className="mb-6">
          <div className="flex items-center gap-4 mb-4">
            <Link
              to="/decks"
              className="text-purple-400 hover:text-purple-300 transition"
            >
              ← {t.nav.decks}
            </Link>
          </div>

          <div className="flex justify-between items-center">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl font-bold text-white">{deck.name}</h1>
                {deck.colors.length > 0 && (
                  <ColorIcons colors={deck.colors} size="md" />
                )}
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 text-gray-400">
                  <CardStackIcon className="w-4 h-4" />
                  <span>{totalCards} {t.decks.cards}</span>
                </div>
                <span
                  className={`px-3 py-1 rounded-lg text-sm font-semibold ${
                    deck.isValid
                      ? 'bg-green-900/50 text-green-400'
                      : 'bg-red-900/50 text-red-400'
                  }`}
                >
                  {deck.isValid ? t.decks.valid : t.decks.invalid}
                </span>
                <span className="px-3 py-1 bg-gray-700 text-gray-300 rounded-lg text-sm font-semibold">
                  {deck.format}
                </span>
              </div>
            </div>

            <button
              onClick={handleOpenEditModal}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition"
            >
              {t.decks.editDeck}
            </button>
          </div>
        </div>

        {/* 2-column layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Available cards */}
          <div className="lg:col-span-2 space-y-6">
            {/* Filters */}
            <CardFiltersComponent
              filters={filters}
              onChange={handleFiltersChange}
              onReset={handleResetFilters}
            />

            {/* Cards grid */}
            {cardsLoading && filters.offset === 0 ? (
              <div className="text-center text-white py-8">{t.cardList.loading}</div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-4 gap-4">
                  {allCards.map((card) => {
                    const deckCard = deck.deckCards.find((dc) => dc.cardId === card.id);
                    const quantity = deckCard?.quantity ?? 0;
                    const translation = card.translations[0];
                    const imageUrl = translation?.imageUrl || card.imageUrl;
                    const cardName = translation?.name ?? 'Card';

                    return (
                      <CardWithLoader
                        key={card.id}
                        card={card}
                        imageUrl={imageUrl}
                        cardName={cardName}
                        quantity={quantity}
                        onAddCard={() => handleAddCard(card.id)}
                        onViewCard={() => setSelectedCard(card)}
                      />
                    );
                  })}
                </div>

                {/* Sentinel for infinite scroll */}
                {hasMore && (
                  <div ref={sentinelRef} className="py-8 text-center">
                    {isLoadingMore && (
                      <div className="text-white">{t.cardList.loading}</div>
                    )}
                  </div>
                )}

                {!hasMore && allCards.length > 0 && (
                  <div className="text-center text-gray-400 py-4">
                    {t.cardList.noMoreCards || 'No more cards to load'}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Right: My Deck */}
          <div className="lg:sticky lg:top-4 lg:self-start">
            <DeckCardList
              deckCards={deck.deckCards}
              onRemoveCard={handleRemoveCard}
              onAddCard={handleAddCardFromDeck}
            />
          </div>
        </div>
      </div>

      {/* Card preview modal */}
      <CardModal
        card={selectedCard}
        onClose={() => setSelectedCard(null)}
        onAddCard={() => selectedCard && handleAddCard(selectedCard.id)}
      />

      {/* Color confirmation modal */}
      {colorConfirmCard && (
        <div
          className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"
          onClick={() => setColorConfirmCard(null)}
        >
          <div
            className="bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4 border-2 border-yellow-500"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-2xl font-bold text-yellow-400 mb-4 flex items-center gap-2">
              <span>⚠️</span>
              {t.decks.colorWarningTitle || 'Color Warning'}
            </h2>

            <p className="text-white mb-4">
              {t.decks.colorWarningMessage ||
                'This card has colors that are not in your deck. Adding this card will update your deck colors.'}
            </p>

            <div className="mb-4">
              <p className="text-gray-400 text-sm mb-2">
                {t.decks.newColors || 'New deck colors:'}
              </p>
              <ColorIcons colors={colorConfirmCard.newColors} size="md" />
            </div>

            <div className="flex gap-4">
              <button
                onClick={() => setColorConfirmCard(null)}
                className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition"
              >
                {t.common.cancel || 'Cancel'}
              </button>
              <button
                onClick={handleConfirmAddCardWithColors}
                className="flex-1 px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg transition"
              >
                {t.common.confirm || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit deck modal */}
      {isEditModalOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
          onClick={() => setIsEditModalOpen(false)}
        >
          <div
            className="bg-gray-800 rounded-lg p-8 max-w-md w-full mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-2xl font-bold text-white mb-6">{t.decks.editDeck}</h2>

            <form onSubmit={handleSubmitEditDeck} className="space-y-6">
              {/* Deck name */}
              <div>
                <label htmlFor="editDeckName" className="block text-sm font-medium text-gray-300 mb-2">
                  {t.decks.deckName}
                </label>
                <input
                  type="text"
                  id="editDeckName"
                  value={editDeckName}
                  onChange={(e) => setEditDeckName(e.target.value)}
                  placeholder={t.decks.deckNamePlaceholder}
                  className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none"
                  required
                />
              </div>

              {/* Color selection */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  {t.decks.selectColors}
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {LORCANA_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => toggleEditColor(color)}
                      className={`flex items-center justify-center p-3 rounded-lg transition ${
                        editDeckColors.includes(color)
                          ? 'bg-purple-600 ring-2 ring-purple-400'
                          : 'bg-gray-700 hover:bg-gray-600'
                      }`}
                    >
                      <ColorIcon color={color} size="lg" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Buttons */}
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={!editDeckName.trim() || updateDeckMutation.isPending}
                  className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {updateDeckMutation.isPending ? '...' : t.common.confirm}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

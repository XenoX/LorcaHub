import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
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
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { calculateDeckFormatValidity } from '../utils/deckValidation';
import { LORCANA_COLORS } from '../types/card.types';
import type { CardFilters, Card } from '../types/card.types';
import { CardRarity } from '../types/card.types';
import { DECK_ARCHETYPES } from '../types/deck.types';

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
  const [editDeckArchetypes, setEditDeckArchetypes] = useState<string[]>([]);

  // Accumulated cards for infinite scroll
  const [allCards, setAllCards] = useState<Card[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Sentinel ref for infinite scroll
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Debounce timer for deck modifications
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingModificationsRef = useRef<Array<{ type: 'add' | 'remove'; cardId: string; quantity?: number }>>([]);

  // Optimistic updates for instant UI feedback
  const [optimisticQuantities, setOptimisticQuantities] = useState<Record<string, number>>({});

  // Fetch deck details
  const { data: deck, isLoading: deckLoading } = useQuery({
    queryKey: ['deck', id, language],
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

  // Update language in filters when language changes
  useEffect(() => {
    setFilters(prev => ({
      ...prev,
      language,
      offset: 0,
    }));
    setAllCards([]);
    setHasMore(true);
  }, [language]);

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
            offset: (prev.offset ?? 0) + (prev.limit ?? 40),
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


  // Process pending modifications
  const processPendingModifications = async () => {
    const modifications = [...pendingModificationsRef.current];
    pendingModificationsRef.current = [];

    if (modifications.length === 0) return;

    try {
      // Group modifications by card and calculate net change
      const netChanges = modifications.reduce((acc, mod) => {
        if (!acc[mod.cardId]) {
          acc[mod.cardId] = { add: 0, remove: 0 };
        }
        if (mod.type === 'add') {
          acc[mod.cardId].add += mod.quantity || 1;
        } else {
          acc[mod.cardId].remove += mod.quantity || 1;
        }
        return acc;
      }, {} as Record<string, { add: number; remove: number }>);

      // Execute net changes
      for (const [cardId, changes] of Object.entries(netChanges)) {
        const netChange = changes.add - changes.remove;
        if (netChange > 0) {
          await deckService.addCardToDeck(id!, { cardId, quantity: netChange });
        } else if (netChange < 0) {
          await deckService.removeCardFromDeck(id!, cardId, Math.abs(netChange));
        }
      }

      // Refresh deck data once after all changes
      await queryClient.invalidateQueries({ queryKey: ['deck', id, language] });

      // Clear optimistic updates after server sync
      setOptimisticQuantities({});
    } catch (error) {
      console.error('Error processing pending modifications:', error);
      // On error, also clear optimistic updates to show real state
      setOptimisticQuantities({});
    }
  };

  // Debounce function for deck modifications
  const debounceDeckModification = (type: 'add' | 'remove', cardId: string, quantity?: number) => {
    const qtyToModify = quantity || 1;

    // Update optimistic quantities immediately for instant UI feedback
    setOptimisticQuantities((prev) => {
      const currentQty = prev[cardId] ?? (deck?.deckCards.find(dc => dc.cardId === cardId)?.quantity ?? 0);
      const newQty = type === 'add' ? currentQty + qtyToModify : Math.max(0, currentQty - qtyToModify);
      return { ...prev, [cardId]: newQty };
    });

    // Add modification to queue
    pendingModificationsRef.current.push({ type, cardId, quantity: qtyToModify });

    // Clear existing timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Set new timer
    debounceTimerRef.current = setTimeout(() => {
      processPendingModifications();
    }, 2000);
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      // Process remaining modifications immediately on unmount
      if (pendingModificationsRef.current.length > 0) {
        const modifications = [...pendingModificationsRef.current];
        pendingModificationsRef.current = [];

        // Group modifications by card and calculate net change
        const netChanges = modifications.reduce((acc, mod) => {
          if (!acc[mod.cardId]) {
            acc[mod.cardId] = { add: 0, remove: 0 };
          }
          if (mod.type === 'add') {
            acc[mod.cardId].add += mod.quantity || 1;
          } else {
            acc[mod.cardId].remove += mod.quantity || 1;
          }
          return acc;
        }, {} as Record<string, { add: number; remove: number }>);

        // Execute net changes synchronously
        for (const [cardId, changes] of Object.entries(netChanges)) {
          const netChange = changes.add - changes.remove;
          if (netChange > 0) {
            deckService.addCardToDeck(id!, { cardId, quantity: netChange });
          } else if (netChange < 0) {
            deckService.removeCardFromDeck(id!, cardId, Math.abs(netChange));
          }
        }
      }
    };
  }, [id]);

  // Update deck mutation
  const updateDeckMutation = useMutation({
    mutationFn: (data: { name?: string; colors?: string[]; archetypes?: string[] }) =>
      deckService.updateDeck(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deck', id, language] });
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
      // Add card directly with debounce
      debounceDeckModification('add', cardId, 1);
    }
  };

  const handleConfirmAddCardWithColors = async () => {
    if (!colorConfirmCard || !deck) return;

    try {
      // Update deck colors first
      await deckService.updateDeck(deck.id, { colors: colorConfirmCard.newColors });

      // Refresh deck data to update colors
      await queryClient.invalidateQueries({ queryKey: ['deck', id, language] });

      // Then add the card using debounce
      debounceDeckModification('add', colorConfirmCard.card.id, 1);

      // Close modal
      setColorConfirmCard(null);
    } catch (error) {
      console.error('Error adding card with new colors:', error);
    }
  };

  const handleAddCardFromDeck = (cardId: string) => {
    // When adding from deck list, card is already in the deck
    // so we just increase the quantity without color check
    debounceDeckModification('add', cardId, 1);
  };

  const handleRemoveCard = (cardId: string, removeAll: boolean = false) => {
    if (removeAll) {
      // For remove all, use optimistic quantity if available, otherwise use server quantity
      const deckCard = deck?.deckCards.find(dc => dc.cardId === cardId);
      if (deckCard) {
        const currentQuantity = optimisticQuantities[cardId] ?? deckCard.quantity;
        debounceDeckModification('remove', cardId, currentQuantity);
      }
    } else {
      debounceDeckModification('remove', cardId, 1);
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
    setEditDeckArchetypes([...deck.archetypes]);
    setIsEditModalOpen(true);
  };

  const handleSubmitEditDeck = (e: React.FormEvent) => {
    e.preventDefault();
    if (editDeckName.trim()) {
      updateDeckMutation.mutate({
        name: editDeckName,
        colors: editDeckColors,
        archetypes: editDeckArchetypes,
      });
    }
  };

  const toggleEditColor = (color: string) => {
    setEditDeckColors((prev) =>
      prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color]
    );
  };

  const toggleEditArchetype = (archetype: string) => {
    setEditDeckArchetypes((prev) =>
      prev.includes(archetype) ? prev.filter((a) => a !== archetype) : [...prev, archetype]
    );
  };

  // Create optimistic deck cards (use optimistic quantities if available)
  const optimisticDeckCards = deck?.deckCards.map(dc => ({
    ...dc,
    quantity: optimisticQuantities[dc.cardId] ?? dc.quantity
  })) ?? [];

  // Calculate total cards in deck with optimistic quantities
  const totalCards = optimisticDeckCards.reduce((sum, deckCard) => sum + deckCard.quantity, 0);

  // Calculate validity in both formats
  const { coreValid, infinityValid } = deck ? calculateDeckFormatValidity(deck) : { coreValid: false, infinityValid: false };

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
              <div className="space-y-2">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2 text-gray-400">
                    <CardStackIcon className="w-4 h-4" />
                    <span>{totalCards} {t.decks.cards}</span>
                  </div>

                  {/* CORE format validity */}
                  <span
                    className={`px-3 py-1 rounded-lg text-sm font-semibold flex items-center gap-1 ${
                      coreValid
                        ? 'bg-green-900/50 text-green-400'
                        : 'bg-red-900/50 text-red-400'
                    }`}
                  >
                    {coreValid ? '✓' : '✕'} CORE
                  </span>

                  {/* INFINITY format validity */}
                  <span
                    className={`px-3 py-1 rounded-lg text-sm font-semibold flex items-center gap-1 ${
                      infinityValid
                        ? 'bg-green-900/50 text-green-400'
                        : 'bg-red-900/50 text-red-400'
                    }`}
                  >
                    {infinityValid ? '✓' : '✕'} INFINITY
                  </span>
                </div>

                {/* Archetypes */}
                {deck.archetypes.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {deck.archetypes.map((archetype) => (
                      <span
                        key={archetype}
                        className="px-2 py-1 bg-amber-900/30 text-amber-400 rounded text-xs font-medium border border-amber-700/50"
                      >
                        {archetype}
                      </span>
                    ))}
                  </div>
                )}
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
                    const serverQuantity = deckCard?.quantity ?? 0;
                    // Use optimistic quantity if available, otherwise use server quantity
                    const quantity = optimisticQuantities[card.id] ?? serverQuantity;
                    const translation = card.translations.find(t => t.language === language) || card.translations[0];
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
                    {t.cardList.noMoreCards}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Right: My Deck */}
          <div className="lg:sticky lg:top-4 lg:self-start">
            <DeckCardList
              deckCards={optimisticDeckCards}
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
      <ConfirmDialog
        isOpen={!!colorConfirmCard}
        onClose={() => setColorConfirmCard(null)}
        onConfirm={handleConfirmAddCardWithColors}
        title={t.decks.colorWarningTitle || 'Color Warning'}
        message={
          t.decks.colorWarningMessage ||
          'This card has colors that are not in your deck. Adding this card will update your deck colors.'
        }
        confirmLabel={t.common.confirm || 'Confirm'}
        cancelLabel={t.common.cancel || 'Cancel'}
        variant="warning"
      >
        {colorConfirmCard && (
          <div>
            <p className="text-gray-400 text-sm mb-2">
              {t.decks.newColors || 'New deck colors:'}
            </p>
            <ColorIcons colors={colorConfirmCard.newColors} size="md" />
          </div>
        )}
      </ConfirmDialog>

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

              {/* Archetype selection */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  {t.decks.selectArchetypes || 'Archetypes (Optional)'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {DECK_ARCHETYPES.map((archetype) => (
                    <button
                      key={archetype}
                      type="button"
                      onClick={() => toggleEditArchetype(archetype)}
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                        editDeckArchetypes.includes(archetype)
                          ? 'bg-amber-600 ring-2 ring-amber-400 text-white'
                          : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                      }`}
                    >
                      {archetype}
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

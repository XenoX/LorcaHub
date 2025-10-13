import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { deckService } from '../services/deckService';
import { cardService } from '../services/cardService';
import { Header } from '../components/layout/Header';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { CardFiltersComponent } from '../components/cards/CardFilters';
import { DeckCardList } from '../components/decks/DeckCardList';
import { CardModal } from '../components/cards/CardModal';
import { ColorIcons, ColorIcon } from '../components/cards/ColorIcon';
import { CardStackIcon } from '../components/cards/CardStackIcon';
import { RarityIcon } from '../components/cards/RarityIcon';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { calculateDeckFormatValidity } from '../utils/deckValidation';
import { LORCANA_COLORS } from '../types/card.types';
import type { CardFilters, Card } from '../types/card.types';
import { CardRarity } from '../types/card.types';
import { DECK_ARCHETYPES } from '../types/deck.types';
import inkwellIcon from '../assets/icons/inkwell.svg';
import inkcostIcon from '../assets/icons/inkcost.svg';
import inkIcon from '../assets/icons/ink.svg';
import strengthIcon from '../assets/icons/strength.png';
import willpowerIcon from '../assets/icons/willpower.png';
import loreIcon from '../assets/icons/lore.png';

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

type TabType = 'edit' | 'view';

export function DeckBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // Tab state
  const [activeTab, setActiveTab] = useState<TabType>('view');

  // Collapsed sections in view tab
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set());

  // View mode for deck cards: 'stack', 'badge', or 'list'
  // Load from localStorage or default to 'stack'
  const [viewMode, setViewMode] = useState<'stack' | 'badge' | 'list'>(() => {
    const savedViewMode = localStorage.getItem('deckViewMode');
    return (savedViewMode as 'stack' | 'badge' | 'list') || 'stack';
  });

  // Hover state for card preview in list view
  const [hoveredCard, setHoveredCard] = useState<{ imageUrl: string; x: number; y: number } | null>(null);

  // Modal state for card preview
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);

  // Modal state for color confirmation
  const [colorConfirmCard, setColorConfirmCard] = useState<{ card: Card; newColors: string[] } | null>(null);

  // Modal state for edit deck
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editDeckName, setEditDeckName] = useState('');
  const [editDeckColors, setEditDeckColors] = useState<string[]>([]);
  const [editDeckArchetypes, setEditDeckArchetypes] = useState<string[]>([]);

  // State for actions dropdown menu
  const [isActionsMenuOpen, setIsActionsMenuOpen] = useState(false);

  // State for delete confirmation dialog
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Accumulated cards for infinite scroll
  const [allCards, setAllCards] = useState<Card[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Sentinel ref for infinite scroll
  const sentinelRef = useRef<HTMLDivElement>(null);

  // Debounce timer for deck modifications from deck list
  const deckListDebounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deckListPendingModificationsRef = useRef<Array<{ type: 'add' | 'remove'; cardId: string; quantity?: number }>>([]);

  // Optimistic updates for instant UI feedback
  const [optimisticQuantities, setOptimisticQuantities] = useState<Record<string, number>>({});

  // Track newly added cards for animation
  const [newlyAddedCards, setNewlyAddedCards] = useState<Set<string>>(new Set());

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

  // Save viewMode preference to localStorage
  useEffect(() => {
    localStorage.setItem('deckViewMode', viewMode);
  }, [viewMode]);

  // Reset filtersInitialized when deck ID changes
  useEffect(() => {
    if (id !== currentDeckId.current) {
      filtersInitialized.current = false;
      currentDeckId.current = id;
      // Also reset the cards list immediately
      setAllCards([]);
      setHasMore(true);
      // Remove all cards queries from cache to force a fresh fetch
      queryClient.removeQueries({ queryKey: ['cards'] });
    }
  }, [id, queryClient]);

  // Update filters when deck is loaded (only once per deck)
  useEffect(() => {
    if (deck && !filtersInitialized.current) {
      // Reset the card list and pagination
      setAllCards([]);
      setHasMore(true);

      // Initialize filters with deck's colors and format
      const newFilters: CardFilters = {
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
      };

      setFilters(newFilters);
      filtersInitialized.current = true;

      // Force query client to refetch cards with new filters
      queryClient.invalidateQueries({ queryKey: ['cards'] });
    }
  }, [deck, language, queryClient]);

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

  // Cleanup deck list modifications on unmount
  useEffect(() => {
    return () => {
      if (deckListDebounceTimerRef.current) {
        clearTimeout(deckListDebounceTimerRef.current);
      }
      // Process remaining modifications immediately on unmount
      if (deckListPendingModificationsRef.current.length > 0) {
        const modifications = [...deckListPendingModificationsRef.current];
        deckListPendingModificationsRef.current = [];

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

  // Close actions menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (isActionsMenuOpen) {
        const target = event.target as HTMLElement;
        if (!target.closest('.actions-menu-container')) {
          setIsActionsMenuOpen(false);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isActionsMenuOpen]);

  // Update deck mutation
  const updateDeckMutation = useMutation({
    mutationFn: (data: { name?: string; colors?: string[]; archetypes?: string[] }) =>
      deckService.updateDeck(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deck', id, language] });
      setIsEditModalOpen(false);
    },
  });

  // Duplicate deck handler
  const handleDuplicateDeck = async () => {
    if (!id) return;

    try {
      const newDeck = await deckService.duplicateDeck(id);
      // Invalidate decks list cache to refresh it
      queryClient.invalidateQueries({ queryKey: ['decks'] });
      // Navigate to the newly created deck
      navigate(`/decks/${newDeck.id}`);
    } catch (error) {
      console.error('Error duplicating deck:', error);
    }
  };

  // Delete deck handler
  const handleDeleteDeck = async () => {
    if (!id) return;

    try {
      await deckService.deleteDeck(id);
      // Invalidate decks list cache to refresh it
      queryClient.invalidateQueries({ queryKey: ['decks'] });
      // Navigate back to "My Decks" tab
      navigate('/decks?tab=myDecks');
    } catch (error) {
      console.error('Error deleting deck:', error);
    }
  };

  const handleAddCard = async (cardId: string) => {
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
      // Check if card already exists in deck
      const existingCard = deck.deckCards.find(dc => dc.cardId === cardId);
      const currentOptimisticQty = optimisticQuantities[cardId];

      // Card is considered "new" if:
      // 1. It doesn't exist in the deck at all, OR
      // 2. Its optimistic quantity is exactly 0 (was just removed visually)
      const cardAlreadyInDeck = (existingCard && existingCard.quantity > 0) || (currentOptimisticQty !== undefined && currentOptimisticQty > 0);
      const wasJustRemoved = currentOptimisticQty === 0;

      if (cardAlreadyInDeck && !wasJustRemoved) {
        // Card already exists in deck - use debounce
        // Update UI immediately
        setOptimisticQuantities((prev) => {
          const currentQty = prev[cardId] ?? (deck?.deckCards.find(dc => dc.cardId === cardId)?.quantity ?? 0);
          return { ...prev, [cardId]: currentQty + 1 };
        });

        // Add modification to queue
        deckListPendingModificationsRef.current.push({ type: 'add', cardId, quantity: 1 });

        // Clear existing timer
        if (deckListDebounceTimerRef.current) {
          clearTimeout(deckListDebounceTimerRef.current);
        }

        // Set new timer for 1 second
        deckListDebounceTimerRef.current = setTimeout(() => {
          processDeckListModifications();
        }, 1000);
      } else {
        // Card doesn't exist in deck yet - add immediately without debounce
        // Update UI immediately
        setOptimisticQuantities((prev) => {
          return { ...prev, [cardId]: 1 };
        });

        // Mark card as newly added for animation
        setNewlyAddedCards((prev) => new Set(prev).add(cardId));

        // Remove from newly added set after 2 seconds
        setTimeout(() => {
          setNewlyAddedCards((prev) => {
            const newSet = new Set(prev);
            newSet.delete(cardId);
            return newSet;
          });
        }, 2000);

        // Send update to server immediately
        try {
          await deckService.addCardToDeck(id!, { cardId, quantity: 1 });
          await queryClient.invalidateQueries({ queryKey: ['deck', id, language] });
          setOptimisticQuantities((prev) => {
            const { [cardId]: _, ...rest } = prev;
            return rest;
          });
        } catch (error) {
          console.error('Error adding card:', error);
          // Revert on error
          setOptimisticQuantities((prev) => {
            const { [cardId]: _, ...rest } = prev;
            return rest;
          });
        }
      }
    }
  };

  const handleConfirmAddCardWithColors = async () => {
    if (!colorConfirmCard || !deck) return;

    const cardId = colorConfirmCard.card.id;

    // Check if card already exists in deck
    const existingCard = deck.deckCards.find(dc => dc.cardId === cardId);
    const currentOptimisticQty = optimisticQuantities[cardId];

    // Card is considered "new" if:
    // 1. It doesn't exist in the deck at all, OR
    // 2. Its optimistic quantity is exactly 0 (was just removed visually)
    const cardAlreadyInDeck = (existingCard && existingCard.quantity > 0) || (currentOptimisticQty !== undefined && currentOptimisticQty > 0);
    const wasJustRemoved = currentOptimisticQty === 0;

    // Update UI immediately
    setOptimisticQuantities((prev) => {
      const currentQty = prev[cardId] ?? (deck?.deckCards.find(dc => dc.cardId === cardId)?.quantity ?? 0);
      return { ...prev, [cardId]: currentQty + 1 };
    });

    // Close modal
    const newColors = colorConfirmCard.newColors;
    setColorConfirmCard(null);

    try {
      // Update deck colors first
      await deckService.updateDeck(deck.id, { colors: newColors });

      // Refresh deck to update colors
      await queryClient.invalidateQueries({ queryKey: ['deck', id, language] });

      if (cardAlreadyInDeck && !wasJustRemoved) {
        // Card already exists - use debounce
        deckListPendingModificationsRef.current.push({ type: 'add', cardId, quantity: 1 });

        if (deckListDebounceTimerRef.current) {
          clearTimeout(deckListDebounceTimerRef.current);
        }

        deckListDebounceTimerRef.current = setTimeout(() => {
          processDeckListModifications();
        }, 1300);
      } else {
        // Card doesn't exist yet - add immediately
        // Mark card as newly added for animation
        setNewlyAddedCards((prev) => new Set(prev).add(cardId));

        // Remove from newly added set after 2 seconds
        setTimeout(() => {
          setNewlyAddedCards((prev) => {
            const newSet = new Set(prev);
            newSet.delete(cardId);
            return newSet;
          });
        }, 2000);

        await deckService.addCardToDeck(id!, { cardId, quantity: 1 });
        await queryClient.invalidateQueries({ queryKey: ['deck', id, language] });
        setOptimisticQuantities((prev) => {
          const { [cardId]: _, ...rest } = prev;
          return rest;
        });
      }
    } catch (error) {
      console.error('Error adding card with new colors:', error);
      // Revert on error
      setOptimisticQuantities((prev) => {
        const { [cardId]: _, ...rest } = prev;
        return rest;
      });
    }
  };

  // Process pending modifications for deck list operations
  const processDeckListModifications = async () => {
    const modifications = [...deckListPendingModificationsRef.current];
    deckListPendingModificationsRef.current = [];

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

      // After server sync, clean up newly added cards that are no longer in the deck
      const updatedDeck = await deckService.getDeckById(id!);
      setNewlyAddedCards((prev) => {
        const newSet = new Set(prev);
        // Remove cards from the set if they're not in the deck anymore
        newSet.forEach((cardId) => {
          const cardInDeck = updatedDeck.deckCards.find(dc => dc.cardId === cardId);
          if (!cardInDeck || cardInDeck.quantity === 0) {
            newSet.delete(cardId);
          }
        });
        return newSet;
      });

      // Clear optimistic updates after server sync
      setOptimisticQuantities({});
    } catch (error) {
      console.error('Error processing pending modifications:', error);
      // On error, refresh to show real state
      await queryClient.invalidateQueries({ queryKey: ['deck', id, language] });
      setOptimisticQuantities({});
    }
  };

  const handleAddCardFromDeck = (cardId: string) => {
    // When adding from deck list, card is already in the deck
    // Update UI immediately
    setOptimisticQuantities((prev) => {
      const currentQty = prev[cardId] ?? (deck?.deckCards.find(dc => dc.cardId === cardId)?.quantity ?? 0);
      return { ...prev, [cardId]: currentQty + 1 };
    });

    // Add modification to queue
    deckListPendingModificationsRef.current.push({ type: 'add', cardId, quantity: 1 });

    // Clear existing timer
    if (deckListDebounceTimerRef.current) {
      clearTimeout(deckListDebounceTimerRef.current);
    }

    // Set new timer for 1 second
    deckListDebounceTimerRef.current = setTimeout(() => {
      processDeckListModifications();
    }, 1000);
  };

  const handleRemoveCard = (cardId: string, removeAll: boolean = false) => {
    const deckCard = deck?.deckCards.find(dc => dc.cardId === cardId);
    if (!deckCard) return;

    const currentQuantity = optimisticQuantities[cardId] ?? deckCard.quantity;
    const quantityToRemove = removeAll ? currentQuantity : 1;
    const newQty = Math.max(0, currentQuantity - quantityToRemove);

    // Update UI immediately
    setOptimisticQuantities((prev) => {
      return { ...prev, [cardId]: newQty };
    });

    // If quantity reaches 0, remove from newly added cards set
    if (newQty === 0) {
      setNewlyAddedCards((prev) => {
        const newSet = new Set(prev);
        newSet.delete(cardId);
        return newSet;
      });
    }

    // Add modification to queue
    deckListPendingModificationsRef.current.push({ type: 'remove', cardId, quantity: quantityToRemove });

    // Clear existing timer
    if (deckListDebounceTimerRef.current) {
      clearTimeout(deckListDebounceTimerRef.current);
    }

    // Set new timer for 1 second
    deckListDebounceTimerRef.current = setTimeout(() => {
      processDeckListModifications();
    }, 1000);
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
  // Filter out cards with quantity 0 to remove them visually immediately
  const optimisticDeckCards = deck?.deckCards
    .map(dc => ({
      ...dc,
      quantity: optimisticQuantities[dc.cardId] ?? dc.quantity
    }))
    .filter(dc => dc.quantity > 0) ?? [];

  // Calculate total cards in deck with optimistic quantities
  const totalCards = optimisticDeckCards.reduce((sum, deckCard) => sum + deckCard.quantity, 0);

  // Calculate validity in both formats
  const { coreValid, infinityValid } = deck ? calculateDeckFormatValidity(deck) : { coreValid: false, infinityValid: false };

  // Check if user is the owner of the deck
  const isOwner = user && deck && deck.userId === user.id;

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

      <div className="container mx-auto px-0 py-8">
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

            {/* Actions dropdown menu */}
            <div className="relative actions-menu-container">
              <button
                onClick={() => setIsActionsMenuOpen(!isActionsMenuOpen)}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition flex items-center gap-2"
              >
                Actions
                <svg
                  className={`w-4 h-4 transition-transform ${isActionsMenuOpen ? 'rotate-180' : ''}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Dropdown menu */}
              {isActionsMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-gray-800 rounded-lg shadow-lg border border-gray-700 z-50">
                  <div className="py-1">
                    {/* Export - always visible */}
                    <button
                      onClick={() => {
                        setIsActionsMenuOpen(false);
                        // TODO: Implement export functionality
                        console.log('Export deck');
                      }}
                      className="w-full px-4 py-2 text-left text-white hover:bg-gray-700 transition flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                      </svg>
                      Exporter
                    </button>

                    {/* Share - always visible */}
                    <button
                      onClick={() => {
                        setIsActionsMenuOpen(false);
                        // TODO: Implement share functionality
                        console.log('Share deck');
                      }}
                      className="w-full px-4 py-2 text-left text-white hover:bg-gray-700 transition flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                      </svg>
                      Partager
                    </button>

                    {/* Duplicate - only if logged in */}
                    {user && (
                      <button
                        onClick={() => {
                          setIsActionsMenuOpen(false);
                          handleDuplicateDeck();
                        }}
                        className="w-full px-4 py-2 text-left text-white hover:bg-gray-700 transition flex items-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                        Dupliquer
                      </button>
                    )}

                    {/* Edit - only for owner */}
                    {isOwner && (
                      <>
                        <hr className="my-1 border-gray-700" />
                        <button
                          onClick={() => {
                            setIsActionsMenuOpen(false);
                            handleOpenEditModal();
                          }}
                          className="w-full px-4 py-2 text-left text-white hover:bg-gray-700 transition flex items-center gap-2"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                          Modifier
                        </button>

                        {/* Delete - only for owner */}
                        <button
                          onClick={() => {
                            setIsActionsMenuOpen(false);
                            setShowDeleteConfirm(true);
                          }}
                          className="w-full px-4 py-2 text-left text-red-400 hover:bg-gray-700 transition flex items-center gap-2"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                          Supprimer
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tabs - only show if user is owner */}
        {isOwner && (
          <div className="flex gap-4 mb-6">
            <button
              onClick={() => setActiveTab('view')}
              className={`px-6 py-3 rounded-lg font-semibold transition flex items-center gap-2 ${
                activeTab === 'view'
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
              }`}
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                />
              </svg>
              {t.decks.viewTab}
            </button>
            <button
              onClick={() => setActiveTab('edit')}
              className={`px-6 py-3 rounded-lg font-semibold transition flex items-center gap-2 ${
                activeTab === 'edit'
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
              }`}
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                />
              </svg>
              {t.decks.editTab}
            </button>
          </div>
        )}

        {/* View tab - Show cards with images and statistics */}
        {activeTab === 'view' && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Left: Card images (75%) */}
            <div className="lg:col-span-3">
              <div className="bg-gray-800 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-white">{t.decks.deckCards}</h2>
                  <div className="flex items-center gap-2">
                    {/* Stack view button */}
                    <button
                      onClick={() => setViewMode('stack')}
                      className={`p-2 rounded transition ${
                        viewMode === 'stack'
                          ? 'bg-purple-600 text-white'
                          : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                      }`}
                      title="Vue empilée"
                    >
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                        <rect x="4" y="3" width="16" height="2.5" rx="0.5" />
                        <rect x="4" y="7" width="16" height="2.5" rx="0.5" />
                        <rect x="4" y="11" width="16" height="10" rx="1" />
                      </svg>
                    </button>
                    {/* Badge view button */}
                    <button
                      onClick={() => setViewMode('badge')}
                      className={`p-2 rounded transition ${
                        viewMode === 'badge'
                          ? 'bg-purple-600 text-white'
                          : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                      }`}
                      title="Vue avec badge"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                      </svg>
                    </button>
                    {/* List view button */}
                    <button
                      onClick={() => setViewMode('list')}
                      className={`p-2 rounded transition ${
                        viewMode === 'list'
                          ? 'bg-purple-600 text-white'
                          : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                      }`}
                      title="Vue liste"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                      </svg>
                    </button>
                  </div>
                </div>
                {optimisticDeckCards.length === 0 ? (
                  <div className="text-center text-gray-400 py-12">
                    {t.decks.noDeckCards}
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Segment cards by type */}
                    {[
                      { type: 'CHARACTER', label: t.cardType.CHARACTER, isSong: false },
                      { type: 'ITEM', label: t.cardType.ITEM, isSong: false },
                      { type: 'LOCATION', label: t.cardType.LOCATION, isSong: false },
                      { type: 'ACTION', label: t.cardType.ACTION, isSong: false },
                      { type: 'ACTION', label: t.cardType.SONG, isSong: true },
                    ].map(({ type, label, isSong }) => {
                      const cardsOfType = optimisticDeckCards
                        .filter((dc) => {
                          // Check if card is of the right type
                          if (dc.card.type !== type) return false;

                          // For ACTION type, separate songs from regular actions
                          if (type === 'ACTION') {
                            const hasSongSubtype = dc.card.subtypes?.some(s => s.toLowerCase() === 'song');
                            return isSong ? hasSongSubtype : !hasSongSubtype;
                          }

                          return true;
                        })
                        .sort((a, b) => {
                          // Sort by cost (ascending)
                          if (a.card.cost !== b.card.cost) {
                            return a.card.cost - b.card.cost;
                          }

                          // Then by fullName (alphabetical)
                          const aTranslation = a.card.translations.find(t => t.language === language) || a.card.translations[0];
                          const bTranslation = b.card.translations.find(t => t.language === language) || b.card.translations[0];
                          const aFullName = aTranslation?.fullName || '';
                          const bFullName = bTranslation?.fullName || '';
                          return aFullName.localeCompare(bFullName);
                        });

                      if (cardsOfType.length === 0) return null;

                      const sectionKey = `${type}-${isSong}`;
                      const isCollapsed = collapsedSections.has(sectionKey);

                      const toggleSection = () => {
                        setCollapsedSections(prev => {
                          const newSet = new Set(prev);
                          if (newSet.has(sectionKey)) {
                            newSet.delete(sectionKey);
                          } else {
                            newSet.add(sectionKey);
                          }
                          return newSet;
                        });
                      };

                      return (
                        <div key={sectionKey}>
                          {/* Type separator with collapse button */}
                          <button
                            onClick={toggleSection}
                            className="w-full flex items-center gap-2 mb-4 hover:opacity-80 transition cursor-pointer"
                          >
                            <div className="flex-1 h-px bg-gray-600"></div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-gray-400 uppercase">{label}</span>
                              <svg
                                className={`w-4 h-4 text-gray-400 transition-transform ${isCollapsed ? '' : 'rotate-90'}`}
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path d="M9 5l7 7-7 7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                            </div>
                            <div className="flex-1 h-px bg-gray-600"></div>
                          </button>

                          {/* Cards display - changes based on view mode */}
                          {!isCollapsed && (
                            <>
                              {viewMode === 'list' ? (
                                /* List view - 4 cards per row */
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
                                  {cardsOfType.map((deckCard) => {
                                    const translation = deckCard.card.translations.find(t => t.language === language) || deckCard.card.translations[0];
                                    const imageUrl = translation?.imageUrl || deckCard.card.imageUrl;
                                    const cardName = translation?.name ?? 'Card';
                                    const quantity = deckCard.quantity;

                                    // Calculate card border style based on colors
                                    const COLOR_MAP: Record<string, string> = {
                                      Amber: '#FBBF24',
                                      Amethyst: '#A855F7',
                                      Emerald: '#10B981',
                                      Ruby: '#EF4444',
                                      Sapphire: '#3B82F6',
                                      Steel: '#6B7280',
                                    };

                                    const getCardBorderStyle = (colors: string[]) => {
                                      if (colors.length === 0) {
                                        return {
                                          border: '2px solid #4B5563',
                                          backgroundColor: '#1F2937'
                                        };
                                      }

                                      if (colors.length === 1) {
                                        const color = COLOR_MAP[colors[0]] || '#4B5563';
                                        return {
                                          border: `2px solid ${color}`,
                                          backgroundColor: '#1F2937'
                                        };
                                      }

                                      const color1 = COLOR_MAP[colors[0]] || '#4B5563';
                                      const color2 = COLOR_MAP[colors[1]] || '#4B5563';
                                      return {
                                        border: '2px solid transparent',
                                        backgroundImage: `linear-gradient(#1F2937, #1F2937), linear-gradient(135deg, ${color1}, ${color2})`,
                                        backgroundOrigin: 'border-box',
                                        backgroundClip: 'padding-box, border-box',
                                      };
                                    };

                                    const borderStyle = getCardBorderStyle(deckCard.card.colors);

                                    const handleMouseEnter = (e: React.MouseEvent) => {
                                      setHoveredCard({
                                        imageUrl,
                                        x: e.clientX,
                                        y: e.clientY,
                                      });
                                    };

                                    const handleMouseMove = (e: React.MouseEvent) => {
                                      if (hoveredCard && hoveredCard.imageUrl === imageUrl) {
                                        setHoveredCard({
                                          imageUrl,
                                          x: e.clientX,
                                          y: e.clientY,
                                        });
                                      }
                                    };

                                    const handleMouseLeave = () => {
                                      setHoveredCard(null);
                                    };

                                    return (
                                      <div
                                        key={deckCard.cardId}
                                        className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-700 transition cursor-pointer"
                                        style={borderStyle}
                                        onClick={() => setSelectedCard(deckCard.card)}
                                        onMouseEnter={handleMouseEnter}
                                        onMouseMove={handleMouseMove}
                                        onMouseLeave={handleMouseLeave}
                                      >
                                        {/* Ink cost */}
                                        <div className="flex-shrink-0 relative">
                                          <img
                                            src={deckCard.card.inkwell ? inkwellIcon : inkcostIcon}
                                            alt="Cost"
                                            className="w-8 h-8"
                                          />
                                          <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white">
                                            {deckCard.card.cost}
                                          </span>
                                        </div>

                                        {/* Card name */}
                                        <div className="flex-1 min-w-0">
                                          <p className="text-white text-sm font-medium truncate">
                                            {cardName}
                                          </p>
                                          {translation?.version && (
                                            <p className="text-gray-400 text-xs truncate">
                                              {translation.version}
                                            </p>
                                          )}
                                        </div>

                                        {/* Quantity display (read-only) */}
                                        <span className={`font-bold text-sm ${quantity > 4 ? 'text-orange-500' : 'text-white'}`}>
                                          {quantity}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                /* Grid view (stack or badge) */
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
                                  {cardsOfType.map((deckCard) => {
                                    const translation = deckCard.card.translations.find(t => t.language === language) || deckCard.card.translations[0];
                                    const imageUrl = translation?.imageUrl || deckCard.card.imageUrl;
                                    const cardName = translation?.name ?? 'Card';
                                    const quantity = deckCard.quantity;

                                    // Calculate badge color based on quantity
                                    const getBadgeColor = (qty: number) => {
                                      if (qty === 1) return 'bg-blue-600';
                                      if (qty === 2) return 'bg-purple-600';
                                      if (qty === 3) return 'bg-violet-600';
                                      if (qty >= 4) return 'bg-amber-600';
                                      return 'bg-purple-600';
                                    };

                                    if (viewMode === 'stack') {
                                      // Stack view: show multiple images stacked vertically
                                      const stackOffset = 20;
                                      const totalStackHeight = stackOffset * (quantity - 1);

                                      return (
                                        <div
                                          key={deckCard.cardId}
                                          className="relative w-full"
                                          style={{
                                            paddingTop: `calc(140% + ${totalStackHeight}px)`,
                                          }}
                                        >
                                          {Array.from({ length: quantity }).map((_, index) => (
                                            <img
                                              key={index}
                                              src={imageUrl}
                                              alt={`${cardName} ${index + 1}`}
                                              className="absolute top-0 left-0 w-full rounded-lg shadow-lg transition-transform hover:scale-105 cursor-pointer"
                                              style={{
                                                top: `${index * stackOffset}px`,
                                                zIndex: index + 1,
                                              }}
                                              onClick={() => setSelectedCard(deckCard.card)}
                                            />
                                          ))}
                                        </div>
                                      );
                                    } else {
                                      // Badge view: single image with quantity badge
                                      return (
                                        <div key={deckCard.cardId} className="relative group">
                                          <img
                                            src={imageUrl}
                                            alt={cardName}
                                            className="w-full rounded-lg shadow-lg transition-transform group-hover:scale-105 cursor-pointer"
                                            onClick={() => setSelectedCard(deckCard.card)}
                                          />
                                          <div className={`absolute top-2 right-2 ${getBadgeColor(quantity)} text-white rounded-full w-10 h-10 flex items-center justify-center font-bold shadow-lg z-20 text-lg`}>
                                            {quantity}
                                          </div>
                                        </div>
                                      );
                                    }
                                  })}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Advanced statistics (25%) */}
            <div className="lg:col-span-1">
              <div className="bg-gray-800 rounded-lg p-6 space-y-4 max-h-[calc(100vh-200px)] overflow-y-auto">
                <h2 className="text-xl font-bold text-white sticky top-0 bg-gray-800 pb-2 z-10">{t.decks.statistics}</h2>

                {/* Total cards */}
                <div>
                  <div className="flex items-center gap-2 text-sm text-gray-400 mb-1">
                    <CardStackIcon className="w-4 h-4" />
                    <span>{t.decks.totalCards}</span>
                  </div>
                  <div className="text-2xl font-bold text-white">{totalCards} / 60</div>
                  <div className="w-full bg-gray-700 rounded-full h-2 mt-2">
                    <div
                      className={`h-2 rounded-full ${totalCards >= 60 ? 'bg-green-500' : 'bg-amber-500'}`}
                      style={{ width: `${Math.min((totalCards / 60) * 100, 100)}%` }}
                    />
                  </div>
                </div>

                {/* Basic stats */}
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" strokeWidth="2" strokeLinecap="round"/>
                      </svg>
                      <span className="text-gray-400">{t.decks.characters}</span>
                    </div>
                    <span className="text-white font-semibold">
                      {optimisticDeckCards.filter(dc => dc.card.type === 'CHARACTER').reduce((sum, dc) => sum + dc.quantity, 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path d="M13 10V3L4 14h7v7l9-11h-7z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <span className="text-gray-400">{t.decks.actions}</span>
                    </div>
                    <span className="text-white font-semibold">
                      {optimisticDeckCards.filter(dc => dc.card.type === 'ACTION').reduce((sum, dc) => sum + dc.quantity, 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <circle cx="12" cy="12" r="10" strokeWidth="2"/>
                        <circle cx="12" cy="12" r="3" fill="currentColor"/>
                      </svg>
                      <span className="text-gray-400">{t.decks.items}</span>
                    </div>
                    <span className="text-white font-semibold">
                      {optimisticDeckCards.filter(dc => dc.card.type === 'ITEM').reduce((sum, dc) => sum + dc.quantity, 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <span className="text-gray-400">{t.decks.locations}</span>
                    </div>
                    <span className="text-white font-semibold">
                      {optimisticDeckCards.filter(dc => dc.card.type === 'LOCATION').reduce((sum, dc) => sum + dc.quantity, 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <img src={inkwellIcon} alt="Inkable" className="w-4 h-4" />
                      <span className="text-gray-400">{t.decks.inkableCards}</span>
                    </div>
                    <span className="text-white font-semibold">
                      {optimisticDeckCards.filter(dc => dc.card.inkwell).reduce((sum, dc) => sum + dc.quantity, 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <img src={inkcostIcon} alt="Non-inkable" className="w-4 h-4" />
                      <span className="text-gray-400">{t.decks.nonInkableCards}</span>
                    </div>
                    <span className="text-white font-semibold">
                      {optimisticDeckCards.filter(dc => !dc.card.inkwell).reduce((sum, dc) => sum + dc.quantity, 0)}
                    </span>
                  </div>
                </div>

                {/* Average cost */}
                <div>
                  <div className="flex items-center gap-2 text-sm text-gray-400 mb-1">
                    <img src={inkIcon} alt="Average cost" className="w-4 h-4" />
                    <span>{t.decks.averageCost}</span>
                  </div>
                  <div className="text-lg font-bold text-white">
                    {totalCards > 0
                      ? (optimisticDeckCards.reduce((sum, dc) => sum + dc.card.cost * dc.quantity, 0) / totalCards).toFixed(1)
                      : '0.0'}
                  </div>
                </div>

                {/* Cost curve */}
                <div>
                  <div className="text-sm font-semibold text-gray-300 mb-2">{t.decks.costCurve}</div>
                  <div className="grid grid-cols-8 gap-1">
                    {[0, 1, 2, 3, 4, 5, 6, 7].map((cost) => {
                      const count = optimisticDeckCards.reduce((sum, dc) => {
                        const cardCost = dc.card.cost;
                        if (cost === 7) {
                          return cardCost >= 7 ? sum + dc.quantity : sum;
                        }
                        return cardCost === cost ? sum + dc.quantity : sum;
                      }, 0);

                      const maxCount = Math.max(...[0, 1, 2, 3, 4, 5, 6, 7].map(c =>
                        optimisticDeckCards.reduce((sum, dc) => {
                          const cardCost = dc.card.cost;
                          if (c === 7) return cardCost >= 7 ? sum + dc.quantity : sum;
                          return cardCost === c ? sum + dc.quantity : sum;
                        }, 0)
                      ));

                      const heightPercent = maxCount > 0 ? (count / maxCount) * 100 : 0;

                      return (
                        <div key={cost} className="flex flex-col items-center">
                          <div className="w-full h-[50px] bg-gray-700 rounded-sm flex items-end">
                            <div
                              className="bg-purple-500 w-full rounded-sm transition-all"
                              style={{ height: `${heightPercent}%` }}
                            ></div>
                          </div>
                          <span className="text-[10px] text-gray-400 mt-1">{cost === 7 ? '7+' : cost}</span>
                          <span className="text-[10px] text-white font-semibold">{count}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Character averages */}
                {(() => {
                  const charactersCount = optimisticDeckCards.filter(dc => dc.card.type === 'CHARACTER').reduce((sum, dc) => sum + dc.quantity, 0);
                  if (charactersCount === 0) return null;

                  const avgStrength = (optimisticDeckCards
                    .filter(dc => dc.card.type === 'CHARACTER' && dc.card.strength !== null)
                    .reduce((sum, dc) => sum + (dc.card.strength || 0) * dc.quantity, 0) / charactersCount).toFixed(1);

                  const avgWillpower = (optimisticDeckCards
                    .filter(dc => dc.card.type === 'CHARACTER' && dc.card.willpower !== null)
                    .reduce((sum, dc) => sum + (dc.card.willpower || 0) * dc.quantity, 0) / charactersCount).toFixed(1);

                  const avgLore = (optimisticDeckCards
                    .filter(dc => dc.card.type === 'CHARACTER' && dc.card.lore !== null)
                    .reduce((sum, dc) => sum + (dc.card.lore || 0) * dc.quantity, 0) / charactersCount).toFixed(1);

                  return (
                    <div>
                      <hr className="mx-auto w-3/4 border-gray-700 mb-4" />
                      <div className="text-sm font-semibold text-gray-300 mb-2">{t.decks.characterAverages}</div>
                      <div className="grid grid-cols-3 gap-3 text-sm">
                        <div className="flex items-center justify-center gap-1">
                          <img src={strengthIcon} alt="Strength" className="w-5 h-5" />
                          <span className="text-white font-semibold">{avgStrength}</span>
                        </div>
                        <div className="flex items-center justify-center gap-1">
                          <img src={willpowerIcon} alt="Willpower" className="w-5 h-5" />
                          <span className="text-white font-semibold">{avgWillpower}</span>
                        </div>
                        <div className="flex items-center justify-center gap-1">
                          <img src={loreIcon} alt="Lore" className="w-5 h-5" />
                          <span className="text-white font-semibold">{avgLore}</span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Keywords */}
                {(() => {
                  const keywords: Record<string, number> = {
                    rush: 0, ward: 0, evasive: 0, shift: 0, reckless: 0,
                    support: 0, challenger: 0, singer: 0, bodyguard: 0, resist: 0, vanish: 0
                  };

                  const hasKeywordAtLineStart = (text: string, keyword: string): boolean => {
                    const pattern = new RegExp(`(^|\\n)${keyword}(?:\\s|$)`, 'm');
                    return pattern.test(text);
                  };

                  const hasKeywordWithValue = (text: string, keyword: string): boolean => {
                    const pattern = new RegExp(`(^|\\n)${keyword}\\s*[+]?\\d`, 'm');
                    return pattern.test(text);
                  };

                  optimisticDeckCards.forEach((dc) => {
                    const translation = dc.card.translations.find(t => t.language === language) || dc.card.translations[0];
                    const text = translation?.text || '';

                    if (hasKeywordAtLineStart(text, t.decks.keywordSearchTerms.rush)) keywords.rush += dc.quantity;
                    if (hasKeywordAtLineStart(text, t.decks.keywordSearchTerms.ward)) keywords.ward += dc.quantity;
                    if (hasKeywordAtLineStart(text, t.decks.keywordSearchTerms.evasive)) keywords.evasive += dc.quantity;
                    if (hasKeywordAtLineStart(text, t.decks.keywordSearchTerms.reckless)) keywords.reckless += dc.quantity;
                    if (hasKeywordAtLineStart(text, t.decks.keywordSearchTerms.bodyguard)) keywords.bodyguard += dc.quantity;
                    if (hasKeywordAtLineStart(text, t.decks.keywordSearchTerms.vanish)) keywords.vanish += dc.quantity;
                    if (hasKeywordWithValue(text, t.decks.keywordSearchTerms.shift)) keywords.shift += dc.quantity;
                    if (hasKeywordWithValue(text, t.decks.keywordSearchTerms.challenger)) keywords.challenger += dc.quantity;
                    if (hasKeywordWithValue(text, t.decks.keywordSearchTerms.support)) keywords.support += dc.quantity;
                    if (hasKeywordWithValue(text, t.decks.keywordSearchTerms.singer)) keywords.singer += dc.quantity;
                    if (hasKeywordWithValue(text, t.decks.keywordSearchTerms.resist)) keywords.resist += dc.quantity;
                  });

                  const hasKeywords = Object.values(keywords).some(count => count > 0);
                  if (!hasKeywords) return null;

                  return (
                    <div>
                      <hr className="mx-auto w-3/4 border-gray-700 mb-4" />
                      <div className="text-sm font-semibold text-gray-300 mb-2">{t.decks.keywords}</div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {keywords.rush > 0 && (
                          <div className="flex justify-between">
                            <span className="text-gray-400">{t.decks.keywordRush}</span>
                            <span className="text-white font-semibold">{keywords.rush}</span>
                          </div>
                        )}
                        {keywords.ward > 0 && (
                          <div className="flex justify-between">
                            <span className="text-gray-400">{t.decks.keywordWard}</span>
                            <span className="text-white font-semibold">{keywords.ward}</span>
                          </div>
                        )}
                        {keywords.evasive > 0 && (
                          <div className="flex justify-between">
                            <span className="text-gray-400">{t.decks.keywordEvasive}</span>
                            <span className="text-white font-semibold">{keywords.evasive}</span>
                          </div>
                        )}
                        {keywords.shift > 0 && (
                          <div className="flex justify-between">
                            <span className="text-gray-400">{t.decks.keywordShift}</span>
                            <span className="text-white font-semibold">{keywords.shift}</span>
                          </div>
                        )}
                        {keywords.challenger > 0 && (
                          <div className="flex justify-between">
                            <span className="text-gray-400">{t.decks.keywordChallenger}</span>
                            <span className="text-white font-semibold">{keywords.challenger}</span>
                          </div>
                        )}
                        {keywords.support > 0 && (
                          <div className="flex justify-between">
                            <span className="text-gray-400">{t.decks.keywordSupport}</span>
                            <span className="text-white font-semibold">{keywords.support}</span>
                          </div>
                        )}
                        {keywords.reckless > 0 && (
                          <div className="flex justify-between">
                            <span className="text-gray-400">{t.decks.keywordReckless}</span>
                            <span className="text-white font-semibold">{keywords.reckless}</span>
                          </div>
                        )}
                        {keywords.singer > 0 && (
                          <div className="flex justify-between">
                            <span className="text-gray-400">{t.decks.keywordSinger}</span>
                            <span className="text-white font-semibold">{keywords.singer}</span>
                          </div>
                        )}
                        {keywords.bodyguard > 0 && (
                          <div className="flex justify-between">
                            <span className="text-gray-400">{t.decks.keywordBodyguard}</span>
                            <span className="text-white font-semibold">{keywords.bodyguard}</span>
                          </div>
                        )}
                        {keywords.resist > 0 && (
                          <div className="flex justify-between">
                            <span className="text-gray-400">{t.decks.keywordResist}</span>
                            <span className="text-white font-semibold">{keywords.resist}</span>
                          </div>
                        )}
                        {keywords.vanish > 0 && (
                          <div className="flex justify-between">
                            <span className="text-gray-400">{t.decks.keywordVanish}</span>
                            <span className="text-white font-semibold">{keywords.vanish}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* Character subtypes */}
                {(() => {
                  const subtypes: Record<string, number> = {};
                  optimisticDeckCards.forEach((dc) => {
                    if (dc.card.type === 'CHARACTER' && dc.card.subtypes && dc.card.subtypes.length > 0) {
                      dc.card.subtypes.forEach((subtype) => {
                        subtypes[subtype] = (subtypes[subtype] || 0) + dc.quantity;
                      });
                    }
                  });

                  if (Object.keys(subtypes).length === 0) return null;

                  return (
                    <div>
                      <hr className="mx-auto w-3/4 border-gray-700 mb-4" />
                      <div className="text-sm font-semibold text-gray-300 mb-2">{t.decks.characterSubtypes}</div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {Object.entries(subtypes)
                          .sort(([a], [b]) => a.localeCompare(b))
                          .map(([subtype, count]) => (
                            <div key={subtype} className="flex justify-between">
                              <span className="text-gray-400 truncate">{t.decks.subtypes[subtype] || subtype}</span>
                              <span className="text-white font-semibold">{count}</span>
                            </div>
                          ))}
                      </div>
                    </div>
                  );
                })()}

                {/* Cards by rarity */}
                {(() => {
                  const byRarity: Record<string, number> = {};
                  optimisticDeckCards.forEach((dc) => {
                    const rarity = dc.card.rarity;
                    byRarity[rarity] = (byRarity[rarity] || 0) + dc.quantity;
                  });

                  if (Object.keys(byRarity).length === 0) return null;

                  return (
                    <div>
                      <hr className="mx-auto w-3/4 border-gray-700 mb-4" />
                      <div className="text-sm font-semibold text-gray-300 mb-2">{t.decks.cardsByRarity}</div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {Object.entries(byRarity)
                          .sort(([a], [b]) => {
                            // Sort by rarity order: COMMON, UNCOMMON, RARE, SUPER_RARE, LEGENDARY, EPIC, ENCHANTED, ICONIC, SPECIAL
                            const rarityOrder = ['COMMON', 'UNCOMMON', 'RARE', 'SUPER_RARE', 'LEGENDARY', 'EPIC', 'ENCHANTED', 'ICONIC', 'SPECIAL'];
                            return rarityOrder.indexOf(a) - rarityOrder.indexOf(b);
                          })
                          .map(([rarity, count]) => (
                            <div key={rarity} className="flex items-center justify-between">
                              <div className="flex items-center gap-1">
                                <RarityIcon rarity={rarity} size="sm" className="!w-3 !h-3" />
                                <span className="text-gray-400">{t.rarity[rarity as keyof typeof t.rarity] || rarity}</span>
                              </div>
                              <span className="text-white font-semibold">{count}</span>
                            </div>
                          ))}
                      </div>
                    </div>
                  );
                })()}

                {/* Cards by set */}
                {(() => {
                  const bySet: Record<string, number> = {};
                  optimisticDeckCards.forEach((dc) => {
                    const setCode = dc.card.setCode;
                    bySet[setCode] = (bySet[setCode] || 0) + dc.quantity;
                  });

                  // Map set codes to their English acronyms
                  const setAcronyms: Record<string, string> = {
                    '1': 'TFC',  // The First Chapter
                    '2': 'ROF',  // Rise of the Floodborn
                    '3': 'INK',  // Into the Inklands
                    '4': 'URS',  // Ursula's Return
                    '5': 'SSK',  // Shimmering Skies
                    '6': 'AZS',  // Azurite Sea
                    '7': 'ARI',  // Archazia's Island
                    '8': 'JAF',  // Journey at the Floodborn
                    '9': 'FAB',  // Fractured Abyss
                    '10': 'WHI', // Whispering Hollow
                  };

                  return (
                    <div>
                      <hr className="mx-auto w-3/4 border-gray-700 mb-4" />
                      <div className="text-sm font-semibold text-gray-300 mb-2">{t.decks.cardsBySet}</div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        {Object.entries(bySet)
                          .sort(([a], [b]) => a.localeCompare(b))
                          .map(([setCode, count]) => (
                            <div key={setCode} className="flex justify-between">
                              <span className="text-gray-400">
                                {setCode} {setAcronyms[setCode] || ''}
                              </span>
                              <span className="text-white font-semibold">{count}</span>
                            </div>
                          ))}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Card preview on hover (only in list view) */}
            {viewMode === 'list' && hoveredCard && (
              <div
                className="fixed z-50 pointer-events-none"
                style={{
                  left: `${hoveredCard.x + 20}px`,
                  top: `${hoveredCard.y - 150}px`,
                }}
              >
                <img
                  src={hoveredCard.imageUrl}
                  alt="Card preview"
                  className="w-64 rounded-lg shadow-2xl"
                />
              </div>
            )}
          </div>
        )}

        {/* Edit tab - Show 2-column layout with card grid and deck list */}
        {activeTab === 'edit' && isOwner && (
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
              newlyAddedCards={newlyAddedCards}
            />
          </div>
          </div>
        )}
      </div>

      {/* Card preview modal */}
      <CardModal
        card={selectedCard}
        onClose={() => setSelectedCard(null)}
        onAddCard={isOwner && activeTab === 'edit' ? () => selectedCard && handleAddCard(selectedCard.id) : undefined}
      />

      {/* Color confirmation modal - only for owners */}
      {isOwner && (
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
      )}

      {/* Edit deck modal - only for owners */}
      {isOwner && isEditModalOpen && (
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

      {/* Delete confirmation dialog - only for owners */}
      {isOwner && (
        <ConfirmDialog
          isOpen={showDeleteConfirm}
          onClose={() => setShowDeleteConfirm(false)}
          onConfirm={handleDeleteDeck}
          title={t.decks.deleteDeck}
          message={t.decks.confirmDelete}
          confirmLabel={t.common.confirm}
          cancelLabel={t.common.cancel}
          variant="danger"
        />
      )}
    </div>
  );
}

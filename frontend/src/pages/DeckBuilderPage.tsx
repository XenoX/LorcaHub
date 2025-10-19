import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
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
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { DeckStatistics } from '../components/decks/DeckStatistics';
import { ShareModal } from '../components/decks/ShareModal';
import { DeckImageExporter } from '../components/decks/DeckImageExporter';
import { ExportDeckModal } from '../components/decks/ExportDeckModal';
import { CardMentionInput } from '../components/decks/CardMentionInput';
import { CardReferencedText } from '../components/decks/CardReferencedText';
import { calculateDeckFormatValidity } from '../utils/deckValidation';
import { isValidYoutubeUrl, getYoutubeEmbedUrl } from '../utils/youtubeValidator';
import { LORCANA_COLORS } from '../types/card.types';
import type { CardFilters, Card } from '../types/card.types';
import { CardRarity } from '../types/card.types';
import { DECK_ARCHETYPES } from '../types/deck.types';
import inkwellIcon from '../assets/icons/inkwell.svg';
import inkcostIcon from '../assets/icons/inkcost.svg';
import inkIcon from '../assets/icons/ink.svg';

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
  const [searchParams] = useSearchParams();

  // Tab state - default to 'edit' if tab=edit in URL, otherwise 'view'
  const [activeTab, setActiveTab] = useState<TabType>(() => {
    const tabParam = searchParams.get('tab');
    return (tabParam === 'edit' ? 'edit' : 'view');
  });

  // Update activeTab when URL search params change
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    setActiveTab(tabParam === 'edit' ? 'edit' : 'view');
  }, [searchParams]);

  // Collapsed sections in view tab
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set());

  // View mode for deck cards: 'stack', 'badge', or 'list'
  // Load from localStorage or default to 'stack'
  const [viewMode, setViewMode] = useState<'stack' | 'badge' | 'list'>(() => {
    const savedViewMode = localStorage.getItem('deckViewMode');
    return (savedViewMode as 'stack' | 'badge' | 'list') || 'stack';
  });

  // Show collection indicators toggle
  // Load from localStorage or default to true
  const [showCollectionIndicators, setShowCollectionIndicators] = useState<boolean>(() => {
    const saved = localStorage.getItem('showCollectionIndicators');
    return saved !== null ? saved === 'true' : true;
  });

  // Track if this is the initial load for collection indicators
  const isInitialCollectionLoad = useRef(true);

  // Hover state for card preview in list view
  const [hoveredCard, setHoveredCard] = useState<{ imageUrl: string; x: number; y: number } | null>(null);

  // Modal state for card preview
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);

  // Modal state for color confirmation
  const [colorConfirmCard, setColorConfirmCard] = useState<{ card: Card; newColors: string[] } | null>(null);

  // Modal state for edit deck
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editDeckName, setEditDeckName] = useState('');
  const [editDeckDescription, setEditDeckDescription] = useState('');
  const [editDeckYoutubeUrl, setEditDeckYoutubeUrl] = useState('');
  const [youtubeUrlError, setYoutubeUrlError] = useState('');
  const [editDeckColors, setEditDeckColors] = useState<string[]>([]);
  const [editDeckArchetypes, setEditDeckArchetypes] = useState<string[]>([]);
  const [editDeckIsPublic, setEditDeckIsPublic] = useState(false);

  // State for actions dropdown menu
  const [isActionsMenuOpen, setIsActionsMenuOpen] = useState(false);

  // State for delete confirmation dialog
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // State for duplicate confirmation dialog
  const [showDuplicateConfirm, setShowDuplicateConfirm] = useState(false);

  // State for share modal
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [exportOnlyMissing, setExportOnlyMissing] = useState(false);

  // State for export modal
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  // State for export view mode (separate from viewMode, initialized from it)
  const [exportViewMode, setExportViewMode] = useState<'stack' | 'badge' | 'list'>('stack');

  // Synchronize export view mode with deck view mode when opening share modal
  useEffect(() => {
    if (isShareModalOpen) {
      setExportViewMode(viewMode);
    }
  }, [isShareModalOpen, viewMode]);

  // Accumulated cards for infinite scroll
  const [allCards, setAllCards] = useState<Card[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Sentinel ref for infinite scroll
  const sentinelRef = useRef<HTMLDivElement>(null);
  // Ref to prevent multiple simultaneous loads
  const isLoadingRef = useRef(false);
  // Ref to track current cards count (to avoid stale closures)
  const allCardsLengthRef = useRef(0);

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

  // Fetch collection stats for the deck (only if user is logged in)
  const { data: collectionStats } = useQuery({
    queryKey: ['deckCollectionStats', id],
    queryFn: () => deckService.getDeckCollectionStats(id!),
    enabled: !!id && !!user,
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

  // Save showCollectionIndicators preference to localStorage
  useEffect(() => {
    localStorage.setItem('showCollectionIndicators', showCollectionIndicators.toString());
  }, [showCollectionIndicators]);

  // Force hide collection indicators if percentage is 0% or 100% on initial load
  useEffect(() => {
    if (isInitialCollectionLoad.current && collectionStats) {
      if (collectionStats.percentage === 0 || collectionStats.percentage === 100) {
        setShowCollectionIndicators(false);
      }
      isInitialCollectionLoad.current = false;
    }
  }, [collectionStats]);

  // Reset filtersInitialized when deck ID changes
  useEffect(() => {
    if (id !== currentDeckId.current) {
      filtersInitialized.current = false;
      currentDeckId.current = id;
      // Also reset the cards list immediately
      setAllCards([]);
      allCardsLengthRef.current = 0;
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
      allCardsLengthRef.current = 0;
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
    allCardsLengthRef.current = 0;
    setHasMore(true);
    setIsLoadingMore(false);
    isLoadingRef.current = false;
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
        allCardsLengthRef.current = cardsData.cards.length;
        // Check if there are more cards using the total count from backend
        const hasMoreCards = cardsData.cards.length < cardsData.total;
        setHasMore(hasMoreCards);
        isLoadingRef.current = false;
      } else {
        // Append: loading more cards
        setAllCards(prev => {
          const newCards = [...prev, ...cardsData.cards];
          allCardsLengthRef.current = newCards.length;
          return newCards;
        });
        // Check if we've loaded all cards by comparing with total
        const totalLoaded = (filters.offset ?? 0) + cardsData.cards.length;
        const hasMoreCards = totalLoaded < cardsData.total;
        setHasMore(hasMoreCards);
        setIsLoadingMore(false);
        isLoadingRef.current = false;
      }
    }
  }, [cardsData, filters.offset, filters.limit]);

  // Handle filter changes and reset pagination
  const handleFiltersChange = (newFilters: CardFilters) => {
    // Reset pagination when filters change
    setFilters({ ...newFilters, offset: 0 });
    setAllCards([]);
    allCardsLengthRef.current = 0;
    setHasMore(true);
    setIsLoadingMore(false);
    isLoadingRef.current = false;
    // Remove all cards queries from cache to force a fresh fetch
    queryClient.removeQueries({ queryKey: ['cards'] });
  };

  // Infinite scroll with IntersectionObserver
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || isLoadingMore || cardsLoading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        // Use ref to prevent multiple simultaneous loads
        if (entries[0].isIntersecting && hasMore && !isLoadingMore && !isLoadingRef.current) {
          isLoadingRef.current = true;
          setIsLoadingMore(true);
          // Use allCardsLengthRef.current as offset to get the current value
          const newOffset = allCardsLengthRef.current;
          setFilters(prev => ({
            ...prev,
            offset: newOffset,
          }));
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(sentinel);

    return () => {
      observer.disconnect();
    };
  }, [hasMore, isLoadingMore, cardsLoading, activeTab]);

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
    mutationFn: (data: { name?: string; description?: string; youtubeUrl?: string; colors?: string[]; archetypes?: string[]; isPublic?: boolean }) =>
      deckService.updateDeck(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deck', id, language] });
      setIsEditModalOpen(false);
      setYoutubeUrlError('');
    },
  });

  // Duplicate deck handler
  const handleDuplicateDeck = async () => {
    if (!id) return;

    // Close the confirmation dialog
    setShowDuplicateConfirm(false);

    try {
      const newDeck = await deckService.duplicateDeck(id);
      // Invalidate decks list cache to refresh it
      queryClient.invalidateQueries({ queryKey: ['decks'] });
      // Navigate to the newly created deck in edit mode
      navigate(`/decks/${newDeck.id}?tab=edit`);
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
    allCardsLengthRef.current = 0;
    setHasMore(true);
    setIsLoadingMore(false);
    isLoadingRef.current = false;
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
    setEditDeckDescription(deck.description || '');
    setEditDeckYoutubeUrl(deck.youtubeUrl || '');
    setYoutubeUrlError('');
    setEditDeckColors([...deck.colors]);
    setEditDeckArchetypes([...deck.archetypes]);
    setEditDeckIsPublic(deck.isPublic);
    setIsEditModalOpen(true);
  };

  const handleSubmitEditDeck = (e: React.FormEvent) => {
    e.preventDefault();

    // Validate YouTube URL if provided
    if (editDeckYoutubeUrl.trim() && !isValidYoutubeUrl(editDeckYoutubeUrl.trim())) {
      setYoutubeUrlError('URL YouTube invalide');
      return;
    }

    setYoutubeUrlError('');

    if (editDeckName.trim()) {
      updateDeckMutation.mutate({
        name: editDeckName,
        description: editDeckDescription.trim() || undefined,
        youtubeUrl: editDeckYoutubeUrl.trim() || undefined,
        colors: editDeckColors,
        archetypes: editDeckArchetypes,
        isPublic: editDeckIsPublic,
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

  // Calculate likes count and whether current user has liked
  const likesCount = deck?._count?.likes ?? 0;
  const hasLiked = deck?.likes && deck.likes.length > 0;

  // Toggle like mutation
  const toggleLikeMutation = useMutation({
    mutationFn: () => deckService.toggleLike(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deck', id, language] });
      queryClient.invalidateQueries({ queryKey: ['decks'] });
    },
  });

  const handleToggleLike = async () => {
    if (!user) {
      // Redirect to login if not authenticated
      navigate('/login');
      return;
    }

    toggleLikeMutation.mutate();
  };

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

  // Generate Open Graph meta tags
  const deckUrl = `${window.location.origin}/decks/${deck.id}`;
  const deckTitle = `${deck.name} - LorcaHub`;
  const deckDescription = `${deck.format} deck with ${totalCards} cards${deck.colors.length > 0 ? ` (${deck.colors.join(', ')})` : ''}${deck.archetypes.length > 0 ? ` - ${deck.archetypes.join(', ')}` : ''}`;

  // Get first card image for og:image (if available)
  const firstCardImage = optimisticDeckCards.length > 0
    ? (optimisticDeckCards[0].card.translations.find(t => t.language === language)?.imageUrl || optimisticDeckCards[0].card.imageUrl)
    : undefined;

  return (
    <div className="min-h-screen bg-gray-900">
      <Helmet>
        <title>{deckTitle}</title>
        <meta name="description" content={deckDescription} />

        {/* Open Graph meta tags for Facebook */}
        <meta property="og:type" content="website" />
        <meta property="og:url" content={deckUrl} />
        <meta property="og:title" content={deckTitle} />
        <meta property="og:description" content={deckDescription} />
        {firstCardImage && <meta property="og:image" content={firstCardImage} />}
        <meta property="og:site_name" content="LorcaHub" />

        {/* Twitter Card meta tags */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={deckTitle} />
        <meta name="twitter:description" content={deckDescription} />
        {firstCardImage && <meta name="twitter:image" content={firstCardImage} />}
      </Helmet>
      <Header />

      <div className="container mx-auto px-0 py-8">
        {/* Deck header */}
        <div className="mb-6">
          <div className="flex items-center gap-4 mb-4">
            <Link
              to="/decks"
              className="text-gray-400 hover:text-white transition"
            >
              ← {t.nav.decks}
            </Link>
          </div>

          <div className="flex justify-between items-center">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-purple-600">{deck.name}</h1>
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

                {/* Description */}
                {deck.description && (
                  <div className="mt-3">
                    <CardReferencedText
                      text={deck.description}
                      className="text-gray-300 text-sm leading-relaxed"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Actions and Like buttons */}
            <div className="flex items-center gap-3">
              {/* Like button - shown for public decks */}
              {deck.isPublic && (
                <button
                  onClick={isOwner ? undefined : handleToggleLike}
                  disabled={isOwner || toggleLikeMutation.isPending}
                  className={`px-4 py-2 rounded-lg font-semibold transition flex items-center gap-2 ${
                    hasLiked
                      ? 'bg-red-600 hover:bg-red-700 text-white'
                      : isOwner
                      ? 'bg-gray-700 text-white cursor-default'
                      : 'bg-gray-700 hover:bg-gray-600 text-white'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                  title={isOwner ? t.decks.likes : (hasLiked ? t.decks.unlikeDeck : t.decks.likeDeck)}
                >
                  <svg
                    className="w-5 h-5"
                    fill={hasLiked ? 'currentColor' : 'none'}
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                    />
                  </svg>
                  <span>{likesCount}</span>
                </button>
              )}

              {/* Actions dropdown menu */}
              <div className="relative actions-menu-container">
                <button
                  onClick={() => setIsActionsMenuOpen(!isActionsMenuOpen)}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition flex items-center gap-2"
                >
                  {t.decks.actionsMenu.title}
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
                        setIsExportModalOpen(true);
                      }}
                      className="w-full px-4 py-2 text-left text-white hover:bg-gray-700 transition flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                      </svg>
                      {t.decks.actionsMenu.export}
                    </button>

                    {/* Share - always visible */}
                    <button
                      onClick={() => {
                        setIsActionsMenuOpen(false);
                        setIsShareModalOpen(true);
                      }}
                      className="w-full px-4 py-2 text-left text-white hover:bg-gray-700 transition flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                      </svg>
                      {t.decks.actionsMenu.share}
                    </button>

                    {/* Duplicate - only if logged in */}
                    {user && (
                      <button
                        onClick={() => {
                          setIsActionsMenuOpen(false);
                          setShowDuplicateConfirm(true);
                        }}
                        className="w-full px-4 py-2 text-left text-white hover:bg-gray-700 transition flex items-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                        {t.decks.actionsMenu.duplicate}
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
                          {t.decks.actionsMenu.edit}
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
                          {t.decks.actionsMenu.delete}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

        {/* Tabs - only show if user is owner */}
        {isOwner && (
          <div className="mb-6 max-w-md">
            <div className="flex bg-gray-700 rounded-lg p-1">
              <button
                onClick={() => setActiveTab('view')}
                className={`flex-1 px-6 py-3 rounded-md text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${
                  activeTab === 'view'
                    ? 'bg-purple-600 text-white shadow-lg'
                    : 'text-gray-300 hover:text-white'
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
                className={`flex-1 px-6 py-3 rounded-md text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${
                  activeTab === 'edit'
                    ? 'bg-purple-600 text-white shadow-lg'
                    : 'text-gray-300 hover:text-white'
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
          </div>
        )}

        {/* View tab - Show cards with images and statistics */}
        {activeTab === 'view' && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Left: Card images (75%) */}
            <div className="lg:col-span-3">
              <div className="bg-gray-800 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <h2 className="text-xl font-bold text-white">{t.decks.deckCards}</h2>
                    {/* Collection percentage badge (if available) */}
                    {collectionStats && user && (
                      <>
                        <div
                          className={`px-3 py-1 rounded text-sm font-semibold ${
                            collectionStats.percentage === 100
                              ? 'bg-green-900/50 text-green-400'
                              : collectionStats.percentage >= 50
                              ? 'bg-orange-900/50 text-orange-400'
                              : 'bg-red-900/50 text-red-400'
                          }`}
                          title={`${collectionStats.totalOwned} / ${collectionStats.totalRequired} cards`}
                        >
                          {collectionStats.percentage}% {t.decks.possessed}
                        </div>
                        {/* Collection indicators toggle - eye icon */}
                        <button
                          onClick={() => setShowCollectionIndicators(!showCollectionIndicators)}
                          className="p-1.5 rounded transition text-gray-400 hover:text-white hover:bg-gray-700"
                          title={showCollectionIndicators ? t.decks.hideCollectionIndicators : t.decks.showCollectionIndicators}
                        >
                          {showCollectionIndicators ? (
                            // Eye open icon
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          ) : (
                            // Eye closed icon (eye with slash)
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                            </svg>
                          )}
                        </button>
                      </>
                    )}
                  </div>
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

                                    // Get collection info for this card
                                    const cardCollectionInfo = collectionStats?.cards.find(c => c.cardId === deckCard.cardId);
                                    const totalOwned = cardCollectionInfo ? cardCollectionInfo.quantityOwned + cardCollectionInfo.foilQuantityOwned : 0;
                                    const required = cardCollectionInfo ? cardCollectionInfo.quantityInDeck : quantity;
                                    const isFullyOwned = totalOwned >= required;
                                    const isPartiallyOwned = totalOwned > 0 && totalOwned < required;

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

                                        {/* Collection status (if available) */}
                                        {showCollectionIndicators && collectionStats && user && cardCollectionInfo && (
                                          <div className="flex items-center gap-1.5 flex-shrink-0">
                                            <div
                                              className={`w-4 h-4 flex items-center justify-center text-xs font-bold ${
                                                isFullyOwned
                                                  ? 'text-green-400'
                                                  : isPartiallyOwned
                                                  ? 'text-orange-400'
                                                  : 'text-red-400'
                                              }`}
                                            >
                                              {isFullyOwned ? '✓' : isPartiallyOwned ? '⚠' : '✕'}
                                            </div>
                                            <span className={`text-[10px] font-semibold ${
                                              isFullyOwned ? 'text-green-400' : isPartiallyOwned ? 'text-orange-400' : 'text-red-400'
                                            }`}>
                                              {totalOwned}/{required}
                                            </span>
                                          </div>
                                        )}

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

                                    // Get collection info for this card
                                    const cardCollectionInfo = collectionStats?.cards.find(c => c.cardId === deckCard.cardId);
                                    const totalOwned = cardCollectionInfo ? cardCollectionInfo.quantityOwned + cardCollectionInfo.foilQuantityOwned : 0;
                                    const required = cardCollectionInfo ? cardCollectionInfo.quantityInDeck : quantity;
                                    const isFullyOwned = totalOwned >= required;
                                    const isPartiallyOwned = totalOwned > 0 && totalOwned < required;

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
                                      // Apply grayscale to missing cards (from bottom to top)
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
                                          {Array.from({ length: quantity }).map((_, index) => {
                                            // Bottom cards (lower indices) should be grayscale if missing
                                            // If we own 2 out of 4, indices 0 and 1 should be grayscale
                                            const shouldBeGrayscale = showCollectionIndicators && collectionStats && user && (index < (required - totalOwned));

                                            return (
                                              <img
                                                key={index}
                                                src={imageUrl}
                                                alt={`${cardName} ${index + 1}`}
                                                className="absolute top-0 left-0 w-full rounded-lg shadow-lg transition-transform hover:scale-105 cursor-pointer"
                                                style={{
                                                  top: `${index * stackOffset}px`,
                                                  zIndex: index + 1,
                                                  filter: shouldBeGrayscale ? 'grayscale(100%)' : 'none',
                                                }}
                                                onClick={() => setSelectedCard(deckCard.card)}
                                              />
                                            );
                                          })}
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

                                          {/* Collection info badge (bottom right) */}
                                          {showCollectionIndicators && collectionStats && user && cardCollectionInfo && (
                                            <div className="absolute bottom-2 right-2 flex items-center gap-1 bg-gray-900/80 backdrop-blur-sm px-2 py-1 rounded-lg z-20">
                                              <div
                                                className={`w-4 h-4 flex items-center justify-center text-xs font-bold ${
                                                  isFullyOwned
                                                    ? 'text-green-400'
                                                    : isPartiallyOwned
                                                    ? 'text-orange-400'
                                                    : 'text-red-400'
                                                }`}
                                              >
                                                {isFullyOwned ? '✓' : isPartiallyOwned ? '⚠' : '✕'}
                                              </div>
                                              <span className={`text-xs font-semibold ${
                                                isFullyOwned ? 'text-green-400' : isPartiallyOwned ? 'text-orange-400' : 'text-red-400'
                                              }`}>
                                                {totalOwned}/{required}
                                              </span>
                                            </div>
                                          )}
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
            <div className="lg:col-span-1 space-y-4">
              {/* YouTube Video - show if URL exists */}
              {deck.youtubeUrl && getYoutubeEmbedUrl(deck.youtubeUrl) && (
                <div className="bg-gray-800 rounded-lg p-6">
                  <h2 className="text-xl font-bold text-white mb-4">Vidéo</h2>
                  <div className="aspect-video w-full rounded-lg overflow-hidden">
                    <iframe
                      className="w-full h-full"
                      src={getYoutubeEmbedUrl(deck.youtubeUrl) || ''}
                      title="YouTube video player"
                      frameBorder="0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  </div>
                </div>
              )}

              {/* Statistics */}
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
                <div className="grid grid-cols-2 md:grid-cols-1 gap-2 text-sm">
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
                      {(() => {
                        const totalActions = optimisticDeckCards.filter(dc => dc.card.type === 'ACTION').reduce((sum, dc) => sum + dc.quantity, 0);
                        const songsCount = optimisticDeckCards.filter(dc => dc.card.type === 'ACTION' && dc.card.subtypes?.some(s => s.toLowerCase() === 'song')).reduce((sum, dc) => sum + dc.quantity, 0);
                        return songsCount > 0 ? (
                          <>
                            {totalActions}{' '}
                            <span className="text-purple-400">
                              (♪ {songsCount})
                            </span>
                          </>
                        ) : totalActions;
                      })()}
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

                {/* Shared statistics component */}
                <DeckStatistics deckCards={optimisticDeckCards} />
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
          <div className="lg:col-span-2 space-y-6 order-2 lg:order-1">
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
          <div className="lg:sticky lg:top-4 lg:self-start order-1 lg:order-2">
            <DeckCardList
              deckCards={optimisticDeckCards}
              onRemoveCard={handleRemoveCard}
              onAddCard={handleAddCardFromDeck}
              newlyAddedCards={newlyAddedCards}
              collectionStats={collectionStats}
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
            className="bg-gray-800 rounded-lg p-8 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto"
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

              {/* Deck description */}
              <div>
                <label htmlFor="editDeckDescription" className="block text-sm font-medium text-gray-300 mb-2">
                  {t.decks.deckDescription}
                </label>
                <p className="text-xs text-gray-400 mb-2">
                  {t.decks.cardMentionHint}
                </p>
                <CardMentionInput
                  value={editDeckDescription}
                  onChange={setEditDeckDescription}
                  placeholder={t.decks.deckDescriptionPlaceholder}
                  rows={5}
                  maxLength={1000}
                  className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none resize-none"
                />
                <div className="text-xs text-gray-400 mt-1 text-right">
                  {editDeckDescription.length}/1000
                </div>
              </div>

              {/* YouTube URL */}
              <div>
                <label htmlFor="editDeckYoutubeUrl" className="block text-sm font-medium text-gray-300 mb-2">
                  Lien YouTube (optionnel)
                </label>
                <input
                  type="text"
                  id="editDeckYoutubeUrl"
                  value={editDeckYoutubeUrl}
                  onChange={(e) => {
                    setEditDeckYoutubeUrl(e.target.value);
                    if (youtubeUrlError) setYoutubeUrlError('');
                  }}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className={`w-full px-4 py-2 bg-gray-700 text-white rounded-lg border ${
                    youtubeUrlError ? 'border-red-500' : 'border-gray-600'
                  } focus:border-purple-500 focus:outline-none`}
                />
                {youtubeUrlError && (
                  <p className="text-red-500 text-xs mt-1">{youtubeUrlError}</p>
                )}
                <p className="text-xs text-gray-400 mt-1">
                  Ajoutez un lien vers une vidéo YouTube qui explique votre deck
                </p>
              </div>

              {/* Color and Archetype selection - side by side */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
              </div>

              {/* Public/Private toggle */}
              <div>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editDeckIsPublic}
                    onChange={(e) => setEditDeckIsPublic(e.target.checked)}
                    className="w-5 h-5 rounded border-gray-600 bg-gray-700 text-purple-600 focus:ring-purple-500 focus:ring-offset-gray-800"
                  />
                  <div>
                    <span className="text-sm font-medium text-gray-300">
                      {t.decks.makePublic || 'Make deck public'}
                    </span>
                    <p className="text-xs text-gray-400">
                      {t.decks.publicDeckDescription || 'Public decks can be liked and viewed by other users'}
                    </p>
                  </div>
                </label>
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

      {/* Duplicate confirmation dialog */}
      {user && (
        <ConfirmDialog
          isOpen={showDuplicateConfirm}
          onClose={() => setShowDuplicateConfirm(false)}
          onConfirm={handleDuplicateDeck}
          title={t.decks.duplicateDeck || 'Duplicate Deck'}
          message={t.decks.confirmDuplicate || 'Are you sure you want to duplicate this deck?'}
          confirmLabel={t.common.confirm}
          cancelLabel={t.common.cancel}
          variant="warning"
        />
      )}

      {/* Share modal */}
      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        deck={deck}
        onDownloadImage={() => {
          const trigger = document.getElementById('deck-export-trigger');
          trigger?.click();
          setIsShareModalOpen(false);
        }}
        exportViewMode={exportViewMode}
        onExportViewModeChange={setExportViewMode}
        collectionStats={collectionStats}
        exportOnlyMissing={exportOnlyMissing}
        onExportOnlyMissingChange={setExportOnlyMissing}
      />

      {/* Deck image exporter (hidden) */}
      <DeckImageExporter
        deck={deck}
        language={language}
        viewMode={exportViewMode}
        collectionStats={collectionStats}
        exportOnlyMissing={exportOnlyMissing}
      />

      {/* Export modal */}
      <ExportDeckModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        deck={deck}
        exportViewMode={exportViewMode}
        onExportViewModeChange={setExportViewMode}
        collectionStats={collectionStats}
        exportOnlyMissing={exportOnlyMissing}
        onExportOnlyMissingChange={setExportOnlyMissing}
      />
    </div>
  );
}

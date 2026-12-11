import { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  DragStartEvent,
  DragOverlay,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { deckService } from '../services/deckService';
import { setService } from '../services/setService';
import { collectionService } from '../services/collectionService';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { useCurrency } from '../contexts/CurrencyContext';
import { useToast } from '../contexts/ToastContext';
import { CardDetailsModal } from '../components/cards/CardDetailsModal';
import { ColorIcons, ColorIcon, sortColors } from '../components/cards/ColorIcon';
import { CardStackIcon } from '../components/cards/CardStackIcon';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { DeckStatistics } from '../components/decks/DeckStatistics';
import { SessionsTab } from '../components/deckPlay/SessionsTab';
import { ShareSessionsModal } from '../components/deckPlay/ShareSessionsModal';
import { DeckImageExporter } from '../components/decks/DeckImageExporter';
import { DeckShareExportModal } from '../components/decks/DeckShareExportModal';
import { MissingCardsModal } from '../components/decks/MissingCardsModal';
import { DeckWishlistModal } from '../components/decks/DeckWishlistModal';
import { CardMentionInput } from '../components/decks/CardMentionInput';
import { CardReferencedText } from '../components/decks/CardReferencedText';
import { ReportButton } from '../components/reports/ReportButton';
import { Avatar } from '../components/common/Avatar';
import { calculateDeckFormatValidity } from '../utils/deckValidation';
import { coconutConfig, suggestCoconutKey, validateDeckForGameMode } from '../utils/gameModeValidation';
import { getCoconut, getCoconutTitle } from '../constants/coconut';
import { getEffectiveKeyCardId } from '../utils/deckKeyCard';
import { CoconutSelectModal } from '../components/coconut/CoconutSelectModal';
import { generateDuelsInkUrl } from '../utils/deckExport';
import { isValidYoutubeUrl, getYoutubeEmbedUrl } from '../utils/youtubeValidator';
import { useDeckFilters } from '../hooks/useDeckFilters';
import { useIsMobile } from '../hooks/useIsMobile';
import { useIsMobileDevice } from '../hooks/useIsMobileDevice';
import { useInfiniteCardScroll } from '../hooks/useInfiniteCardScroll';
import { useDeckModifications } from '../hooks/useDeckModifications';
import { useResizablePanel } from '../hooks/useResizablePanel';
import { LORCANA_COLORS, SortOrder, CardRarity } from '../types/card.types';
import type { Card, CardFilters, CardSortBy } from '../types/card.types';
import { DECK_ARCHETYPES, type UpdateDeckRequest } from '../types/deck.types';
import { SlidePanel } from '../components/common/SlidePanel';
import { AddCardsPanel } from '../components/decks/AddCardsPanel';
import inkwellIcon from '../assets/icons/inkwell.svg';
import inkcostIcon from '../assets/icons/inkcost.svg';
import inkIcon from '../assets/icons/ink.svg';
import { Pencil, Calendar, Swords, ArrowDownAZ, PanelLeftOpen, PanelRightClose, Star, TreePalm, ListChecks, Layers } from 'lucide-react';
import { getCardThumbnailUrl, fallbackToOriginalImage } from '../utils/cardThumbnail';
import { useCardsPerRow, DECK_GRID_BREAKPOINTS } from '../hooks/useCardsPerRow';
import { CardsPerRowControl } from '../components/cards/CardsPerRowControl';

// Color map for ink colors (hex values)
const INK_COLOR_MAP: Record<string, string> = {
  Amber: '#FBBF24',
  Amethyst: '#A855F7',
  Emerald: '#10B981',
  Ruby: '#EF4444',
  Sapphire: '#3B82F6',
  Steel: '#6B7280',
};

// Generate gradient style for deck title based on deck colors
function getTitleGradientStyle(colors: string[]): React.CSSProperties {
  if (colors.length === 0) {
    // Default gradient when no colors
    return {
      backgroundImage: 'linear-gradient(to right, #FBBF24, #A855F7)',
    };
  }

  const sorted = sortColors(colors);

  if (sorted.length === 1) {
    const color = INK_COLOR_MAP[sorted[0]] || '#FBBF24';
    return {
      backgroundImage: `linear-gradient(to right, ${color}, ${color})`,
    };
  }

  // Multiple colors: gradient
  const gradientColors = sorted.map(c => INK_COLOR_MAP[c] || '#6B7280').join(', ');
  return {
    backgroundImage: `linear-gradient(to right, ${gradientColors})`,
  };
}

type TabType = 'view' | 'sessions';

// SortableCard component for drag and drop
interface SortableCardProps {
  id: string;
  children: React.ReactNode;
  disabled?: boolean;
}

function SortableCard({ id, children, disabled }: SortableCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    cursor: disabled ? 'default' : 'grab',
    position: 'relative' as const,
  };

  // When dragging, show a placeholder
  if (isDragging) {
    return (
      <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
        <div className="w-full h-full border-4 border-dashed border-purple-500 rounded-lg bg-purple-500/20" style={{ minHeight: '200px' }} />
      </div>
    );
  }

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      {children}
    </div>
  );
}

export function DeckBuilderPage() {
  const { id } = useParams<{ id: string }>();
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const { formatPrice } = useCurrency();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isMobileDevice = useIsMobileDevice();

  // Tab state - default to 'view', or use tab from URL
  const [activeTab, setActiveTab] = useState<TabType>(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'sessions') {
      return 'sessions';
    }
    return 'view';
  });

  // State for add cards panel
  const [isAddPanelOpen, setIsAddPanelOpen] = useState(false);

  // Hold button refs for quick quantity changes
  const holdTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const holdActionExecutedRef = useRef<boolean>(false);

  // Update activeTab when URL search params change
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'sessions') {
      setActiveTab('sessions');
    } else if (tabParam === 'edit') {
      // Redirect old edit tab to view and open add panel
      setActiveTab('view');
      setIsAddPanelOpen(true);
    } else {
      setActiveTab('view');
    }
  }, [searchParams]);

  // Handle tab change with URL update
  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    const newParams = new URLSearchParams(searchParams);
    if (tab === 'sessions') {
      newParams.set('tab', 'sessions');
    } else {
      newParams.delete('tab');
      newParams.delete('session'); // Clear session param when leaving sessions tab
    }
    setSearchParams(newParams, { replace: true });
  };

  // Collapsed sections in view tab
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set());

  // View mode for deck cards: 'stack', 'badge', or 'list'
  // Load from localStorage or default to 'stack'
  const [viewMode, setViewMode] = useState<'stack' | 'badge' | 'list'>(() => {
    const savedViewMode = localStorage.getItem('deckViewMode');
    return (savedViewMode as 'stack' | 'badge' | 'list') || 'stack';
  });

  // Sort mode for deck cards: 'type', 'cost', 'set', 'inkwell', 'rarity', or 'custom'
  // Load from localStorage or default to 'type'
  const [sortMode, setSortMode] = useState<'type' | 'cost' | 'name' | 'set' | 'inkwell' | 'rarity' | 'color' | 'custom'>(() => {
    const savedSortMode = localStorage.getItem('deckSortMode');
    return (savedSortMode as 'type' | 'cost' | 'name' | 'set' | 'inkwell' | 'rarity' | 'color' | 'custom') || 'type';
  });

  // Sort direction: 'asc' or 'desc'
  // Load from localStorage or default to 'asc'
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>(() => {
    const savedSortDirection = localStorage.getItem('deckSortDirection');
    return (savedSortDirection as 'asc' | 'desc') || 'asc';
  });

  // Number of cards per row in stack/badge views, adjustable by the user.
  // Measured on the card column (it shrinks when the add-cards panel opens).
  const cardsPerRow = useCardsPerRow({ storageKey: 'deck', breakpoints: DECK_GRID_BREAKPOINTS, measure: 'container' });

  // State for edit order mode (only for custom sort)
  const [isEditingOrder, setIsEditingOrder] = useState(false);

  // State for edit button animation
  const [isEditButtonAnimating, setIsEditButtonAnimating] = useState(false);

  // State for view/sort dropdown menu
  const [isViewMenuOpen, setIsViewMenuOpen] = useState(false);

  // Show collection indicators toggle
  // Load from localStorage or default to true
  const [showCollectionIndicators, setShowCollectionIndicators] = useState<boolean>(() => {
    const saved = localStorage.getItem('showCollectionIndicators');
    return saved !== null ? saved === 'true' : true;
  });

  // Show cropped cards toggle for deck view
  // Load from localStorage or default to false
  const [showCroppedCards, setShowCroppedCards] = useState<boolean>(() => {
    const saved = localStorage.getItem('showCroppedCards');
    return saved !== null ? saved === 'true' : false;
  });

  // Track if this is the initial load for collection indicators
  const isInitialCollectionLoad = useRef(true);

  // Hover state for card preview in list view
  const [hoveredCard, setHoveredCard] = useState<{ imageUrl: string; x: number; y: number } | null>(null);

  // Modal state for card preview
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);

  // Helper function to open card details - disabled on mobile for owners (use action wheel instead)
  // Non-owners can always open the modal since they can't use the action wheel
  const handleCardClick = (card: Card) => {
    if (!isMobileDevice || !isOwner) {
      setSelectedCard(card);
    }
  };

  // Modal state for color confirmation
  const [colorConfirmCard, setColorConfirmCard] = useState<{ card: Card; newColors: string[]; isSideboard?: boolean; currentServerQuantity?: number } | null>(null);

  // Modal state for edit deck
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isCoconutModalOpen, setIsCoconutModalOpen] = useState(false);
  const [editDeckName, setEditDeckName] = useState('');
  const [editDeckDescription, setEditDeckDescription] = useState('');
  const [editDeckYoutubeUrl, setEditDeckYoutubeUrl] = useState('');
  const [youtubeUrlError, setYoutubeUrlError] = useState('');
  const [editDeckColors, setEditDeckColors] = useState<string[]>([]);
  const [editDeckArchetypes, setEditDeckArchetypes] = useState<string[]>([]);
  const [editDeckIsPublic, setEditDeckIsPublic] = useState(false);
  const [editDeckSharedWithTeam, setEditDeckSharedWithTeam] = useState(true);

  // State for actions dropdown menu
  const [isActionsMenuOpen, setIsActionsMenuOpen] = useState(false);

  // State for delete confirmation dialog
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // State for share sessions modal
  const [isShareSessionsModalOpen, setIsShareSessionsModalOpen] = useState(false);

  // State for duplicate confirmation dialog
  const [showDuplicateConfirm, setShowDuplicateConfirm] = useState(false);
  // Pending deck <-> list conversion, waiting for confirmation
  const [kindConvertTarget, setKindConvertTarget] = useState<'DECK' | 'LIST' | null>(null);

  // State for unified share/export modal
  const [isShareExportModalOpen, setIsShareExportModalOpen] = useState(false);
  const [exportOnlyMissing, setExportOnlyMissing] = useState(false);
  const [exportIncludeSideboard, setExportIncludeSideboard] = useState(false);

  // State for missing cards modal
  const [isMissingCardsModalOpen, setIsMissingCardsModalOpen] = useState(false);

  // State for wishlist modal
  const [isWishlistModalOpen, setIsWishlistModalOpen] = useState(false);

  // State for export view mode (separate from viewMode, initialized from it)
  const [exportViewMode, setExportViewMode] = useState<'stack' | 'badge' | 'list'>('stack');

  // State for export sort mode
  const [exportSortMode, setExportSortMode] = useState<'type' | 'cost' | 'name' | 'custom'>('cost');

  // State for tracking loaded card images (for skeleton display)
  const [loadedImages, setLoadedImages] = useState<Set<string>>(new Set());

  // State for action wheel visibility on touch devices
  const [activeActionWheel, setActiveActionWheel] = useState<string | null>(null);
  // Track if wheel was just opened (to prevent immediate button clicks on touch)
  const [wheelJustOpened, setWheelJustOpened] = useState<string | null>(null);

  // State for export columns
  const [exportColumns, setExportColumns] = useState<number>(6);

  // Synchronize export view mode with deck view mode when opening share/export modal
  useEffect(() => {
    if (isShareExportModalOpen) {
      setExportViewMode(viewMode);
    }
  }, [isShareExportModalOpen, viewMode]);

  // Fetch deck details
  const { data: deck, isLoading: deckLoading } = useQuery({
    queryKey: ['deck', id, language],
    queryFn: () => deckService.getDeckById(id!, language),
    enabled: !!id,
  });

  // Fetch collection stats for the deck (only if user is logged in)
  const { data: collectionStats } = useQuery({
    queryKey: ['deckCollectionStats', id],
    queryFn: () => deckService.getDeckCollectionStats(id!),
    enabled: !!id && !!user,
  });

  // Fetch user's full collection (for "show only owned" filter)
  const { data: userCollection } = useQuery({
    queryKey: ['userCollection'],
    queryFn: () => collectionService.getUserCollection(),
    enabled: !!user,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  // Create a Map for quick collection lookup
  const collectionMap = useMemo(() => {
    if (!userCollection) return new Map<string, { quantity: number; foilQuantity: number }>();
    return new Map(userCollection.map(c => [c.cardId, {
      quantity: c.quantity,
      foilQuantity: c.foilQuantity
    }]));
  }, [userCollection]);

  // Create default filters for the add cards panel reset button
  // These filters represent the "base state" for the deck builder
  const defaultFilters = useMemo((): Partial<CardFilters> | undefined => {
    if (!deck) return undefined;
    return {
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
  }, [deck]);

  // Fetch all sets for set names (used for sorting by chapter)
  const { data: sets = [] } = useQuery({
    queryKey: ['sets', language],
    queryFn: () => setService.getAllSets(language),
  });

  // Use custom hooks for deck management
  const { filters, setFilters, filtersReady } = useDeckFilters({ deck, language, deckId: id });

  const {
    allCards,
    hasMore,
    isLoadingMore,
    cardsLoading,
    sentinelRef,
    allCardsLengthRef,
    setAllCards,
    setHasMore,
  } = useInfiniteCardScroll({ filters, enabled: !!id && !!user && !!deck && deck.userId === user.id && filtersReady });

  // Save indicator state and ref for debouncing
  const [showSaveIndicator, setShowSaveIndicator] = useState(false);
  const saveIndicatorTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const {
    optimisticQuantities,
    newlyAddedCards: _newlyAddedCards,
    actionHistory,
    handleAddCard: handleAddCardDirect,
    handleRemoveCardDirect,
    handleDeckListModification,
    handleMoveToSideboard,
    handleMoveToDeck,
    handleUndo,
  } = useDeckModifications({
    deckId: id!,
    language,
    onSuccess: () => {
      // Show save indicator and reset timeout on each save
      setShowSaveIndicator(true);
      if (saveIndicatorTimeoutRef.current) {
        clearTimeout(saveIndicatorTimeoutRef.current);
      }
      // Hide indicator after 1.5 seconds of inactivity
      saveIndicatorTimeoutRef.current = setTimeout(() => {
        setShowSaveIndicator(false);
        saveIndicatorTimeoutRef.current = null;
      }, 1500);
    }
  });

  // Save viewMode preference to localStorage
  useEffect(() => {
    localStorage.setItem('deckViewMode', viewMode);
  }, [viewMode]);

  // Save sortMode preference to localStorage
  useEffect(() => {
    localStorage.setItem('deckSortMode', sortMode);
  }, [sortMode]);

  // Save sortDirection preference to localStorage
  useEffect(() => {
    localStorage.setItem('deckSortDirection', sortDirection);
  }, [sortDirection]);

  // Save showCollectionIndicators preference to localStorage
  useEffect(() => {
    localStorage.setItem('showCollectionIndicators', showCollectionIndicators.toString());
  }, [showCollectionIndicators]);

  // Save showCroppedCards preference to localStorage
  useEffect(() => {
    localStorage.setItem('showCroppedCards', showCroppedCards.toString());
  }, [showCroppedCards]);

  // Force hide collection indicators if percentage is 0% or 100% on initial load
  useEffect(() => {
    if (isInitialCollectionLoad.current && collectionStats) {
      if (collectionStats.percentage === 0 || collectionStats.percentage === 100) {
        setShowCollectionIndicators(false);
      }
      isInitialCollectionLoad.current = false;
    }
  }, [collectionStats]);

  // Handle filter changes and reset pagination
  const handleFiltersChange = (newFilters: CardFilters) => {
    // Check if only showOnlyOwned changed (client-side filter)
    const { showOnlyOwned: newShowOnlyOwned, ...newApiFilters } = newFilters;
    const { showOnlyOwned: oldShowOnlyOwned, ...oldApiFilters } = filters;
    const onlyShowOnlyOwnedChanged = JSON.stringify(newApiFilters) === JSON.stringify(oldApiFilters);

    if (onlyShowOnlyOwnedChanged) {
      // Only update the filter state, don't reset cards (client-side filtering)
      setFilters(newFilters);
    } else {
      // Reset pagination when API filters change
      setFilters({ ...newFilters, offset: 0 });
      setAllCards([]);
      setHasMore(true);
    }
  };

  // Handle display options changes
  const handleDisplayLimitChange = (newLimit: number) => {
    setFilters(prev => ({ ...prev, limit: newLimit, offset: 0 }));
    setAllCards([]);
    setHasMore(true);
  };

  const handleSortByChange = (newSortBy: CardSortBy) => {
    setFilters(prev => ({ ...prev, sortBy: newSortBy, offset: 0 }));
    setAllCards([]);
    setHasMore(true);
  };

  const handleSortOrderChange = (newSortOrder: SortOrder) => {
    setFilters(prev => ({ ...prev, sortOrder: newSortOrder, offset: 0 }));
    setAllCards([]);
    setHasMore(true);
  };

  // Handle image load for skeleton display
  const handleImageLoad = (imageUrl: string) => {
    setLoadedImages(prev => new Set(prev).add(imageUrl));
  };

  // Handle card tap for action wheel on touch devices
  const handleCardTap = (cardId: string, e: React.MouseEvent | React.TouchEvent) => {
    // Check if it's a touch event (mobile/tablet)
    if ('touches' in e || (e.nativeEvent as PointerEvent).pointerType === 'touch') {
      e.preventDefault();
      e.stopPropagation();

      // If opening the wheel (not closing), set the "just opened" flag
      if (activeActionWheel !== cardId) {
        setWheelJustOpened(cardId);
        // Clear the flag after 300ms to allow button interactions
        setTimeout(() => setWheelJustOpened(null), 300);
      }

      setActiveActionWheel(prev => prev === cardId ? null : cardId);
    }
  };

  // Close action wheel when clicking outside
  useEffect(() => {
    const handleClickOutside = () => {
      if (activeActionWheel) {
        setActiveActionWheel(null);
        setWheelJustOpened(null);
      }
    };
    document.addEventListener('touchstart', handleClickOutside);
    return () => document.removeEventListener('touchstart', handleClickOutside);
  }, [activeActionWheel]);

  // Check for non-CORE sets when CORE format is selected
  const getNonCoreSetsWarning = () => {
    if (filters.format !== 'CORE' || !filters.setCodes || filters.setCodes.length === 0) {
      return null;
    }

    const nonCoreSets = filters.setCodes
      .map(setCode => sets.find(s => s.setCode === setCode))
      .filter(set => set && !set.coreAllowed);

    return nonCoreSets.length > 0 ? nonCoreSets : null;
  };

  const nonCoreSetsWarning = getNonCoreSetsWarning();

  // Infinite scroll with IntersectionObserver
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasMore || isLoadingMore || cardsLoading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isLoadingMore) {
          // Update filters offset to trigger loading more cards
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
  }, [hasMore, isLoadingMore, cardsLoading, activeTab, setFilters, allCardsLengthRef]);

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

  // Close view menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (isViewMenuOpen) {
        const target = event.target as HTMLElement;
        if (!target.closest('.relative')) {
          setIsViewMenuOpen(false);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isViewMenuOpen]);

  // Key card (shown as background in deck lists). Clicking the current one goes back to the automatic choice.
  const keyCardMutation = useMutation({
    mutationFn: (cardId: string | null) => deckService.setKeyCard(id!, cardId),
    onSuccess: ({ keyCardId }) => {
      queryClient.invalidateQueries({ queryKey: ['deck', id, language] });
      queryClient.invalidateQueries({ queryKey: ['decks'] });
      showToast(keyCardId ? t.decks.keyCardSet : t.decks.keyCardReset, 'success', 2500);
    },
  });
  const handleToggleKeyCard = (cardId: string) => {
    keyCardMutation.mutate(deck?.keyCardId === cardId ? null : cardId);
  };
  // Card actually shown as background: the chosen one, or the automatic pick (most played card)
  const effectiveKeyCardId = deck ? getEffectiveKeyCardId(deck.deckCards, deck.keyCardId) : null;

  // Coconut card (Format Coconut)
  const coconutMutation = useMutation({
    mutationFn: (coconutKey: string | null) => deckService.setCoconut(id!, coconutKey),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deck', id, language] });
      queryClient.invalidateQueries({ queryKey: ['decks'] });
      setIsCoconutModalOpen(false);
    },
    onError: () => showToast(t.decks.coconutSaveError, 'error'),
  });

  // Update deck mutation
  const updateDeckMutation = useMutation({
    mutationFn: (data: UpdateDeckRequest) =>
      deckService.updateDeck(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deck', id, language] });
      setIsEditModalOpen(false);
      setYoutubeUrlError('');
      // Show success feedback
      showToast(t.decks.deckUpdated, 'success', 2500);
    },
  });

  // Turn the deck into a list or the list into a deck (the server merges the sideboard into a list)
  const convertKindMutation = useMutation({
    mutationFn: (kind: 'DECK' | 'LIST') => deckService.updateDeck(id!, { kind }),
    onSuccess: (_deck, kind) => {
      queryClient.invalidateQueries({ queryKey: ['deck', id, language] });
      queryClient.invalidateQueries({ queryKey: ['decks'] });
      setKindConvertTarget(null);
      setIsEditModalOpen(false);
      if (kind === 'LIST' && activeTab === 'sessions') handleTabChange('view');
      showToast(kind === 'LIST' ? t.decks.lists.convertedToList : t.decks.lists.convertedToDeck, 'success', 2500);
    },
    onError: () => {
      setKindConvertTarget(null);
      showToast(t.common.error, 'error');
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

  const handleAddCard = (cardId: string, isSideboard: boolean = false) => {
    if (!deck) return;

    // Find the card to add - first in allCards (search results), then in deck cards
    let card = allCards.find(c => c.id === cardId);
    const existingDeckCard = deck.deckCards.find(dc => dc.cardId === cardId && dc.isSideboard === isSideboard);
    if (!card) {
      // Look in deck cards if not found in search results
      card = existingDeckCard?.card;
    }
    if (!card) return;

    // Get current server quantity for optimistic update
    const currentServerQuantity = existingDeckCard?.quantity ?? 0;

    // Check if card has colors that are not in the deck
    const newColors = card.colors.filter(color => !deck.colors.includes(color));

    if (newColors.length > 0) {
      // Show confirmation modal - either deck has no colors or card has new colors
      const updatedColors = [...new Set([...deck.colors, ...newColors])].sort();
      setColorConfirmCard({ card, newColors: updatedColors, isSideboard, currentServerQuantity });
    } else {
      // Delegate to hook for adding card
      handleAddCardDirect(cardId, 1, false, isSideboard, currentServerQuantity);
    }
  };

  const handleConfirmAddCardWithColors = async () => {
    if (!colorConfirmCard || !deck) return;

    const cardId = colorConfirmCard.card.id;
    const newColors = colorConfirmCard.newColors;
    const isSideboard = colorConfirmCard.isSideboard || false;
    const currentServerQuantity = colorConfirmCard.currentServerQuantity ?? 0;

    // Close modal
    setColorConfirmCard(null);

    try {
      // Update deck colors first
      await deckService.updateDeck(deck.id, { colors: newColors });

      // Refresh deck to update colors
      await queryClient.invalidateQueries({ queryKey: ['deck', id, language] });

      // Add card using the hook
      handleAddCardDirect(cardId, 1, false, isSideboard, currentServerQuantity);
    } catch (error) {
      console.error('Error adding card with new colors:', error);
    }
  };

  const handleRemoveCard = (cardId: string, removeAll: boolean = false, isSideboard: boolean = false) => {
    const deckCard = deck?.deckCards.find(dc => dc.cardId === cardId && dc.isSideboard === isSideboard);
    if (!deckCard) return;

    const serverQuantity = deckCard.quantity;
    const key = getDeckCardKey(cardId, isSideboard);
    const currentQuantity = optimisticQuantities[key] ?? serverQuantity;
    const quantityToRemove = removeAll ? currentQuantity : 1;

    // If removing from sideboard, call the hook's direct remove handler
    if (isSideboard) {
      handleRemoveCardDirect(cardId, quantityToRemove, false, true, serverQuantity);
    } else {
      // Delegate to hook's debounced modification handler for main deck
      handleDeckListModification('remove', cardId, quantityToRemove, serverQuantity);
    }
  };

  // Helper to handle hold for minus button (set to 1)
  const handleMinusHoldStart = (cardId: string, currentQuantity: number) => {
    holdActionExecutedRef.current = false;
    holdTimeoutRef.current = setTimeout(() => {
      holdActionExecutedRef.current = true;
      // Remove all but 1
      for (let i = 0; i < currentQuantity - 1; i++) {
        handleRemoveCard(cardId);
      }
    }, 500);
  };

  // Helper to handle hold for plus button (add 10)
  const handlePlusHoldStart = (cardId: string, isSideboard: boolean = false) => {
    holdActionExecutedRef.current = false;
    holdTimeoutRef.current = setTimeout(() => {
      holdActionExecutedRef.current = true;
      // Add 10 cards
      for (let i = 0; i < 10; i++) {
        handleAddCard(cardId, isSideboard);
      }
    }, 500);
  };

  // Cancel hold and execute normal click if hold wasn't triggered
  const handleHoldEnd = (normalAction: () => void) => {
    if (holdTimeoutRef.current) {
      clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    if (!holdActionExecutedRef.current) {
      normalAction();
    }
    holdActionExecutedRef.current = false;
  };

  // Cancel hold without executing action (for mouse leave)
  const handleHoldCancel = () => {
    if (holdTimeoutRef.current) {
      clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    holdActionExecutedRef.current = false;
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
    setEditDeckSharedWithTeam(deck.sharedWithTeam);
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
        sharedWithTeam: editDeckSharedWithTeam,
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

  // Helper to create a unique key for deck cards (combining cardId and isSideboard)
  const getDeckCardKey = (cardId: string, isSideboard: boolean) =>
    isSideboard ? `${cardId}_sideboard` : cardId;

  // Create optimistic deck cards (use optimistic quantities if available)
  // Filter out cards with quantity 0 to remove them visually immediately
  const optimisticDeckCards = deck?.deckCards
    .map(dc => ({
      ...dc,
      quantity: optimisticQuantities[getDeckCardKey(dc.cardId, dc.isSideboard)] ?? dc.quantity
    }))
    .filter(dc => dc.quantity > 0) ?? [];

  // Helper function to sort cards by cost then name
  const sortByCostThenName = (a: typeof optimisticDeckCards[0], b: typeof optimisticDeckCards[0]) => {
    if (a.card.cost !== b.card.cost) {
      return a.card.cost - b.card.cost;
    }
    const aTranslation = a.card.translations.find(t => t.language === language) || a.card.translations[0];
    const bTranslation = b.card.translations.find(t => t.language === language) || b.card.translations[0];
    const aFullName = aTranslation?.fullName || '';
    const bFullName = bTranslation?.fullName || '';
    return aFullName.localeCompare(bFullName);
  };

  // Create mapping of set codes to set info
  const setsMap = new Map(sets.map(s => [s.setCode, s]));

  // Generate sorted sections based on sort mode
  const getSortedSections = () => {
    // In view mode, exclude sideboard cards; in edit mode, show all cards
    const cardsToDisplay = activeTab === 'view'
      ? optimisticDeckCards.filter(dc => !dc.isSideboard)
      : optimisticDeckCards;

    if (sortMode === 'type') {
      // Sort by type (current behavior)
      return [
        { type: 'CHARACTER', label: t.cardType.CHARACTER, isSong: false },
        { type: 'ITEM', label: t.cardType.ITEM, isSong: false },
        { type: 'LOCATION', label: t.cardType.LOCATION, isSong: false },
        { type: 'ACTION', label: t.cardType.ACTION, isSong: false },
        { type: 'ACTION', label: t.cardType.SONG, isSong: true },
      ].map(({ type, label, isSong }) => {
        const cards = cardsToDisplay
          .filter((dc) => {
            if (dc.card.type !== type) return false;
            if (type === 'ACTION') {
              // Check if any translation has "Song" subtype
              const hasSongSubtype = dc.card.translations.some(t => t.subtypes?.some(s => s.toLowerCase() === 'song'));
              return isSong ? hasSongSubtype : !hasSongSubtype;
            }
            return true;
          })
          .sort(sortByCostThenName);
        return { key: `${type}-${isSong}`, label, cards, color: undefined };
      }).filter(section => section.cards.length > 0);
    } else if (sortMode === 'cost') {
      // Sort by cost
      const cards = [...cardsToDisplay].sort(sortByCostThenName);
      return [{ key: 'all-cost', label: t.decks.sortByCost, cards, color: undefined }];
    } else if (sortMode === 'name') {
      // Sort by name
      const cards = [...cardsToDisplay].sort((a, b) => {
        const aTranslation = a.card.translations.find(t => t.language === language) || a.card.translations[0];
        const bTranslation = b.card.translations.find(t => t.language === language) || b.card.translations[0];
        const aFullName = aTranslation?.fullName || '';
        const bFullName = bTranslation?.fullName || '';
        return aFullName.localeCompare(bFullName);
      });
      return [{ key: 'all-name', label: t.decks.sortByName, cards, color: undefined }];
    } else if (sortMode === 'set') {
      // Sort by set (chapter)
      const setGroups = new Map<string, typeof cardsToDisplay>();
      cardsToDisplay.forEach(dc => {
        const setCode = dc.card.setCode;
        if (!setGroups.has(setCode)) {
          setGroups.set(setCode, []);
        }
        setGroups.get(setCode)!.push(dc);
      });

      // Sort set groups by set number
      const sortedSets = Array.from(setGroups.entries())
        .sort((a, b) => {
          const numA = parseInt(a[0]);
          const numB = parseInt(b[0]);
          return numA - numB;
        });

      return sortedSets.map(([setCode, cards]) => {
        const setInfo = setsMap.get(setCode);
        const setName = setInfo?.name || '';
        const label = `${setCode} - ${setName}`;
        const sortedCards = cards.sort(sortByCostThenName);
        return { key: `set-${setCode}`, label, cards: sortedCards, color: undefined };
      });
    } else if (sortMode === 'inkwell') {
      // Sort by inkable (non-inkable first, then inkable)
      const nonInkableCards = cardsToDisplay
        .filter(dc => !dc.card.inkwell)
        .sort(sortByCostThenName);

      const inkableCards = cardsToDisplay
        .filter(dc => dc.card.inkwell)
        .sort(sortByCostThenName);

      const sections = [];

      if (nonInkableCards.length > 0) {
        sections.push({
          key: 'non-inkable',
          label: t.decks.nonInkableCards,
          cards: nonInkableCards,
          color: undefined
        });
      }

      if (inkableCards.length > 0) {
        sections.push({
          key: 'inkable',
          label: t.decks.inkableCards,
          cards: inkableCards,
          color: undefined
        });
      }

      return sections;
    } else if (sortMode === 'rarity') {
      // Sort by rarity (rarest first: Enchanted > Legendary > Super Rare > Rare > Uncommon > Common)
      const rarityOrder: Record<string, number> = {
        'ENCHANTED': 0,
        'LEGENDARY': 1,
        'SUPER_RARE': 2,
        'EPIC': 3,
        'RARE': 4,
        'UNCOMMON': 5,
        'COMMON': 6,
        'SPECIAL': 7,
        'ICONIC': 8,
      };

      const sortByRarityThenCost = (a: typeof cardsToDisplay[0], b: typeof cardsToDisplay[0]) => {
        const rarityA = rarityOrder[a.card.rarity] ?? 99;
        const rarityB = rarityOrder[b.card.rarity] ?? 99;
        if (rarityA !== rarityB) {
          return rarityA - rarityB;
        }
        return sortByCostThenName(a, b);
      };

      // Group by rarity
      const rarityGroups = new Map<string, typeof cardsToDisplay>();
      cardsToDisplay.forEach(dc => {
        const rarity = dc.card.rarity;
        if (!rarityGroups.has(rarity)) {
          rarityGroups.set(rarity, []);
        }
        rarityGroups.get(rarity)!.push(dc);
      });

      // Sort groups by rarity order and create sections
      const sortedRarities = Array.from(rarityGroups.entries())
        .sort((a, b) => (rarityOrder[a[0]] ?? 99) - (rarityOrder[b[0]] ?? 99));

      return sortedRarities.map(([rarity, cards]) => {
        const rarityLabel = t.rarity[rarity as keyof typeof t.rarity] || rarity;
        const sortedCards = cards.sort(sortByRarityThenCost);
        return { key: `rarity-${rarity}`, label: rarityLabel, cards: sortedCards, color: undefined };
      });
    } else if (sortMode === 'color') {
      // Color order (as per Lorcana standard)
      const colorOrder = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];

      const sortByColorThenCost = (a: typeof cardsToDisplay[0], b: typeof cardsToDisplay[0]) => {
        const colorA = a.card.colors.length > 0 ? colorOrder.indexOf(a.card.colors[0]) : colorOrder.length;
        const colorB = b.card.colors.length > 0 ? colorOrder.indexOf(b.card.colors[0]) : colorOrder.length;
        if (colorA !== colorB) {
          return colorA - colorB;
        }
        // If same primary color, sort by secondary color for bicolor cards
        if (a.card.colors.length > 1 && b.card.colors.length > 1) {
          const secondColorA = colorOrder.indexOf(a.card.colors[1]);
          const secondColorB = colorOrder.indexOf(b.card.colors[1]);
          if (secondColorA !== secondColorB) {
            return secondColorA - secondColorB;
          }
        }
        // Mono-color cards come before bi-color cards with same primary color
        if (a.card.colors.length !== b.card.colors.length) {
          return a.card.colors.length - b.card.colors.length;
        }
        return sortByCostThenName(a, b);
      };

      // Group by primary color
      const colorGroups = new Map<string, typeof cardsToDisplay>();
      cardsToDisplay.forEach(dc => {
        const primaryColor = dc.card.colors[0] || 'Unknown';
        if (!colorGroups.has(primaryColor)) {
          colorGroups.set(primaryColor, []);
        }
        colorGroups.get(primaryColor)!.push(dc);
      });

      // Sort groups by color order and create sections
      const sortedColors = Array.from(colorGroups.entries())
        .sort((a, b) => (colorOrder.indexOf(a[0]) ?? 99) - (colorOrder.indexOf(b[0]) ?? 99));

      return sortedColors.map(([color, cards]) => {
        const sortedCards = cards.sort(sortByColorThenCost);
        const colorLabel = t.color[color as keyof typeof t.color] || color;
        return { key: `color-${color}`, label: colorLabel, cards: sortedCards, color };
      });
    } else if (sortMode === 'custom') {
      // Sort by custom position (if available), fallback to cost
      const sortByPositionThenCost = (a: typeof cardsToDisplay[0], b: typeof cardsToDisplay[0]) => {
        // If both have positions, sort by position
        if (a.position != null && b.position != null) {
          return a.position - b.position;
        }
        // If only one has position, prioritize it
        if (a.position != null) return -1;
        if (b.position != null) return 1;
        // Fallback to cost sort
        return sortByCostThenName(a, b);
      };

      const cards = [...cardsToDisplay].sort(sortByPositionThenCost);
      return [{ key: 'all-custom', label: t.decks.sortByCustom, cards, color: undefined }];
    }
    return [];
  };

  // Get sections and apply sort direction (reverse sections and cards within each section if desc)
  const sortedSections = (() => {
    const sections = getSortedSections();
    if (sortDirection === 'desc') {
      // Reverse both the sections order and cards within each section
      return sections.reverse().map(section => ({
        ...section,
        cards: [...section.cards].reverse()
      }));
    }
    return sections;
  })();

  // A list is a free card list: no format rules, no sideboard, no sessions, no simulator
  const isList = deck?.kind === 'LIST';

  // Filter out sideboard cards for statistics calculations
  const mainDeckCards = optimisticDeckCards.filter(dc => !dc.isSideboard);

  // Calculate total cards in deck with optimistic quantities (exclude sideboard)
  const totalCards = mainDeckCards.reduce((sum, deckCard) => sum + deckCard.quantity, 0);

  // Calculate non-inkable cards count
  const nonInkableCount = mainDeckCards
    .filter(dc => !dc.card.inkwell)
    .reduce((sum, dc) => sum + dc.quantity, 0);

  // Calculate total deck price (based on CardMarket trend prices)
  const totalDeckPrice = mainDeckCards.reduce((sum, dc) => {
    const prices = dc.card.cardMarketPrices?.find(p => p.language === language) || dc.card.cardMarketPrices?.[0];
    const trend = prices?.trend ?? null;
    const low = prices?.low ?? null;
    const price = (trend !== null && Number(trend) > 0) ? trend : low;
    return sum + (price !== null ? price * dc.quantity : 0);
  }, 0);

  // Calculate price of missing cards (cards not fully owned in collection)
  const missingCardsPrice = useMemo(() => {
    if (!collectionStats || !user) return null;

    return mainDeckCards.reduce((sum, dc) => {
      const cardCollectionInfo = collectionStats.cards.find(c => c.cardId === dc.cardId);
      const totalOwned = cardCollectionInfo ? cardCollectionInfo.quantityOwned + cardCollectionInfo.foilQuantityOwned : 0;
      const missing = Math.max(0, dc.quantity - totalOwned);

      if (missing === 0) return sum;

      const prices = dc.card.cardMarketPrices?.find(p => p.language === language) || dc.card.cardMarketPrices?.[0];
      const trend = prices?.trend ?? null;
      const low = prices?.low ?? null;
      const price = (trend !== null && Number(trend) > 0) ? trend : low;

      return sum + (price !== null ? price * missing : 0);
    }, 0);
  }, [collectionStats, user, mainDeckCards, language]);

  // Calculate validity in both formats
  const { coreValid, infinityValid } = deck ? calculateDeckFormatValidity(deck) : { coreValid: false, infinityValid: false };

  // Format Coconut validity, for the Coconut card chosen on the deck
  const coconut = getCoconut(deck?.coconutKey);
  const coconutRules = deck && coconut ? coconutConfig(coconut.key) : undefined;
  const coconutValidation = deck && coconutRules ? validateDeckForGameMode(deck, coconutRules, language) : null;
  const coconutTooltip = coconut
    ? [
        `${getCoconutTitle(coconut)} — ${coconutValidation?.allPassed ? t.decks.coconutValid : t.decks.coconutInvalid}`,
        ...(coconutValidation?.rules.filter((r) => !r.passed && r.detail).map((r) => `• ${r.detail}`) ?? []),
      ].join('\n')
    : t.decks.coconutModalSubtitle;

  // Check if user is the owner of the deck
  const isOwner = user && deck && deck.userId === user.id;

  // Show inline add panel on xl+ screens for owners, but never on mobile/tablet devices
  const isXl = !useIsMobile(1280);
  const showInlineAddPanel = isXl && !!isOwner && !isMobileDevice;

  // Resizable inline panel
  const defaultInlineWidth = window.innerWidth >= 2560 ? 760 : window.innerWidth >= 1536 ? 600 : 500;
  const {
    width: inlinePanelWidth,
    isCollapsed: isInlinePanelCollapsed,
    setCollapsed: setInlinePanelCollapsed,
    handleResizeStart: handleInlineResizeStart,
    isResizing: isInlineResizing,
  } = useResizablePanel({
    defaultWidth: defaultInlineWidth,
    minWidth: 380,
    maxWidth: 900,
    storageKey: 'deckBuilder_inlinePanel',
    collapseThreshold: 320,
    side: 'right',
  });

  const isInlinePanelExpanded = showInlineAddPanel && !isInlinePanelCollapsed;

  // Can view sessions tab (from backend: owner or team member). Lists are never played.
  const canViewSessions = (deck?.canViewSessions || false) && !isList;

  // Redirect to view tab if user doesn't have access to sessions tab
  useEffect(() => {
    if (deck && !canViewSessions && activeTab === 'sessions') {
      handleTabChange('view');
    }
  }, [deck, canViewSessions, activeTab]);

  // Track previous sort mode to detect changes
  const prevSortModeRef = useRef(sortMode);

  // Animate edit button when switching to custom sort
  useEffect(() => {
    const prevSortMode = prevSortModeRef.current;
    prevSortModeRef.current = sortMode;

    // Only animate when changing TO custom mode (not when already in custom)
    if (sortMode === 'custom' && prevSortMode !== 'custom' && isOwner) {
      setIsEditButtonAnimating(true);
      const timer = setTimeout(() => {
        setIsEditButtonAnimating(false);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [sortMode, isOwner]);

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

  // Check if deck has custom order (any card has a position set)
  const hasCustomOrder = optimisticDeckCards.some(dc => dc.position != null);

  // Reorder mutation with optimistic updates
  const reorderMutation = useMutation({
    mutationFn: (cardOrders: Array<{ deckCardId: string; position: number }>) =>
      deckService.reorderDeckCards(id!, cardOrders),
    onMutate: async (cardOrders) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: ['deck', id, language] });

      // Snapshot the previous value
      const previousDeck = queryClient.getQueryData(['deck', id, language]);

      // Optimistically update the cache
      queryClient.setQueryData(['deck', id, language], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          deckCards: old.deckCards.map((dc: any) => {
            const newOrder = cardOrders.find(co => co.deckCardId === dc.id);
            if (newOrder) {
              return { ...dc, position: newOrder.position };
            }
            return dc;
          }),
        };
      });

      // Return context with the previous value
      return { previousDeck };
    },
    onError: (_err, _cardOrders, context) => {
      // Rollback to the previous value on error
      if (context?.previousDeck) {
        queryClient.setQueryData(['deck', id, language], context.previousDeck);
      }
      showToast(t.common.error, 'error');
    },
    onSettled: () => {
      // Always refetch after error or success to ensure consistency
      queryClient.invalidateQueries({ queryKey: ['deck', id, language] });
    },
    onSuccess: () => {
      showToast(t.decks.customOrderSaved, 'success');
    },
  });

  // Clear positions mutation
  const clearPositionsMutation = useMutation({
    mutationFn: () => deckService.clearDeckCardPositions(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deck', id, language] });
      showToast(t.decks.customOrderCleared, 'success');
    },
    onError: () => {
      showToast(t.common.error, 'error');
    },
  });

  // Move card in custom order (for click on left/right half)
  const moveCardInOrder = (deckCardId: string, direction: 'left' | 'right') => {
    if (!isEditingOrder) return;

    // Get current sorted cards (only main deck)
    const mainDeckCards = optimisticDeckCards.filter(dc => !dc.isSideboard);

    // Sort by position or cost
    const sortedCards = [...mainDeckCards].sort((a, b) => {
      if (a.position != null && b.position != null) {
        return a.position - b.position;
      }
      if (a.position != null) return -1;
      if (b.position != null) return 1;
      // Fallback to cost sort
      const costDiff = a.card.cost - b.card.cost;
      if (costDiff !== 0) return costDiff;
      const aName = a.card.translations[0]?.name || '';
      const bName = b.card.translations[0]?.name || '';
      return aName.localeCompare(bName);
    });

    // Find current index
    const currentIndex = sortedCards.findIndex(dc => dc.id === deckCardId);
    if (currentIndex === -1) return;

    // Calculate new index
    const newIndex = direction === 'left'
      ? Math.max(0, currentIndex - 1)
      : Math.min(sortedCards.length - 1, currentIndex + 1);

    // If no change, return
    if (currentIndex === newIndex) return;

    // Swap cards
    const newSortedCards = [...sortedCards];
    [newSortedCards[currentIndex], newSortedCards[newIndex]] =
      [newSortedCards[newIndex], newSortedCards[currentIndex]];

    // Create new positions for all cards
    const cardOrders = newSortedCards.map((dc, index) => ({
      deckCardId: dc.id,
      position: index,
    }));

    // Save to backend
    reorderMutation.mutate(cardOrders);
  };

  // Handle clear custom order
  const handleClearCustomOrder = () => {
    if (!isOwner) return;
    clearPositionsMutation.mutate();
  };

  // DnD sensors for drag and drop
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // State for active dragging card
  const [activeDragId, setActiveDragId] = useState<string | null>(null);

  // Get the active dragging card data
  const activeDragCard = activeDragId
    ? optimisticDeckCards.find(dc => dc.id === activeDragId)
    : null;

  // Handle drag start
  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(event.active.id as string);
  };

  // Handle drag end for custom sort
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    // Check if we should process the drop
    if (!isEditingOrder || !over || active.id === over.id) {
      setActiveDragId(null);
      return;
    }

    // Get current sorted cards (only main deck)
    const mainDeckCards = optimisticDeckCards.filter(dc => !dc.isSideboard);

    // Sort by position or cost
    const sortedCards = [...mainDeckCards].sort((a, b) => {
      if (a.position != null && b.position != null) {
        return a.position - b.position;
      }
      if (a.position != null) return -1;
      if (b.position != null) return 1;
      const costDiff = a.card.cost - b.card.cost;
      if (costDiff !== 0) return costDiff;
      const aName = a.card.translations[0]?.name || '';
      const bName = b.card.translations[0]?.name || '';
      return aName.localeCompare(bName);
    });

    const oldIndex = sortedCards.findIndex(dc => dc.id === active.id);
    const newIndex = sortedCards.findIndex(dc => dc.id === over.id);

    if (oldIndex !== -1 && newIndex !== -1) {
      const newSortedCards = arrayMove(sortedCards, oldIndex, newIndex);

      // Create new positions for all cards
      const cardOrders = newSortedCards.map((dc, index) => ({
        deckCardId: dc.id,
        position: index,
      }));

      // Update cache IMMEDIATELY before clearing drag state
      queryClient.setQueryData(['deck', id, language], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          deckCards: old.deckCards.map((dc: any) => {
            const newOrder = cardOrders.find(co => co.deckCardId === dc.id);
            if (newOrder) {
              return { ...dc, position: newOrder.position };
            }
            return dc;
          }),
        };
      });

      // NOW clear the drag state (after cache is updated)
      setActiveDragId(null);

      // Save to backend (will also do optimistic update but cache is already updated)
      reorderMutation.mutate(cardOrders);
    } else {
      setActiveDragId(null);
    }
  };

  if (deckLoading) {
    return (
      <div className="min-h-screen bg-gray-900">
        <Header />
        <div className="container mx-auto py-8 text-center text-white">
          {t.cardList.loading}
        </div>
      </div>
    );
  }

  if (!deck) {
    return (
      <div className="min-h-screen page-bg flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center px-4">
          <div className="max-w-2xl w-full text-center">
            {/* Animated Icon */}
            <div className="mb-8 animate-bounce">
              <svg
                className="w-32 h-32 mx-auto text-gray-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                  className="text-red-500"
                />
              </svg>
            </div>

            {/* Title with Gradient */}
            <h1 className="text-5xl md:text-6xl font-bold mb-6 text-transparent bg-clip-text bg-gradient-to-r from-gray-400 via-gray-500 to-gray-600">
              {t.userProfile.deckNotFound || 'Deck Not Found'}
            </h1>

            {/* Description */}
            <p className="text-xl text-gray-400 mb-8 leading-relaxed">
              {t.userProfile.deckNotFoundDescription || 'This deck doesn\'t exist or is no longer available. It may have been deleted or is private.'}
            </p>

            {/* Action Button */}
            <button
              onClick={() => navigate('/decks')}
              className="px-8 py-4 bg-gradient-to-r from-amber-600 to-purple-600 hover:from-amber-700 hover:to-purple-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg inline-flex items-center gap-3"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              {t.userProfile.backToDecks || 'Back to My Decks'}
            </button>

            {/* Decorative Elements */}
            <div className="mt-12 flex justify-center gap-2">
              <div className="w-2 h-2 bg-gray-600 rounded-full animate-pulse" style={{ animationDelay: '0ms' }}></div>
              <div className="w-2 h-2 bg-gray-600 rounded-full animate-pulse" style={{ animationDelay: '150ms' }}></div>
              <div className="w-2 h-2 bg-gray-600 rounded-full animate-pulse" style={{ animationDelay: '300ms' }}></div>
            </div>
          </div>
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
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <style>{`
        @keyframes rotateBorder {
          0% {
            --angle: 0deg;
          }
          100% {
            --angle: 360deg;
          }
        }

        @property --angle {
          syntax: '<angle>';
          initial-value: 0deg;
          inherits: false;
        }

        .edit-button-animate {
          position: relative;
          border: 2px solid transparent !important;
          background:
            linear-gradient(#374151, #374151) padding-box,
            conic-gradient(
              from var(--angle, 0deg),
              #A855F7 0deg,
              #3B82F6 180deg,
              #A855F7 360deg
            ) border-box !important;
          animation: rotateBorder 1s linear infinite;
        }
      `}</style>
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

      <div className="flex flex-1 min-h-0">
      <div className={`${isInlinePanelExpanded ? 'flex-1 min-w-0' : 'w-full'}`}>
      <div className="container mx-auto py-8">
        {/* Deck header */}
        <div className="mb-6">
          <div className="flex items-center gap-4 mb-4">
            <button
              onClick={() => {
                // Check if there's a previous page from the same origin
                const hasHistory = document.referrer && document.referrer.includes(window.location.origin);
                if (hasHistory) {
                  navigate(-1);
                } else {
                  // No history: go to my decks if owner, community decks otherwise
                  navigate(isOwner ? '/decks?tab=myDecks' : '/decks');
                }
              }}
              className="text-gray-400 hover:text-white transition"
            >
              ← {t.common.back}
            </button>
          </div>

          <div>
            <div>
              <div
                className={`flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-2 group/title ${isOwner ? 'cursor-pointer' : ''}`}
                onClick={isOwner ? handleOpenEditModal : undefined}
              >
                <h1
                  className="text-xl sm:text-3xl font-semibold text-transparent bg-clip-text w-fit"
                  style={getTitleGradientStyle(deck.colors)}
                >{deck.name}</h1>
                {deck.colors.length > 0 && (
                  <ColorIcons colors={deck.colors} size="md" />
                )}
                {isOwner && (
                  <Pencil
                    size={18}
                    className="text-gray-500 opacity-0 group-hover/title:opacity-100 transition-opacity"
                  />
                )}
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 md:gap-4 flex-wrap">
                  {/* Creator info */}
                  {deck.user && (
                    <Link
                      to={`/profile/${deck.user.id}`}
                      className="flex items-center gap-2 text-gray-400 hover:text-purple-400 transition"
                    >
                      <Avatar
                        src={deck.user.avatar}
                        username={deck.user.username || deck.user.discordUsername}
                        size="sm"
                      />
                      <span className="text-sm">
                        {deck.user.username || deck.user.discordUsername}
                      </span>
                    </Link>
                  )}

                  <div className="flex items-center gap-1 text-gray-400">
                    <CardStackIcon className="w-4 h-4" />
                    <span>{totalCards}</span>
                  </div>

                  {!isList && (
                    <div className="flex items-center gap-1 text-gray-400">
                      <img src={inkcostIcon} alt="Non-inkable" className="w-4 h-4" />
                      <span>{nonInkableCount}</span>
                    </div>
                  )}

                  {/* Deck price */}
                  {totalDeckPrice > 0 && (
                    <div className="flex items-center gap-1 text-sm -mt-0.5">
                      <span
                        className="text-amber-400 cursor-help"
                        title={t.collection?.totalPriceTooltip || 'Estimated price based on CardMarket trend prices (or minimum price if trend unavailable). Shipping fees not included.'}
                      >
                        {formatPrice(totalDeckPrice)}
                      </span>
                      {missingCardsPrice !== null && missingCardsPrice > 0 && collectionStats && collectionStats.percentage > 0 && collectionStats.percentage < 100 && (
                        <button
                          onClick={() => setIsMissingCardsModalOpen(true)}
                          className="text-orange-400 text-xs cursor-pointer hover:text-orange-300 hover:underline transition-colors"
                          title={t.decks.remainingPriceTooltip + ' - ' + (t.decks.clickToViewMissing || 'Click to view missing cards')}
                        >
                          ({t.decks.remaining}: {formatPrice(missingCardsPrice)})
                        </button>
                      )}
                    </div>
                  )}

                  {/* Session count - only shown if canViewSessions and > 0 */}
                  {canViewSessions && deck.sessionCount !== undefined && deck.sessionCount > 0 && (
                    <div className="flex items-center gap-1 text-gray-400" title={t.decks.sessions}>
                      <Calendar className="w-4 h-4" />
                      <span>{deck.sessionCount}</span>
                    </div>
                  )}

                  {/* Match count - only shown if canViewSessions and > 0 */}
                  {canViewSessions && deck.matchCount !== undefined && deck.matchCount > 0 && (
                    <div className="flex items-center gap-1 text-gray-400" title={t.decks.matches}>
                      <Swords className="w-4 h-4" />
                      <span>{deck.matchCount}</span>
                    </div>
                  )}
                </div>

                {/* Format validity + Archetypes */}
                <div className="flex flex-wrap items-center gap-1">
                  {/* A list has no format: a single "List" badge instead of the validity pills */}
                  {isList ? (
                    <span
                      className="px-2 md:px-3 py-1 rounded-lg text-xs md:text-sm font-semibold flex items-center gap-1 bg-teal-900/50 text-teal-300 border border-teal-600/40"
                      title={t.decks.lists.listHint}
                    >
                      <ListChecks className="w-4 h-4" />
                      {t.decks.lists.badge}
                    </span>
                  ) : (
                  <>
                  {/* CORE format validity */}
                  <span
                    className={`px-2 md:px-3 py-1 rounded-lg text-xs md:text-sm font-semibold flex items-center gap-1 ${
                      coreValid
                        ? 'bg-green-900/50 text-green-400'
                        : 'bg-red-900/50 text-red-400'
                    }`}
                  >
                    {coreValid ? '✓' : '✕'} CORE
                  </span>

                  {/* INFINITY format validity */}
                  <span
                    className={`px-2 md:px-3 py-1 rounded-lg text-xs md:text-sm font-semibold flex items-center gap-1 ${
                      infinityValid
                        ? 'bg-green-900/50 text-green-400'
                        : 'bg-red-900/50 text-red-400'
                    }`}
                  >
                    {infinityValid ? '✓' : '✕'} INFINITY
                  </span>

                  {/* Format Coconut: validity for the chosen Coconut card (owner can pick one) */}
                  {coconut ? (
                    <button
                      type="button"
                      onClick={() => isOwner && setIsCoconutModalOpen(true)}
                      disabled={!isOwner}
                      title={coconutTooltip}
                      className={`px-2 md:px-3 py-1 rounded-lg text-xs md:text-sm font-semibold flex items-center gap-1 disabled:cursor-default ${
                        coconutValidation?.allPassed
                          ? 'bg-green-900/50 text-green-400'
                          : 'bg-red-900/50 text-red-400'
                      } ${isOwner ? 'hover:ring-1 hover:ring-current' : ''}`}
                    >
                      {coconutValidation?.allPassed ? '✓' : '✕'} COCONUT
                      <TreePalm className="w-3.5 h-3.5" />
                      <span className="hidden md:inline font-normal opacity-80">· {getCoconutTitle(coconut).split(' – ')[0]}</span>
                    </button>
                  ) : isOwner ? (
                    <button
                      type="button"
                      onClick={() => setIsCoconutModalOpen(true)}
                      title={t.decks.coconutModalSubtitle}
                      className="px-2 md:px-3 py-1 rounded-lg text-xs md:text-sm font-semibold flex items-center gap-1 border border-dashed border-gray-600 text-gray-400 hover:text-amber-300 hover:border-amber-500/50 transition-colors"
                    >
                      <TreePalm className="w-3.5 h-3.5" />
                      + {t.decks.coconutButton}
                    </button>
                  ) : null}
                  </>
                  )}

                  {/* Archetypes */}
                  {deck.archetypes.map((archetype) => (
                    <span
                      key={archetype}
                      className="px-2 py-1 bg-amber-900/30 text-amber-400 rounded text-xs font-medium border border-amber-700/50"
                    >
                      {archetype}
                    </span>
                  ))}
                </div>

                {/* Description */}
                {deck.description && (
                  <div className="mt-3">
                    <CardReferencedText
                      text={deck.description}
                      className="text-gray-300 text-sm leading-relaxed"
                    />
                  </div>
                )}

                {/* Report button - shown to any viewer who isn't the owner */}
                {!isOwner && (
                  <div className="mt-2">
                    <ReportButton
                      resourceType="DECK"
                      resourceId={deck.id}
                      resourceName={deck.name}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Actions and Like buttons */}
            <div className="flex items-center justify-end gap-3 mt-4 flex-wrap">
              {/* Like button - always shown; clicking is disabled for the owner */}
              <button
                onClick={isOwner ? undefined : handleToggleLike}
                disabled={isOwner || toggleLikeMutation.isPending}
                className={`px-4 py-2 rounded-lg font-semibold transition flex items-center gap-2 ${
                  hasLiked
                    ? 'bg-blue-600 hover:bg-blue-700 text-white'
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
                    d="M14 9V5a3 3 0 00-3-3l-4 9v11h11.28a2 2 0 002-1.7l1.38-9a2 2 0 00-2-2.3H14zM7 22H4a2 2 0 01-2-2v-7a2 2 0 012-2h3"
                  />
                </svg>
                <span>{likesCount}</span>
              </button>

              {/* Desktop buttons - hidden on mobile/tablet, shown on lg+ */}
              <div className="hidden lg:flex items-center gap-3 flex-wrap">
                {/* Share & Export button */}
                <button
                  onClick={() => setIsShareExportModalOpen(true)}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition flex items-center gap-2"
                  title={t.decks.shareExport?.title || 'Partager & Exporter'}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                  </svg>
                  {t.decks.shareExport?.title || 'Partager & Exporter'}
                </button>

                {/* Simulate button */}
                {!isList && (
                  <button
                    onClick={() => navigate(`/decks/${id}/simulator`)}
                    className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-lg font-semibold transition flex items-center gap-2"
                    title={t.decks.actionsMenu.simulate || 'Simulate Game'}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {t.decks.actionsMenu.simulate || 'Simulate Game'}
                  </button>
                )}

                {/* Play on duels.ink button */}
                {!isList && (
                  <button
                    onClick={() => window.open(generateDuelsInkUrl(deck), '_blank')}
                    className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-lg font-semibold transition flex items-center gap-2"
                    title={t.decks.actionsMenu.playOnDuelsInk || 'Play on duels.ink'}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                    {t.decks.actionsMenu.playOnDuelsInk || 'Play on duels.ink'}
                  </button>
                )}

                {/* Direct Duplicate button - for logged in non-owners */}
                {user && !isOwner && (
                  <button
                    onClick={() => setShowDuplicateConfirm(true)}
                    className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                    </svg>
                    {t.decks.actionsMenu.duplicate}
                  </button>
                )}

                {/* Actions dropdown - contains Duplicate, Edit, Delete - only for owner */}
                {isOwner && (
                  <div className="relative actions-menu-container">
                    <button
                      onClick={() => setIsActionsMenuOpen(!isActionsMenuOpen)}
                      className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition flex items-center gap-2"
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

                    {isActionsMenuOpen && (
                      <div className="absolute right-0 mt-2 w-48 bg-gray-800 rounded-lg shadow-lg border border-gray-700 z-50">
                        <div className="py-1">
                          {/* Duplicate */}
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

                          {/* Edit */}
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

                          {/* Delete */}
                          <button
                            onClick={() => {
                              setIsActionsMenuOpen(false);
                              setShowDeleteConfirm(true);
                            }}
                            className="w-full px-4 py-2 text-left text-red-400 hover:bg-gray-700 hover:text-red-300 transition flex items-center gap-2"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                            {t.decks.actionsMenu.delete}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Mobile/Tablet dropdown - shown on mobile/tablet, hidden on lg+ */}
              <div className="relative actions-menu-container lg:hidden">
                <button
                  onClick={() => setIsActionsMenuOpen(!isActionsMenuOpen)}
                  className="px-4 py-2 bg-[#9D5CD0] hover:bg-[#7C3FA6] text-white rounded-lg font-semibold transition flex items-center gap-2"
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
                    {/* Share & Export - always visible */}
                    <button
                      onClick={() => {
                        setIsActionsMenuOpen(false);
                        setIsShareExportModalOpen(true);
                      }}
                      className="w-full px-4 py-2 text-left text-white hover:bg-gray-700 transition flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                      </svg>
                      {t.decks.shareExport?.title || 'Partager & Exporter'}
                    </button>

                    {/* Simulate - always visible */}
                    {!isList && (
                      <button
                        onClick={() => {
                          setIsActionsMenuOpen(false);
                          navigate(`/decks/${id}/simulator`);
                        }}
                        className="w-full px-4 py-2 text-left text-white hover:bg-gray-700 transition flex items-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {t.decks.actionsMenu.simulate || 'Simulate Game'}
                      </button>
                    )}

                    {/* Play on duels.ink - always visible */}
                    {!isList && (
                      <button
                        onClick={() => {
                          setIsActionsMenuOpen(false);
                          window.open(generateDuelsInkUrl(deck), '_blank');
                        }}
                        className="w-full px-4 py-2 text-left text-white hover:bg-gray-700 transition flex items-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                        {t.decks.actionsMenu.playOnDuelsInk || 'Play on duels.ink'}
                      </button>
                    )}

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

        {/* Tabs - show for owner or team members */}
        {canViewSessions && (
          <div className="mb-6 w-full">
            <div className="flex bg-gray-700 rounded-lg p-1">
              <button
                onClick={() => handleTabChange('view')}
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
                  {/* Stacked cards icon */}
                  <rect x="4" y="6" width="12" height="16" rx="1" strokeWidth={2} />
                  <rect x="8" y="2" width="12" height="16" rx="1" strokeWidth={2} />
                </svg>
                {t.decks.viewTab}
              </button>
              <button
                onClick={() => handleTabChange('sessions')}
                className={`flex-1 px-6 py-3 rounded-md text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${
                  activeTab === 'sessions'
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
                    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
                  />
                </svg>
                {t.deckPlay?.sessionsTab || 'Sessions'}
              </button>
            </div>
          </div>
        )}

        {/* View tab - Show cards with images and statistics */}
        {activeTab === 'view' && (
          <div className={`grid grid-cols-1 ${isInlinePanelExpanded ? 'xl:grid-cols-1 2xl:grid-cols-4' : 'xl:grid-cols-4 2xl:grid-cols-5'} gap-6`}>
            {/* Left: Card images */}
            <div data-cards-container className={`@container ${isInlinePanelExpanded ? '2xl:col-span-3' : 'xl:col-span-3 2xl:col-span-4'}`}>
              <div className="md:bg-gray-800 md:rounded-lg md:p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <h2 className="text-xl font-bold text-white hidden md:block">{t.decks.deckCards}</h2>
                    {/* Collection percentage badge with toggle (if available) */}
                    {collectionStats && user && (
                      <button
                        onClick={() => setShowCollectionIndicators(!showCollectionIndicators)}
                        className={`flex items-center gap-2 px-3 py-1 rounded text-sm font-semibold transition-all duration-200 ${
                          showCollectionIndicators
                            ? collectionStats.percentage === 100
                              ? 'bg-green-600/30 text-green-300 ring-2 ring-green-400/70 shadow-[0_0_8px_rgba(74,222,128,0.2)]'
                              : collectionStats.percentage >= 50
                              ? 'bg-orange-600/30 text-orange-300 ring-2 ring-orange-400/70 shadow-[0_0_8px_rgba(251,146,60,0.2)]'
                              : 'bg-red-600/30 text-red-300 ring-2 ring-red-400/70 shadow-[0_0_8px_rgba(248,113,113,0.2)]'
                            : 'bg-gray-800/60 text-gray-400 ring-1 ring-gray-600/40 hover:bg-gray-700/60 hover:text-gray-300'
                        }`}
                        title={showCollectionIndicators ? t.decks.hideCollectionIndicators : t.decks.showCollectionIndicators}
                      >
                        <span>{collectionStats.percentage}% {t.decks.possessed}</span>
                        {showCollectionIndicators ? (
                          // Eye open icon
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                          </svg>
                        ) : (
                          // Eye closed icon (eye with slash)
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                          </svg>
                        )}
                      </button>
                    )}
                    {/* Wishlist button */}
                    {collectionStats && user && (
                      <button
                        onClick={() => setIsWishlistModalOpen(true)}
                        className="flex items-center gap-1.5 px-3 rounded text-sm font-semibold transition bg-pink-900/50 text-pink-400 hover:opacity-80 h-7"
                        title={t.decks?.addToWishlist || 'Add to wishlist'}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                        </svg>
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 6v12m6-6H6" />
                        </svg>
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {/* Crop cards toggle - only show for stack and badge views */}
                    {(viewMode === 'stack' || viewMode === 'badge') && (
                      <button
                        onClick={() => setShowCroppedCards(!showCroppedCards)}
                        className={`p-1.5 rounded transition ${
                          showCroppedCards
                            ? 'bg-purple-600 text-white'
                            : 'text-gray-400 hover:text-white hover:bg-gray-700'
                        }`}
                        title={showCroppedCards ? 'Afficher cartes complètes' : 'Rogner les cartes (afficher seulement le haut)'}
                      >
                        {/* Crop/scissors icon */}
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 10-4.243 4.243 3 3 0 004.243-4.243zm0-5.758a3 3 0 10-4.243-4.243 3 3 0 004.243 4.243z" />
                        </svg>
                      </button>
                    )}
                    {/* Edit order mode toggle button */}
                    {sortMode === 'custom' && isOwner && (
                      <button
                        onClick={() => {
                          setIsEditingOrder(!isEditingOrder);
                          setIsEditButtonAnimating(false);
                        }}
                        className={`p-1.5 rounded transition ${
                          isEditingOrder
                            ? 'bg-purple-600 text-white'
                            : isEditButtonAnimating
                            ? 'edit-button-animate text-white'
                            : 'text-gray-400 hover:text-white hover:bg-gray-700'
                        }`}
                        title={isEditingOrder ? t.decks.exitEditMode : t.decks.editOrderMode}
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                        </svg>
                      </button>
                    )}
                    {/* Clear custom order button */}
                    {sortMode === 'custom' && isOwner && hasCustomOrder && (
                      <button
                        onClick={handleClearCustomOrder}
                        disabled={clearPositionsMutation.isPending}
                        className="p-1.5 rounded transition text-red-400 hover:text-red-300 hover:bg-gray-700 disabled:opacity-50"
                        title={t.decks.clearCustomOrder}
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                      </button>
                    )}
                    {/* View and Sort dropdown */}
                    <div className="relative">
                    <button
                      onClick={() => setIsViewMenuOpen(!isViewMenuOpen)}
                      className="p-2 rounded transition bg-gray-700 text-gray-400 hover:bg-gray-600 flex items-center gap-2"
                      title={t.decks.viewOptions}
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                      </svg>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>

                    {/* Dropdown menu */}
                    {isViewMenuOpen && (
                      <div className="absolute right-0 mt-2 w-56 bg-gray-800 rounded-lg shadow-lg border border-gray-700 z-50">
                        {/* Display Mode section */}
                        <div className="p-3 border-b border-gray-700">
                          <div className="text-xs font-semibold text-gray-400 uppercase mb-2">
                            {t.decks.displayMode}
                          </div>
                          <div className="flex gap-2">
                            {/* Stacked */}
                            <button
                              onClick={() => {
                                setViewMode('stack');
                                setIsViewMenuOpen(false);
                              }}
                              className={`flex-1 p-2 rounded transition ${
                                viewMode === 'stack'
                                  ? 'bg-purple-600 text-white'
                                  : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                              }`}
                              title={t.decks.viewModeStack}
                            >
                              <svg className="w-5 h-5 mx-auto" fill="currentColor" viewBox="0 0 24 24">
                                <rect x="4" y="3" width="16" height="2.5" rx="0.5" />
                                <rect x="4" y="7" width="16" height="2.5" rx="0.5" />
                                <rect x="4" y="11" width="16" height="10" rx="1" />
                              </svg>
                            </button>
                            {/* Badge */}
                            <button
                              onClick={() => {
                                setViewMode('badge');
                                setIsViewMenuOpen(false);
                              }}
                              className={`flex-1 p-2 rounded transition ${
                                viewMode === 'badge'
                                  ? 'bg-purple-600 text-white'
                                  : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                              }`}
                              title={t.decks.viewModeBadge}
                            >
                              <svg className="w-5 h-5 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                              </svg>
                            </button>
                            {/* List */}
                            <button
                              onClick={() => {
                                setViewMode('list');
                                setIsViewMenuOpen(false);
                              }}
                              className={`flex-1 p-2 rounded transition ${
                                viewMode === 'list'
                                  ? 'bg-purple-600 text-white'
                                  : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                              }`}
                              title={t.decks.viewModeList}
                            >
                              <svg className="w-5 h-5 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                              </svg>
                            </button>
                          </div>
                        </div>

                        {/* Cards per row (stack and badge views) */}
                        {(viewMode === 'stack' || viewMode === 'badge') && (
                          <div className="p-3 border-t border-gray-700">
                            <div className="text-xs font-semibold text-gray-400 uppercase mb-2">
                              {t.common.cardsPerRow}
                            </div>
                            <CardsPerRowControl cardsPerRow={cardsPerRow} />
                          </div>
                        )}

                        {/* Sort Direction section */}
                        <div className="p-3 border-t border-gray-700">
                          <div className="text-xs font-semibold text-gray-400 uppercase mb-2">
                            {t.decks.sortDirection}
                          </div>
                          <div className="flex gap-2">
                            {/* Ascending */}
                            <button
                              onClick={() => {
                                setSortDirection('asc');
                              }}
                              className={`flex-1 p-2 rounded transition flex items-center justify-center ${
                                sortDirection === 'asc'
                                  ? 'bg-purple-600 text-white'
                                  : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                              }`}
                              title={t.decks.ascending}
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
                              </svg>
                            </button>
                            {/* Descending */}
                            <button
                              onClick={() => {
                                setSortDirection('desc');
                              }}
                              className={`flex-1 p-2 rounded transition flex items-center justify-center ${
                                sortDirection === 'desc'
                                  ? 'bg-purple-600 text-white'
                                  : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
                              }`}
                              title={t.decks.descending}
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h9m5-4v12m0 0l-4-4m4 4l4-4" />
                              </svg>
                            </button>
                          </div>
                        </div>

                        {/* Sort Mode section */}
                        <div className="p-3 border-t border-gray-700">
                          <div className="text-xs font-semibold text-gray-400 uppercase mb-2">
                            {t.decks.sortMode}
                          </div>
                          <div className="space-y-1">
                            {/* Sort by Type */}
                            <button
                              onClick={() => {
                                setSortMode('type');
                                setIsViewMenuOpen(false);
                              }}
                              className={`w-full px-3 py-2 rounded text-left transition flex items-center gap-2 ${
                                sortMode === 'type'
                                  ? 'bg-purple-600 text-white'
                                  : 'text-gray-300 hover:bg-gray-700'
                              }`}
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                              </svg>
                              <span className="text-sm">{t.decks.sortByType}</span>
                            </button>
                            {/* Sort by Cost */}
                            <button
                              onClick={() => {
                                setSortMode('cost');
                                setIsViewMenuOpen(false);
                              }}
                              className={`w-full px-3 py-2 rounded text-left transition flex items-center gap-2 ${
                                sortMode === 'cost'
                                  ? 'bg-purple-600 text-white'
                                  : 'text-gray-300 hover:bg-gray-700'
                              }`}
                            >
                              <img src={inkIcon} alt={t.decks.sortByCost} className="w-4 h-4" />
                              <span className="text-sm">{t.decks.sortByCost}</span>
                            </button>
                            {/* Sort by Name */}
                            <button
                              onClick={() => {
                                setSortMode('name');
                                setIsViewMenuOpen(false);
                              }}
                              className={`w-full px-3 py-2 rounded text-left transition flex items-center gap-2 ${
                                sortMode === 'name'
                                  ? 'bg-purple-600 text-white'
                                  : 'text-gray-300 hover:bg-gray-700'
                              }`}
                            >
                              <ArrowDownAZ className="w-4 h-4" />
                              <span className="text-sm">{t.decks.sortByName}</span>
                            </button>
                            {/* Sort by Chapter */}
                            <button
                              onClick={() => {
                                setSortMode('set');
                                setIsViewMenuOpen(false);
                              }}
                              className={`w-full px-3 py-2 rounded text-left transition flex items-center gap-2 ${
                                sortMode === 'set'
                                  ? 'bg-purple-600 text-white'
                                  : 'text-gray-300 hover:bg-gray-700'
                              }`}
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                              </svg>
                              <span className="text-sm">{t.decks.sortBySet}</span>
                            </button>
                            {/* Sort by Inkable */}
                            <button
                              onClick={() => {
                                setSortMode('inkwell');
                                setIsViewMenuOpen(false);
                              }}
                              className={`w-full px-3 py-2 rounded text-left transition flex items-center gap-2 ${
                                sortMode === 'inkwell'
                                  ? 'bg-purple-600 text-white'
                                  : 'text-gray-300 hover:bg-gray-700'
                              }`}
                            >
                              <img src={inkwellIcon} alt={t.decks.sortByInkwell} className="w-4 h-4" />
                              <span className="text-sm">{t.decks.sortByInkwell}</span>
                            </button>
                            {/* Sort by Rarity */}
                            <button
                              onClick={() => {
                                setSortMode('rarity');
                                setIsViewMenuOpen(false);
                              }}
                              className={`w-full px-3 py-2 rounded text-left transition flex items-center gap-2 ${
                                sortMode === 'rarity'
                                  ? 'bg-purple-600 text-white'
                                  : 'text-gray-300 hover:bg-gray-700'
                              }`}
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                              </svg>
                              <span className="text-sm">{t.decks.sortByRarity}</span>
                            </button>
                            {/* Sort by Color */}
                            <button
                              onClick={() => {
                                setSortMode('color');
                                setIsViewMenuOpen(false);
                              }}
                              className={`w-full px-3 py-2 rounded text-left transition flex items-center gap-2 ${
                                sortMode === 'color'
                                  ? 'bg-purple-600 text-white'
                                  : 'text-gray-300 hover:bg-gray-700'
                              }`}
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                              </svg>
                              <span className="text-sm">{t.decks.sortByColor}</span>
                            </button>
                            {/* Sort by Custom */}
                            <button
                              onClick={() => {
                                setSortMode('custom');
                                setIsViewMenuOpen(false);
                              }}
                              className={`w-full px-3 py-2 rounded text-left transition flex items-center gap-2 ${
                                sortMode === 'custom'
                                  ? 'bg-purple-600 text-white'
                                  : 'text-gray-300 hover:bg-gray-700'
                              }`}
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                              </svg>
                              <span className="text-sm">{t.decks.sortByCustom}</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                    </div>
                  </div>
                </div>

                {/* Info message for editing cards - only for owner, not in list view */}
                {isOwner && optimisticDeckCards.length > 0 && viewMode !== 'list' && (
                  <div className="mb-4 text-xs text-gray-400 flex items-center gap-2">
                    <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="hidden md:inline">{t.decks?.editCardHintDesktop || 'Hover over a card to change its quantity'}</span>
                    <span className="md:hidden">{t.decks?.editCardHintMobile || 'Tap a card to change its quantity'}</span>
                  </div>
                )}

                {optimisticDeckCards.length === 0 ? (
                  <div className="text-center text-gray-400 py-12">
                    {t.decks.noDeckCards}
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Edit order mode info message */}
                    {isEditingOrder && (
                      <div className="bg-purple-900/30 border border-purple-500/50 rounded-lg p-3 flex items-center gap-3">
                        <svg className="w-5 h-5 text-purple-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <p className="text-sm text-purple-200">{t.decks.editOrderHelp}</p>
                      </div>
                    )}
                    {/* Display sorted sections based on sort mode */}
                    {sortedSections.map(({ key, label, cards, color }) => {
                      const isCollapsed = collapsedSections.has(key);
                      const showSectionHeader = sortedSections.length > 1;

                      const toggleSection = () => {
                        setCollapsedSections(prev => {
                          const newSet = new Set(prev);
                          if (newSet.has(key)) {
                            newSet.delete(key);
                          } else {
                            newSet.add(key);
                          }
                          return newSet;
                        });
                      };

                      return (
                        <div key={key}>
                          {/* Type separator with collapse button - only show if multiple sections */}
                          {showSectionHeader ? (
                            <button
                              onClick={toggleSection}
                              className="w-full flex items-center gap-2 mb-4 hover:opacity-80 transition cursor-pointer"
                            >
                              <div className="flex-1 h-px bg-gray-600"></div>
                              <div className="flex items-center gap-2">
                                {color && <ColorIcon color={color} size="sm" />}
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
                          ) : null}

                          {/* Cards display - changes based on view mode */}
                          {(!showSectionHeader || !isCollapsed) && (
                            <DndContext
                              sensors={sensors}
                              collisionDetection={closestCenter}
                              onDragStart={handleDragStart}
                              onDragEnd={handleDragEnd}
                            >
                              <SortableContext
                                items={cards.map(dc => dc.id)}
                                strategy={rectSortingStrategy}
                                disabled={!isEditingOrder}
                              >
                              {viewMode === 'list' ? (
                                /* List view - 3 cards per row */
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                  {cards.map((deckCard) => {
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

                                        {/* Edit controls - only for owner */}
                                        {isOwner && !deckCard.isSideboard && (
                                          <div className="flex items-center gap-1 flex-shrink-0">
                                            <button
                                              onMouseDown={() => handleMinusHoldStart(deckCard.cardId, quantity)}
                                              onMouseUp={() => handleHoldEnd(() => handleRemoveCard(deckCard.cardId))}
                                              onMouseLeave={handleHoldCancel}
                                              onClick={(e) => e.stopPropagation()}
                                              className="w-6 h-6 bg-red-600 hover:bg-red-700 text-white rounded flex items-center justify-center text-sm font-bold transition"
                                            >
                                              -
                                            </button>
                                            <span className={`w-5 text-center font-bold text-sm ${quantity > 4 && !isList ? 'text-orange-500' : 'text-white'}`}>
                                              {quantity}
                                            </span>
                                            <button
                                              onMouseDown={() => handlePlusHoldStart(deckCard.cardId)}
                                              onMouseUp={() => handleHoldEnd(() => handleAddCard(deckCard.cardId))}
                                              onMouseLeave={handleHoldCancel}
                                              onClick={(e) => e.stopPropagation()}
                                              className="w-6 h-6 bg-green-600 hover:bg-green-700 text-white rounded flex items-center justify-center text-sm font-bold transition"
                                            >
                                              +
                                            </button>
                                            {/* Move to sideboard button */}
                                            {!isList && (
                                              <button
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  handleMoveToSideboard(deckCard.cardId);
                                                }}
                                                className="w-6 h-6 bg-[#9D5CD0] hover:bg-[#7C3FA6] text-white rounded flex items-center justify-center transition ml-1"
                                                title={t.decks?.addToSideboard || 'Add to sideboard'}
                                              >
                                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                                                </svg>
                                              </button>
                                            )}
                                          </div>
                                        )}

                                        {/* Quantity display (read-only) - only when not owner */}
                                        {!isOwner && (
                                          <span className={`font-bold text-sm ${quantity > 4 && !isList ? 'text-orange-500' : 'text-white'}`}>
                                            {quantity}
                                          </span>
                                        )}

                                        {/* Quantity for sideboard cards (owner view) */}
                                        {isOwner && deckCard.isSideboard && (
                                          <span className={`font-bold text-sm ${quantity > 4 && !isList ? 'text-orange-500' : 'text-white'}`}>
                                            {quantity}
                                          </span>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                /* Grid view (stack or badge) */
                                <div ref={cardsPerRow.ref} className="grid gap-4" style={cardsPerRow.gridStyle}>
                                  {cards.map((deckCard) => {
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

                                    // Get badge text color based on quantity
                                    const getBadgeTextColor = (qty: number) => {
                                      if (qty === 1) return '#60A5FA'; // blue-400
                                      if (qty === 2) return '#A78BFA'; // violet-400
                                      if (qty === 3) return '#F472B6'; // pink-400
                                      return '#FBBF24'; // amber-400 for 4+
                                    };

                                    if (viewMode === 'stack') {
                                      // Stack view: show multiple images stacked vertically
                                      // Apply grayscale to missing cards (from bottom to top)
                                      const stackOffset = 20;
                                      const totalStackHeight = stackOffset * (quantity - 1);

                                      return (
                                        <SortableCard key={deckCard.id} id={deckCard.id} disabled={!isEditingOrder}>
                                        <div
                                          className="flex flex-col group/stack"
                                          onTouchStart={(e) => {
                                            if (isOwner && !isEditingOrder) {
                                              handleCardTap(deckCard.id, e);
                                            }
                                          }}
                                          onMouseEnter={deckCard.card.type === 'LOCATION' ? (e: React.MouseEvent) => setHoveredCard({ imageUrl, x: e.clientX, y: e.clientY }) : undefined}
                                          onMouseMove={deckCard.card.type === 'LOCATION' ? (e: React.MouseEvent) => hoveredCard && setHoveredCard({ imageUrl, x: e.clientX, y: e.clientY }) : undefined}
                                          onMouseLeave={deckCard.card.type === 'LOCATION' ? () => setHoveredCard(null) : undefined}
                                        >
                                          <div
                                            className="relative w-full"
                                            style={{
                                              paddingTop: showCroppedCards
                                                ? `calc(88% + ${totalStackHeight}px)`
                                                : `calc(140% + ${totalStackHeight}px)`,
                                            }}
                                          >
                                            {Array.from({ length: quantity }).map((_, index) => {
                                              // Bottom cards (lower indices) should be grayscale if missing
                                              // If we own 2 out of 4, indices 0 and 1 should be grayscale
                                              const shouldBeGrayscale = showCollectionIndicators && collectionStats && user && (index < (required - totalOwned));

                                              return (
                                                <div
                                                  key={index}
                                                  className={`absolute top-0 left-0 w-full transition-transform group-hover/stack:scale-[1.02] ${isEditingOrder ? 'cursor-move' : 'cursor-pointer'}`}
                                                  style={{
                                                    top: `${index * stackOffset}px`,
                                                    zIndex: index + 1,
                                                  }}
                                                  onClick={(e) => {
                                                    if (isEditingOrder) {
                                                      // In edit mode, detect left/right half click
                                                      const rect = e.currentTarget.getBoundingClientRect();
                                                      const clickX = e.clientX - rect.left;
                                                      const isLeftHalf = clickX < rect.width / 2;
                                                      moveCardInOrder(deckCard.id, isLeftHalf ? 'left' : 'right');
                                                    } else {
                                                      // Open card details modal on click (for owners, action wheel has stopPropagation)
                                                      handleCardClick(deckCard.card);
                                                    }
                                                  }}
                                                >
                                                  {showCroppedCards ? (
                                                    <div className="relative w-full overflow-hidden rounded-lg" style={{ paddingTop: '88%' }}>
                                                      {!loadedImages.has(imageUrl) && (
                                                        <div className="absolute inset-0 bg-gray-700 animate-pulse rounded-lg" />
                                                      )}
                                                      <img
                                                        src={imageUrl}
                                                        alt={`${cardName} ${index + 1}`}
                                                        className={`absolute top-0 left-0 w-full shadow-lg transition-opacity duration-300 ${loadedImages.has(imageUrl) ? 'opacity-100' : 'opacity-0'}`}
                                                        style={{
                                                          height: '159%',
                                                          objectFit: 'cover',
                                                          objectPosition: 'top',
                                                          filter: shouldBeGrayscale ? 'grayscale(100%) brightness(0.5)' : 'none',
                                                        }}
                                                        onLoad={() => handleImageLoad(imageUrl)}
                                                      />
                                                      {shouldBeGrayscale && (
                                                        <div
                                                          className="absolute inset-0 rounded-lg pointer-events-none"
                                                          style={{
                                                            backgroundColor: 'rgba(239, 68, 68, 0.45)',
                                                            mixBlendMode: 'normal'
                                                          }}
                                                        />
                                                      )}
                                                    </div>
                                                  ) : (
                                                    <div className="relative w-full">
                                                      {!loadedImages.has(imageUrl) && (
                                                        <div className="absolute inset-0 bg-gray-700 animate-pulse rounded-lg" style={{ paddingTop: '140%' }} />
                                                      )}
                                                      <img
                                                        src={getCardThumbnailUrl(imageUrl)}
                                                        alt={`${cardName} ${index + 1}`}
                                                        loading="lazy"
                                                        decoding="async"
                                                        onError={fallbackToOriginalImage}
                                                        className={`w-full rounded-lg shadow-lg transition-opacity duration-300 ${loadedImages.has(imageUrl) ? 'opacity-100' : 'opacity-0'}`}
                                                        style={{
                                                          filter: shouldBeGrayscale ? 'grayscale(100%) brightness(0.5)' : 'none',
                                                        }}
                                                        onLoad={() => handleImageLoad(imageUrl)}
                                                      />
                                                      {shouldBeGrayscale && (
                                                        <div
                                                          className="absolute inset-0 rounded-lg pointer-events-none"
                                                          style={{
                                                            backgroundColor: 'rgba(239, 68, 68, 0.45)',
                                                            mixBlendMode: 'normal'
                                                          }}
                                                        />
                                                      )}
                                                    </div>
                                                  )}
                                                </div>
                                              );
                                            })}

                                            {/* Action wheel overlay - only for owner */}
                                            {isOwner && !isEditingOrder && (
                                              <div
                                                className={`absolute inset-0 flex items-center justify-center transition-opacity duration-200 ${activeActionWheel === deckCard.id ? `opacity-100 ${wheelJustOpened === deckCard.id ? 'pointer-events-none' : 'pointer-events-auto'}` : 'opacity-0 pointer-events-none group-hover/stack:opacity-100 group-hover/stack:pointer-events-auto'}`}
                                                style={{ zIndex: quantity + 10 }}
                                                onClick={() => handleCardClick(deckCard.card)}
                                              >
                                                <div className="relative bg-black/60 rounded-3xl w-40 h-40 flex items-center justify-center" onClick={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
                                                  {/* Center: Quantity */}
                                                  <div className="w-14 h-14 bg-gray-900/90 backdrop-blur-sm rounded-full flex items-center justify-center font-bold text-white text-xl shadow-xl">
                                                    {quantity}
                                                  </div>
                                                  {/* Left: Minus */}
                                                  <button
                                                    onTouchEnd={(e) => { e.preventDefault(); handleRemoveCard(deckCard.cardId); }}
                                                    onMouseDown={() => handleMinusHoldStart(deckCard.cardId, quantity)}
                                                    onMouseUp={() => handleHoldEnd(() => handleRemoveCard(deckCard.cardId))}
                                                    onMouseLeave={handleHoldCancel}
                                                    className="absolute left-2 top-1/2 -translate-y-1/2 w-11 h-11 bg-black/70 border-2 border-[#E0115F] hover:bg-[#E0115F]/30 text-[#E0115F] rounded-full flex items-center justify-center text-2xl font-bold transition shadow-lg"
                                                  >
                                                    <span className="-mt-2">-</span>
                                                  </button>
                                                  {/* Right: Plus */}
                                                  <button
                                                    onTouchEnd={(e) => { e.preventDefault(); handleAddCard(deckCard.cardId); }}
                                                    onMouseDown={() => handlePlusHoldStart(deckCard.cardId)}
                                                    onMouseUp={() => handleHoldEnd(() => handleAddCard(deckCard.cardId))}
                                                    onMouseLeave={handleHoldCancel}
                                                    className="absolute right-2 top-1/2 -translate-y-1/2 w-11 h-11 bg-black/70 border-2 border-[#00B050] hover:bg-[#00B050]/30 text-[#00B050] rounded-full flex items-center justify-center text-2xl font-bold transition shadow-lg"
                                                  >
                                                    +
                                                  </button>
                                                  {/* Top: View details */}
                                                  <button
                                                    onClick={() => setSelectedCard(deckCard.card)}
                                                    className="absolute left-1/2 top-2 -translate-x-1/2 w-11 h-11 bg-black/70 border-2 border-[#0066CC] hover:bg-[#0066CC]/30 text-[#0066CC] rounded-full flex items-center justify-center transition shadow-lg"
                                                    title={t.cardList?.viewCard || 'View card'}
                                                  >
                                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                                    </svg>
                                                  </button>
                                                  {/* Bottom: Move to sideboard */}
                                                  {!isList && (
                                                    <button
                                                      onClick={() => handleMoveToSideboard(deckCard.cardId)}
                                                      className="absolute left-1/2 bottom-2 -translate-x-1/2 w-11 h-11 bg-black/70 border-2 border-[#9D5CD0] hover:bg-[#9D5CD0]/30 text-[#9D5CD0] rounded-full flex items-center justify-center transition shadow-lg"
                                                      title={t.decks?.addToSideboard || 'Add to sideboard'}
                                                    >
                                                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                                                      </svg>
                                                    </button>
                                                  )}
                                                  {/* Corner: Key card (background of the deck in deck lists) */}
                                                  <button
                                                    onClick={() => handleToggleKeyCard(deckCard.cardId)}
                                                    disabled={keyCardMutation.isPending}
                                                    className="absolute right-1 top-1 w-9 h-9 bg-black/70 border-2 border-amber-400 hover:bg-amber-400/30 text-amber-400 rounded-full flex items-center justify-center transition shadow-lg disabled:opacity-50"
                                                    title={deck?.keyCardId === deckCard.cardId ? t.decks.unsetKeyCard : t.decks.setKeyCard}
                                                    aria-pressed={effectiveKeyCardId === deckCard.cardId}
                                                  >
                                                    <Star className="w-5 h-5" fill={effectiveKeyCardId === deckCard.cardId ? 'currentColor' : 'none'} />
                                                  </button>
                                                </div>
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                        </SortableCard>
                                      );
                                    } else {
                                      // Badge view: single image with quantity badge
                                      return (
                                        <SortableCard key={deckCard.id} id={deckCard.id} disabled={!isEditingOrder}>
                                        <div
                                          className="flex flex-col"
                                          onTouchStart={(e) => {
                                            if (isOwner && !isEditingOrder) {
                                              handleCardTap(deckCard.id, e);
                                            }
                                          }}
                                          onMouseEnter={deckCard.card.type === 'LOCATION' ? (e: React.MouseEvent) => setHoveredCard({ imageUrl, x: e.clientX, y: e.clientY }) : undefined}
                                          onMouseMove={deckCard.card.type === 'LOCATION' ? (e: React.MouseEvent) => hoveredCard && setHoveredCard({ imageUrl, x: e.clientX, y: e.clientY }) : undefined}
                                          onMouseLeave={deckCard.card.type === 'LOCATION' ? () => setHoveredCard(null) : undefined}
                                        >
                                          <div className="relative group/badge">
                                            <div
                                              className={`relative w-full ${showCroppedCards ? 'overflow-hidden rounded-lg' : ''} ${isEditingOrder ? 'cursor-move' : 'cursor-pointer'}`}
                                              style={showCroppedCards ? { paddingTop: '88%' } : { paddingTop: !loadedImages.has(imageUrl) ? '140%' : undefined }}
                                              onClick={(e) => {
                                                if (isEditingOrder) {
                                                  // In edit mode, detect left/right half click
                                                  const rect = e.currentTarget.getBoundingClientRect();
                                                  const clickX = e.clientX - rect.left;
                                                  const isLeftHalf = clickX < rect.width / 2;
                                                  moveCardInOrder(deckCard.id, isLeftHalf ? 'left' : 'right');
                                                } else {
                                                  // Open card details modal on click (for owners, action wheel has stopPropagation)
                                                  handleCardClick(deckCard.card);
                                                }
                                              }}
                                            >
                                              {!loadedImages.has(imageUrl) && (
                                                <div className="absolute inset-0 bg-gray-700 animate-pulse rounded-lg" />
                                              )}
                                              <img
                                                src={getCardThumbnailUrl(imageUrl)}
                                                alt={cardName}
                                                loading="lazy"
                                                decoding="async"
                                                onError={fallbackToOriginalImage}
                                                className={`w-full rounded-lg shadow-lg transition-transform group-hover/badge:scale-[1.02] transition-opacity duration-300 ${
                                                  showCroppedCards ? 'absolute top-0 left-0' : ''
                                                } ${loadedImages.has(imageUrl) ? 'opacity-100' : 'opacity-0'}`}
                                                style={showCroppedCards ? {
                                                  height: '159%',
                                                  objectFit: 'cover',
                                                  objectPosition: 'top'
                                                } : undefined}
                                                onLoad={() => handleImageLoad(imageUrl)}
                                              />
                                            </div>
                                            {/* Quantity badge - hide on hover/touch for owners */}
                                            <div
                                              className={`absolute shadow-lg z-20 flex items-center ${isOwner && !isEditingOrder ? `group-hover/badge:opacity-0 ${activeActionWheel === deckCard.id ? 'opacity-0' : ''}` : ''} transition-opacity`}
                                              style={{
                                                top: '-8px',
                                                right: '-4px',
                                                backgroundColor: 'rgba(0, 0, 0, 0.85)',
                                                borderRadius: '8px',
                                                padding: '1px 8px 6px',
                                              }}
                                            >
                                              <span className="font-bold text-2xl" style={{ color: getBadgeTextColor(quantity) }}>{quantity}</span>
                                            </div>

                                            {/* Action wheel - only for owner */}
                                            {isOwner && !isEditingOrder && (
                                              <div className={`absolute inset-0 flex items-center justify-center transition-opacity duration-200 z-30 ${activeActionWheel === deckCard.id ? `opacity-100 ${wheelJustOpened === deckCard.id ? 'pointer-events-none' : 'pointer-events-auto'}` : 'opacity-0 pointer-events-none group-hover/badge:opacity-100 group-hover/badge:pointer-events-auto'}`} onClick={() => handleCardClick(deckCard.card)}>
                                                <div className="relative bg-black/60 rounded-3xl w-40 h-40 flex items-center justify-center" onClick={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
                                                  {/* Center: Quantity */}
                                                  <div className="w-14 h-14 bg-gray-900/90 backdrop-blur-sm rounded-full flex items-center justify-center font-bold text-white text-xl shadow-xl">
                                                    {quantity}
                                                  </div>
                                                  {/* Left: Minus */}
                                                  <button
                                                    onTouchEnd={(e) => { e.preventDefault(); handleRemoveCard(deckCard.cardId); }}
                                                    onMouseDown={() => handleMinusHoldStart(deckCard.cardId, quantity)}
                                                    onMouseUp={() => handleHoldEnd(() => handleRemoveCard(deckCard.cardId))}
                                                    onMouseLeave={handleHoldCancel}
                                                    className="absolute left-2 top-1/2 -translate-y-1/2 w-11 h-11 bg-black/70 border-2 border-[#E0115F] hover:bg-[#E0115F]/30 text-[#E0115F] rounded-full flex items-center justify-center text-2xl font-bold transition shadow-lg"
                                                  >
                                                    <span className="-mt-2">-</span>
                                                  </button>
                                                  {/* Right: Plus */}
                                                  <button
                                                    onTouchEnd={(e) => { e.preventDefault(); handleAddCard(deckCard.cardId); }}
                                                    onMouseDown={() => handlePlusHoldStart(deckCard.cardId)}
                                                    onMouseUp={() => handleHoldEnd(() => handleAddCard(deckCard.cardId))}
                                                    onMouseLeave={handleHoldCancel}
                                                    className="absolute right-2 top-1/2 -translate-y-1/2 w-11 h-11 bg-black/70 border-2 border-[#00B050] hover:bg-[#00B050]/30 text-[#00B050] rounded-full flex items-center justify-center text-2xl font-bold transition shadow-lg"
                                                  >
                                                    +
                                                  </button>
                                                  {/* Top: View details */}
                                                  <button
                                                    onClick={() => setSelectedCard(deckCard.card)}
                                                    className="absolute left-1/2 top-2 -translate-x-1/2 w-11 h-11 bg-black/70 border-2 border-[#0066CC] hover:bg-[#0066CC]/30 text-[#0066CC] rounded-full flex items-center justify-center transition shadow-lg"
                                                    title={t.cardList?.viewCard || 'View card'}
                                                  >
                                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                                    </svg>
                                                  </button>
                                                  {/* Bottom: Move to sideboard */}
                                                  {!isList && (
                                                    <button
                                                      onClick={() => handleMoveToSideboard(deckCard.cardId)}
                                                      className="absolute left-1/2 bottom-2 -translate-x-1/2 w-11 h-11 bg-black/70 border-2 border-[#9D5CD0] hover:bg-[#9D5CD0]/30 text-[#9D5CD0] rounded-full flex items-center justify-center transition shadow-lg"
                                                      title={t.decks?.addToSideboard || 'Add to sideboard'}
                                                    >
                                                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                                                      </svg>
                                                    </button>
                                                  )}
                                                  {/* Corner: Key card (background of the deck in deck lists) */}
                                                  <button
                                                    onClick={() => handleToggleKeyCard(deckCard.cardId)}
                                                    disabled={keyCardMutation.isPending}
                                                    className="absolute right-1 top-1 w-9 h-9 bg-black/70 border-2 border-amber-400 hover:bg-amber-400/30 text-amber-400 rounded-full flex items-center justify-center transition shadow-lg disabled:opacity-50"
                                                    title={deck?.keyCardId === deckCard.cardId ? t.decks.unsetKeyCard : t.decks.setKeyCard}
                                                    aria-pressed={effectiveKeyCardId === deckCard.cardId}
                                                  >
                                                    <Star className="w-5 h-5" fill={effectiveKeyCardId === deckCard.cardId ? 'currentColor' : 'none'} />
                                                  </button>
                                                </div>
                                              </div>
                                            )}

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
                                        </div>
                                        </SortableCard>
                                      );
                                    }
                                  })}
                                </div>
                              )}
                              </SortableContext>
                              {/* Drag overlay - shows floating card while dragging */}
                              <DragOverlay>
                                {activeDragCard ? (
                                  <div
                                    className="border-4 border-purple-500 rounded-lg overflow-hidden"
                                    style={{
                                      transform: 'rotate(3deg)',
                                      boxShadow: '0 0 30px rgba(168, 85, 247, 0.6)',
                                      width: 'fit-content'
                                    }}
                                  >
                                    <img
                                      src={activeDragCard.card.translations.find(t => t.language === language)?.imageUrl || activeDragCard.card.imageUrl}
                                      alt={activeDragCard.card.translations.find(t => t.language === language)?.name || 'Card'}
                                      className="w-32 block"
                                    />
                                  </div>
                                ) : null}
                              </DragOverlay>
                            </DndContext>
                          )}
                        </div>
                      );
                    })}

                    {/* Sideboard section */}
                    {(() => {
                      const sideboardCards = optimisticDeckCards
                        .filter(dc => dc.isSideboard)
                        .sort(sortByCostThenName);

                      // A list has no sideboard
                      if (isList) return null;

                      // Show section if there are cards, or if owner (so they can add cards)
                      if (sideboardCards.length === 0 && !isOwner) return null;

                      return (
                        <div key="sideboard-section" className="mt-8">
                          {/* Sideboard separator */}
                          <div className="flex items-center gap-2 mb-4">
                            <div className="flex-1 h-px bg-purple-600"></div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-purple-400 uppercase">{t.decks.sideboard}</span>
                              <span className="text-xs text-purple-400">
                                ({sideboardCards.reduce((sum, dc) => sum + dc.quantity, 0)} / 30)
                              </span>
                            </div>
                            <div className="flex-1 h-px bg-purple-600"></div>
                          </div>

                          {/* Empty state for sideboard */}
                          {sideboardCards.length === 0 && (
                            <div className="text-center text-gray-400 py-8">
                              {t.decks.noSideboardCards || 'No cards in sideboard'}
                            </div>
                          )}

                          {/* Display sideboard cards - changes based on view mode */}
                          {sideboardCards.length > 0 && viewMode === 'list' ? (
                            /* List view - 3 cards per row */
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                              {sideboardCards.map((deckCard) => {
                                const translation = deckCard.card.translations.find(t => t.language === language) || deckCard.card.translations[0];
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

                                return (
                                  <div
                                    key={deckCard.id}
                                    className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-700 transition cursor-pointer"
                                    style={borderStyle}
                                    onClick={() => setSelectedCard(deckCard.card)}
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

                                    {/* Edit controls - only for owner */}
                                    {isOwner && (
                                      <div className="flex items-center gap-1 flex-shrink-0">
                                        <button
                                          onMouseDown={() => handleMinusHoldStart(deckCard.cardId, quantity)}
                                          onMouseUp={() => handleHoldEnd(() => handleRemoveCard(deckCard.cardId, false, true))}
                                          onMouseLeave={handleHoldCancel}
                                          onClick={(e) => e.stopPropagation()}
                                          className="w-6 h-6 bg-red-600 hover:bg-red-700 text-white rounded flex items-center justify-center text-sm font-bold transition"
                                        >
                                          -
                                        </button>
                                        <span className={`w-5 text-center font-bold text-sm ${quantity > 4 && !isList ? 'text-orange-500' : 'text-white'}`}>
                                          {quantity}
                                        </span>
                                        <button
                                          onMouseDown={() => handlePlusHoldStart(deckCard.cardId, true)}
                                          onMouseUp={() => handleHoldEnd(() => handleAddCard(deckCard.cardId, true))}
                                          onMouseLeave={handleHoldCancel}
                                          onClick={(e) => e.stopPropagation()}
                                          className="w-6 h-6 bg-green-600 hover:bg-green-700 text-white rounded flex items-center justify-center text-sm font-bold transition"
                                        >
                                          +
                                        </button>
                                        {/* Move to deck button */}
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleMoveToDeck(deckCard.cardId);
                                          }}
                                          className="w-6 h-6 bg-[#9D5CD0] hover:bg-[#7C3FA6] text-white rounded flex items-center justify-center transition ml-1"
                                          title={t.decks?.moveToDeck || 'Move to deck'}
                                        >
                                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
                                          </svg>
                                        </button>
                                      </div>
                                    )}

                                    {/* Quantity display (read-only) - only when not owner */}
                                    {!isOwner && (
                                      <span className={`font-bold text-sm ${quantity > 4 && !isList ? 'text-orange-500' : 'text-white'}`}>
                                        {quantity}
                                      </span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          ) : sideboardCards.length > 0 ? (
                            /* Grid view (stack or badge) */
                            <div ref={cardsPerRow.ref} className="grid gap-4" style={cardsPerRow.gridStyle}>
                              {sideboardCards.map((deckCard) => {
                                const translation = deckCard.card.translations.find(t => t.language === language) || deckCard.card.translations[0];
                                const imageUrl = translation?.imageUrl || deckCard.card.imageUrl;
                                const cardName = translation?.name ?? 'Card';
                                const quantity = deckCard.quantity;

                                // Get badge text color based on quantity
                                const getBadgeTextColor = (qty: number) => {
                                  if (qty === 1) return '#60A5FA'; // blue-400
                                  if (qty === 2) return '#A78BFA'; // violet-400
                                  if (qty === 3) return '#F472B6'; // pink-400
                                  return '#FBBF24'; // amber-400 for 4+
                                };

                                if (viewMode === 'stack') {
                                  // Stack view: show multiple images stacked vertically
                                  const stackOffset = 20;
                                  const totalStackHeight = stackOffset * (quantity - 1);

                                  return (
                                    <div
                                      key={deckCard.id}
                                      className="group/stack-sb"
                                      onTouchStart={(e) => {
                                        if (isOwner) {
                                          handleCardTap(`sb-${deckCard.id}`, e);
                                        }
                                      }}
                                      onMouseEnter={deckCard.card.type === 'LOCATION' ? (e: React.MouseEvent) => setHoveredCard({ imageUrl, x: e.clientX, y: e.clientY }) : undefined}
                                      onMouseMove={deckCard.card.type === 'LOCATION' ? (e: React.MouseEvent) => hoveredCard && setHoveredCard({ imageUrl, x: e.clientX, y: e.clientY }) : undefined}
                                      onMouseLeave={deckCard.card.type === 'LOCATION' ? () => setHoveredCard(null) : undefined}
                                    >
                                      <div
                                        className="relative w-full"
                                        style={{
                                          paddingTop: showCroppedCards
                                            ? `calc(88% + ${totalStackHeight}px)`
                                            : `calc(140% + ${totalStackHeight}px)`,
                                        }}
                                      >
                                        {Array.from({ length: quantity }).map((_, index) => (
                                          <div
                                            key={index}
                                            className={`absolute top-0 left-0 w-full transition-transform group-hover/stack-sb:scale-[1.02] cursor-pointer`}
                                            style={{
                                              top: `${index * stackOffset}px`,
                                              zIndex: index + 1,
                                            }}
                                            onClick={() => {
                                              // Open card details modal on click (for owners, action wheel has stopPropagation)
                                              handleCardClick(deckCard.card);
                                            }}
                                          >
                                            {showCroppedCards ? (
                                              <div className="relative w-full overflow-hidden rounded-lg" style={{ paddingTop: '88%' }}>
                                                {!loadedImages.has(imageUrl) && (
                                                  <div className="absolute inset-0 bg-gray-700 animate-pulse rounded-lg" />
                                                )}
                                                <img
                                                  src={imageUrl}
                                                  alt={`${cardName} ${index + 1}`}
                                                  className={`absolute top-0 left-0 w-full shadow-lg transition-opacity duration-300 ${loadedImages.has(imageUrl) ? 'opacity-100' : 'opacity-0'}`}
                                                  style={{
                                                    height: '159%',
                                                    objectFit: 'cover',
                                                    objectPosition: 'top',
                                                  }}
                                                  onLoad={() => handleImageLoad(imageUrl)}
                                                />
                                              </div>
                                            ) : (
                                              <div className="relative w-full">
                                                {!loadedImages.has(imageUrl) && (
                                                  <div className="absolute inset-0 bg-gray-700 animate-pulse rounded-lg" style={{ paddingTop: '140%' }} />
                                                )}
                                                <img
                                                  src={getCardThumbnailUrl(imageUrl)}
                                                  alt={`${cardName} ${index + 1}`}
                                                  loading="lazy"
                                                  decoding="async"
                                                  onError={fallbackToOriginalImage}
                                                  className={`w-full rounded-lg shadow-lg transition-opacity duration-300 ${loadedImages.has(imageUrl) ? 'opacity-100' : 'opacity-0'}`}
                                                  onLoad={() => handleImageLoad(imageUrl)}
                                                />
                                              </div>
                                            )}
                                          </div>
                                        ))}

                                        {/* Action wheel overlay - only for owner */}
                                        {isOwner && (
                                          <div
                                            className={`absolute inset-0 flex items-center justify-center transition-opacity duration-200 ${activeActionWheel === `sb-${deckCard.id}` ? `opacity-100 ${wheelJustOpened === `sb-${deckCard.id}` ? 'pointer-events-none' : 'pointer-events-auto'}` : 'opacity-0 pointer-events-none group-hover/stack-sb:opacity-100 group-hover/stack-sb:pointer-events-auto'}`}
                                            style={{ zIndex: quantity + 10 }}
                                            onClick={() => handleCardClick(deckCard.card)}
                                          >
                                            <div className="relative bg-black/60 rounded-3xl w-40 h-40 flex items-center justify-center" onClick={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
                                              {/* Center: Quantity */}
                                              <div className="w-14 h-14 bg-gray-900/90 backdrop-blur-sm rounded-full flex items-center justify-center font-bold text-white text-xl shadow-xl">
                                                {quantity}
                                              </div>
                                              {/* Left: Minus */}
                                              <button
                                                onTouchEnd={(e) => { e.preventDefault(); handleRemoveCard(deckCard.cardId, false, true); }}
                                                onMouseDown={() => handleMinusHoldStart(deckCard.cardId, quantity)}
                                                onMouseUp={() => handleHoldEnd(() => handleRemoveCard(deckCard.cardId, false, true))}
                                                onMouseLeave={handleHoldCancel}
                                                className="absolute left-2 top-1/2 -translate-y-1/2 w-11 h-11 bg-black/70 border-2 border-[#E0115F] hover:bg-[#E0115F]/30 text-[#E0115F] rounded-full flex items-center justify-center text-2xl font-bold transition shadow-lg"
                                              >
                                                <span className="-mt-2">-</span>
                                              </button>
                                              {/* Right: Plus */}
                                              <button
                                                onTouchEnd={(e) => { e.preventDefault(); handleAddCard(deckCard.cardId, true); }}
                                                onMouseDown={() => handlePlusHoldStart(deckCard.cardId)}
                                                onMouseUp={() => handleHoldEnd(() => handleAddCard(deckCard.cardId, true))}
                                                onMouseLeave={handleHoldCancel}
                                                className="absolute right-2 top-1/2 -translate-y-1/2 w-11 h-11 bg-black/70 border-2 border-[#00B050] hover:bg-[#00B050]/30 text-[#00B050] rounded-full flex items-center justify-center text-2xl font-bold transition shadow-lg"
                                              >
                                                +
                                              </button>
                                              {/* Top: Move to deck (arrow up) */}
                                              <button
                                                onClick={() => handleMoveToDeck(deckCard.cardId)}
                                                className="absolute left-1/2 top-2 -translate-x-1/2 w-11 h-11 bg-black/70 border-2 border-[#9D5CD0] hover:bg-[#9D5CD0]/30 text-[#9D5CD0] rounded-full flex items-center justify-center transition shadow-lg"
                                                title={t.decks?.moveToDeck || 'Move to deck'}
                                              >
                                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
                                                </svg>
                                              </button>
                                              {/* Bottom: View details */}
                                              <button
                                                onClick={() => setSelectedCard(deckCard.card)}
                                                className="absolute left-1/2 bottom-2 -translate-x-1/2 w-11 h-11 bg-black/70 border-2 border-[#0066CC] hover:bg-[#0066CC]/30 text-[#0066CC] rounded-full flex items-center justify-center transition shadow-lg"
                                                title={t.cardList?.viewCard || 'View card'}
                                              >
                                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                                </svg>
                                              </button>
                                            </div>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  );
                                } else {
                                  // Badge view: single image with quantity badge
                                  return (
                                    <div
                                      key={deckCard.id}
                                      className="relative group/badge-sb"
                                      onTouchStart={(e) => {
                                        if (isOwner) {
                                          handleCardTap(`sb-${deckCard.id}`, e);
                                        }
                                      }}
                                      onMouseEnter={deckCard.card.type === 'LOCATION' ? (e: React.MouseEvent) => setHoveredCard({ imageUrl, x: e.clientX, y: e.clientY }) : undefined}
                                      onMouseMove={deckCard.card.type === 'LOCATION' ? (e: React.MouseEvent) => hoveredCard && setHoveredCard({ imageUrl, x: e.clientX, y: e.clientY }) : undefined}
                                      onMouseLeave={deckCard.card.type === 'LOCATION' ? () => setHoveredCard(null) : undefined}
                                    >
                                      <div
                                        className={`relative w-full ${showCroppedCards ? 'overflow-hidden rounded-lg' : ''} cursor-pointer`}
                                        style={showCroppedCards ? { paddingTop: '88%' } : { paddingTop: !loadedImages.has(imageUrl) ? '140%' : undefined }}
                                        onClick={() => {
                                          // Open card details modal on click (for owners, action wheel has stopPropagation)
                                          handleCardClick(deckCard.card);
                                        }}
                                      >
                                        {!loadedImages.has(imageUrl) && (
                                          <div className="absolute inset-0 bg-gray-700 animate-pulse rounded-lg" />
                                        )}
                                        <img
                                          src={imageUrl}
                                          alt={cardName}
                                          className={`w-full rounded-lg shadow-lg transition-transform group-hover/badge-sb:scale-[1.02] transition-opacity duration-300 ${
                                            showCroppedCards ? 'absolute top-0 left-0' : ''
                                          } ${loadedImages.has(imageUrl) ? 'opacity-100' : 'opacity-0'}`}
                                          style={showCroppedCards ? {
                                            height: '159%',
                                            objectFit: 'cover',
                                            objectPosition: 'top'
                                          } : undefined}
                                          onLoad={() => handleImageLoad(imageUrl)}
                                        />
                                      </div>
                                      {/* Quantity badge - hide on hover/touch for owners */}
                                      <div
                                        className={`absolute shadow-lg z-20 flex items-center ${isOwner ? `group-hover/badge-sb:opacity-0 ${activeActionWheel === `sb-${deckCard.id}` ? 'opacity-0' : ''}` : ''} transition-opacity`}
                                        style={{
                                          top: '-8px',
                                          right: '-4px',
                                          backgroundColor: 'rgba(0, 0, 0, 0.85)',
                                          borderRadius: '8px',
                                          padding: '1px 8px 6px',
                                        }}
                                      >
                                        <span className="font-bold text-2xl" style={{ color: getBadgeTextColor(quantity) }}>{quantity}</span>
                                      </div>

                                      {/* Action wheel - only for owner */}
                                      {isOwner && (
                                        <div className={`absolute inset-0 flex items-center justify-center transition-opacity duration-200 z-30 ${activeActionWheel === `sb-${deckCard.id}` ? `opacity-100 ${wheelJustOpened === `sb-${deckCard.id}` ? 'pointer-events-none' : 'pointer-events-auto'}` : 'opacity-0 pointer-events-none group-hover/badge-sb:opacity-100 group-hover/badge-sb:pointer-events-auto'}`} onClick={() => handleCardClick(deckCard.card)}>
                                          <div className="relative bg-black/60 rounded-3xl w-40 h-40 flex items-center justify-center" onClick={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}>
                                            {/* Center: Quantity */}
                                            <div className="w-14 h-14 bg-gray-900/90 backdrop-blur-sm rounded-full flex items-center justify-center font-bold text-white text-xl shadow-xl">
                                              {quantity}
                                            </div>
                                            {/* Left: Minus */}
                                            <button
                                              onMouseDown={() => handleMinusHoldStart(deckCard.cardId, quantity)}
                                              onMouseUp={() => handleHoldEnd(() => handleRemoveCard(deckCard.cardId, false, true))}
                                              onMouseLeave={handleHoldCancel}
                                              className="absolute left-2 top-1/2 -translate-y-1/2 w-11 h-11 bg-black/70 border-2 border-[#E0115F] hover:bg-[#E0115F]/30 text-[#E0115F] rounded-full flex items-center justify-center text-2xl font-bold transition shadow-lg"
                                            >
                                              <span className="-mt-2">-</span>
                                            </button>
                                            {/* Right: Plus */}
                                            <button
                                              onTouchEnd={(e) => { e.preventDefault(); handleAddCard(deckCard.cardId, true); }}
                                              onMouseDown={() => handlePlusHoldStart(deckCard.cardId)}
                                              onMouseUp={() => handleHoldEnd(() => handleAddCard(deckCard.cardId, true))}
                                              onMouseLeave={handleHoldCancel}
                                              className="absolute right-2 top-1/2 -translate-y-1/2 w-11 h-11 bg-black/70 border-2 border-[#00B050] hover:bg-[#00B050]/30 text-[#00B050] rounded-full flex items-center justify-center text-2xl font-bold transition shadow-lg"
                                            >
                                              +
                                            </button>
                                            {/* Top: Move to deck (arrow up) */}
                                            <button
                                              onClick={() => handleMoveToDeck(deckCard.cardId)}
                                              className="absolute left-1/2 top-2 -translate-x-1/2 w-11 h-11 bg-black/70 border-2 border-[#9D5CD0] hover:bg-[#9D5CD0]/30 text-[#9D5CD0] rounded-full flex items-center justify-center transition shadow-lg"
                                              title={t.decks?.moveToDeck || 'Move to deck'}
                                            >
                                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
                                              </svg>
                                            </button>
                                            {/* Bottom: View details */}
                                            <button
                                              onClick={() => setSelectedCard(deckCard.card)}
                                              className="absolute left-1/2 bottom-2 -translate-x-1/2 w-11 h-11 bg-black/70 border-2 border-[#0066CC] hover:bg-[#0066CC]/30 text-[#0066CC] rounded-full flex items-center justify-center transition shadow-lg"
                                              title={t.cardList?.viewCard || 'View card'}
                                            >
                                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                              </svg>
                                            </button>
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  );
                                }
                              })}
                            </div>
                          ) : null}
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Advanced statistics (25%) */}
            <div className={`${isInlinePanelExpanded ? '2xl:col-span-1' : 'xl:col-span-1'} space-y-4`}>
              {/* YouTube Video - show if URL exists */}
              {deck.youtubeUrl && getYoutubeEmbedUrl(deck.youtubeUrl) && (
                <div className="md:bg-gray-800 md:rounded-lg md:p-6">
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
              <div className="px-2 md:px-6 md:bg-gray-800 md:rounded-lg md:p-6 space-y-4">
                <h2 className="text-xl font-bold text-white pb-2">{t.decks.statistics}</h2>

                {/* Total cards */}
                <div>
                  <div className="flex items-center justify-between text-sm text-gray-400 mb-1">
                    <div className="flex items-center gap-2">
                      <CardStackIcon className="w-4 h-4" />
                      <span>{t.decks.totalCards}</span>
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-white">{isList ? totalCards : `${totalCards} / 60`}</div>
                  {!isList && (
                    <div className="w-full bg-gray-700 rounded-full h-2 mt-2">
                      <div
                        className={`h-2 rounded-full ${totalCards >= 60 ? 'bg-green-500' : 'bg-amber-500'}`}
                        style={{ width: `${Math.min((totalCards / 60) * 100, 100)}%` }}
                      />
                    </div>
                  )}
                </div>

                {/* Basic stats */}
                <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 ${isInlinePanelExpanded ? 'xl:grid-cols-1' : 'xl:grid-cols-1 2xl:grid-cols-2'} gap-2 text-sm`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" strokeWidth="2" strokeLinecap="round"/>
                      </svg>
                      <span className="text-gray-400">{t.decks.characters}</span>
                    </div>
                    <span className="text-white font-semibold">
                      {mainDeckCards.filter(dc => dc.card.type === 'CHARACTER').reduce((sum, dc) => sum + dc.quantity, 0)}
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
                        const totalActions = mainDeckCards.filter(dc => dc.card.type === 'ACTION').reduce((sum, dc) => sum + dc.quantity, 0);
                        const songsCount = mainDeckCards.filter(dc => dc.card.type === 'ACTION' && dc.card.translations.some(t => t.subtypes?.some(s => s.toLowerCase() === 'song'))).reduce((sum, dc) => sum + dc.quantity, 0);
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
                      {mainDeckCards.filter(dc => dc.card.type === 'ITEM').reduce((sum, dc) => sum + dc.quantity, 0)}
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
                      {mainDeckCards.filter(dc => dc.card.type === 'LOCATION').reduce((sum, dc) => sum + dc.quantity, 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <img src={inkwellIcon} alt="Inkable" className="w-4 h-4" />
                      <span className="text-gray-400">{t.decks.inkableCards}</span>
                    </div>
                    <span className="text-white font-semibold">
                      {mainDeckCards.filter(dc => dc.card.inkwell).reduce((sum, dc) => sum + dc.quantity, 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <img src={inkcostIcon} alt="Non-inkable" className="w-4 h-4" />
                      <span className="text-gray-400">{t.decks.nonInkableCards}</span>
                    </div>
                    <span className="text-white font-semibold">
                      {mainDeckCards.filter(dc => !dc.card.inkwell).reduce((sum, dc) => sum + dc.quantity, 0)}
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
                      ? (mainDeckCards.reduce((sum, dc) => sum + dc.card.cost * dc.quantity, 0) / totalCards).toFixed(1)
                      : '0.0'}
                  </div>
                </div>

                {/* Shared statistics component */}
                <DeckStatistics deckCards={mainDeckCards} sets={sets} />
              </div>
            </div>

            {/* Card preview on hover */}
            {hoveredCard && (() => {
              const isHoveredLocation = deck?.deckCards.some(dc => {
                const t = dc.card.translations.find((tr: any) => tr.language === language) || dc.card.translations[0];
                return (t?.imageUrl || dc.card.imageUrl) === hoveredCard.imageUrl && dc.card.type === 'LOCATION';
              });
              const previewWidth = 256;
              const previewOffset = 60;
              const showOnLeft = (window.innerWidth - hoveredCard.x) < (previewWidth + previewOffset + 20);
              return (
                <div
                  className="fixed z-[9999] pointer-events-none hidden md:block"
                  style={{
                    left: showOnLeft ? `${hoveredCard.x - previewOffset - previewWidth}px` : `${hoveredCard.x + previewOffset}px`,
                    top: `${hoveredCard.y - 150}px`,
                  }}
                >
                  <img
                    src={hoveredCard.imageUrl}
                    alt="Card preview"
                    className="w-64 rounded-lg shadow-2xl"
                    style={isHoveredLocation ? { transform: 'rotate(90deg)' } : undefined}
                  />
                </div>
              );
            })()}
          </div>
        )}

        {/* Sessions tab - Show play sessions and match tracking */}
        {activeTab === 'sessions' && canViewSessions && id && (
          <div className="space-y-4">
            {/* Share button for owners */}
            {isOwner && (
              <div className="flex justify-end">
                <button
                  onClick={() => setIsShareSessionsModalOpen(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition text-sm"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                  </svg>
                  {t.deckPlay?.shareSessions || 'Share Sessions'}
                </button>
              </div>
            )}
            <SessionsTab deckId={id} readOnly={!canViewSessions} />
          </div>
        )}
      </div>

      {/* Card preview modal */}
      <CardDetailsModal
        card={selectedCard}
        onClose={() => setSelectedCard(null)}
        deckCards={sortedSections.flatMap(section => section.cards.map(dc => dc.card))}
        onNavigate={setSelectedCard}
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
            className="bg-gray-800 rounded-none md:rounded-lg p-4 md:p-8 w-full h-full md:h-auto md:max-w-2xl md:mx-4 md:max-h-[90vh] overflow-y-auto relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              onClick={() => setIsEditModalOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white transition p-1 rounded hover:bg-gray-700"
              aria-label="Close"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <h2 className="text-2xl font-bold text-white mb-6">{isList ? t.decks.lists.editList : t.decks.editDeck}</h2>

            <form onSubmit={handleSubmitEditDeck} className="space-y-6">
              {/* Deck name */}
              <div>
                <label htmlFor="editDeckName" className="block text-sm font-medium text-gray-300 mb-2">
                  {isList ? t.decks.lists.listName : t.decks.deckName}
                </label>
                <input
                  type="text"
                  id="editDeckName"
                  value={editDeckName}
                  onChange={(e) => setEditDeckName(e.target.value)}
                  placeholder={t.decks.deckNamePlaceholder}
                  maxLength={60}
                  className={`w-full px-4 py-2 bg-gray-700 text-white rounded-lg border focus:outline-none ${
                    editDeckName.length > 60
                      ? 'border-red-500 focus:border-red-500'
                      : 'border-gray-600 focus:border-purple-500'
                  }`}
                  required
                />
                <div className="flex justify-between items-center mt-1">
                  <div className="text-xs text-gray-400">
                    {editDeckName.length}/60
                  </div>
                  {editDeckName.length > 60 && (
                    <div className="text-xs text-red-400">
                      {t.decks.deckNameTooLong}
                    </div>
                  )}
                </div>
              </div>

              {/* Deck description */}
              <div>
                <label htmlFor="editDeckDescription" className="block text-sm font-medium text-gray-300 mb-2">
                  {t.decks.deckDescription} <span className="text-gray-500">({t.common.optional})</span>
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
                  {t.decks.youtubeUrl} <span className="text-gray-500">({t.common.optional})</span>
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
                    {t.decks.selectArchetypes} <span className="text-gray-500">({t.common.optional})</span>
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

              {/* Share with team toggle */}
              <div>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editDeckSharedWithTeam}
                    onChange={(e) => setEditDeckSharedWithTeam(e.target.checked)}
                    className="w-5 h-5 rounded border-gray-600 bg-gray-700 text-blue-600 focus:ring-blue-500 focus:ring-offset-gray-800"
                  />
                  <div>
                    <span className="text-sm font-medium text-gray-300">
                      {t.decks.sharedWithTeam}
                    </span>
                    <p className="text-xs text-gray-400">
                      {t.decks.sharedWithTeamDescription}
                    </p>
                  </div>
                </label>
              </div>

              {/* Deck <-> list conversion */}
              <div className="pt-4 border-t border-gray-700">
                <span className="block text-sm font-medium text-gray-300 mb-1">{t.decks.lists.convertTitle}</span>
                <p className="text-xs text-gray-400 mb-3">
                  {isList ? t.decks.lists.typeListHint : t.decks.lists.typeDeckHint}
                </p>
                <button
                  type="button"
                  onClick={() => setKindConvertTarget(isList ? 'DECK' : 'LIST')}
                  disabled={convertKindMutation.isPending}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition disabled:opacity-50 ${
                    isList
                      ? 'border-purple-500/50 text-purple-300 hover:bg-purple-500/10'
                      : 'border-teal-500/50 text-teal-300 hover:bg-teal-500/10'
                  }`}
                >
                  {isList ? <Layers className="w-4 h-4" /> : <ListChecks className="w-4 h-4" />}
                  {isList ? t.decks.lists.convertToDeck : t.decks.lists.convertToList}
                </button>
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
                  disabled={!editDeckName.trim() || editDeckName.length > 60 || updateDeckMutation.isPending}
                  className="flex-1 px-4 py-2 bg-[#9D5CD0] hover:bg-[#7C3FA6] text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {updateDeckMutation.isPending ? '...' : t.common.confirm}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Coconut card picker - only for owners */}
      {isOwner && deck && (
        <CoconutSelectModal
          isOpen={isCoconutModalOpen}
          onClose={() => setIsCoconutModalOpen(false)}
          selectedKey={deck.coconutKey}
          suggestedKey={suggestCoconutKey(deck)}
          onSelect={(key) => coconutMutation.mutate(key)}
          isSaving={coconutMutation.isPending}
        />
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

      {/* Deck <-> list conversion confirmation - only for owners */}
      {isOwner && (
        <ConfirmDialog
          isOpen={kindConvertTarget !== null}
          onClose={() => setKindConvertTarget(null)}
          onConfirm={() => kindConvertTarget && convertKindMutation.mutate(kindConvertTarget)}
          title={kindConvertTarget === 'LIST' ? t.decks.lists.convertToList : t.decks.lists.convertToDeck}
          message={kindConvertTarget === 'LIST' ? t.decks.lists.convertToListConfirm : t.decks.lists.convertToDeckConfirm}
          confirmLabel={t.common.confirm}
          cancelLabel={t.common.cancel}
          variant="warning"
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

      {/* Unified Share & Export modal */}
      <DeckShareExportModal
        isOpen={isShareExportModalOpen}
        onClose={() => setIsShareExportModalOpen(false)}
        deck={deck}
        exportViewMode={exportViewMode}
        onExportViewModeChange={setExportViewMode}
        exportSortMode={exportSortMode}
        onExportSortModeChange={setExportSortMode}
        exportColumns={exportColumns}
        onExportColumnsChange={setExportColumns}
        collectionStats={collectionStats}
        exportOnlyMissing={exportOnlyMissing}
        onExportOnlyMissingChange={setExportOnlyMissing}
        exportIncludeSideboard={exportIncludeSideboard}
        onExportIncludeSideboardChange={setExportIncludeSideboard}
        exportCropCards={showCroppedCards}
        onExportCropCardsChange={setShowCroppedCards}
      />

      {/* Deck image exporter (only render when share/export modal is open to avoid loading all images) */}
      {isShareExportModalOpen && (
        <DeckImageExporter
          deck={deck}
          language={language}
          viewMode={exportViewMode}
          sortMode={exportSortMode}
          columns={exportColumns}
          collectionStats={collectionStats}
          exportOnlyMissing={exportOnlyMissing}
          includeSideboard={exportIncludeSideboard}
          cropCards={showCroppedCards}
        />
      )}

      {/* Missing cards modal */}
      {collectionStats && missingCardsPrice !== null && missingCardsPrice > 0 && (
        <MissingCardsModal
          isOpen={isMissingCardsModalOpen}
          onClose={() => setIsMissingCardsModalOpen(false)}
          mainDeckCards={mainDeckCards}
          collectionStats={collectionStats}
          totalMissingPrice={missingCardsPrice}
        />
      )}

      {/* Wishlist modal */}
      {collectionStats && user && (
        <DeckWishlistModal
          isOpen={isWishlistModalOpen}
          onClose={() => setIsWishlistModalOpen(false)}
          mainDeckCards={mainDeckCards}
          collectionStats={collectionStats}
          language={language}
        />
      )}

      {/* Share sessions modal - only for owners */}
      {isOwner && id && (
        <ShareSessionsModal
          isOpen={isShareSessionsModalOpen}
          onClose={() => setIsShareSessionsModalOpen(false)}
          deckId={id}
          existingToken={deck?.sessionsShareToken || null}
          onTokenChanged={(token) => {
            queryClient.setQueryData(['deck', id, language], (old: any) => {
              if (!old) return old;
              return { ...old, sessionsShareToken: token };
            });
          }}
        />
      )}

      {/* Floating buttons - only for owner */}
      {isOwner && activeTab === 'view' && (
        <>
          {/* Save indicator - bottom left */}
          <div className={`fixed bottom-6 left-6 z-40 flex items-center gap-1.5 px-3 py-2 bg-green-600/90 text-white rounded-full shadow-lg transition-all duration-300 ${showSaveIndicator ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4 pointer-events-none'}`}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
            <span className="text-sm font-medium">{t.decks?.saved || 'Saved'}</span>
          </div>
          {/* Undo and Add cards buttons - bottom right */}
          <div className="fixed bottom-6 right-6 z-40 flex items-center gap-3">
            {/* Undo button - only visible when there's an action to undo */}
            {actionHistory.length > 0 && (
              <button
                onClick={handleUndo}
                className="px-3 py-2 bg-gray-700/90 hover:bg-gray-600/90 text-white rounded-full shadow-lg flex items-center gap-2 transition-all hover:scale-105"
                title={t.common?.undo || 'Undo'}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                </svg>
                <span className="text-sm font-medium">{t.common?.undo || 'Undo'}</span>
              </button>
            )}
            {!showInlineAddPanel && (
              <button
                onClick={() => setIsAddPanelOpen(true)}
                className="px-5 py-3 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white rounded-full shadow-2xl flex items-center gap-2 transition-all hover:scale-105 animate-attention-pulse"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                <span className="font-semibold">{t.decks?.addCards || 'Add cards'}</span>
              </button>
            )}
          </div>
        </>
      )}

      {/* Add cards slide panel */}
      {isOwner && deck && !showInlineAddPanel && (
        <SlidePanel
          isOpen={isAddPanelOpen}
          onClose={() => setIsAddPanelOpen(false)}
          title={t.decks?.addCards || 'Add cards'}
          width="xl"
          resizable
          storageKey="addCards"
        >
          <AddCardsPanel
            filters={filters}
            onFiltersChange={handleFiltersChange}
            onDisplayLimitChange={handleDisplayLimitChange}
            onSortByChange={handleSortByChange}
            onSortOrderChange={handleSortOrderChange}
            cards={allCards}
            isLoading={cardsLoading}
            hasMore={hasMore}
            isLoadingMore={isLoadingMore}
            sentinelRef={sentinelRef}
            deckCards={deck.deckCards}
            optimisticQuantities={optimisticQuantities}
            onAddCard={handleAddCard}
            onViewCard={setSelectedCard}
            actionHistoryCount={actionHistory.length}
            onUndo={handleUndo}
            nonCoreSetsWarning={isList ? undefined : nonCoreSetsWarning?.filter((s): s is NonNullable<typeof s> => s !== undefined).map(s => ({ name: s.name }))}
            isList={isList}
            autoFocus={isAddPanelOpen}
            collectionMap={collectionMap}
            defaultFilters={defaultFilters}
          />
        </SlidePanel>
      )}

      <Footer />
      </div>

      {/* Inline AddCardsPanel (xl+ owner only, desktop) */}
      {showInlineAddPanel && deck && activeTab === 'view' && (
        isInlinePanelCollapsed ? (
          /* Collapsed state: thin bar with expand button */
          <button
            onClick={() => setInlinePanelCollapsed(false)}
            className="w-10 flex-shrink-0 sticky top-0 h-screen bg-gray-800 border-l border-gray-700 flex flex-col items-center justify-center cursor-pointer text-gray-400 hover:text-white hover:bg-gray-700/50 transition-colors"
            title={t.decks?.addCards || 'Add cards'}
          >
            <PanelLeftOpen className="w-5 h-5" />
            <span className="mt-4 text-sm font-semibold [writing-mode:vertical-lr] select-none">
              {t.decks?.addCards || 'Add cards'}
            </span>
          </button>
        ) : (
          /* Expanded state: resizable panel */
          <div
            style={{ width: `${inlinePanelWidth}px` }}
            className={`flex-shrink-0 sticky top-0 h-screen overflow-hidden relative ${isInlineResizing ? 'select-none' : ''}`}
          >
            {/* Resize handle on left edge */}
            <div
              className="absolute left-0 top-0 bottom-0 w-3 -ml-1.5 cursor-ew-resize flex items-center justify-center group z-10"
              onMouseDown={handleInlineResizeStart}
            >
              <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-1 bg-purple-500/0 group-hover:bg-purple-500/50 transition-colors" />
              <div className="relative z-10 flex flex-col gap-1 p-1 rounded bg-gray-700/80 group-hover:bg-purple-600 transition-colors">
                <svg className="w-3 h-5 text-gray-400 group-hover:text-white transition-colors" viewBox="0 0 12 20" fill="currentColor">
                  <circle cx="3" cy="4" r="1.5" />
                  <circle cx="9" cy="4" r="1.5" />
                  <circle cx="3" cy="10" r="1.5" />
                  <circle cx="9" cy="10" r="1.5" />
                  <circle cx="3" cy="16" r="1.5" />
                  <circle cx="9" cy="16" r="1.5" />
                </svg>
              </div>
            </div>

            <div className="h-full bg-gray-800 border-l border-gray-700 flex flex-col overflow-hidden">
              {/* Header with collapse button */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-amber-500/20">
                <h2 className="text-lg font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-yellow-300">
                  {t.decks?.addCards || 'Add cards'}
                </h2>
                <button
                  onClick={() => setInlinePanelCollapsed(true)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-700/50 transition-colors"
                  title={t.common?.close || 'Close'}
                >
                  <PanelRightClose className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">
                <AddCardsPanel
                  filters={filters}
                  onFiltersChange={handleFiltersChange}
                  onDisplayLimitChange={handleDisplayLimitChange}
                  onSortByChange={handleSortByChange}
                  onSortOrderChange={handleSortOrderChange}
                  cards={allCards}
                  isLoading={cardsLoading}
                  hasMore={hasMore}
                  isLoadingMore={isLoadingMore}
                  sentinelRef={sentinelRef}
                  deckCards={deck.deckCards}
                  optimisticQuantities={optimisticQuantities}
                  onAddCard={handleAddCard}
                  onViewCard={setSelectedCard}
                  actionHistoryCount={actionHistory.length}
                  onUndo={handleUndo}
                  nonCoreSetsWarning={isList ? undefined : nonCoreSetsWarning?.filter((s): s is NonNullable<typeof s> => s !== undefined).map(s => ({ name: s.name }))}
                  isList={isList}
                  autoFocus={false}
                  collectionMap={collectionMap}
                  defaultFilters={defaultFilters}
                />
              </div>
            </div>
          </div>
        )
      )}
      </div>
    </div>
  );
}

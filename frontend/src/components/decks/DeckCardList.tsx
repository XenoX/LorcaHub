import { useState, useEffect, useRef } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useLanguage } from '../../i18n/LanguageContext';
import type { DeckCard, DeckCollectionStats } from '@/types/deck.types.ts';
import type { Set as LorcanaSet } from '@/services/setService';
import { InkCost } from '../cards/InkCost';
import { CardType } from '@/types/card.types.ts';
import { CardStackIcon } from '../cards/CardStackIcon';
import { DeckStatistics } from './DeckStatistics';
import { getSetAcronym } from '@/utils/sets';
import inkwellIcon from '../../assets/icons/inkwell.svg';
import inkcostIcon from '../../assets/icons/inkcost.svg';
import inkIcon from '../../assets/icons/ink.svg';

// SortableCardRow component for drag and drop
interface SortableCardRowProps {
  id: string;
  children: React.ReactNode;
  disabled?: boolean;
}

function SortableCardRow({ id, children, disabled }: SortableCardRowProps) {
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
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      {children}
    </div>
  );
}

interface DeckCardListProps {
  deckCards: DeckCard[];
  onRemoveCard: (cardId: string, removeAll?: boolean, isSideboard?: boolean) => void;
  onAddCard: (cardId: string) => void;
  onMoveToSideboard?: (cardId: string, quantity?: number) => void;
  onMoveToDeck?: (cardId: string, quantity?: number) => void;
  newlyAddedCards?: Set<string>;
  collectionStats?: DeckCollectionStats;
  isOwner?: boolean;
  onReorderCards?: (cardOrders: Array<{ deckCardId: string; position: number }>) => void;
  sets?: LorcanaSet[];
}

// Map Lorcana colors to CSS colors
const COLOR_MAP: Record<string, string> = {
  Amber: '#FBBF24', // yellow-400
  Amethyst: '#A855F7', // purple-500
  Emerald: '#10B981', // green-500
  Ruby: '#EF4444', // red-500
  Sapphire: '#3B82F6', // blue-500
  Steel: '#6B7280', // gray-500
};

/**
 * Get the maximum quantity allowed for a card based on its name
 * - Default: 4 copies
 * - Dalmatian Puppy: 99 copies
 * - The Glass Slipper: 2 copies
 */
function getCardQuantityLimit(cardName: string): number {
  if (cardName.includes('Dalmatian Puppy')) {
    return 99;
  }
  if (cardName.includes('Glass Slipper')) {
    return 2;
  }
  return 4;
}

// Get English card name for quantity limit checks
function getEnglishCardName(translations: Array<{ language: string; name?: string }>): string {
  // Try to find English translation (case-insensitive)
  const enTranslation = translations.find(t => t.language?.toLowerCase() === 'en');
  if (enTranslation?.name) {
    return enTranslation.name;
  }
  // Fallback to first translation
  return translations[0]?.name || '';
}

function getCardBorderStyle(colors: string[]) {
  if (colors.length === 0) {
    return {
      border: '2px solid #4B5563',
      backgroundColor: '#1F2937' // gray-900
    };
  }

  if (colors.length === 1) {
    const color = COLOR_MAP[colors[0]] || '#4B5563';
    return {
      border: `2px solid ${color}`,
      backgroundColor: '#1F2937' // gray-900
    };
  }

  // Two colors: create gradient
  const color1 = COLOR_MAP[colors[0]] || '#4B5563';
  const color2 = COLOR_MAP[colors[1]] || '#4B5563';
  return {
    border: '2px solid transparent',
    backgroundImage: `linear-gradient(#1F2937, #1F2937), linear-gradient(135deg, ${color1}, ${color2})`,
    backgroundOrigin: 'border-box',
    backgroundClip: 'padding-box, border-box',
  };
}

export function DeckCardList({ deckCards, onRemoveCard, onAddCard, onMoveToSideboard, onMoveToDeck, newlyAddedCards, collectionStats, isOwner, onReorderCards, sets }: DeckCardListProps) {
  const { t, language } = useLanguage();
  const [hoveredCard, setHoveredCard] = useState<{ imageUrl: string; x: number; y: number } | null>(null);
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<'deck' | 'sideboard' | 'stats'>('deck');

  // Hold button refs for quick quantity changes
  const holdTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const holdActionExecutedRef = useRef<boolean>(false);

  // Helper to handle hold for minus button (set to 1)
  const handleMinusHoldStart = (cardId: string, currentQuantity: number) => {
    holdActionExecutedRef.current = false;
    holdTimeoutRef.current = setTimeout(() => {
      holdActionExecutedRef.current = true;
      // Remove all but 1
      for (let i = 0; i < currentQuantity - 1; i++) {
        onRemoveCard(cardId);
      }
    }, 500);
  };

  // Helper to handle hold for plus button (add 10)
  const handlePlusHoldStart = (cardId: string) => {
    holdActionExecutedRef.current = false;
    holdTimeoutRef.current = setTimeout(() => {
      holdActionExecutedRef.current = true;
      // Add 10 cards
      for (let i = 0; i < 10; i++) {
        onAddCard(cardId);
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

  // State for edit order mode (only for custom sort)
  const [isEditingOrder, setIsEditingOrder] = useState(false);

  // State for edit button animation
  const [isEditButtonAnimating, setIsEditButtonAnimating] = useState(false);

  // DnD sensors
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Sort mode states with localStorage persistence
  const [deckSortMode, setDeckSortMode] = useState<'type' | 'cost' | 'set' | 'inkwell' | 'color' | 'custom'>(() => {
    const saved = localStorage.getItem('deckCardListSortMode');
    return (saved as 'type' | 'cost' | 'set' | 'inkwell' | 'color' | 'custom') || 'type';
  });
  const [deckSortOrder, setDeckSortOrder] = useState<'asc' | 'desc'>(() => {
    const saved = localStorage.getItem('deckCardListSortOrder');
    return (saved as 'asc' | 'desc') || 'asc';
  });

  // Persist sort modes to localStorage
  useEffect(() => {
    localStorage.setItem('deckCardListSortMode', deckSortMode);
  }, [deckSortMode]);

  useEffect(() => {
    localStorage.setItem('deckCardListSortOrder', deckSortOrder);
  }, [deckSortOrder]);

  // Track previous sort mode to detect changes
  const prevSortModeRef = useRef(deckSortMode);

  // Animate edit button when switching to custom sort
  useEffect(() => {
    const prevSortMode = prevSortModeRef.current;
    prevSortModeRef.current = deckSortMode;

    // Only animate when changing TO custom mode (not when already in custom)
    if (deckSortMode === 'custom' && prevSortMode !== 'custom' && isOwner && onReorderCards) {
      setIsEditButtonAnimating(true);
      const timer = setTimeout(() => {
        setIsEditButtonAnimating(false);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [deckSortMode, isOwner, onReorderCards]);

  // Separate main deck from sideboard
  const mainDeckCards = deckCards.filter(dc => !dc.isSideboard);
  const sideboardCards = deckCards.filter(dc => dc.isSideboard);

  // Create a map for quick lookup of collection stats by cardId
  const collectionMap = new Map(
    collectionStats?.cards.map((c) => [c.cardId, c]) || []
  );

  // Calculate total cards (only main deck, exclude sideboard)
  const totalCards = mainDeckCards.reduce((sum, deckCard) => sum + deckCard.quantity, 0);

  // Calculate basic stats (only main deck, exclude sideboard)
  const stats = {
    characters: mainDeckCards
      .filter((dc) => dc.card.type === CardType.CHARACTER)
      .reduce((sum, dc) => sum + dc.quantity, 0),
    songs: mainDeckCards
      .filter((dc) => {
        if (dc.card.type !== CardType.ACTION) return false;
        // Check if any translation has "Song" subtype (case-insensitive)
        return dc.card.translations.some(t => t.subtypes?.some(s => s.toLowerCase() === 'song'));
      })
      .reduce((sum, dc) => sum + dc.quantity, 0),
    actions: mainDeckCards
      .filter((dc) => dc.card.type === CardType.ACTION)
      .reduce((sum, dc) => sum + dc.quantity, 0),
    items: mainDeckCards
      .filter((dc) => dc.card.type === CardType.ITEM)
      .reduce((sum, dc) => sum + dc.quantity, 0),
    locations: mainDeckCards
      .filter((dc) => dc.card.type === CardType.LOCATION)
      .reduce((sum, dc) => sum + dc.quantity, 0),
    nonInkableCards: mainDeckCards
      .filter((dc) => !dc.card.inkwell)
      .reduce((sum, dc) => sum + dc.quantity, 0),
  };

  // Calculate inkable cards and average cost (only main deck)
  const inkableCards = mainDeckCards
    .filter((dc) => dc.card.inkwell)
    .reduce((sum, dc) => sum + dc.quantity, 0);

  const averageCost = totalCards > 0
    ? (mainDeckCards.reduce((sum, dc) => sum + dc.card.cost * dc.quantity, 0) / totalCards).toFixed(1)
    : '0.0';

  // Helper function to sort cards by cost then name
  const sortByCostThenName = (a: DeckCard, b: DeckCard, order: 'asc' | 'desc') => {
    const costDiff = a.card.cost - b.card.cost;
    if (costDiff !== 0) {
      return order === 'asc' ? costDiff : -costDiff;
    }
    const aName = a.card.translations.find(t => t.language === language)?.name || a.card.translations[0]?.name || '';
    const bName = b.card.translations.find(t => t.language === language)?.name || b.card.translations[0]?.name || '';
    const nameCompare = aName.localeCompare(bName);
    return order === 'asc' ? nameCompare : -nameCompare;
  };

  // Color order for sorting (as per Lorcana standard)
  const COLOR_ORDER = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];

  // Get sorted cards based on sort mode and order
  const getSortedCards = (cards: DeckCard[], sortMode: 'type' | 'cost' | 'set' | 'inkwell' | 'color' | 'custom', sortOrder: 'asc' | 'desc') => {
    const sorted = [...cards];

    if (sortMode === 'custom') {
      // Sort by position (if available), fallback to cost then name
      sorted.sort((a, b) => {
        // If both have positions, sort by position
        if (a.position != null && b.position != null) {
          return sortOrder === 'asc' ? a.position - b.position : b.position - a.position;
        }
        // Cards with position come before cards without
        if (a.position != null) return sortOrder === 'asc' ? -1 : 1;
        if (b.position != null) return sortOrder === 'asc' ? 1 : -1;
        // Fallback to cost then name
        return sortByCostThenName(a, b, sortOrder);
      });
    } else if (sortMode === 'type') {
      // Group by type, then sort within each group
      const typeOrder = [CardType.CHARACTER, CardType.ITEM, CardType.LOCATION, CardType.ACTION];
      sorted.sort((a, b) => {
        const aTypeIndex = typeOrder.indexOf(a.card.type);
        const bTypeIndex = typeOrder.indexOf(b.card.type);
        if (aTypeIndex !== bTypeIndex) {
          return sortOrder === 'asc' ? aTypeIndex - bTypeIndex : bTypeIndex - aTypeIndex;
        }
        return sortByCostThenName(a, b, sortOrder);
      });
    } else if (sortMode === 'cost') {
      sorted.sort((a, b) => sortByCostThenName(a, b, sortOrder));
    } else if (sortMode === 'set') {
      sorted.sort((a, b) => {
        const setCompare = a.card.setCode.localeCompare(b.card.setCode);
        if (setCompare !== 0) {
          return sortOrder === 'asc' ? setCompare : -setCompare;
        }
        return sortByCostThenName(a, b, sortOrder);
      });
    } else if (sortMode === 'inkwell') {
      sorted.sort((a, b) => {
        const aInkable = a.card.inkwell ? 1 : 0;
        const bInkable = b.card.inkwell ? 1 : 0;
        const inkableCompare = aInkable - bInkable;
        if (inkableCompare !== 0) {
          return sortOrder === 'asc' ? inkableCompare : -inkableCompare;
        }
        return sortByCostThenName(a, b, sortOrder);
      });
    } else if (sortMode === 'color') {
      sorted.sort((a, b) => {
        // Get the primary color (first color) for sorting
        const aColorIndex = a.card.colors.length > 0 ? COLOR_ORDER.indexOf(a.card.colors[0]) : COLOR_ORDER.length;
        const bColorIndex = b.card.colors.length > 0 ? COLOR_ORDER.indexOf(b.card.colors[0]) : COLOR_ORDER.length;
        const colorCompare = aColorIndex - bColorIndex;
        if (colorCompare !== 0) {
          return sortOrder === 'asc' ? colorCompare : -colorCompare;
        }
        // If same primary color, sort by secondary color for bicolor cards
        if (a.card.colors.length > 1 && b.card.colors.length > 1) {
          const aSecondColorIndex = COLOR_ORDER.indexOf(a.card.colors[1]);
          const bSecondColorIndex = COLOR_ORDER.indexOf(b.card.colors[1]);
          const secondColorCompare = aSecondColorIndex - bSecondColorIndex;
          if (secondColorCompare !== 0) {
            return sortOrder === 'asc' ? secondColorCompare : -secondColorCompare;
          }
        }
        // Mono-color cards come before bi-color cards with same primary color
        if (a.card.colors.length !== b.card.colors.length) {
          return sortOrder === 'asc' ? a.card.colors.length - b.card.colors.length : b.card.colors.length - a.card.colors.length;
        }
        return sortByCostThenName(a, b, sortOrder);
      });
    }

    return sorted;
  };

  const sortedMainDeckCards = getSortedCards(mainDeckCards, deckSortMode, deckSortOrder);

  // Handle drag end for custom sort
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (!isEditingOrder || !over || active.id === over.id || !onReorderCards) {
      return;
    }

    const oldIndex = sortedMainDeckCards.findIndex(dc => dc.id === active.id);
    const newIndex = sortedMainDeckCards.findIndex(dc => dc.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    const reorderedCards = arrayMove(sortedMainDeckCards, oldIndex, newIndex);
    const cardOrders = reorderedCards.map((dc, index) => ({
      deckCardId: dc.id,
      position: index,
    }));

    onReorderCards(cardOrders);
  };

  // Move card in custom order (for click on up/down buttons)
  const moveCardInOrder = (deckCardId: string, direction: 'up' | 'down') => {
    if (!isEditingOrder || !onReorderCards) return;

    const currentIndex = sortedMainDeckCards.findIndex(dc => dc.id === deckCardId);
    if (currentIndex === -1) return;

    let newIndex: number;
    if (direction === 'up') {
      newIndex = Math.max(0, currentIndex - 1);
    } else {
      newIndex = Math.min(sortedMainDeckCards.length - 1, currentIndex + 1);
    }

    if (newIndex === currentIndex) return;

    const reorderedCards = arrayMove(sortedMainDeckCards, currentIndex, newIndex);
    const cardOrders = reorderedCards.map((dc, index) => ({
      deckCardId: dc.id,
      position: index,
    }));

    onReorderCards(cardOrders);
  };

  // Render function for card groups (reusable across all sort modes)
  const renderCardGroups = (sortedGroups: Array<[string, DeckCard[]]>) => {
    return sortedGroups.map(([fullName, versions]) => {
      const totalQuantity = versions.reduce((sum, v) => sum + v.quantity, 0);
      const firstCard = versions[0];
      const translation = firstCard.card.translations.find((t) => t.language === language) || firstCard.card.translations[0];
      const cardName = translation?.name ?? 'Unknown Card';
      const imageUrl = translation?.imageUrl || firstCard.card.imageUrl;
      const isExpanded = expandedCards.has(fullName);
      const hasMultipleVersions = versions.length > 1;

      const handleMouseEnter = (e: React.MouseEvent) => {
        setHoveredCard({ imageUrl, x: e.clientX, y: e.clientY });
      };

      const handleMouseMove = (e: React.MouseEvent) => {
        if (hoveredCard && hoveredCard.imageUrl === imageUrl) {
          setHoveredCard({ imageUrl, x: e.clientX, y: e.clientY });
        }
      };

      const handleMouseLeave = () => {
        setHoveredCard(null);
      };

      const borderStyle = getCardBorderStyle(firstCard.card.colors);
      const hasNewlyAdded = versions.some(v => newlyAddedCards?.has(v.cardId));

      const toggleExpand = () => {
        if (!hasMultipleVersions) return;
        setExpandedCards(prev => {
          const newSet = new Set(prev);
          if (newSet.has(fullName)) {
            newSet.delete(fullName);
          } else {
            newSet.add(fullName);
          }
          return newSet;
        });
      };

      return (
        <div key={fullName}>
          <div
            className={`flex items-center gap-2 p-2 rounded-lg hover:bg-gray-850 transition ${
              hasNewlyAdded ? 'newly-added-card' : ''
            }`}
            style={hasNewlyAdded ? undefined : borderStyle}
          >
            {hasMultipleVersions && (
              <button
                onClick={toggleExpand}
                className="flex-shrink-0 w-4 h-4 text-gray-400 hover:text-white transition"
                aria-label={isExpanded ? 'Collapse' : 'Expand'}
              >
                <svg
                  className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M9 5l7 7-7 7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            )}
            <div
              className="flex-shrink-0 cursor-pointer"
              onMouseEnter={handleMouseEnter}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
            >
              <InkCost cost={firstCard.card.cost} size="sm" inkwell={firstCard.card.inkwell} />
            </div>
            <div
              className="flex-1 min-w-0 cursor-pointer"
              onMouseEnter={handleMouseEnter}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
            >
              <p className="text-white text-xs font-medium truncate">{cardName}</p>
              {translation?.version && (
                <p className="text-gray-400 text-[10px] truncate">{translation.version}</p>
              )}
            </div>
            {collectionStats && (() => {
              let totalOwned = 0;
              let totalRequired = 0;
              for (const version of versions) {
                const cardCollectionInfo = collectionMap.get(version.cardId);
                if (cardCollectionInfo) {
                  totalOwned += cardCollectionInfo.quantityOwned + cardCollectionInfo.foilQuantityOwned;
                  totalRequired += cardCollectionInfo.quantityInDeck;
                }
              }
              if (totalRequired === 0) return null;
              const isFullyOwned = totalOwned >= totalRequired;
              const isPartiallyOwned = totalOwned > 0 && totalOwned < totalRequired;
              return (
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <div
                    className={`w-5 h-5 flex items-center justify-center text-xs font-bold ${
                      isFullyOwned ? 'text-green-400' : isPartiallyOwned ? 'text-orange-400' : 'text-red-400'
                    }`}
                    title={`${totalOwned} ${t.decks.owned} / ${totalRequired} ${t.decks.required}`}
                  >
                    {isFullyOwned ? '✓' : isPartiallyOwned ? '⚠' : '✕'}
                  </div>
                  <span className={`text-[10px] font-semibold ${
                    isFullyOwned ? 'text-green-400' : isPartiallyOwned ? 'text-orange-400' : 'text-red-400'
                  }`}>
                    {totalOwned}/{totalRequired}
                  </span>
                </div>
              );
            })()}
            {hasMultipleVersions ? (
              <span className={`font-bold text-xs ${totalQuantity > getCardQuantityLimit(getEnglishCardName(firstCard.card.translations)) ? 'text-orange-500' : 'text-white'}`}>
                {totalQuantity}
              </span>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  onMouseDown={() => handleMinusHoldStart(firstCard.cardId, totalQuantity)}
                  onMouseUp={() => handleHoldEnd(() => onRemoveCard(firstCard.cardId))}
                  onMouseLeave={handleHoldCancel}
                  onTouchStart={() => handleMinusHoldStart(firstCard.cardId, totalQuantity)}
                  onTouchEnd={(e) => { e.preventDefault(); handleHoldEnd(() => onRemoveCard(firstCard.cardId)); }}
                  className="w-6 h-6 bg-red-600 hover:bg-red-700 text-white rounded flex items-center justify-center transition text-xs font-bold"
                  aria-label={t.decks.removeCard}
                >
                  −
                </button>
                <span className={`font-bold w-5 text-center text-xs ${totalQuantity > getCardQuantityLimit(getEnglishCardName(firstCard.card.translations)) ? 'text-orange-500' : 'text-white'}`}>
                  {totalQuantity}
                </span>
                <button
                  onMouseDown={() => handlePlusHoldStart(firstCard.cardId)}
                  onMouseUp={() => handleHoldEnd(() => onAddCard(firstCard.cardId))}
                  onMouseLeave={handleHoldCancel}
                  onTouchStart={() => handlePlusHoldStart(firstCard.cardId)}
                  onTouchEnd={(e) => { e.preventDefault(); handleHoldEnd(() => onAddCard(firstCard.cardId)); }}
                  className="w-6 h-6 bg-green-600 hover:bg-green-700 text-white rounded flex items-center justify-center transition text-xs font-bold"
                  aria-label={t.decks.addCard}
                  title={t.decks.addCard}
                >
                  +
                </button>
                {onMoveToSideboard && (
                  <button
                    onClick={() => onMoveToSideboard(firstCard.cardId, 1)}
                    className="ml-1 px-2 h-6 bg-purple-600 hover:bg-purple-700 text-white rounded flex items-center justify-center transition text-[10px] font-medium"
                    aria-label={t.decks.addToSideboard}
                    title={t.decks.addToSideboard}
                  >
                    →
                  </button>
                )}
              </div>
            )}
          </div>
          {isExpanded && hasMultipleVersions && (
            <div className="ml-8 mt-1 space-y-1">
              {versions.map((deckCard) => {
                const versionTranslation = deckCard.card.translations.find((t) => t.language === language) || deckCard.card.translations[0];
                const versionImageUrl = versionTranslation?.imageUrl || deckCard.card.imageUrl;
                const isNewlyAdded = newlyAddedCards?.has(deckCard.cardId);
                const versionBorderStyle = getCardBorderStyle(deckCard.card.colors);

                const handleVersionMouseEnter = (e: React.MouseEvent) => {
                  setHoveredCard({ imageUrl: versionImageUrl, x: e.clientX, y: e.clientY });
                };
                const handleVersionMouseMove = (e: React.MouseEvent) => {
                  if (hoveredCard && hoveredCard.imageUrl === versionImageUrl) {
                    setHoveredCard({ imageUrl: versionImageUrl, x: e.clientX, y: e.clientY });
                  }
                };

                return (
                  <div
                    key={deckCard.id}
                    className={`flex items-center gap-2 p-2 rounded-lg bg-gray-850 hover:bg-gray-800 transition ${
                      isNewlyAdded ? 'newly-added-card' : ''
                    }`}
                    style={isNewlyAdded ? undefined : versionBorderStyle}
                  >
                    <div
                      className="flex-shrink-0 text-[10px] text-gray-400 w-12 cursor-pointer"
                      onMouseEnter={handleVersionMouseEnter}
                      onMouseMove={handleVersionMouseMove}
                      onMouseLeave={handleMouseLeave}
                    >
                      {deckCard.card.setCode} {getSetAcronym(deckCard.card.setCode)}
                    </div>
                    <div className="flex-1"></div>
                    {collectionStats && (() => {
                      const cardCollectionInfo = collectionMap.get(deckCard.cardId);
                      if (!cardCollectionInfo) return null;
                      const totalOwned = cardCollectionInfo.quantityOwned + cardCollectionInfo.foilQuantityOwned;
                      const required = cardCollectionInfo.quantityInDeck;
                      const isFullyOwned = totalOwned >= required;
                      const isPartiallyOwned = totalOwned > 0 && totalOwned < required;
                      return (
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <div
                            className={`w-5 h-5 flex items-center justify-center text-xs font-bold ${
                              isFullyOwned ? 'text-green-400' : isPartiallyOwned ? 'text-orange-400' : 'text-red-400'
                            }`}
                            title={`${totalOwned} ${t.decks.owned} / ${required} ${t.decks.required}`}
                          >
                            {isFullyOwned ? '✓' : isPartiallyOwned ? '⚠' : '✕'}
                          </div>
                          <span className={`text-[10px] font-semibold ${
                            isFullyOwned ? 'text-green-400' : isPartiallyOwned ? 'text-orange-400' : 'text-red-400'
                          }`}>
                            {totalOwned}/{required}
                          </span>
                        </div>
                      );
                    })()}
                    <div className="flex items-center gap-1.5">
                      <button
                        onMouseDown={() => handleMinusHoldStart(deckCard.cardId, deckCard.quantity)}
                        onMouseUp={() => handleHoldEnd(() => onRemoveCard(deckCard.cardId))}
                        onMouseLeave={handleHoldCancel}
                        onTouchStart={() => handleMinusHoldStart(deckCard.cardId, deckCard.quantity)}
                        onTouchEnd={(e) => { e.preventDefault(); handleHoldEnd(() => onRemoveCard(deckCard.cardId)); }}
                        className="w-6 h-6 bg-red-600 hover:bg-red-700 text-white rounded flex items-center justify-center transition text-xs font-bold"
                        aria-label={t.decks.removeCard}
                      >
                        −
                      </button>
                      <span className={`font-bold w-5 text-center text-xs ${deckCard.quantity > getCardQuantityLimit(getEnglishCardName(deckCard.card.translations)) ? 'text-orange-500' : 'text-white'}`}>
                        {deckCard.quantity}
                      </span>
                      <button
                        onMouseDown={() => handlePlusHoldStart(deckCard.cardId)}
                        onMouseUp={() => handleHoldEnd(() => onAddCard(deckCard.cardId))}
                        onMouseLeave={handleHoldCancel}
                        onTouchStart={() => handlePlusHoldStart(deckCard.cardId)}
                        onTouchEnd={(e) => { e.preventDefault(); handleHoldEnd(() => onAddCard(deckCard.cardId)); }}
                        className="w-6 h-6 bg-green-600 hover:bg-green-700 text-white rounded flex items-center justify-center transition text-xs font-bold"
                        aria-label={t.decks.addCard}
                        title={t.decks.addCard}
                      >
                        +
                      </button>
                      {onMoveToSideboard && (
                        <button
                          onClick={() => onMoveToSideboard(deckCard.cardId, 1)}
                          className="ml-1 px-2 h-6 bg-purple-600 hover:bg-purple-700 text-white rounded flex items-center justify-center transition text-[10px] font-medium"
                          aria-label={t.decks.addToSideboard}
                          title={t.decks.addToSideboard}
                        >
                          →
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      );
    });
  };

  return (
    <div className="bg-gray-800 rounded-lg p-6 border-2 border-gray-700">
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

        .newly-added-card {
          position: relative;
          border: 2px solid transparent !important;
          background:
            linear-gradient(#1F2937, #1F2937) padding-box,
            conic-gradient(
              from var(--angle, 0deg),
              #FBBF24 0deg,
              #A855F7 90deg,
              #10B981 180deg,
              #EF4444 270deg,
              #FBBF24 360deg
            ) border-box !important;
          animation: rotateBorder 2s linear infinite;
        }
      `}</style>
      {/* Tabs */}
      <div className="flex border-b border-gray-700 mb-4">
        <button
          onClick={() => setActiveTab('deck')}
          className={`flex-1 py-3 px-4 text-sm font-semibold transition relative ${
            activeTab === 'deck'
              ? 'text-white border-b-2 border-blue-500'
              : 'text-gray-400 hover:text-gray-300'
          }`}
        >
          <span className="xl:hidden">{t.decks.myDeckShort}</span>
          <span className="hidden xl:inline">{t.decks.myDeck}</span>
          {mainDeckCards.length > 0 && (
            <span className="ml-2 text-xs bg-gray-700 px-2 py-0.5 rounded-full">
              {mainDeckCards.reduce((sum, dc) => sum + dc.quantity, 0)}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('sideboard')}
          className={`flex-1 py-3 px-4 text-sm font-semibold transition relative ${
            activeTab === 'sideboard'
              ? 'text-white border-b-2 border-purple-500'
              : 'text-gray-400 hover:text-gray-300'
          }`}
        >
          {t.decks.sideboard}
          {sideboardCards.length > 0 && (
            <span className="ml-2 text-xs bg-gray-700 px-2 py-0.5 rounded-full">
              {sideboardCards.reduce((sum, dc) => sum + dc.quantity, 0)}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('stats')}
          className={`flex-1 py-3 px-4 text-sm font-semibold transition relative ${
            activeTab === 'stats'
              ? 'text-white border-b-2 border-green-500'
              : 'text-gray-400 hover:text-gray-300'
          }`}
        >
          <span className="xl:hidden">{t.decks.deckStatsShort}</span>
          <span className="hidden xl:inline">{t.decks.deckStats}</span>
        </button>
      </div>

      <div>
      {/* Stats Tab */}
      {activeTab === 'stats' && (
      <div className="space-y-4 max-h-[calc(100vh-250px)] overflow-y-auto">
        {/* Basic stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-1 2xl:grid-cols-2 gap-3 text-sm">
          {/* Total cards */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-gray-400">
              <CardStackIcon className="w-4 h-4" />
              <span>{t.decks.totalCards}</span>
            </div>
            <span
              className={`font-bold ${
                totalCards >= 60 ? 'text-green-400' : 'text-yellow-400'
              }`}
            >
              {totalCards}/60
            </span>
          </div>

          {/* Non-inkable cards */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img src={inkcostIcon} alt="Non-inkable" className="w-4 h-4" />
              <span className="text-gray-400">{t.decks.nonInkableCards}</span>
            </div>
            <span className="text-white font-semibold">{stats.nonInkableCards}</span>
          </div>

          {/* Inkable cards */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img src={inkwellIcon} alt="Inkable" className="w-4 h-4" />
              <span className="text-gray-400">{t.decks.inkableCards}</span>
            </div>
            <span className="text-white font-semibold">{inkableCards}</span>
          </div>

          {/* Average cost */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img src={inkIcon} alt="Average cost" className="w-4 h-4" />
              <span className="text-gray-400">{t.decks.averageCost}</span>
            </div>
            <span className="text-white font-semibold">{averageCost}</span>
          </div>

          {/* Characters */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" strokeWidth="2" strokeLinecap="round"/>
              </svg>
              <span className="text-gray-400">{t.decks.characters}</span>
            </div>
            <span className="text-white font-semibold">{stats.characters}</span>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M13 10V3L4 14h7v7l9-11h-7z" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span className="text-gray-400">{t.decks.actions}</span>
            </div>
            <span className="text-white font-semibold">
              {stats.songs > 0 ? (
                <>
                  {stats.actions}{' '}
                  <span className="text-purple-400">
                    (♪ {stats.songs})
                  </span>
                </>
              ) : (
                stats.actions
              )}
            </span>
          </div>

          {/* Items */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10" strokeWidth="2"/>
                <circle cx="12" cy="12" r="3" fill="currentColor"/>
              </svg>
              <span className="text-gray-400">{t.decks.items}</span>
            </div>
            <span className="text-white font-semibold">{stats.items}</span>
          </div>

          {/* Locations */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span className="text-gray-400">{t.decks.locations}</span>
            </div>
            <span className="text-white font-semibold">{stats.locations}</span>
          </div>
        </div>

        {/* Shared statistics component (only main deck) */}
        <DeckStatistics deckCards={mainDeckCards} sets={sets} />
      </div>
      )}

      {/* Main Deck Card list */}
      {activeTab === 'deck' && (
      <div className="space-y-2">
        {/* Sort controls */}
        {mainDeckCards.length > 0 && (
          <div className="flex items-center gap-2 pb-2">
            <select
              value={deckSortMode}
              onChange={(e) => setDeckSortMode(e.target.value as 'type' | 'cost' | 'set' | 'inkwell' | 'color' | 'custom')}
              className="flex-1 px-2 py-1 text-xs bg-gray-700 text-gray-300 rounded border border-gray-600 focus:border-blue-500 focus:outline-none"
            >
              <option value="type">{t.decks.sortByType}</option>
              <option value="cost">{t.decks.sortByCost}</option>
              <option value="set">{t.decks.sortBySet}</option>
              <option value="inkwell">{t.decks.sortByInkwell}</option>
              <option value="color">{t.decks.sortByColor}</option>
              <option value="custom">{t.decks.sortByCustom}</option>
            </select>
            <button
              onClick={() => setDeckSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
              className="px-2 py-1 text-xs bg-gray-700 text-gray-300 hover:bg-gray-600 rounded transition"
              title={deckSortOrder === 'asc' ? t.decks.sortOrderAsc : t.decks.sortOrderDesc}
            >
              {deckSortOrder === 'asc' ? '↑' : '↓'}
            </button>
            {/* Edit order mode toggle button */}
            {deckSortMode === 'custom' && isOwner && onReorderCards && (
              <button
                onClick={() => {
                  setIsEditingOrder(!isEditingOrder);
                  setIsEditButtonAnimating(false);
                }}
                className={`px-2 py-1 text-xs rounded transition ${
                  isEditingOrder
                    ? 'bg-purple-600 text-white'
                    : isEditButtonAnimating
                    ? 'edit-button-animate text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
                title={isEditingOrder ? t.decks.exitEditMode : t.decks.editOrderMode}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
                </svg>
              </button>
            )}
          </div>
        )}

        <div className="max-h-[calc(100vh-300px)] overflow-y-auto">
        {mainDeckCards.length === 0 ? (
          <div className="text-center text-gray-400 py-8">{t.decks.noDeckYet}</div>
        ) : (
          <>
            {deckSortMode === 'type' && (
              <>
                {/* Group cards by type */}
                {[
                  { type: CardType.CHARACTER, label: t.cardType.CHARACTER, isSong: false },
                  { type: CardType.ITEM, label: t.cardType.ITEM, isSong: false },
                  { type: CardType.ACTION, label: t.cardType.ACTION, isSong: false },
                  { type: CardType.ACTION, label: t.cardType.SONG, isSong: true },
                  { type: CardType.LOCATION, label: t.cardType.LOCATION, isSong: false },
                ].map(({ type, label, isSong }) => {
                  const cardsOfType = sortedMainDeckCards
                    .filter((dc) => {
                      // Check if card is of the right type
                      if (dc.card.type !== type) return false;

                      // For ACTION type, separate songs from regular actions
                      if (type === CardType.ACTION) {
                        // Check if any translation has "Song" subtype
                        const hasSongSubtype = dc.card.translations.some(t => t.subtypes?.some(s => s.toLowerCase() === 'song'));
                        return isSong ? hasSongSubtype : !hasSongSubtype;
                      }

                      return true;
                    });

                  // Group cards by fullName
                  const groupedCards = cardsOfType.reduce((acc, dc) => {
                    const translation = dc.card.translations.find((t) => t.language === language) || dc.card.translations[0];
                    const fullName = translation?.fullName ?? 'Unknown Card';
                    if (!acc[fullName]) {
                      acc[fullName] = [];
                    }
                    acc[fullName].push(dc);
                    return acc;
                  }, {} as Record<string, typeof cardsOfType>);

                  // Preserve the order from sortedMainDeckCards by using the index of the first occurrence
                  const sortedGroups = Object.entries(groupedCards).sort(([, cardsA], [, cardsB]) => {
                    const indexA = sortedMainDeckCards.findIndex(dc => cardsA.some(c => c.cardId === dc.cardId));
                    const indexB = sortedMainDeckCards.findIndex(dc => cardsB.some(c => c.cardId === dc.cardId));
                    return indexA - indexB;
                  });

                  if (sortedGroups.length === 0) return null;

                  return (
                    <div key={`${type}-${isSong}`}>
                      {/* Type separator */}
                      <div className="flex items-center gap-2 py-2">
                        <div className="flex-1 h-px bg-gray-600"></div>
                        <span className="text-sm font-semibold text-gray-400 uppercase">{label}</span>
                        <div className="flex-1 h-px bg-gray-600"></div>
                      </div>

                  {/* Cards of this type */}
                  <div className="space-y-2">
                    {renderCardGroups(sortedGroups)}
                  </div>
                </div>
              );
            })}
              </>
            )}

            {deckSortMode === 'cost' && (
              <>
                {/* No separators for cost sorting */}
                {(() => {
                  // Group cards by fullName
                  const groupedCards = sortedMainDeckCards.reduce((acc, dc) => {
                    const translation = dc.card.translations.find((t) => t.language === language) || dc.card.translations[0];
                    const fullName = translation?.fullName ?? 'Unknown Card';
                    if (!acc[fullName]) {
                      acc[fullName] = [];
                    }
                    acc[fullName].push(dc);
                    return acc;
                  }, {} as Record<string, typeof sortedMainDeckCards>);

                  // Preserve order from sortedMainDeckCards
                  const sortedGroups = Object.entries(groupedCards).sort(([, cardsA], [, cardsB]) => {
                    const indexA = sortedMainDeckCards.findIndex(dc => cardsA.some(c => c.cardId === dc.cardId));
                    const indexB = sortedMainDeckCards.findIndex(dc => cardsB.some(c => c.cardId === dc.cardId));
                    return indexA - indexB;
                  });

                  return (
                    <div className="space-y-2">
                      {renderCardGroups(sortedGroups)}
                    </div>
                  );
                })()}
              </>
            )}

            {deckSortMode === 'set' && (
              <>
                {/* Group by set with separators */}
                {(() => {
                  // Get unique sets in order
                  const sets = Array.from(new Set(sortedMainDeckCards.map(dc => dc.card.setCode)));

                  return sets.map(setCode => {
                    const cardsInSet = sortedMainDeckCards.filter(dc => dc.card.setCode === setCode);

                    // Group by fullName
                    const groupedCards = cardsInSet.reduce((acc, dc) => {
                      const translation = dc.card.translations.find((t) => t.language === language) || dc.card.translations[0];
                      const fullName = translation?.fullName ?? 'Unknown Card';
                      if (!acc[fullName]) acc[fullName] = [];
                      acc[fullName].push(dc);
                      return acc;
                    }, {} as Record<string, typeof cardsInSet>);

                    const sortedGroups = Object.entries(groupedCards).sort(([, cardsA], [, cardsB]) => {
                      const indexA = sortedMainDeckCards.findIndex(dc => cardsA.some(c => c.cardId === dc.cardId));
                      const indexB = sortedMainDeckCards.findIndex(dc => cardsB.some(c => c.cardId === dc.cardId));
                      return indexA - indexB;
                    });

                    return (
                      <div key={setCode}>
                        {/* Set separator */}
                        <div className="flex items-center gap-2 py-2">
                          <div className="flex-1 h-px bg-gray-600"></div>
                          <span className="text-sm font-semibold text-gray-400 uppercase">{setCode}</span>
                          <div className="flex-1 h-px bg-gray-600"></div>
                        </div>
                        <div className="space-y-2">
                          {renderCardGroups(sortedGroups)}
                        </div>
                      </div>
                    );
                  });
                })()}
              </>
            )}

            {deckSortMode === 'inkwell' && (
              <>
                {/* Group by inkable status with separators */}
                {[
                  { inkable: false, label: 'Non encrable' },
                  { inkable: true, label: 'Encrable' },
                ].map(({ inkable, label }) => {
                  const cardsOfType = sortedMainDeckCards.filter(dc => dc.card.inkwell === inkable);

                  if (cardsOfType.length === 0) return null;

                  // Group by fullName
                  const groupedCards = cardsOfType.reduce((acc, dc) => {
                    const translation = dc.card.translations.find((t) => t.language === language) || dc.card.translations[0];
                    const fullName = translation?.fullName ?? 'Unknown Card';
                    if (!acc[fullName]) acc[fullName] = [];
                    acc[fullName].push(dc);
                    return acc;
                  }, {} as Record<string, typeof cardsOfType>);

                  const sortedGroups = Object.entries(groupedCards).sort(([, cardsA], [, cardsB]) => {
                    const indexA = sortedMainDeckCards.findIndex(dc => cardsA.some(c => c.cardId === dc.cardId));
                    const indexB = sortedMainDeckCards.findIndex(dc => cardsB.some(c => c.cardId === dc.cardId));
                    return indexA - indexB;
                  });

                  return (
                    <div key={String(inkable)}>
                      {/* Inkable separator */}
                      <div className="flex items-center gap-2 py-2">
                        <div className="flex-1 h-px bg-gray-600"></div>
                        <span className="text-sm font-semibold text-gray-400 uppercase">{label}</span>
                        <div className="flex-1 h-px bg-gray-600"></div>
                      </div>
                      <div className="space-y-2">
                        {renderCardGroups(sortedGroups)}
                      </div>
                    </div>
                  );
                })}
              </>
            )}

            {deckSortMode === 'color' && (
              <>
                {/* Group by color with separators */}
                {(() => {
                  // Get unique colors in order
                  const colorsInDeck = Array.from(new Set(sortedMainDeckCards.flatMap(dc => dc.card.colors)))
                    .sort((a, b) => COLOR_ORDER.indexOf(a) - COLOR_ORDER.indexOf(b));

                  return colorsInDeck.map(color => {
                    const cardsOfColor = sortedMainDeckCards.filter(dc => dc.card.colors[0] === color);

                    if (cardsOfColor.length === 0) return null;

                    // Group by fullName
                    const groupedCards = cardsOfColor.reduce((acc, dc) => {
                      const translation = dc.card.translations.find((t) => t.language === language) || dc.card.translations[0];
                      const fullName = translation?.fullName ?? 'Unknown Card';
                      if (!acc[fullName]) acc[fullName] = [];
                      acc[fullName].push(dc);
                      return acc;
                    }, {} as Record<string, typeof cardsOfColor>);

                    const sortedGroups = Object.entries(groupedCards).sort(([, cardsA], [, cardsB]) => {
                      const indexA = sortedMainDeckCards.findIndex(dc => cardsA.some(c => c.cardId === dc.cardId));
                      const indexB = sortedMainDeckCards.findIndex(dc => cardsB.some(c => c.cardId === dc.cardId));
                      return indexA - indexB;
                    });

                    return (
                      <div key={color}>
                        {/* Color separator */}
                        <div className="flex items-center gap-2 py-2">
                          <div className="flex-1 h-px bg-gray-600"></div>
                          <div className="flex items-center gap-2">
                            <div
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: COLOR_MAP[color] || '#6B7280' }}
                            />
                            <span className="text-sm font-semibold text-gray-400 uppercase">{color}</span>
                          </div>
                          <div className="flex-1 h-px bg-gray-600"></div>
                        </div>
                        <div className="space-y-2">
                          {renderCardGroups(sortedGroups)}
                        </div>
                      </div>
                    );
                  });
                })()}
              </>
            )}

            {deckSortMode === 'custom' && (
              <>
                {/* Edit order mode info message */}
                {isEditingOrder && (
                  <div className="bg-purple-900/30 border border-purple-500/50 rounded-lg p-3 flex items-center gap-3 mb-4">
                    <svg className="w-5 h-5 text-purple-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="text-sm text-purple-200">{t.decks.editOrderHelpList}</p>
                  </div>
                )}

                {/* Custom order - with or without edit mode */}
                {isEditingOrder ? (
                  // Edit mode: show individual cards with drag and drop
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                  >
                    <SortableContext
                      items={sortedMainDeckCards.map(dc => dc.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      <div className="space-y-2">
                        {sortedMainDeckCards.map((deckCard, index) => {
                          const translation = deckCard.card.translations.find((t) => t.language === language) || deckCard.card.translations[0];
                          const cardName = translation?.name ?? 'Unknown Card';
                          const imageUrl = translation?.imageUrl || deckCard.card.imageUrl;
                          const borderStyle = getCardBorderStyle(deckCard.card.colors);

                          return (
                            <SortableCardRow key={deckCard.id} id={deckCard.id}>
                              <div
                                className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-850 transition"
                                style={borderStyle}
                              >
                                {/* Drag handle indicator */}
                                <div className="flex-shrink-0 text-gray-500">
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
                                  </svg>
                                </div>

                                {/* Ink cost */}
                                <div
                                  className="flex-shrink-0 cursor-pointer"
                                  onMouseEnter={(e) => setHoveredCard({ imageUrl, x: e.clientX, y: e.clientY })}
                                  onMouseMove={(e) => hoveredCard && hoveredCard.imageUrl === imageUrl && setHoveredCard({ imageUrl, x: e.clientX, y: e.clientY })}
                                  onMouseLeave={() => setHoveredCard(null)}
                                >
                                  <InkCost cost={deckCard.card.cost} size="sm" inkwell={deckCard.card.inkwell} />
                                </div>

                                {/* Card name */}
                                <div
                                  className="flex-1 min-w-0 cursor-pointer"
                                  onMouseEnter={(e) => setHoveredCard({ imageUrl, x: e.clientX, y: e.clientY })}
                                  onMouseMove={(e) => hoveredCard && hoveredCard.imageUrl === imageUrl && setHoveredCard({ imageUrl, x: e.clientX, y: e.clientY })}
                                  onMouseLeave={() => setHoveredCard(null)}
                                >
                                  <p className="text-white text-xs font-medium truncate">{cardName}</p>
                                  {translation?.version && (
                                    <p className="text-gray-400 text-[10px] truncate">{translation.version}</p>
                                  )}
                                </div>

                                {/* Quantity badge */}
                                <span className={`font-bold text-xs px-2 ${deckCard.quantity > getCardQuantityLimit(getEnglishCardName(deckCard.card.translations)) ? 'text-orange-500' : 'text-white'}`}>
                                  x{deckCard.quantity}
                                </span>

                                {/* Up/Down buttons */}
                                <div className="flex flex-col gap-0.5">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      moveCardInOrder(deckCard.id, 'up');
                                    }}
                                    disabled={index === 0}
                                    className={`w-5 h-5 flex items-center justify-center rounded transition ${
                                      index === 0
                                        ? 'text-gray-600 cursor-not-allowed'
                                        : 'text-gray-400 hover:text-white hover:bg-gray-700'
                                    }`}
                                    title={t.decks.moveLeft}
                                  >
                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                                    </svg>
                                  </button>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      moveCardInOrder(deckCard.id, 'down');
                                    }}
                                    disabled={index === sortedMainDeckCards.length - 1}
                                    className={`w-5 h-5 flex items-center justify-center rounded transition ${
                                      index === sortedMainDeckCards.length - 1
                                        ? 'text-gray-600 cursor-not-allowed'
                                        : 'text-gray-400 hover:text-white hover:bg-gray-700'
                                    }`}
                                    title={t.decks.moveRight}
                                  >
                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                  </button>
                                </div>
                              </div>
                            </SortableCardRow>
                          );
                        })}
                      </div>
                    </SortableContext>
                  </DndContext>
                ) : (
                  // Normal mode: grouped cards
                  (() => {
                    // Group cards by fullName
                    const groupedCards = sortedMainDeckCards.reduce((acc, dc) => {
                      const translation = dc.card.translations.find((t) => t.language === language) || dc.card.translations[0];
                      const fullName = translation?.fullName ?? 'Unknown Card';
                      if (!acc[fullName]) {
                        acc[fullName] = [];
                      }
                      acc[fullName].push(dc);
                      return acc;
                    }, {} as Record<string, typeof sortedMainDeckCards>);

                    // Preserve order from sortedMainDeckCards
                    const sortedGroups = Object.entries(groupedCards).sort(([, cardsA], [, cardsB]) => {
                      const indexA = sortedMainDeckCards.findIndex(dc => cardsA.some(c => c.cardId === dc.cardId));
                      const indexB = sortedMainDeckCards.findIndex(dc => cardsB.some(c => c.cardId === dc.cardId));
                      return indexA - indexB;
                    });

                    return (
                      <div className="space-y-2">
                        {renderCardGroups(sortedGroups)}
                      </div>
                    );
                  })()
                )}
              </>
            )}
          </>
        )}
        </div>
      </div>
      )}

      {/* Sideboard Section */}
      {activeTab === 'sideboard' && (
        <div className="space-y-4">
          {/* Sideboard counter */}
          <div className="flex items-center justify-between p-3 bg-purple-900/20 rounded-lg border border-purple-700/30">
            <span className="text-sm text-purple-300 font-medium">{t.decks.sideboardLimit}</span>
            <span className={`text-lg font-bold ${sideboardCards.reduce((sum, dc) => sum + dc.quantity, 0) > 30 ? 'text-red-400' : 'text-purple-400'}`}>
              {sideboardCards.reduce((sum, dc) => sum + dc.quantity, 0)}/30
            </span>
          </div>

          <div className="max-h-[calc(100vh-350px)] overflow-y-auto">
          {sideboardCards.length === 0 ? (
            <div className="text-center text-gray-400 py-8">{t.decks.noDeckYet}</div>
          ) : (
            <div className="space-y-2">
            {sideboardCards.map((deckCard) => {
              const translation = deckCard.card.translations.find((t) => t.language === language) || deckCard.card.translations[0];
              const cardName = translation?.name ?? 'Unknown Card';
              const imageUrl = translation?.imageUrl || deckCard.card.imageUrl;
              const isNewlyAdded = newlyAddedCards?.has(deckCard.cardId);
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
                  key={deckCard.id}
                  className={`flex items-center gap-2 p-2 rounded-lg hover:bg-gray-850 transition ${
                    isNewlyAdded ? 'newly-added-card' : ''
                  }`}
                  style={isNewlyAdded ? undefined : borderStyle}
                >
                  {/* Ink cost */}
                  <div
                    className="flex-shrink-0 cursor-pointer"
                    onMouseEnter={handleMouseEnter}
                    onMouseMove={handleMouseMove}
                    onMouseLeave={handleMouseLeave}
                  >
                    <InkCost cost={deckCard.card.cost} size="sm" inkwell={deckCard.card.inkwell} />
                  </div>

                  {/* Card name */}
                  <div
                    className="flex-1 min-w-0 cursor-pointer"
                    onMouseEnter={handleMouseEnter}
                    onMouseMove={handleMouseMove}
                    onMouseLeave={handleMouseLeave}
                  >
                    <p className="text-white text-xs font-medium truncate">
                      {cardName}
                    </p>
                    {translation?.version && (
                      <p className="text-gray-400 text-[10px] truncate">
                        {translation.version}
                      </p>
                    )}
                  </div>

                  {/* Quantity controls */}
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => onRemoveCard(deckCard.cardId, false, true)}
                      className="w-6 h-6 bg-red-600 hover:bg-red-700 text-white rounded flex items-center justify-center transition text-xs font-bold"
                      aria-label={t.decks.removeCard}
                    >
                      −
                    </button>
                    <span className={`font-bold w-5 text-center text-xs ${deckCard.quantity > getCardQuantityLimit(getEnglishCardName(deckCard.card.translations)) ? 'text-orange-500' : 'text-white'}`}>
                      {deckCard.quantity}
                    </span>

                    {/* Move to deck button */}
                    {onMoveToDeck && (
                      <button
                        onClick={() => onMoveToDeck(deckCard.cardId, 1)}
                        className="ml-1 px-2 h-6 bg-purple-600 hover:bg-purple-700 text-white rounded flex items-center justify-center transition text-[10px] font-medium"
                        aria-label={t.decks.moveToDeck}
                        title={t.decks.moveToDeck}
                      >
                        ←
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          )}
          </div>
        </div>
      )}
      </div>

      {/* Card preview on hover */}
      {hoveredCard && (() => {
        const isHoveredLocation = deckCards.some(dc => {
          const t = dc.card.translations.find(tr => tr.language === language) || dc.card.translations[0];
          return (t?.imageUrl || dc.card.imageUrl) === hoveredCard.imageUrl && dc.card.type === CardType.LOCATION;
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
  );
}

import { useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { ColorIcons } from '../cards/ColorIcon';
import type { DeckCard } from '../../types/deck.types';

// Minimal deck type that works with both DeckWithCards and DeckSummary
interface DeckForSelection {
  id: string;
  name: string;
  colors: string[];
  // totalCards from DeckSummary (main deck only, pre-calculated)
  totalCards?: number;
  // deckCards from DeckWithCards (for fallback calculation)
  deckCards?: DeckCard[];
}

interface DeckSelectorInlineProps {
  decks: DeckForSelection[];
  selectedDeckId: string | null;
  onSelectDeck: (deckId: string) => void;
  isLoading?: boolean;
  isSelecting?: boolean;
  autoReady?: boolean;
  onAutoReadyChange?: (value: boolean) => void;
  disabled?: boolean;
}

export function DeckSelectorInline({
  decks,
  selectedDeckId,
  onSelectDeck,
  isLoading = false,
  isSelecting = false,
  autoReady = true,
  onAutoReadyChange,
  disabled = false,
}: DeckSelectorInlineProps) {
  const { t } = useLanguage();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const handleScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanScrollLeft(scrollLeft > 0);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
  };

  const scroll = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const scrollAmount = 200;
    scrollRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
      </div>
    );
  }

  if (decks.length === 0) {
    return (
      <div className="text-center py-6 px-4 rounded-xl bg-gray-800/50 border border-gray-700/50">
        <p className="text-gray-400 mb-2">{t.duel.room.noEligibleDecks?.replace('{{format}}', 'core') || 'No eligible decks found'}</p>
        <a
          href="/decks"
          className="text-purple-400 hover:text-purple-300 text-sm underline"
        >
          {t.duel.room.createDeck}
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-white font-semibold">{t.duel.room.selectYourDeck}</h3>
        {onAutoReadyChange && (
          <label className="flex items-center gap-2 cursor-pointer group">
            <input
              type="checkbox"
              checked={autoReady}
              onChange={(e) => onAutoReadyChange(e.target.checked)}
              className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-purple-500 focus:ring-purple-500 focus:ring-offset-gray-800"
            />
            <span className="text-sm text-gray-400 group-hover:text-gray-300">
              {t.duel.room.autoReady || 'Auto-ready'}
            </span>
          </label>
        )}
      </div>

      {/* Deck carousel */}
      <div className="relative">
        {/* Scroll buttons */}
        {canScrollLeft && (
          <button
            onClick={() => scroll('left')}
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 p-2 bg-gray-900/90 rounded-full border border-gray-700 text-gray-400 hover:text-white hover:bg-gray-800 transition-all shadow-lg"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}
        {canScrollRight && decks.length > 3 && (
          <button
            onClick={() => scroll('right')}
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 p-2 bg-gray-900/90 rounded-full border border-gray-700 text-gray-400 hover:text-white hover:bg-gray-800 transition-all shadow-lg"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}

        {/* Decks container */}
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide scroll-smooth px-1"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {decks.map((deck) => {
            const isSelected = selectedDeckId === deck.id;
            // Use pre-calculated totalCards from DeckSummary, or calculate from deckCards
            const mainDeckCount = deck.totalCards ?? deck.deckCards?.reduce(
              (sum: number, c: DeckCard) => sum + (c.isSideboard ? 0 : c.quantity),
              0
            ) ?? 0;

            return (
              <button
                key={deck.id}
                onClick={() => onSelectDeck(deck.id)}
                disabled={disabled || isSelecting}
                className={`
                  flex-shrink-0 w-40 p-4 rounded-xl border-2 transition-all duration-300
                  ${isSelected
                    ? 'border-purple-500 bg-purple-500/10 shadow-lg shadow-purple-500/20'
                    : 'border-gray-700 bg-gray-800/50 hover:border-gray-600 hover:bg-gray-800'
                  }
                  ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                  group
                `}
              >
                {/* Deck colors */}
                <div className="flex justify-center mb-3">
                  <ColorIcons colors={deck.colors || []} size="lg" />
                </div>

                {/* Deck name */}
                <p className={`text-sm font-medium truncate text-center mb-1 ${isSelected ? 'text-purple-300' : 'text-white'}`}>
                  {deck.name}
                </p>

                {/* Card count */}
                <p className="text-xs text-gray-500 text-center">
                  {mainDeckCount} {t.duel.room.cards || 'cards'}
                </p>

                {/* Selected indicator */}
                {isSelected && (
                  <div className="flex justify-center mt-3">
                    {isSelecting ? (
                      <Loader2 className="w-5 h-5 text-purple-400 animate-spin" />
                    ) : (
                      <div className="flex items-center gap-1 text-purple-400">
                        <Check className="w-4 h-4" />
                        <span className="text-xs">{t.duel.room.selected || 'Selected'}</span>
                      </div>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

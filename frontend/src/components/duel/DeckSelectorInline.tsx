import { Check, Loader2 } from 'lucide-react';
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
  // User info for team decks
  user?: {
    id: string;
    username: string | null;
    discordUsername: string | null;
  };
}

interface DeckSelectorInlineProps {
  myDecks: DeckForSelection[];
  teamDecks?: DeckForSelection[];
  selectedDeckId: string | null;
  onSelectDeck: (deckId: string) => void;
  isLoading?: boolean;
  isSelecting?: boolean;
  disabled?: boolean;
  format?: string;
}

export function DeckSelectorInline({
  myDecks,
  teamDecks = [],
  selectedDeckId,
  onSelectDeck,
  isLoading = false,
  isSelecting = false,
  disabled = false,
  format,
}: DeckSelectorInlineProps) {
  const { t } = useLanguage();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
      </div>
    );
  }

  const hasNoDecks = myDecks.length === 0 && teamDecks.length === 0;

  if (hasNoDecks) {
    return (
      <div className="text-center py-6 px-4 rounded-xl bg-gray-800/50 border border-gray-700/50">
        <p className="text-gray-400 mb-2">{t.duel.room.noEligibleDecks?.replace('{{format}}', format?.toLowerCase() || 'core') || 'No eligible decks found'}</p>
        <a
          href="/decks"
          className="text-purple-400 hover:text-purple-300 text-sm underline"
        >
          {t.duel.room.createDeck}
        </a>
      </div>
    );
  }

  // Helper to get card count
  const getCardCount = (deck: DeckForSelection): number => {
    return deck.totalCards ?? deck.deckCards?.reduce(
      (sum: number, c: DeckCard) => sum + (c.isSideboard ? 0 : c.quantity),
      0
    ) ?? 0;
  };

  // Helper to get owner display name
  const getOwnerName = (deck: DeckForSelection): string => {
    if (!deck.user) return '';
    return deck.user.username || deck.user.discordUsername || '';
  };

  // Render a single deck row
  const renderDeckRow = (deck: DeckForSelection, showOwner: boolean = false) => {
    const isSelected = selectedDeckId === deck.id;
    const cardCount = getCardCount(deck);
    const ownerName = getOwnerName(deck);

    return (
      <button
        key={deck.id}
        onClick={() => onSelectDeck(deck.id)}
        disabled={disabled || isSelecting}
        className={`
          w-full px-3 py-2.5 flex items-center gap-3 transition-all duration-200
          ${isSelected
            ? 'bg-purple-500/20 border-l-2 border-l-purple-500'
            : 'hover:bg-gray-700/50 border-l-2 border-l-transparent'
          }
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        `}
      >
        {/* Color icons */}
        <div className="flex-shrink-0">
          <ColorIcons colors={deck.colors || []} size="sm" />
        </div>

        {/* Deck name */}
        <span className={`flex-1 truncate text-sm text-left ${isSelected ? 'text-purple-300 font-medium' : 'text-white'}`}>
          {deck.name}
        </span>

        {/* Owner name (for team decks) */}
        {showOwner && ownerName && (
          <span className="text-xs text-gray-500 flex-shrink-0">
            @{ownerName}
          </span>
        )}

        {/* Card count */}
        <span className="text-xs text-gray-400 flex-shrink-0">
          {cardCount} {t.duel.room.cards || 'cards'}
        </span>

        {/* Selected indicator */}
        {isSelected && (
          <div className="flex-shrink-0">
            {isSelecting ? (
              <Loader2 className="w-4 h-4 text-purple-400 animate-spin" />
            ) : (
              <Check className="w-4 h-4 text-purple-400" />
            )}
          </div>
        )}
      </button>
    );
  };

  return (
    <div className="space-y-2 animate-slide-up">
      {/* Header */}
      <h3 className="text-white font-semibold">{t.duel.room.selectYourDeck}</h3>

      {/* Deck list container with scroll */}
      <div className="max-h-64 overflow-y-auto rounded-xl bg-gray-800/50 border border-gray-700/50 divide-y divide-gray-700/50">
        {/* My Decks section */}
        {myDecks.length > 0 && (
          <div>
            <div className="px-3 py-2 bg-gray-800/80 sticky top-0 z-10">
              <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                {t.duel.room.myDecks || 'My Decks'}
              </span>
            </div>
            <div className="divide-y divide-gray-700/30">
              {myDecks.map((deck) => renderDeckRow(deck, false))}
            </div>
          </div>
        )}

        {/* Team Decks section */}
        {teamDecks.length > 0 && (
          <div>
            <div className="px-3 py-2 bg-gray-800/80 sticky top-0 z-10">
              <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                {t.duel.room.teamDecks || 'Team Decks'}
              </span>
            </div>
            <div className="divide-y divide-gray-700/30">
              {teamDecks.map((deck) => renderDeckRow(deck, true))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, Minus, Plus } from 'lucide-react';
import { deckService, type DeckWithCardSummary, type MyDecksWithCardResponse } from '@/services/deckService';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/i18n/LanguageContext';
import { ColorIcons } from './ColorIcon';

interface CardDecksSectionProps {
  cardId: string;
}

type QuantityChange = { deck: DeckWithCardSummary; delta: 1 | -1 };

function getMainQuantity(deck: DeckWithCardSummary): number {
  if (!deck.entries) return deck.quantity;
  return deck.entries.filter(e => !e.isSideboard).reduce((sum, e) => sum + e.quantity, 0);
}

function getSideboardQuantity(deck: DeckWithCardSummary): number {
  if (!deck.entries) return 0;
  return deck.entries.filter(e => e.isSideboard).reduce((sum, e) => sum + e.quantity, 0);
}

/**
 * Pick which printing to add/remove in the main deck. The deck may hold a reprint
 * of the viewed card, so prefer the printing already in the deck over the viewed one.
 */
function getTargetCardId(deck: DeckWithCardSummary, viewedCardId: string, delta: 1 | -1): string | null {
  // Without the breakdown, the printing in the deck is unknown: act on the viewed card
  if (!deck.entries) return viewedCardId;

  const mainEntries = deck.entries.filter(e => !e.isSideboard && e.quantity > 0);
  const viewedEntry = mainEntries.find(e => e.cardId === viewedCardId);
  if (viewedEntry) return viewedEntry.cardId;
  if (mainEntries.length > 0) return mainEntries[0].cardId;
  return delta > 0 ? viewedCardId : null;
}

function applyChange(deck: DeckWithCardSummary, targetCardId: string, delta: 1 | -1): DeckWithCardSummary {
  const quantity = Math.max(0, deck.quantity + delta);
  // Data loaded without the per-entry breakdown (e.g. cached from before a backend update):
  // only the total is known, so adjust it and don't invent a partial breakdown
  if (!deck.entries) return { ...deck, quantity };

  const entries = [...deck.entries];
  const index = entries.findIndex(e => e.cardId === targetCardId && !e.isSideboard);
  if (index >= 0) {
    entries[index] = { ...entries[index], quantity: Math.max(0, entries[index].quantity + delta) };
  } else if (delta > 0) {
    entries.push({ cardId: targetCardId, isSideboard: false, quantity: 1 });
  }
  return { ...deck, entries, quantity };
}

export function CardDecksSection({ cardId }: CardDecksSectionProps) {
  const { isAuthenticated } = useAuth();
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const queryKey = ['my-decks-with-card', cardId];

  const { data } = useQuery({
    queryKey,
    queryFn: () => deckService.getMyDecksWithCard(cardId),
    enabled: isAuthenticated && !!cardId,
    // Decks change often (e.g. in the deck builder behind the modal): always refresh on open
    staleTime: 0,
  });

  const quantityMutation = useMutation({
    mutationFn: ({ deck, delta, targetCardId }: QuantityChange & { targetCardId: string }) =>
      delta > 0
        ? deckService.addCardToDeck(deck.id, { cardId: targetCardId, quantity: 1, isSideboard: false })
        : deckService.removeCardFromDeck(deck.id, targetCardId, 1, false),
    onMutate: ({ deck, delta, targetCardId }) => {
      // Update the list in place (no refetch) so a deck dropping to 0 stays visible and can be re-added
      queryClient.setQueryData<MyDecksWithCardResponse>(queryKey, old => old && {
        decks: old.decks.map(d => d.id === deck.id ? applyChange(d, targetCardId, delta) : d),
      });
    },
    onError: () => {
      queryClient.invalidateQueries({ queryKey });
    },
    onSuccess: (_data, { deck }) => {
      // Refresh the deck itself (e.g. the deck builder open behind this modal) and deck lists
      queryClient.invalidateQueries({ queryKey: ['deck', deck.id] });
      queryClient.invalidateQueries({ queryKey: ['deckCollectionStats', deck.id] });
      queryClient.invalidateQueries({ queryKey: ['decks'] });
    },
  });

  const handleChange = ({ deck, delta }: QuantityChange) => {
    const targetCardId = getTargetCardId(deck, cardId, delta);
    if (!targetCardId) return;
    quantityMutation.mutate({ deck, delta, targetCardId });
  };

  if (!isAuthenticated || !data?.decks?.length) return null;

  return (
    <div className="bg-gray-800/50 rounded-xl p-4 border border-gray-700">
      <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">
        {t.cardDetails.myDecks}
      </h3>
      <div className="space-y-2">
        {data.decks.map(deck => {
          const mainQuantity = getMainQuantity(deck);
          const sideboardQuantity = getSideboardQuantity(deck);
          return (
            <div
              key={deck.id}
              className="flex items-center justify-between gap-2 bg-gray-700/50 rounded-lg p-2.5"
            >
              <a
                href={`/decks/${deck.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 min-w-0 group"
              >
                <span className="text-sm text-white group-hover:text-purple-300 truncate">
                  {deck.name}
                </span>
                <ExternalLink size={14} className="flex-shrink-0 text-gray-500 group-hover:text-purple-400" />
              </a>
              <div className="flex items-center gap-2 flex-shrink-0">
                <ColorIcons colors={deck.colors} size="sm" />
                <div className="flex items-center bg-gray-800 rounded-md">
                  <button
                    type="button"
                    onClick={() => handleChange({ deck, delta: -1 })}
                    disabled={mainQuantity === 0}
                    className="p-1 text-gray-400 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    title={t.cardDetails.removeFromDeck || 'Remove one copy'}
                    aria-label={t.cardDetails.removeFromDeck || 'Remove one copy'}
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-6 text-center text-sm text-white font-mono">{mainQuantity}</span>
                  <button
                    type="button"
                    onClick={() => handleChange({ deck, delta: 1 })}
                    className="p-1 text-gray-400 hover:text-white transition-colors"
                    title={t.cardDetails.addToDeck || 'Add one copy'}
                    aria-label={t.cardDetails.addToDeck || 'Add one copy'}
                  >
                    <Plus size={14} />
                  </button>
                </div>
                {sideboardQuantity > 0 && (
                  <span
                    className="text-xs text-gray-500 font-mono"
                    title={t.cardDetails.sideboardCopies || 'Sideboard'}
                  >
                    +{sideboardQuantity} SB
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

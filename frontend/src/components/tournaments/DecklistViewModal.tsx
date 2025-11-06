import { X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { deckService } from '../../services/deckService';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { ColorIcon } from '../cards/ColorIcon';
import { useLanguage } from '../../i18n/LanguageContext';
import type { DeckCard } from '../../types/deck.types';

interface DecklistViewModalProps {
  tournamentDeckId: string;
  playerName: string;
  onClose: () => void;
}

export function DecklistViewModal({ tournamentDeckId, playerName, onClose }: DecklistViewModalProps) {
  const { language } = useLanguage();

  // Fetch tournament deck details
  const { data: deck, isLoading, error } = useQuery({
    queryKey: ['tournament-deck', tournamentDeckId, language],
    queryFn: () => deckService.getTournamentDeck(tournamentDeckId, language),
  });

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
        <div className="bg-gray-900 rounded-xl p-8 max-w-4xl w-full">
          <LoadingSpinner />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
        <div className="bg-gray-900 rounded-xl p-8 max-w-4xl w-full">
          <p className="text-red-400">Erreur lors du chargement de la decklist</p>
          <p className="text-gray-400 text-sm mt-2">{(error as any)?.response?.data?.error || (error as any)?.message || 'Erreur inconnue'}</p>
          <button
            onClick={onClose}
            className="mt-4 px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    );
  }

  if (!deck) {
    return (
      <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
        <div className="bg-gray-900 rounded-xl p-8 max-w-4xl w-full">
          <p className="text-red-400">Deck non trouvé</p>
          <button
            onClick={onClose}
            className="mt-4 px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    );
  }

  const mainDeckCards = deck.deckCards.filter((c: DeckCard) => !c.isSideboard);
  const sideboardCards = deck.deckCards.filter((c: DeckCard) => c.isSideboard);

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <div className="bg-gray-900 rounded-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-800">
          <div>
            <h2 className="text-2xl font-bold text-white">Decklist - {playerName}</h2>
            <p className="text-gray-400 mt-1">{deck.name}</p>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-sm text-gray-400">Format: {deck.format}</span>
              <span className="text-gray-600">•</span>
              <div className="flex gap-1">
                {deck.colors.map(color => (
                  <ColorIcon key={color} color={color} size="sm" />
                ))}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Decklist Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {/* Main Deck */}
          <div className="mb-6">
            <h3 className="text-lg font-bold text-white mb-3">
              Deck principal ({mainDeckCards.reduce((acc: number, c: DeckCard) => acc + c.quantity, 0)} cartes)
            </h3>
            <div className="space-y-1">
              {mainDeckCards
                .sort((a: DeckCard, b: DeckCard) => {
                  // Sort by cost, then by name
                  if (a.card.cost !== b.card.cost) {
                    return (a.card.cost || 0) - (b.card.cost || 0);
                  }
                  return (a.card as any).name.localeCompare((b.card as any).name);
                })
                .map((deckCard: DeckCard) => (
                  <div
                    key={deckCard.id}
                    className="flex items-center gap-3 p-2 bg-gray-800 rounded hover:bg-gray-750 transition-colors"
                  >
                    <span className="text-gray-400 font-mono text-sm w-8 text-right">
                      {deckCard.quantity}x
                    </span>
                    <div className="flex items-center gap-2 flex-1">
                      <span className="text-white">{(deckCard.card as any).name}</span>
                      {(deckCard.card as any).version && (
                        <span className="text-gray-500 text-sm">- {(deckCard.card as any).version}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {deckCard.card.cost !== null && (
                        <span className="text-amber-400 font-semibold text-sm">
                          {deckCard.card.cost}
                        </span>
                      )}
                      <div className="flex gap-0.5">
                        {deckCard.card.colors.map((color: string) => (
                          <ColorIcon key={color} color={color} size="sm" />
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {/* Sideboard (if any) */}
          {sideboardCards.length > 0 && (
            <div>
              <h3 className="text-lg font-bold text-white mb-3">
                Sideboard ({sideboardCards.reduce((acc: number, c: DeckCard) => acc + c.quantity, 0)} cartes)
              </h3>
              <div className="space-y-1">
                {sideboardCards
                  .sort((a: DeckCard, b: DeckCard) => {
                    if (a.card.cost !== b.card.cost) {
                      return (a.card.cost || 0) - (b.card.cost || 0);
                    }
                    return (a.card as any).name.localeCompare((b.card as any).name);
                  })
                  .map((deckCard: DeckCard) => (
                    <div
                      key={deckCard.id}
                      className="flex items-center gap-3 p-2 bg-gray-800 rounded hover:bg-gray-750 transition-colors"
                    >
                      <span className="text-gray-400 font-mono text-sm w-8 text-right">
                        {deckCard.quantity}x
                      </span>
                      <div className="flex items-center gap-2 flex-1">
                        <span className="text-white">{(deckCard.card as any).name}</span>
                        {(deckCard.card as any).version && (
                          <span className="text-gray-500 text-sm">- {(deckCard.card as any).version}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {deckCard.card.cost !== null && (
                          <span className="text-amber-400 font-semibold text-sm">
                            {deckCard.card.cost}
                          </span>
                        )}
                        <div className="flex gap-0.5">
                          {deckCard.card.colors.map((color: string) => (
                            <ColorIcon key={color} color={color} size="sm" />
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-800">
          <button
            onClick={onClose}
            className="w-full px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}

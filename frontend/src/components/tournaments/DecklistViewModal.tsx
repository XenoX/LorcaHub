import { useState } from 'react';
import { X, Copy } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { deckService } from '../../services/deckService';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { ColorIcon } from '../cards/ColorIcon';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import type { DeckCard } from '../../types/deck.types';

interface DecklistViewModalProps {
  tournamentDeckId: string;
  playerName: string;
  onClose: () => void;
}

export function DecklistViewModal({ tournamentDeckId, playerName, onClose }: DecklistViewModalProps) {
  const { language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isDuplicating, setIsDuplicating] = useState(false);

  // Fetch tournament deck details
  const { data: deck, isLoading, error } = useQuery({
    queryKey: ['tournament-deck', tournamentDeckId, language],
    queryFn: () => deckService.getTournamentDeck(tournamentDeckId, language),
  });

  // Mutation to duplicate deck
  const duplicateMutation = useMutation({
    mutationFn: async () => {
      if (!deck?.id) {
        throw new Error('Deck ID not found');
      }
      return deckService.duplicateDeck(deck.id);
    },
    onSuccess: (newDeck) => {
      queryClient.invalidateQueries({ queryKey: ['decks'] });
      onClose();
      navigate(`/decks/${newDeck.id}?tab=edit`);
    },
    onError: (error) => {
      console.error('Error duplicating deck:', error);
      alert('Erreur lors de la duplication du deck');
    },
  });

  const handleDuplicateDeck = () => {
    if (isDuplicating) return;
    setIsDuplicating(true);
    duplicateMutation.mutate();
  };

  if (isLoading) {
    return (
      <div
        className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50"
        onClick={onClose}
      >
        <div
          className="bg-gray-900 rounded-xl p-8 max-w-4xl w-full"
          onClick={(e) => e.stopPropagation()}
        >
          <LoadingSpinner />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50"
        onClick={onClose}
      >
        <div
          className="bg-gray-900 rounded-xl p-8 max-w-4xl w-full"
          onClick={(e) => e.stopPropagation()}
        >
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
      <div
        className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50"
        onClick={onClose}
      >
        <div
          className="bg-gray-900 rounded-xl p-8 max-w-4xl w-full"
          onClick={(e) => e.stopPropagation()}
        >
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
    <div
      className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <div
        className="bg-gray-900 rounded-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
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
          <div className="flex gap-3">
            {/* Add to My Decks button - only if logged in */}
            {user && deck && (
              <button
                onClick={handleDuplicateDeck}
                disabled={isDuplicating}
                className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Copy size={18} />
                {isDuplicating ? 'Duplication...' : 'Ajouter à "Mes decks"'}
              </button>
            )}
            <button
              onClick={onClose}
              className={`px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors ${user && deck ? '' : 'flex-1'}`}
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

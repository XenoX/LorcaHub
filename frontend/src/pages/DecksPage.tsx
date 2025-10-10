import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { deckService } from '../services/deckService';
import { Header } from '../components/layout/Header';
import { useLanguage } from '../i18n/LanguageContext';
import { DeckCard } from '../components/decks/DeckCard';
import { CreateDeckModal } from '../components/decks/CreateDeckModal';
import { DeckFormat } from '../types/deck.types';

export function DecksPage() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [formatFilter, setFormatFilter] = useState<DeckFormat | undefined>(undefined);

  // Fetch user's decks
  const { data: decks, isLoading } = useQuery({
    queryKey: ['decks', formatFilter],
    queryFn: () => deckService.getAllDecks(formatFilter),
  });

  // Delete deck mutation
  const deleteMutation = useMutation({
    mutationFn: (deckId: string) => deckService.deleteDeck(deckId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['decks'] });
    },
  });

  const handleDeleteDeck = (deckId: string) => {
    deleteMutation.mutate(deckId);
  };

  return (
    <div className="min-h-screen bg-gray-900">
      <Header />

      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold text-white">{t.decks.title}</h1>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg"
          >
            + {t.decks.createDeck}
          </button>
        </div>

        {/* Format filter */}
        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setFormatFilter(undefined)}
            className={`px-4 py-2 rounded-lg font-semibold transition ${
              formatFilter === undefined
                ? 'bg-purple-600 text-white'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setFormatFilter(DeckFormat.INFINITY)}
            className={`px-4 py-2 rounded-lg font-semibold transition ${
              formatFilter === DeckFormat.INFINITY
                ? 'bg-purple-600 text-white'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            Infinity
          </button>
          <button
            onClick={() => setFormatFilter(DeckFormat.CORE)}
            className={`px-4 py-2 rounded-lg font-semibold transition ${
              formatFilter === DeckFormat.CORE
                ? 'bg-purple-600 text-white'
                : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
            }`}
          >
            Core
          </button>
        </div>

        {/* Deck list */}
        {isLoading ? (
          <div className="text-center text-white py-12">{t.cardList.loading}</div>
        ) : decks && decks.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {decks.map((deck) => (
              <DeckCard key={deck.id} deck={deck} onDelete={handleDeleteDeck} />
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <div className="text-gray-400 text-xl mb-4">{t.decks.noDeckYet}</div>
            <p className="text-gray-500 mb-8">{t.decks.createFirst}</p>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition"
            >
              {t.decks.createDeck}
            </button>
          </div>
        )}
      </div>

      {/* Create deck modal */}
      <CreateDeckModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
    </div>
  );
}

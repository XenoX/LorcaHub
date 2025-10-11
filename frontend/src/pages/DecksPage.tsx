import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { deckService } from '../services/deckService';
import { Header } from '../components/layout/Header';
import { useLanguage } from '../i18n/LanguageContext';
import { DeckCard } from '../components/decks/DeckCard';
import { CreateDeckModal } from '../components/decks/CreateDeckModal';
import { DeckFormat } from '../types/deck.types';
import { LORCANA_COLORS } from '../types/card.types';
import { ColorIcon } from '../components/cards/ColorIcon';

export function DecksPage() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [formatFilter, setFormatFilter] = useState<DeckFormat | undefined>(undefined);
  const [colorFilters, setColorFilters] = useState<string[]>([]);

  // Fetch user's decks
  const { data: allDecks, isLoading } = useQuery({
    queryKey: ['decks', formatFilter],
    queryFn: () => deckService.getAllDecks(formatFilter),
  });

  // Filter decks by colors
  const decks = useMemo(() => {
    if (!allDecks) return [];
    if (colorFilters.length === 0 || colorFilters.length === LORCANA_COLORS.length) return allDecks;
    return allDecks.filter(deck =>
      deck.colors.some(color => colorFilters.includes(color))
    );
  }, [allDecks, colorFilters]);

  // Toggle color filter
  const toggleColorFilter = (color: string) => {
    setColorFilters(prev => {
      const newFilters = prev.includes(color)
        ? prev.filter(c => c !== color)
        : [...prev, color];

      // If all colors are selected, clear filters (equivalent to "All")
      if (newFilters.length === LORCANA_COLORS.length) {
        return [];
      }

      return newFilters;
    });
  };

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

        {/* Filters */}
        <div className="flex gap-6 mb-6 items-start">
          {/* Color filter */}
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-gray-300">
              {t.filters.colors}
            </label>
            <div className="flex gap-2">
              <button
                onClick={() => setColorFilters([])}
                className={`px-3 py-2 rounded-lg font-semibold transition text-sm ${
                  colorFilters.length === 0
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                }`}
              >
                {t.common.all}
              </button>
              {LORCANA_COLORS.map((color) => (
                <button
                  key={color}
                  onClick={() => toggleColorFilter(color)}
                  className={`p-2 rounded-lg transition ${
                    colorFilters.includes(color)
                      ? 'bg-purple-600 ring-2 ring-purple-400'
                      : 'bg-gray-800 hover:bg-gray-700'
                  }`}
                  title={color}
                >
                  <ColorIcon color={color} size="md" />
                </button>
              ))}
            </div>
          </div>

          {/* Format filter */}
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-gray-300">
              {t.filters.format}
            </label>
            <div className="flex gap-2">
              <button
                onClick={() => setFormatFilter(undefined)}
                className={`px-4 py-3 rounded-lg font-semibold transition ${
                  formatFilter === undefined
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                }`}
              >
                {t.common.all}
              </button>
              <button
                onClick={() => setFormatFilter(DeckFormat.INFINITY)}
                className={`px-4 py-3 rounded-lg font-semibold transition ${
                  formatFilter === DeckFormat.INFINITY
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                }`}
              >
                Infinity
              </button>
              <button
                onClick={() => setFormatFilter(DeckFormat.CORE)}
                className={`px-4 py-3 rounded-lg font-semibold transition ${
                  formatFilter === DeckFormat.CORE
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                }`}
              >
                Core
              </button>
            </div>
          </div>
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

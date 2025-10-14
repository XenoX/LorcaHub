import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deckService } from '@/services/deckService.ts';
import { DeckFormat, DECK_ARCHETYPES } from '@/types/deck.types.ts';
import { useLanguage } from '../../i18n/LanguageContext';
import { LORCANA_COLORS } from '@/types/card.types.ts';
import { ColorIcon } from '../cards/ColorIcon';

interface CreateDeckModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (deckId: string) => void;
}

export function CreateDeckModal({ isOpen, onClose, onSuccess }: CreateDeckModalProps) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedArchetypes, setSelectedArchetypes] = useState<string[]>([]);
  const [isPublic, setIsPublic] = useState(false);

  const createMutation = useMutation({
    mutationFn: () =>
      deckService.createDeck({
        name,
        description: description.trim() || undefined,
        format: DeckFormat.CORE, // Format par défaut, sera recalculé automatiquement
        colors: selectedColors,
        archetypes: selectedArchetypes,
        isPublic,
      }),
    onSuccess: (deck) => {
      queryClient.invalidateQueries({ queryKey: ['decks'] });
      onClose();
      // Reset form
      setName('');
      setDescription('');
      setSelectedColors([]);
      setSelectedArchetypes([]);
      setIsPublic(false);
      // Call the onSuccess callback with the deck ID
      if (onSuccess && deck.id) {
        onSuccess(deck.id);
      }
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      createMutation.mutate();
    }
  };

  const toggleColor = (color: string) => {
    setSelectedColors((prev) =>
      prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color]
    );
  };

  const toggleArchetype = (archetype: string) => {
    setSelectedArchetypes((prev) =>
      prev.includes(archetype) ? prev.filter((a) => a !== archetype) : [...prev, archetype]
    );
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      onClick={onClose}
    >
      <div
        className="bg-gray-800 rounded-lg p-8 max-w-md w-full mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-2xl font-bold text-white mb-6">{t.decks.createDeck}</h2>

        <div className="mb-4 p-3 bg-blue-900/30 border border-blue-500/50 rounded-lg">
          <p className="text-blue-300 text-sm">
            {t.decks.formatAutoInfo || 'Le format du deck sera déterminé automatiquement en fonction des cartes ajoutées.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Deck name */}
          <div>
            <label htmlFor="deckName" className="block text-sm font-medium text-gray-300 mb-2">
              {t.decks.deckName}
            </label>
            <input
              type="text"
              id="deckName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.decks.deckNamePlaceholder}
              className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none"
              required
            />
          </div>

          {/* Deck description */}
          <div>
            <label htmlFor="deckDescription" className="block text-sm font-medium text-gray-300 mb-2">
              {t.decks.deckDescription}
            </label>
            <textarea
              id="deckDescription"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.decks.deckDescriptionPlaceholder}
              rows={3}
              maxLength={500}
              className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none resize-none"
            />
            <div className="text-xs text-gray-400 mt-1 text-right">
              {description.length}/500
            </div>
          </div>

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
                  onClick={() => toggleColor(color)}
                  className={`flex items-center justify-center p-3 rounded-lg transition ${
                    selectedColors.includes(color)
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
                  onClick={() => toggleArchetype(archetype)}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                    selectedArchetypes.includes(archetype)
                      ? 'bg-amber-600 ring-2 ring-amber-400 text-white'
                      : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                  }`}
                >
                  {archetype}
                </button>
              ))}
            </div>
          </div>

          {/* Public deck checkbox */}
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="isPublic"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
              className="w-5 h-5 rounded bg-gray-700 border-gray-600 text-purple-600 focus:ring-purple-500 focus:ring-offset-gray-800 cursor-pointer"
            />
            <label htmlFor="isPublic" className="text-sm font-medium text-gray-300 cursor-pointer">
              {t.decks.makePublic}
            </label>
          </div>

          {/* Buttons */}
          <div className="flex gap-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition"
            >
              {t.common.close}
            </button>
            <button
              type="submit"
              disabled={!name.trim() || createMutation.isPending}
              className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {createMutation.isPending ? '...' : t.decks.createDeck}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

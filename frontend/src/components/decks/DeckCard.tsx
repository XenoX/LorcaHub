import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { DeckWithCards } from '../../types/deck.types';
import { useLanguage } from '../../i18n/LanguageContext';
import { ColorIcon } from '../cards/ColorIcon';
import { CardStackIcon } from '../cards/CardStackIcon';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { calculateDeckFormatValidity } from '../../utils/deckValidation';

interface DeckCardProps {
  deck: DeckWithCards;
  onDelete?: (deckId: string) => void;
  showCreator?: boolean;
}

const COLOR_MAP: Record<string, string> = {
  Amber: '#FBBF24',
  Amethyst: '#A855F7',
  Emerald: '#10B981',
  Ruby: '#EF4444',
  Sapphire: '#3B82F6',
  Steel: '#6B7280',
};

function getCardBorderStyle(colors: string[]) {
  if (colors.length === 0) {
    return { border: '2px solid #374151' }; // gray-700
  }

  if (colors.length === 1) {
    const color = COLOR_MAP[colors[0]] || '#6B7280';
    return { border: `2px solid ${color}` };
  }

  // Multiple colors: gradient
  const gradientColors = colors.map(c => COLOR_MAP[c] || '#6B7280').join(', ');
  return {
    border: '2px solid transparent',
    backgroundImage: `linear-gradient(#1F2937, #1F2937), linear-gradient(135deg, ${gradientColors})`,
    backgroundOrigin: 'border-box',
    backgroundClip: 'padding-box, border-box',
  };
}

export function DeckCard({ deck, onDelete, showCreator = false }: DeckCardProps) {
  const { t } = useLanguage();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = () => {
    if (onDelete) {
      onDelete(deck.id);
    }
    setShowDeleteConfirm(false);
  };

  // Calculate total cards from deckCards
  const totalCards = deck.deckCards?.reduce((sum, dc) => sum + dc.quantity, 0) ?? 0;

  // Get border style based on deck colors
  const borderStyle = getCardBorderStyle(deck.colors);

  // Calculate validity in both formats
  const { coreValid, infinityValid } = calculateDeckFormatValidity(deck);

  return (
    <>
      <Link
        to={`/decks/${deck.id}`}
        className="block bg-gray-800 rounded-lg p-6 hover:bg-gray-750 transition-colors"
        style={borderStyle}
      >
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1">
            <h3 className="text-xl font-bold text-white mb-2">{deck.name}</h3>

            {/* Colors */}
            <div className="flex gap-2 mb-2">
              {deck.colors.length > 0 ? (
                deck.colors.map((color) => (
                  <ColorIcon key={color} color={color} size="md" />
                ))
              ) : (
                <span className="text-sm text-gray-400">{t.decks.selectColors}</span>
              )}
            </div>

            {/* Format validity badges */}
            <div className="flex items-center gap-2 mb-2">
              {/* CORE format */}
              <span
                className={`px-3 py-1 rounded-lg text-sm font-semibold flex items-center gap-1 ${
                  coreValid
                    ? 'bg-green-900/50 text-green-400'
                    : 'bg-red-900/50 text-red-400'
                }`}
              >
                {coreValid ? '✓' : '✕'} CORE
              </span>

              {/* INFINITY format */}
              <span
                className={`px-3 py-1 rounded-lg text-sm font-semibold flex items-center gap-1 ${
                  infinityValid
                    ? 'bg-green-900/50 text-green-400'
                    : 'bg-red-900/50 text-red-400'
                }`}
              >
                {infinityValid ? '✓' : '✕'} INFINITY
              </span>
            </div>

            {/* Archetypes */}
            {deck.archetypes.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {deck.archetypes.map((archetype) => (
                  <span
                    key={archetype}
                    className="px-2 py-1 bg-amber-900/30 text-amber-400 rounded text-xs font-medium border border-amber-700/50"
                  >
                    {archetype}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Delete button */}
          {onDelete && (
            <button
              onClick={handleDeleteClick}
              className="ml-4 px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm transition"
              aria-label={t.decks.deleteDeck}
            >
              ✕
            </button>
          )}
        </div>

        {/* Card count */}
        <div className="flex items-center gap-2 text-gray-400 text-sm">
          <CardStackIcon className="w-4 h-4" />
          <span>{totalCards}/60 {t.decks.cards}</span>
        </div>

        {/* Creator (if showCreator is true) */}
        {showCreator && deck.user && (
          <div className="text-gray-400 text-sm mt-2">
            {t.decks.createdBy}: <span className="text-purple-400">{deck.user.username || deck.user.discordUsername || 'Unknown'}</span>
          </div>
        )}

        {/* Last updated */}
        <div className="text-gray-500 text-xs mt-2">
          {new Date(deck.updatedAt).toLocaleDateString()}
        </div>
      </Link>

      {/* Delete confirmation dialog - outside Link to avoid navigation issues */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleConfirmDelete}
        title={t.decks.deleteDeck}
        message={t.decks.confirmDelete}
        confirmLabel={t.common.confirm}
        cancelLabel={t.common.cancel}
        variant="danger"
      />
    </>
  );
}

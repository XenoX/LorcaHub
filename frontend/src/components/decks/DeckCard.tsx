import { Link } from 'react-router-dom';
import type { DeckWithCards } from '../../types/deck.types';
import { useLanguage } from '../../i18n/LanguageContext';
import { ColorIcon } from '../cards/ColorIcon';
import { CardStackIcon } from '../cards/CardStackIcon';

interface DeckCardProps {
  deck: DeckWithCards;
  onDelete?: (deckId: string) => void;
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

export function DeckCard({ deck, onDelete }: DeckCardProps) {
  const { t } = useLanguage();

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    if (onDelete && confirm(t.decks.confirmDelete)) {
      onDelete(deck.id);
    }
  };

  // Calculate total cards from deckCards
  const totalCards = deck.deckCards?.reduce((sum, dc) => sum + dc.quantity, 0) ?? 0;

  // Get border style based on deck colors
  const borderStyle = getCardBorderStyle(deck.colors);

  return (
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

          {/* Format */}
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 bg-gray-700 text-gray-300 rounded-lg text-sm font-semibold">
              {deck.format}
            </span>

            {/* Validation status */}
            <span
              className={`px-3 py-1 rounded-lg text-sm font-semibold ${
                deck.isValid
                  ? 'bg-green-900/50 text-green-400'
                  : 'bg-red-900/50 text-red-400'
              }`}
            >
              {deck.isValid ? t.decks.valid : t.decks.invalid}
            </span>
          </div>
        </div>

        {/* Delete button */}
        {onDelete && (
          <button
            onClick={handleDelete}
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

      {/* Last updated */}
      <div className="text-gray-500 text-xs mt-2">
        {new Date(deck.updatedAt).toLocaleDateString()}
      </div>
    </Link>
  );
}

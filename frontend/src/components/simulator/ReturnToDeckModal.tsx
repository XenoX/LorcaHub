import type { CardInGame, DeckPosition } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';

interface ReturnToDeckModalProps {
  isOpen: boolean;
  card: CardInGame | null;
  onReturnToHand: (card: CardInGame) => void;
  onReturnToDeck: (card: CardInGame, position: DeckPosition) => void;
  onCancel: () => void;
}

export function ReturnToDeckModal({
  isOpen,
  card,
  onReturnToHand,
  onReturnToDeck,
  onCancel,
}: ReturnToDeckModalProps) {
  const { t, language } = useLanguage();

  if (!isOpen || !card) return null;

  const translation = card.card.translations.find((t) => t.language === language);
  const cardName = translation?.fullName || card.card.translations[0]?.fullName;
  const imageUrl = translation?.imageUrl || card.card.imageUrl;

  const handleReturnToHand = () => {
    onReturnToHand(card);
  };

  const handleReturnToTop = () => {
    onReturnToDeck(card, 'top');
  };

  const handleReturnToBottom = () => {
    onReturnToDeck(card, 'bottom');
  };

  const handleReturnToRandom = () => {
    onReturnToDeck(card, 'random');
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-900 rounded-2xl p-8 max-w-2xl w-full border border-gray-700">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white mb-2">
            {t.simulator?.returnCardTitle || 'Return Card'}
          </h2>
          <p className="text-gray-400">
            {t.simulator?.returnCardDescription || 'Choose where to return this card'}
          </p>
        </div>

        <div className="flex justify-center mb-8">
          <img
            src={imageUrl}
            alt={cardName}
            className="w-64 h-auto rounded-lg shadow-2xl"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <button
            onClick={handleReturnToHand}
            className="px-6 py-4 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl"
          >
            <div className="text-lg font-bold mb-1">
              {t.simulator?.returnToHand || 'Return to Hand'}
            </div>
            <div className="text-sm opacity-90">
              {t.simulator?.returnToHandDesc || 'Add to your hand'}
            </div>
          </button>

          <button
            onClick={handleReturnToTop}
            className="px-6 py-4 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl"
          >
            <div className="text-lg font-bold mb-1">
              {t.simulator?.returnToTop || 'Top of Deck'}
            </div>
            <div className="text-sm opacity-90">
              {t.simulator?.returnToTopDesc || 'Next card to draw'}
            </div>
          </button>

          <button
            onClick={handleReturnToBottom}
            className="px-6 py-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl"
          >
            <div className="text-lg font-bold mb-1">
              {t.simulator?.returnToBottom || 'Bottom of Deck'}
            </div>
            <div className="text-sm opacity-90">
              {t.simulator?.returnToBottomDesc || 'Last card to draw'}
            </div>
          </button>

          <button
            onClick={handleReturnToRandom}
            className="px-6 py-4 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl"
          >
            <div className="text-lg font-bold mb-1">
              {t.simulator?.returnToRandom || 'Random Position'}
            </div>
            <div className="text-sm opacity-90">
              {t.simulator?.returnToRandomDesc || 'Shuffle into deck'}
            </div>
          </button>
        </div>

        <div className="mt-6 flex justify-center">
          <button
            onClick={onCancel}
            className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
          >
            {t.simulator?.cancel || 'Cancel'}
          </button>
        </div>
      </div>
    </div>
  );
}

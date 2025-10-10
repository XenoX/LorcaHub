import type { Card } from '../../types/card.types';
import { useLanguage } from '../../i18n/LanguageContext';

interface CardModalProps {
  card: Card | null;
  onClose: () => void;
  onAddCard?: () => void;
}

export function CardModal({ card, onClose, onAddCard }: CardModalProps) {
  const { t } = useLanguage();

  if (!card) return null;

  const translation = card.translations[0];
  const cardName = translation?.name ?? 'Unknown Card';
  const imageUrl = translation?.imageUrl || card.imageUrl;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="relative max-w-4xl w-full max-h-[90vh] flex items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Image */}
        <img
          src={imageUrl}
          alt={cardName}
          className="max-w-full max-h-[85vh] rounded-lg shadow-2xl"
        />

        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-10 h-10 bg-gray-900/80 hover:bg-gray-800 text-white rounded-full flex items-center justify-center text-2xl transition shadow-lg"
          aria-label={t.common.close}
        >
          ×
        </button>

        {/* Add to deck button (if callback provided) */}
        {onAddCard && (
          <button
            onClick={() => {
              onAddCard();
              onClose();
            }}
            className="absolute bottom-4 right-4 px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold transition shadow-lg flex items-center gap-2"
          >
            <span className="text-xl">+</span>
            {t.decks.addCard}
          </button>
        )}
      </div>
    </div>
  );
}

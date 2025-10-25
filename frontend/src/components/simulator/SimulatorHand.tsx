import { useDraggable } from '@dnd-kit/core';
import type { CardInGame } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';

interface SimulatorHandProps {
  hand: CardInGame[];
  onCardClick?: (card: CardInGame) => void;
}

function DraggableHandCard({ card, onCardClick }: { card: CardInGame; onCardClick?: (card: CardInGame) => void }) {
  const { language } = useLanguage();
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `hand-${card.instanceId}`,
    data: { card, source: 'hand' },
  });

  const translation = card.card.translations.find((t) => t.language === language);
  const cardName = translation?.fullName || card.card.translations[0]?.fullName;

  const handleClick = (e: React.MouseEvent) => {
    // Only trigger click handler if not dragging
    if (onCardClick && !isDragging) {
      e.stopPropagation();
      onCardClick(card);
    }
  };

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={handleClick}
      className={`transition-all cursor-pointer ${
        isDragging ? 'opacity-30 scale-95' : 'hover:scale-105 hover:-translate-y-2'
      }`}
      title={cardName}
    >
      <img
        src={card.card.imageUrl}
        alt={cardName}
        className="w-28 sm:w-32 md:w-40 h-auto rounded-lg shadow-lg"
      />
    </div>
  );
}

export function SimulatorHand({ hand, onCardClick }: SimulatorHandProps) {
  const { t } = useLanguage();

  if (hand.length === 0) {
    return (
      <div className="bg-gray-800 rounded-xl p-8 border border-gray-700">
        <p className="text-center text-gray-400">{t.simulator?.emptyHand || 'Your hand is empty'}</p>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-white">
          {t.simulator?.hand || 'Hand'} ({hand.length})
        </h3>
        <p className="text-sm text-gray-400">
          {t.simulator?.dragOrTap || 'Drag or tap cards to play, ink, or discard'}
        </p>
      </div>

      <div className="flex flex-wrap gap-4 justify-center">
        {hand.map((cardInstance) => (
          <DraggableHandCard key={cardInstance.instanceId} card={cardInstance} onCardClick={onCardClick} />
        ))}
      </div>
    </div>
  );
}

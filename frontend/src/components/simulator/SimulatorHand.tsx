import { useDraggable, useDroppable } from '@dnd-kit/core';
import type { CardInGame } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';

interface SimulatorHandProps {
  hand: CardInGame[];
  onCardClick?: (card: CardInGame) => void;
  isMobile?: boolean;
}

function DraggableHandCard({ card, onCardClick, isMobile }: { card: CardInGame; onCardClick?: (card: CardInGame) => void; isMobile?: boolean }) {
  const { language } = useLanguage();
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `hand-${card.instanceId}`,
    data: { card, source: 'hand' },
    disabled: isMobile, // Disable drag on mobile
  });

  const translation = card.card.translations.find((t) => t.language === language);
  const cardName = translation?.fullName || card.card.translations[0]?.fullName;

  const handleClick = (e: React.MouseEvent) => {
    // On mobile: always trigger click
    // On desktop: only trigger if not dragging
    if (isMobile) {
      if (onCardClick) {
        e.stopPropagation();
        onCardClick(card);
      }
    } else {
      if (onCardClick && !isDragging) {
        e.stopPropagation();
        onCardClick(card);
      }
    }
  };

  return (
    <div
      ref={setNodeRef}
      {...(isMobile ? {} : listeners)}
      {...(isMobile ? {} : attributes)}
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

export function SimulatorHand({ hand, onCardClick, isMobile }: SimulatorHandProps) {
  const { t } = useLanguage();
  const { setNodeRef: setHandRef, isOver: isHandOver } = useDroppable({ id: 'hand' });

  if (hand.length === 0) {
    return (
      <div
        ref={setHandRef}
        className={`bg-gray-800 rounded-xl p-8 border-2 transition-all ${
          isHandOver && !isMobile ? 'border-green-400 bg-green-400/10' : 'border-gray-700'
        }`}
      >
        <p className="text-center text-gray-400">{t.simulator?.emptyHand || 'Your hand is empty'}</p>
      </div>
    );
  }

  return (
    <div
      ref={setHandRef}
      className={`bg-gray-800 rounded-xl p-6 border-2 transition-all ${
        isHandOver && !isMobile ? 'border-green-400 bg-green-400/10' : 'border-gray-700'
      }`}
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-white">
          {t.simulator?.hand || 'Hand'} ({hand.length})
        </h3>
        <p className="text-sm text-gray-400">
          {isMobile ? (t.simulator?.tapToPlay || 'Click on a card to play, ink, or discard') : (t.simulator?.dragToPlay || 'Drag a card to play, ink, or discard')}
        </p>
      </div>

      <div className="flex flex-wrap gap-4 justify-center">
        {hand.map((cardInstance) => (
          <DraggableHandCard key={cardInstance.instanceId} card={cardInstance} onCardClick={onCardClick} isMobile={isMobile} />
        ))}
      </div>
    </div>
  );
}

import { useDraggable, useDroppable } from '@dnd-kit/core';
import { useState } from 'react';
import { Search } from 'lucide-react';
import type { CardInGame } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';

interface SimulatorHandProps {
  hand: CardInGame[];
  onCardClick?: (card: CardInGame) => void;
  isMobile?: boolean;
}

// Full screen card preview modal
function CardPreviewModal({ card, onClose }: { card: CardInGame; onClose: () => void }) {
  const { language } = useLanguage();
  const translation = card.card.translations.find((t) => t.language === language);
  const cardName = translation?.fullName || card.card.translations[0]?.fullName;
  const imageUrl = translation?.imageUrl || card.card.imageUrl;

  return (
    <div
      className="fixed inset-0 bg-black/90 flex items-center justify-center z-[100] p-4"
      onClick={onClose}
    >
      <img
        src={imageUrl}
        alt={cardName}
        className="max-h-[90vh] max-w-[90vw] object-contain rounded-xl shadow-2xl"
      />
    </div>
  );
}

function DraggableHandCard({ card, onCardClick, onViewCard, isMobile }: { card: CardInGame; onCardClick?: (card: CardInGame) => void; onViewCard: (card: CardInGame) => void; isMobile?: boolean }) {
  const { language } = useLanguage();
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `hand-${card.instanceId}`,
    data: { card, source: 'hand' },
    disabled: isMobile, // Disable drag on mobile
  });

  const translation = card.card.translations.find((t) => t.language === language);
  const cardName = translation?.fullName || card.card.translations[0]?.fullName;
  const imageUrl = translation?.imageUrl || card.card.imageUrl;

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

  const handleZoomClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onViewCard(card);
  };

  const handleZoomPointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      ref={setNodeRef}
      {...(isMobile ? {} : listeners)}
      {...(isMobile ? {} : attributes)}
      onClick={handleClick}
      className={`relative transition-all cursor-pointer group ${
        isDragging ? 'opacity-30 scale-95' : 'hover:scale-105 hover:-translate-y-2'
      }`}
      title={cardName}
    >
      <img
        src={imageUrl}
        alt={cardName}
        className="w-28 sm:w-32 md:w-40 h-auto rounded-lg shadow-lg"
      />
      {/* Zoom icon */}
      <button
        onClick={handleZoomClick}
        onPointerDown={handleZoomPointerDown}
        className="absolute bottom-1 right-1 p-1.5 bg-black/70 rounded-full lg:opacity-0 lg:group-hover:opacity-100 transition-opacity hover:bg-black/90"
        title="View card"
      >
        <Search size={14} className="text-white" />
      </button>
    </div>
  );
}

export function SimulatorHand({ hand, onCardClick, isMobile }: SimulatorHandProps) {
  const { t } = useLanguage();
  const { setNodeRef: setHandRef, isOver: isHandOver } = useDroppable({ id: 'hand' });
  const [previewCard, setPreviewCard] = useState<CardInGame | null>(null);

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
    <>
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
            <DraggableHandCard
              key={cardInstance.instanceId}
              card={cardInstance}
              onCardClick={onCardClick}
              onViewCard={setPreviewCard}
              isMobile={isMobile}
            />
          ))}
        </div>
      </div>

      {/* Card preview modal */}
      {previewCard && (
        <CardPreviewModal card={previewCard} onClose={() => setPreviewCard(null)} />
      )}
    </>
  );
}

import { useDroppable, useDraggable } from '@dnd-kit/core';
import type { CardInGame } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';

interface SimulatorBoardProps {
  board: CardInGame[];
}

function DraggableBoardCard({ card }: { card: CardInGame }) {
  const { language } = useLanguage();
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `board-${card.instanceId}`,
    data: { card, source: 'board' },
  });

  const translation = card.card.translations.find((t) => t.language === language);
  const cardName = translation?.fullName || card.card.translations[0]?.fullName;

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`transition-all cursor-move ${
        isDragging ? 'opacity-50 scale-95' : 'hover:scale-105'
      }`}
    >
      <img
        src={card.card.imageUrl}
        alt={cardName}
        className="w-32 h-auto rounded-lg shadow-lg"
      />
    </div>
  );
}

export function SimulatorBoard({ board }: SimulatorBoardProps) {
  const { t } = useLanguage();
  const { setNodeRef, isOver } = useDroppable({
    id: 'board',
  });

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <h3 className="text-lg font-bold text-white mb-4">
        {t.simulator?.board || 'Board'} ({board.length})
      </h3>

      <div
        ref={setNodeRef}
        className={`min-h-[300px] rounded-lg border-2 border-dashed p-4 transition-all ${
          isOver
            ? 'border-green-400 bg-green-400/10'
            : 'border-gray-600 bg-gray-900/50'
        }`}
      >
        {board.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-400 text-center">
            <div>
              <p className="text-lg mb-2">
                {t.simulator?.emptyBoard || 'No cards on board'}
              </p>
              <p className="text-sm">
                {t.simulator?.dropCardHere || 'Drop a card here to play it'}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-4">
            {board.map((card) => (
              <DraggableBoardCard key={card.instanceId} card={card} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

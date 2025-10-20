import { useDroppable } from '@dnd-kit/core';
import { useLanguage } from '@/i18n/LanguageContext';

interface SimulatorDeckPileProps {
  deckCount: number;
}

export function SimulatorDeckPile({ deckCount }: SimulatorDeckPileProps) {
  const { t } = useLanguage();

  const { setNodeRef: setTopRef, isOver: isOverTop } = useDroppable({ id: 'deck_top' });
  const { setNodeRef: setMiddleRef, isOver: isOverMiddle } = useDroppable({ id: 'deck_middle' });
  const { setNodeRef: setBottomRef, isOver: isOverBottom } = useDroppable({ id: 'deck_bottom' });

  return (
    <div className="bg-gray-800 rounded-xl border border-gray-700 p-4">
      <h3 className="text-sm font-semibold text-white mb-3 text-center">
        {t.simulator?.deck || 'Deck'} ({deckCount})
      </h3>

      <div className="relative w-32 h-44 mx-auto">
        {/* Top drop zone */}
        <div
          ref={setTopRef}
          className={`absolute top-0 left-0 right-0 h-12 border-2 border-dashed rounded-t-lg transition-colors ${
            isOverTop ? 'border-blue-400 bg-blue-400/20' : 'border-transparent'
          }`}
        >
          {isOverTop && (
            <div className="text-xs text-blue-400 text-center mt-1">
              {t.simulator?.deckTop || 'Top'}
            </div>
          )}
        </div>

        {/* Middle (card visual) */}
        <div
          ref={setMiddleRef}
          className={`absolute top-12 left-0 right-0 bottom-12 flex items-center justify-center bg-gradient-to-br from-purple-900 to-blue-900 rounded-lg border-2 transition-colors ${
            isOverMiddle
              ? 'border-green-400 shadow-lg shadow-green-400/50'
              : 'border-gray-600'
          }`}
        >
          {deckCount > 0 ? (
            <div className="text-4xl font-bold text-white opacity-80">{deckCount}</div>
          ) : (
            <div className="text-xs text-gray-400">{t.simulator?.emptyDeck || 'Empty'}</div>
          )}
          {isOverMiddle && (
            <div className="absolute bottom-1 text-xs text-green-400">
              {t.simulator?.deckRandom || 'Random'}
            </div>
          )}
        </div>

        {/* Bottom drop zone */}
        <div
          ref={setBottomRef}
          className={`absolute bottom-0 left-0 right-0 h-12 border-2 border-dashed rounded-b-lg transition-colors ${
            isOverBottom ? 'border-orange-400 bg-orange-400/20' : 'border-transparent'
          }`}
        >
          {isOverBottom && (
            <div className="text-xs text-orange-400 text-center mt-9">
              {t.simulator?.deckBottom || 'Bottom'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import type { CardInGame } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';

interface SimulatorInkZoneProps {
  inkZone: CardInGame[];
}

export function SimulatorInkZone({ inkZone }: SimulatorInkZoneProps) {
  const { t, language } = useLanguage();
  const [showAll, setShowAll] = useState(false);
  const { setNodeRef, isOver } = useDroppable({
    id: 'inkZone',
  });

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-white">
          {t.simulator?.inkZone || 'Ink Zone'}
        </h3>
        {inkZone.length > 0 && (
          <button
            onClick={() => setShowAll(!showAll)}
            className="text-sm text-purple-400 hover:text-purple-300 transition-colors"
          >
            {showAll
              ? t.simulator?.hide || 'Hide'
              : t.simulator?.viewInkedCards || 'View all'}
          </button>
        )}
      </div>

      <div
        ref={setNodeRef}
        className={`min-h-[120px] rounded-lg border-2 border-dashed p-4 transition-all ${
          isOver
            ? 'border-blue-400 bg-blue-400/10'
            : 'border-gray-600 bg-gray-900/50'
        }`}
      >
        {inkZone.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-400 text-center">
            <div>
              <p className="text-lg">⚡ 0</p>
              <p className="text-sm mt-2">
                {t.simulator?.dropToInk || 'Drop a card here to ink it'}
              </p>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-center mb-4">
              <div className="text-4xl font-bold text-purple-400">
                ⚡ {inkZone.length}
              </div>
            </div>

            {showAll && (
              <div className="grid grid-cols-4 gap-2 max-h-64 overflow-y-auto">
                {inkZone.map((cardInstance) => {
                  const translation = cardInstance.card.translations.find(
                    (t) => t.language === language
                  );
                  const cardName =
                    translation?.fullName ||
                    cardInstance.card.translations[0]?.fullName;

                  return (
                    <div
                      key={cardInstance.instanceId}
                      className="relative group"
                      title={cardName}
                    >
                      <img
                        src={cardInstance.card.imageUrl}
                        alt={cardName}
                        className="w-full h-auto rounded opacity-70 group-hover:opacity-100 transition-opacity"
                      />
                    </div>
                  );
                })}
              </div>
            )}

            {!showAll && inkZone.length > 0 && (
              <div className="flex justify-center -space-x-8">
                {inkZone.slice(0, 5).map((cardInstance, index) => (
                  <img
                    key={cardInstance.instanceId}
                    src={cardInstance.card.imageUrl}
                    alt="Inked card"
                    className="w-16 h-auto rounded shadow-lg opacity-60"
                    style={{ zIndex: index }}
                  />
                ))}
                {inkZone.length > 5 && (
                  <div className="w-16 h-24 rounded bg-gray-700/80 flex items-center justify-center text-white font-bold">
                    +{inkZone.length - 5}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

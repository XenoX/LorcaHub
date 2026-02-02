import { useState, useRef } from 'react';
import type { CardInGame } from '../../types/duel.types';
import { Tag, Minus, Plus, X } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { DuelCardReference } from './DuelCardReference';
interface DuelMarkerModalProps {
  card: CardInGame;
  cardCount?: number;
  editMode?: boolean;
  initialDamageValue?: number;
  onAddMarker: (type: 'damage' | 'color', value: number | string) => void;
  onClose: () => void;
}

const COLORS = [
  { name: 'Red', value: '#ef4444' },
  { name: 'Blue', value: '#3b82f6' },
  { name: 'Green', value: '#22c55e' },
  { name: 'Yellow', value: '#eab308' },
  { name: 'Purple', value: '#a855f7' },
  { name: 'Orange', value: '#f97316' },
  { name: 'Pink', value: '#ec4899' },
  { name: 'White', value: '#ffffff' },
];

export function DuelMarkerModal({ card, cardCount = 1, editMode = false, initialDamageValue, onAddMarker, onClose }: DuelMarkerModalProps) {
  const { t } = useLanguage();
  const [tab, setTab] = useState<'damage' | 'color'>('damage');
  const [damageValue, setDamageValue] = useState(initialDamageValue ?? 1);

  // Track last touch to prevent double-fire from touch + synthetic click
  const lastTouchTimeRef = useRef(0);

  const handleAddDamage = () => {
    if (damageValue >= 0 && (!editMode || damageValue !== initialDamageValue)) {
      onAddMarker('damage', damageValue);
    }
  };

  const handleAddColor = (color: string) => {
    onAddMarker('color', color);
  };

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-gray-800 rounded-xl p-6 max-w-sm w-full border border-gray-700"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Tag className="w-5 h-5 text-purple-400" />
            {editMode ? t.duel.marker.editTitle : t.duel.marker.title}
          </h3>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="text-center mb-4">
          {cardCount > 1 ? (
            <p className="text-gray-400 text-sm">
              {t.duel.marker.addingToMultiple.replace('{{count}}', String(cardCount))}
            </p>
          ) : (
            <p className="text-gray-400 text-sm">
              {(editMode ? t.duel.marker.editingOn : t.duel.marker.addingTo).split('{{card}}')[0]}
              <DuelCardReference
                cardId={card.cardId}
                fallbackName={card.card.fullName || card.card.name}
                imageUrl={card.card.imageUrl}
                imageUrls={card.card.imageUrls}
              />
              {(editMode ? t.duel.marker.editingOn : t.duel.marker.addingTo).split('{{card}}')[1] || ''}
            </p>
          )}
        </div>

        {/* Tabs - hide in edit mode (only damage editing supported) */}
        {!editMode && (
          <div className="flex border-b border-gray-700 mb-4">
            <button
              onClick={() => setTab('damage')}
              className={`flex-1 py-2 text-center font-medium transition-colors ${
                tab === 'damage'
                  ? 'text-red-400 border-b-2 border-red-400'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {t.duel.marker.damage}
            </button>
            <button
              onClick={() => setTab('color')}
              className={`flex-1 py-2 text-center font-medium transition-colors ${
                tab === 'color'
                  ? 'text-purple-400 border-b-2 border-purple-400'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {t.duel.marker.color}
            </button>
          </div>
        )}

        {/* Damage tab */}
        {(tab === 'damage' || editMode) && (
          <div className="space-y-4">
            <div className="flex items-center justify-center gap-4">
              <button
                onClick={() => {
                  if (Date.now() - lastTouchTimeRef.current < 500) return;
                  setDamageValue(Math.max(editMode ? 0 : 1, damageValue - 1));
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  lastTouchTimeRef.current = Date.now();
                  setDamageValue(Math.max(editMode ? 0 : 1, damageValue - 1));
                }}
                className="w-10 h-10 bg-gray-700 rounded-lg hover:bg-gray-600 flex items-center justify-center"
              >
                <Minus className="w-5 h-5 text-white" />
              </button>
              <div className="w-20 text-center">
                <span className="text-4xl font-bold text-red-400">{damageValue}</span>
              </div>
              <button
                onClick={() => {
                  if (Date.now() - lastTouchTimeRef.current < 500) return;
                  setDamageValue(damageValue + 1);
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  lastTouchTimeRef.current = Date.now();
                  setDamageValue(damageValue + 1);
                }}
                className="w-10 h-10 bg-gray-700 rounded-lg hover:bg-gray-600 flex items-center justify-center"
              >
                <Plus className="w-5 h-5 text-white" />
              </button>
            </div>

            {/* Quick select */}
            <div className="flex gap-2 justify-center">
              {(editMode ? [0, 1, 2, 3, 5, 10] : [1, 2, 3, 5, 10]).map((value) => (
                <button
                  key={value}
                  onClick={() => setDamageValue(value)}
                  className={`w-10 h-10 rounded-lg font-medium transition-colors ${
                    damageValue === value
                      ? 'bg-red-600 text-white'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  {value}
                </button>
              ))}
            </div>

            <button
              onClick={handleAddDamage}
              disabled={editMode && damageValue === initialDamageValue}
              className="w-full py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {editMode
                ? t.duel.marker.setDamage.replace('{{value}}', String(damageValue))
                : t.duel.marker.addDamage.replace('{{value}}', String(damageValue))}
            </button>
          </div>
        )}

        {/* Color tab - hide in edit mode */}
        {tab === 'color' && !editMode && (
          <div className="grid grid-cols-4 gap-3">
            {COLORS.map((color) => (
              <button
                key={color.value}
                onClick={() => handleAddColor(color.value)}
                className="aspect-square rounded-lg border-2 border-gray-600 hover:border-white transition-colors flex items-center justify-center"
                style={{ backgroundColor: color.value }}
                title={color.name}
              >
                {color.value === '#ffffff' && (
                  <span className="text-gray-500 text-xs">W</span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

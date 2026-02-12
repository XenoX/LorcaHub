import { useState } from 'react';
import type { CardInGame, CardMarker } from '@/types/simulator.types';
import { useLanguage } from '@/i18n/LanguageContext';

interface SimulatorMarkerModalProps {
  isOpen: boolean;
  card: CardInGame | null;
  onAddMarker: (card: CardInGame, marker: Omit<CardMarker, 'id'>) => void;
  onRemoveMarker: (card: CardInGame, markerId: string) => void;
  onModifyDamage: (card: CardInGame, value: number) => void;
  onClose: () => void;
}

export function SimulatorMarkerModal({
  isOpen,
  card,
  onAddMarker,
  onRemoveMarker,
  onModifyDamage,
  onClose,
}: SimulatorMarkerModalProps) {
  const { t, language } = useLanguage();
  const [damageInput, setDamageInput] = useState('1');
  const [colorValue, setColorValue] = useState('#FF6B6B');

  if (!isOpen || !card) return null;

  const translation = card.card.translations.find((t) => t.language === language);
  const cardName = translation?.fullName || card.card.translations[0]?.fullName;
  const imageUrl = translation?.imageUrl || card.card.imageUrl;

  const existingMarkers = card.markers || [];
  const currentDamage = existingMarkers
    .filter((m) => m.type === 'damage')
    .reduce((sum, m) => sum + (typeof m.value === 'number' ? m.value : 0), 0);

  const handleAddDamage = () => {
    const value = parseInt(damageInput) || 1;
    onModifyDamage(card, value);
  };

  const handleRemoveDamage = () => {
    const value = parseInt(damageInput) || 1;
    onModifyDamage(card, -value);
  };

  const handleAddColorMarker = () => {
    onAddMarker(card, { type: 'color', value: colorValue });
  };

  const colorPresets = ['#FF6B6B', '#4ECDC4', '#FFE66D', '#A855F7', '#3B82F6', '#10B981', '#6B7280', '#EF4444'];

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-gray-800 rounded-xl max-w-md w-full shadow-2xl border border-gray-700" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="p-4 border-b border-gray-700 flex items-center gap-3">
          <img src={imageUrl} alt={cardName} className="w-14 h-auto rounded-lg shadow" />
          <div>
            <h3 className="text-white font-bold">{t.simulator?.addMarker || 'Add Marker'}</h3>
            <p className="text-sm text-gray-400">{cardName}</p>
          </div>
          <button onClick={onClose} className="ml-auto p-1 text-gray-400 hover:text-white">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* Damage section */}
          <div className="bg-gray-700/50 rounded-lg p-3">
            <h4 className="text-sm font-semibold text-red-400 mb-2">
              {t.simulator?.damage || 'Damage'}: {currentDamage}
            </h4>
            <div className="flex items-center gap-2">
              <button
                onClick={handleRemoveDamage}
                disabled={currentDamage <= 0}
                className="px-3 py-1.5 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white text-sm rounded-lg transition-colors"
              >
                -{damageInput}
              </button>
              <input
                type="number"
                value={damageInput}
                onChange={(e) => setDamageInput(e.target.value)}
                min="1"
                className="w-16 bg-gray-900 border border-gray-600 rounded-lg px-2 py-1.5 text-white text-sm text-center focus:outline-none focus:border-purple-500"
              />
              <button
                onClick={handleAddDamage}
                className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-sm rounded-lg transition-colors"
              >
                +{damageInput}
              </button>
            </div>
          </div>

          {/* Color markers */}
          <div className="bg-gray-700/50 rounded-lg p-3">
            <h4 className="text-sm font-semibold text-purple-400 mb-2">
              {t.simulator?.markerColor || 'Color Marker'}
            </h4>
            <div className="flex flex-wrap gap-2 mb-2">
              {colorPresets.map((color) => (
                <button
                  key={color}
                  onClick={() => setColorValue(color)}
                  className={`w-7 h-7 rounded-full border-2 transition-all ${
                    colorValue === color ? 'border-white scale-110' : 'border-gray-600'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
            <button
              onClick={handleAddColorMarker}
              className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-lg transition-colors"
            >
              {t.simulator?.addMarker || 'Add Marker'}
            </button>
          </div>

          {/* Existing markers */}
          {existingMarkers.length > 0 && (
            <div className="bg-gray-700/50 rounded-lg p-3">
              <h4 className="text-sm font-semibold text-gray-300 mb-2">
                Markers ({existingMarkers.length})
              </h4>
              <div className="space-y-1">
                {existingMarkers.map((marker) => (
                  <div
                    key={marker.id}
                    className="flex items-center justify-between bg-gray-800 rounded px-2 py-1"
                  >
                    <div className="flex items-center gap-2">
                      {marker.type === 'color' && (
                        <div
                          className="w-4 h-4 rounded-full border border-white/30"
                          style={{ backgroundColor: marker.value as string }}
                        />
                      )}
                      {marker.type === 'damage' && (
                        <span className="text-red-400 text-sm font-bold">{marker.value}</span>
                      )}
                      <span className="text-xs text-gray-400 capitalize">{marker.type}</span>
                    </div>
                    <button
                      onClick={() => onRemoveMarker(card, marker.id)}
                      className="text-xs text-red-400 hover:text-red-300"
                    >
                      {t.simulator?.removeMarker || 'Remove'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

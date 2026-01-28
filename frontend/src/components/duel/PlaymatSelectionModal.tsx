import { X, Shuffle, ImageOff } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  PlaymatSelection,
  PLAYMATS,
  getPlaymatUrl,
} from '../../types/playmat.types';

interface PlaymatSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  selection: PlaymatSelection;
  onSelect: (selection: PlaymatSelection) => void;
}

export function PlaymatSelectionModal({
  isOpen,
  onClose,
  selection,
  onSelect,
}: PlaymatSelectionModalProps) {
  const { t } = useLanguage();

  if (!isOpen) return null;

  const optionsTranslations = t.duel.options as Record<string, string> | undefined;

  const isDefaultSelected = selection.type === 'default';
  const isRandomSelected = selection.type === 'random';
  const selectedPlaymatId = selection.type === 'playmat' ? selection.id : null;

  const handleSelect = (newSelection: PlaymatSelection) => {
    onSelect(newSelection);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-gray-900 rounded-xl border border-gray-700 shadow-2xl max-w-4xl w-full max-h-[85vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <h2 className="text-lg font-semibold text-white">
            {optionsTranslations?.playmatGallery || 'Playmat Gallery'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {/* Special options */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            {/* Default option */}
            <button
              onClick={() => handleSelect({ type: 'default' })}
              className={`flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${
                isDefaultSelected
                  ? 'border-purple-500 bg-purple-900/30'
                  : 'border-gray-700 bg-gray-800/50 hover:border-gray-600 hover:bg-gray-800'
              }`}
            >
              <div className="w-16 h-16 rounded-lg bg-gray-700 flex items-center justify-center flex-shrink-0">
                <ImageOff className="w-8 h-8 text-gray-400" />
              </div>
              <div className="text-left">
                <div className="text-white font-medium">
                  {optionsTranslations?.playmatDefault || 'Default'}
                </div>
                <div className="text-gray-400 text-sm">
                  {optionsTranslations?.playmatDefaultDesc || 'Team logo with LorcaHub pattern'}
                </div>
              </div>
            </button>

            {/* Random option */}
            <button
              onClick={() => handleSelect({ type: 'random' })}
              className={`flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${
                isRandomSelected
                  ? 'border-purple-500 bg-purple-900/30'
                  : 'border-gray-700 bg-gray-800/50 hover:border-gray-600 hover:bg-gray-800'
              }`}
            >
              <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center flex-shrink-0">
                <Shuffle className="w-8 h-8 text-white" />
              </div>
              <div className="text-left">
                <div className="text-white font-medium">
                  {optionsTranslations?.playmatRandom || 'Random'}
                </div>
                <div className="text-gray-400 text-sm">
                  {optionsTranslations?.playmatRandomDesc || 'Different playmat each game'}
                </div>
              </div>
            </button>
          </div>

          {/* Playmat gallery */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {PLAYMATS.map((playmat) => {
              const isSelected = selectedPlaymatId === playmat.id;
              return (
                <button
                  key={playmat.id}
                  onClick={() => handleSelect({ type: 'playmat', id: playmat.id })}
                  className={`relative aspect-video rounded-lg overflow-hidden border-2 transition-all group ${
                    isSelected
                      ? 'border-purple-500 ring-2 ring-purple-500/50'
                      : 'border-gray-700 hover:border-gray-500'
                  }`}
                >
                  <img
                    src={getPlaymatUrl(playmat)}
                    alt={playmat.name}
                    className="w-full h-full object-cover transition-transform group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-2">
                    <span className="text-white text-xs font-medium drop-shadow-lg">
                      {playmat.name}
                    </span>
                  </div>
                  {isSelected && (
                    <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-purple-500 flex items-center justify-center">
                      <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-700 flex justify-between items-center">
          <div className="text-gray-400 text-sm">
            {PLAYMATS.length} playmats
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
          >
            {t.duel.shortcuts.close}
          </button>
        </div>
      </div>
    </div>
  );
}

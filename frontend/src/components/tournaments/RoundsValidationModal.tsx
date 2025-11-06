import { AlertTriangle, X } from 'lucide-react';

interface RoundsValidationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStartAnyway: () => void;
  onStartWithRecommended: () => void;
  currentRounds: number | null;
  recommendedRounds: number;
  playerCount: number;
}

export function RoundsValidationModal({
  isOpen,
  onClose,
  onStartAnyway,
  onStartWithRecommended,
  currentRounds,
  recommendedRounds,
  playerCount,
}: RoundsValidationModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-xl max-w-md w-full border border-gray-700 shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-yellow-900/30 border border-yellow-600/50 rounded-lg">
              <AlertTriangle className="text-yellow-400" size={24} />
            </div>
            <h2 className="text-xl font-bold text-white">
              Nombre de rondes non optimal
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <div className="bg-yellow-900/20 border border-yellow-700/50 rounded-lg p-4">
            <p className="text-yellow-200 text-sm leading-relaxed">
              Le nombre de rondes configuré ne correspond pas au nombre recommandé pour le système suisse avec <span className="font-semibold">{playerCount} joueur{playerCount > 1 ? 's' : ''}</span>.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-gray-900/50 border border-gray-700 rounded-lg p-4">
              <p className="text-xs text-gray-400 mb-1">Rondes configurées</p>
              <p className="text-2xl font-bold text-white">
                {currentRounds || <span className="text-gray-500">Auto</span>}
              </p>
            </div>
            <div className="bg-green-900/20 border border-green-700/50 rounded-lg p-4">
              <p className="text-xs text-green-400 mb-1">Rondes recommandées</p>
              <p className="text-2xl font-bold text-green-300">
                {recommendedRounds}
              </p>
            </div>
          </div>

          <div className="bg-blue-900/20 border border-blue-700/50 rounded-lg p-3">
            <p className="text-xs text-blue-200">
              💡 Le nombre de rondes recommandé assure une meilleure équité et permet de déterminer un classement plus précis selon le système suisse.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="p-6 border-t border-gray-700 space-y-3">
          <button
            onClick={onStartWithRecommended}
            className="w-full px-4 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold transition"
          >
            Démarrer avec {recommendedRounds} ronde{recommendedRounds > 1 ? 's' : ''} (recommandé)
          </button>
          <button
            onClick={onStartAnyway}
            className="w-full px-4 py-3 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg font-semibold transition"
          >
            Démarrer quand même avec {currentRounds || 'auto'} ronde{(currentRounds || 0) > 1 ? 's' : ''}
          </button>
          <button
            onClick={onClose}
            className="w-full px-4 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition"
          >
            Annuler
          </button>
        </div>
      </div>
    </div>
  );
}

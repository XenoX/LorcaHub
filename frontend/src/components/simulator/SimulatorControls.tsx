import { useLanguage } from '@/i18n/LanguageContext';

interface SimulatorControlsProps {
  canDraw: boolean;
  onDraw: () => void;
  onShuffle: () => void;
  onNextTurn: () => void;
}

export function SimulatorControls({ canDraw, onDraw, onShuffle, onNextTurn }: SimulatorControlsProps) {
  const { t } = useLanguage();

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <div className="flex flex-wrap gap-4">
        <button
          onClick={onDraw}
          disabled={!canDraw}
          className={`px-6 py-3 rounded-lg font-semibold transition-all ${
            canDraw
              ? 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg hover:shadow-xl'
              : 'bg-gray-700 text-gray-500 cursor-not-allowed'
          }`}
        >
          {t.simulator?.draw || 'Draw'}
        </button>

        <button
          onClick={onShuffle}
          className="px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl"
        >
          {t.simulator?.shuffle || 'Shuffle Deck'}
        </button>

        <button
          onClick={onNextTurn}
          className="px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl"
        >
          {t.simulator?.nextTurn || 'Next Turn'}
        </button>
      </div>
    </div>
  );
}

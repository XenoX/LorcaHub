import { useLanguage } from '@/i18n/LanguageContext';
import loreIcon from '@/assets/icons/lore.png';

interface SimulatorHeaderProps {
  deckName: string;
  turnCounter: number;
  loreCounter: number;
  onLoreIncrement: () => void;
  onLoreDecrement: () => void;
  onReset: () => void;
  onBack?: () => void;
}

export function SimulatorHeader({ deckName, turnCounter, loreCounter, onLoreIncrement, onLoreDecrement, onReset, onBack }: SimulatorHeaderProps) {
  const { t } = useLanguage();

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {onBack && (
            <button
              onClick={onBack}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors flex items-center gap-2"
              title={t.simulator?.backToDeck || 'Back to deck'}
            >
              <span>←</span>
              <span>{t.simulator?.back || 'Back'}</span>
            </button>
          )}
          <div className="flex items-center gap-3">
            <div>
              <h1 className="text-2xl font-bold text-white">{deckName}</h1>
              <p className="text-gray-400 text-sm">
                {t.simulator?.gameSimulator || 'Game Simulator'}
              </p>
            </div>
            <button
              onClick={onReset}
              className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-gray-300 text-sm rounded transition-colors"
            >
              {t.simulator?.newSimulation || 'Nouvelle simulation'}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="text-center">
            <div className="text-sm text-gray-400 mb-1">
              {t.simulator?.turn || 'Turn'}
            </div>
            <div className="text-3xl font-bold text-white bg-gradient-to-r from-purple-500 to-pink-500 bg-clip-text text-transparent">
              {turnCounter}
            </div>
          </div>

          {/* Lore Counter */}
          <div className="flex items-center gap-2">
            <button
              onClick={onLoreDecrement}
              className="w-8 h-8 bg-gray-700 hover:bg-gray-600 text-white font-bold rounded transition-colors flex items-center justify-center"
              title="Decrement lore (-)"
            >
              <span className="text-lg">−</span>
            </button>
            <div className="relative w-20 h-20 flex items-center justify-center">
              <img src={loreIcon} alt="Lore" className="w-full h-full object-contain" />
              <div className="absolute inset-0 flex items-center justify-center text-2xl font-bold text-black pt-2" style={{ textShadow: '0 0 4px rgba(255,255,255,0.9), 0 0 8px rgba(255,255,255,0.7), 1px 1px 2px rgba(255,255,255,0.8), -1px -1px 2px rgba(255,255,255,0.8)' }}>
                {loreCounter}
              </div>
            </div>
            <button
              onClick={onLoreIncrement}
              className="w-8 h-8 bg-gray-700 hover:bg-gray-600 text-white font-bold rounded transition-colors flex items-center justify-center"
              title="Increment lore (+)"
            >
              <span className="text-lg">+</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

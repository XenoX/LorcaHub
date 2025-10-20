import { useLanguage } from '@/i18n/LanguageContext';

interface SimulatorHeaderProps {
  deckName: string;
  turnCounter: number;
  onReset: () => void;
  onBack?: () => void;
}

export function SimulatorHeader({ deckName, turnCounter, onReset, onBack }: SimulatorHeaderProps) {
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
          <div>
            <h1 className="text-2xl font-bold text-white">{deckName}</h1>
            <p className="text-gray-400 text-sm">
              {t.simulator?.gameSimulator || 'Game Simulator'}
            </p>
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

          <button
            onClick={onReset}
            className="px-6 py-3 bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-700 hover:to-pink-700 text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl"
          >
            {t.simulator?.reset || 'Reset Game'}
          </button>
        </div>
      </div>
    </div>
  );
}

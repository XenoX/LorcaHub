import { useState } from 'react';
import { BarChart3, Droplet, Home, Menu, Minus, Plus, RotateCcw, Settings, SkipForward } from 'lucide-react';
import { CardStackIcon } from '../cards/CardStackIcon';
import { useLanguage } from '@/i18n/LanguageContext';
import type { GameAction } from '@/types/simulator.types';
import loreIcon from '@/assets/icons/lore.png';
import { SimulatorHistoryList } from './SimulatorHistoryList';
import { SimulatorSheet } from './SimulatorSheet';

interface SimulatorMobileTopBarProps {
  deckName: string;
  turnCounter: number;
  lore: number;
  handCount: number;
  deckCount: number;
  inkCount: number;
  inkUntapped: number;
  history: GameAction[];
  onBack: () => void;
  onNextTurn: () => void;
  onUpdateLore: (delta: number) => void;
  onReset: () => void;
  onOpenOptions: () => void;
  onOpenProbabilities: () => void;
}

/**
 * Phone replacement for SimulatorControlPanel (below md, and phones in landscape): a compact bar
 * with turn and lore, the rest (stats, history, reset, options, probabilities) in a menu.
 */
export function SimulatorMobileTopBar({
  deckName,
  turnCounter,
  lore,
  handCount,
  deckCount,
  inkCount,
  inkUntapped,
  history,
  onBack,
  onNextTurn,
  onUpdateLore,
  onReset,
  onOpenOptions,
  onOpenProbabilities,
}: SimulatorMobileTopBarProps) {
  const { t } = useLanguage();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const runAndClose = (action: () => void) => {
    setIsMenuOpen(false);
    action();
  };

  return (
    <>
      <header className="md:hidden short:flex flex items-center gap-1 px-1.5 py-1 bg-gray-800 border-b border-gray-700 flex-shrink-0">
        <button
          onClick={onBack}
          className="p-2 text-gray-400 hover:text-white rounded-lg flex-shrink-0"
          title={t.simulator?.backToDeck || 'Back to deck'}
          aria-label={t.simulator?.backToDeck || 'Back to deck'}
        >
          <Home className="w-5 h-5" />
        </button>

        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold text-white truncate">{deckName}</div>
          <div className="text-[10px] text-gray-400 uppercase tracking-wider">
            {t.simulator?.turn || 'Turn'} {turnCounter}
          </div>
        </div>

        {/* Lore */}
        <div className="flex items-center bg-gray-700/50 rounded-lg flex-shrink-0">
          <button
            onClick={() => onUpdateLore(-1)}
            disabled={lore <= 0}
            className="p-2 text-amber-400 disabled:text-gray-600"
            aria-label="-1 Lore"
          >
            <Minus className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-1 min-w-[2.5rem] justify-center">
            <img src={loreIcon} alt="" className="w-4 h-4 object-contain" />
            <span className="text-lg font-black text-amber-400 tabular-nums">{lore}</span>
          </div>
          <button onClick={() => onUpdateLore(1)} className="p-2 text-amber-400" aria-label="+1 Lore">
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <button
          onClick={onNextTurn}
          className="p-2 text-green-400 hover:bg-green-500/10 rounded-lg flex-shrink-0"
          title={t.simulator?.nextTurn || 'Next Turn'}
          aria-label={t.simulator?.nextTurn || 'Next Turn'}
        >
          <SkipForward className="w-5 h-5" />
        </button>

        <button
          onClick={() => setIsMenuOpen(true)}
          className="p-2 text-gray-300 hover:text-white rounded-lg flex-shrink-0"
          aria-label={t.simulator?.options || 'Options'}
        >
          <Menu className="w-5 h-5" />
        </button>
      </header>

      <SimulatorSheet isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} title={deckName}>
        <div className="p-3 space-y-3">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-gray-700/40 rounded-lg py-2">
              <CardStackIcon className="w-4 h-4 text-blue-400 mx-auto" />
              <div className="text-sm font-bold text-blue-300">{handCount}</div>
              <div className="text-[10px] text-gray-500">{t.simulator?.hand || 'Hand'}</div>
            </div>
            <div className="bg-gray-700/40 rounded-lg py-2">
              <Droplet className="w-4 h-4 text-cyan-400 fill-cyan-400/30 mx-auto" />
              <div className="text-sm font-bold">
                <span className="text-cyan-300">{inkUntapped}</span>
                <span className="text-gray-500">/{inkCount}</span>
              </div>
              <div className="text-[10px] text-gray-500">{t.simulator?.inkZone || 'Ink'}</div>
            </div>
            <div className="bg-gray-700/40 rounded-lg py-2">
              <div className="w-4 h-4 bg-gray-600 rounded-sm flex items-center justify-center text-[8px] font-bold text-gray-300 mx-auto">
                D
              </div>
              <div className="text-sm font-bold text-gray-300">{deckCount}</div>
              <div className="text-[10px] text-gray-500">{t.simulator?.deck || 'Deck'}</div>
            </div>
          </div>

          {/* Actions */}
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => runAndClose(onOpenProbabilities)}
              className="flex flex-col items-center gap-1 py-2.5 rounded-lg bg-gray-700/40 text-purple-400 text-xs"
            >
              <BarChart3 className="w-5 h-5" />
              {t.simulator?.probabilities || 'Probabilities'}
            </button>
            <button
              onClick={() => runAndClose(onOpenOptions)}
              className="flex flex-col items-center gap-1 py-2.5 rounded-lg bg-gray-700/40 text-gray-300 text-xs"
            >
              <Settings className="w-5 h-5" />
              {t.simulator?.options || 'Options'}
            </button>
            <button
              onClick={() => runAndClose(onReset)}
              className="flex flex-col items-center gap-1 py-2.5 rounded-lg bg-gray-700/40 text-red-400 text-xs"
            >
              <RotateCcw className="w-5 h-5" />
              {t.simulator?.newSimulation || 'New Simulation'}
            </button>
          </div>

          {/* History */}
          <div>
            <div className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold mb-1">
              {t.simulator?.history || 'History'}
            </div>
            <SimulatorHistoryList history={history} />
          </div>
        </div>
      </SimulatorSheet>
    </>
  );
}

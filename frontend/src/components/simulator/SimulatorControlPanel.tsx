import { useState, useEffect, useCallback, useRef } from 'react';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Home,
  Settings,
  History,
  Droplet,
  RotateCcw,
  SkipForward,
} from 'lucide-react';
import { CardStackIcon } from '../cards/CardStackIcon';
import { useLanguage } from '@/i18n/LanguageContext';
import { formatShortcut, type SimulatorShortcuts } from '@/types/keyboardShortcuts';
import type { GameAction } from '@/types/simulator.types';
import { SimulatorHistoryList } from './SimulatorHistoryList';
import loreIcon from '@/assets/icons/lore.png';

// Color to CSS color mapping
const COLOR_MAP: Record<string, string> = {
  Amber: '#FBBF24',
  Amethyst: '#A855F7',
  Emerald: '#10B981',
  Ruby: '#EF4444',
  Sapphire: '#3B82F6',
  Steel: '#6B7280',
};

const COLOR_ORDER = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
const sortColors = (colors: string[]) =>
  [...colors].sort((a, b) => COLOR_ORDER.indexOf(a) - COLOR_ORDER.indexOf(b));

interface SimulatorControlPanelProps {
  deckName: string;
  deckColors?: string[];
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
  /** Opens the probabilities sheet, shown below the lg breakpoint where the side panel is hidden */
  onOpenProbabilities?: () => void;
  shortcuts: SimulatorShortcuts;
}

export function SimulatorControlPanel({
  deckName,
  deckColors = [],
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
  shortcuts,
}: SimulatorControlPanelProps) {
  const { t } = useLanguage();
  const [isExpanded, setIsExpanded] = useState(true);
  const [isCompactHeight, setIsCompactHeight] = useState(false);
  const isLoreUpdatingRef = useRef(false);

  useEffect(() => {
    const checkSize = () => {
      setIsCompactHeight(window.innerHeight < 700);
      if (window.innerWidth < 1024) {
        setIsExpanded(false);
      }
    };
    checkSize();
    window.addEventListener('resize', checkSize);
    return () => window.removeEventListener('resize', checkSize);
  }, []);

  const handleUpdateLore = useCallback(
    (delta: number) => {
      if (isLoreUpdatingRef.current) return;
      isLoreUpdatingRef.current = true;
      onUpdateLore(delta);
      setTimeout(() => {
        isLoreUpdatingRef.current = false;
      }, 100);
    },
    [onUpdateLore]
  );

  const getDeckNameStyle = (): React.CSSProperties => {
    if (deckColors.length === 0) return { color: 'white' };
    if (deckColors.length === 1) return { color: COLOR_MAP[deckColors[0]] || 'white' };
    const sortedColors = sortColors(deckColors);
    const gradientColors = sortedColors.map((c) => COLOR_MAP[c] || '#FFFFFF').join(', ');
    return {
      background: `linear-gradient(90deg, ${gradientColors})`,
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      backgroundClip: 'text',
    };
  };

  return (
    <aside
      className={`h-full bg-gray-800 border-r border-gray-700 hidden md:flex short:hidden flex-col flex-shrink-0 transition-all duration-300 ease-in-out ${
        isExpanded ? 'w-52' : 'w-16'
      }`}
    >
      {/* Header: Deck name + Back */}
      <div className="p-2 border-b border-gray-700">
        <div className={`flex items-center gap-2 ${isExpanded ? '' : 'justify-center'}`}>
          <button
            onClick={onBack}
            className="p-1.5 text-gray-400 hover:text-white transition-colors rounded flex-shrink-0"
            title={t.simulator?.backToDeck || 'Back to deck'}
          >
            <Home className="w-4 h-4" />
          </button>
          {isExpanded && (
            <span
              className="text-sm font-bold truncate"
              style={getDeckNameStyle()}
              title={deckName}
            >
              {deckName}
            </span>
          )}
        </div>
      </div>

      {/* Turn indicator + Next Turn */}
      <div className="p-2 border-b border-gray-700">
        <div className="bg-gray-700/50 p-2 rounded-lg text-center">
          <span className="text-xs text-gray-500 uppercase tracking-wider">
            {t.simulator?.turn || 'Turn'}
          </span>
          <div className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-400">
            {turnCounter}
          </div>
        </div>
        <button
          onClick={onNextTurn}
          className={`w-full mt-1.5 p-1.5 rounded-lg transition-colors flex items-center gap-2 text-green-400 hover:bg-green-500/10 hover:text-green-300 ${
            isExpanded ? '' : 'justify-center'
          }`}
          title={`${t.simulator?.nextTurn || 'Next Turn'} (${formatShortcut(shortcuts.nextTurn)})`}
        >
          <SkipForward className="w-4 h-4 flex-shrink-0" />
          {isExpanded && (
            <span className="text-xs truncate">
              {t.simulator?.nextTurn || 'Next Turn'}{' '}
              <kbd className="px-1 py-0.5 text-[10px] bg-white/10 rounded">
                {formatShortcut(shortcuts.nextTurn)}
              </kbd>
            </span>
          )}
        </button>
      </div>

      {/* Lore counter */}
      <div className="p-2 border-b border-gray-700">
        <div className="bg-gray-700/30 px-2 py-3 rounded-lg relative overflow-hidden">
          <img
            src={loreIcon}
            alt=""
            className="absolute inset-0 w-full h-full object-contain opacity-20 pointer-events-none"
            style={{ filter: 'brightness(1.5) sepia(1) hue-rotate(15deg) saturate(2)' }}
          />
          {/* Lore +/- buttons */}
          <button
            onClick={() => handleUpdateLore(-1)}
            disabled={lore <= 0}
            className={`absolute left-0 top-0 w-1/2 h-full z-30 flex items-center justify-start pl-1 pt-3 transition-colors rounded-l-lg ${
              lore <= 0 ? 'cursor-not-allowed' : 'hover:bg-amber-900/30'
            }`}
            title="-1 Lore"
          >
            {isExpanded && (
              <kbd
                className={`text-xs px-1.5 py-0.5 rounded font-bold ${
                  lore <= 0 ? 'bg-gray-700/50 text-gray-500' : 'bg-amber-900/50 text-amber-400'
                }`}
              >
                {formatShortcut(shortcuts.decrementLore)}
              </kbd>
            )}
          </button>
          <button
            onClick={() => handleUpdateLore(1)}
            className="absolute right-0 top-0 w-1/2 h-full z-30 flex items-center justify-end pr-1 pt-3 transition-colors hover:bg-amber-900/30 rounded-r-lg"
            title="+1 Lore"
          >
            {isExpanded && (
              <kbd className="text-xs px-1.5 py-0.5 rounded font-bold bg-amber-900/50 text-amber-400">
                {formatShortcut(shortcuts.incrementLore)}
              </kbd>
            )}
          </button>
          {/* Lore score */}
          <div
            className={`relative flex items-center justify-center z-10 pointer-events-none ${
              isExpanded ? 'pt-8 pb-1' : 'pt-7 pb-1'
            }`}
          >
            <span
              className={`${
                isExpanded ? 'text-4xl' : 'text-2xl'
              } font-black text-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.5)]`}
            >
              {lore}
            </span>
          </div>
        </div>
      </div>

      {/* Stats: Hand, Ink, Deck */}
      {!isCompactHeight && (
        <div className="p-2 border-b border-gray-700 space-y-1">
          {/* Hand count */}
          <div className={`flex items-center gap-2 ${isExpanded ? '' : 'justify-center'}`}>
            <CardStackIcon className="w-4 h-4 text-blue-400" />
            <span className="text-sm font-bold text-blue-300">{handCount}</span>
            {isExpanded && (
              <span className="text-xs text-gray-500">{t.simulator?.hand || 'Hand'}</span>
            )}
          </div>
          {/* Ink count */}
          <div className={`flex items-center gap-2 ${isExpanded ? '' : 'justify-center'}`}>
            <Droplet className="w-4 h-4 text-cyan-400 fill-cyan-400/30" />
            <span className="text-sm font-bold">
              <span className="text-cyan-300">{inkUntapped}</span>
              <span className="text-gray-500">/{inkCount}</span>
            </span>
            {isExpanded && (
              <span className="text-xs text-gray-500">{t.simulator?.inkZone || 'Ink'}</span>
            )}
          </div>
          {/* Deck count */}
          <div className={`flex items-center gap-2 ${isExpanded ? '' : 'justify-center'}`}>
            <div className="w-4 h-4 bg-gray-600 rounded-sm flex items-center justify-center text-[8px] font-bold text-gray-300">
              D
            </div>
            <span className="text-sm font-bold text-gray-300">{deckCount}</span>
            {isExpanded && (
              <span className="text-xs text-gray-500">{t.simulator?.deck || 'Deck'}</span>
            )}
          </div>
        </div>
      )}

      {/* History */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {isExpanded ? (
          <div className="p-2">
            <div className="flex items-center gap-1.5 mb-2">
              <History className="w-3.5 h-3.5 text-gray-500" />
              <span className="text-[10px] text-gray-500 uppercase tracking-wider font-semibold">
                {t.simulator?.history || 'History'}
              </span>
            </div>
            <SimulatorHistoryList history={history} />
          </div>
        ) : (
          <div className="flex items-center justify-center p-2">
            <History className="w-5 h-5 text-gray-500" />
          </div>
        )}
      </div>

      {/* Bottom buttons */}
      <div className="p-2 border-t border-gray-700 space-y-1">
        {/* Reset */}
        <button
          onClick={onReset}
          className={`w-full p-2 rounded-lg transition-colors flex items-center gap-2 text-red-400 hover:bg-red-500/10 hover:text-red-300 ${
            isExpanded ? '' : 'justify-center'
          }`}
          title={`${t.simulator?.newSimulation || 'New Simulation'} (${formatShortcut(shortcuts.newSimulation)})`}
        >
          <RotateCcw className="w-5 h-5 flex-shrink-0" />
          {isExpanded && (
            <span className="text-sm truncate">
              {t.simulator?.newSimulation || 'New Simulation'}{' '}
              <kbd className="px-1 py-0.5 text-[10px] bg-white/10 rounded">
                {formatShortcut(shortcuts.newSimulation)}
              </kbd>
            </span>
          )}
        </button>

        {/* Probabilities (side panel hidden below lg) */}
        {onOpenProbabilities && (
          <button
            onClick={onOpenProbabilities}
            className={`lg:hidden w-full p-2 text-purple-400 hover:text-purple-300 hover:bg-gray-700 rounded-lg transition-colors flex items-center gap-2 ${
              isExpanded ? '' : 'justify-center'
            }`}
            title={t.simulator?.probabilities || 'Probabilities'}
          >
            <BarChart3 className="w-5 h-5 flex-shrink-0" />
            {isExpanded && (
              <span className="text-sm truncate">{t.simulator?.probabilities || 'Probabilities'}</span>
            )}
          </button>
        )}

        {/* Options */}
        <button
          onClick={onOpenOptions}
          className={`w-full p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors flex items-center gap-2 ${
            isExpanded ? '' : 'justify-center'
          }`}
          title={t.simulator?.options || 'Options'}
        >
          <Settings className="w-5 h-5 flex-shrink-0" />
          {isExpanded && (
            <span className="text-sm truncate">{t.simulator?.options || 'Options'}</span>
          )}
        </button>

        {/* Expand/Collapse */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full p-2 text-gray-500 hover:text-white hover:bg-gray-700 rounded-lg transition-colors flex items-center justify-center gap-2"
          title={isExpanded ? 'Collapse' : 'Expand'}
        >
          {isExpanded ? (
            <>
              <ChevronLeft className="w-5 h-5" />
              <span className="text-xs">Collapse</span>
            </>
          ) : (
            <ChevronRight className="w-5 h-5" />
          )}
        </button>
      </div>
    </aside>
  );
}

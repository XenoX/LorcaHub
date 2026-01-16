import { Settings } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';
import loreIcon from '@/assets/icons/lore.png';
import { KeyboardShortcutsModal } from './KeyboardShortcutsModal';
import type { SimulatorShortcuts, KeyboardShortcut } from '@/types/keyboardShortcuts';
import { formatShortcut } from '@/types/keyboardShortcuts';

// Color to CSS color mapping for gradients
const COLOR_MAP: Record<string, string> = {
  Amber: '#FBBF24',
  Amethyst: '#A855F7',
  Emerald: '#10B981',
  Ruby: '#EF4444',
  Sapphire: '#3B82F6',
  Steel: '#6B7280',
};

// Sort colors in the canonical Lorcana order
const COLOR_ORDER = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
const sortColors = (colors: string[]) => {
  return [...colors].sort((a, b) => COLOR_ORDER.indexOf(a) - COLOR_ORDER.indexOf(b));
};

interface SimulatorHeaderProps {
  deckName: string;
  deckColors?: string[];
  turnCounter: number;
  loreCounter: number;
  onLoreIncrement: () => void;
  onLoreDecrement: () => void;
  onReset: () => void;
  onBack?: () => void;
  // Keyboard shortcuts
  shortcuts: SimulatorShortcuts;
  onUpdateShortcut: (actionId: keyof SimulatorShortcuts, shortcut: KeyboardShortcut) => void;
  onResetShortcuts: () => void;
  hasShortcutConflict: (actionId: keyof SimulatorShortcuts, shortcut: KeyboardShortcut) => string | null;
  // Shortcuts modal control
  isShortcutsModalOpen: boolean;
  onShortcutsModalToggle: (open: boolean) => void;
}

export function SimulatorHeader({
  deckName,
  deckColors = [],
  turnCounter,
  loreCounter,
  onLoreIncrement,
  onLoreDecrement,
  onReset,
  onBack,
  shortcuts,
  onUpdateShortcut,
  onResetShortcuts,
  hasShortcutConflict,
  isShortcutsModalOpen,
  onShortcutsModalToggle,
}: SimulatorHeaderProps) {
  const { t } = useLanguage();

  // Get gradient style for deck name based on colors
  const getDeckNameStyle = (): React.CSSProperties => {
    if (deckColors.length === 0) {
      return { color: 'white' };
    }
    if (deckColors.length === 1) {
      return { color: COLOR_MAP[deckColors[0]] || 'white' };
    }
    // Multiple colors: create gradient
    const sortedColors = sortColors(deckColors);
    const gradientColors = sortedColors.map(c => COLOR_MAP[c] || '#FFFFFF').join(', ');
    return {
      background: `linear-gradient(90deg, ${gradientColors})`,
      WebkitBackgroundClip: 'text',
      WebkitTextFillColor: 'transparent',
      backgroundClip: 'text',
    };
  };

  return (
    <>
      <KeyboardShortcutsModal
        isOpen={isShortcutsModalOpen}
        onClose={() => onShortcutsModalToggle(false)}
        shortcuts={shortcuts}
        onUpdateShortcut={onUpdateShortcut}
        onResetToDefaults={onResetShortcuts}
        hasConflict={hasShortcutConflict}
      />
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
            <h1 className="text-2xl font-bold" style={getDeckNameStyle()}>{deckName}</h1>
            <button
              onClick={onReset}
              className="text-gray-400 hover:text-white text-sm transition-colors flex items-center gap-1 mt-1"
            >
              {t.simulator?.newSimulation || 'Nouvelle simulation'}
              <kbd className="px-1.5 py-0.5 text-xs bg-white/20 rounded">{formatShortcut(shortcuts.newSimulation)}</kbd>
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

          {/* Settings button */}
          <button
            onClick={() => onShortcutsModalToggle(true)}
            className="p-2 bg-gray-700 hover:bg-gray-600 text-gray-300 hover:text-white rounded-lg transition-colors"
            title={t.simulator?.shortcutsTitle || 'Keyboard shortcuts'}
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
    </>
  );
}

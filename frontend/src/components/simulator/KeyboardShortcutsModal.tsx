import { useState, useEffect, useCallback } from 'react';
import { X, Keyboard, RotateCcw } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';
import {
  SimulatorShortcuts,
  KeyboardShortcut,
  formatShortcut,
  shortcutFromEvent,
  shortcutsEqual,
  DEFAULT_SHORTCUTS,
} from '@/types/keyboardShortcuts';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
  shortcuts: SimulatorShortcuts;
  onUpdateShortcut: (actionId: keyof SimulatorShortcuts, shortcut: KeyboardShortcut) => void;
  onResetToDefaults: () => void;
  hasConflict: (actionId: keyof SimulatorShortcuts, shortcut: KeyboardShortcut) => string | null;
}

type ShortcutActionId = keyof SimulatorShortcuts;

interface ShortcutConfig {
  id: ShortcutActionId;
  labelKey: keyof typeof import('@/i18n/locales/en/simulator').simulator;
}

const SIMULATOR_SHORTCUTS: ShortcutConfig[] = [
  { id: 'draw', labelKey: 'shortcutDraw' },
  { id: 'shuffle', labelKey: 'shortcutShuffle' },
  { id: 'nextTurn', labelKey: 'shortcutNextTurn' },
  { id: 'incrementLore', labelKey: 'shortcutIncrementLore' },
  { id: 'decrementLore', labelKey: 'shortcutDecrementLore' },
  { id: 'inkTopCard', labelKey: 'shortcutInkTopCard' },
  { id: 'newSimulation', labelKey: 'shortcutNewSimulation' },
];

const MULLIGAN_SHORTCUTS: ShortcutConfig[] = [
  { id: 'mulliganKeep', labelKey: 'shortcutMulliganKeep' },
  { id: 'mulliganSelected', labelKey: 'shortcutMulliganSelected' },
  { id: 'mulliganAgain', labelKey: 'shortcutMulliganAgain' },
];

const ACTION_LABELS: Record<ShortcutActionId, string> = {
  draw: 'shortcutDraw',
  shuffle: 'shortcutShuffle',
  nextTurn: 'shortcutNextTurn',
  incrementLore: 'shortcutIncrementLore',
  decrementLore: 'shortcutDecrementLore',
  inkTopCard: 'shortcutInkTopCard',
  newSimulation: 'shortcutNewSimulation',
  mulliganKeep: 'shortcutMulliganKeep',
  mulliganSelected: 'shortcutMulliganSelected',
  mulliganAgain: 'shortcutMulliganAgain',
};

export function KeyboardShortcutsModal({
  isOpen,
  onClose,
  shortcuts,
  onUpdateShortcut,
  onResetToDefaults,
  hasConflict,
}: KeyboardShortcutsModalProps) {
  const { t } = useLanguage();
  const [listeningFor, setListeningFor] = useState<ShortcutActionId | null>(null);
  const [conflictWarning, setConflictWarning] = useState<{ actionId: ShortcutActionId; conflictsWith: string } | null>(null);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!listeningFor) return;

      // Escape cancels listening
      if (event.key === 'Escape') {
        setListeningFor(null);
        setConflictWarning(null);
        return;
      }

      // Tab is reserved for navigation
      if (event.key === 'Tab') return;

      // Ignore modifier keys alone (wait for a real key)
      if (['Control', 'Shift', 'Alt', 'Meta'].includes(event.key)) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      const newShortcut = shortcutFromEvent(event);
      const conflict = hasConflict(listeningFor, newShortcut);

      if (conflict) {
        const conflictLabel = t.simulator?.[ACTION_LABELS[conflict as ShortcutActionId] as keyof typeof t.simulator] || conflict;
        setConflictWarning({ actionId: listeningFor, conflictsWith: String(conflictLabel) });
        // Still allow setting the shortcut after showing warning
        setTimeout(() => {
          onUpdateShortcut(listeningFor, newShortcut);
          setListeningFor(null);
          setConflictWarning(null);
        }, 1500);
      } else {
        onUpdateShortcut(listeningFor, newShortcut);
        setListeningFor(null);
        setConflictWarning(null);
      }
    },
    [listeningFor, hasConflict, onUpdateShortcut, t.simulator]
  );

  useEffect(() => {
    if (listeningFor) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [listeningFor, handleKeyDown]);

  // Close modal on Escape when not listening
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !listeningFor && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, listeningFor, onClose]);

  if (!isOpen) return null;

  const renderShortcutButton = (config: ShortcutConfig) => {
    const isListening = listeningFor === config.id;
    const hasCurrentConflict = conflictWarning?.actionId === config.id;
    const label = t.simulator?.[config.labelKey as keyof typeof t.simulator] || config.id;
    const isModified = !shortcutsEqual(shortcuts[config.id], DEFAULT_SHORTCUTS[config.id]);

    const handleResetSingle = (e: React.MouseEvent) => {
      e.stopPropagation();
      onUpdateShortcut(config.id, DEFAULT_SHORTCUTS[config.id]);
    };

    return (
      <div
        key={config.id}
        className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-gray-700/50 transition-colors"
      >
        <span className="text-gray-300">{label}</span>
        <div className="flex items-center gap-2">
          {isModified && (
            <button
              onClick={handleResetSingle}
              className="p-1 text-gray-500 hover:text-gray-300 transition-colors"
              title={t.simulator?.shortcutReset || 'Reset to default'}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={() => {
              setListeningFor(config.id);
              setConflictWarning(null);
            }}
            className={`
              min-w-[100px] px-3 py-1.5 rounded-lg font-mono text-sm transition-all
              ${isListening
                ? 'bg-indigo-600 text-white animate-pulse'
                : hasCurrentConflict
                  ? 'bg-amber-600/50 border border-amber-500 text-amber-200'
                  : 'bg-gray-700 text-gray-200 hover:bg-gray-600 border border-gray-600 hover:border-gray-500'
              }
            `}
          >
            {isListening
              ? t.simulator?.shortcutPressKey || 'Press a key...'
              : formatShortcut(shortcuts[config.id])}
          </button>
        </div>
      </div>
    );
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // Only close if clicking directly on the backdrop, not on the modal content
    if (e.target === e.currentTarget && !listeningFor) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
      onClick={handleBackdropClick}
    >
      <div className="bg-gray-900 rounded-2xl max-w-md w-full border border-gray-700 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600/20 rounded-lg">
              <Keyboard className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                {t.simulator?.shortcutsTitle || 'Keyboard shortcuts'}
              </h2>
              <p className="text-xs text-gray-400">
                {t.simulator?.shortcutsDesc || 'Customize the simulator shortcuts'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4 max-h-[60vh] overflow-y-auto">
          {/* Simulator shortcuts */}
          <div>
            <h3 className="text-sm font-semibold text-indigo-400 uppercase tracking-wider mb-2">
              {t.simulator?.shortcutSimulator || 'Simulator'}
            </h3>
            <div className="space-y-1 bg-gray-800/50 rounded-lg p-2">
              {SIMULATOR_SHORTCUTS.map(renderShortcutButton)}
            </div>
          </div>

          {/* Mulligan shortcuts */}
          <div>
            <h3 className="text-sm font-semibold text-purple-400 uppercase tracking-wider mb-2">
              {t.simulator?.shortcutMulligan || 'Mulligan'}
            </h3>
            <div className="space-y-1 bg-gray-800/50 rounded-lg p-2">
              {MULLIGAN_SHORTCUTS.map(renderShortcutButton)}
            </div>
          </div>

          {/* Conflict warning */}
          {conflictWarning && (
            <div className="bg-amber-900/30 border border-amber-500/50 rounded-lg p-3 text-sm text-amber-200">
              {t.simulator?.shortcutConflict || 'This shortcut is already used by'}{' '}
              <span className="font-semibold">{conflictWarning.conflictsWith}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-700 space-y-2">
          <button
            onClick={() => {
              onResetToDefaults();
              setListeningFor(null);
              setConflictWarning(null);
            }}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-lg transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            {t.simulator?.shortcutReset || 'Reset to defaults'}
          </button>
          <button
            onClick={onClose}
            className="w-full px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg transition-colors"
          >
            {t.common?.close || 'Fermer'}
          </button>
        </div>
      </div>
    </div>
  );
}

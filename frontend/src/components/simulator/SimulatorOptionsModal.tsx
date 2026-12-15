import { useState, useEffect, useCallback } from 'react';
import { useLanguage } from '@/i18n/LanguageContext';
import type { SimulatorShortcuts, KeyboardShortcut } from '@/types/keyboardShortcuts';
import { formatShortcut, shortcutFromEvent } from '@/types/keyboardShortcuts';
import type { PlaymatSelection } from '@/types/playmat.types';
import { PLAYMATS, getPlaymatUrl } from '@/types/playmat.types';

interface SimulatorOptionsModalProps {
  isOpen: boolean;
  // Shortcuts
  shortcuts: SimulatorShortcuts;
  onUpdateShortcut: (actionId: keyof SimulatorShortcuts, shortcut: KeyboardShortcut) => void;
  onResetShortcuts: () => void;
  hasConflict: (actionId: keyof SimulatorShortcuts, shortcut: KeyboardShortcut) => string | null;
  isDefault: (actionId: keyof SimulatorShortcuts) => boolean;
  // Playmat
  playmatSelection: PlaymatSelection;
  onPlaymatSelect: (selection: PlaymatSelection) => void;
  // Close
  /** Keyboard shortcuts are pointless on touch devices: only the playmat tab is shown */
  showShortcuts?: boolean;
  onClose: () => void;
}

type Tab = 'shortcuts' | 'playmat';

export function SimulatorOptionsModal({
  isOpen,
  shortcuts,
  onUpdateShortcut,
  onResetShortcuts,
  hasConflict,
  isDefault,
  playmatSelection,
  onPlaymatSelect,
  showShortcuts = true,
  onClose,
}: SimulatorOptionsModalProps) {
  const { t } = useLanguage();
  const [selectedTab, setActiveTab] = useState<Tab>('shortcuts');
  // Touch detection can resolve after the first render: fall back to the playmat tab
  const activeTab: Tab = showShortcuts ? selectedTab : 'playmat';
  const [editingAction, setEditingAction] = useState<keyof SimulatorShortcuts | null>(null);
  const [conflictMessage, setConflictMessage] = useState<string | null>(null);

  // Handle keyboard capture for shortcut editing
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!editingAction) return;

      // Ignore modifier-only presses
      if (['Control', 'Shift', 'Alt', 'Meta'].includes(event.key)) return;

      event.preventDefault();
      event.stopPropagation();

      const newShortcut = shortcutFromEvent(event);
      const conflict = hasConflict(editingAction, newShortcut);

      if (conflict) {
        const conflictLabel = getActionLabel(conflict as keyof SimulatorShortcuts);
        setConflictMessage(
          `${t.simulator?.shortcutConflict || 'This shortcut is already used by'} "${conflictLabel}"`
        );
        return;
      }

      onUpdateShortcut(editingAction, newShortcut);
      setEditingAction(null);
      setConflictMessage(null);
    },
    [editingAction, hasConflict, onUpdateShortcut, t]
  );

  useEffect(() => {
    if (editingAction) {
      window.addEventListener('keydown', handleKeyDown, true);
      return () => window.removeEventListener('keydown', handleKeyDown, true);
    }
  }, [editingAction, handleKeyDown]);

  if (!isOpen) return null;

  const getActionLabel = (actionId: keyof SimulatorShortcuts): string => {
    const labels: Record<keyof SimulatorShortcuts, string> = {
      draw: t.simulator?.shortcutDraw || 'Draw a card',
      shuffle: t.simulator?.shortcutShuffle || 'Shuffle deck',
      nextTurn: t.simulator?.shortcutNextTurn || 'Next turn',
      incrementLore: t.simulator?.shortcutIncrementLore || 'Increase lore',
      decrementLore: t.simulator?.shortcutDecrementLore || 'Decrease lore',
      inkTopCard: t.simulator?.shortcutInkTopCard || 'Ink top card',
      newSimulation: t.simulator?.shortcutNewSimulation || 'New simulation',
      mulliganKeep: t.simulator?.shortcutMulliganKeep || 'Keep / Start',
      mulliganSelected: t.simulator?.shortcutMulliganSelected || 'Mulligan selected',
      mulliganAgain: t.simulator?.shortcutMulliganAgain || 'Mulligan again',
    };
    return labels[actionId];
  };

  const simulatorActions: (keyof SimulatorShortcuts)[] = [
    'draw',
    'shuffle',
    'nextTurn',
    'incrementLore',
    'decrementLore',
    'inkTopCard',
    'newSimulation',
  ];

  const mulliganActions: (keyof SimulatorShortcuts)[] = [
    'mulliganKeep',
    'mulliganSelected',
    'mulliganAgain',
  ];

  const isDefaultSelected = playmatSelection.type === 'default';
  const isRandomSelected = playmatSelection.type === 'random';
  const selectedPlaymatId = playmatSelection.type === 'playmat' ? playmatSelection.id : null;

  const handlePlaymatSelect = (selection: PlaymatSelection) => {
    onPlaymatSelect(selection);
  };

  const renderShortcutRow = (actionId: keyof SimulatorShortcuts) => {
    const isEditing = editingAction === actionId;
    const shortcut = shortcuts[actionId];
    const isDefaultValue = isDefault(actionId);

    return (
      <div
        key={actionId}
        className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-gray-700/30"
      >
        <span className="text-sm text-gray-300">{getActionLabel(actionId)}</span>
        <div className="flex items-center gap-2">
          {!isDefaultValue && (
            <span className="text-[10px] text-yellow-400/60">modified</span>
          )}
          <button
            onClick={() => {
              setEditingAction(isEditing ? null : actionId);
              setConflictMessage(null);
            }}
            className={`px-3 py-1 text-sm rounded-lg border transition-all min-w-[80px] text-center ${
              isEditing
                ? 'border-purple-500 bg-purple-600/20 text-purple-300 animate-pulse'
                : 'border-gray-600 bg-gray-800 text-white hover:border-gray-500'
            }`}
          >
            {isEditing
              ? t.simulator?.shortcutPressKey || 'Press a key...'
              : formatShortcut(shortcut)}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-gray-800 rounded-xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-gray-700"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 border-b border-gray-700 flex items-center justify-between">
          <h3 className="text-lg font-bold text-white">
            {t.simulator?.options || 'Options'}
          </h3>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-white transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className={`border-b border-gray-700 ${showShortcuts ? 'flex' : 'hidden'}`}>
          <button
            onClick={() => setActiveTab('shortcuts')}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === 'shortcuts'
                ? 'text-purple-400 border-b-2 border-purple-400'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            {t.simulator?.shortcutsTitle || 'Keyboard shortcuts'}
          </button>
          <button
            onClick={() => setActiveTab('playmat')}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === 'playmat'
                ? 'text-purple-400 border-b-2 border-purple-400'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            {t.simulator?.playmat || 'Playmat'}
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {activeTab === 'shortcuts' && (
            <div className="space-y-4">
              {/* Conflict message */}
              {conflictMessage && (
                <div className="bg-red-900/30 border border-red-600/50 text-red-300 px-3 py-2 rounded-lg text-sm">
                  {conflictMessage}
                </div>
              )}

              {/* Simulator shortcuts */}
              <div>
                <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  {t.simulator?.shortcutSimulator || 'Simulator'}
                </h4>
                <div className="space-y-1">
                  {simulatorActions.map(renderShortcutRow)}
                </div>
              </div>

              {/* Mulligan shortcuts */}
              <div>
                <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                  {t.simulator?.shortcutMulligan || 'Mulligan'}
                </h4>
                <div className="space-y-1">
                  {mulliganActions.map(renderShortcutRow)}
                </div>
              </div>

              {/* Reset button */}
              <div className="flex justify-end pt-2">
                <button
                  onClick={onResetShortcuts}
                  className="px-3 py-1.5 text-sm text-gray-400 hover:text-white border border-gray-600 hover:border-gray-500 rounded-lg transition-colors"
                >
                  {t.simulator?.shortcutReset || 'Reset to defaults'}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'playmat' && (
            <div className="space-y-4">
              {/* Special options */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => handlePlaymatSelect({ type: 'default' })}
                  className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all ${
                    isDefaultSelected
                      ? 'border-purple-500 bg-purple-900/30'
                      : 'border-gray-700 bg-gray-800/50 hover:border-gray-600'
                  }`}
                >
                  <div className="w-12 h-12 rounded-lg bg-gray-700 flex items-center justify-center flex-shrink-0">
                    <svg className="w-6 h-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                    </svg>
                  </div>
                  <div className="text-left">
                    <div className="text-white text-sm font-medium">{t.simulator?.playmatDefault || 'Default'}</div>
                    <div className="text-gray-400 text-xs">{t.simulator?.playmatNone || 'No playmat'}</div>
                  </div>
                </button>

                <button
                  onClick={() => handlePlaymatSelect({ type: 'random' })}
                  className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all ${
                    isRandomSelected
                      ? 'border-purple-500 bg-purple-900/30'
                      : 'border-gray-700 bg-gray-800/50 hover:border-gray-600'
                  }`}
                >
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center flex-shrink-0">
                    <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                  </div>
                  <div className="text-left">
                    <div className="text-white text-sm font-medium">{t.simulator?.playmatRandom || 'Random'}</div>
                    <div className="text-gray-400 text-xs">{t.simulator?.playmatNewEachGame || 'New each game'}</div>
                  </div>
                </button>
              </div>

              {/* Playmat gallery */}
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {PLAYMATS.map((playmat) => {
                  const isSelected = selectedPlaymatId === playmat.id;
                  return (
                    <button
                      key={playmat.id}
                      onClick={() => handlePlaymatSelect({ type: 'playmat', id: playmat.id })}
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
                      <div className="absolute bottom-0 left-0 right-0 p-1.5">
                        <span className="text-white text-[10px] font-medium drop-shadow-lg">
                          {playmat.name}
                        </span>
                      </div>
                      {isSelected && (
                        <div className="absolute top-1 right-1 w-5 h-5 rounded-full bg-purple-500 flex items-center justify-center">
                          <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-700 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
          >
            {t.simulator?.cancel || 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}

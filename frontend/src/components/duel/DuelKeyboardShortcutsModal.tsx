import { useState, useEffect, useCallback } from 'react';
import { X, RotateCcw, Keyboard, Droplet, Layers, Gamepad2, Eye, Hand, Search, Settings, ChevronDown, ChevronUp, PanelLeft, MousePointer, Image, Smartphone } from 'lucide-react';
import {
  ShortcutConfig,
  DuelShortcutAction,
  KeyboardShortcut,
  formatShortcut,
} from '../../config/duelKeyboardShortcuts';
import { useLanguage } from '../../i18n/LanguageContext';
import { PlaymatSelection, getPlaymatById, getPlaymatUrl } from '../../types/playmat.types';

export type ClickModifier = 'alt' | 'shift' | 'ctrl';

export interface DuelOptions {
  showLoreOnCards: boolean;
  croppedCards: boolean;
  forceTouchMode: boolean;
  quickTargetModifier: ClickModifier;
  multiSelectModifier: ClickModifier;
}

export const DEFAULT_DUEL_OPTIONS: DuelOptions = {
  showLoreOnCards: false,
  croppedCards: false,
  forceTouchMode: false,
  quickTargetModifier: 'alt',
  multiSelectModifier: 'ctrl',
};

interface DuelOptionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  shortcuts: ShortcutConfig[];
  onUpdateShortcut: (action: DuelShortcutAction, shortcut: KeyboardShortcut) => void;
  onResetToDefaults: () => void;
  options: DuelOptions;
  onUpdateOptions: (options: DuelOptions) => void;
  playmatSelection?: PlaymatSelection;
  onOpenPlaymatModal?: () => void;
}

export function DuelOptionsModal({
  isOpen,
  onClose,
  shortcuts,
  onUpdateShortcut,
  onResetToDefaults,
  options,
  onUpdateOptions,
  playmatSelection,
  onOpenPlaymatModal,
}: DuelOptionsModalProps) {
  const { t } = useLanguage();
  const [editingAction, setEditingAction] = useState<DuelShortcutAction | null>(null);
  const [pendingShortcut, setPendingShortcut] = useState<KeyboardShortcut | null>(null);
  const [shortcutsExpanded, setShortcutsExpanded] = useState(false);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!editingAction) return;

    e.preventDefault();
    e.stopPropagation();

    // Ignore modifier-only keys
    if (['Control', 'Shift', 'Alt', 'Meta'].includes(e.key)) {
      return;
    }

    // Escape cancels editing
    if (e.key === 'Escape') {
      setEditingAction(null);
      setPendingShortcut(null);
      return;
    }

    const newShortcut: KeyboardShortcut = {
      key: e.key,
      ctrlKey: e.ctrlKey || undefined,
      shiftKey: e.shiftKey || undefined,
      altKey: e.altKey || undefined,
      metaKey: e.metaKey || undefined,
    };

    // Clean up undefined values
    if (!newShortcut.ctrlKey) delete newShortcut.ctrlKey;
    if (!newShortcut.shiftKey) delete newShortcut.shiftKey;
    if (!newShortcut.altKey) delete newShortcut.altKey;
    if (!newShortcut.metaKey) delete newShortcut.metaKey;

    setPendingShortcut(newShortcut);
  }, [editingAction]);

  useEffect(() => {
    if (editingAction) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [editingAction, handleKeyDown]);

  const handleConfirmShortcut = () => {
    if (editingAction && pendingShortcut) {
      onUpdateShortcut(editingAction, pendingShortcut);
      setEditingAction(null);
      setPendingShortcut(null);
    }
  };

  const handleCancelEdit = () => {
    setEditingAction(null);
    setPendingShortcut(null);
  };

  const handleResetAll = () => {
    onResetToDefaults();
    setEditingAction(null);
    setPendingShortcut(null);
  };

  if (!isOpen) return null;

  // Group shortcuts by category
  const inkShortcuts = shortcuts.filter(s => ['tapInk', 'untapInk', 'inkFromDeck'].includes(s.action));
  const cardShortcuts = shortcuts.filter(s => ['drawCard', 'revealTop', 'shuffleDeck'].includes(s.action));
  const gameShortcuts = shortcuts.filter(s => ['endTurn', 'increaseLore', 'decreaseLore'].includes(s.action));
  const panelShortcuts = shortcuts.filter(s => ['toggleChat', 'toggleHistory', 'toggleProbabilities'].includes(s.action));
  const scryShortcuts = shortcuts.filter(s => s.action.startsWith('scry') && !s.action.startsWith('scryModal'));
  const scryModalShortcuts = shortcuts.filter(s => s.action.startsWith('scryModal'));
  const handShortcuts = shortcuts.filter(s => s.action.startsWith('hand'));

  const renderShortcutRow = (config: ShortcutConfig) => {
    const isEditing = editingAction === config.action;
    const displayShortcut = isEditing && pendingShortcut
      ? formatShortcut(pendingShortcut)
      : formatShortcut(config.shortcut);

    // Get translated label and description
    const labels = t.duel.shortcuts.labels as Record<string, string>;
    const descriptions = t.duel.shortcuts.descriptions as Record<string, string>;
    const label = labels[config.action] || config.label;
    const description = descriptions[config.action] || config.description;

    return (
      <div
        key={config.action}
        className={`flex items-center justify-between py-2 px-3 rounded-lg ${
          isEditing ? 'bg-purple-900/30 border border-purple-500' : 'hover:bg-gray-700/50'
        }`}
      >
        <div className="flex-1">
          <div className="text-white text-sm font-medium">{label}</div>
          <div className="text-gray-500 text-xs">{description}</div>
        </div>
        <div className="flex items-center gap-2">
          {isEditing ? (
            <>
              <kbd className={`px-2 py-1 rounded text-sm font-mono ${
                pendingShortcut ? 'bg-purple-600 text-white' : 'bg-gray-600 text-gray-300 animate-pulse'
              }`}>
                {pendingShortcut ? displayShortcut : t.duel.shortcuts.pressKey}
              </kbd>
              <button
                onClick={handleConfirmShortcut}
                disabled={!pendingShortcut}
                className="px-2 py-1 text-xs bg-green-600 hover:bg-green-500 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded"
              >
                {t.duel.shortcuts.save}
              </button>
              <button
                onClick={handleCancelEdit}
                className="px-2 py-1 text-xs bg-gray-600 hover:bg-gray-500 text-white rounded"
              >
                {t.duel.shortcuts.cancel}
              </button>
            </>
          ) : (
            <button
              onClick={() => setEditingAction(config.action)}
              className="px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded text-sm font-mono text-gray-300 hover:text-white transition-colors"
            >
              {displayShortcut}
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderCategory = (title: string, items: ShortcutConfig[], icon?: React.ReactNode) => (
    <div className="bg-gray-800/50 rounded-xl border border-gray-700/50 p-4">
      <h4 className="flex items-center gap-2 text-purple-400 text-sm font-semibold uppercase tracking-wider mb-3">
        {icon}
        {title}
      </h4>
      <div className="space-y-1">
        {items.map(renderShortcutRow)}
      </div>
    </div>
  );

  const optionsTranslations = t.duel.options as Record<string, string> | undefined;

  return (
    <div
      className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-gray-900 rounded-xl border border-gray-700 shadow-2xl max-w-6xl w-full max-h-[85vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <div className="flex items-center gap-3">
            <Settings className="w-5 h-5 text-purple-400" />
            <h2 className="text-lg font-semibold text-white">{optionsTranslations?.title || 'Options'}</h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Display Options Section */}
          <div className="bg-gray-800/50 rounded-xl border border-gray-700/50 p-4">
            <h4 className="flex items-center gap-2 text-purple-400 text-sm font-semibold uppercase tracking-wider mb-4">
              <Eye className="w-4 h-4" />
              {optionsTranslations?.displaySection || 'Display'}
            </h4>
            <div className="space-y-3">
              <label className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-gray-700/50 cursor-pointer">
                <div className="flex-1">
                  <div className="text-white text-sm font-medium">
                    {optionsTranslations?.croppedCards || 'Cropped cards'}
                  </div>
                  <div className="text-gray-500 text-xs">
                    {optionsTranslations?.croppedCardsDesc || 'Show only the top portion of cards.'}
                  </div>
                </div>
                <button
                  onClick={() => onUpdateOptions({ ...options, croppedCards: !options.croppedCards })}
                  className={`relative w-11 h-6 rounded-full transition-colors ${
                    options.croppedCards ? 'bg-purple-600' : 'bg-gray-600'
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                      options.croppedCards ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </label>
              {options.croppedCards && (
                <label className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-gray-700/50 cursor-pointer ml-4 border-l-2 border-gray-700">
                  <div className="flex-1">
                    <div className="text-white text-sm font-medium">
                      {optionsTranslations?.showLoreOnCards || 'Show Lore on cards'}
                    </div>
                    <div className="text-gray-500 text-xs">
                      {optionsTranslations?.showLoreOnCardsDesc || 'Display the Lore value on character cards on the board'}
                    </div>
                  </div>
                  <button
                    onClick={() => onUpdateOptions({ ...options, showLoreOnCards: !options.showLoreOnCards })}
                    className={`relative w-11 h-6 rounded-full transition-colors ${
                      options.showLoreOnCards ? 'bg-purple-600' : 'bg-gray-600'
                    }`}
                  >
                    <span
                      className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                        options.showLoreOnCards ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </label>
              )}
            </div>
          </div>

          {/* Touch Mode Section */}
          <div className="bg-gray-800/50 rounded-xl border border-gray-700/50 p-4">
            <h4 className="flex items-center gap-2 text-purple-400 text-sm font-semibold uppercase tracking-wider mb-4">
              <Smartphone className="w-4 h-4" />
              {optionsTranslations?.touchSection || 'Touch'}
            </h4>
            <div className="space-y-3">
              <label className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-gray-700/50 cursor-pointer">
                <div className="flex-1">
                  <div className="text-white text-sm font-medium">
                    {optionsTranslations?.forceTouchMode || 'Force touch mode'}
                  </div>
                  <div className="text-gray-500 text-xs">
                    {optionsTranslations?.forceTouchModeDesc || 'Enable touch mode even if your device is not detected as a touch device'}
                  </div>
                </div>
                <button
                  onClick={() => onUpdateOptions({ ...options, forceTouchMode: !options.forceTouchMode })}
                  className={`relative w-11 h-6 rounded-full transition-colors ${
                    options.forceTouchMode ? 'bg-purple-600' : 'bg-gray-600'
                  }`}
                >
                  <span
                    className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${
                      options.forceTouchMode ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </label>
            </div>
          </div>

          {/* Playmat Section */}
          {onOpenPlaymatModal && (
            <div className="bg-gray-800/50 rounded-xl border border-gray-700/50 p-4">
              <h4 className="flex items-center gap-2 text-purple-400 text-sm font-semibold uppercase tracking-wider mb-4">
                <Image className="w-4 h-4" />
                {optionsTranslations?.playmatSection || 'Playmat'}
              </h4>
              <div className="flex items-center gap-4">
                {/* Playmat preview */}
                <div className="w-32 h-20 rounded-lg overflow-hidden border border-gray-600 flex-shrink-0">
                  {playmatSelection?.type === 'playmat' ? (
                    <img
                      src={getPlaymatUrl(getPlaymatById(playmatSelection.id)!)}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : playmatSelection?.type === 'random' ? (
                    <div className="w-full h-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center">
                      <span className="text-white text-xs font-medium">
                        {optionsTranslations?.playmatRandom || 'Random'}
                      </span>
                    </div>
                  ) : (
                    <div className="w-full h-full bg-gray-700 flex items-center justify-center">
                      <span className="text-gray-400 text-xs">
                        {optionsTranslations?.playmatDefault || 'Default'}
                      </span>
                    </div>
                  )}
                </div>
                {/* Current selection info and change button */}
                <div className="flex-1">
                  <div className="text-white text-sm font-medium mb-1">
                    {playmatSelection?.type === 'playmat'
                      ? getPlaymatById(playmatSelection.id)?.name
                      : playmatSelection?.type === 'random'
                      ? optionsTranslations?.playmatRandom || 'Random'
                      : optionsTranslations?.playmatDefault || 'Default'}
                  </div>
                  <div className="text-gray-500 text-xs mb-2">
                    {playmatSelection?.type === 'playmat'
                      ? optionsTranslations?.playmatGallery || 'From gallery'
                      : playmatSelection?.type === 'random'
                      ? optionsTranslations?.playmatRandomDesc || 'Different playmat each game'
                      : optionsTranslations?.playmatDefaultDesc || 'Team logo with LorcaHub pattern'}
                  </div>
                  <button
                    onClick={onOpenPlaymatModal}
                    className="px-3 py-1.5 text-sm bg-purple-600 hover:bg-purple-500 text-white rounded-lg transition-colors"
                  >
                    {optionsTranslations?.playmatChange || 'Change'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Mouse Controls Section */}
          <div className="bg-gray-800/50 rounded-xl border border-gray-700/50 p-4">
            <h4 className="flex items-center gap-2 text-purple-400 text-sm font-semibold uppercase tracking-wider mb-4">
              <MousePointer className="w-4 h-4" />
              {optionsTranslations?.mouseSection || 'Mouse Controls'}
            </h4>
            <div className="space-y-3">
              <div className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-gray-700/50">
                <div className="flex-1">
                  <div className="text-white text-sm font-medium">
                    {optionsTranslations?.multiSelectModifier || 'Multi-Select Modifier'}
                  </div>
                  <div className="text-gray-500 text-xs">
                    {optionsTranslations?.multiSelectModifierDesc || 'Hold this key and click to select multiple cards'}
                  </div>
                </div>
                <select
                  value={options.multiSelectModifier}
                  onChange={(e) => onUpdateOptions({ ...options, multiSelectModifier: e.target.value as ClickModifier })}
                  className="bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  <option value="ctrl">Ctrl + {optionsTranslations?.click || 'Click'}</option>
                  <option value="shift">Shift + {optionsTranslations?.click || 'Click'}</option>
                  <option value="alt">Alt + {optionsTranslations?.click || 'Click'}</option>
                </select>
              </div>
              <div className="flex items-center justify-between py-2 px-3 rounded-lg hover:bg-gray-700/50">
                <div className="flex-1">
                  <div className="text-white text-sm font-medium">
                    {optionsTranslations?.quickTargetModifier || 'Quick Target Modifier'}
                  </div>
                  <div className="text-gray-500 text-xs">
                    {optionsTranslations?.quickTargetModifierDesc || 'Hold this key and click to quickly target an opponent card'}
                  </div>
                </div>
                <select
                  value={options.quickTargetModifier}
                  onChange={(e) => onUpdateOptions({ ...options, quickTargetModifier: e.target.value as ClickModifier })}
                  className="bg-gray-700 border border-gray-600 text-white rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  <option value="alt">Alt + {optionsTranslations?.click || 'Click'}</option>
                  <option value="shift">Shift + {optionsTranslations?.click || 'Click'}</option>
                  <option value="ctrl">Ctrl + {optionsTranslations?.click || 'Click'}</option>
                </select>
              </div>
            </div>
          </div>

          {/* Keyboard Shortcuts Section - Collapsible */}
          <div className="bg-gray-800/50 rounded-xl border border-gray-700/50">
            <button
              onClick={() => setShortcutsExpanded(!shortcutsExpanded)}
              className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-700/30 transition-colors rounded-xl"
            >
              <div className="flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-purple-400" />
                <h4 className="text-purple-400 text-sm font-semibold uppercase tracking-wider">
                  {t.duel.shortcuts.title}
                </h4>
              </div>
              <div className="flex items-center gap-2">
                {shortcutsExpanded && (
                  <button
                    onClick={(e) => { e.stopPropagation(); handleResetAll(); }}
                    className="flex items-center gap-1 px-2 py-1 text-xs text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    {t.duel.shortcuts.resetAll}
                  </button>
                )}
                {shortcutsExpanded ? (
                  <ChevronUp className="w-5 h-5 text-gray-400" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-gray-400" />
                )}
              </div>
            </button>

            {shortcutsExpanded && (
              <div className="px-4 pb-4">
                <p className="text-gray-400 text-sm mb-4 bg-gray-800/30 rounded-lg p-3 border border-gray-700/30">
                  {t.duel.shortcuts.instructions}
                </p>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="space-y-4">
                    {renderCategory(t.duel.shortcuts.inkManagement, inkShortcuts, <Droplet className="w-4 h-4" />)}
                    {renderCategory(t.duel.shortcuts.cardActions, cardShortcuts, <Layers className="w-4 h-4" />)}
                    {renderCategory(t.duel.shortcuts.gameActions, gameShortcuts, <Gamepad2 className="w-4 h-4" />)}
                    {renderCategory(t.duel.shortcuts.panelActions, panelShortcuts, <PanelLeft className="w-4 h-4" />)}
                    {renderCategory(t.duel.shortcuts.scryModalActions, scryModalShortcuts, <Search className="w-4 h-4" />)}
                  </div>
                  <div className="space-y-4">
                    {renderCategory(t.duel.shortcuts.scryActions, scryShortcuts, <Eye className="w-4 h-4" />)}
                    {renderCategory(t.duel.shortcuts.handActions, handShortcuts, <Hand className="w-4 h-4" />)}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-700 flex justify-end">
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

import { useEffect, useState, useCallback } from 'react';
import {
  ShortcutConfig,
  DuelShortcutAction,
  KeyboardShortcut,
  loadShortcuts,
  saveShortcuts,
  resetShortcuts,
  matchesShortcut,
} from '../config/duelKeyboardShortcuts';

interface UseDuelKeyboardShortcutsProps {
  enabled: boolean;
  onAction: (action: DuelShortcutAction) => void;
}

interface UseDuelKeyboardShortcutsReturn {
  shortcuts: ShortcutConfig[];
  updateShortcut: (action: DuelShortcutAction, shortcut: KeyboardShortcut) => void;
  resetToDefaults: () => void;
}

export function useDuelKeyboardShortcuts({
  enabled,
  onAction,
}: UseDuelKeyboardShortcutsProps): UseDuelKeyboardShortcutsReturn {
  const [shortcuts, setShortcuts] = useState<ShortcutConfig[]>(() => loadShortcuts());

  const updateShortcut = useCallback((action: DuelShortcutAction, shortcut: KeyboardShortcut) => {
    setShortcuts(prev => {
      const updated = prev.map(config =>
        config.action === action ? { ...config, shortcut } : config
      );
      saveShortcuts(updated);
      return updated;
    });
  }, []);

  const resetToDefaults = useCallback(() => {
    const defaults = resetShortcuts();
    setShortcuts(defaults);
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in an input or textarea
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      // Find matching shortcut
      for (const config of shortcuts) {
        if (matchesShortcut(e, config.shortcut)) {
          e.preventDefault();
          onAction(config.action);
          return;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, shortcuts, onAction]);

  return {
    shortcuts,
    updateShortcut,
    resetToDefaults,
  };
}

import { useState, useCallback, useEffect } from 'react';
import {
  SimulatorShortcuts,
  KeyboardShortcut,
  DEFAULT_SHORTCUTS,
  STORAGE_KEY,
  shortcutsEqual,
} from '../types/keyboardShortcuts';

interface UseSimulatorShortcutsReturn {
  shortcuts: SimulatorShortcuts;
  updateShortcut: (actionId: keyof SimulatorShortcuts, shortcut: KeyboardShortcut) => void;
  resetToDefaults: () => void;
  hasConflict: (actionId: keyof SimulatorShortcuts, shortcut: KeyboardShortcut) => string | null;
  isDefault: (actionId: keyof SimulatorShortcuts) => boolean;
}

function loadShortcuts(): SimulatorShortcuts {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      // Merge with defaults to handle new shortcuts added in future updates
      return { ...DEFAULT_SHORTCUTS, ...parsed };
    }
  } catch {
    // Invalid JSON, use defaults
  }
  return DEFAULT_SHORTCUTS;
}

function saveShortcuts(shortcuts: SimulatorShortcuts): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(shortcuts));
}

export function useSimulatorShortcuts(): UseSimulatorShortcutsReturn {
  const [shortcuts, setShortcuts] = useState<SimulatorShortcuts>(loadShortcuts);

  // Sync with localStorage when shortcuts change
  useEffect(() => {
    saveShortcuts(shortcuts);
  }, [shortcuts]);

  const updateShortcut = useCallback(
    (actionId: keyof SimulatorShortcuts, shortcut: KeyboardShortcut) => {
      setShortcuts((prev) => ({
        ...prev,
        [actionId]: shortcut,
      }));
    },
    []
  );

  const resetToDefaults = useCallback(() => {
    setShortcuts(DEFAULT_SHORTCUTS);
  }, []);

  /**
   * Check if a shortcut conflicts with another action
   * Returns the conflicting action ID, or null if no conflict
   */
  const hasConflict = useCallback(
    (actionId: keyof SimulatorShortcuts, shortcut: KeyboardShortcut): string | null => {
      for (const [id, existingShortcut] of Object.entries(shortcuts)) {
        if (id !== actionId && shortcutsEqual(existingShortcut, shortcut)) {
          return id;
        }
      }
      return null;
    },
    [shortcuts]
  );

  /**
   * Check if a shortcut is using its default value
   */
  const isDefault = useCallback(
    (actionId: keyof SimulatorShortcuts): boolean => {
      return shortcutsEqual(shortcuts[actionId], DEFAULT_SHORTCUTS[actionId]);
    },
    [shortcuts]
  );

  return {
    shortcuts,
    updateShortcut,
    resetToDefaults,
    hasConflict,
    isDefault,
  };
}

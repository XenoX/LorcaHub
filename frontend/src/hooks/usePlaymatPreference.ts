import { useState, useCallback, useEffect, useMemo } from 'react';
import {
  PlaymatSelection,
  PLAYMAT_STORAGE_KEY,
  LEGACY_PLAYMAT_STORAGE_KEY,
  getPlaymatById,
  getPlaymatUrl,
  getRandomPlaymat,
} from '../types/playmat.types';

interface UsePlaymatPreferenceReturn {
  selection: PlaymatSelection;
  setSelection: (selection: PlaymatSelection) => void;
  resetToDefault: () => void;
  currentPlaymatUrl: string | null;
  refreshRandomPlaymat: () => void;
}

function loadSelection(): PlaymatSelection {
  try {
    const saved = localStorage.getItem(PLAYMAT_STORAGE_KEY) ?? localStorage.getItem(LEGACY_PLAYMAT_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      // Validate the parsed data
      if (parsed.type === 'default' || parsed.type === 'random') {
        return parsed;
      }
      if (parsed.type === 'playmat' && typeof parsed.id === 'string') {
        // Verify the playmat exists
        if (getPlaymatById(parsed.id)) {
          return parsed;
        }
      }
    }
  } catch {
    // Invalid JSON, use default
  }
  return { type: 'default' };
}

function saveSelection(selection: PlaymatSelection): void {
  localStorage.setItem(PLAYMAT_STORAGE_KEY, JSON.stringify(selection));
  localStorage.removeItem(LEGACY_PLAYMAT_STORAGE_KEY);
}

export function usePlaymatPreference(): UsePlaymatPreferenceReturn {
  const [selection, setSelectionState] = useState<PlaymatSelection>(loadSelection);
  // For random mode, we store the resolved playmat ID in state (not localStorage)
  // This ensures a new random playmat is picked each game
  const [resolvedRandomId, setResolvedRandomId] = useState<string>(() => getRandomPlaymat().id);

  // Sync with localStorage when selection changes
  useEffect(() => {
    saveSelection(selection);
  }, [selection]);

  const setSelection = useCallback((newSelection: PlaymatSelection) => {
    setSelectionState(newSelection);
    // If switching to random, pick a new random playmat
    if (newSelection.type === 'random') {
      setResolvedRandomId(getRandomPlaymat().id);
    }
  }, []);

  const resetToDefault = useCallback(() => {
    setSelectionState({ type: 'default' });
  }, []);

  const refreshRandomPlaymat = useCallback(() => {
    if (selection.type === 'random') {
      setResolvedRandomId(getRandomPlaymat().id);
    }
  }, [selection.type]);

  const currentPlaymatUrl = useMemo(() => {
    if (selection.type === 'default') {
      return null;
    }

    if (selection.type === 'random') {
      const playmat = getPlaymatById(resolvedRandomId);
      return playmat ? getPlaymatUrl(playmat) : null;
    }

    // selection.type === 'playmat'
    const playmat = getPlaymatById(selection.id);
    return playmat ? getPlaymatUrl(playmat) : null;
  }, [selection, resolvedRandomId]);

  return {
    selection,
    setSelection,
    resetToDefault,
    currentPlaymatUrl,
    refreshRandomPlaymat,
  };
}

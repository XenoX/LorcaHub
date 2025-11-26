export interface KeyboardShortcut {
  key: string; // 'd', 'enter', 'arrowup', etc. (lowercase)
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
}

export interface SimulatorShortcuts {
  // Main simulator
  draw: KeyboardShortcut;
  shuffle: KeyboardShortcut;
  nextTurn: KeyboardShortcut;
  incrementLore: KeyboardShortcut;
  decrementLore: KeyboardShortcut;
  inkTopCard: KeyboardShortcut;
  newSimulation: KeyboardShortcut;
  // Mulligan
  mulliganKeep: KeyboardShortcut;
  mulliganSelected: KeyboardShortcut;
  mulliganAgain: KeyboardShortcut;
}

export const DEFAULT_SHORTCUTS: SimulatorShortcuts = {
  draw: { key: 'd' },
  shuffle: { key: 's' },
  nextTurn: { key: 'n' },
  incrementLore: { key: '+' },
  decrementLore: { key: '-' },
  inkTopCard: { key: 'e' },
  newSimulation: { key: ' ', ctrl: true },
  mulliganKeep: { key: 'enter' },
  mulliganSelected: { key: 'm' },
  mulliganAgain: { key: 'r' },
};

export const STORAGE_KEY = 'lorcahub_simulator_shortcuts';

// Special key display names
const KEY_DISPLAY_NAMES: Record<string, string> = {
  ' ': 'Space',
  'arrowup': '↑',
  'arrowdown': '↓',
  'arrowleft': '←',
  'arrowright': '→',
  'escape': 'Esc',
  'backspace': '⌫',
  'delete': 'Del',
  'tab': 'Tab',
  'enter': 'Enter',
  'capslock': 'Caps',
  'insert': 'Ins',
  'home': 'Home',
  'end': 'End',
  'pageup': 'PgUp',
  'pagedown': 'PgDn',
};

/**
 * Format a shortcut for display (e.g., "Ctrl+D", "Enter", "Space")
 */
export function formatShortcut(shortcut: KeyboardShortcut): string {
  const parts: string[] = [];

  if (shortcut.ctrl) parts.push('Ctrl');
  if (shortcut.alt) parts.push('Alt');
  if (shortcut.shift) parts.push('Shift');

  // Format the key for display
  let keyDisplay = KEY_DISPLAY_NAMES[shortcut.key.toLowerCase()];

  if (!keyDisplay) {
    if (shortcut.key.length === 1) {
      keyDisplay = shortcut.key.toUpperCase();
    } else {
      // Capitalize first letter for other special keys
      keyDisplay = shortcut.key.charAt(0).toUpperCase() + shortcut.key.slice(1);
    }
  }

  parts.push(keyDisplay);

  return parts.join('+');
}

/**
 * Check if a keyboard event matches a shortcut
 */
export function matchesShortcut(
  event: KeyboardEvent,
  shortcut: KeyboardShortcut
): boolean {
  const key = event.key.toLowerCase();

  // Handle special cases for + and - which may require shift
  const keyMatches =
    key === shortcut.key ||
    // Handle + which is Shift+= on most keyboards
    (shortcut.key === '+' && (key === '+' || key === '=')) ||
    // Handle - and _
    (shortcut.key === '-' && (key === '-' || key === '_'));

  if (!keyMatches) return false;

  // Check modifiers
  const ctrlMatches = !!shortcut.ctrl === (event.ctrlKey || event.metaKey);
  const altMatches = !!shortcut.alt === event.altKey;
  const shiftMatches = !!shortcut.shift === event.shiftKey;

  return ctrlMatches && altMatches && shiftMatches;
}

/**
 * Check if two shortcuts are equal
 */
export function shortcutsEqual(a: KeyboardShortcut, b: KeyboardShortcut): boolean {
  return (
    a.key === b.key &&
    !!a.ctrl === !!b.ctrl &&
    !!a.alt === !!b.alt &&
    !!a.shift === !!b.shift
  );
}

/**
 * Create a shortcut from a keyboard event
 */
export function shortcutFromEvent(event: KeyboardEvent): KeyboardShortcut {
  const shortcut: KeyboardShortcut = {
    key: event.key.toLowerCase(),
  };

  if (event.ctrlKey || event.metaKey) shortcut.ctrl = true;
  if (event.altKey) shortcut.alt = true;
  if (event.shiftKey) shortcut.shift = true;

  return shortcut;
}

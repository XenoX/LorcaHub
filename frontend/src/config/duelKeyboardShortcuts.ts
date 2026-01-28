// Duel keyboard shortcuts configuration

export type DuelShortcutAction =
  | 'tapInk'
  | 'untapInk'
  | 'drawCard'
  | 'endTurn'
  | 'increaseLore'
  | 'decreaseLore'
  | 'inkFromDeck'
  | 'revealTop'
  | 'shuffleDeck'
  | 'toggleChat'
  | 'toggleHistory'
  | 'toggleProbabilities'
  | 'scry1'
  | 'scry2'
  | 'scry3'
  | 'scry4'
  | 'scry5'
  | 'scry6'
  | 'scry7'
  | 'scry8'
  | 'scry9'
  // Hand card actions (when a card is selected)
  | 'handPlay'
  | 'handInkRevealed'
  | 'handInkHidden'
  | 'handDiscard'
  | 'handReveal'
  | 'handZoom'
  | 'handCancel'
  | 'handNavLeft'
  | 'handNavRight'
  // Scry modal actions (when viewing scry cards)
  | 'scryModalToHand'
  | 'scryModalToTop'
  | 'scryModalToBottom'
  | 'scryModalToInk'
  | 'scryModalToDiscard'
  | 'scryModalReveal'
  | 'scryModalCancel';

export interface KeyboardShortcut {
  key: string;
  ctrlKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  metaKey?: boolean;
}

export interface ShortcutConfig {
  action: DuelShortcutAction;
  label: string;
  description: string;
  shortcut: KeyboardShortcut;
}

export const DEFAULT_SHORTCUTS: ShortcutConfig[] = [
  {
    action: 'tapInk',
    label: 'Tap Ink',
    description: 'Tap one untapped ink',
    shortcut: { key: 'i' },
  },
  {
    action: 'untapInk',
    label: 'Untap Ink',
    description: 'Untap one tapped ink',
    shortcut: { key: 'u' },
  },
  {
    action: 'drawCard',
    label: 'Draw Card',
    description: 'Draw a card from your deck',
    shortcut: { key: 'd' },
  },
  {
    action: 'endTurn',
    label: 'End Turn',
    description: 'End your turn',
    shortcut: { key: 'e' },
  },
  {
    action: 'increaseLore',
    label: 'Increase Lore',
    description: 'Add 1 lore',
    shortcut: { key: '+' },
  },
  {
    action: 'decreaseLore',
    label: 'Decrease Lore',
    description: 'Remove 1 lore',
    shortcut: { key: '-' },
  },
  {
    action: 'inkFromDeck',
    label: 'Ink from Deck',
    description: 'Ink the top card of your deck (blind)',
    shortcut: { key: 'b' },
  },
  {
    action: 'revealTop',
    label: 'Reveal Top',
    description: 'Reveal the top card of your deck',
    shortcut: { key: 'r', shiftKey: true },
  },
  {
    action: 'shuffleDeck',
    label: 'Shuffle Deck',
    description: 'Shuffle your deck',
    shortcut: { key: 's' },
  },
  {
    action: 'toggleChat',
    label: 'Toggle Chat',
    description: 'Open/close chat panel',
    shortcut: { key: 't' },
  },
  {
    action: 'toggleHistory',
    label: 'Toggle History',
    description: 'Open/close history panel',
    shortcut: { key: 'h' },
  },
  {
    action: 'toggleProbabilities',
    label: 'Toggle Probabilities',
    description: 'Open/close probabilities panel (training mode)',
    shortcut: { key: 'p' },
  },
  {
    action: 'scry1',
    label: 'Scry 1',
    description: 'Look at top 1 card',
    shortcut: { key: '1' },
  },
  {
    action: 'scry2',
    label: 'Scry 2',
    description: 'Look at top 2 cards',
    shortcut: { key: '2' },
  },
  {
    action: 'scry3',
    label: 'Scry 3',
    description: 'Look at top 3 cards',
    shortcut: { key: '3' },
  },
  {
    action: 'scry4',
    label: 'Scry 4',
    description: 'Look at top 4 cards',
    shortcut: { key: '4' },
  },
  {
    action: 'scry5',
    label: 'Scry 5',
    description: 'Look at top 5 cards',
    shortcut: { key: '5' },
  },
  {
    action: 'scry6',
    label: 'Scry 6',
    description: 'Look at top 6 cards',
    shortcut: { key: '6' },
  },
  {
    action: 'scry7',
    label: 'Scry 7',
    description: 'Look at top 7 cards',
    shortcut: { key: '7' },
  },
  {
    action: 'scry8',
    label: 'Scry 8',
    description: 'Look at top 8 cards',
    shortcut: { key: '8' },
  },
  {
    action: 'scry9',
    label: 'Scry 9',
    description: 'Look at top 9 cards',
    shortcut: { key: '9' },
  },
  // Hand card actions
  {
    action: 'handPlay',
    label: 'Play Card',
    description: 'Play selected card from hand',
    shortcut: { key: 'p' },
  },
  {
    action: 'handInkRevealed',
    label: 'Ink (Revealed)',
    description: 'Ink selected card (visible)',
    shortcut: { key: 'i' },
  },
  {
    action: 'handInkHidden',
    label: 'Ink (Hidden)',
    description: 'Ink selected card (hidden)',
    shortcut: { key: 'h' },
  },
  {
    action: 'handDiscard',
    label: 'Discard Card',
    description: 'Discard selected card',
    shortcut: { key: 'x' },
  },
  {
    action: 'handReveal',
    label: 'Reveal Card',
    description: 'Reveal selected card to opponent',
    shortcut: { key: 'r' },
  },
  {
    action: 'handZoom',
    label: 'Zoom Card',
    description: 'Zoom on selected card',
    shortcut: { key: 'z' },
  },
  {
    action: 'handCancel',
    label: 'Cancel Selection',
    description: 'Deselect current card',
    shortcut: { key: 'Escape' },
  },
  {
    action: 'handNavLeft',
    label: 'Select Left',
    description: 'Select card to the left',
    shortcut: { key: 'ArrowLeft' },
  },
  {
    action: 'handNavRight',
    label: 'Select Right',
    description: 'Select card to the right',
    shortcut: { key: 'ArrowRight' },
  },
  // Scry modal actions
  {
    action: 'scryModalToHand',
    label: 'To Hand',
    description: 'Move selected card to hand',
    shortcut: { key: 'h' },
  },
  {
    action: 'scryModalToTop',
    label: 'To Top',
    description: 'Move selected card to top of deck',
    shortcut: { key: 't' },
  },
  {
    action: 'scryModalToBottom',
    label: 'To Bottom',
    description: 'Move selected card to bottom of deck',
    shortcut: { key: 'b' },
  },
  {
    action: 'scryModalToInk',
    label: 'To Ink',
    description: 'Move selected card to ink',
    shortcut: { key: 'i' },
  },
  {
    action: 'scryModalToDiscard',
    label: 'To Discard',
    description: 'Move selected card to discard',
    shortcut: { key: 'x' },
  },
  {
    action: 'scryModalReveal',
    label: 'Reveal Card',
    description: 'Reveal selected card to opponent',
    shortcut: { key: 'r' },
  },
  {
    action: 'scryModalCancel',
    label: 'Cancel Selection',
    description: 'Deselect current card',
    shortcut: { key: 'Escape' },
  },
];

const STORAGE_KEY = 'lorcahub_duel_shortcuts';

export function formatShortcut(shortcut: KeyboardShortcut): string {
  const parts: string[] = [];
  if (shortcut.ctrlKey) parts.push('Ctrl');
  if (shortcut.altKey) parts.push('Alt');
  if (shortcut.shiftKey) parts.push('Shift');
  if (shortcut.metaKey) parts.push('Cmd');

  // Format the key nicely
  let keyDisplay = shortcut.key;
  if (keyDisplay === ' ') keyDisplay = 'Space';
  else if (keyDisplay === 'Enter') keyDisplay = 'Enter';
  else if (keyDisplay === 'Escape') keyDisplay = 'Esc';
  else if (keyDisplay === 'ArrowUp') keyDisplay = '↑';
  else if (keyDisplay === 'ArrowDown') keyDisplay = '↓';
  else if (keyDisplay === 'ArrowLeft') keyDisplay = '←';
  else if (keyDisplay === 'ArrowRight') keyDisplay = '→';
  else if (keyDisplay.length === 1) keyDisplay = keyDisplay.toUpperCase();

  parts.push(keyDisplay);
  return parts.join(' + ');
}

export function loadShortcuts(): ShortcutConfig[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as Partial<Record<DuelShortcutAction, KeyboardShortcut>>;
      // Merge with defaults
      return DEFAULT_SHORTCUTS.map(config => ({
        ...config,
        shortcut: parsed[config.action] || config.shortcut,
      }));
    }
  } catch (e) {
    console.error('Failed to load keyboard shortcuts:', e);
  }
  return DEFAULT_SHORTCUTS;
}

export function saveShortcuts(shortcuts: ShortcutConfig[]): void {
  try {
    const toStore: Partial<Record<DuelShortcutAction, KeyboardShortcut>> = {};
    shortcuts.forEach(config => {
      toStore[config.action] = config.shortcut;
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toStore));
  } catch (e) {
    console.error('Failed to save keyboard shortcuts:', e);
  }
}

export function resetShortcuts(): ShortcutConfig[] {
  localStorage.removeItem(STORAGE_KEY);
  return DEFAULT_SHORTCUTS;
}

export function matchesShortcut(e: KeyboardEvent, shortcut: KeyboardShortcut): boolean {
  // Normalize key comparison (case-insensitive for letters)
  const eventKey = e.key.toLowerCase();
  const shortcutKey = shortcut.key.toLowerCase();

  // Handle special cases for + and = (same physical key)
  const keyMatches = eventKey === shortcutKey ||
    (shortcutKey === '+' && (eventKey === '+' || eventKey === '=')) ||
    (shortcutKey === '=' && (eventKey === '+' || eventKey === '='));

  return keyMatches &&
    !!e.ctrlKey === !!shortcut.ctrlKey &&
    !!e.shiftKey === !!shortcut.shiftKey &&
    !!e.altKey === !!shortcut.altKey &&
    !!e.metaKey === !!shortcut.metaKey;
}

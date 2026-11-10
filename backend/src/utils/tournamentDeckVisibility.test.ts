import { describe, it, expect } from 'vitest';
import { getDeckVisibility, sanitizeParticipantDeck } from './tournamentDeckVisibility';

const ongoing = (publicColors: boolean, publicDecklists: boolean) => ({
  status: 'ONGOING',
  publicColors,
  publicDecklists,
});

const participant = {
  id: 'p1',
  tournamentDeckId: 'deck-1',
  tournamentDeck: { id: 'deck-1', name: 'Secret Steel Combo', format: 'CORE', colors: ['amber', 'steel'], isValid: true },
  colors: [] as string[],
};

describe('getDeckVisibility', () => {
  it('hides everything by default during the tournament', () => {
    expect(getDeckVisibility(ongoing(false, false), false)).toEqual({ canViewDecks: false, canViewColors: false });
  });

  it('shows only colors when publicColors is enabled', () => {
    expect(getDeckVisibility(ongoing(true, false), false)).toEqual({ canViewDecks: false, canViewColors: true });
  });

  it('shows colors too when only publicDecklists is enabled', () => {
    expect(getDeckVisibility(ongoing(false, true), false)).toEqual({ canViewDecks: true, canViewColors: true });
  });

  it('shows everything to judges and once completed', () => {
    expect(getDeckVisibility(ongoing(false, false), true)).toEqual({ canViewDecks: true, canViewColors: true });
    expect(getDeckVisibility({ status: 'COMPLETED', publicColors: false, publicDecklists: false }, false))
      .toEqual({ canViewDecks: true, canViewColors: true });
  });
});

describe('sanitizeParticipantDeck', () => {
  it('keeps the participant untouched when decks are visible', () => {
    expect(sanitizeParticipantDeck(participant, { canViewDecks: true, canViewColors: true })).toBe(participant);
  });

  it('exposes only deck colors when colors are public', () => {
    const result = sanitizeParticipantDeck(participant, { canViewDecks: false, canViewColors: true });
    expect(result.colors).toEqual(['amber', 'steel']);
    expect(result.tournamentDeckId).toBeNull();
    expect(result.tournamentDeck).toBeUndefined();
    const json = JSON.stringify(result);
    expect(json).not.toContain('deck-1');
    expect(json).not.toContain('Secret Steel Combo');
  });

  it('falls back to participant colors when there is no deck', () => {
    const result = sanitizeParticipantDeck(
      { id: 'p2', tournamentDeckId: null, tournamentDeck: null, colors: ['ruby'] },
      { canViewDecks: false, canViewColors: true }
    );
    expect(result.colors).toEqual(['ruby']);
  });

  it('strips deck and colors when nothing is visible', () => {
    const result = sanitizeParticipantDeck(participant, { canViewDecks: false, canViewColors: false });
    expect(result.colors).toBeNull();
    expect(JSON.stringify(result)).not.toContain('deck-1');
    expect(JSON.stringify(result)).not.toContain('amber');
  });
});

import { describe, it, expect } from 'vitest';
import { getStandingsVisibility } from './tournamentStandingsVisibility';

const tournament = (publicStandings: boolean, liveStandings: boolean, status = 'ONGOING') => ({
  status,
  publicStandings,
  liveStandings,
});

describe('getStandingsVisibility', () => {
  it('shows live standings by default', () => {
    expect(getStandingsVisibility(tournament(true, true), false)).toBe('LIVE');
  });

  it('stops at the last completed round when live standings are off', () => {
    expect(getStandingsVisibility(tournament(true, false), false)).toBe('LAST_COMPLETED_ROUND');
  });

  it('hides standings whatever the update mode when they are not public', () => {
    expect(getStandingsVisibility(tournament(false, true), false)).toBe('HIDDEN');
    expect(getStandingsVisibility(tournament(false, false), false)).toBe('HIDDEN');
  });

  it('shows hidden standings to organizers, with the same update mode as players', () => {
    expect(getStandingsVisibility(tournament(false, true), true)).toBe('LIVE');
    expect(getStandingsVisibility(tournament(false, false), true)).toBe('LAST_COMPLETED_ROUND');
    expect(getStandingsVisibility(tournament(true, false), true)).toBe('LAST_COMPLETED_ROUND');
  });

  it('reveals standings to everybody once completed, but not when cancelled', () => {
    expect(getStandingsVisibility(tournament(false, false, 'COMPLETED'), false)).toBe('LIVE');
    expect(getStandingsVisibility(tournament(false, false, 'CANCELLED'), false)).toBe('HIDDEN');
  });
});

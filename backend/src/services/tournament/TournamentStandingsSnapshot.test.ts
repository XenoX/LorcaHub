import { describe, it, expect } from 'vitest';
import { TournamentStandingsService } from './TournamentStandingsService';

const standing = (participantId: string, overrides = {}) => ({
  id: `s-${participantId}`,
  participantId,
  // Live values, which must never show through
  matchPoints: 99,
  matchWins: 99,
  omwPercent: 0.99,
  finalPlacement: 1,
  eliminationWins: 99,
  isDropped: false,
  droppedAfterRound: null,
  ...overrides,
});

const match = (player1Id: string, player2Id: string | null, winnerId: string | null, overrides = {}) => ({
  player1Id,
  player2Id,
  winnerId,
  resultType: winnerId ? 'WIN_2_0' : null,
  status: winnerId ? 'COMPLETED' : 'IN_PROGRESS',
  isBye: false,
  ...overrides,
});

const round = (roundNumber: number, matches: any[], overrides = {}) => ({
  roundNumber,
  roundType: 'SWISS',
  eliminationRound: null,
  isPublished: true,
  matches,
  ...overrides,
});

const compute = (standings: any[], rounds: any[]) =>
  TournamentStandingsService.computeStandingsAtLastCompletedRound(
    standings,
    [...rounds].sort((a, b) => b.roundNumber - a.roundNumber),
    'BO3'
  );

const players = ['a', 'b', 'c', 'd'].map((id) => standing(id));
const round1 = round(1, [match('a', 'b', 'a'), match('c', 'd', 'd')]);

describe('computeStandingsAtLastCompletedRound', () => {
  it('shows empty records while the first round is being played', () => {
    const result = compute(players, [round(1, [match('a', 'b', 'a'), match('c', 'd', null)])]);
    for (const s of result) {
      expect(s).toMatchObject({ matchPoints: 0, matchWins: 0, omwPercent: 0, finalPlacement: null, eliminationWins: 0 });
    }
  });

  it('counts a round once its last match is completed', () => {
    const byId = new Map(compute(players, [round1]).map((s) => [s.participantId, s]));
    expect(byId.get('a')).toMatchObject({ matchPoints: 3, matchWins: 1, gameWins: 2, gameLosses: 0 });
    expect(byId.get('d')).toMatchObject({ matchPoints: 3, matchWins: 1 });
    expect(byId.get('b')).toMatchObject({ matchPoints: 0, matchLosses: 1, gameLosses: 2, omwPercent: 1 });
  });

  it('ignores the results, byes and opponents of the round in progress', () => {
    const before = compute(players, [round1]);
    const during = compute(players, [
      round1,
      round(2, [match('a', 'd', 'd'), match('b', 'c', null), match('a', null, 'a', { isBye: true, resultType: 'BYE' })]),
    ]);
    expect(during).toEqual(before);
  });

  it('keeps tied players in the same order whatever the database order', () => {
    const order = (standings: any[]) => compute(standings, [round1]).map((s) => s.participantId);
    expect(order([...players].reverse())).toEqual(order(players));
  });

  it('sorts by points', () => {
    const result = compute(players, [round1, round(2, [match('a', 'd', 'd'), match('b', 'c', 'c')])]);
    expect(result[0]).toMatchObject({ participantId: 'd', matchPoints: 6 });
    expect(result[3]).toMatchObject({ participantId: 'b', matchPoints: 0 });
  });

  it('does not count a forfeit loss after a drop', () => {
    const standings = [standing('a'), standing('b', { isDropped: true, droppedAfterRound: 1 })];
    const result = compute(standings, [round(2, [match('a', 'b', 'a', { resultType: 'WIN_BY_FORFEIT' })])]);
    expect(result.find((s) => s.participantId === 'b')).toMatchObject({ matchLosses: 0, isDropped: true });
  });

  it('reveals top cut placements only once the elimination round is over', () => {
    const semis = (second: string | null) =>
      round(2, [match('a', 'b', 'a'), match('c', 'd', second)], {
        roundType: 'ELIMINATION',
        eliminationRound: 'SEMIFINALS',
      });

    expect(compute(players, [round1, semis(null)]).every((s) => s.finalPlacement === null)).toBe(true);

    const done = new Map(compute(players, [round1, semis('d')]).map((s) => [s.participantId, s]));
    expect(done.get('b')).toMatchObject({ finalPlacement: 3, eliminationLosses: 1 });
    expect(done.get('c')).toMatchObject({ finalPlacement: 3, eliminationLosses: 1 });
  });
});

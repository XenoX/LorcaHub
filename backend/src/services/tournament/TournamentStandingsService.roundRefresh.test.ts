import { describe, it, expect, vi, beforeEach } from 'vitest';

// Base de données en mémoire, limitée à ce que le recalcul du classement utilise
type Round = { id: string; tournamentId: string; roundNumber: number; roundType: 'SWISS' | 'ELIMINATION'; isPublished: boolean };
type Match = {
  id: string;
  tournamentId: string;
  roundId: string;
  player1Id: string;
  player2Id: string | null;
  isBye: boolean;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
  resultType: string | null;
  winnerId: string | null;
};
type Standing = {
  id: string;
  tournamentId: string;
  participantId: string;
  matchPoints: number;
  matchWins: number;
  matchLosses: number;
  matchDraws: number;
  gameWins: number;
  gameLosses: number;
  omwPercent: number;
  gwPercent: number;
  ogwPercent: number;
  isDropped: boolean;
  droppedAfterRound: number | null;
};

const db = vi.hoisted(() => ({
  rounds: [] as any[],
  matches: [] as any[],
  standings: [] as any[],
  participants: [] as any[],
}));

const applyData = (target: any, data: any) => {
  for (const [key, value] of Object.entries(data)) {
    if (value && typeof value === 'object' && 'increment' in (value as any)) {
      target[key] += (value as any).increment;
    } else {
      target[key] = value;
    }
  }
  return target;
};

const matchesWhere = (m: any, where: any) =>
  (!where.tournamentId || m.tournamentId === where.tournamentId) &&
  (!where.status || m.status === where.status) &&
  (!where.roundId?.in || where.roundId.in.includes(m.roundId));

vi.mock('../../config/database', () => ({
  prisma: {
    tournamentRound: {
      findMany: async ({ where }: any) =>
        db.rounds
          .filter(
            (r) =>
              r.tournamentId === where.tournamentId &&
              (!where.roundType || r.roundType === where.roundType) &&
              (where.isPublished === undefined || r.isPublished === where.isPublished)
          )
          .map((r) => ({ ...r, matches: db.matches.filter((m) => m.roundId === r.id) })),
      findUnique: async ({ where }: any) => {
        const r = db.rounds.find((round) => round.id === where.id);
        return r ? { ...r, matches: db.matches.filter((m) => m.roundId === r.id) } : null;
      },
    },
    tournamentMatch: {
      findMany: async ({ where }: any) => db.matches.filter((m) => matchesWhere(m, where)),
      findUnique: async ({ where }: any) => {
        const m = db.matches.find((match) => match.id === where.id);
        if (!m) return null;
        const round = db.rounds.find((r) => r.id === m.roundId);
        return { ...m, tournament: { matchFormat: 'BO3' }, round };
      },
    },
    tournamentParticipant: {
      findFirst: async ({ where }: any) => db.participants.find((p) => p.id === where.id) ?? null,
    },
    tournamentStanding: {
      findMany: async ({ where }: any) => db.standings.filter((s) => s.tournamentId === where.tournamentId),
      findUnique: async ({ where }: any) => db.standings.find((s) => s.id === where.id) ?? null,
      upsert: async ({ where }: any) => db.standings.find((s) => s.participantId === where.participantId),
      update: async ({ where, data }: any) => applyData(db.standings.find((s) => s.id === where.id), data),
      updateMany: async ({ where, data }: any) => {
        db.standings.filter((s) => s.tournamentId === where.tournamentId).forEach((s) => applyData(s, data));
      },
    },
    $transaction: async (operations: Promise<unknown>[]) => Promise.all(operations),
  },
}));

import { TournamentStandingsService } from './TournamentStandingsService';

const T = 'tournament-1';

const addPlayers = (...ids: string[]) => {
  for (const id of ids) {
    db.participants.push({ id, tournamentId: T, role: 'PLAYER' });
    db.standings.push({
      id: `standing-${id}`,
      tournamentId: T,
      participantId: id,
      matchPoints: 0,
      matchWins: 0,
      matchLosses: 0,
      matchDraws: 0,
      gameWins: 0,
      gameLosses: 0,
      omwPercent: 0,
      gwPercent: 0,
      ogwPercent: 0,
      isDropped: false,
      droppedAfterRound: null,
    } satisfies Standing);
  }
};

const addRound = (id: string, roundNumber: number, opts: Partial<Round> = {}) => {
  db.rounds.push({ id, tournamentId: T, roundNumber, roundType: 'SWISS', isPublished: true, ...opts } satisfies Round);
};

const addMatch = (id: string, roundId: string, player1Id: string, player2Id: string | null) => {
  const isBye = player2Id === null;
  db.matches.push({
    id,
    tournamentId: T,
    roundId,
    player1Id,
    player2Id,
    isBye,
    status: isBye ? 'COMPLETED' : 'IN_PROGRESS',
    resultType: isBye ? 'BYE' : null,
    winnerId: isBye ? player1Id : null,
  } satisfies Match);
};

const report = (matchId: string, winnerId: string) => {
  const match = db.matches.find((m) => m.id === matchId)!;
  Object.assign(match, { status: 'COMPLETED', resultType: 'WIN_2_0', winnerId });
};

const points = (participantId: string) => db.standings.find((s) => s.participantId === participantId)!.matchPoints;
const standing = (participantId: string) => db.standings.find((s) => s.participantId === participantId)!;

describe('TournamentStandingsService - ranking refreshed per complete round', () => {
  beforeEach(() => {
    db.rounds.length = 0;
    db.matches.length = 0;
    db.standings.length = 0;
    db.participants.length = 0;
  });

  it('does not move the ranking until every match of the round has a result', async () => {
    addPlayers('A', 'B', 'C', 'D');
    addRound('r1', 1);
    addMatch('m1', 'r1', 'A', 'B');
    addMatch('m2', 'r1', 'C', 'D');

    report('m1', 'A');
    expect(await TournamentStandingsService.refreshStandingsIfRoundCompleted('r1')).toBe(false);
    expect(points('A')).toBe(0);

    report('m2', 'D');
    expect(await TournamentStandingsService.refreshStandingsIfRoundCompleted('r1')).toBe(true);
    expect(points('A')).toBe(3);
    expect(points('B')).toBe(0);
    expect(points('C')).toBe(0);
    expect(points('D')).toBe(3);
    expect(standing('A').matchWins).toBe(1);
    expect(standing('A').gameWins).toBe(2);
  });

  it('counts a bye only once the rest of its round is complete', async () => {
    addPlayers('A', 'B', 'C');
    addRound('r1', 1);
    addMatch('m1', 'r1', 'A', 'B');
    addMatch('bye', 'r1', 'C', null);

    expect(await TournamentStandingsService.refreshStandingsIfRoundCompleted('r1')).toBe(false);
    expect(points('C')).toBe(0);

    report('m1', 'B');
    expect(await TournamentStandingsService.refreshStandingsIfRoundCompleted('r1')).toBe(true);
    expect(points('C')).toBe(3);
    expect(points('B')).toBe(3);
  });

  it('ignores the results of a round still in progress when recalculating', async () => {
    addPlayers('A', 'B', 'C', 'D');
    addRound('r1', 1);
    addMatch('m1', 'r1', 'A', 'B');
    addMatch('m2', 'r1', 'C', 'D');
    report('m1', 'A');
    report('m2', 'C');

    addRound('r2', 2);
    addMatch('m3', 'r2', 'A', 'C');
    addMatch('m4', 'r2', 'B', 'D');
    report('m3', 'C'); // ronde 2 en cours : m4 n'a pas de résultat

    await TournamentStandingsService.recalculateAllStandings(T);

    expect(points('A')).toBe(3);
    expect(points('C')).toBe(3);
    // OMW% de A : seulement B (ronde 1), pas C (ronde 2 en cours) → MWP de B = max(0, 1/3)
    expect(standing('A').omwPercent).toBeCloseTo(1 / 3);
  });

  it('ignores unpublished and elimination rounds', async () => {
    addPlayers('A', 'B');
    addRound('r1', 1, { isPublished: false });
    addMatch('m1', 'r1', 'A', 'B');
    report('m1', 'A');
    addRound('top', 2, { roundType: 'ELIMINATION' });
    addMatch('m2', 'top', 'A', 'B');
    report('m2', 'B');

    expect(await TournamentStandingsService.refreshStandingsIfRoundCompleted('r1')).toBe(false);
    expect(await TournamentStandingsService.refreshStandingsIfRoundCompleted('top')).toBe(false);

    await TournamentStandingsService.recalculateAllStandings(T);
    expect(points('A')).toBe(0);
    expect(points('B')).toBe(0);
  });

  it('goes back to the previous complete rounds when a round becomes incomplete again', async () => {
    addPlayers('A', 'B', 'C', 'D');
    addRound('r1', 1);
    addMatch('m1', 'r1', 'A', 'B');
    addMatch('m2', 'r1', 'C', 'D');
    report('m1', 'A');
    report('m2', 'C');
    addRound('r2', 2);
    addMatch('m3', 'r2', 'A', 'C');
    addMatch('m4', 'r2', 'B', 'D');
    report('m3', 'A');
    report('m4', 'B');
    await TournamentStandingsService.recalculateAllStandings(T);
    expect(points('A')).toBe(6);

    // Ex. : undrop qui remet un forfait de la ronde 2 en attente
    Object.assign(db.matches.find((m) => m.id === 'm4')!, { status: 'PENDING', resultType: null, winnerId: null });
    await TournamentStandingsService.recalculateAllStandings(T);

    expect(points('A')).toBe(3);
    expect(points('B')).toBe(0);
  });
});

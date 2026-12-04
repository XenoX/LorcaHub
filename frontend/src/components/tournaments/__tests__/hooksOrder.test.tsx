/**
 * Regression tests: these components used to declare hooks after an early return, so React
 * threw "Rendered more hooks than during the previous render" when the early-return condition
 * flipped between two renders (e.g. a tournament entering its top cut while the page is open).
 */
import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { StandingsView } from '../StandingsView';
import { TournamentStatsView } from '../TournamentStatsView';
import { BracketView } from '../BracketView';
import { DuelOpponentArea } from '../../duel/DuelOpponentArea';
import type { OpponentState } from '../../../types/duel.types';
import type { Tournament, TournamentRound, TournamentStanding } from '../../../types/tournament.types';
import { ParticipantRole, ParticipantStatus } from '../../../types/tournament.types';

vi.mock('../../../i18n/LanguageContext', async () => {
  const { translations } = await vi.importActual<typeof import('../../../i18n/translations')>('../../../i18n/translations');
  return {
    useLanguage: () => ({ t: translations.fr, language: 'fr', setLanguage: vi.fn() }),
    useTranslation: () => translations.fr,
  };
});

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({ user: null, isAuthenticated: false }),
}));

const wrap = (node: ReactNode) => (
  <QueryClientProvider client={new QueryClient()}>
    <MemoryRouter>{node}</MemoryRouter>
  </QueryClientProvider>
);

/** Render, then re-render with new props: throws if the number of hooks changed. */
function renderTransition(first: ReactNode, second: ReactNode) {
  const { rerender } = render(wrap(first));
  rerender(wrap(second));
}

const standing = (id: string, finalPlacement: number | null): TournamentStanding => ({
  id: `s-${id}`,
  tournamentId: 't1',
  participantId: id,
  matchPoints: 9,
  matchWins: 3,
  matchLosses: 0,
  matchDraws: 0,
  gameWins: 6,
  gameLosses: 1,
  omwPercent: 0.5,
  gwPercent: 0.6,
  ogwPercent: 0.5,
  isDropped: false,
  droppedAfterRound: null,
  finalPlacement,
  eliminationWins: finalPlacement ? 1 : 0,
  eliminationLosses: 0,
  createdAt: new Date(),
  updatedAt: new Date(),
});

describe('hooks are called unconditionally', () => {
  it('StandingsView: Hybrid tournament entering its top cut', () => {
    const props = { tournamentStatus: 'IN_PROGRESS', tournamentStructure: 'HYBRID' } as const;
    expect(() =>
      renderTransition(
        <StandingsView {...(props as any)} standings={[standing('p1', null), standing('p2', null)]} />,
        <StandingsView {...(props as any)} standings={[standing('p1', 1), standing('p2', 2)]} />
      )
    ).not.toThrow();
  });

  it('TournamentStatsView: first player registering deck colors', () => {
    const player = {
      id: 'p1',
      role: ParticipantRole.PLAYER,
      status: ParticipantStatus.APPROVED,
      colors: ['Amber', 'Steel'],
    };
    expect(() =>
      renderTransition(
        <TournamentStatsView tournament={{ participants: [] } as unknown as Tournament} />,
        <TournamentStatsView tournament={{ participants: [player] } as unknown as Tournament} />
      )
    ).not.toThrow();
  });

  it('BracketView: first elimination round created', () => {
    const round = {
      id: 'r1',
      roundNumber: 4,
      roundType: 'ELIMINATION',
      eliminationRound: 'FINALS',
    } as unknown as TournamentRound;
    expect(() =>
      renderTransition(
        <BracketView rounds={[]} matches={[]} canManage={false} />,
        <BracketView rounds={[round]} matches={[]} canManage={false} />
      )
    ).not.toThrow();
  });

  it('DuelOpponentArea: opponent state received after the first renders', () => {
    const opponent: OpponentState = {
      deck: [], hand: [], board: [], inkZone: [], discard: [], lore: 0, deckCount: 60, handCount: 7,
    };
    expect(() =>
      renderTransition(<DuelOpponentArea opponentState={null} />, <DuelOpponentArea opponentState={opponent} />)
    ).not.toThrow();
  });
});

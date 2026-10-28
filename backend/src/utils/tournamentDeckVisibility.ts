/**
 * Who can see what about a tournament participant's deck.
 *
 * - Decklist visible: tournament completed, publicDecklists enabled, or staff judge.
 * - Colors visible: whenever the decklist is visible, or publicColors enabled.
 *
 * When only colors are visible, the deck (id, name, format...) is stripped from
 * the payload so clients cannot find the list, and the deck colors are exposed
 * through `participant.colors` instead.
 */

export interface DeckVisibility {
  canViewDecks: boolean;
  canViewColors: boolean;
}

export function getDeckVisibility(
  tournament: { status: string; publicDecklists: boolean; publicColors: boolean },
  isStaffJudge: boolean
): DeckVisibility {
  const canViewDecks = tournament.status === 'COMPLETED' || tournament.publicDecklists || isStaffJudge;
  const canViewColors = canViewDecks || tournament.publicColors;
  return { canViewDecks, canViewColors };
}

type ParticipantDeckFields = {
  tournamentDeck?: { colors?: string[] | null } | null;
  tournamentDeckId?: string | null;
  colors?: string[] | null;
};

export function sanitizeParticipantDeck<P extends ParticipantDeckFields>(
  participant: P,
  visibility: DeckVisibility
) {
  if (visibility.canViewDecks) return participant;

  const { tournamentDeck, tournamentDeckId: _deckId, colors, ...rest } = participant;

  let visibleColors: string[] | null = null;
  if (visibility.canViewColors) {
    const deckColors = tournamentDeck?.colors;
    visibleColors = deckColors && deckColors.length > 0 ? deckColors : colors ?? [];
  }

  return {
    ...rest,
    tournamentDeckId: null,
    tournamentDeck: undefined,
    colors: visibleColors,
  };
}

import { useState } from 'react';
import { Trophy, Edit2, AlertTriangle, Layers, Clock, Plus, StickyNote } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Avatar } from '../common/Avatar';
import { ColorIcons } from '../cards/ColorIcon';
import { ResultModal } from './ResultModal';
import { EditMatchModal } from './EditMatchModal';
import { MatchIncidentModal } from './MatchIncidentModal';
import { DecklistViewModal } from './DecklistViewModal';
import { TimeExtensionModal } from './TimeExtensionModal';
import type { TournamentMatch, Tournament, TournamentRound } from '../../types/tournament.types';
import { TournamentMatchStatus, TournamentStatus, MatchResultType, MatchFormat, RoundType, TournamentStructure, TournamentRole, ParticipantRole } from '../../types/tournament.types';
import { tournamentService } from '../../services/tournamentService';
import { useTranslation } from '../../i18n/LanguageContext';

interface MatchesTableProps {
  matches: TournamentMatch[];
  tournament: Tournament;
  currentUserId: string | undefined;
  currentUserRole?: string;
  canEdit: boolean;
  canReportResults?: boolean; // If true, can report match results (judges, head judges, admin)
  canViewDecklists?: boolean; // If true, show deck icon for judges/head judge
  canAddTimeExtension?: boolean; // If true, show time extension button (for judges)
  round?: TournamentRound;
  onResultReported?: () => void;
  onMatchEdited?: () => void;
  staffNotesMap?: Map<string, string>;
  isFiltered?: boolean; // If true, hide "missing players" warning (visual filter active)
  onPlayerClick?: (playerName: string) => void; // Callback when clicking on a player name
}

export function MatchesTable({
  matches,
  tournament,
  currentUserId,
  currentUserRole,
  canEdit,
  canReportResults = canEdit,
  canViewDecklists = false,
  canAddTimeExtension: canAddTimeExtensionProp = false,
  round,
  staffNotesMap,
  onResultReported,
  onMatchEdited,
  isFiltered = false,
  onPlayerClick
}: MatchesTableProps) {
  const t = useTranslation();
  const [selectedMatch, setSelectedMatch] = useState<TournamentMatch | null>(null);
  const [showResultModal, setShowResultModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showIncidentModal, setShowIncidentModal] = useState(false);
  const [selectedIncidentMatch, setSelectedIncidentMatch] = useState<TournamentMatch | null>(null);
  const [openInOverrideMode, setOpenInOverrideMode] = useState(false);
  const [showDecklistModal, setShowDecklistModal] = useState(false);
  const [selectedDecklistInfo, setSelectedDecklistInfo] = useState<{ tournamentDeckId: string; playerName: string } | null>(null);
  const [showTimeExtensionModal, setShowTimeExtensionModal] = useState(false);
  const [selectedMatchForExtension, setSelectedMatchForExtension] = useState<TournamentMatch | null>(null);

  // Fetch all rounds to determine if this is the first elimination round
  const { data: allRounds = [] } = useQuery({
    queryKey: ['rounds', tournament.id],
    queryFn: () => tournamentService.getRounds(tournament.id),
    enabled: !!tournament.id,
  });

  // Fetch standings to check for dropped players
  const { data: standings = [] } = useQuery({
    queryKey: ['standings', tournament.id],
    queryFn: () => tournamentService.getStandings(tournament.id),
    enabled: tournament.status === 'ONGOING' || tournament.status === 'COMPLETED',
  });

  // Fetch tournament incidents for admins/judges (full details)
  // WebSocket handles real-time updates via useTournamentSocket
  const { data: tournamentIncidents = [] } = useQuery({
    queryKey: ['tournaments', tournament.id, 'incidents'],
    queryFn: () => tournamentService.getTournamentIncidents(tournament.id),
    enabled: canEdit && !!currentUserId, // Only fetch if user is admin/judge
  });

  // Check if user is a participant
  const isParticipant = !!currentUserId && (
    !!tournament.userParticipation ||
    tournament.participants?.some(p => p.userId === currentUserId)
  );

  // Fetch match IDs with incidents for regular players
  // WebSocket handles real-time updates via useTournamentSocket
  const { data: playerMatchIncidents = [] } = useQuery({
    queryKey: ['tournaments', tournament.id, 'my-incidents'],
    queryFn: () => tournamentService.getMyMatchIncidents(tournament.id),
    enabled: !canEdit && isParticipant, // Only fetch if user is a participant
  });

  // Check if a match has unresolved incidents
  const hasUnresolvedIncidents = (match: TournamentMatch): boolean => {
    if (canEdit) {
      // For admins: check in full incidents list
      return tournamentIncidents.some(incident => incident.match?.id === match.id && !incident.resolved);
    } else {
      // For players: check in match IDs list
      return playerMatchIncidents.includes(match.id);
    }
  };

  // Detect duplicate players in the round
  const getDuplicatePlayers = (): Set<string> => {
    const playerCounts = new Map<string, number>();
    const duplicates = new Set<string>();

    matches.forEach(match => {
      if (match.player1Id) {
        const count = (playerCounts.get(match.player1Id) || 0) + 1;
        playerCounts.set(match.player1Id, count);
        if (count > 1) {
          duplicates.add(match.player1Id);
        }
      }
      if (match.player2Id) {
        const count = (playerCounts.get(match.player2Id) || 0) + 1;
        playerCounts.set(match.player2Id, count);
        if (count > 1) {
          duplicates.add(match.player2Id);
        }
      }
    });

    return duplicates;
  };

  // Detect players without matches in the round
  const getMissingPlayers = () => {
    // Get all approved players from tournament
    const approvedPlayers = tournament.participants?.filter(
      p => p.role === 'PLAYER' && p.status === 'APPROVED'
    ) || [];

    // Get set of players in this round (player1Id/player2Id are now participantIds)
    const playersInRound = new Set<string>();
    matches.forEach(match => {
      if (match.player1Id) playersInRound.add(match.player1Id);
      if (match.player2Id) playersInRound.add(match.player2Id);
    });

    // Find players not in round, excluding dropped players
    return approvedPlayers.filter(p => {
      // Skip if player is in the round (compare participant.id with participantId in match)
      if (playersInRound.has(p.id)) return false;

      // Check if player is dropped (only if we have standings data)
      const playerStanding = standings.find(s => s.participantId === p.id);
      if (playerStanding?.isDropped) return false;

      return true;
    });
  };

  const duplicatePlayers = getDuplicatePlayers();
  const missingPlayers = getMissingPlayers();

  // Check if a player is dropped (playerId is now participantId)
  const isPlayerDropped = (participantId: string | null): boolean => {
    if (!participantId) return false;
    const playerStanding = standings.find(s => s.participantId === participantId);
    return playerStanding?.isDropped || false;
  };

  // Check if this is an elimination round
  const isEliminationRound = round?.roundType === RoundType.ELIMINATION;

  // Helper function to check if the current round is the first elimination round
  const isFirstEliminationRound = (matchRound: TournamentMatch['round']): boolean => {
    if (!matchRound || matchRound.roundType !== RoundType.ELIMINATION) {
      return false;
    }

    // Find all elimination rounds
    const eliminationRounds = allRounds
      .filter(r => r.roundType === RoundType.ELIMINATION)
      .sort((a, b) => a.roundNumber - b.roundNumber);

    // Check if this is the first elimination round
    return eliminationRounds.length > 0 && eliminationRounds[0].id === matchRound.id;
  };

  // Helper function to check if this is the first round of a SINGLE_ELIMINATION tournament
  const isFirstRoundOfSingleElimination = (): boolean => {
    if (tournament.structure !== TournamentStructure.SINGLE_ELIMINATION) {
      return false;
    }

    // For SINGLE_ELIMINATION tournaments, check if this is the first round (roundNumber === 1)
    return round?.roundNumber === 1;
  };

  const canEditMatch = (match: TournamentMatch): boolean => {
    if (!currentUserId || !canEdit) return false;

    // ADMIN can always edit
    if (currentUserRole === 'ADMIN') return true;

    // Can only edit before round is published
    if (match.round?.isPublished) return false;

    // For elimination rounds, can only edit the first elimination round
    if (match.round?.roundType === RoundType.ELIMINATION && !isFirstEliminationRound(match.round)) {
      return false;
    }

    return true;
  };

  const canReportResult = (match: TournamentMatch): boolean => {
    // Only admins/TO/judges can report results
    if (!canReportResults || !currentUserId) return false;

    // Cannot report for BYE matches
    if (match.isBye) return false;

    // Can only report for PENDING or IN_PROGRESS matches
    if (match.status !== TournamentMatchStatus.PENDING && match.status !== TournamentMatchStatus.IN_PROGRESS) {
      return false;
    }

    // Must have both players
    if (!match.player1Id || !match.player2Id) return false;

    return true;
  };

  const canOverrideResult = (match: TournamentMatch): boolean => {
    if (!currentUserId) return false;
    // Cannot override BYE matches
    if (match.isBye) return false;
    // Can only override completed matches that have canBeOverridden flag
    if (match.status !== TournamentMatchStatus.COMPLETED || !match.canBeOverridden) return false;

    // ADMIN can always override
    if (currentUserRole === 'ADMIN') return true;

    // Only Creator and staff ADMIN/HEAD_JUDGE can override (NOT regular judges)
    const isCreator = tournament.creatorId === currentUserId;
    const staffEntry = tournament.staff?.find(s => s.userId === currentUserId);
    const isStaffAdmin = staffEntry?.roles?.includes(TournamentRole.ADMIN) ?? false;
    const isStaffHeadJudge = staffEntry?.roles?.includes(TournamentRole.HEAD_JUDGE) ?? false;

    return isCreator || isStaffAdmin || isStaffHeadJudge;
  };

  const getResultBadge = (match: TournamentMatch) => {
    if (match.isBye) {
      return <span className="text-sm text-green-400">{t.tournaments.matches.bye}</span>;
    }

    if (!match.resultType) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-700/30 text-gray-400">
          {t.tournaments.matches.pending}
        </span>
      );
    }

    // Victoire par forfait - badge spécial avec couleur orange
    if (match.resultType === MatchResultType.WIN_BY_FORFEIT) {
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-900/30 text-orange-400">
          {t.tournaments.matches.forfeit}
        </span>
      );
    }

    // For Swiss rounds, show full score with draws: wins-losses-draws
    // For Elimination rounds, show simple score: wins-losses
    const isSwissRound = round?.roundType === RoundType.SWISS;

    // Get draw count for intentional draw based on match format
    const getDrawCount = (): string => {
      switch (tournament.matchFormat) {
        case MatchFormat.BO1: return '0-0-1';
        case MatchFormat.BO3: return '0-0-3';
        case MatchFormat.BO5: return '0-0-5';
        default: return '0-0-3';
      }
    };

    // Score labels in format "winnerWins-loserWins-draws" for Swiss, "winnerWins-loserWins" for Elimination
    const resultLabels: Record<MatchResultType, string> = {
      // Best of 1
      [MatchResultType.WIN_1_0]: isSwissRound ? '1-0-0' : '1-0',
      // Best of 3 - Complets
      [MatchResultType.WIN_2_0]: isSwissRound ? '2-0-0' : '2-0',
      [MatchResultType.WIN_2_1]: isSwissRound ? '2-1-0' : '2-1',
      // Best of 3 - Incomplets
      [MatchResultType.WIN_1_0_INCOMPLETE]: isSwissRound ? '1-0-0' : '1-0',
      [MatchResultType.WIN_1_1_INCOMPLETE]: isSwissRound ? '1-1-0' : '1-1',
      [MatchResultType.WIN_1_1_DRAW]: isSwissRound ? '1-1-1' : '1-1',
      // Best of 5 - Complets
      [MatchResultType.WIN_3_0]: isSwissRound ? '3-0-0' : '3-0',
      [MatchResultType.WIN_3_1]: isSwissRound ? '3-1-0' : '3-1',
      [MatchResultType.WIN_3_2]: isSwissRound ? '3-2-0' : '3-2',
      // Best of 5 - Incomplets
      [MatchResultType.WIN_1_0_INCOMPLETE_BO5]: isSwissRound ? '1-0-0' : '1-0',
      [MatchResultType.WIN_2_0_INCOMPLETE]: isSwissRound ? '2-0-0' : '2-0',
      [MatchResultType.WIN_2_1_INCOMPLETE]: isSwissRound ? '2-1-0' : '2-1',
      [MatchResultType.WIN_2_2_DRAW]: isSwissRound ? '2-2-1' : '2-2',
      // Autres
      [MatchResultType.DRAW]: isSwissRound ? getDrawCount() : '0-0',
      [MatchResultType.BYE]: t.tournaments.matches.bye,
      [MatchResultType.WIN_BY_FORFEIT]: t.tournaments.matches.forfeit,
    };

    const baseLabel = resultLabels[match.resultType];

    // Format score as player1-player2 (swap if player2 won)
    const formatScoreForDisplay = (score: string): string => {
      // If player2 won, swap the first two numbers
      if (match.winnerId === match.player2Id) {
        const parts = score.split('-');
        if (parts.length >= 2) {
          // Swap first two parts (winner wins <-> loser wins), keep draws if present
          return [parts[1], parts[0], ...parts.slice(2)].join('-');
        }
      }
      return score;
    };

    return (
      <span className="text-sm font-medium text-white">
        {formatScoreForDisplay(baseLabel)}
      </span>
    );
  };

  const handleReportClick = (match: TournamentMatch) => {
    setSelectedMatch(match);
    setOpenInOverrideMode(false);
    setShowResultModal(true);
  };

  const handleOverrideClick = (match: TournamentMatch) => {
    setSelectedMatch(match);
    setOpenInOverrideMode(true);
    setShowResultModal(true);
  };

  const handleEditClick = (match: TournamentMatch) => {
    setSelectedMatch(match);
    setShowEditModal(true);
  };

  const handleResultReported = () => {
    setShowResultModal(false);
    setSelectedMatch(null);
    onResultReported?.();
  };

  const handleMatchEdited = () => {
    setShowEditModal(false);
    setSelectedMatch(null);
    onMatchEdited?.();
  };

  // Get tournament deck ID for a player (playerId is now participantId)
  const getPlayerTournamentDeckId = (participantId: string | null): string | undefined => {
    if (!participantId) return undefined;
    const participant = tournament.participants?.find(
      p => p.id === participantId && p.role === ParticipantRole.PLAYER
    );
    return participant?.tournamentDeckId;
  };

  // Get tournament deck colors for a player (or participant colors if no deck)
  // playerId is now participantId
  const getPlayerDeckColors = (participantId: string | null): string[] | undefined => {
    if (!participantId) return undefined;
    const participant = tournament.participants?.find(
      p => p.id === participantId && p.role === ParticipantRole.PLAYER
    );
    // Return deck colors if available, otherwise participant colors
    return participant?.tournamentDeck?.colors || (participant?.colors && participant.colors.length > 0 ? participant.colors : undefined);
  };

  // Check if colors should be visible (for colors-only mode)
  const canViewColors = tournament.status === TournamentStatus.COMPLETED ||
    tournament.publicColors ||
    canViewDecklists; // Judges can always see

  // Handle deck icon click
  const handleViewDecklist = (playerId: string | null, playerName: string) => {
    const tournamentDeckId = getPlayerTournamentDeckId(playerId);
    if (tournamentDeckId) {
      setSelectedDecklistInfo({ tournamentDeckId, playerName });
      setShowDecklistModal(true);
    }
  };

  // Handle add time extension click
  const handleAddTimeExtension = (match: TournamentMatch) => {
    setSelectedMatchForExtension(match);
    setShowTimeExtensionModal(true);
  };

  // Check if can add time extension to a match
  const canAddTimeExtension = (match: TournamentMatch): boolean => {
    if (!canAddTimeExtensionProp) return false;
    if (match.status === TournamentMatchStatus.COMPLETED) return false;
    if (match.isBye) return false;
    if (!round?.isPublished) return false;
    return true;
  };

  // Helper function to get player display name (handles deleted users)
  const getPlayerDisplayName = (player: { username?: string | null; discordUsername?: string | null } | null | undefined): string => {
    if (!player) return '-';
    if (player.username) return player.username;
    if (player.discordUsername) return player.discordUsername;
    return t.tournaments.matches.deletedUser || '[Deleted user]';
  };

  // Check if a player is a deleted user
  const isDeletedUser = (player: { username?: string | null; discordUsername?: string | null } | null | undefined): boolean => {
    if (!player) return false;
    return !player.username && !player.discordUsername;
  };

  if (matches.length === 0) {
    return (
      <div className="text-center py-12 text-gray-400">
        {t.tournaments.matches.noMatches}
      </div>
    );
  }

  return (
    <>
      {/* Warning for duplicate players */}
      {duplicatePlayers.size > 0 && (
        <div className="mb-4 p-4 bg-red-900/20 border border-red-700 rounded-lg">
          <div className="flex items-start gap-3">
            <div className="text-red-400 text-xl">⚠️</div>
            <div>
              <p className="text-red-300 font-medium">{t.tournaments.matches.pairingErrorTitle}</p>
              <p className="text-red-200 text-sm mt-1">
                {t.tournaments.matches.pairingErrorMessage}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Warning for missing players (admin only, for Swiss rounds and first round of Single Elimination tournaments) */}
      {canEdit && !isFiltered && missingPlayers.length > 0 && (!isEliminationRound || isFirstRoundOfSingleElimination()) && (
        <div className="mb-4 p-4 bg-orange-900/20 border border-orange-700 rounded-lg">
          <div className="flex items-start gap-3">
            <div className="text-orange-400 text-xl">⚠️</div>
            <div className="flex-1">
              <p className="text-orange-300 font-medium">{t.tournaments.matches.missingPlayersTitle}</p>
              <p className="text-orange-200 text-sm mt-1">
                {t.tournaments.matches.missingPlayersMessage.replace('{count}', missingPlayers.length.toString())}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {missingPlayers.map((participant) => (
                  <div
                    key={participant.id}
                    className="inline-flex items-center gap-2 px-3 py-1.5 bg-orange-800/30 border border-orange-600 rounded-lg"
                  >
                    <Avatar
                      src={participant.isManual ? null : participant.user?.avatar}
                      alt={participant.isManual ? participant.pseudo : (participant.user?.username || participant.user?.discordUsername || 'Player')}
                      size="sm"
                    />
                    <span className="text-orange-200 text-sm font-medium">
                      {participant.isManual ? participant.pseudo : (participant.user?.username || participant.user?.discordUsername)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-max">
          <thead>
            <tr className="border-b border-gray-800">
              <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">{t.tournaments.matches.table}</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">{t.tournaments.matches.player1}</th>
              <th className="text-center py-3 px-4 text-sm font-medium text-gray-400">{t.tournaments.matches.vs}</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-gray-400">{t.tournaments.matches.player2}</th>
              <th className="text-center py-3 px-4 text-sm font-medium text-gray-400">{t.tournaments.matches.result}</th>
              <th className="text-center py-3 px-4 text-sm font-medium text-gray-400">Lore</th>
              {(canEdit || canReportResults || canAddTimeExtensionProp) && tournament.status !== TournamentStatus.COMPLETED && (
                <th className="text-right py-3 px-4 text-sm font-medium text-gray-400">{t.tournaments.matches.actions}</th>
              )}
            </tr>
          </thead>
          <tbody>
            {matches.map((match) => (
              <tr
                key={match.id}
                className={`border-b border-gray-800 hover:bg-gray-700/40 transition-colors ${hasUnresolvedIncidents(match) ? 'bg-orange-900/20 border-orange-700' : ''}`}
              >
                {/* Table Number */}
                <td className="py-3 px-4">
                  <span className="text-white font-medium">
                    {match.tableNumber || '-'}
                  </span>
                </td>

                {/* Player 1 */}
                <td className="py-3 px-4">
                  <div className={`flex items-center gap-2 whitespace-nowrap ${match.player1Id && duplicatePlayers.has(match.player1Id) ? 'px-2 py-1 bg-red-900/30 border border-red-600 rounded-lg' : ''}`}>
                    {match.player1 ? (
                      <>
                        <Avatar
                          src={match.player1.avatar}
                          alt={getPlayerDisplayName(match.player1)}
                          size="sm"
                          className="shrink-0"
                        />
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            const playerName = match.player1?.username || match.player1?.discordUsername;
                            if (playerName && onPlayerClick) {
                              onPlayerClick(playerName);
                            }
                          }}
                          className={`${
                            isDeletedUser(match.player1)
                              ? 'text-gray-500 italic cursor-default'
                              : match.player1Id === tournament.userParticipation?.id
                              ? 'text-purple-400 font-bold underline decoration-purple-400/50'
                              : match.winnerId === match.player1Id
                              ? 'text-white font-semibold'
                              : match.player1Id && duplicatePlayers.has(match.player1Id)
                              ? 'text-red-300 font-semibold'
                              : isPlayerDropped(match.player1Id)
                              ? 'text-red-400'
                              : 'text-gray-300'
                          } ${!isDeletedUser(match.player1) && onPlayerClick ? 'hover:text-indigo-400 hover:underline cursor-pointer transition-colors' : ''}`}
                          disabled={isDeletedUser(match.player1)}
                        >
                          {getPlayerDisplayName(match.player1)}
                        </button>
                        {/* Deck/participant colors for public decklists/colors or completed tournament */}
                        {((tournament.publicDecklists || tournament.status === TournamentStatus.COMPLETED) || (tournament.requireColors && canViewColors)) && getPlayerDeckColors(match.player1Id) && (
                          getPlayerTournamentDeckId(match.player1Id) ? (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleViewDecklist(match.player1Id, getPlayerDisplayName(match.player1));
                              }}
                              className="flex items-center gap-0.5 shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
                            >
                              <ColorIcons colors={getPlayerDeckColors(match.player1Id)!} size="sm" />
                            </button>
                          ) : (
                            <span className="flex items-center gap-0.5 shrink-0">
                              <ColorIcons colors={getPlayerDeckColors(match.player1Id)!} size="sm" />
                            </span>
                          )
                        )}
                        {match.winnerId === match.player1Id && (
                          <Trophy size={16} className="text-yellow-400 shrink-0" />
                        )}
                        {match.player1Id && duplicatePlayers.has(match.player1Id) && (
                          <span className="text-red-400 text-xs font-semibold">⚠️</span>
                        )}
                        {match.player1Id && staffNotesMap?.has(match.player1Id) && (
                          <span title={staffNotesMap.get(match.player1Id)}>
                            <StickyNote size={14} className="text-yellow-400 shrink-0" />
                          </span>
                        )}
                        {/* Deck view icon for judges (only if decklists not publicly visible) */}
                        {!tournament.publicDecklists && tournament.status !== TournamentStatus.COMPLETED && canViewDecklists && getPlayerTournamentDeckId(match.player1Id) && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleViewDecklist(match.player1Id, getPlayerDisplayName(match.player1));
                            }}
                            className="text-gray-400 hover:text-purple-400 transition-colors"
                            title={t.tournaments.matches.viewDecklistButton || 'View decklist'}
                          >
                            <Layers size={16} />
                          </button>
                        )}
                      </>
                    ) : (
                      <span className="text-gray-500">-</span>
                    )}
                  </div>
                </td>

                {/* VS */}
                <td className="py-3 px-4 text-center">
                  <span className="text-gray-500 text-sm">vs</span>
                </td>

                {/* Player 2 */}
                <td className="py-3 px-4">
                  {match.isBye ? (
                    <span className="text-gray-500 italic">{t.tournaments.matches.bye}</span>
                  ) : match.player2 ? (
                    <div className={`flex items-center gap-2 whitespace-nowrap ${match.player2Id && duplicatePlayers.has(match.player2Id) ? 'px-2 py-1 bg-red-900/30 border border-red-600 rounded-lg' : ''}`}>
                      <Avatar
                        src={match.player2.avatar}
                        alt={getPlayerDisplayName(match.player2)}
                        size="sm"
                        className="shrink-0"
                      />
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          const playerName = match.player2?.username || match.player2?.discordUsername;
                          if (playerName && onPlayerClick) {
                            onPlayerClick(playerName);
                          }
                        }}
                        className={`${
                          isDeletedUser(match.player2)
                            ? 'text-gray-500 italic cursor-default'
                            : match.player2Id === tournament.userParticipation?.id
                            ? 'text-purple-400 font-bold underline decoration-purple-400/50'
                            : match.winnerId === match.player2Id
                            ? 'text-white font-semibold'
                            : match.player2Id && duplicatePlayers.has(match.player2Id)
                            ? 'text-red-300 font-semibold'
                            : isPlayerDropped(match.player2Id)
                            ? 'text-red-400'
                            : 'text-gray-300'
                        } ${!isDeletedUser(match.player2) && onPlayerClick ? 'hover:text-indigo-400 hover:underline cursor-pointer transition-colors' : ''}`}
                        disabled={isDeletedUser(match.player2)}
                      >
                        {getPlayerDisplayName(match.player2)}
                      </button>
                      {/* Deck/participant colors for public decklists/colors or completed tournament */}
                      {((tournament.publicDecklists || tournament.status === TournamentStatus.COMPLETED) || (tournament.requireColors && canViewColors)) && getPlayerDeckColors(match.player2Id) && (
                        getPlayerTournamentDeckId(match.player2Id) ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleViewDecklist(match.player2Id, getPlayerDisplayName(match.player2));
                            }}
                            className="flex items-center gap-0.5 shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
                          >
                            <ColorIcons colors={getPlayerDeckColors(match.player2Id)!} size="sm" />
                          </button>
                        ) : (
                          <span className="flex items-center gap-0.5 shrink-0">
                            <ColorIcons colors={getPlayerDeckColors(match.player2Id)!} size="sm" />
                          </span>
                        )
                      )}
                      {match.winnerId === match.player2Id && (
                        <Trophy size={16} className="text-yellow-400 shrink-0" />
                      )}
                      {match.player2Id && duplicatePlayers.has(match.player2Id) && (
                        <span className="text-red-400 text-xs font-semibold">⚠️</span>
                      )}
                      {match.player2Id && staffNotesMap?.has(match.player2Id) && (
                        <span title={staffNotesMap.get(match.player2Id)}>
                          <StickyNote size={14} className="text-yellow-400 shrink-0" />
                        </span>
                      )}
                      {/* Deck view icon for judges (only if decklists not publicly visible) */}
                      {!tournament.publicDecklists && tournament.status !== TournamentStatus.COMPLETED && canViewDecklists && getPlayerTournamentDeckId(match.player2Id) && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleViewDecklist(match.player2Id, getPlayerDisplayName(match.player2));
                          }}
                          className="text-gray-400 hover:text-purple-400 transition-colors"
                          title={t.tournaments.matches.viewDecklistButton || 'View decklist'}
                        >
                          <Layers size={16} />
                        </button>
                      )}
                    </div>
                  ) : (
                    <span className="text-gray-500">-</span>
                  )}
                </td>

                {/* Result */}
                <td className="py-3 px-4 text-center">
                  {getResultBadge(match)}
                </td>

                {/* Lore Counters */}
                <td className="py-3 px-4 text-center">
                  {(match.status === TournamentMatchStatus.PENDING || match.status === TournamentMatchStatus.IN_PROGRESS) && !match.isBye && (match.player1Lore || match.player2Lore) ? (
                    <div className="flex flex-col items-center gap-1">
                      <div className="flex items-center justify-center gap-2 text-sm">
                        <span className="text-indigo-400 font-semibold">{match.player1Lore || 0}</span>
                        <span className="text-gray-600">-</span>
                        <span className="text-indigo-400 font-semibold">{match.player2Lore || 0}</span>
                      </div>
                      {/* Time extension badge */}
                      {match.timeExtensionMinutes && match.timeExtensionMinutes > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-purple-900/30 text-purple-400 rounded-full text-xs font-medium">
                          <Clock size={12} />
                          +{match.timeExtensionMinutes}min
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-gray-600 text-sm">-</span>
                  )}
                </td>

                {/* Actions */}
                {(canEdit || canReportResults || canAddTimeExtensionProp) && tournament.status !== TournamentStatus.COMPLETED && (
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-2">
                      {/* Report Result button - for PENDING/IN_PROGRESS matches */}
                      {canReportResult(match) && (
                        <button
                          onClick={() => handleReportClick(match)}
                          className="p-2 lg:px-3 lg:py-1.5 bg-indigo-600 text-white text-sm rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-1.5"
                          title={t.tournaments.matches.reportResult}
                        >
                          <Trophy size={14} />
                          <span className="hidden lg:inline">{t.tournaments.matches.reportResultButton}</span>
                        </button>
                      )}
                      {canEditMatch(match) && (
                        <button
                          onClick={() => handleEditClick(match)}
                          className="p-2 text-gray-400 hover:text-indigo-400 transition-colors"
                          title={t.tournaments.matches.editMatch}
                        >
                          <Edit2 size={16} />
                        </button>
                      )}
                      {/* View Incidents button - visible for admins/judges */}
                      {hasUnresolvedIncidents(match) && (
                        <button
                          onClick={() => {
                            setSelectedIncidentMatch(match);
                            setShowIncidentModal(true);
                          }}
                          className="p-2 text-orange-400 hover:bg-orange-900/20 rounded transition-colors relative"
                          title={t.tournaments.matches.viewIncidents}
                        >
                          <AlertTriangle size={18} />
                          <span className="absolute -top-1 -right-1 w-3 h-3 bg-orange-500 rounded-full"></span>
                        </button>
                      )}
                      {canOverrideResult(match) && (
                        <button
                          onClick={() => handleOverrideClick(match)}
                          className="p-2 lg:px-3 lg:py-1.5 bg-amber-600 text-white text-sm rounded-lg hover:bg-amber-700 transition-colors flex items-center gap-1.5"
                          title={t.tournaments.matches.overrideResult || 'Override Result'}
                        >
                          <Edit2 size={14} />
                          <span className="hidden lg:inline">{t.tournaments.matches.overrideResultButton || 'Override'}</span>
                        </button>
                      )}
                      {/* Add time extension button */}
                      {canAddTimeExtension(match) && (
                        <button
                          onClick={() => handleAddTimeExtension(match)}
                          className="p-2 text-purple-400 hover:bg-purple-900/20 rounded transition-colors"
                          title={t.tournaments.matches.addTimeExtension || 'Add time'}
                        >
                          <Plus size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modals */}
      {showResultModal && selectedMatch && (
        <ResultModal
          match={selectedMatch}
          tournament={tournament}
          openInOverrideMode={openInOverrideMode}
          onClose={() => {
            setShowResultModal(false);
            setSelectedMatch(null);
            setOpenInOverrideMode(false);
          }}
          onSuccess={handleResultReported}
        />
      )}

      {showEditModal && selectedMatch && (
        <EditMatchModal
          match={selectedMatch}
          tournament={tournament}
          matches={matches}
          onClose={() => {
            setShowEditModal(false);
            setSelectedMatch(null);
          }}
          onSuccess={handleMatchEdited}
        />
      )}

      {/* Incident Modal */}
      {selectedIncidentMatch && (
        <MatchIncidentModal
          isOpen={showIncidentModal}
          onClose={() => {
            setShowIncidentModal(false);
            setSelectedIncidentMatch(null);
          }}
          match={selectedIncidentMatch}
          tournament={tournament}
          currentParticipantId={tournament.userParticipation?.id}
          currentUserRole={currentUserRole}
          canManage={canEdit}
        />
      )}

      {/* Decklist Modal */}
      {showDecklistModal && selectedDecklistInfo && (
        <DecklistViewModal
          tournamentDeckId={selectedDecklistInfo.tournamentDeckId}
          playerName={selectedDecklistInfo.playerName}
          onClose={() => {
            setShowDecklistModal(false);
            setSelectedDecklistInfo(null);
          }}
        />
      )}

      {/* Time Extension Modal */}
      {showTimeExtensionModal && selectedMatchForExtension && (
        <TimeExtensionModal
          match={selectedMatchForExtension}
          tournament={tournament}
          onClose={() => {
            setShowTimeExtensionModal(false);
            setSelectedMatchForExtension(null);
          }}
        />
      )}
    </>
  );
}

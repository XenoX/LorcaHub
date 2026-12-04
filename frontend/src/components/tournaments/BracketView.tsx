import { Trophy, Users } from 'lucide-react';
import { useRef, useEffect, useState, useMemo } from 'react';
import { TournamentMatch, TournamentRound, Tournament, ParticipantRole, TournamentStatus } from '../../types/tournament.types';
import { useTranslation } from '../../i18n/LanguageContext';
import { Avatar } from '../common/Avatar';
import { ColorIcons } from '../cards/ColorIcon';
import { DecklistViewModal } from './DecklistViewModal';

interface BracketViewProps {
  rounds: TournamentRound[];
  matches: TournamentMatch[];
  canManage: boolean; // Reserved for future use (editing matches from bracket view)
  dataUpdatedAt?: number; // Timestamp of last data update for displaying "Updated Xs ago"
  tournament?: Tournament; // Tournament data for accessing participants, publicDecklists, and userParticipation
}

interface BracketMatch extends TournamentMatch {
  round: TournamentRound;
}

export function BracketView({ rounds, matches, tournament }: BracketViewProps) {
  const t = useTranslation();
  const bracketRef = useRef<HTMLDivElement>(null);
  const [matchPositions, setMatchPositions] = useState<Map<string, DOMRect>>(new Map());
  const [showDecklistModal, setShowDecklistModal] = useState(false);
  const [selectedDecklistInfo, setSelectedDecklistInfo] = useState<{ tournamentDeckId: string; playerName: string } | null>(null);

  // Helper function to get player display name (handles deleted users)
  const getPlayerDisplayName = (player: { username?: string | null; discordUsername?: string | null } | null | undefined): string => {
    if (!player) return 'TBD';
    if (player.username) return player.username;
    if (player.discordUsername) return player.discordUsername;
    return t.tournaments.matches.deletedUser || '[Deleted user]';
  };

  // Check if a player is a deleted user
  const isDeletedUser = (player: { username?: string | null; discordUsername?: string | null } | null | undefined): boolean => {
    if (!player) return false;
    return !player.username && !player.discordUsername;
  };

  // Get tournament deck colors for a player (or participant colors if no deck)
  // playerId is now participantId
  const getPlayerDeckColors = (participantId: string | null): string[] | undefined => {
    if (!participantId || !tournament?.participants) return undefined;
    const participant = tournament.participants.find(
      p => p.id === participantId && p.role === ParticipantRole.PLAYER
    );
    // Return deck colors if available, otherwise participant colors
    return participant?.tournamentDeck?.colors || (participant?.colors && participant.colors.length > 0 ? participant.colors : undefined);
  };

  // Get tournament deck ID for a player (playerId is now participantId)
  const getPlayerTournamentDeckId = (participantId: string | null): string | undefined => {
    if (!participantId || !tournament?.participants) return undefined;
    const participant = tournament.participants.find(
      p => p.id === participantId && p.role === ParticipantRole.PLAYER
    );
    return participant?.tournamentDeckId;
  };

  // Handle deck color click
  const handleViewDecklist = (playerId: string | null, playerName: string) => {
    const tournamentDeckId = getPlayerTournamentDeckId(playerId);
    if (tournamentDeckId) {
      setSelectedDecklistInfo({ tournamentDeckId, playerName });
      setShowDecklistModal(true);
    }
  };

  // Filter elimination rounds and sort by round number - memoize to prevent infinite loops
  const eliminationRounds = useMemo(
    () => rounds
      .filter(r => r.roundType === 'ELIMINATION')
      .sort((a, b) => a.roundNumber - b.roundNumber),
    [rounds]
  );

  // Update match positions for drawing connections (before any early return: hooks must run on every render)
  useEffect(() => {
    if (!bracketRef.current) return;

    const updatePositions = () => {
      const positions = new Map<string, DOMRect>();
      const matchElements = bracketRef.current?.querySelectorAll('[data-match-id]');
      const containerRect = bracketRef.current?.getBoundingClientRect();

      if (!containerRect) return;

      matchElements?.forEach(el => {
        const matchId = el.getAttribute('data-match-id');
        if (matchId && el instanceof HTMLElement) {
          const rect = el.getBoundingClientRect();
          // Store positions relative to container - these won't change on scroll
          const relativeRect = new DOMRect(
            rect.left - containerRect.left,
            rect.top - containerRect.top,
            rect.width,
            rect.height
          );
          positions.set(matchId, relativeRect);
        }
      });

      setMatchPositions(positions);
    };

    updatePositions();

    // Only update on resize, not on scroll
    window.addEventListener('resize', updatePositions);

    return () => window.removeEventListener('resize', updatePositions);
  }, [matches, eliminationRounds]);

  if (eliminationRounds.length === 0) {
    return (
      <div className="text-center py-12 bg-gray-800/30 rounded-lg">
        <Users size={48} className="mx-auto mb-4 text-gray-600" />
        <p className="text-gray-400">{t.tournaments.bracket.noEliminationYet || 'No elimination rounds yet'}</p>
      </div>
    );
  }

  // Group matches by round
  const matchesByRound = new Map<string, BracketMatch[]>();
  eliminationRounds.forEach(round => {
    const roundMatches = matches
      .filter(m => m.roundId === round.id)
      .map(m => ({ ...m, round }))
      .sort((a, b) => (a.bracketPosition || 0) - (b.bracketPosition || 0));
    matchesByRound.set(round.id, roundMatches);
  });

  // Separate third place match if it exists
  const thirdPlaceRound = eliminationRounds.find(r => r.eliminationRound === 'THIRD_PLACE');
  const mainRounds = eliminationRounds.filter(r => r.eliminationRound !== 'THIRD_PLACE');

  const getRoundName = (round: TournamentRound): string => {
    if (!round.eliminationRound) return `Round ${round.roundNumber}`;

    switch (round.eliminationRound) {
      case 'FINALS': return t.tournaments.rounds.finals || 'Finals';
      case 'SEMIFINALS': return t.tournaments.rounds.semifinals || 'Semifinals';
      case 'QUARTERFINALS': return t.tournaments.rounds.quarterfinals || 'Quarterfinals';
      case 'ROUND_OF_16': return t.tournaments.rounds.roundOf16 || 'Round of 16';
      case 'ROUND_OF_32': return t.tournaments.rounds.roundOf32 || 'Round of 32';
      case 'ROUND_OF_64': return t.tournaments.rounds.roundOf64 || 'Round of 64';
      case 'THIRD_PLACE': return t.tournaments.rounds.thirdPlace || '3rd Place Match';
      default: return round.eliminationRound;
    }
  };

  const renderMatch = (match: BracketMatch) => {
    const isWinner = (playerId: string | null) => playerId && playerId === match.winnerId;

    return (
      <div
        key={match.id}
        data-match-id={match.id}
        className="bg-gray-800 rounded-lg border border-gray-700 p-2 sm:p-3 mb-3 min-w-[200px] sm:min-w-[240px]"
      >
        {/* Player 1 */}
        <div className={`flex items-center justify-between p-1.5 sm:p-2 rounded ${
          isWinner(match.player1Id) ? 'bg-green-900/20 border-l-2 border-green-500' : ''
        }`}>
          <div className="flex items-center gap-1.5 sm:gap-2 flex-1 min-w-0">
            {match.player1 ? (
              <>
                <Avatar
                  src={match.player1.avatar}
                  alt={getPlayerDisplayName(match.player1)}
                  size="sm"
                />
                <span className={`text-xs sm:text-sm truncate ${
                  isDeletedUser(match.player1)
                    ? 'text-gray-500 italic'
                    : isWinner(match.player1Id)
                    ? 'text-white font-semibold'
                    : 'text-gray-300'
                } ${match.player1Id === tournament?.userParticipation?.id ? 'font-bold' : ''}`}>
                  {getPlayerDisplayName(match.player1)}
                </span>
                {/* Deck colors for public decklists or completed tournament, or participant colors */}
                {(tournament?.publicDecklists || tournament?.publicColors || tournament?.status === TournamentStatus.COMPLETED) && getPlayerDeckColors(match.player1Id) && (
                  getPlayerTournamentDeckId(match.player1Id) ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewDecklist(match.player1Id, getPlayerDisplayName(match.player1));
                      }}
                      className="flex items-center gap-0.5 cursor-pointer hover:opacity-80 transition-opacity flex-shrink-0"
                    >
                      <ColorIcons colors={getPlayerDeckColors(match.player1Id)!} size="sm" />
                    </button>
                  ) : (
                    <span className="flex items-center gap-0.5 flex-shrink-0">
                      <ColorIcons colors={getPlayerDeckColors(match.player1Id)!} size="sm" />
                    </span>
                  )
                )}
              </>
            ) : (
              <span className="text-xs sm:text-sm text-gray-500">TBD</span>
            )}
          </div>
          {isWinner(match.player1Id) && (
            <Trophy size={14} className="text-yellow-400 flex-shrink-0 ml-2" />
          )}
        </div>

        {/* VS */}
        <div className="text-center text-xs text-gray-500 my-1">vs</div>

        {/* Player 2 */}
        <div className={`flex items-center justify-between p-1.5 sm:p-2 rounded ${
          isWinner(match.player2Id) ? 'bg-green-900/20 border-l-2 border-green-500' : ''
        }`}>
          <div className="flex items-center gap-1.5 sm:gap-2 flex-1 min-w-0">
            {match.player2 ? (
              <>
                <Avatar
                  src={match.player2.avatar}
                  alt={getPlayerDisplayName(match.player2)}
                  size="sm"
                />
                <span className={`text-xs sm:text-sm truncate ${
                  isDeletedUser(match.player2)
                    ? 'text-gray-500 italic'
                    : isWinner(match.player2Id)
                    ? 'text-white font-semibold'
                    : 'text-gray-300'
                } ${match.player2Id === tournament?.userParticipation?.id ? 'font-bold' : ''}`}>
                  {getPlayerDisplayName(match.player2)}
                </span>
                {/* Deck colors for public decklists or completed tournament, or participant colors */}
                {(tournament?.publicDecklists || tournament?.publicColors || tournament?.status === TournamentStatus.COMPLETED) && getPlayerDeckColors(match.player2Id) && (
                  getPlayerTournamentDeckId(match.player2Id) ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewDecklist(match.player2Id, getPlayerDisplayName(match.player2));
                      }}
                      className="flex items-center gap-0.5 cursor-pointer hover:opacity-80 transition-opacity flex-shrink-0"
                    >
                      <ColorIcons colors={getPlayerDeckColors(match.player2Id)!} size="sm" />
                    </button>
                  ) : (
                    <span className="flex items-center gap-0.5 flex-shrink-0">
                      <ColorIcons colors={getPlayerDeckColors(match.player2Id)!} size="sm" />
                    </span>
                  )
                )}
              </>
            ) : match.isBye ? (
              <span className="text-xs sm:text-sm text-gray-500 italic">Bye</span>
            ) : (
              <span className="text-xs sm:text-sm text-gray-500">TBD</span>
            )}
          </div>
          {isWinner(match.player2Id) && (
            <Trophy size={14} className="text-yellow-400 flex-shrink-0 ml-2" />
          )}
        </div>

        {/* Result */}
        {match.resultType && (
          <div className="text-center mt-2 pt-2 border-t border-gray-700">
            <span className="text-xs text-gray-400">
              {match.resultType === 'BYE' ? t.tournaments.bracket.bye :
               match.resultType === 'WIN_BY_FORFEIT' ? t.tournaments.bracket.forfeit :
               match.resultType === 'DRAW' ? '0-0' :
               match.resultType === 'WIN_1_1_DRAW' ? '1-1' :
               match.resultType === 'WIN_2_2_DRAW' ? '2-2' :
               match.resultType.replace('WIN_', '').replace('_INCOMPLETE_BO5', '').replace('_INCOMPLETE', '').replace('_', '-')}
            </span>
          </div>
        )}
      </div>
    );
  };

  // Draw connection lines between matches
  const renderConnections = () => {
    if (matchPositions.size === 0 || !bracketRef.current) return null;

    const lines: JSX.Element[] = [];
    let maxWidth = 0;
    let maxHeight = 0;

    // Find all matches with nextMatchId
    matches.forEach(match => {
      if (!match.nextMatchId) return;

      const sourceRect = matchPositions.get(match.id);
      const targetRect = matchPositions.get(match.nextMatchId);

      if (!sourceRect || !targetRect) return;

      // Positions are already relative to the container
      const startX = sourceRect.left + sourceRect.width;
      const startY = sourceRect.top + sourceRect.height / 2;
      const endX = targetRect.left;
      const endY = targetRect.top + targetRect.height / 2;

      // Track max dimensions for SVG
      maxWidth = Math.max(maxWidth, startX, endX);
      maxHeight = Math.max(maxHeight, startY, endY);

      // Create path: horizontal line from source, then diagonal to target
      const midX = startX + (endX - startX) / 2;
      const path = `M ${startX} ${startY} L ${midX} ${startY} L ${midX} ${endY} L ${endX} ${endY}`;

      lines.push(
        <path
          key={`${match.id}-${match.nextMatchId}`}
          d={path}
          stroke="#4f46e5"
          strokeWidth="2"
          fill="none"
          opacity="0.4"
        />
      );
    });

    return (
      <svg
        className="absolute top-0 left-0 pointer-events-none"
        style={{
          width: '100%',
          height: '100%',
        }}
      >
        {lines}
      </svg>
    );
  };

  return (
    <div className="space-y-8">
      {/* Main Bracket */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Trophy className="text-amber-400" size={20} />
            {t.tournaments.bracket.eliminationBracket || 'Elimination Bracket'}
          </h3>
        </div>

        {/* Responsive bracket layout with connections */}
        <div className="overflow-x-auto pb-4">
          <div ref={bracketRef} className="relative flex gap-4 sm:gap-6 min-w-min">
            {renderConnections()}
            {mainRounds.map((round) => {
              const roundMatches = matchesByRound.get(round.id) || [];

              return (
                <div key={round.id} className="flex flex-col relative z-10">
                  {/* Round Header */}
                  <div className="mb-4 text-center">
                    <h4 className="text-sm font-semibold text-white">
                      {getRoundName(round)}
                    </h4>
                    {round.isPublished && (
                      <p className="text-xs text-gray-400">
                        {roundMatches.every(m => m.status === 'COMPLETED') ?
                          (t.tournaments.rounds.completed || 'Completed') :
                          (t.tournaments.rounds.ongoing || 'Ongoing')
                        }
                      </p>
                    )}
                  </div>

                  {/* Matches */}
                  <div className="flex flex-col justify-around flex-1">
                    {roundMatches.map(match => renderMatch(match))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Third Place Match (if exists) */}
      {thirdPlaceRound && (
        <div>
          <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <Trophy className="text-amber-600" size={20} />
            {getRoundName(thirdPlaceRound)}
          </h3>
          <div className="max-w-md">
            {(matchesByRound.get(thirdPlaceRound.id) || []).map(match => renderMatch(match))}
          </div>
        </div>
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
    </div>
  );
}

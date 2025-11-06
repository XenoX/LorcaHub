import { Trophy, Users, Clock } from 'lucide-react';
import { useRef, useEffect, useState, useMemo } from 'react';
import { TournamentMatch, TournamentRound } from '../../types/tournament.types';
import { useTranslation } from '../../i18n/LanguageContext';
import { Avatar } from '../common/Avatar';

interface BracketViewProps {
  rounds: TournamentRound[];
  matches: TournamentMatch[];
  canManage: boolean; // Reserved for future use (editing matches from bracket view)
  dataUpdatedAt?: number; // Timestamp of last data update for displaying "Updated Xs ago"
  currentUserId?: string; // Current user ID to highlight their name
}

interface BracketMatch extends TournamentMatch {
  round: TournamentRound;
}

export function BracketView({ rounds, matches, dataUpdatedAt, currentUserId }: BracketViewProps) {
  const t = useTranslation();
  const bracketRef = useRef<HTMLDivElement>(null);
  const [matchPositions, setMatchPositions] = useState<Map<string, DOMRect>>(new Map());
  const [secondsSinceLastUpdate, setSecondsSinceLastUpdate] = useState(0);
  const lastUpdateRef = useRef<number>(Date.now());

  // Filter elimination rounds and sort by round number - memoize to prevent infinite loops
  const eliminationRounds = useMemo(
    () => rounds
      .filter(r => r.roundType === 'ELIMINATION')
      .sort((a, b) => a.roundNumber - b.roundNumber),
    [rounds]
  );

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

  // Update match positions for drawing connections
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

  // Track seconds since last update
  useEffect(() => {
    if (dataUpdatedAt) {
      lastUpdateRef.current = dataUpdatedAt;
      setSecondsSinceLastUpdate(0);
    }
  }, [dataUpdatedAt]);

  // Update counter every second
  useEffect(() => {
    const interval = setInterval(() => {
      const elapsed = Math.floor((Date.now() - lastUpdateRef.current) / 1000);
      setSecondsSinceLastUpdate(elapsed);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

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
                  alt={match.player1.username || match.player1.discordUsername || 'Player'}
                  size="sm"
                />
                <span className={`text-xs sm:text-sm truncate ${isWinner(match.player1Id) ? 'text-white font-semibold' : 'text-gray-300'} ${match.player1Id === currentUserId ? 'font-bold' : ''}`}>
                  {match.player1.username || match.player1.discordUsername || 'Player'}
                </span>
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
                  alt={match.player2.username || match.player2.discordUsername || 'Player'}
                  size="sm"
                />
                <span className={`text-xs sm:text-sm truncate ${isWinner(match.player2Id) ? 'text-white font-semibold' : 'text-gray-300'} ${match.player2Id === currentUserId ? 'font-bold' : ''}`}>
                  {match.player2.username || match.player2.discordUsername || 'Player'}
                </span>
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
               match.resultType === 'DRAW' ? t.tournaments.bracket.draw :
               match.resultType.replace('WIN_', '').replace('_', '-')}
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
          {dataUpdatedAt && (
            <span className="text-xs text-gray-500 flex items-center gap-1.5">
              <Clock size={14} />
              {t.tournaments.rounds.updatedAgo.replace('{seconds}', secondsSinceLastUpdate.toString())}
            </span>
          )}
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
                    <p className="text-xs text-gray-400">
                      {round.isPublished ?
                        (roundMatches.every(m => m.status === 'COMPLETED') ?
                          (t.tournaments.rounds.completed || 'Completed') :
                          (t.tournaments.rounds.ongoing || 'Ongoing')
                        ) :
                        (t.tournaments.rounds.draft || 'Draft')
                      }
                    </p>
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
    </div>
  );
}

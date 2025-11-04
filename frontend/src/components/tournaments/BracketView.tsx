import { Trophy, Users } from 'lucide-react';
import { TournamentMatch, TournamentRound } from '../../types/tournament.types';
import { useTranslation } from '../../i18n/LanguageContext';
import { Avatar } from '../common/Avatar';

interface BracketViewProps {
  rounds: TournamentRound[];
  matches: TournamentMatch[];
  canManage: boolean; // Reserved for future use (editing matches from bracket view)
}

interface BracketMatch extends TournamentMatch {
  round: TournamentRound;
}

export function BracketView({ rounds, matches }: BracketViewProps) {
  const t = useTranslation();

  // Filter elimination rounds and sort by round number
  const eliminationRounds = rounds
    .filter(r => r.roundType === 'ELIMINATION')
    .sort((a, b) => a.roundNumber - b.roundNumber);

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
        className="bg-gray-800 rounded-lg border border-gray-700 p-3 mb-3 min-w-[240px]"
      >
        {/* Player 1 */}
        <div className={`flex items-center justify-between p-2 rounded ${
          isWinner(match.player1Id) ? 'bg-green-900/20 border-l-2 border-green-500' : ''
        }`}>
          <div className="flex items-center gap-2 flex-1 min-w-0">
            {match.player1 ? (
              <>
                <Avatar
                  src={match.player1.avatar}
                  alt={match.player1.username || match.player1.discordUsername || 'Player'}
                  size="sm"
                />
                <span className={`text-sm truncate ${isWinner(match.player1Id) ? 'text-white font-semibold' : 'text-gray-300'}`}>
                  {match.player1.username || match.player1.discordUsername || 'Player'}
                </span>
              </>
            ) : (
              <span className="text-sm text-gray-500">TBD</span>
            )}
          </div>
          {isWinner(match.player1Id) && (
            <Trophy size={14} className="text-yellow-400 flex-shrink-0 ml-2" />
          )}
        </div>

        {/* VS */}
        <div className="text-center text-xs text-gray-500 my-1">vs</div>

        {/* Player 2 */}
        <div className={`flex items-center justify-between p-2 rounded ${
          isWinner(match.player2Id) ? 'bg-green-900/20 border-l-2 border-green-500' : ''
        }`}>
          <div className="flex items-center gap-2 flex-1 min-w-0">
            {match.player2 ? (
              <>
                <Avatar
                  src={match.player2.avatar}
                  alt={match.player2.username || match.player2.discordUsername || 'Player'}
                  size="sm"
                />
                <span className={`text-sm truncate ${isWinner(match.player2Id) ? 'text-white font-semibold' : 'text-gray-300'}`}>
                  {match.player2.username || match.player2.discordUsername || 'Player'}
                </span>
              </>
            ) : match.isBye ? (
              <span className="text-sm text-gray-500 italic">Bye</span>
            ) : (
              <span className="text-sm text-gray-500">TBD</span>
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
              {match.resultType === 'BYE' ? 'Bye' :
               match.resultType === 'WIN_BY_FORFEIT' ? 'Forfeit' :
               match.resultType === 'DRAW' ? 'Draw' :
               match.resultType.replace('WIN_', '').replace('_', '-')}
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* Main Bracket */}
      <div>
        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
          <Trophy className="text-amber-400" size={20} />
          {t.tournaments.bracket.eliminationBracket || 'Elimination Bracket'}
        </h3>

        {/* Responsive bracket layout */}
        <div className="overflow-x-auto pb-4">
          <div className="flex gap-6 min-w-min">
            {mainRounds.map((round) => {
              const roundMatches = matchesByRound.get(round.id) || [];

              return (
                <div key={round.id} className="flex flex-col">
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
            <Trophy className="text-bronze-400" size={20} />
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

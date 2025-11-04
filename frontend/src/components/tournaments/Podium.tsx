import { Trophy, Medal, Star } from 'lucide-react';
import { Avatar } from '../common/Avatar';
import type { TournamentStanding, TournamentStructure } from '../../types/tournament.types';

interface PodiumProps {
  standings: TournamentStanding[];
  tournamentStructure: TournamentStructure;
}

export function Podium({ standings, tournamentStructure }: PodiumProps) {
  // Get top 3
  const top3 = standings.slice(0, 3);

  if (top3.length === 0) {
    return null;
  }

  const getPositionStyle = (position: number) => {
    switch (position) {
      case 1:
        return {
          border: 'border-yellow-500',
          bg: 'bg-yellow-500/10',
          icon: Trophy,
          iconColor: 'text-yellow-500',
          height: 'h-48',
          order: 'order-2',
        };
      case 2:
        return {
          border: 'border-gray-400',
          bg: 'bg-gray-400/10',
          icon: Medal,
          iconColor: 'text-gray-400',
          height: 'h-40',
          order: 'order-1',
        };
      case 3:
        return {
          border: 'border-amber-700',
          bg: 'bg-amber-700/10',
          icon: Star,
          iconColor: 'text-amber-700',
          height: 'h-40',
          order: 'order-3',
        };
      default:
        return {
          border: 'border-gray-600',
          bg: 'bg-gray-600/10',
          icon: Medal,
          iconColor: 'text-gray-500',
          height: 'h-28',
          order: 'order-last',
        };
    }
  };

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 mb-6">
      <div className="flex items-center gap-3 mb-6">
        <Trophy size={24} className="text-yellow-500" />
        <h3 className="text-xl font-bold text-white">Podium</h3>
      </div>

      <div className="flex items-end justify-center gap-4 md:gap-8 mb-8">
        {top3.map((standing, index) => {
          const position = index + 1;
          const style = getPositionStyle(position);

          return (
            <div
              key={standing.id}
              className={`flex flex-col items-center ${style.order} w-full max-w-[180px]`}
            >
              {/* Player Card */}
              <div
                className={`w-full ${style.bg} border-2 ${style.border} rounded-lg p-4 flex flex-col items-center gap-3 ${style.height} justify-center`}
              >
                {position === 1 && <Trophy size={32} className={style.iconColor} />}
                {position === 2 && <Medal size={24} className={style.iconColor} />}
                {position === 3 && <Medal size={24} className={style.iconColor} />}
                <Avatar
                  src={standing.participant?.user?.avatar || null}
                  alt={standing.participant?.user?.username || standing.participant?.user?.discordUsername || 'Player'}
                  size={position === 1 ? 'lg' : 'md'}
                />
                <div className="text-center">
                  <p className={`font-bold ${position === 1 ? 'text-lg' : 'text-base'} text-white`}>
                    {standing.participant?.user?.username || standing.participant?.user?.discordUsername}
                  </p>
                  {tournamentStructure === 'SWISS' && (
                    <p className="text-sm text-gray-400">
                      {standing.matchPoints} pts
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

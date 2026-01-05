import { useState, useEffect, useMemo } from 'react';
import { Trophy, Medal, Star, Users } from 'lucide-react';
import type { TeamStanding } from '../../types/tournament.types';
import { useTranslation } from '../../i18n/LanguageContext';

interface TeamPodiumProps {
  teamStandings: TeamStanding[];
}

export function TeamPodium({ teamStandings }: TeamPodiumProps) {
  const t = useTranslation();
  const [showConfetti, setShowConfetti] = useState(false);

  // Generate confetti pieces once
  const confettiPieces = useMemo(() => {
    const colors = ['#F59E0B', '#8B5CF6', '#10B981', '#EF4444', '#3B82F6', '#EC4899', '#FFD700'];
    return Array.from({ length: 150 }, (_, i) => ({
      id: i,
      color: colors[Math.floor(Math.random() * colors.length)],
      left: Math.random() * 100,
      delay: Math.random() * 3,
      duration: 1 + Math.random() * 1.5,
      size: 4 + Math.random() * 8,
      rotation: Math.random() * 360,
      isCircle: Math.random() > 0.5,
    }));
  }, []);

  // Trigger confetti on first mount
  useEffect(() => {
    if (teamStandings.length > 0) {
      setShowConfetti(true);
      const timer = setTimeout(() => setShowConfetti(false), 8000);
      return () => clearTimeout(timer);
    }
  }, []);

  const podiumTeams = teamStandings.slice(0, 3);

  if (podiumTeams.length === 0) {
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
          height: 'h-32',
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
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 mb-6 relative overflow-hidden">
      {/* Confetti Effect */}
      {showConfetti && (
        <>
          <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
            {confettiPieces.map((piece) => (
              <div
                key={piece.id}
                className="absolute"
                style={{
                  left: `${piece.left}%`,
                  top: '-20px',
                  width: piece.size,
                  height: piece.size,
                  backgroundColor: piece.color,
                  animationName: 'team-podium-confetti',
                  animationTimingFunction: 'ease-out',
                  animationFillMode: 'forwards',
                  animationDelay: `${piece.delay}s`,
                  animationDuration: `${piece.duration}s`,
                  borderRadius: piece.isCircle ? '50%' : '2px',
                  transform: `rotate(${piece.rotation}deg)`,
                }}
              />
            ))}
          </div>
          <style>{`
            @keyframes team-podium-confetti {
              0% {
                transform: translateY(0) rotate(0deg) scale(1);
                opacity: 1;
              }
              100% {
                transform: translateY(400px) rotate(720deg) scale(0.5);
                opacity: 0;
              }
            }
          `}</style>
        </>
      )}

      <div className="flex items-center gap-3 mb-6 relative z-20">
        <Users size={24} className="text-green-500" />
        <h3 className="text-xl font-bold text-white">{t.tournaments.teamStandings?.podiumTitle || 'Podium des équipes'}</h3>
      </div>

      {/* Mobile: Vertical list */}
      <div className="md:hidden space-y-3 relative z-20">
        {podiumTeams.map((team, index) => {
          const position = index + 1;
          const style = getPositionStyle(position);

          return (
            <div
              key={team.teamId}
              className={`flex items-center gap-4 p-3 ${style.bg} border ${style.border} rounded-lg`}
            >
              <div className={`w-8 h-8 flex items-center justify-center rounded-full ${style.bg} border ${style.border}`}>
                {position === 1 ? (
                  <Trophy size={16} className={style.iconColor} />
                ) : (
                  <span className={`font-bold ${style.iconColor}`}>{position}</span>
                )}
              </div>
              {team.teamLogoUrl ? (
                <img
                  src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${team.teamLogoUrl}`}
                  alt={team.teamName}
                  className="w-10 h-10 rounded-full object-cover"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-purple-600/30 flex items-center justify-center">
                  <Users size={20} className="text-purple-400" />
                </div>
              )}
              <div className="flex-1">
                <p className="font-bold text-white">
                  {team.teamName}
                  <span className="text-gray-500 text-sm ml-2">
                    [{team.teamTag}{team.teamTagNumber > 1 ? `#${team.teamTagNumber}` : ''}]
                  </span>
                </p>
                <p className="text-sm text-gray-400">
                  {team.memberCount} {t.tournaments.teamStandings?.members || 'participants'} · {team.averagePlacement.toFixed(2)} {t.tournaments.teamStandings?.avgPlacement?.toLowerCase() || 'avg'}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop: Horizontal podium */}
      <div className="hidden md:flex items-end justify-center gap-8 mb-8 relative z-20">
        {podiumTeams.map((team, index) => {
          const position = index + 1;
          const style = getPositionStyle(position);

          return (
            <div
              key={team.teamId}
              className={`flex flex-col items-center ${style.order} w-full max-w-[200px]`}
            >
              {/* Team Card */}
              <div
                className={`w-full ${style.bg} border-2 ${style.border} rounded-lg p-4 flex flex-col items-center gap-3 ${style.height} justify-center`}
              >
                {position === 1 && <Trophy size={32} className={style.iconColor} />}
                {position === 2 && <Medal size={24} className={style.iconColor} />}
                {team.teamLogoUrl ? (
                  <img
                    src={`${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${team.teamLogoUrl}`}
                    alt={team.teamName}
                    className={`rounded-full object-cover ${position === 1 ? 'w-16 h-16' : 'w-12 h-12'}`}
                  />
                ) : (
                  <div className={`rounded-full bg-purple-600/30 flex items-center justify-center ${position === 1 ? 'w-16 h-16' : 'w-12 h-12'}`}>
                    <Users size={position === 1 ? 28 : 20} className="text-purple-400" />
                  </div>
                )}
                <div className="text-center">
                  <p className={`font-bold ${position === 1 ? 'text-lg' : 'text-base'} text-white`}>
                    {team.teamName}
                  </p>
                  <p className="text-xs text-gray-500">
                    [{team.teamTag}{team.teamTagNumber > 1 ? `#${team.teamTagNumber}` : ''}]
                  </p>
                  <p className="text-sm text-gray-400 mt-1">
                    {team.averagePlacement.toFixed(2)} avg
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

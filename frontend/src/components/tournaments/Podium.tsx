import { useState, useEffect, useMemo } from 'react';
import { Trophy, Medal, Star } from 'lucide-react';
import { Avatar } from '../common/Avatar';
import type { TournamentStanding, TournamentStructure } from '../../types/tournament.types';
import { useTranslation } from '../../i18n/LanguageContext';

interface PodiumProps {
  standings: TournamentStanding[];
  tournamentStructure: TournamentStructure;
}

export function Podium({ standings, tournamentStructure }: PodiumProps) {
  const t = useTranslation();

  // Helper function to get player display name (handles manual participants and deleted users)
  const getPlayerDisplayName = (participant: TournamentStanding['participant']): string => {
    if (!participant) return '-';
    // Manual participants use pseudo
    if (participant.isManual && participant.pseudo) {
      return participant.pseudo;
    }
    // Regular participants use user info
    if (participant.user?.username) return participant.user.username;
    if (participant.user?.discordUsername) return participant.user.discordUsername;
    return t.tournaments.matches.deletedUser || '[Deleted user]';
  };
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
    if (standings.length > 0) {
      setShowConfetti(true);
      const timer = setTimeout(() => setShowConfetti(false), 8000);
      return () => clearTimeout(timer);
    }
  }, []);
  // For SE/Hybrid tournaments, check if there are multiple players at 3rd place (no third place match)
  const hasBracketPhase = tournamentStructure === 'SINGLE_ELIMINATION' || tournamentStructure === 'HYBRID';
  let podiumPlayers = standings.slice(0, 3);

  if (hasBracketPhase && standings.length >= 4) {
    // Check if 3rd and 4th have the same finalPlacement (both losers of semifinals)
    const third = standings[2];
    const fourth = standings[3];

    if (third.finalPlacement !== null && third.finalPlacement === fourth.finalPlacement) {
      // No third place match - show all 4 players
      podiumPlayers = standings.slice(0, 4);
    }
  }

  if (podiumPlayers.length === 0) {
    return null;
  }

  const getPositionStyle = (position: number, hasTwoThirdPlace: boolean) => {
    switch (position) {
      case 1:
        return {
          border: 'border-yellow-500',
          bg: 'bg-yellow-500/10',
          icon: Trophy,
          iconColor: 'text-yellow-500',
          height: 'h-48',
          order: hasTwoThirdPlace ? 'order-2' : 'order-2',
        };
      case 2:
        return {
          border: 'border-gray-400',
          bg: 'bg-gray-400/10',
          icon: Medal,
          iconColor: 'text-gray-400',
          height: 'h-40',
          order: hasTwoThirdPlace ? 'order-1' : 'order-1',
        };
      case 3:
        return {
          border: 'border-amber-700',
          bg: 'bg-amber-700/10',
          icon: Star,
          iconColor: 'text-amber-700',
          height: 'h-32',
          order: hasTwoThirdPlace ? 'order-3' : 'order-3',
        };
      case 4:
        // Same style as 3rd for tied third place
        return {
          border: 'border-amber-700',
          bg: 'bg-amber-700/10',
          icon: Star,
          iconColor: 'text-amber-700',
          height: 'h-32',
          order: 'order-4',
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
                  animationName: 'podium-confetti',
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
            @keyframes podium-confetti {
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
        <Trophy size={24} className="text-yellow-500" />
        <h3 className="text-xl font-bold text-white">Podium</h3>
      </div>

      {/* Mobile: Vertical list */}
      <div className="md:hidden space-y-3 relative z-20">
        {podiumPlayers.map((standing, index) => {
          const position = index + 1;
          const style = getPositionStyle(position, podiumPlayers.length === 4);

          return (
            <div
              key={standing.id}
              className={`flex items-center gap-4 p-3 ${style.bg} border ${style.border} rounded-lg`}
            >
              <div className={`w-8 h-8 flex items-center justify-center rounded-full ${style.bg} border ${style.border}`}>
                {position === 1 ? (
                  <Trophy size={16} className={style.iconColor} />
                ) : (
                  <span className={`font-bold ${style.iconColor}`}>{position}</span>
                )}
              </div>
              <Avatar
                src={standing.participant?.user?.avatar || null}
                alt={getPlayerDisplayName(standing.participant)}
                size="sm"
              />
              <div className="flex-1">
                <p className="font-bold text-white">
                  {getPlayerDisplayName(standing.participant)}
                </p>
                {tournamentStructure === 'SWISS' && (
                  <p className="text-sm text-gray-400">
                    {standing.matchPoints} pts
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop: Horizontal podium */}
      <div className="hidden md:flex items-end justify-center gap-8 mb-8 relative z-20">
        {podiumPlayers.map((standing, index) => {
          const position = index + 1;
          const hasTwoThirdPlace = podiumPlayers.length === 4;
          const style = getPositionStyle(position, hasTwoThirdPlace);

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
                <Avatar
                  src={standing.participant?.user?.avatar || null}
                  alt={getPlayerDisplayName(standing.participant)}
                  size={position === 1 ? 'lg' : 'md'}
                />
                <div className="text-center">
                  <p className={`font-bold ${position === 1 ? 'text-lg' : 'text-base'} text-white`}>
                    {getPlayerDisplayName(standing.participant)}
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

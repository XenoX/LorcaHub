import { Check } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import type { DuelRoomStatus } from '../../types/duel.types';

interface PhaseProgressBarProps {
  currentStatus: DuelRoomStatus;
}

const PHASES = [
  { status: 'WAITING', key: 'waiting' },
  { status: 'DECK_SELECTION', key: 'deck' },
  { status: 'TOSS', key: 'toss' },
] as const;

type PhaseStatus = typeof PHASES[number]['status'];

const STATUS_ORDER: Record<PhaseStatus | string, number> = {
  WAITING: 0,
  BETWEEN_GAMES: 1, // Same as DECK_SELECTION - waiting to start next game
  DECK_SELECTION: 1,
  TOSS: 2,
  STARTING_HANDS: 3,
  MULLIGAN: 3,
  IN_PROGRESS: 3,
  COMPLETED: 3,
  ABANDONED: 3,
};

export function PhaseProgressBar({ currentStatus }: PhaseProgressBarProps) {
  const { t } = useLanguage();
  const currentIndex = STATUS_ORDER[currentStatus] ?? 0;

  const phaseLabels: Record<string, string> = {
    waiting: t.duel.lobby.statusWaiting,
    deck: t.duel.lobby.statusDeckSelection,
    toss: t.duel.lobby.statusToss,
  };

  return (
    <div className="w-full max-w-md mx-auto">
      {/* Progress bar with circles */}
      <div className="flex items-center">
        {PHASES.map((phase, index) => {
          const isCompleted = currentIndex > index;
          const isCurrent = currentIndex === index;

          return (
            <div key={phase.status} className={`flex items-center ${index === 0 ? '' : 'flex-1'}`}>
              {/* Line before (except first) */}
              {index > 0 && (
                <div className="flex-1 h-0.5 relative">
                  <div className="absolute inset-0 bg-gray-700" />
                  <div
                    className={`absolute inset-y-0 left-0 bg-gradient-to-r from-purple-500 to-violet-500 transition-all duration-500 ease-out ${
                      isCompleted || isCurrent ? 'w-full' : 'w-0'
                    }`}
                  />
                </div>
              )}

              {/* Circle indicator */}
              <div
                className={`
                  w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0
                  transition-all duration-300 ease-out
                  ${isCompleted
                    ? 'bg-gradient-to-br from-purple-500 to-violet-600 text-white shadow-lg shadow-purple-500/30'
                    : isCurrent
                      ? 'bg-gradient-to-br from-purple-500 to-violet-600 text-white animate-pulse-glow-purple'
                      : 'bg-gray-800 border-2 border-gray-600 text-gray-500'
                  }
                `}
              >
                {isCompleted ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <span className="text-xs font-bold">{index + 1}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Labels row */}
      <div className="flex justify-between mt-2">
        {PHASES.map((phase, index) => {
          const isCompleted = currentIndex > index;
          const isCurrent = currentIndex === index;

          return (
            <span
              key={`label-${phase.status}`}
              className={`
                text-xs font-medium transition-colors duration-300
                ${isCurrent
                  ? 'text-purple-400'
                  : isCompleted
                    ? 'text-gray-300'
                    : 'text-gray-500'
                }
              `}
            >
              {phaseLabels[phase.key]}
            </span>
          );
        })}
      </div>
    </div>
  );
}

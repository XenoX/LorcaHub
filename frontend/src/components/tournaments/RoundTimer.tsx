import { useState, useEffect, useRef } from 'react';
import { Clock } from 'lucide-react';

// Support both old and new interfaces
interface RoundTimerPropsNew {
  tournament: {
    roundDurationMinutes: number | null | undefined;
    topCutRoundDurationMinutes?: number | null | undefined;
  };
  round: {
    startedAt: string | Date | null;
    roundNumber: number;
    roundType?: 'SWISS' | 'ELIMINATION';
    timerAdjustmentMinutes?: number;
  };
  compact?: boolean;
  startedAt?: never;
  durationMinutes?: never;
}

interface RoundTimerPropsOld {
  startedAt: Date | string;
  durationMinutes: number;
  compact?: boolean;
  tournament?: never;
  round?: never;
}

type RoundTimerProps = RoundTimerPropsNew | RoundTimerPropsOld;

export function RoundTimer(props: RoundTimerProps) {
  const [currentTime, setCurrentTime] = useState(new Date());
  const hasPlayedTimerEndSoundRef = useRef(false);
  const hasPlayedWarning10minSoundRef = useRef(false);
  const previousRemainingSecondsRef = useRef<number | null>(null);

  useEffect(() => {
    // Mettre à jour chaque seconde
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Normalize props to handle both interfaces
  let startedAt: string | Date | null;
  let durationMinutes: number | null | undefined;
  let roundNumber: number | undefined;
  let timerAdjustmentMinutes = 0;

  if ('tournament' in props && props.tournament) {
    // New interface
    startedAt = props.round?.startedAt || null;
    // Use topCutRoundDurationMinutes for ELIMINATION rounds if defined, otherwise fallback to roundDurationMinutes
    const isEliminationRound = props.round?.roundType === 'ELIMINATION';
    durationMinutes = (isEliminationRound && props.tournament.topCutRoundDurationMinutes)
      ? props.tournament.topCutRoundDurationMinutes
      : props.tournament.roundDurationMinutes ?? null;
    roundNumber = props.round?.roundNumber;
    timerAdjustmentMinutes = props.round?.timerAdjustmentMinutes || 0;
  } else {
    // Old interface
    startedAt = props.startedAt;
    durationMinutes = props.durationMinutes;
  }

  // Calculate remaining seconds for the sound effect
  const calculatedRemainingSeconds = (durationMinutes && startedAt)
    ? ((durationMinutes + timerAdjustmentMinutes) * 60) - Math.floor((currentTime.getTime() - new Date(startedAt).getTime()) / 1000)
    : null;

  // Play sounds at key timer thresholds
  useEffect(() => {
    if (calculatedRemainingSeconds === null) return;

    const previousSeconds = previousRemainingSecondsRef.current;

    // Detect transition past 10 minutes remaining (600 seconds)
    if (
      previousSeconds !== null &&
      previousSeconds > 600 &&
      calculatedRemainingSeconds <= 600 &&
      !hasPlayedWarning10minSoundRef.current
    ) {
      const audio = new Audio('/sounds/pkmin_clock.mp3');
      audio.volume = 0.5;
      audio.play().catch(err => {
        console.log('Could not play 10min warning sound:', err.message);
      });
      hasPlayedWarning10minSoundRef.current = true;
    }

    // Detect transition from positive to 0 or negative
    if (
      previousSeconds !== null &&
      previousSeconds > 0 &&
      calculatedRemainingSeconds <= 0 &&
      !hasPlayedTimerEndSoundRef.current
    ) {
      // Play the clock tower sound
      const audio = new Audio('/sounds/cinderellas_clock_tower_sfx.mp3');
      audio.volume = 0.6;
      audio.play().catch(err => {
        console.log('Could not play timer end sound:', err.message);
      });
      hasPlayedTimerEndSoundRef.current = true;
    }

    previousRemainingSecondsRef.current = calculatedRemainingSeconds;
  }, [calculatedRemainingSeconds]);

  // Return null if missing required data
  if (!durationMinutes || !startedAt) {
    return null;
  }

  // Calculer le temps écoulé en secondes
  const elapsedSeconds = Math.floor((currentTime.getTime() - new Date(startedAt).getTime()) / 1000);

  // Calculer le temps restant en secondes
  const totalSeconds = (durationMinutes + timerAdjustmentMinutes) * 60;
  const remainingSeconds = totalSeconds - elapsedSeconds;

  // Calculer minutes et secondes pour affichage
  const absSeconds = Math.abs(remainingSeconds);
  const displayMinutes = Math.floor(absSeconds / 60);
  const displaySeconds = absSeconds % 60;

  // Format MM:SS ou -MM:SS
  const timeString = `${remainingSeconds < 0 ? '-' : ''}${displayMinutes.toString().padStart(2, '0')}:${displaySeconds.toString().padStart(2, '0')}`;

  // Déterminer la couleur et le style
  const isOvertime = remainingSeconds <= 0;
  const isLowTime = remainingSeconds > 0 && remainingSeconds <= 300; // 5 minutes or less

  const getColorClasses = () => {
    if (isOvertime) {
      return {
        text: 'text-red-400',
        bg: 'bg-red-900/20',
        border: 'border-red-500/50',
      };
    }
    if (isLowTime) {
      return {
        text: 'text-orange-400',
        bg: 'bg-orange-900/20',
        border: 'border-orange-500/50',
      };
    }
    return {
      text: 'text-green-400',
      bg: 'bg-green-900/20',
      border: 'border-green-500/50',
    };
  };

  const colors = getColorClasses();

  // Use compact layout for old interface or when compact prop is true
  const useCompactLayout = !('tournament' in props) || props.compact === true;

  if (!useCompactLayout && roundNumber !== undefined) {
    // New interface: larger, more detailed display for "Ma participation"
    return (
      <div className={`flex items-center gap-3 p-4 rounded-lg border ${colors.bg} ${colors.border}`}>
        <Clock size={24} className={`${colors.text} ${isOvertime ? 'animate-pulse' : ''}`} />
        <div className="flex-1">
          <div className="text-sm opacity-80">
            Temps restant - Ronde {roundNumber}
          </div>
          <div className={`text-2xl font-bold font-mono ${colors.text}`}>
            {timeString}
          </div>
        </div>
        {isOvertime && (
          <div className="text-sm font-semibold text-red-400">
            Temps écoulé
          </div>
        )}
      </div>
    );
  }

  // Old interface: compact inline display for RoundsView
  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border ${colors.bg} ${colors.border} ${isOvertime ? 'animate-pulse' : ''}`}>
      <Clock size={16} className={colors.text} />
      <span className={`font-mono text-sm font-semibold ${colors.text}`}>
        {timeString}
      </span>
      {isOvertime && (
        <span className="text-xs text-red-300 font-medium">
          Prolongation
        </span>
      )}
    </div>
  );
}

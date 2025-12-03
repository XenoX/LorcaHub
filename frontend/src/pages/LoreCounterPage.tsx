import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import {
  Settings,
  Dices,
  History,
  Undo2,
  Redo2,
  Maximize,
  Minimize,
  RotateCcw,
  ExternalLink,
  Play,
  Pause,
} from 'lucide-react';

// Types
type LorcanaColor = 'Amber' | 'Amethyst' | 'Emerald' | 'Ruby' | 'Sapphire' | 'Steel';

interface PlayerState {
  name: string;
  score: number;
  color: LorcanaColor;
}

interface HistoryEntry {
  timestamp: number;
  player: 1 | 2;
  change: number;
  newScore: number;
}

interface LoreCounterState {
  player1: PlayerState;
  player2: PlayerState;
  history: HistoryEntry[];
  lastTossWinner: 1 | 2 | null;
}

interface KeyboardShortcuts {
  player1Up: string;
  player1Down: string;
  player2Up: string;
  player2Down: string;
}

interface LoreCounterPrefs {
  orientation: 'vertical' | 'horizontal';
  soundEnabled: boolean;
  theme: 'dark' | 'light';
  timerDuration: number;
  shortcuts: KeyboardShortcuts;
}

// Color mappings with rich gradients
const LORCANA_COLORS: Record<LorcanaColor, { bg: string; text: string; border: string; gradient: string; glow: string; accent: string }> = {
  Amber: {
    bg: 'bg-amber-500',
    text: 'text-amber-500',
    border: 'border-amber-500',
    gradient: 'from-amber-400 via-amber-500 to-orange-600',
    glow: 'shadow-amber-500/50',
    accent: '#f59e0b'
  },
  Amethyst: {
    bg: 'bg-purple-500',
    text: 'text-purple-500',
    border: 'border-purple-500',
    gradient: 'from-purple-400 via-purple-500 to-violet-700',
    glow: 'shadow-purple-500/50',
    accent: '#8b5cf6'
  },
  Emerald: {
    bg: 'bg-emerald-500',
    text: 'text-emerald-500',
    border: 'border-emerald-500',
    gradient: 'from-emerald-400 via-emerald-500 to-teal-700',
    glow: 'shadow-emerald-500/50',
    accent: '#10b981'
  },
  Ruby: {
    bg: 'bg-red-500',
    text: 'text-red-500',
    border: 'border-red-500',
    gradient: 'from-red-400 via-red-500 to-rose-700',
    glow: 'shadow-red-500/50',
    accent: '#ef4444'
  },
  Sapphire: {
    bg: 'bg-blue-500',
    text: 'text-blue-500',
    border: 'border-blue-500',
    gradient: 'from-blue-400 via-blue-500 to-indigo-700',
    glow: 'shadow-blue-500/50',
    accent: '#3b82f6'
  },
  Steel: {
    bg: 'bg-slate-400',
    text: 'text-slate-400',
    border: 'border-slate-400',
    gradient: 'from-slate-300 via-slate-400 to-slate-600',
    glow: 'shadow-slate-400/50',
    accent: '#94a3b8'
  },
};

const DEFAULT_STATE: LoreCounterState = {
  player1: { name: '', score: 0, color: 'Amber' },
  player2: { name: '', score: 0, color: 'Amethyst' },
  history: [],
  lastTossWinner: null,
};

const DEFAULT_SHORTCUTS: KeyboardShortcuts = {
  player1Up: 'ArrowRight',
  player1Down: 'ArrowLeft',
  player2Up: 'ArrowUp',
  player2Down: 'ArrowDown',
};

const DEFAULT_PREFS: LoreCounterPrefs = {
  orientation: 'vertical',
  soundEnabled: true,
  theme: 'dark',
  timerDuration: 3000, // 50 minutes in seconds
  shortcuts: DEFAULT_SHORTCUTS,
};

export function LoreCounterPage() {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const isPopup = searchParams.get('popup') === 'true';

  // State
  const [state, setState] = useState<LoreCounterState>(() => {
    const saved = localStorage.getItem('loreCounter_state');
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        ...parsed,
        player1: { ...parsed.player1, name: parsed.player1.name || '' },
        player2: { ...parsed.player2, name: parsed.player2.name || '' },
      };
    }
    return DEFAULT_STATE;
  });

  const [prefs, setPrefs] = useState<LoreCounterPrefs>(() => {
    const saved = localStorage.getItem('loreCounter_prefs');
    if (saved) {
      const parsed = JSON.parse(saved);
      // Merge with defaults to handle missing shortcuts from old saved prefs
      return { ...DEFAULT_PREFS, ...parsed, shortcuts: { ...DEFAULT_SHORTCUTS, ...parsed.shortcuts } };
    }
    return DEFAULT_PREFS;
  });

  // Undo/Redo stacks
  const [undoStack, setUndoStack] = useState<LoreCounterState[]>([]);
  const [redoStack, setRedoStack] = useState<LoreCounterState[]>([]);

  // Timer state
  const [timerSeconds, setTimerSeconds] = useState(() => {
    const saved = localStorage.getItem('loreCounter_timer');
    return saved ? JSON.parse(saved).remainingSeconds : prefs.timerDuration;
  });
  const [timerRunning, setTimerRunning] = useState(false);

  // UI state
  const [showSettings, setShowSettings] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lastChange, setLastChange] = useState<{ player: 1 | 2; change: number } | null>(null);

  // Horizontal mode container dimensions
  const horizontalContainerRef = useRef<HTMLDivElement>(null);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });

  // Toss animation state
  const [tossAnimating, setTossAnimating] = useState(false);
  const [tossHighlight, setTossHighlight] = useState<1 | 2 | null>(null);
  const [tossWinner, setTossWinner] = useState<1 | 2 | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);

  // Debounce refs
  const pendingChange = useRef<{ player: 1 | 2; total: number } | null>(null);
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);
  const lastChangeTimer = useRef<NodeJS.Timeout | null>(null);

  // Hold button refs
  const holdTimerRef = useRef<NodeJS.Timeout | null>(null);
  const holdIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Persist state
  useEffect(() => {
    localStorage.setItem('loreCounter_state', JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    localStorage.setItem('loreCounter_prefs', JSON.stringify(prefs));
  }, [prefs]);

  useEffect(() => {
    localStorage.setItem('loreCounter_timer', JSON.stringify({ remainingSeconds: timerSeconds }));
  }, [timerSeconds]);

  // Timer effect
  useEffect(() => {
    if (!timerRunning || timerSeconds <= 0) return;

    const interval = setInterval(() => {
      setTimerSeconds((prev: number) => {
        if (prev <= 1) {
          setTimerRunning(false);
          if (prefs.soundEnabled) {
            playSound('timer-end');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [timerRunning, timerSeconds, prefs.soundEnabled]);

  // Fullscreen change listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Measure horizontal container size
  useEffect(() => {
    const measureContainer = () => {
      if (horizontalContainerRef.current) {
        const rect = horizontalContainerRef.current.getBoundingClientRect();
        setContainerSize({ width: rect.width, height: rect.height });
      }
    };

    measureContainer();
    window.addEventListener('resize', measureContainer);
    return () => window.removeEventListener('resize', measureContainer);
  }, [prefs.orientation]);

  // Play sound helper
  const playSound = (type: 'up' | 'down' | 'timer-end') => {
    if (!prefs.soundEnabled) return;
    const soundMap = {
      up: '/sounds/notif.mp3',
      down: '/sounds/notif.mp3',
      'timer-end': '/sounds/cinderellas_clock_tower_sfx.mp3',
    };
    const audio = new Audio(soundMap[type]);
    audio.volume = 0.5;
    audio.play().catch(() => {});
  };

  // Flush pending history change
  const flushPendingChange = useCallback(() => {
    if (pendingChange.current) {
      const { player, total } = pendingChange.current;
      if (total !== 0) {
        const playerKey = player === 1 ? 'player1' : 'player2';
        setState((prev) => ({
          ...prev,
          history: [
            ...prev.history,
            {
              timestamp: Date.now(),
              player,
              change: total,
              newScore: prev[playerKey].score,
            },
          ],
        }));
      }
      pendingChange.current = null;
    }
  }, []);

  // Update score with undo support
  const updateScore = useCallback(
    (player: 1 | 2, delta: number) => {
      // Save current state for undo
      setUndoStack((prev) => [...prev.slice(-19), state]);
      setRedoStack([]);

      // Play sound
      if (prefs.soundEnabled) {
        playSound(delta > 0 ? 'up' : 'down');
      }

      // Update score
      const playerKey = player === 1 ? 'player1' : 'player2';
      setState((prev) => ({
        ...prev,
        [playerKey]: {
          ...prev[playerKey],
          score: Math.max(0, prev[playerKey].score + delta),
        },
      }));

      // Show last change indicator
      setLastChange({ player, change: delta });
      if (lastChangeTimer.current) clearTimeout(lastChangeTimer.current);
      lastChangeTimer.current = setTimeout(() => setLastChange(null), 2000);

      // Debounce for history
      if (pendingChange.current?.player === player) {
        pendingChange.current.total += delta;
      } else {
        flushPendingChange();
        pendingChange.current = { player, total: delta };
      }

      if (debounceTimer.current) clearTimeout(debounceTimer.current);
      debounceTimer.current = setTimeout(flushPendingChange, 2000);
    },
    [state, prefs.soundEnabled, flushPendingChange]
  );

  // Undo
  const undo = useCallback(() => {
    if (undoStack.length === 0) return;
    const previousState = undoStack[undoStack.length - 1];
    setRedoStack((prev) => [...prev, state]);
    setUndoStack((prev) => prev.slice(0, -1));
    setState(previousState);
  }, [undoStack, state]);

  // Redo
  const redo = useCallback(() => {
    if (redoStack.length === 0) return;
    const nextState = redoStack[redoStack.length - 1];
    setUndoStack((prev) => [...prev, state]);
    setRedoStack((prev) => prev.slice(0, -1));
    setState(nextState);
  }, [redoStack, state]);

  // Hold button handlers for continuous increment/decrement
  const startHold = useCallback(
    (player: 1 | 2, delta: number) => {
      if (tossAnimating) return;

      // First click happens immediately
      updateScore(player, delta);

      // Start repeating after 400ms delay
      holdTimerRef.current = setTimeout(() => {
        holdIntervalRef.current = setInterval(() => {
          updateScore(player, delta);
        }, 100); // Repeat every 100ms
      }, 400);
    },
    [tossAnimating, updateScore]
  );

  const stopHold = useCallback(() => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      const { shortcuts } = prefs;

      if (e.key === shortcuts.player1Up) {
        e.preventDefault();
        updateScore(1, 1);
      } else if (e.key === shortcuts.player1Down) {
        e.preventDefault();
        updateScore(1, -1);
      } else if (e.key === shortcuts.player2Up) {
        e.preventDefault();
        updateScore(2, 1);
      } else if (e.key === shortcuts.player2Down) {
        e.preventDefault();
        updateScore(2, -1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [prefs.shortcuts, updateScore]);

  // Set score directly (for input)
  const setScore = useCallback(
    (player: 1 | 2, newScore: number) => {
      const playerKey = player === 1 ? 'player1' : 'player2';
      const currentScore = state[playerKey].score;
      if (newScore === currentScore) return;

      // Save current state for undo
      setUndoStack((prev) => [...prev.slice(-19), state]);
      setRedoStack([]);

      // Calculate delta for history
      const delta = newScore - currentScore;

      // Update score
      setState((prev) => ({
        ...prev,
        [playerKey]: {
          ...prev[playerKey],
          score: Math.max(0, newScore),
        },
      }));

      // Show last change indicator
      setLastChange({ player, change: delta });
      if (lastChangeTimer.current) clearTimeout(lastChangeTimer.current);
      lastChangeTimer.current = setTimeout(() => setLastChange(null), 2000);

      // Add to history immediately (no debounce for direct input)
      flushPendingChange();
      setState((prev) => ({
        ...prev,
        history: [
          ...prev.history,
          {
            timestamp: Date.now(),
            player,
            change: delta,
            newScore: Math.max(0, newScore),
          },
        ],
      }));
    },
    [state, flushPendingChange]
  );

  // Reset scores
  const resetScores = () => {
    setUndoStack((prev) => [...prev.slice(-19), state]);
    setRedoStack([]);
    setState((prev) => ({
      ...prev,
      player1: { ...prev.player1, score: 0 },
      player2: { ...prev.player2, score: 0 },
      history: [],
    }));
    setShowResetConfirm(false);
  };

  // Toggle fullscreen
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };

  // Do toss animation
  const doToss = useCallback(() => {
    if (tossAnimating) return;

    setTossAnimating(true);
    setTossWinner(null);
    setShowConfetti(false);

    // Decide winner before animation
    const winner: 1 | 2 = Math.random() < 0.5 ? 1 : 2;

    // Animation: switch between players with increasing speed
    const steps = 20;
    let currentStep = 0;
    let currentPlayer: 1 | 2 = 1;

    const animate = () => {
      currentPlayer = currentPlayer === 1 ? 2 : 1;
      setTossHighlight(currentPlayer);

      currentStep++;

      if (currentStep < steps) {
        // Speed increases: start at 300ms, end at 50ms
        const delay = 300 - (currentStep / steps) * 250;
        setTimeout(animate, delay);
      } else {
        // Final step: land on winner
        setTimeout(() => {
          setTossHighlight(winner);
          setTossWinner(winner);
          setState((prev) => ({ ...prev, lastTossWinner: winner }));

          // Show confetti
          setShowConfetti(true);

          // End animation after confetti
          setTimeout(() => {
            setTossAnimating(false);
            setShowConfetti(false);
            setTossHighlight(null);
          }, 3000);
        }, 100);
      }
    };

    animate();
  }, [tossAnimating]);

  // Open popup window
  const openPopupWindow = () => {
    const width = 400;
    const height = 700;
    const left = window.screenX + (window.outerWidth - width) / 2;
    const top = window.screenY + (window.outerHeight - height) / 2;
    window.open(
      '/tools/lore-counter?popup=true',
      'lore-counter',
      `width=${width},height=${height},left=${left},top=${top},resizable=yes`
    );
  };

  // Format timer
  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;

      // Undo/Redo with Ctrl
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'z') {
          e.preventDefault();
          undo();
          return;
        }
        if (e.key === 'y') {
          e.preventDefault();
          redo();
          return;
        }
      }

      switch (e.key) {
        case 'ArrowUp':
          e.preventDefault();
          updateScore(1, 1);
          break;
        case 'ArrowDown':
          e.preventDefault();
          updateScore(1, -1);
          break;
        case 'w':
        case 'W':
          updateScore(2, 1);
          break;
        case 's':
        case 'S':
          updateScore(2, -1);
          break;
        case ' ':
          e.preventDefault();
          setTimerRunning((prev) => !prev);
          break;
        case 't':
        case 'T':
          doToss();
          break;
        case 'r':
        case 'R':
          setShowResetConfirm(true);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [updateScore, undo, redo, doToss]);

  // Theme classes
  const themeClasses = prefs.theme === 'dark'
    ? 'bg-gray-900 text-white'
    : 'bg-gray-100 text-gray-900';

  const cardClasses = prefs.theme === 'dark'
    ? 'bg-gray-800 border-gray-700'
    : 'bg-white border-gray-300';

  // Confetti component
  const Confetti = () => {
    const colors = ['#F59E0B', '#8B5CF6', '#10B981', '#EF4444', '#3B82F6', '#6B7280'];
    const confettiPieces = Array.from({ length: 50 }, (_, i) => ({
      id: i,
      color: colors[Math.floor(Math.random() * colors.length)],
      left: Math.random() * 100,
      delay: Math.random() * 0.5,
      duration: 1 + Math.random() * 2,
      size: 8 + Math.random() * 8,
    }));

    return (
      <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
        {confettiPieces.map((piece) => (
          <div
            key={piece.id}
            className="absolute animate-confetti"
            style={{
              left: `${piece.left}%`,
              top: '-20px',
              width: piece.size,
              height: piece.size,
              backgroundColor: piece.color,
              animationDelay: `${piece.delay}s`,
              animationDuration: `${piece.duration}s`,
              borderRadius: Math.random() > 0.5 ? '50%' : '0%',
              transform: `rotate(${Math.random() * 360}deg)`,
            }}
          />
        ))}
        <style>{`
          @keyframes confetti {
            0% { transform: translateY(0) rotate(0deg); opacity: 1; }
            100% { transform: translateY(100vh) rotate(720deg); opacity: 0; }
          }
          .animate-confetti {
            animation: confetti linear forwards;
          }
        `}</style>
      </div>
    );
  };

  // Player counter component
  const PlayerCounter = ({ player, playerState, rotation = 0, isHorizontal = false, isHighlighted = false, isWinner = false }: { player: 1 | 2; playerState: PlayerState; rotation?: number; isHorizontal?: boolean; isHighlighted?: boolean; isWinner?: boolean }) => {
    const colors = LORCANA_COLORS[playerState.color];
    const displayName = playerState.name || (player === 1 ? t.loreCounter.player1Default : t.loreCounter.player2Default);
    const isLastChanged = lastChange?.player === player;

    // Container style - always include rotation, scale changes for highlight
    const getTransform = () => {
      const parts: string[] = [];
      if (!isHorizontal && rotation !== 0) {
        parts.push(`rotate(${rotation}deg)`);
      }
      // Always include scale to avoid transform interpolation issues
      parts.push(isHighlighted ? 'scale(1.02)' : 'scale(1)');
      return parts.join(' ');
    };

    return (
      <div
        className={`${isHorizontal ? 'w-full h-full' : 'flex-1'} flex flex-row relative overflow-hidden transition-[filter] duration-300 ${isHighlighted ? 'brightness-125' : ''} ${!isHighlighted && tossAnimating ? 'brightness-50' : ''}`}
        style={{ transform: getTransform() }}
      >
        {/* Gradient background */}
        <div className={`absolute inset-0 bg-gradient-to-br ${colors.gradient}`} />

        {/* Overlay pattern */}
        <div className="absolute inset-0 opacity-10" style={{
          backgroundImage: `radial-gradient(circle at 25% 25%, white 1px, transparent 1px), radial-gradient(circle at 75% 75%, white 1px, transparent 1px)`,
          backgroundSize: '50px 50px'
        }} />

        {/* Confetti for winner */}
        {isWinner && showConfetti && <Confetti />}

        {/* Winner text */}
        {isWinner && showConfetti && (
          <div className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none">
            <div className="text-4xl md:text-6xl font-black text-white animate-winner-bounce px-8 py-4 rounded-2xl backdrop-blur-sm bg-black/40 border-2 border-white/30 shadow-2xl">
              {t.loreCounter.tossResult.replace('{player}', displayName)}
            </div>
          </div>
        )}

        {/* Left zone - Minus */}
        <button
          onPointerDown={(e) => { e.preventDefault(); (e.target as HTMLElement).setPointerCapture(e.pointerId); startHold(player, -1); }}
          onPointerUp={(e) => { (e.target as HTMLElement).releasePointerCapture(e.pointerId); stopHold(); }}
          onPointerCancel={stopHold}
          onPointerLeave={stopHold}
          disabled={tossAnimating}
          className={`flex-1 flex items-center justify-center transition-all duration-200 hover:bg-black/10 active:bg-black/20 group relative z-10 select-none touch-none ${tossAnimating ? 'cursor-not-allowed' : ''}`}
        >
          <div className="text-4xl md:text-5xl font-light text-white/40 group-hover:text-white/70 group-active:text-white group-active:scale-90 transition-all duration-200 pointer-events-none">
            −
          </div>
        </button>

        {/* Center - Score */}
        <div className="flex flex-col items-center justify-center px-4 py-6 relative z-10">
          {/* Player name with glow - hidden on mobile horizontal */}
          {!isHorizontal && (
            <div className="text-xl md:text-2xl font-bold mb-4 text-white drop-shadow-lg tracking-wide uppercase">
              <span className="relative">
                {displayName}
                <span className="absolute inset-0 blur-sm text-white/50">{displayName}</span>
              </span>
            </div>
          )}

          {/* Score container */}
          <div className="relative">
            {/* Outer glow ring */}
            <div className={`absolute -inset-4 rounded-[2rem] bg-gradient-to-br ${colors.gradient} opacity-30 blur-xl`} />

            {/* Score box with name inside for horizontal mode */}
            <div className={`relative bg-black/20 backdrop-blur-sm rounded-3xl border-2 border-white/30 shadow-2xl flex flex-col items-center justify-center ${isHorizontal ? 'w-44 h-44 md:w-60 md:h-60' : 'w-52 h-52 md:w-60 md:h-60'} ${isLastChanged ? 'animate-score-pop' : ''}`}>
              {/* Score input */}
              <input
                type="number"
                min="0"
                value={playerState.score}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!isNaN(val)) {
                    setScore(player, val);
                  }
                }}
                disabled={tossAnimating}
                className={`w-full bg-transparent font-black text-white text-center focus:outline-none transition-all duration-300 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none disabled:cursor-not-allowed ${isHorizontal ? 'text-8xl md:text-9xl h-auto' : 'text-9xl md:text-9xl h-full'}`}
                style={{ textShadow: '0 4px 20px rgba(0,0,0,0.5), 0 0 40px rgba(255,255,255,0.3)' }}
              />

              {/* Player name inside the box for horizontal mode - at bottom */}
              {isHorizontal && (
                <div className="text-xs md:text-base font-bold text-white/80 tracking-wide uppercase whitespace-nowrap">
                  {displayName}
                </div>
              )}
            </div>

            {/* Last change indicator */}
            {isLastChanged && lastChange && (
              <div
                className={`absolute -top-4 -right-4 px-4 py-2 rounded-full text-lg font-bold text-white shadow-xl animate-change-pop ${
                  lastChange.change > 0 ? 'bg-gradient-to-r from-green-400 to-emerald-600' : 'bg-gradient-to-r from-red-400 to-rose-600'
                }`}
              >
                {lastChange.change > 0 ? '+' : ''}{lastChange.change}
              </div>
            )}
          </div>
        </div>

        {/* Right zone - Plus */}
        <button
          onPointerDown={(e) => { e.preventDefault(); (e.target as HTMLElement).setPointerCapture(e.pointerId); startHold(player, 1); }}
          onPointerUp={(e) => { (e.target as HTMLElement).releasePointerCapture(e.pointerId); stopHold(); }}
          onPointerCancel={stopHold}
          onPointerLeave={stopHold}
          disabled={tossAnimating}
          className={`flex-1 flex items-center justify-center transition-all duration-200 hover:bg-black/10 active:bg-black/20 group relative z-10 select-none touch-none ${tossAnimating ? 'cursor-not-allowed' : ''}`}
        >
          <div className="text-4xl md:text-5xl font-light text-white/40 group-hover:text-white/70 group-active:text-white group-active:scale-90 transition-all duration-200 pointer-events-none">
            +
          </div>
        </button>

        {/* CSS Animations - only triggered by user actions */}
        <style>{`
          @keyframes score-pop {
            0% { transform: scale(1); }
            50% { transform: scale(1.1); }
            100% { transform: scale(1); }
          }
          @keyframes change-pop {
            0% { transform: scale(0) rotate(-10deg); opacity: 0; }
            50% { transform: scale(1.2) rotate(5deg); }
            100% { transform: scale(1) rotate(0deg); opacity: 1; }
          }
          @keyframes winner-bounce {
            0%, 100% { transform: scale(1) rotate(-2deg); }
            25% { transform: scale(1.1) rotate(2deg); }
            50% { transform: scale(1) rotate(-2deg); }
            75% { transform: scale(1.05) rotate(1deg); }
          }
          .animate-score-pop {
            animation: score-pop 0.3s ease-out;
          }
          .animate-change-pop {
            animation: change-pop 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
          }
          .animate-winner-bounce {
            animation: winner-bounce 0.6s ease-in-out infinite;
          }
        `}</style>
      </div>
    );
  };

  return (
    <>
      {!isPopup && (
        <SEO
          title={t.loreCounter.title}
          description={t.loreCounter.subtitle}
          path="/tools/lore-counter"
          keywords={['lore', 'counter', 'score', 'lorcana']}
        />
      )}

      <div className={`h-screen overflow-hidden ${themeClasses} flex flex-col`}>
        {/* Header bar */}
        <div className={`${cardClasses} border-b px-2 md:px-4 py-2 md:py-3 flex items-center justify-between`}>
          {/* Left actions */}
          <div className="flex items-center gap-1 md:gap-3">
            <button
              onClick={() => setShowSettings(true)}
              className="p-2 md:p-3 rounded-lg md:rounded-xl hover:bg-gray-700/50 transition"
              title={t.loreCounter.settings}
            >
              <Settings className="w-5 h-5 md:w-7 md:h-7" />
            </button>
          </div>


          {/* Right actions */}
          <div className="flex items-center gap-1 md:gap-3">
            <button
              onClick={undo}
              disabled={undoStack.length === 0}
              className="p-2 md:p-3 rounded-lg md:rounded-xl hover:bg-gray-700/50 transition disabled:opacity-30"
              title={t.loreCounter.undo}
            >
              <Undo2 className="w-5 h-5 md:w-7 md:h-7" />
            </button>
            <button
              onClick={redo}
              disabled={redoStack.length === 0}
              className="p-2 md:p-3 rounded-lg md:rounded-xl hover:bg-gray-700/50 transition disabled:opacity-30"
              title={t.loreCounter.redo}
            >
              <Redo2 className="w-5 h-5 md:w-7 md:h-7" />
            </button>
            <button
              onClick={toggleFullscreen}
              className="p-2 md:p-3 rounded-lg md:rounded-xl hover:bg-gray-700/50 transition"
              title={isFullscreen ? t.loreCounter.exitFullscreen : t.loreCounter.fullscreen}
            >
              {isFullscreen ? <Minimize className="w-5 h-5 md:w-7 md:h-7" /> : <Maximize className="w-5 h-5 md:w-7 md:h-7" />}
            </button>
          </div>
        </div>

        {/* Main content */}
        {prefs.orientation === 'vertical' ? (
          <div className="flex-1 flex flex-col relative">
            {/* Player 2 (opponent - top) */}
            <PlayerCounter
              player={2}
              playerState={state.player2}
              rotation={180}
              isHighlighted={tossHighlight === 2}
              isWinner={tossWinner === 2}
            />

            {/* Divider line */}
            <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-white/30 to-transparent" />

            {/* Player 1 (me - bottom) */}
            <PlayerCounter
              player={1}
              playerState={state.player1}
              isHighlighted={tossHighlight === 1}
              isWinner={tossWinner === 1}
            />

            {/* Timer overlay */}
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
              <div className={`flex items-center gap-2 px-3 py-2 rounded-xl ${prefs.theme === 'dark' ? 'bg-gray-800/95' : 'bg-white/95'} backdrop-blur-sm shadow-xl border ${prefs.theme === 'dark' ? 'border-gray-700' : 'border-gray-300'}`}>
                {/* Play/Pause button */}
                <button
                  onClick={() => setTimerRunning(!timerRunning)}
                  className="p-1.5 rounded-lg hover:bg-gray-700/30 transition"
                >
                  {timerRunning ? <Pause className="w-4 h-4 md:w-5 md:h-5" /> : <Play className="w-4 h-4 md:w-5 md:h-5" />}
                </button>

                {/* Timers stacked */}
                <div className="flex flex-col items-center">
                  <span
                    className={`font-mono text-lg md:text-2xl font-bold leading-tight ${timerSeconds <= 300 ? 'text-red-500' : ''}`}
                    style={{ transform: 'rotate(180deg)' }}
                  >
                    {formatTimer(timerSeconds)}
                  </span>
                  <span
                    className={`font-mono text-lg md:text-2xl font-bold leading-tight ${timerSeconds <= 300 ? 'text-red-500' : ''}`}
                  >
                    {formatTimer(timerSeconds)}
                  </span>
                </div>

                {/* Reset button */}
                <button
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerSeconds(prefs.timerDuration);
                  }}
                  className="p-1.5 rounded-lg hover:bg-gray-700/30 transition"
                  title={t.loreCounter.timerReset}
                >
                  <RotateCcw className="w-4 h-4 md:w-5 md:h-5" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 relative">
            {/* Player zones container */}
            <div ref={horizontalContainerRef} className="absolute inset-0 flex flex-row overflow-hidden">
              {/* Player 2 (opponent - left) */}
              <div className="flex-1 h-full relative overflow-hidden">
                {containerSize.height > 0 && (
                  <div
                    className="absolute"
                    style={{
                      top: '50%',
                      left: '50%',
                      width: containerSize.height,
                      height: containerSize.width / 2,
                      transform: 'translate(-50%, -50%) rotate(90deg)',
                    }}
                  >
                    <PlayerCounter
                      player={2}
                      playerState={state.player2}
                      isHorizontal
                      isHighlighted={tossHighlight === 2}
                      isWinner={tossWinner === 2}
                    />
                  </div>
                )}
              </div>

              {/* Divider line */}
              <div className="w-0.5 flex-shrink-0 bg-gradient-to-b from-transparent via-white/30 to-transparent" />

              {/* Player 1 (me - right) */}
              <div className="flex-1 h-full relative overflow-hidden">
                {containerSize.height > 0 && (
                  <div
                    className="absolute"
                    style={{
                      top: '50%',
                      left: '50%',
                      width: containerSize.height,
                      height: containerSize.width / 2,
                      transform: 'translate(-50%, -50%) rotate(-90deg)',
                    }}
                  >
                    <PlayerCounter
                      player={1}
                      playerState={state.player1}
                      isHorizontal
                      isHighlighted={tossHighlight === 1}
                      isWinner={tossWinner === 1}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Timer overlay - outside player zones container */}
            <div className="absolute left-1/2 top-1/2 z-20 pointer-events-auto" style={{ transform: 'translate(-50%, -50%)' }}>
              <div className={`flex flex-col items-center gap-2 md:gap-4 px-2 py-2 md:px-4 md:py-4 rounded-lg md:rounded-xl ${prefs.theme === 'dark' ? 'bg-gray-800' : 'bg-white'} shadow-xl border ${prefs.theme === 'dark' ? 'border-gray-700' : 'border-gray-300'}`}>
                {/* Play/Pause button */}
                <button
                  onClick={() => setTimerRunning(!timerRunning)}
                  className="p-1 md:p-2 rounded-lg hover:bg-gray-700/30 transition"
                  style={{ transform: 'rotate(-90deg)' }}
                >
                  {timerRunning ? <Pause className="w-4 h-4 md:w-6 md:h-6" /> : <Play className="w-4 h-4 md:w-6 md:h-6" />}
                </button>

                {/* Timers side by side */}
                <div className="flex items-center">
                  <span
                    className={`font-mono text-xs md:text-lg font-bold whitespace-nowrap tabular-nums ${timerSeconds <= 300 ? 'text-red-500' : ''}`}
                    style={{ transform: 'rotate(90deg)', marginRight: '-15px', width: '50px', textAlign: 'center' }}
                  >
                    {formatTimer(timerSeconds)}
                  </span>
                  <span
                    className={`font-mono text-xs md:text-lg font-bold whitespace-nowrap tabular-nums ${timerSeconds <= 300 ? 'text-red-500' : ''}`}
                    style={{ transform: 'rotate(-90deg)', marginLeft: '-15px', width: '50px', textAlign: 'center' }}
                  >
                    {formatTimer(timerSeconds)}
                  </span>
                </div>

                {/* Reset button */}
                <button
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerSeconds(prefs.timerDuration);
                  }}
                  className="p-1 md:p-2 rounded-lg hover:bg-gray-700/30 transition"
                  style={{ transform: 'rotate(-90deg)' }}
                  title={t.loreCounter.timerReset}
                >
                  <RotateCcw className="w-4 h-4 md:w-6 md:h-6" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Footer bar */}
        <div className={`${cardClasses} border-t px-2 md:px-4 py-2 md:py-3 flex items-center justify-between`}>
          <button
            onClick={() => setShowResetConfirm(true)}
            className="p-2 md:p-3 rounded-lg md:rounded-xl bg-red-500/20 text-red-400 hover:bg-red-500/30 transition"
            title={t.loreCounter.reset}
          >
            <RotateCcw className="w-5 h-5 md:w-7 md:h-7" />
          </button>

          <div className="flex items-center gap-1 md:gap-3">
            <button
              onClick={doToss}
              disabled={tossAnimating}
              className="p-2 md:p-3 rounded-lg md:rounded-xl hover:bg-gray-700/50 transition disabled:opacity-50 disabled:cursor-not-allowed"
              title={t.loreCounter.toss}
            >
              <Dices className={`w-5 h-5 md:w-7 md:h-7 ${tossAnimating ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => setShowHistory(true)}
              className="p-2 md:p-3 rounded-lg md:rounded-xl hover:bg-gray-700/50 transition"
              title={t.loreCounter.history}
            >
              <History className="w-5 h-5 md:w-7 md:h-7" />
            </button>
          </div>

          {!isPopup && (
            <button
              onClick={openPopupWindow}
              className="p-2 md:p-3 rounded-lg md:rounded-xl bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 transition"
              title={t.loreCounter.openWindow}
            >
              <ExternalLink className="w-5 h-5 md:w-7 md:h-7" />
            </button>
          )}
        </div>

        {/* Reset Confirmation Modal */}
        {showResetConfirm && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setShowResetConfirm(false)}>
            <div className={`${cardClasses} rounded-xl p-6 max-w-sm w-full border`} onClick={(e) => e.stopPropagation()}>
              <h3 className="text-xl font-bold mb-2">{t.loreCounter.resetConfirmTitle}</h3>
              <p className={prefs.theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                {t.loreCounter.resetConfirmMessage}
              </p>
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setShowResetConfirm(false)}
                  className={`flex-1 px-4 py-2 rounded-lg border ${cardClasses} hover:bg-gray-700/50 transition`}
                >
                  {t.loreCounter.cancel}
                </button>
                <button
                  onClick={resetScores}
                  className="flex-1 px-4 py-2 rounded-lg bg-red-500 text-white hover:bg-red-600 transition"
                >
                  {t.loreCounter.confirm}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* History Modal */}
        {showHistory && (
          <HistoryModal
            history={state.history}
            player1Name={state.player1.name || t.loreCounter.player1Default}
            player2Name={state.player2.name || t.loreCounter.player2Default}
            onClose={() => setShowHistory(false)}
            onClear={() => setState({ ...state, history: [] })}
            theme={prefs.theme}
            cardClasses={cardClasses}
          />
        )}

        {/* Settings Modal */}
        {showSettings && (
          <SettingsModal
            prefs={prefs}
            setPrefs={setPrefs}
            state={state}
            setState={setState}
            setTimerSeconds={setTimerSeconds}
            onClose={() => setShowSettings(false)}
            cardClasses={cardClasses}
          />
        )}
      </div>
    </>
  );
}

// History Modal Component
function HistoryModal({
  history,
  player1Name,
  player2Name,
  onClose,
  onClear,
  theme,
  cardClasses,
}: {
  history: HistoryEntry[];
  player1Name: string;
  player2Name: string;
  onClose: () => void;
  onClear: () => void;
  theme: 'dark' | 'light';
  cardClasses: string;
}) {
  const { t } = useLanguage();

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className={`${cardClasses} rounded-xl p-6 max-w-md w-full border max-h-[80vh] flex flex-col`} onClick={(e) => e.stopPropagation()}>
        <h3 className="text-xl font-bold mb-4">{t.loreCounter.history}</h3>

        <div className="flex-1 overflow-y-auto mb-4">
          {history.length === 0 ? (
            <p className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
              {t.loreCounter.historyEmpty}
            </p>
          ) : (
            <div className="space-y-2">
              {[...history].reverse().map((entry, i) => (
                <div
                  key={i}
                  className={`p-2 rounded-lg ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}`}
                >
                  <span className="font-medium">
                    {entry.player === 1 ? player1Name : player2Name}
                  </span>
                  :{' '}
                  <span className={entry.change > 0 ? 'text-green-400' : 'text-red-400'}>
                    {entry.change > 0 ? '+' : ''}
                    {entry.change}
                  </span>{' '}
                  <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                    (→ {entry.newScore})
                  </span>
                  <span className={`text-xs ml-2 ${theme === 'dark' ? 'text-gray-500' : 'text-gray-400'}`}>
                    {new Date(entry.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className={`flex-1 px-4 py-2 rounded-lg border ${cardClasses} hover:bg-gray-700/50 transition`}
          >
            {t.loreCounter.close}
          </button>
          {history.length > 0 && (
            <button
              onClick={onClear}
              className="flex-1 px-4 py-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition"
            >
              {t.loreCounter.clearHistory}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// Shortcut Input Component
function ShortcutInput({
  label,
  shortcutKey,
  onChangeKey,
  cardClasses,
  pressKeyLabel,
}: {
  label: string;
  shortcutKey: string;
  onChangeKey: (key: string) => void;
  cardClasses: string;
  pressKeyLabel: string;
}) {
  const [isListening, setIsListening] = useState(false);

  useEffect(() => {
    if (!isListening) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      onChangeKey(e.key);
      setIsListening(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isListening, onChangeKey]);

  const formatKey = (key: string) => {
    const keyNames: Record<string, string> = {
      ArrowUp: '↑',
      ArrowDown: '↓',
      ArrowLeft: '←',
      ArrowRight: '→',
      ' ': 'Space',
    };
    return keyNames[key] || key.toUpperCase();
  };

  return (
    <div className="flex items-center justify-between">
      <span className="text-sm">{label}</span>
      <button
        onClick={() => setIsListening(true)}
        className={`px-3 py-1 rounded-lg border text-sm min-w-[80px] ${cardClasses} ${isListening ? 'ring-2 ring-purple-500' : ''}`}
      >
        {isListening ? pressKeyLabel : formatKey(shortcutKey)}
      </button>
    </div>
  );
}

// Settings Modal Component
function SettingsModal({
  prefs,
  setPrefs,
  state,
  setState,
  setTimerSeconds,
  onClose,
  cardClasses,
}: {
  prefs: LoreCounterPrefs;
  setPrefs: (prefs: LoreCounterPrefs) => void;
  state: LoreCounterState;
  setState: (state: LoreCounterState) => void;
  setTimerSeconds: (seconds: number) => void;
  onClose: () => void;
  cardClasses: string;
}) {
  const { t } = useLanguage();
  const colors: LorcanaColor[] = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className={`${cardClasses} rounded-xl p-6 max-w-md w-full border max-h-[80vh] overflow-y-auto`} onClick={(e) => e.stopPropagation()}>
        <h3 className="text-xl font-bold mb-6">{t.loreCounter.settings}</h3>

        {/* Player 2 settings (opponent) */}
        <div className="mb-6">
          <h4 className="font-semibold mb-2">{t.loreCounter.player2Default}</h4>
          <input
            type="text"
            value={state.player2.name}
            onChange={(e) =>
              setState({ ...state, player2: { ...state.player2, name: e.target.value } })
            }
            placeholder={t.loreCounter.player2Default}
            className={`w-full px-3 py-2 rounded-lg border ${cardClasses} mb-2`}
          />
          <div className="flex gap-2">
            {colors.map((color) => (
              <button
                key={color}
                onClick={() =>
                  setState({ ...state, player2: { ...state.player2, color } })
                }
                className={`w-8 h-8 rounded-full ${LORCANA_COLORS[color].bg} ${
                  state.player2.color === color ? 'ring-2 ring-white ring-offset-2 ring-offset-gray-800' : ''
                }`}
              />
            ))}
          </div>
        </div>

        {/* Player 1 settings (me) */}
        <div className="mb-6">
          <h4 className="font-semibold mb-2">{t.loreCounter.player1Default}</h4>
          <input
            type="text"
            value={state.player1.name}
            onChange={(e) =>
              setState({ ...state, player1: { ...state.player1, name: e.target.value } })
            }
            placeholder={t.loreCounter.player1Default}
            className={`w-full px-3 py-2 rounded-lg border ${cardClasses} mb-2`}
          />
          <div className="flex gap-2">
            {colors.map((color) => (
              <button
                key={color}
                onClick={() =>
                  setState({ ...state, player1: { ...state.player1, color } })
                }
                className={`w-8 h-8 rounded-full ${LORCANA_COLORS[color].bg} ${
                  state.player1.color === color ? 'ring-2 ring-white ring-offset-2 ring-offset-gray-800' : ''
                }`}
              />
            ))}
          </div>
        </div>

        {/* Orientation */}
        <div className="mb-6">
          <h4 className="font-semibold mb-2">{t.loreCounter.orientation}</h4>
          <div className="flex gap-2">
            <button
              onClick={() => setPrefs({ ...prefs, orientation: 'vertical' })}
              className={`flex-1 px-4 py-2 rounded-lg border flex items-center justify-center gap-2 ${
                prefs.orientation === 'vertical'
                  ? 'bg-purple-500 text-white border-purple-500'
                  : cardClasses
              }`}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <rect x="3" y="1" width="10" height="6" rx="1" />
                <rect x="3" y="9" width="10" height="6" rx="1" />
              </svg>
              {t.loreCounter.vertical}
            </button>
            <button
              onClick={() => setPrefs({ ...prefs, orientation: 'horizontal' })}
              className={`flex-1 px-4 py-2 rounded-lg border flex items-center justify-center gap-2 ${
                prefs.orientation === 'horizontal'
                  ? 'bg-purple-500 text-white border-purple-500'
                  : cardClasses
              }`}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <rect x="1" y="3" width="6" height="10" rx="1" />
                <rect x="9" y="3" width="6" height="10" rx="1" />
              </svg>
              {t.loreCounter.horizontal}
            </button>
          </div>
        </div>

        {/* Timer duration */}
        <div className="mb-6">
          <h4 className="font-semibold mb-2">{t.loreCounter.timerDuration}</h4>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="1"
              max="180"
              value={Math.floor(prefs.timerDuration / 60)}
              onChange={(e) => {
                const mins = parseInt(e.target.value, 10);
                if (!isNaN(mins) && mins > 0) {
                  setPrefs({ ...prefs, timerDuration: mins * 60 });
                  setTimerSeconds(mins * 60);
                }
              }}
              className={`w-20 px-3 py-2 rounded-lg border ${cardClasses} text-center [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none`}
            />
            <span>min</span>
          </div>
        </div>

        {/* Theme */}
        <div className="mb-6">
          <h4 className="font-semibold mb-2">{t.loreCounter.theme}</h4>
          <div className="flex gap-2">
            <button
              onClick={() => setPrefs({ ...prefs, theme: 'dark' })}
              className={`flex-1 px-4 py-2 rounded-lg border flex items-center justify-center gap-2 ${
                prefs.theme === 'dark'
                  ? 'bg-purple-500 text-white border-purple-500'
                  : cardClasses
              }`}
            >
              {t.loreCounter.themeDark}
            </button>
            <button
              onClick={() => setPrefs({ ...prefs, theme: 'light' })}
              className={`flex-1 px-4 py-2 rounded-lg border flex items-center justify-center gap-2 ${
                prefs.theme === 'light'
                  ? 'bg-purple-500 text-white border-purple-500'
                  : cardClasses
              }`}
            >
              {t.loreCounter.themeLight}
            </button>
          </div>
        </div>

        {/* Sound */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-semibold">{t.loreCounter.sounds}</h4>
              <p className="text-sm text-gray-400">
                {prefs.soundEnabled ? t.loreCounter.soundsEnabled : t.loreCounter.soundsDisabled}
              </p>
            </div>
            <button
              onClick={() => setPrefs({ ...prefs, soundEnabled: !prefs.soundEnabled })}
              className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-gray-900 ${
                prefs.soundEnabled ? 'bg-purple-600' : 'bg-gray-600'
              }`}
            >
              <span
                className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${
                  prefs.soundEnabled ? 'translate-x-7' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Keyboard Shortcuts */}
        <div className="mb-6">
          <h4 className="font-semibold mb-3">{t.loreCounter.shortcuts}</h4>
          <div className="space-y-2">
            <ShortcutInput
              label={`${t.loreCounter.player1Default} +1`}
              shortcutKey={prefs.shortcuts.player1Up}
              onChangeKey={(key) => setPrefs({ ...prefs, shortcuts: { ...prefs.shortcuts, player1Up: key } })}
              cardClasses={cardClasses}
              pressKeyLabel={t.loreCounter.pressKey}
            />
            <ShortcutInput
              label={`${t.loreCounter.player1Default} -1`}
              shortcutKey={prefs.shortcuts.player1Down}
              onChangeKey={(key) => setPrefs({ ...prefs, shortcuts: { ...prefs.shortcuts, player1Down: key } })}
              cardClasses={cardClasses}
              pressKeyLabel={t.loreCounter.pressKey}
            />
            <ShortcutInput
              label={`${t.loreCounter.player2Default} +1`}
              shortcutKey={prefs.shortcuts.player2Up}
              onChangeKey={(key) => setPrefs({ ...prefs, shortcuts: { ...prefs.shortcuts, player2Up: key } })}
              cardClasses={cardClasses}
              pressKeyLabel={t.loreCounter.pressKey}
            />
            <ShortcutInput
              label={`${t.loreCounter.player2Default} -1`}
              shortcutKey={prefs.shortcuts.player2Down}
              onChangeKey={(key) => setPrefs({ ...prefs, shortcuts: { ...prefs.shortcuts, player2Down: key } })}
              cardClasses={cardClasses}
              pressKeyLabel={t.loreCounter.pressKey}
            />
          </div>
        </div>

        {/* Close button */}
        <button
          onClick={onClose}
          className="w-full px-4 py-2 rounded-lg bg-purple-500 text-white hover:bg-purple-600 transition"
        >
          {t.loreCounter.close}
        </button>
      </div>
    </div>
  );
}

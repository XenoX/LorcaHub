import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useParams, useNavigate } from 'react-router-dom';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { useLoreCounterSocket, Role } from '../hooks/useLoreCounterSocket';
import { RoleSelectionModal } from '../components/loreCounter/RoleSelectionModal';
import { ShareSessionModal } from '../components/loreCounter/ShareSessionModal';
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
  Share2,
  Users,
  Wifi,
  WifiOff,
  ArrowUpDown,
  Monitor,
  UserPlus,
  Home,
  Timer,
  Loader2,
  UserX,
  Plus,
  Minus,
} from 'lucide-react';
import loreIcon from '@/assets/icons/lore.png';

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
// accent: the ink colour, deep: the dark edge of the player panel background
const LORCANA_COLORS: Record<LorcanaColor, { bg: string; text: string; border: string; gradient: string; glow: string; accent: string; deep: string }> = {
  Amber: {
    bg: 'bg-amber-500',
    text: 'text-amber-500',
    border: 'border-amber-500',
    gradient: 'from-amber-400 via-amber-500 to-orange-600',
    glow: 'shadow-amber-500/50',
    accent: '#f59e0b',
    deep: '#78350f'
  },
  Amethyst: {
    bg: 'bg-purple-500',
    text: 'text-purple-500',
    border: 'border-purple-500',
    gradient: 'from-purple-400 via-purple-500 to-violet-700',
    glow: 'shadow-purple-500/50',
    accent: '#8b5cf6',
    deep: '#2e1065'
  },
  Emerald: {
    bg: 'bg-emerald-500',
    text: 'text-emerald-500',
    border: 'border-emerald-500',
    gradient: 'from-emerald-400 via-emerald-500 to-teal-700',
    glow: 'shadow-emerald-500/50',
    accent: '#10b981',
    deep: '#022c22'
  },
  Ruby: {
    bg: 'bg-red-500',
    text: 'text-red-500',
    border: 'border-red-500',
    gradient: 'from-red-400 via-red-500 to-rose-700',
    glow: 'shadow-red-500/50',
    accent: '#ef4444',
    deep: '#450a0a'
  },
  Sapphire: {
    bg: 'bg-blue-500',
    text: 'text-blue-500',
    border: 'border-blue-500',
    gradient: 'from-blue-400 via-blue-500 to-indigo-700',
    glow: 'shadow-blue-500/50',
    accent: '#3b82f6',
    deep: '#172554'
  },
  Steel: {
    bg: 'bg-slate-400',
    text: 'text-slate-400',
    border: 'border-slate-400',
    gradient: 'from-slate-300 via-slate-400 to-slate-600',
    glow: 'shadow-slate-400/50',
    accent: '#94a3b8',
    deep: '#0f172a'
  },
};

// Lorcana is won at 20 lore: the ring around each score fills one segment per lore
const LORE_TO_WIN = 20;

function LoreRing({ score, won }: { score: number; won: boolean }) {
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const step = circumference / LORE_TO_WIN;
  const segment = step * 0.78;
  return (
    <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full -rotate-90 overflow-visible" aria-hidden>
      {Array.from({ length: LORE_TO_WIN }, (_, i) => {
        const filled = i < score;
        return (
          <circle
            key={i}
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            strokeWidth={filled ? 4 : 2.5}
            strokeLinecap="round"
            stroke={filled ? (won ? '#fde68a' : 'rgba(255,255,255,0.95)') : 'rgba(255,255,255,0.18)'}
            strokeDasharray={`${segment} ${circumference - segment}`}
            strokeDashoffset={-i * step - (step - segment) / 2}
            style={{
              transition: 'stroke 200ms, stroke-width 200ms',
              filter: filled ? `drop-shadow(0 0 ${won ? 3 : 1.5}px ${won ? '#fbbf24' : 'rgba(255,255,255,0.6)'})` : undefined,
            }}
          />
        );
      })}
    </svg>
  );
}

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
  const { user } = useAuth();
  const { roomId } = useParams<{ roomId?: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isPopup = searchParams.get('popup') === 'true';
  const isSharedMode = !!roomId;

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

  // Redo stack for undone actions
  const [redoStack, setRedoStack] = useState<HistoryEntry[]>([]);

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
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [showTimer, setShowTimer] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lastChange, setLastChange] = useState<{ player: 1 | 2; change: number } | null>(null);
  const [barsHidden, setBarsHidden] = useState(false);
  const touchStartRef = useRef<{ y: number; time: number } | null>(null);
  const autoHideTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Shared mode state
  const [showRoleSelection, setShowRoleSelection] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showDisconnectedModal, setShowDisconnectedModal] = useState(false);
  const [wasConnected, setWasConnected] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [hasCheckedRoom, setHasCheckedRoom] = useState(false);
  const [manualSwapPlayers, setManualSwapPlayers] = useState(false);
  const [streamMode, setStreamMode] = useState(false);

  // Toss animation state (declared early for socket callback)
  const [tossAnimating, setTossAnimating] = useState(false);
  const [tossHighlight, setTossHighlight] = useState<1 | 2 | null>(null);
  const [tossWinner, setTossWinner] = useState<1 | 2 | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);

  // Socket callbacks (stable references)
  const handleRoomNotFound = useCallback(() => {
    navigate('/tools/lore-counter');
  }, [navigate]);

  const handleRoomClosed = useCallback(() => {
    navigate('/tools/lore-counter');
  }, [navigate]);

  // Toss callback - needs to be defined before socketHook but uses tossAnimating
  const tossAnimatingRef = useRef(false);
  useEffect(() => {
    tossAnimatingRef.current = tossAnimating;
  }, [tossAnimating]);

  const handleSocketToss = useCallback((winner: 1 | 2) => {
    if (tossAnimatingRef.current) return;

    setTossAnimating(true);
    setTossWinner(null);
    setShowConfetti(false);

    // Animation: switch between players with increasing speed
    const steps = 20;
    let currentStep = 0;
    let currentPlayer: 1 | 2 = 1;

    const animate = () => {
      currentPlayer = currentPlayer === 1 ? 2 : 1;
      setTossHighlight(currentPlayer);

      currentStep++;

      if (currentStep < steps) {
        const delay = 300 - (currentStep / steps) * 250;
        setTimeout(animate, delay);
      } else {
        setTimeout(() => {
          setTossHighlight(winner);
          setTossWinner(winner);
          setState((prev) => ({ ...prev, lastTossWinner: winner }));
          setShowConfetti(true);

          setTimeout(() => {
            setTossAnimating(false);
            setShowConfetti(false);
            setTossHighlight(null);
          }, 3000);
        }, 100);
      }
    };

    animate();
  }, []);

  // Socket hook for shared mode
  const socketHook = useLoreCounterSocket({
    roomId: isSharedMode ? roomId : undefined,
    onRoomNotFound: handleRoomNotFound,
    onRoomClosed: handleRoomClosed,
    onToss: handleSocketToss,
  });

  // Horizontal mode container dimensions
  const horizontalContainerRef = useRef<HTMLDivElement>(null);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });

  // Detect compact mode based on orientation
  // Vertical: compact if height is small
  // Horizontal: compact if width is small
  const [isCompact, setIsCompact] = useState(() => {
    if (typeof window === 'undefined') return false;
    const savedPrefs = localStorage.getItem('loreCounter_prefs');
    const orientation = savedPrefs ? JSON.parse(savedPrefs).orientation : 'vertical';
    if (orientation === 'vertical') {
      return window.innerHeight < 600;
    } else {
      return window.innerWidth < 700;
    }
  });

  // Detect when to hide score box frame
  // Vertical: hide if width is small
  // Horizontal: hide if height is small
  const [hideScoreFrame, setHideScoreFrame] = useState(() => {
    if (typeof window === 'undefined') return false;
    const savedPrefs = localStorage.getItem('loreCounter_prefs');
    const orientation = savedPrefs ? JSON.parse(savedPrefs).orientation : 'vertical';
    if (orientation === 'vertical') {
      return window.innerWidth < 500;
    } else {
      return window.innerHeight < 620;
    }
  });

  // Debounce refs
  const pendingChange = useRef<{ player: 1 | 2; total: number } | null>(null);
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);
  const lastChangeTimer = useRef<NodeJS.Timeout | null>(null);

  // Hold button refs
  const holdTimerRef = useRef<NodeJS.Timeout | null>(null);
  const holdIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Track previous scores for sound on remote changes
  const prevScoresRef = useRef<{ player1: number; player2: number } | null>(null);

  // Animation key to force fresh animation on score change
  const [animationKey, setAnimationKey] = useState({ player1: 0, player2: 0 });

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

  // Wake Lock to prevent screen from sleeping on mobile
  useEffect(() => {
    let wakeLock: WakeLockSentinel | null = null;

    const requestWakeLock = async () => {
      try {
        if ('wakeLock' in navigator) {
          wakeLock = await navigator.wakeLock.request('screen');
        }
      } catch (err) {
        // Wake lock request failed - usually due to low battery or other system restrictions
        console.log('Wake lock request failed:', err);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        requestWakeLock();
      }
    };

    requestWakeLock();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (wakeLock) {
        wakeLock.release();
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Detect compact mode on resize based on orientation
  // Vertical: compact if height is small (with higher threshold if timer is shown)
  // Horizontal: compact if width is small
  useEffect(() => {
    const handleResize = () => {
      if (prefs.orientation === 'vertical') {
        const heightThreshold = showTimer ? 700 : 600;
        setIsCompact(window.innerHeight < heightThreshold);
        setHideScoreFrame(window.innerWidth < 500);
      } else {
        setIsCompact(window.innerWidth < 700);
        setHideScoreFrame(window.innerHeight < 620);
      }
    };
    handleResize(); // Run immediately to update based on current state
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [prefs.orientation, showTimer]);

  // Measure horizontal container size (it also changes when the bars are shown or hidden)
  useEffect(() => {
    const element = horizontalContainerRef.current;
    if (!element) return;
    const measureContainer = () => {
      const rect = element.getBoundingClientRect();
      setContainerSize({ width: rect.width, height: rect.height });
    };

    measureContainer();
    const observer = new ResizeObserver(measureContainer);
    observer.observe(element);
    return () => observer.disconnect();
  }, [prefs.orientation]);

  // Bar heights: the counters sit between the top and bottom bars instead of under them
  const topBarRef = useRef<HTMLDivElement>(null);
  const bottomBarRef = useRef<HTMLDivElement>(null);
  const [barHeights, setBarHeights] = useState({ top: 0, bottom: 0 });
  useEffect(() => {
    const top = topBarRef.current;
    const bottom = bottomBarRef.current;
    if (!top || !bottom) return;
    const measureBars = () => setBarHeights({ top: top.offsetHeight, bottom: bottom.offsetHeight });
    measureBars();
    const observer = new ResizeObserver(measureBars);
    observer.observe(top);
    observer.observe(bottom);
    return () => observer.disconnect();
  }, []);

  // Reset state when roomId changes (new room)
  useEffect(() => {
    setHasCheckedRoom(false);
    setWasConnected(false);
    setShowDisconnectedModal(false);
  }, [roomId]);

  // Shared mode: Check room and show role selection when connected
  useEffect(() => {
    if (!isSharedMode || !socketHook.isConnected || socketHook.myRole || isJoining || hasCheckedRoom) return;

    const checkAndShowRoleSelection = async () => {
      setHasCheckedRoom(true);
      const result = await socketHook.checkRoom();
      if (result.exists) {
        // Room exists, show role selection
        setShowRoleSelection(true);
      } else {
        // Room doesn't exist, we're creating it
        setIsJoining(true);
        const displayName = user?.displayName || t.loreCounter?.player1Default || 'Player 1';
        const success = await socketHook.createRoom(displayName, {
          player1: { ...state.player1, name: displayName },
          player2: state.player2,
          timerDuration: prefs.timerDuration,
        });
        setIsJoining(false);
        if (success) {
          // Show share modal after creating a session
          setShowShareModal(true);
        } else {
          navigate('/tools/lore-counter');
        }
      }
    };

    checkAndShowRoleSelection();
  }, [isSharedMode, socketHook.isConnected, socketHook.myRole, isJoining, hasCheckedRoom]);

  // Shared mode: Sync timer from shared state
  useEffect(() => {
    if (!isSharedMode || !socketHook.sharedState) return;

    const { timerSeconds, timerRunning: sharedTimerRunning, timerStartedAt } = socketHook.sharedState;

    if (sharedTimerRunning && timerStartedAt) {
      // Calculate elapsed time based on server timestamp
      const elapsed = Math.floor((Date.now() - timerStartedAt) / 1000);
      const remaining = Math.max(0, timerSeconds - elapsed);
      setTimerSeconds(remaining);
      setTimerRunning(true);
      // Show timer for all participants when it's started
      setShowTimer(true);
    } else {
      setTimerSeconds(timerSeconds);
      setTimerRunning(false);
    }
  }, [isSharedMode, socketHook.sharedState?.timerSeconds, socketHook.sharedState?.timerRunning, socketHook.sharedState?.timerStartedAt]);

  // Track connection status and show disconnection modal
  useEffect(() => {
    if (isSharedMode && socketHook.isConnected && socketHook.myRole) {
      // We're connected with a role - mark as was connected
      setWasConnected(true);
      setShowDisconnectedModal(false);
    } else if (isSharedMode && wasConnected && !socketHook.isConnected && !socketHook.isReconnecting) {
      // We were connected but lost connection and reconnection attempts are done - show modal
      setShowDisconnectedModal(true);
    }
  }, [isSharedMode, socketHook.isConnected, socketHook.myRole, wasConnected, socketHook.isReconnecting]);

  // Handle role selection
  const handleRoleSelect = async (role: Role, displayName: string) => {
    setIsJoining(true);
    setShowRoleSelection(false);
    const success = await socketHook.joinRoom(role, displayName);
    setIsJoining(false);
    if (!success) {
      setShowRoleSelection(true);
    }
  };

  // Create shared session
  const handleCreateSession = () => {
    const newRoomId = crypto.randomUUID().slice(0, 8);
    navigate(`/tools/lore-counter/${newRoomId}`);
  };

  // Disconnection modal handlers
  const handleReconnect = () => {
    socketHook.reconnect();
  };

  const handleNewSharedSession = () => {
    setShowDisconnectedModal(false);
    setWasConnected(false);
    // Disconnect and clear before navigating to prevent auto-reconnect to old room
    socketHook.disconnectAndClear();
    const newRoomId = crypto.randomUUID().slice(0, 8);
    navigate(`/tools/lore-counter/${newRoomId}`);
  };

  const handleNewLocalSession = () => {
    setShowDisconnectedModal(false);
    setWasConnected(false);
    socketHook.disconnectAndClear();
    navigate('/tools/lore-counter/app');
  };

  const handleBackToSite = () => {
    setShowDisconnectedModal(false);
    setWasConnected(false);
    socketHook.disconnectAndClear();
    navigate('/');
  };

  // Get effective state (shared or local)
  const effectiveState = isSharedMode && socketHook.sharedState
    ? {
        player1: socketHook.sharedState.player1,
        player2: socketHook.sharedState.player2,
        history: state.history, // History is local
        lastTossWinner: state.lastTossWinner,
      }
    : state;

  // Determine if players should be swapped (for player2 role or manual swap)
  // Using XOR: player2 auto-swaps, but manual swap can override any role
  const shouldSwapPlayers = (socketHook.myRole === 'player2') !== manualSwapPlayers;

  // Get display players based on swap
  const displayPlayer1 = shouldSwapPlayers ? effectiveState.player2 : effectiveState.player1;
  const displayPlayer2 = shouldSwapPlayers ? effectiveState.player1 : effectiveState.player2;
  const displayPlayer1Num = shouldSwapPlayers ? 2 : 1;
  const displayPlayer2Num = shouldSwapPlayers ? 1 : 2;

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

  // Play sound on remote score changes (shared mode)
  useEffect(() => {
    if (!isSharedMode || !socketHook.sharedState) return;

    const currentScores = {
      player1: socketHook.sharedState.player1.score,
      player2: socketHook.sharedState.player2.score,
    };

    // Skip on first render
    if (prevScoresRef.current === null) {
      prevScoresRef.current = currentScores;
      return;
    }

    const prev = prevScoresRef.current;

    // Detect changes and play sound
    if (currentScores.player1 !== prev.player1) {
      const delta = currentScores.player1 - prev.player1;
      playSound(delta > 0 ? 'up' : 'down');
      setLastChange((prevChange) => {
        if (prevChange && prevChange.player === 1) {
          return { player: 1, change: prevChange.change + delta };
        }
        return { player: 1, change: delta };
      });
      setAnimationKey((k) => ({ ...k, player1: k.player1 + 1 }));
      if (lastChangeTimer.current) clearTimeout(lastChangeTimer.current);
      lastChangeTimer.current = setTimeout(() => setLastChange(null), 2000);
    } else if (currentScores.player2 !== prev.player2) {
      const delta = currentScores.player2 - prev.player2;
      playSound(delta > 0 ? 'up' : 'down');
      setLastChange((prevChange) => {
        if (prevChange && prevChange.player === 2) {
          return { player: 2, change: prevChange.change + delta };
        }
        return { player: 2, change: delta };
      });
      setAnimationKey((k) => ({ ...k, player2: k.player2 + 1 }));
      if (lastChangeTimer.current) clearTimeout(lastChangeTimer.current);
      lastChangeTimer.current = setTimeout(() => setLastChange(null), 2000);
    }

    prevScoresRef.current = currentScores;
  }, [isSharedMode, socketHook.sharedState?.player1.score, socketHook.sharedState?.player2.score]);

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
      // In shared mode, check permission and use socket
      if (isSharedMode) {
        if (!socketHook.canInteractWithPlayer(player)) {
          return; // No permission
        }
        // Use socket to update score
        // Sound and lastChange indicator are handled by the useEffect watching sharedState
        socketHook.updateScore(player, delta);

        // Also update local history for shared mode
        setRedoStack([]);
        if (pendingChange.current?.player === player) {
          pendingChange.current.total += delta;
        } else {
          flushPendingChange();
          pendingChange.current = { player, total: delta };
        }
        if (debounceTimer.current) clearTimeout(debounceTimer.current);
        debounceTimer.current = setTimeout(flushPendingChange, 2000);
        return;
      }

      // Local mode: existing logic
      // Clear redo stack when making a new action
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

      // Show last change indicator - accumulate if same player
      setLastChange((prev) => {
        if (prev && prev.player === player) {
          return { player, change: prev.change + delta };
        }
        return { player, change: delta };
      });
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
    [state, prefs.soundEnabled, flushPendingChange, isSharedMode, socketHook]
  );

  // Undo - reverse the last action from history
  const undo = useCallback(() => {
    if (state.history.length === 0) return;

    const lastEntry = state.history[state.history.length - 1];
    const playerKey = lastEntry.player === 1 ? 'player1' : 'player2';
    const newScore = Math.max(0, state[playerKey].score - lastEntry.change);

    // Store for redo
    setRedoStack((prev) => [...prev, lastEntry]);

    setState((prev) => ({
      ...prev,
      [playerKey]: {
        ...prev[playerKey],
        score: newScore,
      },
      history: prev.history.slice(0, -1),
    }));

    // Update shared state if in shared mode (send the inverse delta)
    if (isSharedMode && socketHook.canInteractWithPlayer(lastEntry.player)) {
      socketHook.updateScore(lastEntry.player, -lastEntry.change);
    }
  }, [state, isSharedMode, socketHook]);

  // Redo - reapply the last undone action
  const redo = useCallback(() => {
    if (redoStack.length === 0) return;

    const entryToRedo = redoStack[redoStack.length - 1];
    const playerKey = entryToRedo.player === 1 ? 'player1' : 'player2';
    const newScore = Math.max(0, state[playerKey].score + entryToRedo.change);

    setRedoStack((prev) => prev.slice(0, -1));

    setState((prev) => ({
      ...prev,
      [playerKey]: {
        ...prev[playerKey],
        score: newScore,
      },
      history: [
        ...prev.history,
        {
          ...entryToRedo,
          timestamp: Date.now(),
          newScore,
        },
      ],
    }));

    // Update shared state if in shared mode (send the delta to reapply)
    if (isSharedMode && socketHook.canInteractWithPlayer(entryToRedo.player)) {
      socketHook.updateScore(entryToRedo.player, entryToRedo.change);
    }
  }, [redoStack, state, isSharedMode, socketHook]);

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

  // Reset scores
  const resetScores = () => {
    if (isSharedMode) {
      if (!socketHook.canResetScores()) {
        setShowResetConfirm(false);
        return;
      }
      socketHook.resetScores();
      setShowResetConfirm(false);
      return;
    }

    setRedoStack([]);
    setState((prev) => ({
      ...prev,
      player1: { ...prev.player1, score: 0 },
      player2: { ...prev.player2, score: 0 },
      history: [],
    }));
    setShowResetConfirm(false);
  };

  // Toggle timer (play/pause)
  const toggleTimer = useCallback(() => {
    if (isSharedMode) {
      // In shared mode, sync via socket
      const newRunning = !timerRunning;
      socketHook.updateTimer(timerSeconds, newRunning);
      // Local state will be updated via socket event
    } else {
      setTimerRunning((prev) => !prev);
    }
  }, [isSharedMode, timerRunning, timerSeconds, socketHook]);

  // Reset timer
  const resetTimer = useCallback(() => {
    if (isSharedMode) {
      // In shared mode, sync via socket
      const duration = socketHook.sharedState?.timerDuration || prefs.timerDuration;
      socketHook.updateTimer(duration, false);
      // Local state will be updated via socket event
    } else {
      setTimerRunning(false);
      setTimerSeconds(prefs.timerDuration);
    }
  }, [isSharedMode, prefs.timerDuration, socketHook]);

  // Toggle fullscreen with mobile optimizations
  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      try {
        // Request fullscreen with navigation UI hidden (for immersive mode on mobile)
        await document.documentElement.requestFullscreen({ navigationUI: 'hide' });

        // Try to lock screen orientation to current orientation
        const orientation = screen.orientation as ScreenOrientation & { lock?: (type: string) => Promise<void> };
        if (orientation?.lock) {
          try {
            await orientation.lock(orientation.type);
          } catch {
            // Orientation lock not supported or not allowed
          }
        }
      } catch {
        // Fullscreen not supported
      }
    } else {
      // Unlock orientation when exiting fullscreen
      const orientation = screen.orientation as ScreenOrientation & { unlock?: () => void };
      if (orientation?.unlock) {
        try {
          orientation.unlock();
        } catch {
          // Ignore errors
        }
      }
      document.exitFullscreen();
    }
  };

  // Auto-hide bars when entering fullscreen
  useEffect(() => {
    if (isFullscreen) {
      setBarsHidden(true);
    } else {
      setBarsHidden(false);
      // Clear auto-hide timer when exiting fullscreen
      if (autoHideTimerRef.current) {
        clearTimeout(autoHideTimerRef.current);
        autoHideTimerRef.current = null;
      }
    }
  }, [isFullscreen]);

  // Start auto-hide timer when bars are shown in fullscreen
  const startAutoHideTimer = useCallback(() => {
    if (autoHideTimerRef.current) {
      clearTimeout(autoHideTimerRef.current);
    }
    autoHideTimerRef.current = setTimeout(() => {
      if (isFullscreen) {
        setBarsHidden(true);
      }
    }, 5000);
  }, [isFullscreen]);

  // Reset auto-hide timer on bar interaction
  const handleBarInteraction = useCallback(() => {
    if (isFullscreen && !barsHidden) {
      startAutoHideTimer();
    }
  }, [isFullscreen, barsHidden, startAutoHideTimer]);

  // Swipe gesture handlers for showing bars in fullscreen
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchStartRef.current = { y: touch.clientY, time: Date.now() };
  }, []);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!touchStartRef.current || !isFullscreen) return;

    const touch = e.changedTouches[0];
    const deltaY = touch.clientY - touchStartRef.current.y;
    const deltaTime = Date.now() - touchStartRef.current.time;
    const screenHeight = window.innerHeight;
    const startY = touchStartRef.current.y;

    // Minimum swipe distance and max time for gesture
    const minSwipeDistance = 50;
    const maxSwipeTime = 300;

    if (Math.abs(deltaY) > minSwipeDistance && deltaTime < maxSwipeTime && barsHidden) {
      // Swipe from top going down -> show bars
      if (startY < screenHeight * 0.15 && deltaY > 0) {
        setBarsHidden(false);
        startAutoHideTimer();
      }
      // Swipe from bottom going up -> show bars
      else if (startY > screenHeight * 0.85 && deltaY < 0) {
        setBarsHidden(false);
        startAutoHideTimer();
      }
    }

    touchStartRef.current = null;
  }, [barsHidden, isFullscreen, startAutoHideTimer]);

  // Tap on edge zones to show bars when hidden in fullscreen
  const handleEdgeTap = useCallback(() => {
    if (barsHidden && isFullscreen) {
      setBarsHidden(false);
      startAutoHideTimer();
    }
  }, [barsHidden, isFullscreen, startAutoHideTimer]);

  // Do toss - decides winner and starts animation
  const doToss = useCallback(() => {
    if (tossAnimating) return;

    // Decide winner
    const winner: 1 | 2 = Math.random() < 0.5 ? 1 : 2;

    // In shared mode, emit toss to all participants (animation triggered by socket event)
    if (isSharedMode) {
      socketHook.emitToss(winner);
      return;
    }

    // Local mode: run animation directly using the same logic as handleSocketToss
    handleSocketToss(winner);
  }, [tossAnimating, isSharedMode, socketHook, handleSocketToss]);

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
          toggleTimer();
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
  }, [updateScore, undo, redo, doToss, toggleTimer]);

  // Theme classes
  const themeClasses = prefs.theme === 'dark'
    ? 'bg-gray-900 text-white'
    : 'bg-gray-100 text-gray-900';

  const cardClasses = prefs.theme === 'dark'
    ? 'bg-gray-800 border-gray-700'
    : 'bg-white border-gray-300';

  // Top and bottom bars: translucent over the counters, same button size everywhere
  const compactBars = isCompact || hideScoreFrame;
  const barClasses = prefs.theme === 'dark'
    ? 'bg-gray-950/70 border-white/10 text-gray-100 backdrop-blur-md'
    : 'bg-white/75 border-black/10 text-gray-800 backdrop-blur-md';
  const barBtn = `inline-flex flex-shrink-0 items-center justify-center rounded-xl transition active:scale-95 ${compactBars ? 'w-9 h-9' : 'w-10 h-10 md:w-11 md:h-11'}`;
  const barBtnIdle = prefs.theme === 'dark' ? 'text-gray-300 hover:bg-white/10 hover:text-white' : 'text-gray-600 hover:bg-black/5 hover:text-gray-900';
  const barBtnOn = 'bg-blue-500/25 text-blue-300';
  const barIcon = compactBars ? 'w-[18px] h-[18px]' : 'w-5 h-5 md:w-6 md:h-6';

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
  const PlayerCounter = ({ player, playerState, rotation = 0, isHorizontal = false, isHighlighted = false, isWinner = false, canInteract = true, animKey = 0 }: { player: 1 | 2; playerState: PlayerState; rotation?: number; isHorizontal?: boolean; isHighlighted?: boolean; isWinner?: boolean; canInteract?: boolean; animKey?: number }) => {
    const colors = LORCANA_COLORS[playerState.color];
    const displayName = playerState.name || (player === 1 ? t.loreCounter.player1Default : t.loreCounter.player2Default);
    const isLastChanged = lastChange?.player === player;
    const hasWon = playerState.score >= LORE_TO_WIN;

    // Check if content is actually rotated (for 6/9 indicator positioning)
    const isRotated = !isHorizontal && rotation !== 0 && !streamMode;

    // Container style - always include rotation, scale changes for highlight
    // In stream mode, don't apply rotation so everything is readable for viewers
    const getTransform = () => {
      const parts: string[] = [];
      if (isRotated) {
        parts.push(`rotate(${rotation}deg)`);
      }
      // Always include scale to avoid transform interpolation issues
      parts.push(isHighlighted ? 'scale(1.02)' : 'scale(1)');
      return parts.join(' ');
    };

    return (
      <div
        className={`${isHorizontal ? 'w-full h-full' : 'flex-1 min-h-0'} flex flex-row relative overflow-hidden transition-[filter] duration-300 ${isHighlighted ? 'brightness-125' : ''} ${!isHighlighted && tossAnimating ? 'brightness-50' : ''}`}
        style={{
          transform: getTransform(),
          // The score ring is sized from the panel itself (cqw / cqh units)
          containerType: 'size',
          ['--ring' as string]: 'min(74cqh, 58cqw, 24rem)',
          ['--btn' as string]: 'clamp(2.75rem, 15cqh, 4.5rem)',
        } as React.CSSProperties}
      >
        {/* Ink background: the colour glows from the centre and darkens towards the edges */}
        <div
          className="absolute inset-0"
          style={{ background: `radial-gradient(120% 95% at 50% 50%, ${colors.accent} 0%, ${colors.deep} 78%)` }}
        />
        <div
          className="absolute inset-0 opacity-[0.05] mix-blend-overlay"
          style={{
            backgroundImage: 'radial-gradient(circle at 50% 50%, white 1px, transparent 1.5px)',
            backgroundSize: '22px 22px',
          }}
        />
        <div className="absolute inset-0 shadow-[inset_0_0_80px_rgba(0,0,0,0.45)]" />

        {/* Confetti for winner */}
        {isWinner && showConfetti && <Confetti />}

        {/* Centre: score inside the lore ring (below the +/- zones) */}
        <div className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none">
          <div
            key={animKey}
            className={`relative flex flex-col items-center justify-center ${isLastChanged ? 'animate-score-pop' : ''}`}
            style={{ width: 'var(--ring)', height: 'var(--ring)' }}
          >
            {/* Soft halo behind the ring */}
            <div className={`absolute inset-[8%] rounded-full blur-2xl ${hasWon ? 'bg-amber-300/40' : 'bg-black/25'}`} />
            <div className="absolute inset-[7%] rounded-full bg-black/20 border border-white/10" />
            <LoreRing score={playerState.score} won={hasWon} />

            <div
              className="relative font-black text-white tabular-nums leading-none tracking-tight"
              style={{
                fontSize: playerState.score >= 100 ? 'calc(var(--ring) * 0.32)' : 'calc(var(--ring) * 0.42)',
                textShadow: '0 4px 24px rgba(0,0,0,0.45)',
              }}
            >
              {playerState.score}
            </div>
            <div
              className="relative mt-[3%] max-w-[70%] truncate font-bold uppercase tracking-[0.14em] text-white/80"
              style={{ fontSize: 'max(0.7rem, calc(var(--ring) * 0.065))' }}
            >
              {displayName}
            </div>
            <div
              className={`relative mt-[2%] flex items-center gap-1 font-semibold tabular-nums ${hasWon ? 'text-amber-200' : 'text-white/55'}`}
              style={{ fontSize: 'max(0.65rem, calc(var(--ring) * 0.05))' }}
            >
              <img src={loreIcon} alt="" className="w-[1.1em] h-[1.1em] object-contain brightness-0 invert opacity-70" />
              {Math.min(playerState.score, LORE_TO_WIN)}/{LORE_TO_WIN}
            </div>

            {/* Last change indicator */}
            {isLastChanged && lastChange && (
              <div
                className={`absolute top-[6%] right-[2%] px-3 py-1 rounded-full font-bold text-white shadow-xl ring-2 ring-white/30 animate-change-pop pointer-events-none tabular-nums ${
                  lastChange.change > 0 ? 'bg-emerald-500' : 'bg-rose-500'
                }`}
                style={{ fontSize: 'max(0.8rem, calc(var(--ring) * 0.07))' }}
              >
                {lastChange.change > 0 ? '+' : ''}{lastChange.change}
              </div>
            )}
          </div>
        </div>

        {/* Left half - Minus, Right half - Plus: the whole half is the hit area, the round button shows it */}
        {canInteract && ([-1, 1] as const).map((delta) => (
          <button
            key={delta}
            onPointerDown={(e) => { e.preventDefault(); (e.target as HTMLElement).setPointerCapture(e.pointerId); startHold(player, delta); }}
            onPointerUp={(e) => { (e.target as HTMLElement).releasePointerCapture(e.pointerId); stopHold(); }}
            onPointerCancel={stopHold}
            onPointerLeave={stopHold}
            disabled={tossAnimating}
            aria-label={delta > 0 ? '+1' : '-1'}
            className={`absolute top-0 bottom-0 w-1/2 ${delta < 0 ? 'left-0' : 'right-0'} transition-colors duration-200 hover:bg-white/[0.04] active:bg-black/15 group z-20 select-none touch-none ${tossAnimating ? 'cursor-not-allowed' : ''}`}
          >
            <span
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-full bg-white/10 border border-white/20 text-white/70 shadow-lg backdrop-blur-sm transition-all duration-150 group-hover:bg-white/20 group-hover:text-white group-active:scale-90 group-active:bg-white/30 pointer-events-none"
              style={{
                width: 'var(--btn)',
                height: 'var(--btn)',
                // Centred in the space between the panel edge and the ring
                ...(delta < 0
                  ? { left: 'calc((50cqw - var(--ring) / 2) / 2)' }
                  : { left: 'calc(50cqw - (50cqw - var(--ring) / 2) / 2)' }),
              }}
            >
              {delta < 0 ? <Minus className="w-1/2 h-1/2" strokeWidth={2.5} /> : <Plus className="w-1/2 h-1/2" strokeWidth={2.5} />}
            </span>
          </button>
        ))}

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

  const contentInsets = {
    top: barsHidden ? 0 : barHeights.top,
    bottom: barsHidden ? 0 : barHeights.bottom,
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

      <div
        className={`h-dvh overflow-hidden ${themeClasses} relative`}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Tap zones to show bars when hidden in fullscreen */}
        {isFullscreen && barsHidden && (
          <>
            <div
              className="absolute top-0 left-0 right-0 h-14 z-50 cursor-pointer"
              onClick={handleEdgeTap}
            />
            <div
              className="absolute bottom-0 left-0 right-0 h-14 z-50 cursor-pointer"
              onClick={handleEdgeTap}
            />
          </>
        )}

        {/* Header bar */}
        <div
          ref={topBarRef}
          className={`absolute top-0 left-0 right-0 z-40 ${barClasses} border-b flex items-center justify-between gap-2 transition-all duration-300 ${barsHidden ? '-translate-y-full opacity-0' : 'translate-y-0 opacity-100'} ${compactBars ? 'px-1.5 py-1' : 'px-2 md:px-4 py-1.5 md:py-2'}`}
          style={{ paddingTop: 'max(env(safe-area-inset-top), 0.25rem)' }}
          onClick={handleBarInteraction}
        >
          {/* Left actions */}
          <div className="flex items-center gap-1 md:gap-1.5 min-w-0 overflow-x-auto [scrollbar-width:none]">
            <button
              onClick={() => setShowSettings(true)}
              className={`${barBtn} ${barBtnIdle}`}
              title={t.loreCounter.settings}
            >
              <Settings className={barIcon} />
            </button>

            {/* Shared mode indicator */}
            {isSharedMode && (
              <div className="flex items-center gap-1 md:gap-1.5">
                <div
                  className={`${barBtn} ${socketHook.isConnected ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}
                  title={socketHook.isConnected ? (t.loreCounter?.connected || 'Connected') : (t.loreCounter?.disconnected || 'Disconnected')}
                >
                  {socketHook.isConnected ? <Wifi className={barIcon} /> : <WifiOff className={barIcon} />}
                </div>
                {/* TEST BUTTON - Only in development */}
                {import.meta.env.DEV && socketHook.isConnected && (
                  <button
                    onClick={() => socketHook.socket?.disconnect()}
                    className="px-2 py-1 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition text-xs"
                    title="Test disconnect"
                  >
                    TEST DC
                  </button>
                )}
                <button
                  onClick={() => setShowShareModal(true)}
                  className={`${barBtn} !w-auto px-3 gap-1.5 bg-purple-500/20 text-purple-300 hover:bg-purple-500/30 text-sm font-semibold`}
                >
                  <Users className={barIcon} />
                  <span>{socketHook.participants.length}</span>
                </button>
                {/* Swap players button - visible for creator and spectator */}
                {(socketHook.myRole === 'creator' || socketHook.myRole === 'spectator') && (
                  <button
                    onClick={() => setManualSwapPlayers((prev) => !prev)}
                    className={`${barBtn} ${manualSwapPlayers ? barBtnOn : barBtnIdle}`}
                    title={t.loreCounter?.swapPlayers || 'Swap players'}
                  >
                    <ArrowUpDown className={barIcon} />
                  </button>
                )}
              </div>
            )}

            {/* Stream mode button - always visible */}
            {(!isSharedMode || socketHook.myRole === 'creator' || socketHook.myRole === 'spectator') && (
              <button
                onClick={() => setStreamMode((prev) => !prev)}
                className={`${barBtn} ${streamMode ? 'bg-orange-500/25 text-orange-300' : barBtnIdle}`}
                title={t.loreCounter?.streamMode || 'Stream mode'}
              >
                <Monitor className={barIcon} />
              </button>
            )}

            {/* Timer toggle button */}
            <button
              onClick={() => setShowTimer((prev) => !prev)}
              className={`${barBtn} ${showTimer ? barBtnOn : barBtnIdle}`}
              title={t.loreCounter?.timer || 'Timer'}
            >
              <Timer className={barIcon} />
            </button>
          </div>

          {/* Right actions */}
          <div className={`flex items-center gap-1 md:gap-1.5`}>
            <button
              onClick={undo}
              disabled={state.history.length === 0}
              className={`${barBtn} ${barBtnIdle} disabled:opacity-30`}
              title={t.loreCounter.undo}
            >
              <Undo2 className={barIcon} />
            </button>
            <button
              onClick={redo}
              disabled={redoStack.length === 0}
              className={`${barBtn} ${barBtnIdle} disabled:opacity-30`}
              title={t.loreCounter.redo}
            >
              <Redo2 className={barIcon} />
            </button>
            <button
              onClick={toggleFullscreen}
              className={`${barBtn} ${barBtnIdle}`}
              title={isFullscreen ? t.loreCounter.exitFullscreen : t.loreCounter.fullscreen}
            >
              {isFullscreen ? <Minimize className={barIcon} /> : <Maximize className={barIcon} />}
            </button>
          </div>
        </div>

        {/* Main content - between the bars, full screen when they are hidden */}
        {prefs.orientation === 'vertical' ? (
          <div className="absolute inset-x-0 flex flex-col transition-[top,bottom] duration-300" style={contentInsets}>
            {/* Opponent (top) - displayPlayer2 */}
            <PlayerCounter
              player={displayPlayer2Num as 1 | 2}
              playerState={displayPlayer2}
              rotation={180}
              isHighlighted={tossHighlight === displayPlayer2Num}
              isWinner={tossWinner === displayPlayer2Num}
              canInteract={!isSharedMode || socketHook.canInteractWithPlayer(displayPlayer2Num as 1 | 2)}
              animKey={displayPlayer2Num === 1 ? animationKey.player1 : animationKey.player2}
            />

            {/* Divider line */}
            <div className="h-1 w-full flex-shrink-0 bg-black/70 shadow-[0_0_12px_rgba(0,0,0,0.6)]" />

            {/* Me (bottom) - displayPlayer1 */}
            <PlayerCounter
              player={displayPlayer1Num as 1 | 2}
              playerState={displayPlayer1}
              isHighlighted={tossHighlight === displayPlayer1Num}
              isWinner={tossWinner === displayPlayer1Num}
              canInteract={!isSharedMode || socketHook.canInteractWithPlayer(displayPlayer1Num as 1 | 2)}
              animKey={displayPlayer1Num === 1 ? animationKey.player1 : animationKey.player2}
            />

            {/* Timer overlay */}
            {showTimer && (
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
                <div className={`flex items-center gap-2 px-3 py-2 rounded-2xl ${barClasses} shadow-2xl border`}>
                  {/* Play/Pause button (hidden for players in shared mode) */}
                  {(!isSharedMode || socketHook.canControlTimer()) && (
                    <button
                      onClick={toggleTimer}
                      className="p-1.5 rounded-lg hover:bg-gray-700/30 transition"
                    >
                      {timerRunning ? <Pause className="w-4 h-4 md:w-5 md:h-5" /> : <Play className="w-4 h-4 md:w-5 md:h-5" />}
                    </button>
                  )}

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

                  {/* Reset button (hidden for players in shared mode) */}
                  {(!isSharedMode || socketHook.canControlTimer()) && (
                    <button
                      onClick={resetTimer}
                      className="p-1.5 rounded-lg hover:bg-gray-700/30 transition"
                      title={t.loreCounter.timerReset}
                    >
                      <RotateCcw className="w-4 h-4 md:w-5 md:h-5" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="absolute inset-x-0 transition-[top,bottom] duration-300" style={contentInsets}>
            {/* Player zones container */}
            <div ref={horizontalContainerRef} className="absolute inset-0 flex flex-row overflow-hidden">
              {streamMode ? (
                <>
                  {/* Stream mode: no rotation, both counters face down */}
                  {/* Opponent (left) - displayPlayer2 */}
                  <div className="flex-1 h-full">
                    <PlayerCounter
                      player={displayPlayer2Num as 1 | 2}
                      playerState={displayPlayer2}
                      isHorizontal
                      isHighlighted={tossHighlight === displayPlayer2Num}
                      isWinner={tossWinner === displayPlayer2Num}
                      canInteract={!isSharedMode || socketHook.canInteractWithPlayer(displayPlayer2Num as 1 | 2)}
                      animKey={displayPlayer2Num === 1 ? animationKey.player1 : animationKey.player2}
                    />
                  </div>

                  {/* Divider line */}
                  <div className="w-1 flex-shrink-0 bg-black/70 shadow-[0_0_12px_rgba(0,0,0,0.6)]" />

                  {/* Me (right) - displayPlayer1 */}
                  <div className="flex-1 h-full">
                    <PlayerCounter
                      player={displayPlayer1Num as 1 | 2}
                      playerState={displayPlayer1}
                      isHorizontal
                      isHighlighted={tossHighlight === displayPlayer1Num}
                      isWinner={tossWinner === displayPlayer1Num}
                      canInteract={!isSharedMode || socketHook.canInteractWithPlayer(displayPlayer1Num as 1 | 2)}
                      animKey={displayPlayer1Num === 1 ? animationKey.player1 : animationKey.player2}
                    />
                  </div>
                </>
              ) : (
                <>
                  {/* Normal mode: rotated containers for face-to-face play */}
                  {/* Opponent (left) - displayPlayer2 */}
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
                          player={displayPlayer2Num as 1 | 2}
                          playerState={displayPlayer2}
                          isHorizontal
                          isHighlighted={tossHighlight === displayPlayer2Num}
                          isWinner={tossWinner === displayPlayer2Num}
                          canInteract={!isSharedMode || socketHook.canInteractWithPlayer(displayPlayer2Num as 1 | 2)}
                          animKey={displayPlayer2Num === 1 ? animationKey.player1 : animationKey.player2}
                        />
                      </div>
                    )}
                  </div>

                  {/* Divider line */}
                  <div className="w-1 flex-shrink-0 bg-black/70 shadow-[0_0_12px_rgba(0,0,0,0.6)]" />

                  {/* Me (right) - displayPlayer1 */}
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
                          player={displayPlayer1Num as 1 | 2}
                          playerState={displayPlayer1}
                          isHorizontal
                          isHighlighted={tossHighlight === displayPlayer1Num}
                          isWinner={tossWinner === displayPlayer1Num}
                          canInteract={!isSharedMode || socketHook.canInteractWithPlayer(displayPlayer1Num as 1 | 2)}
                          animKey={displayPlayer1Num === 1 ? animationKey.player1 : animationKey.player2}
                        />
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Timer overlay - outside player zones container */}
            {showTimer && (
              <div className="absolute left-1/2 top-1/2 z-10 pointer-events-auto" style={{ transform: 'translate(-50%, -50%)' }}>
                {streamMode ? (
                  /* Stream mode: single timer, no rotation */
                  <div className={`flex items-center gap-2 px-3 py-2 rounded-2xl ${barClasses} shadow-2xl border`}>
                    {(!isSharedMode || socketHook.canControlTimer()) && (
                      <button
                        onClick={toggleTimer}
                        className="p-1.5 rounded-lg hover:bg-gray-700/30 transition"
                      >
                        {timerRunning ? <Pause className="w-4 h-4 md:w-5 md:h-5" /> : <Play className="w-4 h-4 md:w-5 md:h-5" />}
                      </button>
                    )}
                    <span
                      className={`font-mono text-lg md:text-2xl font-bold ${timerSeconds <= 300 ? 'text-red-500' : ''}`}
                    >
                      {formatTimer(timerSeconds)}
                    </span>
                    {(!isSharedMode || socketHook.canControlTimer()) && (
                      <button
                        onClick={resetTimer}
                        className="p-1.5 rounded-lg hover:bg-gray-700/30 transition"
                        title={t.loreCounter.timerReset}
                      >
                        <RotateCcw className="w-4 h-4 md:w-5 md:h-5" />
                      </button>
                    )}
                  </div>
                ) : (
                  /* Normal mode: dual rotated timers */
                  <div className={`flex flex-col items-center gap-2 md:gap-4 px-2 py-2 md:px-4 md:py-4 rounded-2xl ${barClasses} shadow-2xl border`}>
                    {/* Play/Pause button (hidden for players in shared mode) */}
                    {(!isSharedMode || socketHook.canControlTimer()) && (
                      <button
                        onClick={toggleTimer}
                        className="p-1 md:p-2 rounded-lg hover:bg-gray-700/30 transition"
                        style={{ transform: 'rotate(-90deg)' }}
                      >
                        {timerRunning ? <Pause className="w-4 h-4 md:w-6 md:h-6" /> : <Play className="w-4 h-4 md:w-6 md:h-6" />}
                      </button>
                    )}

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

                    {/* Reset button (hidden for players in shared mode) */}
                    {(!isSharedMode || socketHook.canControlTimer()) && (
                      <button
                        onClick={resetTimer}
                        className="p-1 md:p-2 rounded-lg hover:bg-gray-700/30 transition"
                        style={{ transform: 'rotate(-90deg)' }}
                        title={t.loreCounter.timerReset}
                      >
                        <RotateCcw className="w-4 h-4 md:w-6 md:h-6" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Footer bar */}
        <div
          ref={bottomBarRef}
          className={`absolute bottom-0 left-0 right-0 z-40 ${barClasses} border-t flex items-center justify-between gap-2 transition-all duration-300 ${barsHidden ? 'translate-y-full opacity-0' : 'translate-y-0 opacity-100'} ${compactBars ? 'px-1.5 py-1' : 'px-2 md:px-4 py-1.5 md:py-2'}`}
          style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 0.25rem)' }}
          onClick={handleBarInteraction}
        >
          <div className={`flex items-center gap-1 md:gap-1.5`}>
            <button
              onClick={() => setShowLeaveConfirm(true)}
              className={`${barBtn} ${barBtnIdle}`}
              title="Home"
            >
              <Home className={barIcon} />
            </button>
            <button
              onClick={() => setShowResetConfirm(true)}
              className={`${barBtn} bg-red-500/15 text-red-400 hover:bg-red-500/25`}
              title={t.loreCounter.reset}
            >
              <RotateCcw className={barIcon} />
            </button>
          </div>

          <div className={`flex items-center gap-1 md:gap-1.5`}>
            <button
              onClick={doToss}
              disabled={tossAnimating}
              className={`${barBtn} ${barBtnIdle} disabled:opacity-50 disabled:cursor-not-allowed`}
              title={t.loreCounter.toss}
            >
              <Dices className={`${barIcon} ${tossAnimating ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => setShowHistory(true)}
              className={`${barBtn} ${barBtnIdle}`}
              title={t.loreCounter.history}
            >
              <History className={barIcon} />
            </button>
          </div>

          {!isPopup && !isSharedMode && (
            <div className={`flex items-center gap-1 md:gap-1.5`}>
              <button
                onClick={handleCreateSession}
                className={`${barBtn} bg-purple-500/20 text-purple-300 hover:bg-purple-500/30`}
                title={t.loreCounter?.shareCounter || 'Share counter'}
              >
                <UserPlus className={barIcon} />
              </button>
              <button
                onClick={openPopupWindow}
                className={`${barBtn} ${barBtnIdle}`}
                title={t.loreCounter.openWindow}
              >
                <ExternalLink className={barIcon} />
              </button>
            </div>
          )}
          {!isPopup && isSharedMode && (
            <button
              onClick={() => setShowShareModal(true)}
              className={`${barBtn} bg-purple-500/20 text-purple-300 hover:bg-purple-500/30`}
              title={t.loreCounter?.shareSession || 'Share Session'}
            >
              <Share2 className={barIcon} />
            </button>
          )}
        </div>

        {/* Toss Winner Banner - displayed above the counters */}
        {tossWinner && showConfetti && (
          <div className="fixed inset-0 flex items-center justify-center z-30 pointer-events-none">
            <div className="max-w-[90vw] text-center text-3xl md:text-6xl font-black text-white animate-winner-bounce px-6 md:px-10 py-4 rounded-3xl backdrop-blur-md bg-gray-950/60 border border-white/20 shadow-2xl">
              {t.loreCounter.tossResult.replace('{player}', tossWinner === 1 ? (effectiveState.player1.name || t.loreCounter.player1Default) : (effectiveState.player2.name || t.loreCounter.player2Default))}
            </div>
          </div>
        )}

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

        {/* Leave Confirmation Modal */}
        {showLeaveConfirm && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setShowLeaveConfirm(false)}>
            <div className={`${cardClasses} rounded-xl p-6 max-w-sm w-full border`} onClick={(e) => e.stopPropagation()}>
              <h3 className="text-xl font-bold mb-2">{t.loreCounter?.leaveConfirmTitle || 'Leave?'}</h3>
              <p className={prefs.theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                {t.loreCounter?.leaveConfirmMessage || 'Are you sure you want to leave the counter?'}
              </p>
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => setShowLeaveConfirm(false)}
                  className={`flex-1 px-4 py-2 rounded-lg border ${cardClasses} hover:bg-gray-700/50 transition`}
                >
                  {t.loreCounter.cancel}
                </button>
                <button
                  onClick={() => navigate('/')}
                  className="flex-1 px-4 py-2 rounded-lg bg-purple-500 text-white hover:bg-purple-600 transition"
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
            player1Name={effectiveState.player1.name || t.loreCounter.player1Default}
            player2Name={effectiveState.player2.name || t.loreCounter.player2Default}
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
            state={effectiveState}
            setState={setState}
            setTimerSeconds={setTimerSeconds}
            onClose={() => setShowSettings(false)}
            cardClasses={cardClasses}
            isSharedMode={isSharedMode}
            canModifyColors={socketHook.canModifyColors()}
            onUpdatePlayerColor={socketHook.updatePlayerColor}
            onUpdatePlayerName={socketHook.updatePlayerName}
            canModifyPlayerName={socketHook.canModifyPlayerName}
          />
        )}

        {/* Role Selection Modal */}
        {showRoleSelection && socketHook.availableRoles && (
          <RoleSelectionModal
            availableRoles={socketHook.availableRoles}
            onSelect={handleRoleSelect}
            onClose={() => navigate('/tools/lore-counter')}
            cardClasses={cardClasses}
            theme={prefs.theme}
          />
        )}

        {/* Share Session Modal */}
        {showShareModal && isSharedMode && roomId && (
          <ShareSessionModal
            roomId={roomId}
            participants={socketHook.participants}
            mySocketId={socketHook.socket?.id}
            isCreator={socketHook.isCreator()}
            onClose={() => setShowShareModal(false)}
            onCloseSession={() => {
              socketHook.closeRoom();
              navigate('/tools/lore-counter');
            }}
            onKickParticipant={socketHook.isCreator() ? socketHook.kickParticipant : undefined}
            cardClasses={cardClasses}
            theme={prefs.theme}
          />
        )}

        {/* Reconnecting Modal */}
        {isSharedMode && wasConnected && socketHook.isReconnecting && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
            <div className={`${cardClasses} rounded-xl p-6 max-w-sm w-full border`}>
              <div className="flex items-center justify-center mb-4">
                <Loader2 className="w-12 h-12 text-purple-500 animate-spin" />
              </div>
              <h3 className="text-xl font-bold mb-2 text-center">{t.loreCounter?.reconnectingTitle || 'Reconnecting...'}</h3>
              <p className={`text-center mb-2 ${prefs.theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                {t.loreCounter?.reconnectingMessage || 'Attempting to reconnect to the session.'}
              </p>
              <p className={`text-center text-sm ${prefs.theme === 'dark' ? 'text-gray-500' : 'text-gray-500'}`}>
                {t.loreCounter?.reconnectingAttempt?.replace('{attempt}', String(socketHook.reconnectAttempt)).replace('{max}', '5') || `Attempt ${socketHook.reconnectAttempt}/5`}
              </p>
            </div>
          </div>
        )}

        {/* Disconnected Modal */}
        {showDisconnectedModal && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
            <div className={`${cardClasses} rounded-xl p-6 max-w-sm w-full border`}>
              <div className="flex items-center justify-center mb-4">
                <WifiOff className="w-12 h-12 text-red-500" />
              </div>
              <h3 className="text-xl font-bold mb-2 text-center">{t.loreCounter?.disconnectedTitle || 'Connection lost'}</h3>
              <p className={`text-center mb-6 ${prefs.theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                {t.loreCounter?.disconnectedMessage || 'You have been disconnected from the shared session.'}
              </p>
              <div className="flex flex-col gap-3">
                <button
                  onClick={handleReconnect}
                  className="w-full px-4 py-3 rounded-lg bg-purple-500 text-white hover:bg-purple-600 transition font-medium"
                >
                  {t.loreCounter?.reconnect || 'Reconnect'}
                </button>
                <button
                  onClick={handleNewSharedSession}
                  className="w-full px-4 py-3 rounded-lg bg-blue-500 text-white hover:bg-blue-600 transition font-medium"
                >
                  {t.loreCounter?.newSharedSession || 'New shared session'}
                </button>
                <button
                  onClick={handleNewLocalSession}
                  className={`w-full px-4 py-3 rounded-lg border ${cardClasses} hover:bg-gray-700/50 transition font-medium`}
                >
                  {t.loreCounter?.newLocalSession || 'Continue locally'}
                </button>
                <button
                  onClick={handleBackToSite}
                  className={`w-full px-4 py-3 rounded-lg ${prefs.theme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-600 hover:text-gray-800'} transition`}
                >
                  {t.loreCounter?.backToSite || 'Back to site'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Kicked Modal */}
        {socketHook.error === 'KICKED' && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
            <div className={`${cardClasses} rounded-xl p-6 max-w-sm w-full border`}>
              <div className="flex items-center justify-center mb-4">
                <UserX className="w-12 h-12 text-orange-500" />
              </div>
              <h3 className="text-xl font-bold mb-2 text-center">{t.loreCounter?.kickedTitle || 'Kicked from session'}</h3>
              <p className={`text-center mb-6 ${prefs.theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                {t.loreCounter?.kickedMessage || 'You have been kicked from the session by an administrator.'}
              </p>
              <div className="flex flex-col gap-3">
                <button
                  onClick={handleNewSharedSession}
                  className="w-full px-4 py-3 rounded-lg bg-blue-500 text-white hover:bg-blue-600 transition font-medium"
                >
                  {t.loreCounter?.newSharedSession || 'New shared session'}
                </button>
                <button
                  onClick={handleNewLocalSession}
                  className={`w-full px-4 py-3 rounded-lg border ${cardClasses} hover:bg-gray-700/50 transition font-medium`}
                >
                  {t.loreCounter?.newLocalSession || 'Continue locally'}
                </button>
                <button
                  onClick={handleBackToSite}
                  className={`w-full px-4 py-3 rounded-lg ${prefs.theme === 'dark' ? 'text-gray-400 hover:text-gray-300' : 'text-gray-600 hover:text-gray-800'} transition`}
                >
                  {t.loreCounter?.backToSite || 'Back to site'}
                </button>
              </div>
            </div>
          </div>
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
  isSharedMode = false,
  canModifyColors = true,
  onUpdatePlayerColor,
  onUpdatePlayerName,
  canModifyPlayerName,
}: {
  prefs: LoreCounterPrefs;
  setPrefs: (prefs: LoreCounterPrefs) => void;
  state: LoreCounterState;
  setState: (state: LoreCounterState) => void;
  setTimerSeconds: (seconds: number) => void;
  onClose: () => void;
  cardClasses: string;
  isSharedMode?: boolean;
  canModifyColors?: boolean;
  onUpdatePlayerColor?: (player: 1 | 2, color: LorcanaColor) => void;
  onUpdatePlayerName?: (player: 1 | 2, name: string) => void;
  canModifyPlayerName?: (player: 1 | 2) => boolean;
}) {
  const { t } = useLanguage();
  const colors: LorcanaColor[] = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];

  const handleNameChange = (player: 1 | 2, name: string) => {
    if (isSharedMode && onUpdatePlayerName) {
      onUpdatePlayerName(player, name);
    } else {
      const playerKey = player === 1 ? 'player1' : 'player2';
      setState({ ...state, [playerKey]: { ...state[playerKey], name } });
    }
  };

  const handleColorChange = (player: 1 | 2, color: LorcanaColor) => {
    if (isSharedMode && onUpdatePlayerColor) {
      onUpdatePlayerColor(player, color);
    } else {
      const playerKey = player === 1 ? 'player1' : 'player2';
      setState({ ...state, [playerKey]: { ...state[playerKey], color } });
    }
  };

  const canEditName = (player: 1 | 2) => {
    if (!isSharedMode) return true;
    return canModifyPlayerName ? canModifyPlayerName(player) : false;
  };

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
            onChange={(e) => handleNameChange(2, e.target.value)}
            placeholder={t.loreCounter.player2Default}
            className={`w-full px-3 py-2 rounded-lg border ${cardClasses} mb-2 ${!canEditName(2) ? 'opacity-50 cursor-not-allowed' : ''}`}
            disabled={!canEditName(2)}
          />
          <div className="flex gap-2">
            {colors.map((color) => (
              <button
                key={color}
                onClick={() => handleColorChange(2, color)}
                disabled={isSharedMode && !canModifyColors}
                className={`w-8 h-8 rounded-full ${LORCANA_COLORS[color].bg} ${
                  state.player2.color === color ? 'ring-2 ring-white ring-offset-2 ring-offset-gray-800' : ''
                } ${isSharedMode && !canModifyColors ? 'opacity-50 cursor-not-allowed' : ''}`}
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
            onChange={(e) => handleNameChange(1, e.target.value)}
            placeholder={t.loreCounter.player1Default}
            className={`w-full px-3 py-2 rounded-lg border ${cardClasses} mb-2 ${!canEditName(1) ? 'opacity-50 cursor-not-allowed' : ''}`}
            disabled={!canEditName(1)}
          />
          <div className="flex gap-2">
            {colors.map((color) => (
              <button
                key={color}
                onClick={() => handleColorChange(1, color)}
                disabled={isSharedMode && !canModifyColors}
                className={`w-8 h-8 rounded-full ${LORCANA_COLORS[color].bg} ${
                  state.player1.color === color ? 'ring-2 ring-white ring-offset-2 ring-offset-gray-800' : ''
                } ${isSharedMode && !canModifyColors ? 'opacity-50 cursor-not-allowed' : ''}`}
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

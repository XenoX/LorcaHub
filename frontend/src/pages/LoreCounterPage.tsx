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
  Sun,
  Moon,
  Maximize,
  Minimize,
  RotateCcw,
  ExternalLink,
  Play,
  Pause,
  Volume2,
  VolumeX,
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

interface LoreCounterPrefs {
  orientation: 'vertical' | 'horizontal';
  soundEnabled: boolean;
  theme: 'dark' | 'light';
  timerDuration: number;
}

// Color mappings
const LORCANA_COLORS: Record<LorcanaColor, { bg: string; text: string; border: string; gradient: string }> = {
  Amber: { bg: 'bg-amber-500', text: 'text-amber-500', border: 'border-amber-500', gradient: 'from-amber-500 to-amber-600' },
  Amethyst: { bg: 'bg-purple-500', text: 'text-purple-500', border: 'border-purple-500', gradient: 'from-purple-500 to-purple-600' },
  Emerald: { bg: 'bg-emerald-500', text: 'text-emerald-500', border: 'border-emerald-500', gradient: 'from-emerald-500 to-emerald-600' },
  Ruby: { bg: 'bg-red-500', text: 'text-red-500', border: 'border-red-500', gradient: 'from-red-500 to-red-600' },
  Sapphire: { bg: 'bg-blue-500', text: 'text-blue-500', border: 'border-blue-500', gradient: 'from-blue-500 to-blue-600' },
  Steel: { bg: 'bg-slate-400', text: 'text-slate-400', border: 'border-slate-400', gradient: 'from-slate-400 to-slate-500' },
};

const DEFAULT_STATE: LoreCounterState = {
  player1: { name: '', score: 0, color: 'Amber' },
  player2: { name: '', score: 0, color: 'Amethyst' },
  history: [],
  lastTossWinner: null,
};

const DEFAULT_PREFS: LoreCounterPrefs = {
  orientation: 'vertical',
  soundEnabled: true,
  theme: 'dark',
  timerDuration: 3000, // 50 minutes in seconds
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
    return saved ? JSON.parse(saved) : DEFAULT_PREFS;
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
  const [showToss, setShowToss] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [lastChange, setLastChange] = useState<{ player: 1 | 2; change: number } | null>(null);

  // Debounce refs
  const pendingChange = useRef<{ player: 1 | 2; total: number } | null>(null);
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);
  const lastChangeTimer = useRef<NodeJS.Timeout | null>(null);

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
          setShowToss(true);
          break;
        case 'r':
        case 'R':
          setShowResetConfirm(true);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [updateScore, undo, redo]);

  // Theme classes
  const themeClasses = prefs.theme === 'dark'
    ? 'bg-gray-900 text-white'
    : 'bg-gray-100 text-gray-900';

  const cardClasses = prefs.theme === 'dark'
    ? 'bg-gray-800 border-gray-700'
    : 'bg-white border-gray-300';

  // Player counter component
  const PlayerCounter = ({ player, playerState, rotation = 0, isHorizontal = false }: { player: 1 | 2; playerState: PlayerState; rotation?: number; isHorizontal?: boolean }) => {
    const colors = LORCANA_COLORS[playerState.color];
    const displayName = playerState.name || (player === 1 ? t.loreCounter.player1Default : t.loreCounter.player2Default);
    const isLastChanged = lastChange?.player === player;

    // For horizontal mode, we need to swap width/height because of rotation
    const containerStyle = isHorizontal
      ? { transform: `rotate(${rotation}deg)`, width: '100vh', height: '50vw' }
      : rotation !== 0 ? { transform: `rotate(${rotation}deg)` } : undefined;

    return (
      <div
        className={`flex-1 flex flex-row ${isHorizontal ? 'absolute' : ''} bg-gradient-to-br ${colors.gradient}`}
        style={containerStyle}
      >
        {/* Left zone - Minus */}
        <button
          onClick={() => updateScore(player, -1)}
          className={`flex-1 flex items-center justify-center transition-all active:bg-black/20 hover:bg-black/10 group`}
        >
          <div className={`w-16 h-16 md:w-20 md:h-20 rounded-full border-3 border-white/30 flex items-center justify-center text-4xl md:text-5xl font-bold text-white/80 group-hover:border-white/60 group-hover:text-white group-active:scale-90 transition-all`}>
            −
          </div>
        </button>

        {/* Center - Score */}
        <div className="flex flex-col items-center justify-center px-4 py-6">
          {/* Player name */}
          <div className="text-xl md:text-2xl font-bold mb-4 text-white drop-shadow-lg">
            {displayName}
          </div>

          {/* Score */}
          <div className="relative">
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
              className="w-40 h-40 md:w-56 md:h-56 text-8xl md:text-9xl font-black text-white drop-shadow-2xl bg-white/10 rounded-3xl text-center focus:outline-none focus:bg-white/20 transition-all [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />

            {/* Last change indicator */}
            {isLastChanged && lastChange && (
              <div
                className={`absolute -top-3 -right-3 px-3 py-1.5 rounded-full text-base font-bold text-white ${
                  lastChange.change > 0 ? 'bg-green-500' : 'bg-red-500'
                } animate-pulse shadow-lg`}
              >
                {lastChange.change > 0 ? '+' : ''}{lastChange.change}
              </div>
            )}
          </div>

          {/* Quick +3/-3 buttons */}
          <div className="flex gap-4 mt-6">
            <button
              onClick={() => updateScore(player, -3)}
              className="px-6 py-3 rounded-2xl bg-black/20 border-2 border-white/30 text-xl md:text-2xl font-bold transition-all active:scale-95 hover:bg-black/30 text-white"
            >
              −3
            </button>
            <button
              onClick={() => updateScore(player, 3)}
              className="px-6 py-3 rounded-2xl bg-black/20 border-2 border-white/30 text-xl md:text-2xl font-bold transition-all active:scale-95 hover:bg-black/30 text-white"
            >
              +3
            </button>
          </div>
        </div>

        {/* Right zone - Plus */}
        <button
          onClick={() => updateScore(player, 1)}
          className={`flex-1 flex items-center justify-center transition-all active:bg-black/20 hover:bg-black/10 group`}
        >
          <div className={`w-16 h-16 md:w-20 md:h-20 rounded-full border-3 border-white/30 flex items-center justify-center text-4xl md:text-5xl font-bold text-white/80 group-hover:border-white/60 group-hover:text-white group-active:scale-90 transition-all`}>
            +
          </div>
        </button>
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

      <div className={`min-h-screen ${themeClasses} flex flex-col`}>
        {/* Header bar */}
        <div className={`${cardClasses} border-b px-4 py-2 flex items-center justify-between`}>
          {/* Left actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowSettings(true)}
              className="p-2 rounded-lg hover:bg-gray-700/50 transition"
              title={t.loreCounter.settings}
            >
              <Settings className="w-5 h-5" />
            </button>
            <button
              onClick={() => setShowToss(true)}
              className="p-2 rounded-lg hover:bg-gray-700/50 transition"
              title={t.loreCounter.toss}
            >
              <Dices className="w-5 h-5" />
            </button>
            <button
              onClick={() => setShowHistory(true)}
              className="p-2 rounded-lg hover:bg-gray-700/50 transition"
              title={t.loreCounter.history}
            >
              <History className="w-5 h-5" />
            </button>
          </div>

          {/* Center - Timer */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTimerRunning(!timerRunning)}
              className="p-1 rounded hover:bg-gray-700/50 transition"
            >
              {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <span
              className={`font-mono text-xl font-bold ${
                timerSeconds <= 300 ? 'text-red-500 animate-pulse' : ''
              }`}
            >
              {formatTimer(timerSeconds)}
            </span>
            <button
              onClick={() => {
                setTimerRunning(false);
                setTimerSeconds(prefs.timerDuration);
              }}
              className="p-1 rounded hover:bg-gray-700/50 transition"
              title={t.loreCounter.timerReset}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={undo}
              disabled={undoStack.length === 0}
              className="p-2 rounded-lg hover:bg-gray-700/50 transition disabled:opacity-30"
              title={t.loreCounter.undo}
            >
              <Undo2 className="w-5 h-5" />
            </button>
            <button
              onClick={redo}
              disabled={redoStack.length === 0}
              className="p-2 rounded-lg hover:bg-gray-700/50 transition disabled:opacity-30"
              title={t.loreCounter.redo}
            >
              <Redo2 className="w-5 h-5" />
            </button>
            <button
              onClick={() => setPrefs({ ...prefs, theme: prefs.theme === 'dark' ? 'light' : 'dark' })}
              className="p-2 rounded-lg hover:bg-gray-700/50 transition"
              title={t.loreCounter.theme}
            >
              {prefs.theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>
            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-lg hover:bg-gray-700/50 transition"
              title={isFullscreen ? t.loreCounter.exitFullscreen : t.loreCounter.fullscreen}
            >
              {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Main content */}
        {prefs.orientation === 'vertical' ? (
          <div className="flex-1 flex flex-col">
            {/* Player 2 (opponent - top) */}
            <PlayerCounter
              player={2}
              playerState={state.player2}
              rotation={180}
            />

            {/* Divider */}
            <div className="h-1 w-full bg-gradient-to-r from-transparent via-gray-500 to-transparent" />

            {/* Player 1 (me - bottom) */}
            <PlayerCounter
              player={1}
              playerState={state.player1}
            />
          </div>
        ) : (
          <div className="flex-1 flex flex-row relative overflow-hidden">
            {/* Player 2 (opponent - left) */}
            <div className="flex-1 relative flex items-center justify-center">
              <PlayerCounter
                player={2}
                playerState={state.player2}
                rotation={90}
                isHorizontal
              />
            </div>

            {/* Divider */}
            <div className="w-0.5 self-stretch bg-gray-500 z-10" />

            {/* Player 1 (me - right) */}
            <div className="flex-1 relative flex items-center justify-center">
              <PlayerCounter
                player={1}
                playerState={state.player1}
                rotation={-90}
                isHorizontal
              />
            </div>
          </div>
        )}

        {/* Footer bar */}
        <div className={`${cardClasses} border-t px-4 py-3 flex items-center justify-between`}>
          <button
            onClick={() => setShowResetConfirm(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition"
          >
            <RotateCcw className="w-4 h-4" />
            {t.loreCounter.reset}
          </button>

          <button
            onClick={() => setPrefs({ ...prefs, soundEnabled: !prefs.soundEnabled })}
            className="p-2 rounded-lg hover:bg-gray-700/50 transition"
            title={prefs.soundEnabled ? t.loreCounter.soundsEnabled : t.loreCounter.soundsDisabled}
          >
            {prefs.soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>

          {!isPopup && (
            <button
              onClick={openPopupWindow}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 transition"
            >
              <ExternalLink className="w-4 h-4" />
              {t.loreCounter.openWindow}
            </button>
          )}
        </div>

        {/* Reset Confirmation Modal */}
        {showResetConfirm && (
          <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
            <div className={`${cardClasses} rounded-xl p-6 max-w-sm w-full border`}>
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

        {/* TOSS Modal */}
        {showToss && (
          <TossModal
            onClose={() => setShowToss(false)}
            player1Name={state.player1.name || t.loreCounter.player1Default}
            player2Name={state.player2.name || t.loreCounter.player2Default}
            onResult={(winner) => setState({ ...state, lastTossWinner: winner })}
            cardClasses={cardClasses}
          />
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

// TOSS Modal Component
function TossModal({
  onClose,
  player1Name,
  player2Name,
  onResult,
  cardClasses,
}: {
  onClose: () => void;
  player1Name: string;
  player2Name: string;
  onResult: (winner: 1 | 2) => void;
  cardClasses: string;
}) {
  const { t } = useLanguage();
  const [isFlipping, setIsFlipping] = useState(false);
  const [result, setResult] = useState<1 | 2 | null>(null);

  const doToss = () => {
    setIsFlipping(true);
    setResult(null);

    setTimeout(() => {
      const winner = Math.random() < 0.5 ? 1 : 2;
      setResult(winner);
      onResult(winner);
      setIsFlipping(false);
    }, 1500);
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className={`${cardClasses} rounded-xl p-6 max-w-sm w-full border text-center`}>
        <h3 className="text-xl font-bold mb-6">{t.loreCounter.tossTitle}</h3>

        {/* Coin */}
        <div className="flex justify-center mb-6">
          <div
            className={`w-24 h-24 rounded-full bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center text-4xl shadow-lg ${
              isFlipping ? 'animate-spin' : ''
            }`}
            style={{ animationDuration: '0.3s' }}
          >
            {result ? (result === 1 ? '1' : '2') : '?'}
          </div>
        </div>

        {/* Result */}
        {result && !isFlipping && (
          <p className="text-lg font-semibold mb-4 text-green-400">
            {result === 1 ? player1Name : player2Name} {t.loreCounter.tossResult.replace('{player}', '')}
          </p>
        )}

        {/* Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className={`flex-1 px-4 py-2 rounded-lg border ${cardClasses} hover:bg-gray-700/50 transition`}
          >
            {t.loreCounter.close}
          </button>
          <button
            onClick={doToss}
            disabled={isFlipping}
            className="flex-1 px-4 py-2 rounded-lg bg-amber-500 text-white hover:bg-amber-600 transition disabled:opacity-50"
          >
            {t.loreCounter.toss}
          </button>
        </div>
      </div>
    </div>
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
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className={`${cardClasses} rounded-xl p-6 max-w-md w-full border max-h-[80vh] flex flex-col`}>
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
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className={`${cardClasses} rounded-xl p-6 max-w-md w-full border max-h-[80vh] overflow-y-auto`}>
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

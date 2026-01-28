import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import type { DuelRoom, DuelGameState, SpectatorGameState } from '../../types/duel.types';
import { getPlayerDisplayName, isDeletedUser } from '../../types/duel.types';
import { useLanguage } from '../../i18n/LanguageContext';
import type { ShortcutConfig } from '../../config/duelKeyboardShortcuts';
import { formatShortcut } from '../../config/duelKeyboardShortcuts';
import {
  Home,
  MessageSquare,
  History,
  Flag,
  Trophy,
  Menu,
  Eye,
  Settings,
  ChevronLeft,
  ChevronRight,
  Droplet,
  Star,
  Scale,
  X,
  Users,
  BarChart3,
} from 'lucide-react';

// Custom card stack icon
function CardStackIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1000 1000" className={className} fill="none">
      <path
        stroke="currentColor"
        strokeWidth="40"
        d="M637.15 146.22c-8.89 2.7-17.2 7.92-24.15 15.07l-6.95 7.15-88.68-10.24c-56.99-6.57-91.19-9.85-96.02-8.89-7.73 1.35-17.97 6.38-25.69 12.56-4.06 3.28-19.9 5.99-90.8 16.42-47.33 6.96-89.64 13.91-94.28 15.65-8.5 3.09-24.34 17.58-26.47 23.76-1.16 4.06-.97 4.06-86.55 36.13-29.75 11.21-57.19 21.83-61.24 23.96-17.77 9.08-29.17 32.26-25.69 52.16C12.36 340 187.2 807.91 194.93 822.79c4.83 9.66 17.77 20.29 29.37 24.15 17.19 5.6 23.57 3.86 127.9-35.55 90.8-34.39 97.95-36.71 116.88-39.03 17-1.93 23.76-1.93 41.54.58l21.25 2.9 63.75 37.67c35.16 20.67 67.23 38.64 71.48 39.8 17.2 4.83 34.97.38 48.11-11.98 6.76-6.38 36.71-55.64 139.48-230.29C926.56 488.75 986.64 385 988.19 380.17c5.6-17.39-2.32-42.7-16.42-53.71-10.43-7.92-296.94-176.19-305.25-179.28-7.92-2.7-21.83-3.28-29.37-.96zm170.79 111.09c90.42 53.32 150.3 89.84 152.43 92.93 6.18 8.31 6.38 19.9.58 31.1-2.71 5.21-62.02 106.26-131.95 224.68-78.05 132.14-129.05 216.76-132.34 219.08-2.71 2.13-9.27 4.25-14.49 4.64-9.08.97-10.24.39-81.72-41.92-39.8-23.57-74.96-44.44-77.86-46.17-82.69-48.11-146.25-86.17-149.73-89.83-6.18-5.99-8.5-17.39-5.41-26.08 1.93-5.8 128.09-221.02 238.98-408.03 26.86-45.21 29.37-48.11 45.21-48.11 6.77 0 27.05 11.59 156.3 87.71zm-293.85-74.77c43.28 5.02 78.44 9.66 78.24 10.43-.96 2.51-234.15 397.59-234.54 397.21-.58-.58 45.4-392.38 46.56-396.82 1.35-5.41 10.24-16.04 15.26-17.97 6.77-2.89 13.14-2.32 94.48 7.15zm-135.82 13.91c0 2.13-12.94 115.72-28.98 252.7-15.84 136.78-28.98 252.89-28.98 257.72 0 12.56 9.47 30.72 19.9 38.44 9.08 6.76 23.57 11.59 34.39 11.59 4.06 0 7.73.77 8.31 1.54 1.16 1.74-67.04 11.98-80.37 11.98-7.53 0-10.43-1.16-16.03-5.99-3.67-3.29-7.53-9.08-8.69-12.94-1.16-4.06-18.55-120.17-38.64-258.5-36.32-249.03-36.71-251.35-33.62-260.23 5.41-15.84 5.22-15.84 89.26-28.4 41.15-6.18 76.7-11.2 79.21-11.4 2.89-.18 4.24.98 4.24 3.49zm-198.21 61.44c.77 4.06 17.19 117.27 36.9 251.73 19.71 134.46 37.09 248.25 38.83 252.89 4.06 10.63 14.49 22.41 24.73 27.82 6.57 3.48 11.01 4.25 26.66 4.25 10.24-.19 18.55 0 18.35.19-2.71 2.71-80.56 29.75-85.59 29.75a28.41 28.41 0 0 1-20.48-9.08c-1.93-1.93-12.94-29.17-24.73-60.47C81.72 455.33 34.39 327.63 34.39 322.41c0-7.15 3.67-15.07 9.27-20.09 3.67-3.28 127.7-51.39 133.11-51.58 1.16 0 2.71 3.28 3.29 7.15zm240.52 452.65c29.95 17.39 53.52 32.07 52.36 32.46-4.44 1.55-107.42-11.59-113.41-14.49-3.48-1.54-8.11-5.99-10.43-9.66-3.86-6.18-4.06-8.5-2.9-25.7.58-10.24 1.74-21.25 2.32-24.34l1.16-5.6 8.11 7.73c4.64 4.25 32.85 22.02 62.79 39.6z"
      />
    </svg>
  );
}

interface DuelSidebarProps {
  room: DuelRoom;
  gameState: DuelGameState | SpectatorGameState | null;
  isConnected: boolean;
  isMyTurn: boolean;
  myPlayerNumber: 1 | 2 | null;
  isExpanded: boolean;
  onToggleExpanded: () => void;
  onSurrender: () => void;
  onDeclareVictory: () => void;
  onDeclareDraw?: () => void;
  onToggleChat: () => void;
  onToggleHistory: () => void;
  onToggleProbabilities?: () => void;
  showProbabilitiesButton?: boolean;
  onOpenShortcuts: () => void;
  onUpdateLore?: (delta: number) => void;
  onRevealFullHand?: () => void;
  shortcuts?: ShortcutConfig[];
  myInkedThisTurn?: number;
  opponentInkedThisTurn?: number;
  playerConnectionStatus?: { player1Connected: boolean; player2Connected: boolean };
}

export function DuelSidebar({
  room,
  gameState,
  isConnected,
  myPlayerNumber,
  isExpanded,
  onToggleExpanded,
  onSurrender,
  onDeclareVictory,
  onDeclareDraw,
  onToggleChat,
  onToggleHistory,
  onToggleProbabilities,
  showProbabilitiesButton = false,
  onOpenShortcuts,
  onUpdateLore,
  onRevealFullHand,
  shortcuts = [],
  myInkedThisTurn = 0,
  opponentInkedThisTurn = 0,
  playerConnectionStatus = { player1Connected: true, player2Connected: true },
}: DuelSidebarProps) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [showMenu, setShowMenu] = useState(false);
  const [showSurrenderConfirm, setShowSurrenderConfirm] = useState(false);
  const [showRevealConfirm, setShowRevealConfirm] = useState(false);
  const [isCompactHeight, setIsCompactHeight] = useState(false);

  // Detect compact height mode (< 700px)
  useEffect(() => {
    const checkHeight = () => {
      setIsCompactHeight(window.innerHeight < 700);
    };
    checkHeight();
    window.addEventListener('resize', checkHeight);
    return () => window.removeEventListener('resize', checkHeight);
  }, []);

  // Get configured shortcuts for lore buttons
  const increaseLoreShortcut = shortcuts.find(s => s.action === 'increaseLore');
  const decreaseLoreShortcut = shortcuts.find(s => s.action === 'decreaseLore');
  const increaseLoreKey = increaseLoreShortcut ? formatShortcut(increaseLoreShortcut.shortcut) : '+';
  const decreaseLoreKey = decreaseLoreShortcut ? formatShortcut(decreaseLoreShortcut.shortcut) : '-';

  // Get configured shortcuts for panel buttons
  const toggleChatShortcut = shortcuts.find(s => s.action === 'toggleChat');
  const toggleHistoryShortcut = shortcuts.find(s => s.action === 'toggleHistory');
  const toggleProbabilitiesShortcut = shortcuts.find(s => s.action === 'toggleProbabilities');
  const toggleChatKey = toggleChatShortcut ? formatShortcut(toggleChatShortcut.shortcut) : 'T';
  const toggleHistoryKey = toggleHistoryShortcut ? formatShortcut(toggleHistoryShortcut.shortcut) : 'H';
  const toggleProbabilitiesKey = toggleProbabilitiesShortcut ? formatShortcut(toggleProbabilitiesShortcut.shortcut) : 'P';

  const isSpectator = gameState && 'isSpectator' in gameState && gameState.isSpectator;
  const currentTurn = gameState?.currentTurn || 1;
  const activePlayer = gameState?.activePlayer || 1;
  const spectatorCount = room.spectators?.length || 0;

  // For spectators: Player 1 (host) at top, Player 2 (guest) at bottom
  // For players: Opponent at top, Me at bottom
  const spectatorState = isSpectator ? (gameState as SpectatorGameState) : null;

  // Get lore scores and player info
  const player1Lore = spectatorState?.player1State?.lore ?? (gameState && 'myState' in gameState && myPlayerNumber === 1 ? gameState.myState.lore : gameState && 'myState' in gameState ? gameState.opponentState.lore : 0);
  const player2Lore = spectatorState?.player2State?.lore ?? (gameState && 'myState' in gameState && myPlayerNumber === 2 ? gameState.myState.lore : gameState && 'myState' in gameState ? gameState.opponentState.lore : 0);

  // For players: my/opponent mapping
  const myLore = myPlayerNumber === 1 ? player1Lore : player2Lore;
  const opponentLore = myPlayerNumber === 1 ? player2Lore : player1Lore;
  const opponentPlayerNumber = myPlayerNumber === 1 ? 2 : 1;
  const myPlayer = myPlayerNumber === 1 ? room.host : room.guest;
  const opponentPlayer = myPlayerNumber === 1 ? room.guest : room.host;
  const myName = getPlayerDisplayName(myPlayer, 'Player ' + myPlayerNumber, t.duel.lobby.deletedUser);
  const opponentName = getPlayerDisplayName(opponentPlayer, 'Player ' + opponentPlayerNumber, t.duel.lobby.deletedUser);
  const isOpponentDeleted = isDeletedUser(opponentPlayer);

  // Player names for spectators
  const player1Name = getPlayerDisplayName(room.host, 'Player 1', t.duel.lobby.deletedUser);
  const player2Name = getPlayerDisplayName(room.guest, 'Player 2', t.duel.lobby.deletedUser);
  const isPlayer1Deleted = isDeletedUser(room.host);
  const isPlayer2Deleted = isDeletedUser(room.guest);

  // Get ink counts (available / total)
  const player1InkZone = spectatorState?.player1State?.inkZone || (gameState && 'myState' in gameState && myPlayerNumber === 1 ? gameState.myState.inkZone : gameState && 'myState' in gameState ? gameState.opponentState.inkZone : []);
  const player2InkZone = spectatorState?.player2State?.inkZone || (gameState && 'myState' in gameState && myPlayerNumber === 2 ? gameState.myState.inkZone : gameState && 'myState' in gameState ? gameState.opponentState.inkZone : []);

  const player1InkTotal = player1InkZone.length;
  const player1InkAvailable = player1InkZone.filter((c: any) => !c.isTapped).length;
  const player2InkTotal = player2InkZone.length;
  const player2InkAvailable = player2InkZone.filter((c: any) => !c.isTapped).length;

  const myInkTotal = myPlayerNumber === 1 ? player1InkTotal : player2InkTotal;
  const myInkAvailable = myPlayerNumber === 1 ? player1InkAvailable : player2InkAvailable;
  const opponentInkTotal = myPlayerNumber === 1 ? player2InkTotal : player1InkTotal;
  const opponentInkAvailable = myPlayerNumber === 1 ? player2InkAvailable : player1InkAvailable;

  // Get hand counts - spectator state can be PlayerState (with hand array) or OpponentState (with handCount)
  const getHandCount = (state: any): number => {
    if (!state) return 0;
    if ('handCount' in state) return state.handCount;
    if ('hand' in state && Array.isArray(state.hand)) return state.hand.length;
    return 0;
  };
  const player1HandCount = spectatorState ? getHandCount(spectatorState.player1State) : (gameState && 'myState' in gameState && myPlayerNumber === 1 ? gameState.myState.hand.length : gameState && 'opponentState' in gameState ? gameState.opponentState.handCount : 0);
  const player2HandCount = spectatorState ? getHandCount(spectatorState.player2State) : (gameState && 'myState' in gameState && myPlayerNumber === 2 ? gameState.myState.hand.length : gameState && 'opponentState' in gameState ? gameState.opponentState.handCount : 0);

  const myHandCount = myPlayerNumber === 1 ? player1HandCount : player2HandCount;
  const opponentHandCount = myPlayerNumber === 1 ? player2HandCount : player1HandCount;

  const handleSurrender = () => {
    setShowSurrenderConfirm(false);
    setShowMenu(false);
    onSurrender();
  };

  const handleDeclareVictory = () => {
    setShowMenu(false);
    onDeclareVictory();
  };

  const handleDeclareDraw = () => {
    setShowMenu(false);
    onDeclareDraw?.();
  };

  // Match score display (for BO3/BO5)
  const isMatchFormat = room.matchFormat !== 'BO1';
  const maxWins = room.matchFormat === 'BO5' ? 3 : 2; // BO3 = 2 wins, BO5 = 3 wins
  const myWins = myPlayerNumber === 1 ? room.player1Wins : room.player2Wins;
  const opponentWins = myPlayerNumber === 1 ? room.player2Wins : room.player1Wins;

  return (
    <>
      <aside
        className={`
          h-full bg-gray-800 border-r border-gray-700
          flex flex-col
          transition-all duration-300 ease-in-out
          ${isExpanded ? 'w-44' : 'w-20'}
        `}
      >
        {/* Top section - status (compact or full) */}
        {isCompactHeight ? (
          /* Compact mode: all on one line */
          <div className="p-2 border-b border-gray-700">
            <div className="flex items-center justify-center gap-2">
              {/* Connection status - just dot */}
              <div
                className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}
                title={isConnected ? t.duel.header.connected || 'Connected' : t.duel.header.disconnected || 'Disconnected'}
              />
              {/* Spectator count */}
              {spectatorCount > 0 && (
                <span className="flex items-center gap-0.5 text-gray-400" title={`${spectatorCount} ${t.duel.room.spectators}`}>
                  <Users className="w-3 h-3" />
                  <span className="text-xs">{spectatorCount}</span>
                </span>
              )}
              {/* Spectator badge - just icon */}
              {isSpectator && (
                <span title={t.duel.header.spectating}>
                  <Eye className="w-4 h-4 text-gray-400 flex-shrink-0" />
                </span>
              )}
              {/* Turn - compact TX format */}
              <span className="text-white font-bold text-sm" title={`${t.duel.header.turn} ${currentTurn}`}>
                T{currentTurn}
              </span>
            </div>
          </div>
        ) : (
          /* Full mode: separate sections */
          <>
            <div className="p-2 border-b border-gray-700">
              {/* Connection status */}
              <div className={`flex items-center gap-2 p-2 ${isExpanded ? '' : 'justify-center'}`}>
                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
                {isExpanded && (
                  <span className="text-xs text-gray-400 truncate">
                    {isConnected ? t.duel.header.connected || 'Connected' : t.duel.header.disconnected || 'Disconnected'}
                  </span>
                )}
                {/* Spectator count */}
                {spectatorCount > 0 && (
                  <span className="flex items-center gap-1 text-gray-400 ml-auto" title={`${spectatorCount} ${t.duel.room.spectators}`}>
                    <Users className="w-3 h-3" />
                    <span className="text-xs">{spectatorCount}</span>
                  </span>
                )}
              </div>

              {/* Spectator badge */}
              {isSpectator && (
                <div className={`flex items-center gap-2 p-2 text-gray-400 ${isExpanded ? '' : 'justify-center'}`}>
                  <Eye className="w-4 h-4 flex-shrink-0" />
                  {isExpanded && <span className="text-xs truncate">{t.duel.header.spectating}</span>}
                </div>
              )}
            </div>

            {/* Turn indicator */}
            <div className="p-2 border-b border-gray-700">
              <div className="bg-gray-700/50 p-2 rounded-lg text-center">
                {isExpanded ? (
                  <span className="text-white font-bold">
                    <span className="text-gray-400 text-xs mr-1">{t.duel.header.turn}</span>
                    <span className="text-lg">{currentTurn}</span>
                  </span>
                ) : (
                  <span className="text-white font-bold text-lg">{currentTurn}</span>
                )}
              </div>
            </div>
          </>
        )}

        {/* Players section - For spectators: P1 at top, P2 at bottom. For players: Opponent at top, Me at bottom */}
        {/* Colors are based on player number: Player 1 (host) = amber, Player 2 (guest) = blue */}
        <div className="flex-1 flex flex-col justify-center p-2 gap-2">
          {/* Top player */}
          {/* Top player number: spectator sees P1, player sees opponent */}
          {(() => {
            const topPlayerNumber = isSpectator ? 1 : opponentPlayerNumber;
            const topPlayerColor = topPlayerNumber === 1 ? 'text-amber-400' : 'text-blue-400';
            return (
          <div className={`p-2 rounded-lg ${activePlayer === topPlayerNumber ? 'bg-green-900/30 ring-1 ring-green-500/50' : 'bg-gray-700/30'}`}>
            <div className={`text-sm truncate text-center flex items-center justify-center gap-1.5 ${activePlayer === topPlayerNumber ? 'font-bold' : ''} ${topPlayerColor} ${isSpectator ? (isPlayer1Deleted ? 'italic' : '') : (isOpponentDeleted ? 'italic' : '')}`}>
              <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                (isSpectator ? playerConnectionStatus.player1Connected : (myPlayerNumber === 1 ? playerConnectionStatus.player2Connected : playerConnectionStatus.player1Connected))
                  ? 'bg-green-500' : 'bg-red-500'
              }`} />
              {isExpanded ? (isSpectator ? player1Name : opponentName) : (isSpectator ? 'P1' : 'Adv')}
            </div>
            {/* Match score stars */}
            {isMatchFormat && (
              <div className="flex justify-center gap-0.5 mt-1">
                {Array(isSpectator ? room.player1Wins : opponentWins).fill(0).map((_, i) => (
                  <Star key={i} className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                ))}
                {Array(maxWins - (isSpectator ? room.player1Wins : opponentWins)).fill(0).map((_, i) => (
                  <Star key={`empty-${i}`} className="w-4 h-4 text-gray-600" />
                ))}
              </div>
            )}
            <div className="mt-2 space-y-1">
              {/* Lore */}
              <div className={`flex items-center bg-amber-900/20 rounded px-2 py-1 ${isExpanded ? 'justify-between' : 'justify-center'}`}>
                {isExpanded && <span className="text-[10px] text-amber-500/70">Lore</span>}
                <span className="text-2xl font-bold text-amber-400">{isSpectator ? player1Lore : opponentLore}</span>
              </div>
              {/* Ink */}
              <div className={`flex items-center bg-cyan-900/20 rounded px-2 py-1 ${isExpanded ? 'justify-between' : 'justify-center'}`}>
                {isExpanded && (
                  <span className="text-[10px] text-cyan-500/70 flex items-center gap-0.5"><Droplet className="w-2.5 h-2.5" />Encre</span>
                )}
                <div className="flex items-center gap-1">
                  <span className="text-lg font-bold text-cyan-400">{isSpectator ? player1InkAvailable : opponentInkAvailable}</span>
                  <span className="text-gray-500 text-xs">/</span>
                  <span className="text-gray-400 text-sm">{isSpectator ? player1InkTotal : opponentInkTotal}</span>
                  {isExpanded && !isSpectator && (
                    <span className={`text-xs font-medium ${opponentInkedThisTurn > 0 ? 'text-green-400' : 'text-gray-600'}`}>
                      (+{opponentInkedThisTurn})
                    </span>
                  )}
                </div>
              </div>
              {/* Hand */}
              <div className={`flex items-center bg-purple-900/20 rounded px-2 py-1 ${isExpanded ? 'justify-between' : 'justify-center'}`}>
                {isExpanded && (
                  <span className="text-[10px] text-purple-500/70 flex items-center gap-0.5"><CardStackIcon className="w-3 h-3" />Main</span>
                )}
                <span className="text-lg font-bold text-purple-400">{isSpectator ? player1HandCount : opponentHandCount}</span>
              </div>
            </div>
          </div>
            );
          })()}

          {/* VS separator */}
          <div className="text-center text-gray-500 text-xs">vs</div>

          {/* Bottom player */}
          {/* Bottom player number: spectator sees P2, player sees themselves */}
          {(() => {
            const bottomPlayerNumber = isSpectator ? 2 : myPlayerNumber;
            const bottomPlayerColor = bottomPlayerNumber === 1 ? 'text-amber-400' : 'text-blue-400';
            return (
          <div className={`p-2 rounded-lg ${activePlayer === bottomPlayerNumber ? 'bg-green-900/30 ring-1 ring-green-500/50' : 'bg-gray-700/30'}`}>
            <div className={`text-sm truncate text-center flex items-center justify-center gap-1.5 ${activePlayer === bottomPlayerNumber ? 'font-bold' : ''} ${bottomPlayerColor} ${isSpectator ? (isPlayer2Deleted ? 'italic' : '') : ''}`}>
              <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                (isSpectator ? playerConnectionStatus.player2Connected : (myPlayerNumber === 1 ? playerConnectionStatus.player1Connected : playerConnectionStatus.player2Connected))
                  ? 'bg-green-500' : 'bg-red-500'
              }`} />
              {isExpanded ? (isSpectator ? player2Name : myName) : (isSpectator ? 'P2' : 'Moi')}
            </div>
            {/* Match score stars */}
            {isMatchFormat && (
              <div className="flex justify-center gap-0.5 mt-1">
                {Array(isSpectator ? room.player2Wins : myWins).fill(0).map((_, i) => (
                  <Star key={i} className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                ))}
                {Array(maxWins - (isSpectator ? room.player2Wins : myWins)).fill(0).map((_, i) => (
                  <Star key={`empty-${i}`} className="w-4 h-4 text-gray-600" />
                ))}
              </div>
            )}
            {isSpectator ? (
              <div className="mt-2 space-y-1">
                {/* Player 2 Lore */}
                <div className={`flex items-center bg-amber-900/20 rounded px-2 py-1 ${isExpanded ? 'justify-between' : 'justify-center'}`}>
                  {isExpanded && <span className="text-[10px] text-amber-500/70">Lore</span>}
                  <span className="text-2xl font-bold text-amber-400">{player2Lore}</span>
                </div>
                {/* Player 2 Ink */}
                <div className={`flex items-center bg-cyan-900/20 rounded px-2 py-1 ${isExpanded ? 'justify-between' : 'justify-center'}`}>
                  {isExpanded && (
                    <span className="text-[10px] text-cyan-500/70 flex items-center gap-0.5"><Droplet className="w-2.5 h-2.5" />Encre</span>
                  )}
                  <div className="flex items-center gap-1">
                    <span className="text-lg font-bold text-cyan-400">{player2InkAvailable}</span>
                    <span className="text-gray-500 text-xs">/</span>
                    <span className="text-gray-400 text-sm">{player2InkTotal}</span>
                  </div>
                </div>
                {/* Player 2 Hand */}
                <div className={`flex items-center bg-purple-900/20 rounded px-2 py-1 ${isExpanded ? 'justify-between' : 'justify-center'}`}>
                  {isExpanded && (
                    <span className="text-[10px] text-purple-500/70 flex items-center gap-0.5"><CardStackIcon className="w-3 h-3" />Main</span>
                  )}
                  <span className="text-lg font-bold text-purple-400">{player2HandCount}</span>
                </div>
              </div>
            ) : (
              <div className="mt-2 space-y-1">
                {/* My Lore */}
                {isExpanded ? (
                  <div className="flex items-center bg-amber-900/20 rounded px-2 py-1 justify-between">
                    <span className="text-[10px] text-amber-500/70">Lore</span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => onUpdateLore?.(-1)}
                        disabled={myLore <= 0}
                        className={`flex items-center justify-center rounded transition-colors ${
                          myLore <= 0
                            ? 'bg-gray-700/50 text-gray-500 cursor-not-allowed'
                            : 'bg-amber-900/50 hover:bg-amber-800 text-amber-400'
                        }`}
                      >
                        <kbd className="text-[10px] px-1.5 py-0.5 rounded">{decreaseLoreKey}</kbd>
                      </button>
                      <span className="text-2xl font-bold text-amber-400 min-w-[2ch] text-center">{myLore}</span>
                      <button
                        onClick={() => onUpdateLore?.(1)}
                        className="flex items-center justify-center bg-amber-900/50 hover:bg-amber-800 rounded text-amber-400 transition-colors"
                      >
                        <kbd className="text-[10px] px-1.5 py-0.5 rounded">{increaseLoreKey}</kbd>
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => onUpdateLore?.(1)}
                    className="w-full flex items-center justify-center bg-amber-900/20 hover:bg-amber-900/40 rounded px-2 py-1 transition-colors"
                    title="+1 Lore"
                  >
                    <span className="text-2xl font-bold text-amber-400">{myLore}</span>
                  </button>
                )}
                {/* My Ink */}
                <div className={`flex items-center bg-cyan-900/20 rounded px-2 py-1 ${isExpanded ? 'justify-between' : 'justify-center'}`}>
                  {isExpanded && (
                    <span className="text-[10px] text-cyan-500/70 flex items-center gap-0.5"><Droplet className="w-2.5 h-2.5" />Encre</span>
                  )}
                  <div className="flex items-center gap-1">
                    <span className="text-lg font-bold text-cyan-400">{myInkAvailable}</span>
                    <span className="text-gray-500 text-xs">/</span>
                    <span className="text-gray-400 text-sm">{myInkTotal}</span>
                    {isExpanded && (
                      <span className={`text-xs font-medium ${myInkedThisTurn > 0 ? 'text-green-400' : 'text-gray-600'}`}>
                        (+{myInkedThisTurn})
                      </span>
                    )}
                  </div>
                </div>
                {/* My Hand */}
                <div className={`flex items-center bg-purple-900/20 rounded px-2 py-1 ${isExpanded ? 'justify-between' : 'justify-center'}`}>
                  {isExpanded && (
                    <span className="text-[10px] text-purple-500/70 flex items-center gap-0.5"><CardStackIcon className="w-3 h-3" />Main</span>
                  )}
                  <div className="flex items-center gap-1">
                    <span className="text-lg font-bold text-purple-400">{myHandCount}</span>
                    {onRevealFullHand && (
                      <button
                        onClick={() => setShowRevealConfirm(true)}
                        disabled={myHandCount === 0}
                        className={`p-1 rounded transition-colors ${
                          myHandCount === 0
                            ? 'text-gray-600 cursor-not-allowed'
                            : 'text-yellow-500 hover:text-yellow-400 hover:bg-yellow-900/30'
                        }`}
                        title={t.duel.hand.revealAllDesc}
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
            );
          })()}
        </div>

        {/* Bottom section - Action buttons */}
        <div className="p-2 border-t border-gray-700 space-y-1">
          {/* Chat and History buttons - hidden in compact mode */}
          {!isCompactHeight && (
            <>
              <button
                onClick={onToggleChat}
                className={`w-full p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors flex items-center gap-2 ${isExpanded ? '' : 'justify-center'}`}
                title={`${t.duel.header.chat} (${toggleChatKey})`}
              >
                <MessageSquare className="w-5 h-5 flex-shrink-0" />
                {isExpanded && (
                  <>
                    <span className="text-sm truncate">{t.duel.header.chat}</span>
                    <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-gray-700 text-gray-400 ml-auto">{toggleChatKey}</kbd>
                  </>
                )}
              </button>

              <button
                onClick={onToggleHistory}
                className={`w-full p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors flex items-center gap-2 ${isExpanded ? '' : 'justify-center'}`}
                title={`${t.duel.header.history} (${toggleHistoryKey})`}
              >
                <History className="w-5 h-5 flex-shrink-0" />
                {isExpanded && (
                  <>
                    <span className="text-sm truncate">{t.duel.header.history}</span>
                    <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-gray-700 text-gray-400 ml-auto">{toggleHistoryKey}</kbd>
                  </>
                )}
              </button>

              {/* Probabilities button - only visible if training mode is enabled */}
              {showProbabilitiesButton && onToggleProbabilities && (
                <button
                  onClick={onToggleProbabilities}
                  className={`w-full p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors flex items-center gap-2 ${isExpanded ? '' : 'justify-center'}`}
                  title={`${t.duel.header.statistics || 'Statistiques'} (${toggleProbabilitiesKey})`}
                >
                  <BarChart3 className="w-5 h-5 flex-shrink-0" />
                  {isExpanded && (
                    <>
                      <span className="text-sm truncate">{t.duel.header.statistics || 'Statistiques'}</span>
                      <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-gray-700 text-gray-400 ml-auto">{toggleProbabilitiesKey}</kbd>
                    </>
                  )}
                </button>
              )}
            </>
          )}

          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className={`w-full p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors flex items-center gap-2 ${isExpanded ? '' : 'justify-center'}`}
              title={t.duel.header.menu || 'Menu'}
            >
              <Menu className="w-5 h-5 flex-shrink-0" />
              {isExpanded && <span className="text-sm truncate">{t.duel.header.menu || 'Menu'}</span>}
            </button>

            {/* Menu dropdown - opens to the right */}
            {showMenu && (
              <>
                {/* Backdrop to close menu on click outside */}
                <div
                  className="fixed inset-0 z-[60]"
                  onClick={() => setShowMenu(false)}
                />
                <div className="absolute left-full bottom-0 ml-2 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-[70] min-w-[220px]">
                {/* Chat and History in menu - only in compact mode */}
                {isCompactHeight && (
                  <>
                    <button
                      onClick={() => { setShowMenu(false); onToggleChat(); }}
                      className="w-full px-4 py-3 flex items-center gap-3 text-gray-300 hover:bg-gray-700 transition-colors rounded-t-lg"
                    >
                      <MessageSquare className="w-5 h-5" />
                      {t.duel.header.chat}
                    </button>
                    <button
                      onClick={() => { setShowMenu(false); onToggleHistory(); }}
                      className="w-full px-4 py-3 flex items-center gap-3 text-gray-300 hover:bg-gray-700 transition-colors border-t border-gray-700"
                    >
                      <History className="w-5 h-5" />
                      {t.duel.header.history}
                    </button>
                  </>
                )}
                <button
                  onClick={() => { setShowMenu(false); navigate('/duel'); }}
                  className={`w-full px-4 py-3 flex items-center gap-3 text-gray-300 hover:bg-gray-700 transition-colors ${isCompactHeight ? 'border-t border-gray-700' : 'rounded-t-lg'}`}
                >
                  <Home className="w-5 h-5" />
                  {t.duel.header.backToSite || 'Back to site'}
                </button>
                <button
                  onClick={() => { setShowMenu(false); onOpenShortcuts(); }}
                  className="w-full px-4 py-3 flex items-center gap-3 text-gray-300 hover:bg-gray-700 transition-colors border-t border-gray-700"
                >
                  <Settings className="w-5 h-5" />
                  {t.duel.header.options}
                </button>
                {!isSpectator && (
                  <>
                    <button
                      onClick={handleDeclareVictory}
                      className="w-full px-4 py-3 flex items-center gap-3 text-green-400 hover:bg-gray-700 transition-colors border-t border-gray-700"
                    >
                      <Trophy className="w-5 h-5" />
                      {t.duel.header.declareVictory}
                    </button>
                    <button
                      onClick={handleDeclareDraw}
                      className="w-full px-4 py-3 flex items-center gap-3 text-yellow-400 hover:bg-gray-700 transition-colors border-t border-gray-700"
                    >
                      <Scale className="w-5 h-5" />
                      {t.duel.draw?.button || 'Declare draw'}
                    </button>
                    <button
                      onClick={() => setShowSurrenderConfirm(true)}
                      className="w-full px-4 py-3 flex items-center gap-3 text-red-400 hover:bg-gray-700 transition-colors border-t border-gray-700 rounded-b-lg"
                    >
                      <Flag className="w-5 h-5" />
                      {t.duel.header.surrender}
                    </button>
                  </>
                )}
                </div>
              </>
            )}
          </div>

          {/* Toggle expand/collapse button - hidden in compact mode */}
          {!isCompactHeight && (
            <button
              onClick={onToggleExpanded}
              className="w-full p-2 text-gray-500 hover:text-white hover:bg-gray-700 rounded-lg transition-colors flex items-center justify-center gap-2 mt-2"
              title={isExpanded ? 'Collapse' : 'Expand'}
            >
              {isExpanded ? (
                <>
                  <ChevronLeft className="w-5 h-5" />
                  <span className="text-xs">Collapse</span>
                </>
              ) : (
                <ChevronRight className="w-5 h-5" />
              )}
            </button>
          )}
        </div>
      </aside>

      {/* Surrender confirmation modal */}
      {showSurrenderConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-xl p-6 max-w-sm w-full mx-4 border border-gray-700">
            <h3 className="text-xl font-bold text-white mb-4">{t.duel.header.surrenderConfirm}</h3>
            <p className="text-gray-400 mb-6">
              {t.duel.header.surrenderDesc}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowSurrenderConfirm(false)}
                className="flex-1 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700"
              >
                {t.duel.lobby.cancel}
              </button>
              <button
                onClick={handleSurrender}
                className="flex-1 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                {t.duel.header.surrender}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reveal hand confirmation modal */}
      {showRevealConfirm && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={() => setShowRevealConfirm(false)}
        >
          <div
            className="bg-gray-800 rounded-xl p-6 max-w-sm w-full mx-4 border border-gray-700 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowRevealConfirm(false)}
              className="absolute top-4 right-4 p-1 text-gray-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-xl font-bold text-white mb-4 pr-8">{t.duel.hand.revealAllConfirm}</h3>
            <p className="text-gray-400 mb-6">
              {t.duel.hand.revealAllDesc}
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowRevealConfirm(false)}
                className="flex-1 py-2 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-700"
              >
                {t.duel.lobby.cancel}
              </button>
              <button
                onClick={() => {
                  setShowRevealConfirm(false);
                  onRevealFullHand?.();
                }}
                className="flex-1 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700"
              >
                {t.duel.hand.revealAll}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

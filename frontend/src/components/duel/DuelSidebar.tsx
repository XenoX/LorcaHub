import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import type { DuelRoom, DuelGameState, SpectatorGameState } from '../../types/duel.types';
import { getPlayerDisplayName, isDeletedUser } from '../../types/duel.types';
import { useLanguage } from '../../i18n/LanguageContext';
import type { ShortcutConfig } from '../../config/duelKeyboardShortcuts';
import { formatShortcut } from '../../config/duelKeyboardShortcuts';
import { useIsTouchDevice } from '../../hooks/useInputMethod';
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
  Star,
  User,
  Scale,
  Users,
  BarChart3,
  Droplet,
  Smartphone,
} from 'lucide-react';
import { CardStackIcon } from '../cards/CardStackIcon';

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
  playerConnectionStatus?: { player1Connected: boolean; player2Connected: boolean };
  myHandCount?: number;
  opponentHandCount?: number;
  myInkCount?: number;
  myInkUntapped?: number;
  opponentInkCount?: number;
  opponentInkUntapped?: number;
  forceTouchMode?: boolean;
  onToggleForceTouchMode?: () => void;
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
  playerConnectionStatus = { player1Connected: true, player2Connected: true },
  myHandCount = 0,
  opponentHandCount = 0,
  myInkCount = 0,
  myInkUntapped = 0,
  opponentInkCount = 0,
  opponentInkUntapped = 0,
  forceTouchMode = false,
  onToggleForceTouchMode,
}: DuelSidebarProps) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [showMenu, setShowMenu] = useState(false);
  const [showSurrenderConfirm, setShowSurrenderConfirm] = useState(false);
  const [showRevealConfirm, setShowRevealConfirm] = useState(false);
  const [isCompactHeight, setIsCompactHeight] = useState(false);
  const isLoreUpdatingRef = useRef(false);
  const isTouchDevice = useIsTouchDevice();

  // Debounced lore update to prevent double-taps on touch devices
  const handleUpdateLore = useCallback((delta: number) => {
    if (isLoreUpdatingRef.current || !onUpdateLore) return;
    isLoreUpdatingRef.current = true;
    onUpdateLore(delta);
    // Reset after a short delay to allow next update
    setTimeout(() => {
      isLoreUpdatingRef.current = false;
    }, 100);
  }, [onUpdateLore]);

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
                {/* Home button - expanded mode only, next to connection status */}
                {isExpanded && (
                  <button
                    onClick={() => navigate('/duel')}
                    className={`p-1 text-gray-400 hover:text-white transition-colors rounded flex-shrink-0 ${spectatorCount > 0 ? '' : 'ml-auto'}`}
                    title={t.duel.header.backToSite || 'Back to site'}
                  >
                    <Home className="w-4 h-4" />
                  </button>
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
                <span className="text-xs text-gray-500 uppercase tracking-wider">{t.duel.header.turn}</span>
                <div className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-400">
                  {currentTurn}
                </div>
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
          <div className={`px-2 py-3 rounded-lg relative overflow-hidden ${activePlayer === topPlayerNumber ? 'bg-green-900/30 ring-1 ring-green-500/50' : 'bg-gray-700/30'}`}>
            {/* Lore icon background - covers entire player card */}
            <img
              src="/assets/icons/lore.png"
              alt=""
              className="absolute inset-0 w-full h-full object-contain opacity-20 pointer-events-none"
              style={{ filter: 'brightness(1.5) sepia(1) hue-rotate(15deg) saturate(2)' }}
            />
            {/* Top row: Hand count left + Ink counter right (expanded) OR Hand count centered (collapsed) */}
            <div className={`relative flex items-center z-20 mb-1 ${isExpanded ? 'justify-between' : 'justify-center'}`}>
              {/* Hand count - left in expanded, centered in collapsed */}
              <div className="flex items-center gap-1.5">
                <CardStackIcon className={`text-blue-400 ${isExpanded ? 'w-6 h-6' : 'w-5 h-5'}`} />
                <span className={`font-bold text-blue-300 ${isExpanded ? 'text-lg' : 'text-sm'}`}>{opponentHandCount}</span>
              </div>
              {/* Ink counter - only in expanded mode at right */}
              {isExpanded && (
                <div className="flex items-center gap-1">
                  <Droplet className="w-4 h-4 text-cyan-400 fill-cyan-400/30" />
                  <span className="text-sm font-bold">
                    <span className="text-cyan-300">{opponentInkUntapped}</span>
                    <span style={{ color: '#9CA3AF' }}>/{opponentInkCount}</span>
                  </span>
                </div>
              )}
            </div>
            {/* Lore score - centered */}
            <div className={`relative flex items-center justify-center z-10 ${isExpanded ? 'pt-10 pb-2' : 'pt-9 pb-2'}`}>
              <span className={`${isExpanded ? 'text-4xl' : 'text-2xl'} font-black text-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.5)]`}>
                {isSpectator ? player1Lore : opponentLore}
              </span>
            </div>
            {/* Player name with avatar (expanded) OR Avatar only (collapsed) */}
            <div className={`relative text-sm truncate text-center flex items-center justify-center gap-1.5 mt-2 ${activePlayer === topPlayerNumber ? 'font-bold' : ''} ${topPlayerColor} ${isSpectator ? (isPlayer1Deleted ? 'italic' : '') : (isOpponentDeleted ? 'italic' : '')}`}>
              {(() => {
                const topPlayer = isSpectator ? room.host : opponentPlayer;
                const isConnected = isSpectator ? playerConnectionStatus.player1Connected : (myPlayerNumber === 1 ? playerConnectionStatus.player2Connected : playerConnectionStatus.player1Connected);
                const borderColor = isConnected ? 'border-green-500' : 'border-red-500';
                return (
                  <div className="flex items-center gap-2">
                    {topPlayer?.avatar ? (
                      <img
                        src={topPlayer.avatar}
                        alt=""
                        className={`rounded-full border-2 ${borderColor} object-cover ${isExpanded ? 'w-6 h-6' : 'w-8 h-8'} flex-shrink-0`}
                      />
                    ) : (
                      <div className={`rounded-full border-2 ${borderColor} bg-gray-700 flex items-center justify-center ${isExpanded ? 'w-6 h-6' : 'w-8 h-8'} flex-shrink-0`}>
                        <User className={`text-gray-400 ${isExpanded ? 'w-3 h-3' : 'w-4 h-4'}`} />
                      </div>
                    )}
                    {isExpanded && <span className="truncate">{isSpectator ? player1Name : opponentName}</span>}
                  </div>
                );
              })()}
            </div>
            {/* Match score stars */}
            {isMatchFormat && (
              <div className="relative flex justify-center gap-0.5 mt-2">
                {Array(isSpectator ? room.player1Wins : opponentWins).fill(0).map((_, i) => (
                  <Star key={i} className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                ))}
                {Array(maxWins - (isSpectator ? room.player1Wins : opponentWins)).fill(0).map((_, i) => (
                  <Star key={`empty-${i}`} className="w-4 h-4 text-gray-600" />
                ))}
              </div>
            )}
          </div>
            );
          })()}

          {/* VS separator */}
          <div className="text-center py-2">
            <span className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-500 via-pink-500 to-red-500 drop-shadow-lg tracking-wider">
              VS
            </span>
          </div>

          {/* Bottom player */}
          {/* Bottom player number: spectator sees P2, player sees themselves */}
          {(() => {
            const bottomPlayerNumber = isSpectator ? 2 : myPlayerNumber;
            const bottomPlayerColor = bottomPlayerNumber === 1 ? 'text-amber-400' : 'text-blue-400';
            return (
          <div className={`px-2 py-3 rounded-lg relative overflow-hidden ${activePlayer === bottomPlayerNumber ? 'bg-green-900/30 ring-1 ring-green-500/50' : 'bg-gray-700/30'}`}>
            {/* Lore icon background - covers entire player card */}
            <img
              src="/assets/icons/lore.png"
              alt=""
              className="absolute inset-0 w-full h-full object-contain opacity-20 pointer-events-none"
              style={{ filter: 'brightness(1.5) sepia(1) hue-rotate(15deg) saturate(2)' }}
            />
            {/* 50/50 buttons for lore +/- (player only, not spectator) */}
            {!isSpectator && (
              <>
                {/* Left half: decrease lore */}
                <button
                  onClick={() => handleUpdateLore(-1)}
                  disabled={myLore <= 0}
                  className={`absolute left-0 top-0 w-1/2 h-full z-30 flex items-center justify-start pl-1 pt-4 transition-colors rounded-l-lg ${
                    myLore <= 0
                      ? 'cursor-not-allowed'
                      : 'hover:bg-amber-900/30'
                  }`}
                  title="-1 Lore"
                >
                  {isExpanded && !isTouchDevice && <kbd className={`text-sm px-2 py-1 rounded font-bold ${myLore <= 0 ? 'bg-gray-700/50 text-gray-500' : 'bg-amber-900/50 text-amber-400'}`}>{decreaseLoreKey}</kbd>}
                </button>
                {/* Right half: increase lore */}
                <button
                  onClick={() => handleUpdateLore(1)}
                  className="absolute right-0 top-0 w-1/2 h-full z-30 flex items-center justify-end pr-1 pt-4 transition-colors hover:bg-amber-900/30 rounded-r-lg"
                  title="+1 Lore"
                >
                  {isExpanded && !isTouchDevice && <kbd className="text-sm px-2 py-1 rounded font-bold bg-amber-900/50 text-amber-400">{increaseLoreKey}</kbd>}
                </button>
              </>
            )}
            {/* Top row: Hand count left + Ink counter right (expanded) OR Hand count centered (collapsed) */}
            <div className={`relative flex items-center z-20 mb-1 ${isExpanded ? 'justify-between' : 'justify-center'}`}>
              {/* Hand count - left in expanded, centered in collapsed */}
              <div className="flex items-center gap-1.5">
                <CardStackIcon className={`text-blue-400 ${isExpanded ? 'w-6 h-6' : 'w-5 h-5'}`} />
                <span className={`font-bold text-blue-300 ${isExpanded ? 'text-lg' : 'text-sm'}`}>{myHandCount}</span>
              </div>
              {/* Ink counter - only in expanded mode at right */}
              {isExpanded && (
                <div className="flex items-center gap-1">
                  <Droplet className="w-4 h-4 text-cyan-400 fill-cyan-400/30" />
                  <span className="text-sm font-bold">
                    <span className="text-cyan-300">{myInkUntapped}</span>
                    <span style={{ color: '#9CA3AF' }}>/{myInkCount}</span>
                  </span>
                </div>
              )}
            </div>
            {/* Lore score - centered */}
            <div className={`relative flex items-center justify-center z-10 pointer-events-none ${isExpanded ? 'pt-10 pb-2' : 'pt-9 pb-2'}`}>
              <span className={`${isExpanded ? 'text-4xl' : 'text-2xl'} font-black text-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.5)]`}>
                {isSpectator ? player2Lore : myLore}
              </span>
            </div>
            {/* Player name with avatar (expanded) OR Avatar only (collapsed) */}
            <div className={`relative text-sm truncate text-center flex items-center justify-center gap-1.5 mt-2 ${activePlayer === bottomPlayerNumber ? 'font-bold' : ''} ${bottomPlayerColor} ${isSpectator ? (isPlayer2Deleted ? 'italic' : '') : ''}`}>
              {(() => {
                const bottomPlayer = isSpectator ? room.guest : myPlayer;
                const isConnected = isSpectator ? playerConnectionStatus.player2Connected : (myPlayerNumber === 1 ? playerConnectionStatus.player1Connected : playerConnectionStatus.player2Connected);
                const borderColor = isConnected ? 'border-green-500' : 'border-red-500';
                return (
                  <div className="flex items-center gap-2">
                    {bottomPlayer?.avatar ? (
                      <img
                        src={bottomPlayer.avatar}
                        alt=""
                        className={`rounded-full border-2 ${borderColor} object-cover ${isExpanded ? 'w-6 h-6' : 'w-8 h-8'} flex-shrink-0`}
                      />
                    ) : (
                      <div className={`rounded-full border-2 ${borderColor} bg-gray-700 flex items-center justify-center ${isExpanded ? 'w-6 h-6' : 'w-8 h-8'} flex-shrink-0`}>
                        <User className={`text-gray-400 ${isExpanded ? 'w-3 h-3' : 'w-4 h-4'}`} />
                      </div>
                    )}
                    {isExpanded && <span className="truncate">{isSpectator ? player2Name : myName}</span>}
                  </div>
                );
              })()}
            </div>
            {/* Match score stars */}
            {isMatchFormat && (
              <div className="relative flex justify-center gap-0.5 mt-2">
                {Array(isSpectator ? room.player2Wins : myWins).fill(0).map((_, i) => (
                  <Star key={i} className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                ))}
                {Array(maxWins - (isSpectator ? room.player2Wins : myWins)).fill(0).map((_, i) => (
                  <Star key={`empty-${i}`} className="w-4 h-4 text-gray-600" />
                ))}
              </div>
            )}
          </div>
            );
          })()}
        </div>

        {/* Bottom section - Action buttons */}
        <div className="p-2 border-t border-gray-700 space-y-1">
          {/* Force touch mode toggle - expanded sidebar only */}
          {isExpanded && onToggleForceTouchMode && (
            <button
              onClick={onToggleForceTouchMode}
              className={`w-full p-2 rounded-lg transition-colors flex items-center gap-2 ${
                forceTouchMode ? 'text-purple-400 bg-purple-500/10 hover:bg-purple-500/20' : 'text-gray-400 hover:text-white hover:bg-gray-700'
              }`}
              title={(t.duel.options as Record<string, string>)?.forceTouchMode || 'Force touch mode'}
            >
              <Smartphone className="w-5 h-5 flex-shrink-0" />
              <span className="text-sm truncate">{(t.duel.options as Record<string, string>)?.touchSection || 'Touch'}</span>
              <div className={`ml-auto relative w-8 h-4 rounded-full transition-colors flex-shrink-0 ${forceTouchMode ? 'bg-purple-600' : 'bg-gray-600'}`}>
                <span className={`absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full transition-transform ${forceTouchMode ? 'translate-x-4' : 'translate-x-0'}`} />
              </div>
            </button>
          )}

          {/* Quick game actions row - expanded sidebar only */}
          {isExpanded && !isSpectator && (
            <div className="flex items-center gap-1">
              <button
                onClick={handleDeclareVictory}
                className="flex-1 p-2 text-green-400 hover:text-green-300 hover:bg-gray-700 rounded-lg transition-colors flex items-center justify-center"
                title={t.duel.header.declareVictory}
              >
                <Trophy className="w-5 h-5" />
              </button>
              <button
                onClick={handleDeclareDraw}
                className="flex-1 p-2 text-yellow-400 hover:text-yellow-300 hover:bg-gray-700 rounded-lg transition-colors flex items-center justify-center"
                title={t.duel.draw?.button || 'Declare draw'}
              >
                <Scale className="w-5 h-5" />
              </button>
              <button
                onClick={() => setShowSurrenderConfirm(true)}
                className="flex-1 p-2 text-red-400 hover:text-red-300 hover:bg-gray-700 rounded-lg transition-colors flex items-center justify-center"
                title={t.duel.header.surrender}
              >
                <Flag className="w-5 h-5" />
              </button>
            </div>
          )}

          {/* Chat, History, Options (+ Probabilities) buttons - hidden in compact mode */}
          {!isCompactHeight && (
            <>
              {isExpanded ? (
                <div className="flex items-center gap-1">
                  <button
                    onClick={onToggleChat}
                    className="flex-1 p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors flex items-center justify-center"
                    title={`${t.duel.header.chat} (${toggleChatKey})`}
                  >
                    <MessageSquare className="w-5 h-5" />
                  </button>
                  <button
                    onClick={onToggleHistory}
                    className="flex-1 p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors flex items-center justify-center"
                    title={`${t.duel.header.history} (${toggleHistoryKey})`}
                  >
                    <History className="w-5 h-5" />
                  </button>
                  <button
                    onClick={onOpenShortcuts}
                    className="flex-1 p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors flex items-center justify-center"
                    title={t.duel.header.options}
                  >
                    <Settings className="w-5 h-5" />
                  </button>
                  {showProbabilitiesButton && onToggleProbabilities && (
                    <button
                      onClick={onToggleProbabilities}
                      className="flex-1 p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors flex items-center justify-center"
                      title={`${t.duel.header.statistics || 'Statistiques'} (${toggleProbabilitiesKey})`}
                    >
                      <BarChart3 className="w-5 h-5" />
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <button
                    onClick={onToggleChat}
                    className="w-full p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors flex items-center justify-center"
                    title={`${t.duel.header.chat} (${toggleChatKey})`}
                  >
                    <MessageSquare className="w-5 h-5 flex-shrink-0" />
                  </button>
                  <button
                    onClick={onToggleHistory}
                    className="w-full p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors flex items-center justify-center"
                    title={`${t.duel.header.history} (${toggleHistoryKey})`}
                  >
                    <History className="w-5 h-5 flex-shrink-0" />
                  </button>
                  {showProbabilitiesButton && onToggleProbabilities && (
                    <button
                      onClick={onToggleProbabilities}
                      className="w-full p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors flex items-center justify-center"
                      title={`${t.duel.header.statistics || 'Statistiques'} (${toggleProbabilitiesKey})`}
                    >
                      <BarChart3 className="w-5 h-5 flex-shrink-0" />
                    </button>
                  )}
                </>
              )}
            </>
          )}

          <div className="relative">
            {!isExpanded && (
              <button
                onClick={() => setShowMenu(!showMenu)}
                className="w-full p-2 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-colors flex items-center justify-center"
                title={t.duel.header.menu || 'Menu'}
              >
                <Menu className="w-5 h-5 flex-shrink-0" />
              </button>
            )}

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
                    {onRevealFullHand && (
                      <button
                        onClick={() => { setShowMenu(false); setShowRevealConfirm(true); }}
                        disabled={myHandCount === 0}
                        className={`w-full px-4 py-3 flex items-center gap-3 transition-colors border-t border-gray-700 ${myHandCount === 0 ? 'text-gray-600 cursor-not-allowed' : 'text-yellow-400 hover:bg-gray-700'}`}
                      >
                        <Eye className="w-5 h-5" />
                        {t.duel.hand?.revealAll || 'Reveal full hand'}
                      </button>
                    )}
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

      {/* Reveal full hand confirmation modal */}
      {showRevealConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-xl p-6 max-w-sm w-full mx-4 border border-gray-700">
            <h3 className="text-xl font-bold text-white mb-4">{t.duel.hand?.revealAllConfirm || 'Reveal your hand?'}</h3>
            <p className="text-gray-400 mb-6">
              {t.duel.hand?.revealAllDesc || 'Reveal your entire hand to opponent'}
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
                {t.duel.hand?.revealAll || 'Reveal full hand'}
              </button>
            </div>
          </div>
        </div>
      )}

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

    </>
  );
}

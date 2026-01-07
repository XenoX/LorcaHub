import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { DuelRoom, DuelGameState, SpectatorGameState } from '../../types/duel.types';
import { getPlayerDisplayName, isDeletedUser } from '../../types/duel.types';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  ArrowLeft,
  MessageSquare,
  History,
  Flag,
  Trophy,
  Menu,
  Eye,
  Keyboard,
} from 'lucide-react';

interface DuelHeaderProps {
  room: DuelRoom;
  gameState: DuelGameState | SpectatorGameState | null;
  isConnected: boolean;
  isMyTurn: boolean;
  myPlayerNumber: 1 | 2 | null;
  onSurrender: () => void;
  onDeclareVictory: () => void;
  onToggleChat: () => void;
  onToggleHistory: () => void;
  onOpenShortcuts: () => void;
}

export function DuelHeader({
  room,
  gameState,
  isConnected,
  myPlayerNumber,
  onSurrender,
  onDeclareVictory,
  onToggleChat,
  onToggleHistory,
  onOpenShortcuts,
}: DuelHeaderProps) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [showMenu, setShowMenu] = useState(false);
  const [showSurrenderConfirm, setShowSurrenderConfirm] = useState(false);

  const isSpectator = gameState && 'isSpectator' in gameState && gameState.isSpectator;
  const currentTurn = gameState?.currentTurn || 1;
  const activePlayer = gameState?.activePlayer || 1;

  const handleSurrender = () => {
    setShowSurrenderConfirm(false);
    setShowMenu(false);
    onSurrender();
  };

  const handleDeclareVictory = () => {
    setShowMenu(false);
    onDeclareVictory();
  };

  return (
    <>
      <header className="h-14 bg-gray-800 border-b border-gray-700 flex items-center justify-between px-4">
        {/* Left section */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate('/duel')}
            className="p-2 text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />

          {isSpectator && (
            <span className="flex items-center gap-1 text-gray-400 text-sm">
              <Eye className="w-4 h-4" />
              {t.duel.header.spectating}
            </span>
          )}

          {/* Turn indicator */}
          <div className="bg-gray-700/50 px-3 py-1 rounded-full">
            <span className="text-gray-400 text-sm">{t.duel.header.turn} </span>
            <span className="text-white font-bold">{currentTurn}</span>
          </div>
        </div>

        {/* Center section - Players */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className={`text-sm ${activePlayer === 1 ? 'text-green-400 font-bold' : 'text-gray-400'} ${isDeletedUser(room.host) ? 'italic' : ''}`}>
              {getPlayerDisplayName(room.host, 'Player 1', t.duel.lobby.deletedUser)}
            </span>
            {!isSpectator && (
              <span className="text-xl font-bold text-white">
                {gameState && 'myState' in gameState
                  ? myPlayerNumber === 1
                    ? gameState.myState.lore
                    : gameState.opponentState.lore
                  : 0}
              </span>
            )}
          </div>

          <span className="text-gray-500">vs</span>

          <div className="flex items-center gap-2">
            {!isSpectator && (
              <span className="text-xl font-bold text-white">
                {gameState && 'myState' in gameState
                  ? myPlayerNumber === 2
                    ? gameState.myState.lore
                    : gameState.opponentState.lore
                  : 0}
              </span>
            )}
            <span className={`text-sm ${activePlayer === 2 ? 'text-green-400 font-bold' : 'text-gray-400'} ${isDeletedUser(room.guest) ? 'italic' : ''}`}>
              {getPlayerDisplayName(room.guest, 'Player 2', t.duel.lobby.deletedUser)}
            </span>
          </div>
        </div>

        {/* Right section */}
        <div className="flex items-center gap-2">
          <button
            onClick={onOpenShortcuts}
            className="p-2 text-gray-400 hover:text-white transition-colors"
            title={t.duel.header.options}
          >
            <Keyboard className="w-5 h-5" />
          </button>

          <button
            onClick={onToggleChat}
            className="p-2 text-gray-400 hover:text-white transition-colors"
            title={t.duel.header.chat}
          >
            <MessageSquare className="w-5 h-5" />
          </button>

          <button
            onClick={onToggleHistory}
            className="p-2 text-gray-400 hover:text-white transition-colors"
            title={t.duel.header.history}
          >
            <History className="w-5 h-5" />
          </button>

          {!isSpectator && (
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-2 text-gray-400 hover:text-white transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
        </div>
      </header>

      {/* Menu dropdown */}
      {showMenu && !isSpectator && (
        <div className="absolute right-4 top-14 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-50">
          <button
            onClick={handleDeclareVictory}
            className="w-full px-4 py-3 flex items-center gap-3 text-green-400 hover:bg-gray-700 transition-colors"
          >
            <Trophy className="w-5 h-5" />
            {t.duel.header.declareVictory}
          </button>
          <button
            onClick={() => setShowSurrenderConfirm(true)}
            className="w-full px-4 py-3 flex items-center gap-3 text-red-400 hover:bg-gray-700 transition-colors border-t border-gray-700"
          >
            <Flag className="w-5 h-5" />
            {t.duel.header.surrender}
          </button>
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

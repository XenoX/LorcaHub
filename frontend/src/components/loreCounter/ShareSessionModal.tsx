import { useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import { Participant, Role } from '../../hooks/useLoreCounterSocket';
import { Share2, Copy, Check, User, Eye, Crown, X, UserX, Unplug } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const isDev = import.meta.env.DEV;

interface ShareSessionModalProps {
  roomId: string;
  participants: Participant[];
  mySocketId?: string;
  isCreator: boolean;
  onClose: () => void;
  onCloseSession: () => void;
  onKickParticipant?: (targetSocketId: string) => Promise<boolean>;
  cardClasses: string;
  theme: 'dark' | 'light';
}

const roleIcons: Record<Role, typeof User> = {
  creator: Crown,
  player1: User,
  player2: User,
  spectator: Eye,
};

const roleColors: Record<Role, string> = {
  creator: 'text-amber-400',
  player1: 'text-blue-400',
  player2: 'text-red-400',
  spectator: 'text-gray-400',
};

export function ShareSessionModal({
  roomId,
  participants,
  mySocketId,
  isCreator,
  onClose,
  onCloseSession,
  onKickParticipant,
  cardClasses,
  theme,
}: ShareSessionModalProps) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  const shareUrl = `${window.location.origin}/tools/lore-counter/${roomId}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const getRoleLabel = (role: Role): string => {
    const labels: Record<Role, string> = {
      creator: t.loreCounter?.roleCreator || 'Host',
      player1: t.loreCounter?.rolePlayer1 || 'Player 1',
      player2: t.loreCounter?.rolePlayer2 || 'Player 2',
      spectator: t.loreCounter?.roleSpectator || 'Spectator',
    };
    return labels[role];
  };

  // Kick a participant (via socket for creator, via API for dev)
  const handleKick = async (socketId: string) => {
    if (onKickParticipant) {
      // Use socket (creator)
      const success = await onKickParticipant(socketId);
      console.log('[LoreCounter] Kick result:', success);
    } else if (isDev) {
      // Fallback to API in dev mode
      try {
        const response = await fetch(`${API_URL}/api/admin/lore-counter/rooms/${roomId}/kick`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ socketId }),
        });
        const data = await response.json();
        console.log('[Dev] Kick result:', data);
      } catch (error) {
        console.error('[Dev] Kick failed:', error);
      }
    }
  };

  // Dev-only: Force disconnect a participant (to test auto-reconnect)
  const handleDisconnect = async (displayName: string) => {
    try {
      const response = await fetch(`${API_URL}/api/admin/lore-counter/rooms/${roomId}/disconnect`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName }),
      });
      const data = await response.json();
      console.log('[Dev] Disconnect result:', data);
    } catch (error) {
      console.error('[Dev] Disconnect failed:', error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div
        className={`${cardClasses} rounded-xl p-6 max-w-md w-full border`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-purple-500/20">
              <Share2 className="w-6 h-6 text-purple-400" />
            </div>
            <div>
              <h3 className="text-xl font-bold">{t.loreCounter?.shareSession || 'Share Session'}</h3>
              <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
                {t.loreCounter?.shareSessionDesc || 'Invite others to join'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-700/50 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Share Link */}
        <div className="mb-6">
          <label className="block text-sm font-medium mb-2">
            {t.loreCounter?.shareLink || 'Share Link'}
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={shareUrl}
              readOnly
              className={`flex-1 px-4 py-3 rounded-lg border ${cardClasses} text-sm font-mono`}
            />
            <button
              onClick={copyLink}
              className={`px-3 sm:px-4 py-3 rounded-lg transition font-medium flex items-center gap-2 ${
                copied
                  ? 'bg-green-500 text-white'
                  : 'bg-purple-500 text-white hover:bg-purple-600'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  <span className="hidden sm:inline">{t.loreCounter?.linkCopied || 'Copied!'}</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span className="hidden sm:inline">{t.loreCounter?.copyLink || 'Copy'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Participants */}
        <div className="mb-6">
          <h4 className="font-semibold mb-3 flex items-center gap-2">
            {t.loreCounter?.participants || 'Participants'}
            <span className={`text-sm px-2 py-0.5 rounded ${theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'}`}>
              {participants.length}
            </span>
          </h4>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {participants.map((p) => {
              const Icon = roleIcons[p.role];
              return (
                <div
                  key={p.socketId}
                  className={`flex items-center gap-3 p-3 rounded-lg ${theme === 'dark' ? 'bg-gray-700/50' : 'bg-gray-100'}`}
                >
                  <div className={`p-1.5 rounded-lg ${theme === 'dark' ? 'bg-gray-600' : 'bg-gray-200'}`}>
                    <Icon className={`w-4 h-4 ${roleColors[p.role]}`} />
                  </div>
                  <span className="flex-1 font-medium">{p.displayName}</span>
                  <span className={`text-xs px-2 py-1 rounded ${theme === 'dark' ? 'bg-gray-600' : 'bg-gray-200'} ${roleColors[p.role]}`}>
                    {getRoleLabel(p.role)}
                  </span>
                  {/* Action buttons */}
                  <div className="flex gap-1">
                    {/* Dev-only: Disconnect button (test reconnect) */}
                    {isDev && (
                      <button
                        onClick={() => handleDisconnect(p.displayName)}
                        className="p-1.5 rounded-lg bg-yellow-500/20 hover:bg-yellow-500/40 transition"
                        title="Disconnect (test reconnect)"
                      >
                        <Unplug className="w-3.5 h-3.5 text-yellow-400" />
                      </button>
                    )}
                    {/* Kick button: visible for creator, not for self */}
                    {isCreator && p.socketId !== mySocketId && (
                      <button
                        onClick={() => handleKick(p.socketId)}
                        className="p-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/40 transition"
                        title="Kick"
                      >
                        <UserX className="w-3.5 h-3.5 text-red-400" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          {isCreator && (
            <button
              onClick={onCloseSession}
              className="flex-1 px-4 py-3 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition font-medium"
            >
              {t.loreCounter?.closeSession || 'Close Session'}
            </button>
          )}
          <button
            onClick={onClose}
            className={`flex-1 px-4 py-3 rounded-lg border ${cardClasses} hover:bg-gray-700/50 transition font-medium`}
          >
            {t.loreCounter?.close || 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}

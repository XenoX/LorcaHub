import { useState, useEffect } from 'react';
import { Check, Loader2, Plus, Ban, Calendar, Sparkles } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { deckPlayService } from '../../services/deckPlayService';
import type { SessionWithMatches } from '../../types/deckPlay.types';

// Special ID to indicate auto-creation at match recording time
export const AUTO_SESSION_ID = '__auto__';

interface SessionSelectorInlineProps {
  deckId: string;
  selectedSessionId: string | null;
  onSelectSession: (sessionId: string | null) => void;
  disabled?: boolean;
}

export function SessionSelectorInline({
  deckId,
  selectedSessionId,
  onSelectSession,
  disabled = false,
}: SessionSelectorInlineProps) {
  const { t } = useLanguage();
  const [sessions, setSessions] = useState<SessionWithMatches[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [trackingEnabled, setTrackingEnabled] = useState(true);
  const [showCreateInput, setShowCreateInput] = useState(false);
  const [newSessionName, setNewSessionName] = useState('');

  // Generate today's auto session name
  const getTodaySessionName = () => {
    const today = new Date();
    const day = String(today.getDate()).padStart(2, '0');
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const year = String(today.getFullYear()).slice(-2);
    return `LorcaHub Duel ${day}/${month}/${year}`;
  };

  // Check if a session is today's duel session
  const isTodaySession = (sessionName: string) => {
    return sessionName === getTodaySessionName();
  };

  // Fetch existing sessions only (no auto-creation)
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const existingSessions = await deckPlayService.getSessions(deckId);
        setSessions(existingSessions);

        // Check if today's session already exists
        const todaySession = existingSessions.find((s) => isTodaySession(s.name));

        // Auto-select: if today's session exists, select it; otherwise select "auto"
        if (!selectedSessionId) {
          if (todaySession) {
            onSelectSession(todaySession.id);
          } else {
            onSelectSession(AUTO_SESSION_ID);
          }
        }
      } catch (error) {
        console.error('Error fetching sessions:', error);
        // Even on error, default to auto session
        if (!selectedSessionId) {
          onSelectSession(AUTO_SESSION_ID);
        }
      } finally {
        setIsLoading(false);
      }
    };

    if (deckId) {
      fetchData();
    }
  }, [deckId]);

  // Handle creating a new session
  const handleCreateSession = async () => {
    if (!newSessionName.trim()) return;

    setIsCreating(true);
    try {
      const newSession = await deckPlayService.createSession(deckId, {
        name: newSessionName.trim(),
      });
      setSessions((prev) => [newSession, ...prev]);
      onSelectSession(newSession.id);
      setNewSessionName('');
      setShowCreateInput(false);
    } catch (error) {
      console.error('Error creating session:', error);
    } finally {
      setIsCreating(false);
    }
  };

  // Handle toggle tracking
  const handleToggleTracking = () => {
    const newValue = !trackingEnabled;
    setTrackingEnabled(newValue);
    if (!newValue) {
      onSelectSession(null);
    } else {
      // Re-enable: select auto or today's existing session
      const todaySession = sessions.find((s) => isTodaySession(s.name));
      if (todaySession) {
        onSelectSession(todaySession.id);
      } else {
        onSelectSession(AUTO_SESSION_ID);
      }
    }
  };

  // Handle session selection
  const handleSelectSession = (sessionId: string) => {
    setTrackingEnabled(true);
    onSelectSession(sessionId);
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-gray-400 text-sm py-2">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>{t.duel?.sessionSelector?.loading || 'Loading sessions...'}</span>
      </div>
    );
  }

  const isAutoSelected = selectedSessionId === AUTO_SESSION_ID;

  return (
    <div className="space-y-3 animate-slide-up">
      {/* Header with toggle */}
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-gray-300 flex items-center gap-2">
          <Calendar className="w-4 h-4" />
          {t.duel?.sessionSelector?.title || 'Track this match'}
        </h4>
        <button
          onClick={handleToggleTracking}
          disabled={disabled}
          className={`
            px-2 py-1 text-xs rounded-full transition-colors
            ${trackingEnabled
              ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
              : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
            }
            ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
          `}
        >
          {trackingEnabled
            ? t.duel?.sessionSelector?.enabled || 'Tracking ON'
            : t.duel?.sessionSelector?.disabled || 'Tracking OFF'
          }
        </button>
      </div>

      {/* Session selector - only show if tracking is enabled */}
      {trackingEnabled && (
        <div className="rounded-lg bg-gray-800/50 border border-gray-700/50 overflow-hidden">
          {/* Session list */}
          <div className="max-h-32 overflow-y-auto divide-y divide-gray-700/30">
            {/* Auto session option (creates session on first match) */}
            <button
              onClick={() => handleSelectSession(AUTO_SESSION_ID)}
              disabled={disabled}
              className={`
                w-full px-3 py-2 flex items-center gap-2 text-left text-sm transition-colors
                ${isAutoSelected
                  ? 'bg-purple-500/20 border-l-2 border-l-purple-500'
                  : 'hover:bg-gray-700/30 border-l-2 border-l-transparent'
                }
                ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
              `}
            >
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span className={`flex-1 truncate ${isAutoSelected ? 'text-purple-300' : 'text-white'}`}>
                {getTodaySessionName()}
              </span>
              <span className="text-xs bg-amber-500/20 text-amber-400 px-1.5 py-0.5 rounded">
                {t.duel?.sessionSelector?.auto || 'Auto'}
              </span>
              {isAutoSelected && <Check className="w-4 h-4 text-purple-400 flex-shrink-0" />}
            </button>

            {/* Existing sessions */}
            {sessions.map((session) => {
              const isSelected = selectedSessionId === session.id;
              const isToday = isTodaySession(session.name);

              return (
                <button
                  key={session.id}
                  onClick={() => handleSelectSession(session.id)}
                  disabled={disabled}
                  className={`
                    w-full px-3 py-2 flex items-center gap-2 text-left text-sm transition-colors
                    ${isSelected
                      ? 'bg-purple-500/20 border-l-2 border-l-purple-500'
                      : 'hover:bg-gray-700/30 border-l-2 border-l-transparent'
                    }
                    ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                  `}
                >
                  <span className={`flex-1 truncate ${isSelected ? 'text-purple-300' : 'text-white'}`}>
                    {session.name}
                  </span>
                  {isToday && (
                    <span className="text-xs bg-green-500/20 text-green-400 px-1.5 py-0.5 rounded">
                      {t.duel?.sessionSelector?.today || 'Today'}
                    </span>
                  )}
                  <span className="text-xs text-gray-500">
                    {session._count?.matches || 0} {t.duel?.sessionSelector?.matches || 'matches'}
                  </span>
                  {isSelected && <Check className="w-4 h-4 text-purple-400 flex-shrink-0" />}
                </button>
              );
            })}

            {/* Don't track option */}
            <button
              onClick={() => {
                setTrackingEnabled(false);
                onSelectSession(null);
              }}
              disabled={disabled}
              className={`
                w-full px-3 py-2 flex items-center gap-2 text-left text-sm transition-colors
                ${!trackingEnabled ? 'bg-gray-700/50' : 'hover:bg-gray-700/30'}
                ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
              `}
            >
              <Ban className="w-4 h-4 text-gray-500" />
              <span className="text-gray-400">
                {t.duel?.sessionSelector?.dontTrack || "Don't track"}
              </span>
            </button>
          </div>

          {/* Create new session */}
          {showCreateInput ? (
            <div className="p-2 border-t border-gray-700/50 flex gap-2">
              <input
                type="text"
                value={newSessionName}
                onChange={(e) => setNewSessionName(e.target.value)}
                placeholder={t.duel?.sessionSelector?.sessionNamePlaceholder || 'Session name...'}
                className="flex-1 px-2 py-1 text-sm bg-gray-700 border border-gray-600 rounded text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
                disabled={isCreating || disabled}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleCreateSession();
                  } else if (e.key === 'Escape') {
                    setShowCreateInput(false);
                    setNewSessionName('');
                  }
                }}
                autoFocus
              />
              <button
                onClick={handleCreateSession}
                disabled={isCreating || !newSessionName.trim() || disabled}
                className="px-2 py-1 text-sm bg-purple-600 text-white rounded hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isCreating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowCreateInput(true)}
              disabled={disabled}
              className={`
                w-full px-3 py-2 flex items-center gap-2 text-sm text-purple-400 hover:bg-gray-700/30 transition-colors border-t border-gray-700/50
                ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
              `}
            >
              <Plus className="w-4 h-4" />
              {t.duel?.sessionSelector?.createNew || 'Create new session'}
            </button>
          )}
        </div>
      )}

      {/* Info text when tracking disabled */}
      {!trackingEnabled && (
        <p className="text-xs text-gray-500 italic">
          {t.duel?.sessionSelector?.trackingDisabledInfo || 'Games will not be recorded in deck statistics.'}
        </p>
      )}
    </div>
  );
}

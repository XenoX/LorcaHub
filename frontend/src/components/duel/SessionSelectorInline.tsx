import { useState, useEffect } from 'react';
import { Check, Loader2, Plus, Ban, Calendar } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { deckPlayService } from '../../services/deckPlayService';
import type { SessionWithMatches } from '../../types/deckPlay.types';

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
  const [todaySessionId, setTodaySessionId] = useState<string | null>(null);
  const [trackingEnabled, setTrackingEnabled] = useState(true);
  const [showCreateInput, setShowCreateInput] = useState(false);
  const [newSessionName, setNewSessionName] = useState('');

  // Fetch existing sessions and auto-create duel session
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        // First, ensure today's duel session exists
        const duelSession = await deckPlayService.getOrCreateDuelSession(deckId);
        setTodaySessionId(duelSession.id);

        // Then fetch all sessions (which now includes today's session)
        const existingSessions = await deckPlayService.getSessions(deckId);
        setSessions(existingSessions);

        // Auto-select today's session if no selection yet
        if (!selectedSessionId && duelSession.id) {
          onSelectSession(duelSession.id);
        }
      } catch (error) {
        console.error('Error fetching sessions:', error);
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
    } else if (todaySessionId) {
      onSelectSession(todaySessionId);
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

            {/* Sessions */}
            {sessions.map((session) => {
              const isSelected = selectedSessionId === session.id;
              const isToday = todaySessionId === session.id;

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
                  {isSelected && <Check className="w-4 h-4 text-purple-400 flex-shrink-0" />}
                </button>
              );
            })}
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

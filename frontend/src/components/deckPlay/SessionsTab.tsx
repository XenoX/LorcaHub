import { useState, useMemo, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { deckPlayService } from '../../services/deckPlayService';
import { useLanguage } from '../../i18n/LanguageContext';
import { CreateSessionModal } from './CreateSessionModal';
import { SessionCard } from './SessionCard';
import { SessionDetail, MatchFilters } from './SessionDetail';
import { SessionStats } from './SessionStats';
import { MatchCard } from './MatchCard';
import { AddMatchModal } from './AddMatchModal';
import { AddGameModal } from './AddGameModal';
import { EditGameModal } from './EditGameModal';
import { calculateStatsFromMatches } from '../../utils/sessionStatsCalculator';
import type { SessionWithMatches, DeckPlayMatch, DeckPlayGame } from '../../types/deckPlay.types';

interface SessionsTabProps {
  deckId: string;
  readOnly?: boolean;
}

export function SessionsTab({ deckId, readOnly = false }: SessionsTabProps) {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<SessionWithMatches | null>(null);
  const [selectedSession, setSelectedSession] = useState<SessionWithMatches | null>(null);
  const [showGlobalStats, setShowGlobalStats] = useState(true);
  const [filters, setFilters] = useState<MatchFilters>({
    colors: [],
    archetypes: [],
    formats: [],
    turnOrder: null,
  });

  // Global stats match/game editing modals
  const [isEditMatchModalOpen, setIsEditMatchModalOpen] = useState(false);
  const [editingMatch, setEditingMatch] = useState<{ match: DeckPlayMatch; sessionId: string } | null>(null);
  const [addingGameToMatch, setAddingGameToMatch] = useState<{ match: DeckPlayMatch; sessionId: string } | null>(null);
  const [editingGame, setEditingGame] = useState<{ game: DeckPlayGame; sessionId: string } | null>(null);

  // Fetch sessions for this deck
  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ['deckSessions', deckId],
    queryFn: () => deckPlayService.getSessions(deckId),
    enabled: !!deckId,
  });

  // Track if initial session from URL has been processed
  const initialSessionProcessedRef = useRef(false);

  // Handle URL session parameter - select session from URL on initial load only
  useEffect(() => {
    // Only process on initial load when sessions are available
    if (initialSessionProcessedRef.current || sessions.length === 0) {
      return;
    }

    const sessionId = searchParams.get('session');
    if (sessionId) {
      const session = sessions.find(s => s.id === sessionId);
      if (session) {
        setSelectedSession(session);
      }
    }
    initialSessionProcessedRef.current = true;
  }, [searchParams, sessions]);

  // Update URL when selecting/deselecting a session
  const handleSelectSession = (session: SessionWithMatches | null) => {
    setSelectedSession(session);

    // Update URL search params
    const newParams = new URLSearchParams(searchParams);
    if (session) {
      newParams.set('session', session.id);
    } else {
      newParams.delete('session');
    }
    setSearchParams(newParams, { replace: true });
  };

  // Collect all matches from all sessions with their session info
  const allMatches = useMemo(() => {
    const matches: Array<{ match: DeckPlayMatch; sessionId: string; sessionName: string }> = [];
    for (const session of sessions) {
      for (const match of session.matches || []) {
        matches.push({
          match,
          sessionId: session.id,
          sessionName: session.name,
        });
      }
    }
    // Sort by date descending (most recent first)
    return matches.sort((a, b) =>
      new Date(b.match.createdAt).getTime() - new Date(a.match.createdAt).getTime()
    );
  }, [sessions]);

  // Handle filter changes
  const handleFilterChange = (filterType: keyof MatchFilters, value: string | null) => {
    setFilters((prev) => {
      if (filterType === 'colors') {
        const colors = prev.colors.includes(value as string)
          ? prev.colors.filter((c) => c !== value)
          : [...prev.colors, value as string];
        return { ...prev, colors };
      }
      if (filterType === 'archetypes') {
        const archetypes = prev.archetypes.includes(value as string)
          ? prev.archetypes.filter((a) => a !== value)
          : [...prev.archetypes, value as string];
        return { ...prev, archetypes };
      }
      if (filterType === 'formats') {
        const formatValue = value as 'BO1' | 'BO3' | 'BO5';
        const formats = prev.formats.includes(formatValue)
          ? prev.formats.filter((f) => f !== formatValue)
          : [...prev.formats, formatValue];
        return { ...prev, formats };
      }
      if (filterType === 'turnOrder') {
        const turnOrderValue = value as 'first' | 'second' | null;
        if (prev.turnOrder === turnOrderValue) {
          return { ...prev, turnOrder: null };
        }
        return { ...prev, turnOrder: turnOrderValue };
      }
      return prev;
    });
  };

  // Clear all filters
  const clearFilters = () => {
    setFilters({ colors: [], archetypes: [], formats: [], turnOrder: null });
  };

  // Check if any filter is active
  const hasActiveFilters = filters.colors.length > 0 || filters.archetypes.length > 0 || filters.formats.length > 0 || filters.turnOrder;

  // Filter matches based on active filters
  const filteredMatches = useMemo(() => {
    return allMatches.filter(({ match }) => {
      // Filter by colors
      if (filters.colors.length > 0) {
        const matchColors = match.opponentColors.sort().join('/');
        if (!filters.colors.includes(matchColors)) return false;
      }

      // Filter by archetype
      if (filters.archetypes.length > 0) {
        const hasMatchingArchetype = filters.archetypes.some((archetype) =>
          match.opponentArchetypes.includes(archetype)
        );
        if (!hasMatchingArchetype) return false;
      }

      // Filter by format
      if (filters.formats.length > 0) {
        if (!filters.formats.includes(match.format as 'BO1' | 'BO3' | 'BO5')) return false;
      }

      // Filter by turn order (based on first game)
      if (filters.turnOrder) {
        const firstGame = match.games[0];
        if (!firstGame) return false;
        if (filters.turnOrder === 'first' && firstGame.wentFirst !== true) return false;
        if (filters.turnOrder === 'second' && firstGame.wentFirst !== false) return false;
      }

      return true;
    });
  }, [allMatches, filters]);

  // Calculate stats from all matches (for showing all available filter options)
  const allMatchesStats = useMemo(() => {
    return calculateStatsFromMatches(allMatches.map(m => m.match));
  }, [allMatches]);

  // Calculate stats from filtered matches
  const filteredStats = useMemo(() => {
    return calculateStatsFromMatches(filteredMatches.map(m => m.match));
  }, [filteredMatches]);

  const handleEditSession = (session: SessionWithMatches) => {
    setEditingSession(session);
    setIsCreateModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsCreateModalOpen(false);
    setEditingSession(null);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500"></div>
      </div>
    );
  }

  return (
    <>
      {/* Session Detail or List View */}
      {selectedSession ? (
        <SessionDetail
          session={selectedSession}
          onBack={() => handleSelectSession(null)}
          onEdit={(session) => handleEditSession(session)}
          readOnly={readOnly}
        />
      ) : (
        <div className="space-y-6">
      {/* Header with Create Session button */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white">
          {t.deckPlay.sessions}
        </h2>
        {!readOnly && (
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition"
          >
            {t.deckPlay.createSession}
          </button>
        )}
      </div>

      {/* Sessions list */}
      {sessions.length === 0 ? (
        <div className="bg-gray-800 rounded-lg p-12 text-center">
          <svg
            className="w-16 h-16 mx-auto mb-4 text-gray-600"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
            />
          </svg>
          <p className="text-gray-400 text-lg">
            {t.deckPlay.noSessions}
          </p>
          <p className="text-gray-500 mt-2">
            {t.deckPlay.noSessionsDescription}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sessions.map((session) => (
            <SessionCard
              key={session.id}
              session={session}
              deckId={deckId}
              onClick={() => handleSelectSession(session)}
              onEdit={() => handleEditSession(session)}
              readOnly={readOnly}
            />
          ))}
        </div>
      )}

      {/* Global Stats */}
      {sessions.length > 0 && (
        <>
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white">{t.deckPlay.globalStats}</h3>
            <button
              onClick={() => setShowGlobalStats(!showGlobalStats)}
              className="text-sm text-purple-400 hover:text-purple-300 transition"
            >
              {showGlobalStats ? t.common.hide : t.common.show}
            </button>
          </div>

          {showGlobalStats && allMatches.length > 0 && (
            <SessionStats
              stats={filteredStats}
              allStats={allMatchesStats}
              filters={filters}
              onFilterChange={handleFilterChange}
            />
          )}

          {/* All Matches */}
          {showGlobalStats && allMatches.length > 0 && (
            <>
              <h3 className="text-lg font-bold text-white">
                {t.deckPlay.allMatches} ({filteredMatches.length}{hasActiveFilters ? ` / ${allMatches.length}` : ''})
              </h3>
              {filteredMatches.length === 0 ? (
                <div className="bg-gray-800/50 rounded-lg p-8 text-center border border-gray-700/50">
                  <p className="text-gray-400">{t.deckPlay?.noMatchesMatchFilter || 'No matches match the current filters'}</p>
                  <button
                    onClick={clearFilters}
                    className="mt-3 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-sm transition"
                  >
                    {t.common?.clearAll || 'Clear all filters'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredMatches.map(({ match, sessionId, sessionName }) => (
                    <div key={match.id} className="relative">
                      <div className="absolute -top-2 left-3 z-10">
                        <span className="px-2 py-0.5 bg-gray-700 text-gray-300 text-xs rounded-full border border-gray-600">
                          {sessionName}
                        </span>
                      </div>
                      <MatchCard
                        match={match}
                        sessionId={sessionId}
                        onEdit={() => {
                          setEditingMatch({ match, sessionId });
                          setIsEditMatchModalOpen(true);
                        }}
                        onAddGame={() => setAddingGameToMatch({ match, sessionId })}
                        onEditGame={(game) => setEditingGame({ game, sessionId })}
                        readOnly={readOnly}
                      />
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* Floating Active filters indicator */}
          {hasActiveFilters && (
            <div className="fixed bottom-6 right-6 z-50 bg-gray-900/95 backdrop-blur-sm rounded-xl border border-purple-500/50 shadow-xl shadow-purple-500/10 p-4 max-w-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold text-purple-300 flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                  </svg>
                  {t.deckPlay?.activeFilters || 'Active filters'}
                </span>
                <button
                  onClick={clearFilters}
                  className="text-xs text-gray-400 hover:text-white transition px-2 py-1 hover:bg-gray-700 rounded"
                >
                  {t.common?.clearAll || 'Clear all'}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {filters.colors.map((color) => (
                  <button
                    key={color}
                    onClick={() => handleFilterChange('colors', color)}
                    className="px-2 py-1 bg-purple-600/30 border border-purple-500/50 rounded text-xs text-purple-300 hover:bg-purple-600/50 transition flex items-center gap-1"
                  >
                    {color}
                    <span className="text-purple-400">×</span>
                  </button>
                ))}
                {filters.archetypes.map((archetype) => (
                  <button
                    key={archetype}
                    onClick={() => handleFilterChange('archetypes', archetype)}
                    className="px-2 py-1 bg-purple-600/30 border border-purple-500/50 rounded text-xs text-purple-300 hover:bg-purple-600/50 transition flex items-center gap-1"
                  >
                    {archetype}
                    <span className="text-purple-400">×</span>
                  </button>
                ))}
                {filters.formats.map((format) => (
                  <button
                    key={format}
                    onClick={() => handleFilterChange('formats', format)}
                    className="px-2 py-1 bg-purple-600/30 border border-purple-500/50 rounded text-xs text-purple-300 hover:bg-purple-600/50 transition flex items-center gap-1"
                  >
                    {format}
                    <span className="text-purple-400">×</span>
                  </button>
                ))}
                {filters.turnOrder && (
                  <button
                    onClick={() => handleFilterChange('turnOrder', filters.turnOrder)}
                    className="px-2 py-1 bg-purple-600/30 border border-purple-500/50 rounded text-xs text-purple-300 hover:bg-purple-600/50 transition flex items-center gap-1"
                  >
                    {filters.turnOrder === 'first' ? (t.deckPlay?.wentFirst || 'Went first') : (t.deckPlay?.wentSecond || 'Went second')}
                    <span className="text-purple-400">×</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </>
      )}

        </div>
      )}

      {/* Create/Edit Session Modal */}
      <CreateSessionModal
        isOpen={isCreateModalOpen}
        onClose={handleCloseModal}
        deckId={deckId}
        session={editingSession}
        onSessionCreated={(newSession) => handleSelectSession(newSession)}
      />

      {/* Edit Match Modal (for global stats) */}
      {editingMatch && (
        <AddMatchModal
          isOpen={isEditMatchModalOpen}
          onClose={() => {
            setIsEditMatchModalOpen(false);
            setEditingMatch(null);
          }}
          sessionId={editingMatch.sessionId}
          match={editingMatch.match}
        />
      )}

      {/* Add Game Modal (for global stats) */}
      {addingGameToMatch && (
        <AddGameModal
          isOpen={!!addingGameToMatch}
          onClose={() => setAddingGameToMatch(null)}
          matchId={addingGameToMatch.match.id}
          sessionId={addingGameToMatch.sessionId}
          currentGameCount={addingGameToMatch.match.games.length}
          format={addingGameToMatch.match.format}
        />
      )}

      {/* Edit Game Modal (for global stats) */}
      {editingGame && (
        <EditGameModal
          isOpen={!!editingGame}
          onClose={() => setEditingGame(null)}
          game={editingGame.game}
          sessionId={editingGame.sessionId}
        />
      )}
    </>
  );
}

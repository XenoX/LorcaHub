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
    author: null,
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
    setFilters({ colors: [], archetypes: [], formats: [], turnOrder: null, author: null });
  };

  // Filter by author
  const handleFilterByAuthor = (authorId: string, authorName: string) => {
    setFilters((prev) => {
      // Toggle off if same author
      if (prev.author?.id === authorId) {
        return { ...prev, author: null };
      }
      return { ...prev, author: { id: authorId, name: authorName } };
    });
  };

  // Check if any filter is active
  const hasActiveFilters = filters.colors.length > 0 || filters.archetypes.length > 0 || filters.formats.length > 0 || filters.turnOrder || filters.author;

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

      // Filter by author
      if (filters.author) {
        if (match.createdBy?.id !== filters.author.id) return false;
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
        <div className="flex items-center gap-4">
          <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-purple-600 to-purple-700 shadow-lg shadow-purple-500/20">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-white">{t.deckPlay.sessions}</h2>
            <p className="text-sm text-gray-400">{sessions.length} {sessions.length === 1 ? 'session' : 'sessions'}</p>
          </div>
        </div>
        {!readOnly && (
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-5 py-2.5 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 text-white rounded-xl font-semibold transition-all shadow-lg shadow-purple-500/25 hover:shadow-xl hover:shadow-purple-500/30 flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            {t.deckPlay.createSession}
          </button>
        )}
      </div>

      {/* Sessions list */}
      {sessions.length === 0 ? (
        <div className="bg-gradient-to-br from-gray-800 via-gray-850 to-gray-900 rounded-2xl p-12 text-center border border-gray-700/50 shadow-inner">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-600/20 to-amethyst/10 border border-purple-500/30 mb-6">
            <svg
              className="w-10 h-10 text-purple-400"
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
          </div>
          <h3 className="text-xl font-bold text-white mb-2">
            {t.deckPlay.noSessions}
          </h3>
          <p className="text-gray-400 max-w-md mx-auto mb-6">
            {t.deckPlay.noSessionsDescription}
          </p>
          {!readOnly && (
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-amethyst hover:from-purple-500 hover:to-amethyst-light text-white rounded-xl font-semibold shadow-lg shadow-purple-500/25 transition-all hover:scale-[1.02] inline-flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              {t.deckPlay.createSession}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 min-[2560px]:grid-cols-4 gap-4">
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
          <div className="mt-8 pt-6 border-t border-gray-700/50">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-gradient-to-br from-amber/20 to-amber-dark/10 border border-amber/30">
                  <svg className="w-5 h-5 text-amber" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">{t.deckPlay.globalStats}</h3>
                </div>
                <div className="flex-1 h-px bg-gradient-to-r from-amber/30 to-transparent ml-4" />
              </div>
              <button
                onClick={() => setShowGlobalStats(!showGlobalStats)}
                className="text-sm text-purple-400 hover:text-purple-300 transition px-3 py-1.5 rounded-lg hover:bg-purple-500/10 flex items-center gap-1"
              >
                {showGlobalStats ? t.common.hide : t.common.show}
                <svg className={`w-4 h-4 transition-transform ${showGlobalStats ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
            </div>
          </div>

          {showGlobalStats && allMatches.length > 0 && (
            <SessionStats
              stats={filteredStats}
              allStats={allMatchesStats}
              filters={filters}
              onFilterChange={handleFilterChange}
              matches={allMatches.map(m => m.match)}
            />
          )}

          {/* All Matches */}
          {showGlobalStats && allMatches.length > 0 && (
            <>
              <div className="flex items-center gap-3 mb-4 mt-6">
                <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-gradient-to-br from-sapphire/20 to-sapphire-dark/10 border border-sapphire/30">
                  <svg className="w-4 h-4 text-sapphire" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </div>
                <h3 className="text-lg font-bold text-white">
                  {t.deckPlay.allMatches}
                </h3>
                <span className="px-2.5 py-1 bg-gray-700/50 rounded-full text-sm font-medium text-gray-300 border border-gray-600/50">
                  {filteredMatches.length}{hasActiveFilters ? ` / ${allMatches.length}` : ''}
                </span>
                <div className="flex-1 h-px bg-gradient-to-r from-sapphire/30 to-transparent" />
              </div>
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
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 min-[2560px]:grid-cols-4 gap-3">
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
                        onFilterByAuthor={handleFilterByAuthor}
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
                {filters.author && (
                  <button
                    onClick={() => setFilters((prev) => ({ ...prev, author: null }))}
                    className="px-2 py-1 bg-purple-600/30 border border-purple-500/50 rounded text-xs text-purple-300 hover:bg-purple-600/50 transition flex items-center gap-1"
                  >
                    {filters.author.name}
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

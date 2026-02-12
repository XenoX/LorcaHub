import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { deckPlayService } from '../../services/deckPlayService';
import { useLanguage } from '../../i18n/LanguageContext';
import { AddMatchModal } from './AddMatchModal';
import { AddGameModal } from './AddGameModal';
import { EditGameModal } from './EditGameModal';
import { MatchCard } from './MatchCard';
import { SessionStats } from './SessionStats';
import { DeckDiffDisplay } from './DeckDiffDisplay';
import { calculateStatsFromMatches } from '../../utils/sessionStatsCalculator';
import type { SessionWithMatches, DeckPlayMatch, DeckPlayGame } from '../../types/deckPlay.types';

export interface MatchFilters {
  colors: string[];
  archetypes: string[];
  formats: ('BO1' | 'BO3' | 'BO5')[];
  turnOrder: 'first' | 'second' | null;
  author: { id: string; name: string } | null;
}

interface SessionDetailProps {
  session: SessionWithMatches;
  onBack: () => void;
  onEdit: (session: SessionWithMatches) => void;
  readOnly?: boolean;
}

export function SessionDetail({ session, onBack, onEdit, readOnly = false }: SessionDetailProps) {
  const { t } = useLanguage();

  const [isAddMatchModalOpen, setIsAddMatchModalOpen] = useState(false);
  const [editingMatch, setEditingMatch] = useState<DeckPlayMatch | null>(null);
  const [addingGameToMatch, setAddingGameToMatch] = useState<DeckPlayMatch | null>(null);
  const [editingGame, setEditingGame] = useState<DeckPlayGame | null>(null);
  const [showStats, setShowStats] = useState(true);
  const [filters, setFilters] = useState<MatchFilters>({
    colors: [],
    archetypes: [],
    formats: [],
    turnOrder: null,
    author: null,
  });

  // Fetch session with latest data
  const { data: sessionData } = useQuery({
    queryKey: ['deckSession', session.id],
    queryFn: () => deckPlayService.getSession(session.id),
    initialData: session,
  });

  // Fetch deck diff
  const { data: deckDiff } = useQuery({
    queryKey: ['sessionDiff', session.id],
    queryFn: () => deckPlayService.getDeckDiff(session.id),
  });

  const handleEditMatch = (match: DeckPlayMatch) => {
    setEditingMatch(match);
    setIsAddMatchModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsAddMatchModalOpen(false);
    setEditingMatch(null);
  };

  // Handle filter changes from stats
  const handleFilterChange = (filterType: keyof MatchFilters, value: string | null) => {
    setFilters((prev) => {
      if (filterType === 'colors') {
        // Toggle color in array
        const colors = prev.colors.includes(value as string)
          ? prev.colors.filter((c) => c !== value)
          : [...prev.colors, value as string];
        return { ...prev, colors };
      }
      if (filterType === 'archetypes') {
        // Toggle archetype in array
        const archetypes = prev.archetypes.includes(value as string)
          ? prev.archetypes.filter((a) => a !== value)
          : [...prev.archetypes, value as string];
        return { ...prev, archetypes };
      }
      if (filterType === 'formats') {
        // Toggle format in array
        const formatValue = value as 'BO1' | 'BO3' | 'BO5';
        const formats = prev.formats.includes(formatValue)
          ? prev.formats.filter((f) => f !== formatValue)
          : [...prev.formats, formatValue];
        return { ...prev, formats };
      }
      // For turnOrder, toggle on/off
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
  const filteredMatches = sessionData.matches.filter((match) => {
    // Filter by colors (match must match ANY of the selected colors)
    if (filters.colors.length > 0) {
      const matchColors = match.opponentColors.sort().join('/');
      if (!filters.colors.includes(matchColors)) return false;
    }

    // Filter by archetype (match must have ANY of the selected archetypes)
    if (filters.archetypes.length > 0) {
      const hasMatchingArchetype = filters.archetypes.some((archetype) =>
        match.opponentArchetypes.includes(archetype)
      );
      if (!hasMatchingArchetype) return false;
    }

    // Filter by format (match must match ANY of the selected formats)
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

  // Calculate stats from all matches (for showing all available options)
  const allMatchesStats = useMemo(() => {
    return calculateStatsFromMatches(sessionData.matches);
  }, [sessionData.matches]);

  // Calculate stats from filtered matches
  const filteredStats = useMemo(() => {
    return calculateStatsFromMatches(filteredMatches);
  }, [filteredMatches]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="relative mb-2">
        <div className="absolute inset-0 bg-gradient-to-r from-purple-900/20 via-transparent to-transparent rounded-xl -z-10" />
        <div className="flex items-center justify-between py-4 px-1">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="flex items-center justify-center w-10 h-10 rounded-lg bg-gray-700/50 hover:bg-gray-700 text-gray-400 hover:text-white transition-all border border-gray-600/50"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <div
              onClick={onBack}
              className="cursor-pointer group"
            >
              <h2 className="text-2xl font-bold text-white group-hover:text-purple-400 transition">{sessionData.name}</h2>
              {sessionData.description && (
                <p className="text-gray-400 text-sm mt-0.5">{sessionData.description}</p>
              )}
            </div>
          </div>
          {!readOnly && (
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                onClick={() => onEdit(sessionData)}
                className="p-2.5 sm:px-4 sm:py-2 bg-gray-700/50 hover:bg-gray-700 text-white rounded-lg transition-all border border-gray-600/50 flex items-center gap-2"
              >
                <svg className="w-5 h-5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                <span className="hidden sm:inline">{t.deckPlay.editSession}</span>
              </button>
              <button
                onClick={() => setIsAddMatchModalOpen(true)}
                className="p-2.5 sm:px-4 sm:py-2 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 text-white rounded-lg font-semibold transition-all shadow-lg shadow-purple-500/20 flex items-center gap-2"
              >
                <svg className="w-5 h-5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                <span className="hidden sm:inline">{t.deckPlay.addMatch}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Deck Diff */}
      {deckDiff && <DeckDiffDisplay deckDiff={deckDiff} />}

      {/* Stats Toggle */}
      <div className="flex items-center justify-between py-3 px-4 bg-gradient-to-r from-gray-800/80 to-gray-800/40 rounded-xl border border-gray-700/50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald/20 border border-emerald/30 flex items-center justify-center">
            <svg className="w-4 h-4 text-emerald" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <h3 className="text-base font-bold text-white">{t.deckPlay.sessionStats}</h3>
        </div>
        <button
          onClick={() => setShowStats(!showStats)}
          className="flex items-center gap-2 text-sm text-purple-400 hover:text-purple-300 transition px-3 py-1.5 rounded-lg hover:bg-purple-500/10"
        >
          {showStats ? t.common.hide : t.common.show}
          <svg className={`w-4 h-4 transition-transform ${showStats ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>

      {/* Stats */}
      {showStats && sessionData.matches.length > 0 && (
        <SessionStats
          stats={filteredStats}
          allStats={allMatchesStats}
          filters={filters}
          onFilterChange={handleFilterChange}
          matches={sessionData.matches}
        />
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

      {/* Matches */}
      <div className="mt-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-9 h-9 rounded-lg bg-ruby/20 border border-ruby/30 flex items-center justify-center">
            <svg className="w-4 h-4 text-ruby" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
          </div>
          <h3 className="text-lg font-bold text-white">{t.deckPlay.matches}</h3>
          <span className="px-2.5 py-1 bg-gray-700/50 rounded-full text-sm font-medium text-gray-300 border border-gray-600/50">
            {filteredMatches.length}{hasActiveFilters ? ` / ${sessionData.matches.length}` : ''}
          </span>
          <div className="flex-1 h-px bg-gradient-to-r from-ruby/30 to-transparent" />
        </div>
        {sessionData.matches.length === 0 ? (
          <div className="bg-gradient-to-br from-gray-800 to-gray-850 rounded-xl p-12 text-center border border-gray-700">
            <div className="flex justify-center mb-4">
              <div className="bg-purple-500/10 rounded-full p-4 border border-purple-500/30">
                <svg className="w-12 h-12 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                </svg>
              </div>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">
              {t.deckPlay.noMatchesRecorded}
            </h3>
            <p className="text-gray-400 mb-6 max-w-md mx-auto">
              {t.deckPlay.noMatchesRecordedDescription}
            </p>
            {!readOnly && (
              <button
                onClick={() => setIsAddMatchModalOpen(true)}
                className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition-colors inline-flex items-center gap-2 shadow-lg shadow-purple-500/20"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                {t.deckPlay.addMatch}
              </button>
            )}
          </div>
        ) : filteredMatches.length === 0 ? (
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
            {filteredMatches.map((match) => (
              <MatchCard
                key={match.id}
                match={match}
                sessionId={session.id}
                onEdit={() => handleEditMatch(match)}
                onAddGame={() => setAddingGameToMatch(match)}
                onEditGame={(game) => setEditingGame(game)}
                onFilterByAuthor={handleFilterByAuthor}
                readOnly={readOnly}
              />
            ))}
          </div>
        )}
      </div>

      {/* Add/Edit Match Modal */}
      <AddMatchModal
        isOpen={isAddMatchModalOpen}
        onClose={handleCloseModal}
        sessionId={session.id}
        match={editingMatch}
      />

      {/* Add Game Modal */}
      {addingGameToMatch && (
        <AddGameModal
          isOpen={!!addingGameToMatch}
          onClose={() => setAddingGameToMatch(null)}
          matchId={addingGameToMatch.id}
          sessionId={session.id}
          currentGameCount={addingGameToMatch.games.length}
          format={addingGameToMatch.format}
        />
      )}

      {/* Edit Game Modal */}
      {editingGame && (
        <EditGameModal
          isOpen={!!editingGame}
          onClose={() => setEditingGame(null)}
          game={editingGame}
          sessionId={session.id}
        />
      )}
    </div>
  );
}

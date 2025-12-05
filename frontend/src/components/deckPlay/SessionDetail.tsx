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
    setFilters({ colors: [], archetypes: [], formats: [], turnOrder: null });
  };

  // Check if any filter is active
  const hasActiveFilters = filters.colors.length > 0 || filters.archetypes.length > 0 || filters.formats.length > 0 || filters.turnOrder;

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
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="text-gray-400 hover:text-white transition"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div
            onClick={onBack}
            className="cursor-pointer hover:opacity-80 transition"
          >
            <h2 className="text-2xl font-bold text-white">{sessionData.name}</h2>
            {sessionData.description && (
              <p className="text-gray-400 mt-1">{sessionData.description}</p>
            )}
          </div>
        </div>
        {!readOnly && (
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => onEdit(sessionData)}
              className="p-3 sm:px-4 sm:py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition flex items-center gap-2"
            >
              <svg className="w-5 h-5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              <span className="hidden sm:inline">{t.deckPlay.editSession}</span>
            </button>
            <button
              onClick={() => setIsAddMatchModalOpen(true)}
              className="p-3 sm:px-4 sm:py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition flex items-center gap-2"
            >
              <svg className="w-5 h-5 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              <span className="hidden sm:inline">{t.deckPlay.addMatch}</span>
            </button>
          </div>
        )}
      </div>

      {/* Deck Diff */}
      {deckDiff && <DeckDiffDisplay deckDiff={deckDiff} />}

      {/* Stats Toggle */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-white">{t.deckPlay.sessionStats}</h3>
        <button
          onClick={() => setShowStats(!showStats)}
          className="text-sm text-purple-400 hover:text-purple-300 transition"
        >
          {showStats ? t.common.hide : t.common.show}
        </button>
      </div>

      {/* Stats */}
      {showStats && sessionData.matches.length > 0 && (
        <SessionStats
          stats={filteredStats}
          allStats={allMatchesStats}
          filters={filters}
          onFilterChange={handleFilterChange}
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
          </div>
        </div>
      )}

      {/* Matches */}
      <div>
        <h3 className="text-lg font-bold text-white mb-4">
          {t.deckPlay.matches} ({filteredMatches.length}{hasActiveFilters ? ` / ${sessionData.matches.length}` : ''})
        </h3>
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredMatches.map((match) => (
              <MatchCard
                key={match.id}
                match={match}
                sessionId={session.id}
                onEdit={() => handleEditMatch(match)}
                onAddGame={() => setAddingGameToMatch(match)}
                onEditGame={(game) => setEditingGame(game)}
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

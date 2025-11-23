import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { deckPlayService } from '../../services/deckPlayService';
import { useLanguage } from '../../i18n/LanguageContext';
import { AddMatchModal } from './AddMatchModal';
import { AddGameModal } from './AddGameModal';
import { EditGameModal } from './EditGameModal';
import { MatchCard } from './MatchCard';
import { SessionStats } from './SessionStats';
import { DeckDiffDisplay } from './DeckDiffDisplay';
import type { SessionWithMatches, DeckPlayMatch, DeckPlayGame } from '../../types/deckPlay.types';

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

  // Fetch session with latest data
  const { data: sessionData } = useQuery({
    queryKey: ['deckSession', session.id],
    queryFn: () => deckPlayService.getSession(session.id),
    initialData: session,
  });

  // Fetch stats
  const { data: stats } = useQuery({
    queryKey: ['sessionStats', session.id],
    queryFn: () => deckPlayService.getSessionStats(session.id),
    enabled: showStats,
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
          <div className="flex items-center gap-3">
            <button
              onClick={() => onEdit(sessionData)}
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              {t.deckPlay.editSession}
            </button>
            <button
              onClick={() => setIsAddMatchModalOpen(true)}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg font-semibold transition"
            >
              {t.deckPlay.addMatch}
            </button>
          </div>
        )}
      </div>

      {/* Deck Diff */}
      {deckDiff && <DeckDiffDisplay deckDiff={deckDiff} />}

      {/* Stats Toggle */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-white">{t.deckPlay.stats}</h3>
        <button
          onClick={() => setShowStats(!showStats)}
          className="text-sm text-purple-400 hover:text-purple-300 transition"
        >
          {showStats ? t.common.hide : t.common.show}
        </button>
      </div>

      {/* Stats */}
      {showStats && stats && (
        <SessionStats stats={stats} />
      )}

      {/* Matches */}
      <div>
        <h3 className="text-lg font-bold text-white mb-4">
          {t.deckPlay.matches} ({sessionData.matches.length})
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
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {sessionData.matches.map((match) => (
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

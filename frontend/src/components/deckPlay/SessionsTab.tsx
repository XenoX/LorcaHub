import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { deckPlayService } from '../../services/deckPlayService';
import { useLanguage } from '../../i18n/LanguageContext';
import { CreateSessionModal } from './CreateSessionModal';
import { SessionCard } from './SessionCard';
import { SessionDetail } from './SessionDetail';
import { SessionStats } from './SessionStats';
import type { SessionWithMatches } from '../../types/deckPlay.types';

interface SessionsTabProps {
  deckId: string;
  readOnly?: boolean;
}

export function SessionsTab({ deckId, readOnly = false }: SessionsTabProps) {
  const { t } = useLanguage();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<SessionWithMatches | null>(null);
  const [selectedSession, setSelectedSession] = useState<SessionWithMatches | null>(null);
  const [showGlobalStats, setShowGlobalStats] = useState(true);

  // Fetch sessions for this deck
  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ['deckSessions', deckId],
    queryFn: () => deckPlayService.getSessions(deckId),
    enabled: !!deckId,
  });

  // Fetch global stats
  const { data: globalStats } = useQuery({
    queryKey: ['globalStats', deckId],
    queryFn: () => deckPlayService.getGlobalStats(deckId),
    enabled: !!deckId && sessions.length > 0 && showGlobalStats,
  });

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
          onBack={() => setSelectedSession(null)}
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
              onClick={() => setSelectedSession(session)}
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

          {showGlobalStats && globalStats && (
            <SessionStats stats={globalStats} />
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
        onSessionCreated={(newSession) => setSelectedSession(newSession)}
      />
    </>
  );
}

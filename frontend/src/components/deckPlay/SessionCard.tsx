import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deckPlayService } from '../../services/deckPlayService';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import { ConfirmDialog } from '../common/ConfirmDialog';
import type { SessionWithMatches } from '../../types/deckPlay.types';
import { calculateMatchResult, DeckPlayGameResult } from '../../types/deckPlay.types';

interface SessionCardProps {
  session: SessionWithMatches;
  deckId: string;
  onClick: () => void;
  onEdit: () => void;
  readOnly?: boolean;
}

export function SessionCard({ session, deckId, onClick, onEdit, readOnly = false }: SessionCardProps) {
  const { t, language } = useLanguage();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [isActionsOpen, setIsActionsOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: () => deckPlayService.deleteSession(session.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deckSessions', deckId] });
      showToast(t.deckPlay.deleteSession + ' - ' + t.common.success, 'success');
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.common.error, 'error');
    },
  });

  const handleDelete = () => {
    deleteMutation.mutate();
    setShowDeleteConfirm(false);
  };

  // Calculate stats from games
  const matchResults = session.matches.map(m => calculateMatchResult(m.games));
  const wins = matchResults.filter((r) => r === DeckPlayGameResult.WIN).length;
  const losses = matchResults.filter((r) => r === DeckPlayGameResult.LOSS).length;
  const draws = matchResults.filter((r) => r === DeckPlayGameResult.DRAW).length;
  const totalMatches = session._count?.matches || session.matches.length;
  const winRate = totalMatches > 0 ? Math.round((wins / totalMatches) * 100) : 0;

  // Calculate game stats
  const allGames = session.matches.flatMap(m => m.games);
  const gameWins = allGames.filter(g => g.result === DeckPlayGameResult.WIN).length;
  const gameLosses = allGames.filter(g => g.result === DeckPlayGameResult.LOSS).length;
  const gameDraws = allGames.filter(g => g.result === DeckPlayGameResult.DRAW).length;
  const totalGames = allGames.length;
  const gameWinRate = totalGames > 0 ? Math.round((gameWins / totalGames) * 100) : 0;

  return (
    <>
      <div className="bg-gradient-to-br from-gray-800 via-gray-850 to-gray-900 rounded-xl p-5 border border-gray-700/80 hover:border-purple-500/60 shadow-lg shadow-black/20 hover:shadow-xl hover:shadow-purple-500/15 transition-all duration-300 relative group overflow-hidden">
        {/* Top accent gradient bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber via-amethyst to-emerald opacity-60" />
        {/* Actions Menu Button - only show if not readOnly */}
        {!readOnly && (
          <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsActionsOpen(!isActionsOpen);
              }}
              className="text-gray-400 hover:text-white transition p-1.5 bg-gray-700/50 rounded-lg hover:bg-gray-700"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
              </svg>
            </button>

            {/* Actions Dropdown */}
            {isActionsOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsActionsOpen(false);
                  }}
                />
                <div className="absolute right-0 mt-2 w-48 bg-gray-700 rounded-lg shadow-xl border border-gray-600 z-20 overflow-hidden">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsActionsOpen(false);
                      onEdit();
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-white hover:bg-gray-600 transition flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    {t.deckPlay.editSession}
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsActionsOpen(false);
                      setShowDeleteConfirm(true);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-red-400 hover:bg-gray-600 transition flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    {t.deckPlay.deleteSession}
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* Card Content */}
        <div onClick={onClick} className="cursor-pointer flex flex-col h-full min-h-[200px]">
          {/* Header */}
          <div className="mb-4">
            <h3 className="text-xl font-bold text-white mb-1.5 pr-8">{session.name}</h3>
            {session.description && (
              <p className="text-gray-400 text-sm line-clamp-2">{session.description}</p>
            )}
          </div>

          {/* Stats Grid */}
          <div className="flex-1">
            {totalMatches > 0 ? (
              <div className="space-y-3">
                {/* Win Rate Bar */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
                      {t.deckPlay.winRate}
                    </span>
                    <span className={`text-lg font-bold ${
                      winRate >= 60 ? 'text-emerald' :
                      winRate >= 40 ? 'text-amber' :
                      'text-ruby'
                    }`}>
                      {winRate}%
                    </span>
                  </div>
                  <div className="h-2.5 bg-gray-700/80 rounded-full overflow-hidden shadow-inner">
                    <div
                      className={`h-full transition-all duration-500 ${
                        winRate >= 60 ? 'bg-gradient-to-r from-emerald to-emerald-light' :
                        winRate >= 40 ? 'bg-gradient-to-r from-amber to-amber-light' :
                        'bg-gradient-to-r from-ruby to-ruby-light'
                      }`}
                      style={{ width: `${winRate}%` }}
                    />
                  </div>
                </div>

                {/* Stats Summary */}
                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-2 text-sm">
                    <div className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald/15 rounded-lg border border-emerald/30">
                      <div className="w-2 h-2 bg-emerald rounded-full"></div>
                      <span className="text-emerald font-bold">{wins}</span>
                    </div>
                    <div className="flex items-center gap-1.5 px-2.5 py-1 bg-ruby/15 rounded-lg border border-ruby/30">
                      <div className="w-2 h-2 bg-ruby rounded-full"></div>
                      <span className="text-ruby font-bold">{losses}</span>
                    </div>
                    {draws > 0 && (
                      <div className="flex items-center gap-1.5 px-2.5 py-1 bg-steel/15 rounded-lg border border-steel/30">
                        <div className="w-2 h-2 bg-steel rounded-full"></div>
                        <span className="text-steel font-bold">{draws}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 px-2.5 py-1 bg-gray-700/50 rounded-lg border border-gray-600/50 text-gray-400">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                    <span className="text-sm font-medium">{totalMatches}</span>
                  </div>
                </div>

                {/* Game Win Rate Bar */}
                {totalGames > 0 && (
                  <div className="pt-3 border-t border-gray-700/50">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-gray-500">{t.deckPlay.games}</span>
                      <span className={`text-sm font-semibold ${
                        gameWinRate >= 60 ? 'text-emerald' :
                        gameWinRate >= 40 ? 'text-amber' :
                        'text-ruby'
                      }`}>
                        {gameWinRate}%
                      </span>
                    </div>
                    <div className="h-1.5 bg-gray-700/80 rounded-full overflow-hidden shadow-inner mb-1.5">
                      <div
                        className={`h-full transition-all duration-500 ${
                          gameWinRate >= 60 ? 'bg-gradient-to-r from-emerald/70 to-emerald-light/70' :
                          gameWinRate >= 40 ? 'bg-gradient-to-r from-amber/70 to-amber-light/70' :
                          'bg-gradient-to-r from-ruby/70 to-ruby-light/70'
                        }`}
                        style={{ width: `${gameWinRate}%` }}
                      />
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-emerald">{gameWins}</span>
                      <span className="text-gray-500">-</span>
                      <span className="text-ruby">{gameLosses}</span>
                      {gameDraws > 0 && (
                        <>
                          <span className="text-gray-500">-</span>
                          <span className="text-steel">{gameDraws}</span>
                        </>
                      )}
                      <span className="text-gray-500 ml-auto">{totalGames} {t.deckPlay.games}</span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-gray-500 text-sm italic py-2">
                {t.deckPlay.noSessions}
              </div>
            )}
          </div>

          {/* Date */}
          <div className="flex items-center justify-end gap-1.5 text-xs text-gray-500 mt-4 pt-3 border-t border-gray-700/50">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            {new Date(session.createdAt).toLocaleDateString(language, {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
              hour: '2-digit',
              minute: '2-digit'
            })}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title={t.deckPlay.deleteSession}
        message={t.deckPlay.confirmDeleteSession}
        confirmLabel={t.common.confirm}
        cancelLabel={t.common.cancel}
        variant="danger"
      />
    </>
  );
}

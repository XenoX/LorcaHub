import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deckPlayService } from '../../services/deckPlayService';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import { ColorIcon } from '../cards/ColorIcon';
import { ConfirmDialog } from '../common/ConfirmDialog';
import type { DeckPlayMatch, DeckPlayGame } from '../../types/deckPlay.types';
import { DeckPlayGameResult, calculateMatchResult } from '../../types/deckPlay.types';
import { LORCANA_COLORS } from '../../types/card.types';

interface MatchCardProps {
  match: DeckPlayMatch;
  sessionId: string;
  onEdit: () => void;
  onAddGame?: () => void;
  onEditGame?: (game: DeckPlayGame) => void;
  onFilterByAuthor?: (authorId: string, authorName: string) => void;
  readOnly?: boolean;
}

export function MatchCard({ match, sessionId, onEdit, onAddGame, onEditGame, onFilterByAuthor, readOnly = false }: MatchCardProps) {
  const { t, language } = useLanguage();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [isActionsOpen, setIsActionsOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Calculate match result from games
  const matchResult = calculateMatchResult(match.games);

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: () => deckPlayService.deleteMatch(match.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deckSession', sessionId] });
      queryClient.invalidateQueries({ queryKey: ['sessionStats', sessionId] });
      queryClient.invalidateQueries({ queryKey: ['deckSessions'] });
      queryClient.invalidateQueries({ queryKey: ['globalStats'] });
      showToast(t.deckPlay.deleteMatch + ' - ' + t.common.success, 'success');
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.common.error, 'error');
    },
  });

  const handleDelete = () => {
    deleteMutation.mutate();
    setShowDeleteConfirm(false);
  };

  const resultStyles = {
    WIN: {
      bg: 'bg-gradient-to-br from-emerald/20 via-emerald/10 to-transparent',
      border: 'border-emerald/50',
      badge: 'bg-gradient-to-r from-emerald to-emerald-light text-white shadow-lg shadow-emerald/30',
      glow: 'shadow-lg shadow-emerald/10',
      accent: 'from-emerald to-emerald-light',
    },
    LOSS: {
      bg: 'bg-gradient-to-br from-ruby/20 via-ruby/10 to-transparent',
      border: 'border-ruby/50',
      badge: 'bg-gradient-to-r from-ruby to-ruby-light text-white shadow-lg shadow-ruby/30',
      glow: 'shadow-lg shadow-ruby/10',
      accent: 'from-ruby to-ruby-light',
    },
    DRAW: {
      bg: 'bg-gradient-to-br from-steel/20 via-steel/10 to-transparent',
      border: 'border-steel/50',
      badge: 'bg-gradient-to-r from-steel to-steel-light text-white shadow-lg shadow-steel/30',
      glow: 'shadow-lg shadow-steel/10',
      accent: 'from-steel to-steel-light',
    },
  };

  const gameResultStyles = {
    WIN: 'bg-emerald/20 text-emerald border border-emerald/30',
    LOSS: 'bg-ruby/20 text-ruby border border-ruby/30',
    DRAW: 'bg-steel/20 text-steel border border-steel/30',
  };

  const style = matchResult ? resultStyles[matchResult] : resultStyles.DRAW;

  // Calculate score (e.g., "2-1")
  const wins = match.games.filter(g => g.result === DeckPlayGameResult.WIN).length;
  const losses = match.games.filter(g => g.result === DeckPlayGameResult.LOSS).length;
  const score = `${wins}-${losses}`;

  // Get max games and wins needed for format
  const getFormatInfo = (format: string) => {
    switch (format) {
      case 'BO1': return { maxGames: 1, winsNeeded: 1 };
      case 'BO3': return { maxGames: 3, winsNeeded: 2 };
      case 'BO5': return { maxGames: 5, winsNeeded: 3 };
      default: return { maxGames: 1, winsNeeded: 1 };
    }
  };

  const { maxGames, winsNeeded } = getFormatInfo(match.format);

  // Match is complete if someone has enough wins or all games are played
  const isMatchComplete = wins >= winsNeeded || losses >= winsNeeded || match.games.length >= maxGames;
  const canAddGame = !isMatchComplete;
  const isInProgress = match.games.length > 0 && !isMatchComplete;

  return (
    <>
      <div className={`rounded-lg p-3 border ${style.bg} ${style.border} hover:shadow-xl ${style.glow} transition-all duration-300 relative group overflow-hidden`}>
        {/* Top accent line */}
        <div className={`absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r ${style.accent}`} />
        {/* Actions Menu Button - only show if not readOnly */}
        {!readOnly && (
          <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => setIsActionsOpen(!isActionsOpen)}
              className="text-gray-400 hover:text-white transition p-1.5 bg-gray-700/50 rounded-lg hover:bg-gray-700"
            >
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
              </svg>
            </button>

            {/* Actions Dropdown */}
            {isActionsOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setIsActionsOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-48 bg-gray-700 rounded-lg shadow-xl border border-gray-600 z-20 overflow-hidden">
                  <button
                    onClick={() => {
                      setIsActionsOpen(false);
                      onEdit();
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-white hover:bg-gray-600 transition flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    {t.deckPlay.editMatch}
                  </button>
                  {canAddGame && onAddGame && (
                    <button
                      onClick={() => {
                        setIsActionsOpen(false);
                        onAddGame();
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-white hover:bg-gray-600 transition flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      {t.deckPlay.addGame}
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setIsActionsOpen(false);
                      setShowDeleteConfirm(true);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-red-400 hover:bg-gray-600 transition flex items-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    {t.deckPlay.deleteMatch}
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* Match Content */}
        <div className="flex flex-col h-full">
          {/* Result Badge + Colors + Format - Compact header */}
          <div className="flex items-center gap-2 mb-2 flex-wrap">
            {matchResult && (
              <span className={`px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wide ${style.badge}`}>
                {t.deckPlay[matchResult.toLowerCase() as 'win' | 'loss' | 'draw']}
              </span>
            )}
            {/* Opponent Colors */}
            <div className="flex items-center gap-0.5">
              {[...match.opponentColors]
                .sort((a, b) => LORCANA_COLORS.indexOf(a as typeof LORCANA_COLORS[number]) - LORCANA_COLORS.indexOf(b as typeof LORCANA_COLORS[number]))
                .map((color) => (
                  <ColorIcon key={color} color={color} size="sm" />
                ))}
            </div>
            <span className="text-xs font-semibold text-gray-400">{match.format}</span>
            {match.games.length > 0 && (
              <span className="text-xs text-gray-400">• {score}</span>
            )}
            {isInProgress && (
              <span className="flex items-center gap-1 px-1.5 py-0.5 bg-yellow-500/20 text-yellow-400 text-xs font-medium rounded-full border border-yellow-500/30">
                <span className="w-1 h-1 bg-yellow-400 rounded-full animate-pulse"></span>
                {match.games.length}/{maxGames}
              </span>
            )}
          </div>

          {/* Opponent Info */}
          {match.opponentName && (
            <div className="text-xs text-white font-medium mb-1.5 flex items-center gap-1">
              <svg className="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              {match.opponentName}
            </div>
          )}

          {/* Opponent Archetypes */}
          {match.opponentArchetypes.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-1.5">
              {match.opponentArchetypes.map((archetype) => (
                <span
                  key={archetype}
                  className="px-1.5 py-0.5 text-xs bg-gray-700/50 text-gray-300 rounded border border-gray-600/50"
                >
                  {archetype}
                </span>
              ))}
            </div>
          )}

          {/* Games */}
          {match.games.length > 0 && (
            <div className="mt-2 pt-2 border-t border-gray-700/50 space-y-1">
              {match.games.map((game) => (
                <div
                  key={game.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onEditGame && !readOnly) onEditGame(game);
                  }}
                  className={`flex items-center gap-1.5 ${onEditGame && !readOnly ? 'cursor-pointer hover:bg-gray-700/50 -mx-1.5 px-1.5 py-0.5 rounded transition' : ''}`}
                >
                  <span className={`px-1.5 py-0.5 text-xs font-medium rounded ${gameResultStyles[game.result]}`}>
                    G{game.gameNumber}
                  </span>
                  {game.wentFirst !== null && game.wentFirst !== undefined && (
                    <span
                      className={`text-xs px-1 py-0.5 rounded ${
                        game.wentFirst ? 'bg-sapphire/20 text-sapphire border border-sapphire/30' : 'bg-amber/20 text-amber border border-amber/30'
                      }`}
                      title={game.wentFirst ? t.deckPlay.wentFirst : t.deckPlay.wentSecond}
                    >
                      {game.wentFirst ? '1st' : '2nd'}
                    </span>
                  )}
                  {game.notes && (
                    <span className="text-xs text-gray-400 italic truncate flex-1">
                      {game.notes}
                    </span>
                  )}
                  {onEditGame && !readOnly && (
                    <svg className="w-2.5 h-2.5 text-gray-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Footer: Author + Date */}
          <div className="flex items-center justify-between gap-2 text-xs text-gray-500 mt-auto pt-2">
            {/* Author */}
            {match.createdBy && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  const authorName = match.createdBy!.username || match.createdBy!.discordUsername || '';
                  onFilterByAuthor?.(match.createdBy!.id, authorName);
                }}
                className="flex items-center gap-1 truncate hover:text-purple-400 transition-colors"
                title={(t.deckPlay as Record<string, string>)?.filterByAuthor ?? 'Filter by author'}
              >
                <svg className="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <span className="truncate">{match.createdBy.username || match.createdBy.discordUsername}</span>
              </button>
            )}
            {!match.createdBy && <div />}
            {/* Date */}
            <div className="flex items-center gap-1 flex-shrink-0">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {new Date(match.createdAt).toLocaleDateString(language, {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title={t.deckPlay.deleteMatch}
        message={t.deckPlay.confirmDeleteMatch}
        confirmLabel={t.common.confirm}
        cancelLabel={t.common.cancel}
        variant="danger"
      />
    </>
  );
}

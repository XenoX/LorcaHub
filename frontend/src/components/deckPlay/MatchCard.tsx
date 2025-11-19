import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deckPlayService } from '../../services/deckPlayService';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import { ColorIcon } from '../cards/ColorIcon';
import { ConfirmDialog } from '../common/ConfirmDialog';
import type { DeckPlayMatch } from '../../types/deckPlay.types';

interface MatchCardProps {
  match: DeckPlayMatch;
  sessionId: string;
  onEdit: () => void;
}

export function MatchCard({ match, sessionId, onEdit }: MatchCardProps) {
  const { t, language } = useLanguage();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [isActionsOpen, setIsActionsOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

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
      bg: 'bg-gradient-to-br from-green-900/40 to-green-800/20',
      border: 'border-green-500/50',
      badge: 'bg-green-500/20 text-green-400 border-green-500/30',
      glow: 'shadow-green-500/10',
    },
    LOSS: {
      bg: 'bg-gradient-to-br from-red-900/40 to-red-800/20',
      border: 'border-red-500/50',
      badge: 'bg-red-500/20 text-red-400 border-red-500/30',
      glow: 'shadow-red-500/10',
    },
    DRAW: {
      bg: 'bg-gradient-to-br from-gray-900/40 to-gray-800/20',
      border: 'border-gray-500/50',
      badge: 'bg-gray-500/20 text-gray-400 border-gray-500/30',
      glow: 'shadow-gray-500/10',
    },
  };

  const style = resultStyles[match.result];

  return (
    <>
      <div className={`rounded-xl p-4 border ${style.bg} ${style.border} hover:shadow-lg ${style.glow} transition-all duration-200 relative group`}>
        {/* Actions Menu Button */}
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

        {/* Match Content */}
        <div>
          {/* Result Badge */}
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            <span className={`px-3 py-1 rounded-full text-sm font-bold border ${style.badge}`}>
              {t.deckPlay[match.result.toLowerCase() as 'win' | 'loss' | 'draw']}
            </span>
            {/* Opponent Colors */}
            <div className="flex items-center gap-1">
              {match.opponentColors.map((color) => (
                <ColorIcon key={color} color={color} size="sm" />
              ))}
            </div>
          </div>

          {/* Format and Score */}
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{match.format}</span>
            {match.score && (
              <span className="text-xs text-gray-400">• {match.score}</span>
            )}
          </div>

          {/* Opponent Info */}
          {match.opponentName && (
            <div className="text-sm text-white font-medium mb-2 flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              {match.opponentName}
            </div>
          )}

          {/* Opponent Archetypes */}
          {match.opponentArchetypes.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-2">
              {match.opponentArchetypes.map((archetype) => (
                <span
                  key={archetype}
                  className="px-2 py-0.5 text-xs bg-gray-700/50 text-gray-300 rounded-md border border-gray-600/50"
                >
                  {archetype}
                </span>
              ))}
            </div>
          )}

          {/* Notes */}
          {match.notes && (
            <div className="mt-2 pt-2 border-t border-gray-700/50">
              <p className="text-xs text-gray-400 italic line-clamp-2">{match.notes}</p>
            </div>
          )}

          {/* Date */}
          <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-3">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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

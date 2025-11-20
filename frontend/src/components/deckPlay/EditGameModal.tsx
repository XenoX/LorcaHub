import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deckPlayService } from '../../services/deckPlayService';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { DeckPlayGameResult, type DeckPlayGame } from '../../types/deckPlay.types';

interface EditGameModalProps {
  isOpen: boolean;
  onClose: () => void;
  game: DeckPlayGame;
  sessionId: string;
}

export function EditGameModal({ isOpen, onClose, game, sessionId }: EditGameModalProps) {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [result, setResult] = useState<DeckPlayGameResult>(game.result);
  const [wentFirst, setWentFirst] = useState<boolean | undefined>(game.wentFirst ?? undefined);
  const [notes, setNotes] = useState(game.notes || '');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Reset form when game changes
  useEffect(() => {
    setResult(game.result);
    setWentFirst(game.wentFirst ?? undefined);
    setNotes(game.notes || '');
  }, [game]);

  // Update game mutation
  const updateMutation = useMutation({
    mutationFn: () =>
      deckPlayService.updateGame(game.id, {
        result,
        wentFirst,
        notes: notes.trim() || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deckSession', sessionId] });
      queryClient.invalidateQueries({ queryKey: ['sessionStats', sessionId] });
      queryClient.invalidateQueries({ queryKey: ['deckSessions'] });
      queryClient.invalidateQueries({ queryKey: ['globalStats'] });
      showToast(t.deckPlay.editGame + ' - ' + t.common.success, 'success');
      onClose();
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.common.error, 'error');
    },
  });

  // Delete game mutation
  const deleteMutation = useMutation({
    mutationFn: () => deckPlayService.deleteGame(game.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deckSession', sessionId] });
      queryClient.invalidateQueries({ queryKey: ['sessionStats', sessionId] });
      queryClient.invalidateQueries({ queryKey: ['deckSessions'] });
      queryClient.invalidateQueries({ queryKey: ['globalStats'] });
      showToast(t.deckPlay.deleteGame + ' - ' + t.common.success, 'success');
      onClose();
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.common.error, 'error');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate();
  };

  const handleDelete = () => {
    deleteMutation.mutate();
    setShowDeleteConfirm(false);
  };

  if (!isOpen) return null;

  const isLoading = updateMutation.isPending || deleteMutation.isPending;

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
        <div className="bg-gray-800 rounded-lg shadow-xl max-w-md w-full">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-700">
            <h2 className="text-xl font-bold text-white">
              {t.deckPlay.editGame} - {t.deckPlay.game} {game.gameNumber}
            </h2>
            <button onClick={onClose} className="text-gray-400 hover:text-white transition">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {/* Result */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                {t.deckPlay.matchResult} <span className="text-red-400">*</span>
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setResult(DeckPlayGameResult.WIN)}
                  className={`px-4 py-3 rounded-lg font-medium transition ${
                    result === DeckPlayGameResult.WIN
                      ? 'bg-green-600 text-white'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  {t.deckPlay.win}
                </button>
                <button
                  type="button"
                  onClick={() => setResult(DeckPlayGameResult.LOSS)}
                  className={`px-4 py-3 rounded-lg font-medium transition ${
                    result === DeckPlayGameResult.LOSS
                      ? 'bg-red-600 text-white'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  {t.deckPlay.loss}
                </button>
                <button
                  type="button"
                  onClick={() => setResult(DeckPlayGameResult.DRAW)}
                  className={`px-4 py-3 rounded-lg font-medium transition ${
                    result === DeckPlayGameResult.DRAW
                      ? 'bg-gray-600 text-white'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  {t.deckPlay.draw}
                </button>
              </div>
            </div>

            {/* Went First */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                {t.deckPlay.turnOrder}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setWentFirst(true)}
                  className={`px-4 py-3 rounded-lg font-medium transition ${
                    wentFirst === true
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  {t.deckPlay.wentFirst}
                </button>
                <button
                  type="button"
                  onClick={() => setWentFirst(false)}
                  className={`px-4 py-3 rounded-lg font-medium transition ${
                    wentFirst === false
                      ? 'bg-orange-600 text-white'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  {t.deckPlay.wentSecond}
                </button>
              </div>
            </div>

            {/* Notes */}
            <div>
              <label htmlFor="notes" className="block text-sm font-medium text-gray-300 mb-2">
                {t.deckPlay.notes}
              </label>
              <textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.deckPlay.notesPlaceholder}
                className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none resize-none"
                rows={3}
                maxLength={500}
              />
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition flex items-center gap-2"
                disabled={isLoading}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                {t.common.delete}
              </button>
              <div className="flex-1" />
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition"
                disabled={isLoading}
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? '...' : t.common.confirm}
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        title={t.deckPlay.deleteGame}
        message={t.deckPlay.confirmDeleteGame}
        confirmLabel={t.common.confirm}
        cancelLabel={t.common.cancel}
        variant="danger"
      />
    </>
  );
}

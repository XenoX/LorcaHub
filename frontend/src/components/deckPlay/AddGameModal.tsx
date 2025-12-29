import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deckPlayService } from '../../services/deckPlayService';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import { DeckPlayGameResult } from '../../types/deckPlay.types';

interface AddGameModalProps {
  isOpen: boolean;
  onClose: () => void;
  matchId: string;
  sessionId: string;
  currentGameCount: number;
  format: string;
}

export function AddGameModal({ isOpen, onClose, matchId, sessionId, currentGameCount, format }: AddGameModalProps) {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [result, setResult] = useState<DeckPlayGameResult>(DeckPlayGameResult.WIN);
  const [wentFirst, setWentFirst] = useState<boolean | undefined>(undefined);
  const [notes, setNotes] = useState('');

  // Create game mutation
  const createMutation = useMutation({
    mutationFn: () =>
      deckPlayService.createGame(matchId, {
        result,
        wentFirst,
        notes: notes.trim() || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deckSession', sessionId] });
      queryClient.invalidateQueries({ queryKey: ['sessionStats', sessionId] });
      queryClient.invalidateQueries({ queryKey: ['deckSessions'] });
      queryClient.invalidateQueries({ queryKey: ['globalStats'] });
      showToast(t.deckPlay.addGame + ' - ' + t.common.success, 'success');
      // Reset form
      setResult(DeckPlayGameResult.WIN);
      setWentFirst(undefined);
      setNotes('');
      onClose();
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.common.error, 'error');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate();
  };

  if (!isOpen) return null;

  const isLoading = createMutation.isPending;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-gray-800 rounded-lg shadow-xl max-w-md w-full"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <h2 className="text-xl font-bold text-white">
            {t.deckPlay.addGame} - {t.deckPlay.game} {currentGameCount + 1}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Match Info */}
          <div className="bg-gray-700 rounded-lg p-3 text-sm text-gray-300">
            <span className="font-medium">{format}</span> - {t.deckPlay.game} {currentGameCount + 1}
          </div>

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
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition"
              disabled={isLoading}
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? '...' : t.common.confirm}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

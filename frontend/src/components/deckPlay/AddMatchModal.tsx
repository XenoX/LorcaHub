import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deckPlayService } from '../../services/deckPlayService';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import { ColorIcon } from '../cards/ColorIcon';
import { LORCANA_COLORS } from '../../types/card.types';
import { DECK_ARCHETYPES } from '../../types/deck.types';
import { DeckPlayMatchResult, MatchFormat, type DeckPlayMatch } from '../../types/deckPlay.types';

interface AddMatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessionId: string;
  match?: DeckPlayMatch | null;
}

export function AddMatchModal({ isOpen, onClose, sessionId, match }: AddMatchModalProps) {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [opponentName, setOpponentName] = useState('');
  const [opponentColors, setOpponentColors] = useState<string[]>([]);
  const [opponentArchetypes, setOpponentArchetypes] = useState<string[]>([]);
  const [result, setResult] = useState<DeckPlayMatchResult>(DeckPlayMatchResult.WIN);
  const [format, setFormat] = useState<MatchFormat>(MatchFormat.BO1);
  const [score, setScore] = useState('');
  const [notes, setNotes] = useState('');

  // Initialize form with match data when editing
  useEffect(() => {
    if (match) {
      setOpponentName(match.opponentName || '');
      setOpponentColors(match.opponentColors);
      setOpponentArchetypes(match.opponentArchetypes);
      setResult(match.result);
      setFormat(match.format);
      setScore(match.score || '');
      setNotes(match.notes || '');
    } else {
      setOpponentName('');
      setOpponentColors([]);
      setOpponentArchetypes([]);
      setResult(DeckPlayMatchResult.WIN);
      setFormat(MatchFormat.BO1);
      setScore('');
      setNotes('');
    }
  }, [match, isOpen]);

  // Create match mutation
  const createMutation = useMutation({
    mutationFn: () =>
      deckPlayService.createMatch(sessionId, {
        opponentName: opponentName.trim() || undefined,
        opponentColors,
        opponentArchetypes,
        result,
        format,
        score: score.trim() || undefined,
        notes: notes.trim() || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deckSession', sessionId] });
      queryClient.invalidateQueries({ queryKey: ['sessionStats', sessionId] });
      queryClient.invalidateQueries({ queryKey: ['deckSessions'] });
      queryClient.invalidateQueries({ queryKey: ['globalStats'] });
      showToast(t.deckPlay.addMatch + ' - ' + t.common.success, 'success');
      onClose();
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.common.error, 'error');
    },
  });

  // Update match mutation
  const updateMutation = useMutation({
    mutationFn: () =>
      deckPlayService.updateMatch(match!.id, {
        opponentName: opponentName.trim() || undefined,
        opponentColors,
        opponentArchetypes,
        result,
        format,
        score: score.trim() || undefined,
        notes: notes.trim() || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deckSession', sessionId] });
      queryClient.invalidateQueries({ queryKey: ['sessionStats', sessionId] });
      queryClient.invalidateQueries({ queryKey: ['deckSessions'] });
      queryClient.invalidateQueries({ queryKey: ['globalStats'] });
      showToast(t.deckPlay.editMatch + ' - ' + t.common.success, 'success');
      onClose();
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.common.error, 'error');
    },
  });

  const toggleColor = (color: string) => {
    setOpponentColors((prev) =>
      prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color]
    );
  };

  const toggleArchetype = (archetype: string) => {
    setOpponentArchetypes((prev) =>
      prev.includes(archetype) ? prev.filter((a) => a !== archetype) : [...prev, archetype]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (opponentColors.length === 0) {
      showToast(t.deckPlay.opponentColors + ' - ' + t.common.required, 'error');
      return;
    }

    if (match) {
      updateMutation.mutate();
    } else {
      createMutation.mutate();
    }
  };

  if (!isOpen) return null;

  const isLoading = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4 overflow-y-auto">
      <div className="bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full my-8">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <h2 className="text-xl font-bold text-white">
            {match ? t.deckPlay.editMatch : t.deckPlay.addMatch}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Opponent Name */}
          <div>
            <label htmlFor="opponentName" className="block text-sm font-medium text-gray-300 mb-2">
              {t.deckPlay.opponentName}
            </label>
            <input
              type="text"
              id="opponentName"
              value={opponentName}
              onChange={(e) => setOpponentName(e.target.value)}
              className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none"
              maxLength={100}
            />
          </div>

          {/* Opponent Colors */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              {t.deckPlay.opponentColors} <span className="text-red-400">*</span>
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {LORCANA_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => toggleColor(color)}
                  className={`flex items-center justify-center p-3 rounded-lg transition ${
                    opponentColors.includes(color)
                      ? 'bg-purple-600 ring-2 ring-purple-400'
                      : 'bg-gray-700 hover:bg-gray-600'
                  }`}
                >
                  <ColorIcon color={color} size="lg" />
                </button>
              ))}
            </div>
          </div>

          {/* Opponent Archetypes */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              {t.deckPlay.opponentArchetypes}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {DECK_ARCHETYPES.map((archetype) => (
                <button
                  key={archetype}
                  type="button"
                  onClick={() => toggleArchetype(archetype)}
                  className={`px-3 py-2 rounded-lg text-sm transition ${
                    opponentArchetypes.includes(archetype)
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  {archetype}
                </button>
              ))}
            </div>
          </div>

          {/* Result and Format */}
          <div className="grid grid-cols-2 gap-4">
            {/* Result */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                {t.deckPlay.matchResult} <span className="text-red-400">*</span>
              </label>
              <select
                value={result}
                onChange={(e) => setResult(e.target.value as DeckPlayMatchResult)}
                className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none"
              >
                <option value={DeckPlayMatchResult.WIN}>{t.deckPlay.win}</option>
                <option value={DeckPlayMatchResult.LOSS}>{t.deckPlay.loss}</option>
                <option value={DeckPlayMatchResult.DRAW}>{t.deckPlay.draw}</option>
              </select>
            </div>

            {/* Format */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                {t.deckPlay.matchFormat} <span className="text-red-400">*</span>
              </label>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as MatchFormat)}
                className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none"
              >
                <option value={MatchFormat.BO1}>BO1</option>
                <option value={MatchFormat.BO3}>BO3</option>
                <option value={MatchFormat.BO5}>BO5</option>
              </select>
            </div>
          </div>

          {/* Score */}
          <div>
            <label htmlFor="score" className="block text-sm font-medium text-gray-300 mb-2">
              {t.deckPlay.score}
            </label>
            <input
              type="text"
              id="score"
              value={score}
              onChange={(e) => setScore(e.target.value)}
              placeholder={t.deckPlay.scorePlaceholder}
              className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none"
              maxLength={20}
            />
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
              disabled={opponentColors.length === 0 || isLoading}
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

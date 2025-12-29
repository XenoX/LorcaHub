import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deckPlayService } from '../../services/deckPlayService';
import { useLanguage } from '../../i18n/LanguageContext';
import { useToast } from '../../contexts/ToastContext';
import { ColorIcon } from '../cards/ColorIcon';
import { LORCANA_COLORS } from '../../types/card.types';
import { DECK_ARCHETYPES } from '../../types/deck.types';
import { DeckPlayGameResult, MatchFormat, type DeckPlayMatch } from '../../types/deckPlay.types';

interface GameInput {
  result: DeckPlayGameResult;
  wentFirst: boolean | undefined;
  notes: string;
}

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
  const [format, setFormat] = useState<MatchFormat>(MatchFormat.BO1);
  const [games, setGames] = useState<GameInput[]>([{ result: DeckPlayGameResult.WIN, wentFirst: undefined, notes: '' }]);

  // Get max games for format
  const getMaxGames = (fmt: MatchFormat) => {
    switch (fmt) {
      case MatchFormat.BO1: return 1;
      case MatchFormat.BO3: return 3;
      case MatchFormat.BO5: return 5;
      default: return 1;
    }
  };

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }
  }, [isOpen]);

  // Initialize form with match data when editing
  useEffect(() => {
    if (match) {
      setOpponentName(match.opponentName || '');
      setOpponentColors(match.opponentColors);
      setOpponentArchetypes(match.opponentArchetypes);
      setFormat(match.format);
      // Convert existing games to input format
      if (match.games && match.games.length > 0) {
        setGames(match.games.map(g => ({
          result: g.result,
          wentFirst: g.wentFirst ?? undefined,
          notes: g.notes || '',
        })));
      } else {
        setGames([{ result: DeckPlayGameResult.WIN, wentFirst: undefined, notes: '' }]);
      }
    } else {
      setOpponentName('');
      setOpponentColors([]);
      setOpponentArchetypes([]);
      setFormat(MatchFormat.BO1);
      setGames([{ result: DeckPlayGameResult.WIN, wentFirst: undefined, notes: '' }]);
    }
  }, [match, isOpen]);

  // Adjust games array when format changes
  useEffect(() => {
    const maxGames = getMaxGames(format);
    if (games.length > maxGames) {
      setGames(games.slice(0, maxGames));
    }
  }, [format]);

  // Create match mutation
  const createMutation = useMutation({
    mutationFn: () =>
      deckPlayService.createMatch(sessionId, {
        opponentName: opponentName.trim() || undefined,
        opponentColors,
        opponentArchetypes,
        format,
        games: games.map(g => ({
          result: g.result,
          wentFirst: g.wentFirst,
          notes: g.notes.trim() || undefined,
        })),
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

  // Update match mutation (only updates match info, not games)
  const updateMutation = useMutation({
    mutationFn: () =>
      deckPlayService.updateMatch(match!.id, {
        opponentName: opponentName.trim() || undefined,
        opponentColors,
        opponentArchetypes,
        format,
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

  const addGame = () => {
    const maxGames = getMaxGames(format);
    if (games.length < maxGames) {
      setGames([...games, { result: DeckPlayGameResult.WIN, wentFirst: undefined, notes: '' }]);
    }
  };

  const removeGame = (index: number) => {
    if (games.length > 1) {
      setGames(games.filter((_, i) => i !== index));
    }
  };

  const updateGame = (index: number, field: keyof GameInput, value: any) => {
    setGames(games.map((g, i) => i === index ? { ...g, [field]: value } : g));
  };

  const handleSubmit = (e?: React.FormEvent | React.MouseEvent) => {
    e?.preventDefault();
    if (opponentColors.length === 0) {
      showToast(t.deckPlay.opponentColors + ' - ' + t.common.required, 'error');
      return;
    }

    if (games.length === 0) {
      showToast(t.deckPlay.games + ' - ' + t.common.required, 'error');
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
  const maxGames = getMaxGames(format);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-gray-800 sm:rounded-lg shadow-xl max-w-2xl w-full h-full sm:h-auto sm:max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-700 flex-shrink-0">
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
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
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

          {/* Format */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              {t.deckPlay.matchFormat} <span className="text-red-400">*</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[MatchFormat.BO1, MatchFormat.BO3, MatchFormat.BO5].map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setFormat(fmt)}
                  className={`px-4 py-3 rounded-lg font-medium transition ${
                    format === fmt
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          {/* Games */}
          {!match && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-300">
                  {t.deckPlay.games} <span className="text-red-400">*</span>
                </label>
                {games.length < maxGames && (
                  <button
                    type="button"
                    onClick={addGame}
                    className="text-sm text-purple-400 hover:text-purple-300 transition"
                  >
                    + {t.deckPlay.addGame}
                  </button>
                )}
              </div>
              <div className="space-y-3">
                {games.map((game, index) => (
                  <div key={index} className="bg-gray-700 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-sm font-medium text-gray-300">
                        {t.deckPlay.game} {index + 1}
                      </span>
                      {games.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeGame(index)}
                          className="ml-auto text-red-400 hover:text-red-300 transition"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      )}
                    </div>
                    <div className="space-y-2">
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => updateGame(index, 'result', DeckPlayGameResult.WIN)}
                          className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                            game.result === DeckPlayGameResult.WIN
                              ? 'bg-green-600 text-white'
                              : 'bg-gray-600 text-gray-300 hover:bg-gray-500'
                          }`}
                        >
                          {t.deckPlay.win}
                        </button>
                        <button
                          type="button"
                          onClick={() => updateGame(index, 'result', DeckPlayGameResult.LOSS)}
                          className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                            game.result === DeckPlayGameResult.LOSS
                              ? 'bg-red-600 text-white'
                              : 'bg-gray-600 text-gray-300 hover:bg-gray-500'
                          }`}
                        >
                          {t.deckPlay.loss}
                        </button>
                        <button
                          type="button"
                          onClick={() => updateGame(index, 'result', DeckPlayGameResult.DRAW)}
                          className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                            game.result === DeckPlayGameResult.DRAW
                              ? 'bg-gray-500 text-white'
                              : 'bg-gray-600 text-gray-300 hover:bg-gray-500'
                          }`}
                        >
                          {t.deckPlay.draw}
                        </button>
                      </div>
                      {/* Went First Selector */}
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => updateGame(index, 'wentFirst', true)}
                          className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                            game.wentFirst === true
                              ? 'bg-blue-600 text-white'
                              : 'bg-gray-600 text-gray-300 hover:bg-gray-500'
                          }`}
                        >
                          {t.deckPlay.wentFirst}
                        </button>
                        <button
                          type="button"
                          onClick={() => updateGame(index, 'wentFirst', false)}
                          className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                            game.wentFirst === false
                              ? 'bg-orange-600 text-white'
                              : 'bg-gray-600 text-gray-300 hover:bg-gray-500'
                          }`}
                        >
                          {t.deckPlay.wentSecond}
                        </button>
                      </div>
                      <input
                        type="text"
                        value={game.notes}
                        onChange={(e) => updateGame(index, 'notes', e.target.value)}
                        placeholder={t.deckPlay.notes}
                        className="w-full px-3 py-2 bg-gray-600 text-white rounded-lg border border-gray-500 focus:border-purple-500 focus:outline-none text-sm"
                        maxLength={200}
                      />
                    </div>
                  </div>
                ))}
              </div>
              {format !== MatchFormat.BO1 && (
                <p className="text-xs text-gray-400 mt-2">
                  {t.deckPlay.maxGames}: {maxGames}
                </p>
              )}
            </div>
          )}

          {/* Info when editing */}
          {match && (
            <div className="bg-gray-700 rounded-lg p-3 text-sm text-gray-400">
              {t.deckPlay.editMatchInfo}
            </div>
          )}

        </form>

        {/* Actions - Fixed at bottom */}
        <div className="flex gap-3 p-4 sm:p-6 border-t border-gray-700 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition"
            disabled={isLoading}
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={opponentColors.length === 0 || games.length === 0 || isLoading}
            className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? '...' : t.common.confirm}
          </button>
        </div>
      </div>
    </div>
  );
}

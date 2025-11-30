import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Clock, Plus } from 'lucide-react';
import { tournamentService } from '../../services/tournamentService';
import { useToast } from '../../contexts/ToastContext';
import { useTranslation } from '../../i18n/LanguageContext';
import type { TournamentMatch, Tournament } from '../../types/tournament.types';

interface TimeExtensionModalProps {
  match: TournamentMatch;
  tournament: Tournament;
  onClose: () => void;
}

const PRESET_MINUTES = [5, 10, 15, 20, 30];

export function TimeExtensionModal({ match, tournament, onClose }: TimeExtensionModalProps) {
  const t = useTranslation();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [selectedMinutes, setSelectedMinutes] = useState<number | null>(null);
  const [customMinutes, setCustomMinutes] = useState('');

  const addTimeExtensionMutation = useMutation({
    mutationFn: (minutes: number) => tournamentService.addTimeExtension(tournament.id, match.id, minutes),
    onSuccess: (data) => {
      showToast(
        (t.tournaments.matches.timeExtensionGranted || 'Time extension of {minutes} minutes granted')
          .replace('{minutes}', data.totalExtensionMinutes.toString()),
        'success'
      );
      queryClient.invalidateQueries({ queryKey: ['rounds', tournament.id] });
      onClose();
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.tournaments.matches.timeExtensionError || 'Failed to add time extension', 'error');
    },
  });

  const handleSubmit = () => {
    const minutes = selectedMinutes || parseInt(customMinutes, 10);
    if (!minutes || minutes <= 0 || minutes > 60) {
      showToast(t.tournaments.matches.invalidTimeExtension || 'Please select a valid time extension (1-60 minutes)', 'error');
      return;
    }
    addTimeExtensionMutation.mutate(minutes);
  };

  const getPlayerNames = () => {
    const player1Name = match.player1?.username || match.player1?.discordUsername || 'Player 1';
    const player2Name = match.player2?.username || match.player2?.discordUsername || 'Player 2';
    return `${player1Name} vs ${player2Name}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-gray-800 rounded-xl shadow-xl w-full max-w-md border border-gray-700">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-900/30 rounded-lg">
              <Clock size={20} className="text-purple-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">
                {t.tournaments.matches.addTimeExtension || 'Add Time Extension'}
              </h2>
              <p className="text-sm text-gray-400">{getPlayerNames()}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {/* Current extension info */}
          {match.timeExtensionMinutes && match.timeExtensionMinutes > 0 && (
            <div className="p-3 bg-purple-900/20 border border-purple-700 rounded-lg">
              <p className="text-purple-300 text-sm">
                {t.tournaments.matches.currentExtension || 'Current extension'}: <span className="font-semibold">+{match.timeExtensionMinutes} min</span>
              </p>
            </div>
          )}

          {/* Preset options */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              {t.tournaments.matches.selectTimeExtension || 'Select time to add'}
            </label>
            <div className="grid grid-cols-5 gap-2">
              {PRESET_MINUTES.map((minutes) => (
                <button
                  key={minutes}
                  onClick={() => {
                    setSelectedMinutes(minutes);
                    setCustomMinutes('');
                  }}
                  className={`py-2 px-3 rounded-lg text-sm font-medium transition-colors ${
                    selectedMinutes === minutes
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  +{minutes}
                </button>
              ))}
            </div>
          </div>

          {/* Custom option */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              {t.tournaments.matches.customTimeExtension || 'Or enter custom minutes (1-60)'}
            </label>
            <input
              type="number"
              min="1"
              max="60"
              value={customMinutes}
              onChange={(e) => {
                setCustomMinutes(e.target.value);
                setSelectedMinutes(null);
              }}
              placeholder="Ex: 12"
              className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-purple-500"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-4 border-t border-gray-700">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-300 hover:text-white transition-colors"
          >
            {t.tournaments.matches.cancel || 'Cancel'}
          </button>
          <button
            onClick={handleSubmit}
            disabled={addTimeExtensionMutation.isPending || (!selectedMinutes && !customMinutes)}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <Plus size={16} />
            {addTimeExtensionMutation.isPending
              ? (t.tournaments.matches.adding || 'Adding...')
              : (t.tournaments.matches.addTime || 'Add Time')
            }
          </button>
        </div>
      </div>
    </div>
  );
}

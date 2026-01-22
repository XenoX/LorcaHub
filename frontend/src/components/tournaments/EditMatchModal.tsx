import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { tournamentService } from '../../services/tournamentService';
import { useToast } from '../../contexts/ToastContext';
import { useTranslation } from '../../i18n/LanguageContext';
import { Avatar } from '../common/Avatar';
import type { TournamentMatch, Tournament, TournamentParticipant } from '../../types/tournament.types';
import { ParticipantRole, ParticipantStatus } from '../../types/tournament.types';

interface EditMatchModalProps {
  match: TournamentMatch;
  tournament: Tournament;
  matches: TournamentMatch[]; // All matches in this round
  onClose: () => void;
  onSuccess: () => void;
}

export function EditMatchModal({ match, tournament, matches, onClose, onSuccess }: EditMatchModalProps) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const t = useTranslation();
  const [player1Id, setPlayer1Id] = useState<string>(match.player1Id || '');
  const [player2Id, setPlayer2Id] = useState<string>(match.player2Id || '');
  const [tableNumber, setTableNumber] = useState<number>(match.tableNumber || 0);

  // Get approved players
  const approvedPlayers = tournament.participants?.filter(
    p => p.role === ParticipantRole.PLAYER &&
         p.status === ParticipantStatus.APPROVED
  ) || [];

  // Get set of players already in this round (excluding the current match being edited)
  const playersInRound = new Set<string>();
  matches.forEach(m => {
    if (m.id !== match.id) { // Don't count players from the match being edited
      if (m.player1Id) playersInRound.add(m.player1Id);
      if (m.player2Id) playersInRound.add(m.player2Id);
    }
  });

  // Check if a player is missing from the round (uses participantId now)
  const isPlayerMissing = (participantId: string) => {
    return !playersInRound.has(participantId);
  };

  const editMutation = useMutation({
    mutationFn: () =>
      tournamentService.editMatch(tournament.id, match.id, {
        player1Id: player1Id || undefined,
        player2Id: player2Id ? player2Id : null, // Send null for BYE, not undefined
        tableNumber: tableNumber || undefined,
      }),
    onSuccess: () => {
      showToast(t.tournaments.matches.editSuccess, 'success');
      queryClient.invalidateQueries({ queryKey: ['tournament', tournament.id] });
      queryClient.invalidateQueries({ queryKey: ['matches', tournament.id] });
      onSuccess();
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.tournaments.matches.editError, 'error');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!player1Id) {
      showToast(t.tournaments.matches.selectPlayer1, 'error');
      return;
    }

    // Only check for same players if player2 is selected (not a BYE)
    if (player2Id && player1Id === player2Id) {
      showToast(t.tournaments.matches.playersMustBeDifferent, 'error');
      return;
    }

    editMutation.mutate();
  };

  const getPlayerDisplay = (participant: TournamentParticipant, showMissingTag: boolean = false) => {
    const name = participant.isManual
      ? (participant.pseudo || t.tournaments.matches.player)
      : (participant.user?.username || participant.user?.discordUsername || t.tournaments.matches.player);
    // Use participant.id for checking (participantId in matches)
    if (showMissingTag && isPlayerMissing(participant.id)) {
      return `${name} ⚠️ Manquant`;
    }
    return name;
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <div className="bg-gray-900 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-800">
          <div>
            <h2 className="text-2xl font-bold text-white">{t.tournaments.matches.editMatch}</h2>
            <p className="text-gray-400 mt-1">
              {t.tournaments.matches.table} {match.tableNumber || '-'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Warning */}
          <div className="bg-amber-900/20 border border-amber-700 rounded-lg p-4">
            <p className="text-amber-300 text-sm">
              <strong>{t.tournaments.matches.warning}:</strong> {t.tournaments.matches.editWarning}
            </p>
          </div>

          {/* Table Number */}
          <div className="space-y-2">
            <label htmlFor="tableNumber" className="block text-sm font-medium text-gray-300">
              {t.tournaments.matches.tableNumber}
            </label>
            <input
              type="number"
              id="tableNumber"
              value={tableNumber}
              onChange={(e) => setTableNumber(parseInt(e.target.value, 10))}
              min="0"
              className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Player 1 */}
          <div className="space-y-2">
            <label htmlFor="player1" className="block text-sm font-medium text-gray-300">
              {t.tournaments.matches.player1} *
            </label>
            <select
              id="player1"
              value={player1Id}
              onChange={(e) => setPlayer1Id(e.target.value)}
              className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-indigo-500"
              required
            >
              <option value="">{t.tournaments.matches.selectPlayer}</option>
              {approvedPlayers.map((participant) => (
                <option key={participant.id} value={participant.id}>
                  {getPlayerDisplay(participant, true)}
                </option>
              ))}
            </select>
            {player1Id && approvedPlayers.find(p => p.id === player1Id) && (
              <div className="flex items-center gap-2 p-3 bg-gray-800 rounded-lg">
                <Avatar
                  src={approvedPlayers.find(p => p.id === player1Id)?.user?.avatar || null}
                  alt={getPlayerDisplay(approvedPlayers.find(p => p.id === player1Id)!)}
                  size="sm"
                />
                <span className="text-white">
                  {getPlayerDisplay(approvedPlayers.find(p => p.id === player1Id)!)}
                </span>
              </div>
            )}
          </div>

          {/* Player 2 */}
          <div className="space-y-2">
            <label htmlFor="player2" className="block text-sm font-medium text-gray-300">
              {t.tournaments.matches.player2}
            </label>
            <select
              id="player2"
              value={player2Id}
              onChange={(e) => setPlayer2Id(e.target.value)}
              className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-indigo-500"
            >
              <option value="">{t.tournaments.matches.byeOption}</option>
              {approvedPlayers
                .filter(p => p.id !== player1Id)
                .map((participant) => (
                  <option key={participant.id} value={participant.id}>
                    {getPlayerDisplay(participant, true)}
                  </option>
                ))}
            </select>
            {player2Id && approvedPlayers.find(p => p.id === player2Id) && (
              <div className="flex items-center gap-2 p-3 bg-gray-800 rounded-lg">
                <Avatar
                  src={approvedPlayers.find(p => p.id === player2Id)?.user?.avatar || null}
                  alt={getPlayerDisplay(approvedPlayers.find(p => p.id === player2Id)!)}
                  size="sm"
                />
                <span className="text-white">
                  {getPlayerDisplay(approvedPlayers.find(p => p.id === player2Id)!)}
                </span>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t border-gray-800">
            <button
              type="button"
              onClick={onClose}
              disabled={editMutation.isPending}
              className="flex-1 px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              disabled={editMutation.isPending}
              className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {editMutation.isPending ? t.tournaments.matches.editing : t.tournaments.matches.edit}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

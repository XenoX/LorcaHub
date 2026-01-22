import { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { X, AlertTriangle, CheckCircle, MessageSquare } from 'lucide-react';
import { Avatar } from '../common/Avatar';
import { tournamentService } from '../../services/tournamentService';
import { useToast } from '../../contexts/ToastContext';
import { useTranslation } from '../../i18n/LanguageContext';
import { ConfirmDialog } from '../common/ConfirmDialog';
import type { TournamentMatch, Tournament } from '../../types/tournament.types';

interface MatchIncidentModalProps {
  isOpen: boolean;
  onClose: () => void;
  match: TournamentMatch;
  tournament: Tournament;
  currentParticipantId?: string; // participantId of the current user in this tournament
  currentUserRole?: string;
  canManage: boolean;
}

export function MatchIncidentModal({
  isOpen,
  onClose,
  match,
  tournament,
  currentParticipantId,
  canManage,
}: MatchIncidentModalProps) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const t = useTranslation();
  const [message, setMessage] = useState('');
  const [showResolveDialog, setShowResolveDialog] = useState(false);

  // player1Id and player2Id are participantIds, so compare with currentParticipantId
  const isPlayerInMatch = currentParticipantId && (match.player1Id === currentParticipantId || match.player2Id === currentParticipantId);

  // Fetch incidents for this match (only for admins/judges)
  // WebSocket handles real-time updates via useTournamentSocket
  const { data: incidents = [], isLoading, refetch } = useQuery({
    queryKey: ['match-incidents', match.id],
    queryFn: () => tournamentService.getMatchIncidents(tournament.id, match.id),
    enabled: isOpen && canManage,
  });

  // Fetch incidents immediately when modal opens
  useEffect(() => {
    if (isOpen && canManage) {
      refetch();
    }
  }, [isOpen, canManage, refetch]);

  // Create incident mutation
  const createIncidentMutation = useMutation({
    mutationFn: (data: { message: string }) =>
      tournamentService.createMatchIncident(tournament.id, match.id, data),
    onSuccess: () => {
      showToast(t.tournaments.incidents.createSuccess, 'success');
      setMessage('');
      queryClient.invalidateQueries({ queryKey: ['match-incidents', match.id] });
      queryClient.invalidateQueries({ queryKey: ['matches', tournament.id] });
      queryClient.invalidateQueries({ queryKey: ['tournaments', tournament.id, 'incidents'] });
      queryClient.invalidateQueries({ queryKey: ['tournaments', tournament.id, 'my-incidents'] });
      onClose();
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.tournaments.incidents.createError, 'error');
    },
  });

  // Resolve incidents mutation
  const resolveIncidentsMutation = useMutation({
    mutationFn: () => tournamentService.resolveMatchIncidents(tournament.id, match.id),
    onSuccess: () => {
      showToast(t.tournaments.incidents.resolveSuccess, 'success');
      queryClient.invalidateQueries({ queryKey: ['match-incidents', match.id] });
      queryClient.invalidateQueries({ queryKey: ['matches', tournament.id] });
      queryClient.invalidateQueries({ queryKey: ['tournaments', tournament.id, 'incidents'] });
      queryClient.invalidateQueries({ queryKey: ['tournaments', tournament.id, 'my-incidents'] });
      onClose();
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.tournaments.incidents.resolveError, 'error');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    createIncidentMutation.mutate({ message: message.trim() });
  };

  const handleResolve = () => {
    resolveIncidentsMutation.mutate();
    setShowResolveDialog(false);
  };

  if (!isOpen) return null;

  const unresolvedIncidents = incidents.filter(i => !i.resolved);
  const hasUnresolvedIncidents = unresolvedIncidents.length > 0;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div
        className="bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-gray-700"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <div className="flex items-center gap-3">
            <AlertTriangle className="text-orange-400" size={24} />
            <h2 className="text-xl font-bold text-white">
              {canManage ? t.tournaments.incidents.matchIncidents : t.tournaments.incidents.callJudge}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Match Info */}
          <div className="mb-6 p-4 bg-gray-700/50 rounded-lg">
            <p className="text-sm text-gray-400 mb-3">{t.tournaments.incidents.match}</p>
            <div className="flex items-center justify-center gap-4">
              <div className="flex items-center gap-2">
                <Avatar
                  src={match.player1?.avatar}
                  alt={match.player1?.username || match.player1?.discordUsername || ''}
                  size="md"
                />
                <span className="text-white font-medium">
                  {match.player1?.username || match.player1?.discordUsername || t.tournaments.incidents.player1}
                </span>
              </div>
              <span className="text-gray-400 text-sm font-bold">{t.tournaments.detail.vs}</span>
              <div className="flex items-center gap-2">
                <span className="text-white font-medium">
                  {match.player2?.username || match.player2?.discordUsername || t.tournaments.incidents.player2}
                </span>
                <Avatar
                  src={match.player2?.avatar}
                  alt={match.player2?.username || match.player2?.discordUsername || ''}
                  size="md"
                />
              </div>
            </div>
            {match.tableNumber && (
              <p className="text-sm text-gray-400 mt-3 text-center">{t.tournaments.matches.table} {match.tableNumber}</p>
            )}
          </div>

          {/* Player view: Report form (always show for players in the match) */}
          {isPlayerInMatch && (
            <form onSubmit={handleSubmit} className="space-y-4 mb-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  {t.tournaments.incidents.describeIssue}
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t.tournaments.incidents.placeholder}
                  className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-indigo-500 resize-none"
                  rows={5}
                  maxLength={500}
                  required
                />
                <p className="text-xs text-gray-400 mt-1">
                  {t.tournaments.incidents.characterCount.replace('{current}', message.length.toString()).replace('{max}', '500')}
                </p>
              </div>

              <div className="p-4 bg-blue-900/20 border border-blue-700 rounded-lg">
                <p className="text-sm text-blue-300">
                  <strong>{t.tournaments.incidents.noteLabel}:</strong> {t.tournaments.incidents.noteText}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={createIncidentMutation.isPending || !message.trim()}
                  className="flex-1 px-6 py-3 bg-orange-600 text-white font-medium rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {createIncidentMutation.isPending ? t.tournaments.incidents.sending : t.tournaments.incidents.reportIncident}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-3 bg-gray-700 text-white font-medium rounded-lg hover:bg-gray-600 transition-colors"
                >
                  {t.common.cancel}
                </button>
              </div>
            </form>
          )}

          {/* Admin/Judge view: List of incidents */}
          {canManage && (
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white">
                  {t.tournaments.incidents.reportedIncidents.replace('{count}', unresolvedIncidents.length.toString())}
                </h3>
                {hasUnresolvedIncidents && (
                  <button
                    onClick={() => setShowResolveDialog(true)}
                    disabled={resolveIncidentsMutation.isPending}
                    className="px-4 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    <CheckCircle size={16} />
                    {t.tournaments.incidents.resolveAll}
                  </button>
                )}
              </div>

              {isLoading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500 mx-auto"></div>
                </div>
              ) : unresolvedIncidents.length === 0 ? (
                <div className="text-center py-8 text-gray-400">
                  <MessageSquare size={48} className="mx-auto mb-2 opacity-50" />
                  <p>{t.tournaments.incidents.noUnresolvedIncidents}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {unresolvedIncidents.map(incident => (
                    <div
                      key={incident.id}
                      className="p-4 bg-orange-900/20 border border-orange-700 rounded-lg"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <AlertTriangle size={16} className="text-orange-400 mt-0.5" />
                          <span className="font-medium text-white">
                            {incident.reportedBy.username || incident.reportedBy.discordUsername}
                          </span>
                        </div>
                        <span className="text-xs text-gray-400">
                          {new Date(incident.createdAt).toLocaleString('fr-FR')}
                        </span>
                      </div>
                      <p className="text-gray-300 whitespace-pre-wrap">{incident.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {!isPlayerInMatch && (
            <div className="text-center py-8 text-gray-400">
              <AlertTriangle size={48} className="mx-auto mb-2 opacity-50" />
              <p>{t.tournaments.incidents.mustBePlayer}</p>
            </div>
          )}
        </div>
      </div>

      {/* Confirm Dialog for resolving incidents */}
      <ConfirmDialog
        isOpen={showResolveDialog}
        onClose={() => setShowResolveDialog(false)}
        onConfirm={handleResolve}
        title={t.tournaments.incidents.resolveTitle}
        message={t.tournaments.incidents.resolveMessage}
        confirmLabel={t.tournaments.incidents.resolveConfirm}
        cancelLabel={t.common.cancel}
        variant="warning"
      />
    </div>
  );
}

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { X, AlertTriangle, CheckCircle, MessageSquare } from 'lucide-react';
import { tournamentService } from '../../services/tournamentService';
import { useToast } from '../../contexts/ToastContext';
import { ConfirmDialog } from '../common/ConfirmDialog';
import type { TournamentMatch, Tournament } from '../../types/tournament.types';

interface MatchIncidentModalProps {
  isOpen: boolean;
  onClose: () => void;
  match: TournamentMatch;
  tournament: Tournament;
  currentUserId: string | undefined;
  currentUserRole?: string;
  canManage: boolean;
}

export function MatchIncidentModal({
  isOpen,
  onClose,
  match,
  tournament,
  currentUserId,
  canManage,
}: MatchIncidentModalProps) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [message, setMessage] = useState('');
  const [showResolveDialog, setShowResolveDialog] = useState(false);

  const isPlayerInMatch = match.player1Id === currentUserId || match.player2Id === currentUserId;

  // Fetch incidents for this match (only for admins/judges)
  const { data: incidents = [], isLoading } = useQuery({
    queryKey: ['match-incidents', match.id],
    queryFn: () => tournamentService.getMatchIncidents(tournament.id, match.id),
    enabled: isOpen && canManage,
  });

  // Create incident mutation
  const createIncidentMutation = useMutation({
    mutationFn: (data: { message: string }) =>
      tournamentService.createMatchIncident(tournament.id, match.id, data),
    onSuccess: () => {
      showToast('Incident signalé avec succès. Un arbitre sera informé.', 'success');
      setMessage('');
      queryClient.invalidateQueries({ queryKey: ['match-incidents', match.id] });
      queryClient.invalidateQueries({ queryKey: ['matches', tournament.id] });
      queryClient.invalidateQueries({ queryKey: ['tournaments', tournament.id, 'incidents'] });
      queryClient.invalidateQueries({ queryKey: ['tournaments', tournament.id, 'my-incidents'] });
      onClose();
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || 'Erreur lors du signalement', 'error');
    },
  });

  // Resolve incidents mutation
  const resolveIncidentsMutation = useMutation({
    mutationFn: () => tournamentService.resolveMatchIncidents(tournament.id, match.id),
    onSuccess: () => {
      showToast('Incident(s) résolu(s) avec succès', 'success');
      queryClient.invalidateQueries({ queryKey: ['match-incidents', match.id] });
      queryClient.invalidateQueries({ queryKey: ['matches', tournament.id] });
      queryClient.invalidateQueries({ queryKey: ['tournaments', tournament.id, 'incidents'] });
      queryClient.invalidateQueries({ queryKey: ['tournaments', tournament.id, 'my-incidents'] });
      onClose();
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || 'Erreur lors de la résolution', 'error');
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
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-700">
          <div className="flex items-center gap-3">
            <AlertTriangle className="text-orange-400" size={24} />
            <h2 className="text-xl font-bold text-white">
              {canManage ? 'Incidents du match' : 'Appeler un arbitre'}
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
            <p className="text-sm text-gray-400 mb-2">Match</p>
            <div className="flex items-center justify-between">
              <span className="text-white font-medium">
                {match.player1?.username || match.player1?.discordUsername || 'Joueur 1'}
              </span>
              <span className="text-gray-400 mx-4">vs</span>
              <span className="text-white font-medium">
                {match.player2?.username || match.player2?.discordUsername || 'Joueur 2'}
              </span>
            </div>
            {match.tableNumber && (
              <p className="text-sm text-gray-400 mt-2">Table {match.tableNumber}</p>
            )}
          </div>

          {/* Admin/Judge view: List of incidents */}
          {canManage && (
            <div className="mb-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-white">
                  Incidents signalés ({unresolvedIncidents.length})
                </h3>
                {hasUnresolvedIncidents && (
                  <button
                    onClick={() => setShowResolveDialog(true)}
                    disabled={resolveIncidentsMutation.isPending}
                    className="px-4 py-2 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    <CheckCircle size={16} />
                    Résoudre tout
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
                  <p>Aucun incident non résolu pour ce match</p>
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

          {/* Player view: Report form */}
          {!canManage && isPlayerInMatch && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Décrivez le problème rencontré
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Ex: Mon adversaire a joué une carte interdite, il y a un désaccord sur les règles, etc."
                  className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-indigo-500 resize-none"
                  rows={5}
                  maxLength={500}
                  required
                />
                <p className="text-xs text-gray-400 mt-1">
                  {message.length}/500 caractères
                </p>
              </div>

              <div className="p-4 bg-blue-900/20 border border-blue-700 rounded-lg">
                <p className="text-sm text-blue-300">
                  <strong>Note :</strong> Votre signalement sera visible par les arbitres et
                  organisateurs. Un arbitre vous contactera rapidement pour résoudre le problème.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={createIncidentMutation.isPending || !message.trim()}
                  className="flex-1 px-6 py-3 bg-orange-600 text-white font-medium rounded-lg hover:bg-orange-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {createIncidentMutation.isPending ? 'Envoi...' : 'Signaler l\'incident'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-3 bg-gray-700 text-white font-medium rounded-lg hover:bg-gray-600 transition-colors"
                >
                  Annuler
                </button>
              </div>
            </form>
          )}

          {!canManage && !isPlayerInMatch && (
            <div className="text-center py-8 text-gray-400">
              <AlertTriangle size={48} className="mx-auto mb-2 opacity-50" />
              <p>Vous devez être un joueur de ce match pour signaler un incident</p>
            </div>
          )}
        </div>
      </div>

      {/* Confirm Dialog for resolving incidents */}
      <ConfirmDialog
        isOpen={showResolveDialog}
        onClose={() => setShowResolveDialog(false)}
        onConfirm={handleResolve}
        title="Résoudre les incidents"
        message="Êtes-vous sûr de vouloir résoudre tous les incidents de ce match ? Cette action marquera tous les incidents comme résolus."
        confirmLabel="Résoudre"
        cancelLabel="Annuler"
        variant="warning"
      />
    </div>
  );
}

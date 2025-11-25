import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X, CheckCircle, Info } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { useTranslation } from '../../i18n/LanguageContext';
import { tournamentService } from '../../services/tournamentService';
import { DeckSelector } from './DeckSelector';
import type { Tournament, TournamentParticipant } from '../../types/tournament.types';

interface TournamentCheckInModalProps {
  tournament: Tournament;
  participant: TournamentParticipant;
  onClose: () => void;
}

export function TournamentCheckInModal({ tournament, participant, onClose }: TournamentCheckInModalProps) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const t = useTranslation();

  const [selectedDeckId, setSelectedDeckId] = useState<string | undefined>(participant.deckId || undefined);

  const checkInMutation = useMutation({
    mutationFn: () => tournamentService.checkIn(tournament.id, selectedDeckId),
    onSuccess: async () => {
      showToast((t.tournaments.checkIn as any)?.successCheckIn || 'Check-in réussi !', 'success');
      await queryClient.invalidateQueries({ queryKey: ['tournament', tournament.id] });
      await queryClient.refetchQueries({ queryKey: ['tournament', tournament.id] });
      onClose();
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || (t.tournaments.checkIn as any)?.errorCheckIn || 'Erreur lors du check-in', 'error');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validation: deck required if tournament requires it
    if (tournament.requireDeckRegistration && !selectedDeckId) {
      showToast(t.tournaments.registrationModal.errorDeckRequired, 'error');
      return;
    }

    checkInMutation.mutate();
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
      <div className="bg-gray-900 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-800">
          <div>
            <h2 className="text-2xl font-bold text-white">
              {(t.tournaments.checkIn as any)?.title || 'Check-in'}
            </h2>
            <p className="text-gray-400 mt-1">{tournament.name}</p>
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
          {/* Check-in info */}
          <div className="bg-green-900/20 border border-green-700 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <CheckCircle size={20} className="text-green-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-green-300 text-sm font-medium">
                  {(t.tournaments.checkIn as any)?.confirmPresenceTitle || 'Confirmez votre présence'}
                </p>
                <p className="text-green-300/80 text-sm mt-1">
                  {(t.tournaments.checkIn as any)?.confirmPresenceMessage || 'Vous êtes sur le point de confirmer votre participation au tournoi.'}
                </p>
              </div>
            </div>
          </div>

          {/* Deck Selection if required */}
          {tournament.requireDeckRegistration && (
            <>
              <div className="bg-blue-900/20 border border-blue-700 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <Info size={20} className="text-blue-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-blue-300 text-sm font-medium">
                      {(t.tournaments.checkIn as any)?.deckRequiredTitle || 'Deck requis'}
                    </p>
                    <p className="text-blue-300/80 text-sm mt-1">
                      {(t.tournaments.checkIn as any)?.deckRequiredMessage || 'Vous devez sélectionner votre deck pour ce tournoi. Une fois le check-in effectué, vous ne pourrez plus le modifier.'}
                    </p>
                  </div>
                </div>
              </div>

              <DeckSelector
                tournamentFormat={tournament.format}
                selectedDeckId={selectedDeckId}
                onDeckSelect={setSelectedDeckId}
              />
            </>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t border-gray-800">
            <button
              type="button"
              onClick={onClose}
              disabled={checkInMutation.isPending}
              className="flex-1 px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t.tournaments.registrationModal.cancel}
            </button>
            <button
              type="submit"
              disabled={checkInMutation.isPending}
              className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {checkInMutation.isPending
                ? ((t.tournaments.checkIn as any)?.checkingIn || 'Check-in en cours...')
                : ((t.tournaments.checkIn as any)?.checkInButton || 'Check-in')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

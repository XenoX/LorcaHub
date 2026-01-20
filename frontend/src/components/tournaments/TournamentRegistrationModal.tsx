import { useState, useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Info, Video } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { useTranslation } from '../../i18n/LanguageContext';
import { tournamentService } from '../../services/tournamentService';
import { DeckSelector } from './DeckSelector';
import { ColorIcon } from '../cards/ColorIcon';
import { ParticipantRole, ParticipantStatus } from '../../types/tournament.types';
import type { Tournament } from '../../types/tournament.types';

// Liste des couleurs Lorcana valides (dans l'ordre officiel)
const LORCANA_COLORS = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'] as const;

// Helper to check if we're in check-in period
function isInCheckInPeriod(tournament: Tournament): boolean {
  if (!tournament.checkInEnabled) return false;

  const now = new Date();
  const startDate = new Date(tournament.startDate);
  const checkInStartMinutes = tournament.checkInStartMinutes ?? 60;
  const checkInEndMinutes = tournament.checkInEndMinutes ?? 0;

  const checkInStart = new Date(startDate.getTime() - checkInStartMinutes * 60 * 1000);

  // Check if we've passed the start time
  if (now < checkInStart) {
    return false;
  }

  // If checkInEndMinutes is 0, check-in remains open as long as tournament is PUBLISHED
  if (checkInEndMinutes === 0) {
    return tournament.status === 'PUBLISHED';
  }

  // Normal case: check against the end time
  const checkInEnd = new Date(startDate.getTime() - checkInEndMinutes * 60 * 1000);
  return now <= checkInEnd;
}

interface TournamentRegistrationModalProps {
  tournament: Tournament;
  onClose: () => void;
}

export function TournamentRegistrationModal({ tournament, onClose }: TournamentRegistrationModalProps) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const t = useTranslation();

  // Check if tournament is completely full (including waitlist)
  const isPlayerRoleFull = useMemo(() => {
    const waitlistCapacity = Math.ceil(tournament.maxPlayers * 0.25);
    const totalCapacity = tournament.maxPlayers + waitlistCapacity;
    const totalActivePlayers = tournament.participants?.filter(
      p => p.role === ParticipantRole.PLAYER &&
      (p.status === ParticipantStatus.APPROVED ||
       p.status === ParticipantStatus.PENDING ||
       p.status === ParticipantStatus.WAITLISTED)
    ).length || 0;
    return totalActivePlayers >= totalCapacity;
  }, [tournament]);

  // Check-in period logic
  const inCheckInPeriod = useMemo(() => isInCheckInPeriod(tournament), [tournament]);

  // Should we require deck now?
  // - If check-in enabled and outside check-in period: NO deck required at registration
  // - If check-in enabled and in check-in period: deck required
  // - If check-in disabled: deck required at registration
  const shouldRequireDeckNow = useMemo(() => {
    if (!tournament.requireDeckRegistration) return false;
    if (!tournament.checkInEnabled) return true; // No check-in, require deck at registration
    return inCheckInPeriod; // Check-in enabled, only require deck during check-in period
  }, [tournament, inCheckInPeriod]);

  // Should we require colors now? (similar logic to deck)
  const shouldRequireColorsNow = useMemo(() => {
    if (!tournament.requireColors) return false;
    if (tournament.requireDeckRegistration) return false; // Deck takes priority
    if (!tournament.checkInEnabled) return true; // No check-in, require colors at registration
    return inCheckInPeriod; // Check-in enabled, only require colors during check-in period
  }, [tournament, inCheckInPeriod]);

  const [selectedRole, setSelectedRole] = useState<ParticipantRole>(() => {
    // If player role is full, default to STREAMER
    if (isPlayerRoleFull) {
      return ParticipantRole.STREAMER;
    }
    // Default to PLAYER
    return ParticipantRole.PLAYER;
  });
  const [selectedDeckId, setSelectedDeckId] = useState<string | undefined>(undefined);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [streamUrl, setStreamUrl] = useState('');
  const [notes, setNotes] = useState('');

  // Toggle color selection (any number of colors)
  const toggleColor = (color: string) => {
    setSelectedColors(prev => {
      if (prev.includes(color)) {
        return prev.filter(c => c !== color);
      }
      return [...prev, color];
    });
  };

  const registerMutation = useMutation({
    mutationFn: () => tournamentService.registerForTournament(tournament.id, {
      role: selectedRole,
      deckId: selectedRole === ParticipantRole.PLAYER ? selectedDeckId : undefined,
      colors: selectedRole === ParticipantRole.PLAYER && tournament.requireColors && selectedColors.length > 0 ? selectedColors : undefined,
      streamUrl: selectedRole === ParticipantRole.STREAMER && streamUrl ? streamUrl : undefined,
      notes: notes || undefined,
    }),
    onSuccess: async () => {
      showToast(t.tournaments.registrationModal.successRegister, 'success');
      // Wait for the queries to be invalidated and refetched before closing
      await queryClient.invalidateQueries({ queryKey: ['tournament', tournament.id] });
      await queryClient.refetchQueries({ queryKey: ['tournament', tournament.id] });
      await queryClient.invalidateQueries({ queryKey: ['tournaments'] });
      onClose();
    },
    onError: (error: any) => {
      showToast(error.response?.data?.error || t.tournaments.registrationModal.errorRegister, 'error');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    if (selectedRole === ParticipantRole.PLAYER && shouldRequireDeckNow && !selectedDeckId) {
      showToast(t.tournaments.registrationModal.errorDeckRequired, 'error');
      return;
    }

    // Colors validation (when colors required but no deck)
    if (selectedRole === ParticipantRole.PLAYER && shouldRequireColorsNow && selectedColors.length === 0) {
      showToast((t.tournaments.registrationModal as any).errorColorsRequired || 'Vous devez sélectionner au moins une couleur', 'error');
      return;
    }

    if (selectedRole === ParticipantRole.STREAMER && !streamUrl) {
      showToast(t.tournaments.registrationModal.errorStreamUrlRequired, 'error');
      return;
    }

    registerMutation.mutate();
  };

  const roles = [
    { value: ParticipantRole.PLAYER, label: t.tournaments.registrationModal.playerRole, description: t.tournaments.registrationModal.playerDescription },
    { value: ParticipantRole.STREAMER, label: t.tournaments.registrationModal.streamerRole, description: t.tournaments.registrationModal.streamerDescription },
  ];

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-0 md:p-4 z-50">
      <div className="bg-gray-900 rounded-none md:rounded-xl w-full h-full md:h-auto md:max-w-2xl md:max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 md:p-6 border-b border-gray-800">
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-white">{t.tournaments.registrationModal.title}</h2>
            <p className="text-gray-400 mt-1 text-sm md:text-base">{tournament.name}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 md:p-6 space-y-4 md:space-y-6">
          {/* Waitlist Warning */}
          {(() => {
            const approvedPlayers = tournament.participants?.filter(
              p => p.role === ParticipantRole.PLAYER && p.status === 'APPROVED'
            ).length || 0;
            const isWaitlist = approvedPlayers >= tournament.maxPlayers;

            if (isWaitlist && selectedRole === ParticipantRole.PLAYER) {
              return (
                <div className="bg-orange-900/20 border border-orange-700 rounded-lg p-4">
                  <p className="text-orange-300 text-sm">
                    <strong>{t.tournaments.registrationModal.waitlistWarningStrong}</strong> {t.tournaments.registrationModal.waitlistWarning}
                  </p>
                </div>
              );
            }
            return null;
          })()}

          {/* Role Selection */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-300">
              {t.tournaments.registrationModal.roleRequired}
            </label>
            {isPlayerRoleFull && (
              <div className="bg-red-900/20 border border-red-700 rounded-lg p-3 mb-2">
                <p className="text-red-300 text-sm">
                  <strong>{t.tournaments.registrationModal.fullWarningStrong}</strong> {t.tournaments.registrationModal.fullWarning}
                </p>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {roles.map((role) => {
                const isDisabled = role.value === ParticipantRole.PLAYER && isPlayerRoleFull;
                return (
                  <button
                    key={role.value}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => {
                      if (isDisabled) return;
                      setSelectedRole(role.value);
                      // Reset related fields when changing role
                      if (role.value !== ParticipantRole.PLAYER) {
                        setSelectedDeckId(undefined);
                      }
                      if (role.value !== ParticipantRole.STREAMER) {
                        setStreamUrl('');
                      }
                    }}
                    className={`flex-1 min-w-[100px] px-4 py-3 rounded-lg border transition-all ${
                      isDisabled
                        ? 'bg-gray-900 border-gray-800 opacity-50 cursor-not-allowed'
                        : selectedRole === role.value
                        ? 'bg-indigo-900/30 border-indigo-600'
                        : 'bg-gray-800 border-gray-700 hover:border-gray-600'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-2">
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                        isDisabled
                          ? 'border-gray-700'
                          : selectedRole === role.value
                          ? 'border-indigo-500'
                          : 'border-gray-600'
                      }`}>
                        {selectedRole === role.value && !isDisabled && (
                          <div className="w-2 h-2 rounded-full bg-indigo-500" />
                        )}
                      </div>
                      <span className={`font-medium flex items-center gap-1.5 ${isDisabled ? 'text-gray-600' : 'text-white'}`}>
                        {role.value === ParticipantRole.STREAMER && <Video size={14} className={isDisabled ? 'text-gray-600' : 'text-purple-400'} />}
                        {role.label}
                      </span>
                      {isDisabled && role.value === ParticipantRole.PLAYER && <span className="text-xs text-gray-500">({t.tournaments.registrationModal.fullBadge})</span>}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Deck Selection for PLAYER role */}
          {selectedRole === ParticipantRole.PLAYER && tournament.requireDeckRegistration && (
            <>
              <DeckSelector
                tournamentFormat={tournament.format}
                selectedDeckId={selectedDeckId}
                onDeckSelect={setSelectedDeckId}
                optional={!shouldRequireDeckNow}
                showModifiableHint
              />
              {/* Check-in info message when deck will be required later (hide if deck already selected) */}
              {tournament.checkInEnabled && !inCheckInPeriod && !selectedDeckId && (
                <div className="bg-blue-900/20 border border-blue-700 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <Info size={20} className="text-blue-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-blue-300 text-sm font-medium">
                        {(t.tournaments.registrationModal as any).deckAtCheckInTitle || 'Deck requis au check-in'}
                      </p>
                      <p className="text-blue-300/80 text-sm mt-1">
                        {(t.tournaments.registrationModal as any).deckAtCheckInMessage || 'Vous devrez enregistrer votre deck lors du check-in avant le tournoi. Vous pouvez le sélectionner maintenant ou lors du check-in.'}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Color Selection for PLAYER role (when colors required but no deck) */}
          {selectedRole === ParticipantRole.PLAYER && tournament.requireColors && !tournament.requireDeckRegistration && (
            <div className="space-y-3">
              <label className="block text-sm font-medium text-gray-300">
                {(t.tournaments.registrationModal as any).colorsLabel || 'Couleurs de votre deck'}
                {shouldRequireColorsNow && <span className="text-red-400 ml-1">*</span>}
                {!shouldRequireColorsNow && <span className="text-gray-500 ml-1">({t.common.optional})</span>}
              </label>
              <div className="flex flex-wrap gap-2">
                {LORCANA_COLORS.map((color) => {
                  const isSelected = selectedColors.includes(color);
                  return (
                    <button
                      key={color}
                      type="button"
                      onClick={() => toggleColor(color)}
                      className={`relative p-2 rounded-lg border transition-all ${
                        isSelected
                          ? 'bg-indigo-900/30 border-indigo-600'
                          : 'bg-gray-800 border-gray-700 hover:border-gray-600'
                      }`}
                    >
                      <ColorIcon color={color} size="md" />
                      {isSelected && (
                        <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-indigo-500 flex items-center justify-center">
                          <span className="text-white text-xs">✓</span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Stream URL for STREAMER role */}
          {selectedRole === ParticipantRole.STREAMER && (
            <div className="space-y-2">
              <label htmlFor="streamUrl" className="block text-sm font-medium text-gray-300">
                {t.tournaments.registrationModal.streamUrlRequired}
              </label>
              <input
                type="url"
                id="streamUrl"
                value={streamUrl}
                onChange={(e) => setStreamUrl(e.target.value)}
                placeholder={t.tournaments.registrationModal.streamUrlPlaceholder}
                className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-indigo-500"
                required
              />
              <p className="text-xs text-gray-400">
                {t.tournaments.registrationModal.streamUrlHelp}
              </p>
            </div>
          )}

          {/* Notes (optional for all roles) */}
          <div className="space-y-2">
            <label htmlFor="notes" className="block text-sm font-medium text-gray-300">
              {t.tournaments.registrationModal.notesLabel} <span className="text-gray-500">({t.common.optional})</span>
            </label>
            <textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.tournaments.registrationModal.notesPlaceholder}
              rows={3}
              className="w-full bg-gray-800 text-white border border-gray-700 rounded-lg px-4 py-2 focus:outline-none focus:border-indigo-500 resize-none"
            />
            <p className="text-xs text-gray-400">
              {t.tournaments.registrationModal.notesHelp}
            </p>
            <p className="text-xs text-red-400 font-medium">
              ⚠️ {t.tournaments.registrationModal.notesDeckWarning}
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t border-gray-800">
            <button
              type="button"
              onClick={onClose}
              disabled={registerMutation.isPending}
              className="flex-1 px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t.tournaments.registrationModal.cancel}
            </button>
            <button
              type="submit"
              disabled={registerMutation.isPending}
              className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {registerMutation.isPending ? t.tournaments.registrationModal.registering : t.tournaments.registrationModal.register}
            </button>
          </div>

          {/* Important Reminder */}
          <div className="bg-amber-900/20 border border-amber-700 rounded-lg p-4 mt-4">
            <p className="text-amber-300 text-sm text-center">
              <strong>⚠️ {t.tournaments.registrationModal.importantLabel}</strong> {t.tournaments.registrationModal.rulesReminder}
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}

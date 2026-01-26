import { useState } from 'react';
import { X, UserPlus, User, Link, Edit3, AlertTriangle, ArrowLeft } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { ColorIcon, sortColors } from '../cards/ColorIcon';
import type { AddManualParticipantData, PseudoCheckResult } from '../../types/tournament.types';
import { tournamentService } from '../../services/tournamentService';

const ALL_COLORS = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];

interface AddManualParticipantsModalProps {
  tournamentId: string;
  requireColors: boolean;
  onAdd: (participants: AddManualParticipantData[]) => Promise<void>;
  onClose: () => void;
}

type Step = 'input' | 'checking' | 'validate';

interface ValidationItem {
  originalPseudo: string;
  matchedUser: PseudoCheckResult['matchedUser'];
  alreadyInTournament: boolean;
  action: 'link' | 'manual';
  newPseudo: string;
  colors: string[];
}

export function AddManualParticipantsModal({
  tournamentId,
  requireColors,
  onAdd,
  onClose,
}: AddManualParticipantsModalProps) {
  const t = useTranslation();
  const [step, setStep] = useState<Step>('input');
  const [bulkPseudos, setBulkPseudos] = useState('');
  const [validationItems, setValidationItems] = useState<ValidationItem[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getPseudosFromTextarea = (): string[] => {
    return bulkPseudos
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
  };

  const handleValidate = async () => {
    setError(null);

    const pseudos = getPseudosFromTextarea();

    if (pseudos.length === 0) {
      setError(t.tournaments.manualParticipants.errorNoParticipants || 'Veuillez ajouter au moins un participant');
      return;
    }

    // Check for duplicate pseudos
    const lowerPseudos = pseudos.map((p) => p.toLowerCase());
    const uniquePseudos = new Set(lowerPseudos);
    if (uniquePseudos.size !== lowerPseudos.length) {
      setError(t.tournaments.manualParticipants.errorDuplicatePseudo || 'Des pseudos en double ont été trouvés');
      return;
    }

    setStep('checking');

    try {
      // Check pseudos against existing users
      const checkResults = await tournamentService.checkPseudos(tournamentId, pseudos);

      // Build validation items for all pseudos
      const items: ValidationItem[] = checkResults.map((result) => ({
        originalPseudo: result.pseudo,
        matchedUser: result.matchedUser,
        alreadyInTournament: result.alreadyInTournament,
        action: result.matchedUser && !result.alreadyInTournament ? 'link' : 'manual',
        newPseudo: result.pseudo,
        colors: [],
      }));

      setValidationItems(items);
      setStep('validate');
    } catch (err: any) {
      setStep('input');
      setError(t.tournaments.manualParticipants.errorGeneric || 'Une erreur est survenue');
    }
  };

  const handleValidationSubmit = async () => {
    setError(null);

    // Filter out items that are already in tournament
    const itemsToAdd = validationItems.filter((item) => {
      if (item.alreadyInTournament) {
        return false;
      }
      // Skip if pseudo is empty for manual
      if (item.action === 'manual' && !item.newPseudo.trim()) {
        return false;
      }
      return true;
    });

    if (itemsToAdd.length === 0) {
      setError(t.tournaments.manualParticipants.errorNoParticipants || 'Veuillez ajouter au moins un participant');
      return;
    }

    // Check colors if required
    if (requireColors) {
      const missingColors = itemsToAdd.some((item) => item.colors.length === 0);
      if (missingColors) {
        setError(t.tournaments.manualParticipants.errorColorsRequired || 'Veuillez sélectionner les couleurs pour tous les participants');
        return;
      }
    }

    // Check for duplicate pseudos in manual items
    const manualPseudos = itemsToAdd
      .filter((i) => i.action === 'manual')
      .map((i) => i.newPseudo.trim().toLowerCase());
    const uniqueManualPseudos = new Set(manualPseudos);
    if (uniqueManualPseudos.size !== manualPseudos.length) {
      setError(t.tournaments.manualParticipants.errorDuplicatePseudo || 'Des pseudos en double ont été trouvés');
      return;
    }

    const data: AddManualParticipantData[] = itemsToAdd.map((item) => {
      if (item.action === 'link' && item.matchedUser) {
        return {
          pseudo: item.originalPseudo,
          colors: requireColors ? item.colors : undefined,
          userId: item.matchedUser.id,
        };
      } else {
        return {
          pseudo: item.newPseudo.trim(),
          colors: requireColors ? item.colors : undefined,
        };
      }
    });

    await submitParticipants(data);
  };

  const submitParticipants = async (data: AddManualParticipantData[]) => {
    setIsSaving(true);
    try {
      await onAdd(data);
      onClose();
    } catch (err: any) {
      const errorCode = err?.response?.data?.error || err?.message;
      if (errorCode === 'PSEUDO_ALREADY_EXISTS') {
        setError(t.tournaments.manualParticipants.errorPseudoExists || 'Un participant avec ce pseudo existe déjà');
      } else if (errorCode === 'USER_ALREADY_IN_TOURNAMENT') {
        setError(t.tournaments.manualParticipants.errorUserAlreadyInTournament || 'Cet utilisateur est déjà inscrit au tournoi');
      } else if (errorCode === 'TOURNAMENT_FULL') {
        setError(t.tournaments.manualParticipants.errorTournamentFull || 'Le tournoi est complet');
      } else {
        setError(t.tournaments.manualParticipants.errorGeneric || 'Une erreur est survenue');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const updateValidationItem = (index: number, updates: Partial<ValidationItem>) => {
    setValidationItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...updates } : item))
    );
  };

  const toggleColor = (index: number, color: string) => {
    setValidationItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        const hasColor = item.colors.includes(color);
        if (hasColor) {
          return { ...item, colors: item.colors.filter((c) => c !== color) };
        } else {
          return { ...item, colors: sortColors([...item.colors, color]) };
        }
      })
    );
  };

  const renderInputStep = () => (
    <>
      {/* Content */}
      <div className="p-6 overflow-y-auto flex-1">
        {error && (
          <div className="mb-4 p-3 bg-red-900/50 border border-red-700 rounded-lg text-red-300 text-sm">
            {error}
          </div>
        )}

        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-300">
            {t.tournaments.manualParticipants.bulkLabel || 'Un pseudo par ligne'}
          </label>
          <textarea
            value={bulkPseudos}
            onChange={(e) => setBulkPseudos(e.target.value)}
            placeholder={t.tournaments.manualParticipants.bulkPlaceholder || 'Joueur1\nJoueur2\nJoueur3'}
            rows={10}
            className="w-full px-3 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-green-500 text-sm resize-none font-mono"
          />
          <p className="text-xs text-gray-500">
            {getPseudosFromTextarea().length} {t.tournaments.manualParticipants.participantCount || 'participant(s)'}
          </p>
        </div>
      </div>

      {/* Footer */}
      <div className="flex gap-3 p-6 border-t border-gray-800">
        <button
          onClick={onClose}
          className="flex-1 px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors"
        >
          {t.tournaments.manualParticipants.cancel || 'Annuler'}
        </button>
        <button
          onClick={handleValidate}
          disabled={isSaving}
          className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {t.tournaments.manualParticipants.validate || 'Valider'}
        </button>
      </div>
    </>
  );

  const renderCheckingStep = () => (
    <div className="p-6 flex-1 flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 mx-auto">
          <svg
            className="animate-spin text-green-500"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
        </div>
        <p className="mt-4 text-gray-400">
          {t.tournaments.manualParticipants.checkingPseudos || 'Vérification des pseudos...'}
        </p>
      </div>
    </div>
  );

  const renderValidateStep = () => {
    const hasMatches = validationItems.some((item) => item.matchedUser || item.alreadyInTournament);

    return (
      <>
        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1">
          {error && (
            <div className="mb-4 p-3 bg-red-900/50 border border-red-700 rounded-lg text-red-300 text-sm">
              {error}
            </div>
          )}

          {hasMatches && (
            <div className="mb-4 p-3 bg-amber-900/30 border border-amber-700/50 rounded-lg text-amber-300 text-sm flex items-start gap-2">
              <AlertTriangle size={18} className="shrink-0 mt-0.5" />
              <span>{t.tournaments.manualParticipants.validationWarning || 'Certains pseudos correspondent à des utilisateurs existants. Choisissez de lier leur compte ou de créer un participant manuel.'}</span>
            </div>
          )}

          <div className="space-y-2">
            {validationItems.map((item, index) => (
              <div
                key={index}
                className={`bg-gray-800 rounded-lg px-3 py-2 border ${
                  item.alreadyInTournament
                    ? 'border-red-700/50 opacity-60'
                    : item.matchedUser
                      ? 'border-amber-700/50'
                      : 'border-gray-700'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-gray-500 text-xs font-mono w-5">
                    #{index + 1}
                  </span>

                  <div className="flex-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                    {/* Original pseudo */}
                    <span className="text-white font-medium">{item.originalPseudo}</span>

                    {/* Already in tournament warning */}
                    {item.alreadyInTournament && (
                      <span className="text-red-400 text-xs flex items-center gap-1">
                        <AlertTriangle size={12} />
                        {item.matchedUser
                          ? (t.tournaments.manualParticipants.userAlreadyInTournament || 'Cet utilisateur est déjà inscrit')
                          : (t.tournaments.manualParticipants.pseudoAlreadyUsed || 'Ce pseudo est déjà utilisé')}
                      </span>
                    )}

                    {/* Matched user info */}
                    {item.matchedUser && !item.alreadyInTournament && (
                      <>
                        <div className="flex items-center gap-2 bg-gray-700/50 rounded px-2 py-1">
                          {item.matchedUser.avatar ? (
                            <img
                              src={item.matchedUser.avatar}
                              alt=""
                              className="w-6 h-6 rounded-full"
                            />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-gray-600 flex items-center justify-center">
                              <User size={14} className="text-gray-400" />
                            </div>
                          )}
                          <span className="text-white text-sm">{item.matchedUser.displayName}</span>
                          <span className="text-xs text-gray-400">
                            {item.matchedUser.username && `@${item.matchedUser.username}`}
                          </span>
                        </div>

                        {/* Action selection */}
                        <div className="flex gap-1">
                          <button
                            onClick={() => updateValidationItem(index, { action: 'link' })}
                            className={`flex items-center gap-1 px-2 py-1 rounded text-xs transition-colors ${
                              item.action === 'link'
                                ? 'bg-green-600 text-white'
                                : 'bg-gray-600 text-gray-300 hover:bg-gray-500'
                            }`}
                          >
                            <Link size={12} />
                            {t.tournaments.manualParticipants.linkAccount || 'Lier'}
                          </button>
                          <button
                            onClick={() => updateValidationItem(index, { action: 'manual' })}
                            className={`flex items-center gap-1 px-2 py-1 rounded text-xs transition-colors ${
                              item.action === 'manual'
                                ? 'bg-amber-600 text-white'
                                : 'bg-gray-600 text-gray-300 hover:bg-gray-500'
                            }`}
                          >
                            <Edit3 size={12} />
                            {t.tournaments.manualParticipants.keepManual || 'Manuel'}
                          </button>
                        </div>
                      </>
                    )}

                    {/* New pseudo input (for manual action when there's a match) */}
                    {item.matchedUser && item.action === 'manual' && !item.alreadyInTournament && (
                      <input
                        type="text"
                        value={item.newPseudo}
                        onChange={(e) => updateValidationItem(index, { newPseudo: e.target.value })}
                        maxLength={50}
                        placeholder={t.tournaments.manualParticipants.newPseudo || 'Nouveau pseudo'}
                        className="px-2 py-1 bg-gray-700 text-white rounded border border-gray-600 focus:outline-none focus:ring-1 focus:ring-green-500 text-sm w-40"
                      />
                    )}

                    {/* Colors (if required) */}
                    {requireColors && !item.alreadyInTournament && (
                      <div className="flex items-center gap-1">
                        {ALL_COLORS.map((color) => {
                          const isSelected = item.colors.includes(color);
                          return (
                            <button
                              key={color}
                              onClick={() => toggleColor(index, color)}
                              className={`p-0.5 rounded transition-all ${
                                isSelected
                                  ? 'bg-gray-600 ring-1 ring-green-500'
                                  : 'bg-gray-700 hover:bg-gray-600'
                              }`}
                              title={color}
                            >
                              <ColorIcon color={color} size="sm" />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-6 border-t border-gray-800">
          <button
            onClick={() => {
              setStep('input');
              setError(null);
            }}
            className="px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors flex items-center gap-2"
          >
            <ArrowLeft size={16} />
            {t.tournaments.manualParticipants.back || 'Retour'}
          </button>
          <button
            onClick={handleValidationSubmit}
            disabled={isSaving}
            className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving
              ? (t.tournaments.manualParticipants.adding || 'Ajout en cours...')
              : (t.tournaments.manualParticipants.add || 'Ajouter')}
          </button>
        </div>
      </>
    );
  };

  return (
    <div
      className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <div
        className="bg-gray-900 rounded-xl max-w-2xl w-full border border-gray-700 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-600/20 rounded-lg">
              <UserPlus size={24} className="text-green-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">
                {step === 'validate'
                  ? (t.tournaments.manualParticipants.validationTitle || 'Validation des participants')
                  : (t.tournaments.manualParticipants.title || 'Ajouter des participants manuels')}
              </h2>
              <p className="text-sm text-gray-400 mt-1">
                {step === 'validate'
                  ? (t.tournaments.manualParticipants.validationDescription || 'Vérifiez les correspondances avec les comptes existants')
                  : (t.tournaments.manualParticipants.description || 'Pour les joueurs sans compte Discord/LorcaHub')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {step === 'input' && renderInputStep()}
        {step === 'checking' && renderCheckingStep()}
        {step === 'validate' && renderValidateStep()}
      </div>
    </div>
  );
}

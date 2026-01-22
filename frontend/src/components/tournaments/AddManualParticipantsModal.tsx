import { useState } from 'react';
import { X, UserPlus, Plus, Trash2 } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';
import { ColorIcon, sortColors } from '../cards/ColorIcon';
import type { AddManualParticipantData } from '../../types/tournament.types';

const ALL_COLORS = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];

interface AddManualParticipantsModalProps {
  requireColors: boolean;
  onAdd: (participants: AddManualParticipantData[]) => Promise<void>;
  onClose: () => void;
}

interface ParticipantRow {
  id: number;
  pseudo: string;
  colors: string[];
}

export function AddManualParticipantsModal({
  requireColors,
  onAdd,
  onClose,
}: AddManualParticipantsModalProps) {
  const t = useTranslation();
  const [participants, setParticipants] = useState<ParticipantRow[]>([
    { id: 1, pseudo: '', colors: [] },
  ]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addRow = () => {
    setParticipants((prev) => [
      ...prev,
      { id: Date.now(), pseudo: '', colors: [] },
    ]);
  };

  const removeRow = (id: number) => {
    if (participants.length > 1) {
      setParticipants((prev) => prev.filter((p) => p.id !== id));
    }
  };

  const updatePseudo = (id: number, pseudo: string) => {
    setParticipants((prev) =>
      prev.map((p) => (p.id === id ? { ...p, pseudo } : p))
    );
  };

  const toggleColor = (id: number, color: string) => {
    setParticipants((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const hasColor = p.colors.includes(color);
        if (hasColor) {
          return { ...p, colors: p.colors.filter((c) => c !== color) };
        } else {
          return { ...p, colors: sortColors([...p.colors, color]) };
        }
      })
    );
  };

  const handleSubmit = async () => {
    setError(null);

    // Validation
    const validParticipants = participants.filter((p) => p.pseudo.trim());
    if (validParticipants.length === 0) {
      setError(t.tournaments.manualParticipants.errorNoParticipants || 'Veuillez ajouter au moins un participant');
      return;
    }

    // Check for duplicate pseudos
    const pseudos = validParticipants.map((p) => p.pseudo.trim().toLowerCase());
    const uniquePseudos = new Set(pseudos);
    if (uniquePseudos.size !== pseudos.length) {
      setError(t.tournaments.manualParticipants.errorDuplicatePseudo || 'Des pseudos en double ont \u00e9t\u00e9 trouv\u00e9s');
      return;
    }

    // Check colors if required
    if (requireColors) {
      const missingColors = validParticipants.some((p) => p.colors.length === 0);
      if (missingColors) {
        setError(t.tournaments.manualParticipants.errorColorsRequired || 'Veuillez s\u00e9lectionner les couleurs pour tous les participants');
        return;
      }
    }

    setIsSaving(true);
    try {
      const data: AddManualParticipantData[] = validParticipants.map((p) => ({
        pseudo: p.pseudo.trim(),
        colors: requireColors ? p.colors : undefined,
      }));
      await onAdd(data);
      onClose();
    } catch (err: any) {
      // Handle specific error codes
      const errorCode = err?.response?.data?.error || err?.message;
      if (errorCode === 'PSEUDO_ALREADY_EXISTS') {
        setError(t.tournaments.manualParticipants.errorPseudoExists || 'Un participant avec ce pseudo existe d\u00e9j\u00e0');
      } else if (errorCode === 'TOURNAMENT_FULL') {
        setError(t.tournaments.manualParticipants.errorTournamentFull || 'Le tournoi est complet');
      } else {
        setError(t.tournaments.manualParticipants.errorGeneric || 'Une erreur est survenue');
      }
    } finally {
      setIsSaving(false);
    }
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
                {t.tournaments.manualParticipants.title || 'Ajouter des participants manuels'}
              </h2>
              <p className="text-sm text-gray-400 mt-1">
                {t.tournaments.manualParticipants.description || 'Pour les joueurs sans compte Discord/LorcaHub'}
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

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1">
          {error && (
            <div className="mb-4 p-3 bg-red-900/50 border border-red-700 rounded-lg text-red-300 text-sm">
              {error}
            </div>
          )}

          <div className="space-y-4">
            {participants.map((participant, index) => (
              <div
                key={participant.id}
                className="bg-gray-800 rounded-lg p-4 border border-gray-700"
              >
                <div className="flex items-center gap-4">
                  <span className="text-gray-500 text-sm font-mono w-6">
                    #{index + 1}
                  </span>

                  {/* Pseudo input */}
                  <div className="flex-1">
                    <input
                      type="text"
                      value={participant.pseudo}
                      onChange={(e) => updatePseudo(participant.id, e.target.value)}
                      placeholder={t.tournaments.manualParticipants.pseudoPlaceholder || 'Pseudo du joueur'}
                      maxLength={50}
                      className="w-full px-3 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-green-500 text-sm"
                    />
                  </div>

                  {/* Color selector (if required) */}
                  {requireColors && (
                    <div className="flex gap-1">
                      {ALL_COLORS.map((color) => {
                        const isSelected = participant.colors.includes(color);
                        return (
                          <button
                            key={color}
                            onClick={() => toggleColor(participant.id, color)}
                            className={`p-1 rounded transition-all ${
                              isSelected
                                ? 'bg-gray-600 ring-2 ring-green-500'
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

                  {/* Remove button */}
                  <button
                    onClick={() => removeRow(participant.id)}
                    disabled={participants.length === 1}
                    className={`p-2 rounded transition-colors ${
                      participants.length === 1
                        ? 'text-gray-600 cursor-not-allowed'
                        : 'text-red-400 hover:text-red-300 hover:bg-red-900/30'
                    }`}
                    title={t.tournaments.manualParticipants.removeParticipant || 'Supprimer'}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Add another button */}
          <button
            onClick={addRow}
            className="mt-4 w-full flex items-center justify-center gap-2 px-4 py-3 bg-gray-800 text-gray-300 rounded-lg border border-gray-700 border-dashed hover:bg-gray-750 hover:text-white hover:border-gray-600 transition-colors"
          >
            <Plus size={18} />
            {t.tournaments.manualParticipants.addAnother || 'Ajouter un participant'}
          </button>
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
            onClick={handleSubmit}
            disabled={isSaving}
            className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving
              ? (t.tournaments.manualParticipants.adding || 'Ajout en cours...')
              : (t.tournaments.manualParticipants.add || 'Ajouter')}
          </button>
        </div>
      </div>
    </div>
  );
}

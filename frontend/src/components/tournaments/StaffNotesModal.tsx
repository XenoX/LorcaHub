import { useState } from 'react';
import { X, StickyNote } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';

interface StaffNotesModalProps {
  participantName: string;
  currentNotes: string | null;
  onSave: (notes: string | null) => Promise<void>;
  onClose: () => void;
}

export function StaffNotesModal({ participantName, currentNotes, onSave, onClose }: StaffNotesModalProps) {
  const t = useTranslation();
  const [notes, setNotes] = useState(currentNotes || '');
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave(notes.trim() || null);
      onClose();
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
        className="bg-gray-900 rounded-xl max-w-2xl w-full border border-gray-700"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-yellow-600/20 rounded-lg">
              <StickyNote size={24} className="text-yellow-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">
                {t.tournaments.admin.staffNotesTitle || 'Staff Notes'} · {participantName}
              </h2>
              <p className="text-sm text-gray-400 mt-1">
                {t.tournaments.admin.staffNotesDescription || 'This note is visible to all tournament staff'}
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
        <div className="p-6">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t.tournaments.admin.staffNotesPlaceholder || 'Add a note about this participant...'}
            className="w-full px-4 py-3 bg-gray-800 text-white rounded-lg border border-gray-700 focus:outline-none focus:ring-2 focus:ring-yellow-500 resize-none"
            rows={5}
            maxLength={500}
          />
          <div className="flex items-center justify-between mt-2">
            <p className="text-sm text-gray-400">
              {notes.length}/500 {t.tournaments.admin.characters || 'characters'}
            </p>
            {currentNotes && (
              <button
                onClick={() => setNotes('')}
                className="text-sm text-red-400 hover:text-red-300 transition-colors"
              >
                {t.tournaments.admin.staffNotesClear || 'Clear note'}
              </button>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-6 border-t border-gray-800">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-2 bg-gray-800 text-white rounded-lg hover:bg-gray-700 transition-colors"
          >
            {t.tournaments.admin.cancel || 'Cancel'}
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex-1 px-4 py-2 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? (t.tournaments.admin.saving || 'Saving...') : (t.tournaments.admin.save || 'Save')}
          </button>
        </div>
      </div>
    </div>
  );
}

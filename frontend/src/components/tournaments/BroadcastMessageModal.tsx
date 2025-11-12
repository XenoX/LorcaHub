import { useState } from 'react';
import { X, MessageSquare } from 'lucide-react';
import { useTranslation } from '../../i18n/LanguageContext';

interface BroadcastMessageModalProps {
  currentMessage: string | null;
  onSave: (message: string | null) => Promise<void>;
  onClose: () => void;
}

export function BroadcastMessageModal({ currentMessage, onSave, onClose }: BroadcastMessageModalProps) {
  const t = useTranslation();
  const [message, setMessage] = useState(currentMessage || '');
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Save empty string as null to clear the message
      await onSave(message.trim() || null);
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
            <div className="p-2 bg-blue-600/20 rounded-lg">
              <MessageSquare size={24} className="text-blue-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">
                {t.tournaments.admin.broadcastMessage || 'Message de diffusion'}
              </h2>
              <p className="text-sm text-gray-400 mt-1">
                {t.tournaments.admin.broadcastMessageDescription || 'Ce message sera visible par tous les participants'}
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
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={t.tournaments.admin.broadcastMessagePlaceholder || 'Exemple: Fin du tournoi pour ce soir, reprise demain à 20h'}
            className="w-full px-4 py-3 bg-gray-800 text-white rounded-lg border border-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            rows={5}
            maxLength={500}
          />
          <div className="flex items-center justify-between mt-2">
            <p className="text-sm text-gray-400">
              {message.length}/500 {t.tournaments.admin.characters || 'caractères'}
            </p>
            {currentMessage && (
              <button
                onClick={() => setMessage('')}
                className="text-sm text-red-400 hover:text-red-300 transition-colors"
              >
                {t.tournaments.admin.clearMessage || 'Effacer le message'}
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
            {t.tournaments.admin.cancel || 'Annuler'}
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? (t.tournaments.admin.saving || 'Enregistrement...') : (t.tournaments.admin.save || 'Enregistrer')}
          </button>
        </div>
      </div>
    </div>
  );
}

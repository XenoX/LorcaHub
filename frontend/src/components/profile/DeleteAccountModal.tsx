import { useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import type { Team } from '../../types/team.types';

interface DeleteAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  isDeleting: boolean;
  createdTeam?: Team | null;
}

export function DeleteAccountModal({ isOpen, onClose, onConfirm, isDeleting, createdTeam }: DeleteAccountModalProps) {
  const { t } = useLanguage();
  const [confirmText, setConfirmText] = useState('');
  const requiredText = 'DELETE';

  if (!isOpen) return null;

  const getTeamDisplayName = (team: Team) => {
    const tag = team.tagNumber === 1 ? `[${team.tag}]` : `[${team.tag}#${team.tagNumber}]`;
    return `${tag} ${team.name}`;
  };

  const handleConfirm = async () => {
    if (confirmText === requiredText) {
      await onConfirm();
    }
  };

  const isConfirmDisabled = confirmText !== requiredText || isDeleting;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-75 p-4">
      <div className="bg-gray-800 rounded-xl max-w-md w-full p-6 shadow-2xl border border-red-500">
        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 bg-red-900/50 rounded-full flex items-center justify-center">
            <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-red-400">
            {t.profile.deleteAccount.title}
          </h2>
        </div>

        {/* Warning message */}
        <div className="mb-6 space-y-3">
          <p className="text-gray-300">
            {t.profile.deleteAccount.warning}
          </p>

          <div className="bg-red-900/20 border border-red-500/50 rounded-lg p-4">
            <p className="text-red-300 font-semibold mb-2">
              {t.profile.deleteAccount.whatWillBeDeleted}
            </p>
            <ul className="text-sm text-gray-300 space-y-1 list-disc list-inside">
              <li>{t.profile.deleteAccount.deleteDecks}</li>
              <li>{t.profile.deleteAccount.deleteCollection}</li>
              <li>{t.profile.deleteAccount.deleteLikes}</li>
              {createdTeam && (
                <li>{t.profile.deleteAccount.deleteTeam.replace('{teamName}', getTeamDisplayName(createdTeam))}</li>
              )}
              <li>{t.profile.deleteAccount.deleteAccount}</li>
            </ul>
          </div>

          <div className="bg-blue-900/20 border border-blue-500/50 rounded-lg p-4">
            <p className="text-blue-300 font-semibold mb-1">
              💡 {t.profile.deleteAccount.recommendation}
            </p>
            <p className="text-sm text-gray-300">
              {t.profile.deleteAccount.exportBeforeDelete}
            </p>
          </div>
        </div>

        {/* Confirmation input */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            {t.profile.deleteAccount.typeToConfirm} <span className="font-mono bg-gray-700 px-2 py-1 rounded text-red-400">{requiredText}</span>
          </label>
          <input
            type="text"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder={requiredText}
            disabled={isDeleting}
            className="w-full bg-gray-700 text-white px-4 py-3 rounded-lg border-2 border-gray-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            autoFocus
          />
          {confirmText && confirmText !== requiredText && (
            <p className="text-xs text-red-400 mt-1">
              {t.profile.deleteAccount.textMismatch}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onClose}
            disabled={isDeleting}
            className="flex-1 bg-gray-700 hover:bg-gray-600 text-white font-semibold py-3 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {t.profile.deleteAccount.cancel}
          </button>
          <button
            onClick={handleConfirm}
            disabled={isConfirmDisabled}
            className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-3 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isDeleting ? (
              <>
                <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                {t.profile.deleteAccount.deleting}
              </>
            ) : (
              t.profile.deleteAccount.confirmDelete
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

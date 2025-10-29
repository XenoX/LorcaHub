import { useState } from 'react';
import { useLanguage } from '../../i18n/LanguageContext';
import type { Team } from '../../types/team.types';

interface DeleteTeamModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  team: Team;
}

export function DeleteTeamModal({ isOpen, onClose, onConfirm, team }: DeleteTeamModalProps) {
  const { t } = useLanguage();
  const [confirmText, setConfirmText] = useState('');

  const getTeamTagString = (team: Team) => {
    return team.tagNumber === 1 ? `[${team.tag}]` : `[${team.tag}#${team.tagNumber}]`;
  };

  const getTeamTagDisplay = (team: Team) => {
    if (team.tagNumber === 1) {
      return `[${team.tag}]`;
    }
    return (
      <>
        [{team.tag}
        <span className="opacity-40">#{team.tagNumber}</span>]
      </>
    );
  };

  const expectedText = `${getTeamTagString(team)} ${team.name}`;
  const isConfirmDisabled = confirmText !== expectedText;

  const handleConfirm = () => {
    if (!isConfirmDisabled) {
      onConfirm();
      setConfirmText('');
    }
  };

  const handleClose = () => {
    setConfirmText('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50"
      onClick={handleClose}
    >
      <div
        className="bg-gray-800 rounded-xl p-6 max-w-md w-full border-2 border-red-600 shadow-2xl shadow-red-600/20 relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4 pr-8">
          <span className="text-4xl">⚠️</span>
          <h2 className="text-2xl font-bold text-red-500">
            {t.teams.confirmDelete}
          </h2>
        </div>

        {/* Warning Message */}
        <div className="mb-6">
          <p className="text-gray-300 mb-3">
            {t.teams.confirmDeleteWarning}
          </p>
          <div className="p-3 bg-red-900/20 border border-red-700/30 rounded-lg">
            <p className="text-red-300 text-sm">
              {t.teams.deleteWarningPermanent}
            </p>
          </div>
        </div>

        {/* Team Info */}
        <div className="mb-4 p-3 bg-gray-700 rounded-lg">
          <div className="mb-1">
            <span className="text-white font-bold">
              {getTeamTagDisplay(team)} {team.name}
            </span>
          </div>
          <p className="text-sm text-gray-400">
            {team._count?.members || 0} {team._count?.members === 1 ? t.teams.member : t.teams.members}
          </p>
        </div>

        {/* Confirmation Input */}
        <div className="mb-6">
          <label className="block text-sm font-semibold text-gray-300 mb-2">
            {t.teams.deleteConfirmationLabel}
          </label>
          <input
            type="text"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder={expectedText}
            className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-red-500 font-mono text-sm"
          />
          <p className="text-xs text-gray-400 mt-1">
            {t.teams.deleteConfirmationHint.replace('{text}', expectedText)}
          </p>
        </div>

        {/* Buttons */}
        <div className="flex gap-3">
          <button
            onClick={handleClose}
            className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition-colors"
          >
            {t.teams.cancel}
          </button>
          <button
            onClick={handleConfirm}
            disabled={isConfirmDisabled}
            className="flex-1 px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-lg font-semibold transition-all transform hover:scale-105 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
          >
            {t.teams.deleteButton}
          </button>
        </div>
      </div>
    </div>
  );
}

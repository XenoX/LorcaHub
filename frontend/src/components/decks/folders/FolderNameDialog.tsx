import { useEffect, useState } from 'react';
import { useLanguage } from '../../../i18n/LanguageContext';

export const FOLDER_NAME_MAX_LENGTH = 50;

interface FolderNameDialogProps {
  isOpen: boolean;
  title: string;
  submitLabel: string;
  initialName?: string;
  isSubmitting?: boolean;
  onClose: () => void;
  onSubmit: (name: string) => void;
  /** Shown as a discreet link under the buttons when given */
  onDelete?: () => void;
  deleteLabel?: string;
}

/** Small modal asking for a folder name (create or rename). */
export function FolderNameDialog({
  isOpen,
  title,
  submitLabel,
  initialName = '',
  isSubmitting = false,
  onClose,
  onSubmit,
  onDelete,
  deleteLabel,
}: FolderNameDialogProps) {
  const { t } = useLanguage();
  const [name, setName] = useState(initialName);

  useEffect(() => {
    if (isOpen) setName(initialName);
  }, [isOpen, initialName]);

  if (!isOpen) return null;

  const trimmed = name.trim();
  const canSubmit = trimmed.length > 0 && !isSubmitting;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <form
        role="dialog"
        aria-label={title}
        className="bg-gray-800 rounded-lg p-6 max-w-sm w-full border-2 border-purple-500"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (canSubmit) onSubmit(trimmed);
        }}
      >
        <h2 className="text-xl font-bold text-purple-300 mb-4">{title}</h2>
        <label className="block text-sm text-gray-300 mb-1" htmlFor="deck-folder-name">
          {t.decks.folders.folderName}
        </label>
        <input
          id="deck-folder-name"
          autoFocus
          value={name}
          maxLength={FOLDER_NAME_MAX_LENGTH}
          placeholder={t.decks.folders.folderNamePlaceholder}
          onChange={(e) => setName(e.target.value)}
          className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-purple-500 mb-5"
        />
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition"
          >
            {t.common.cancel}
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitLabel}
          </button>
        </div>
        {onDelete && (
          <div className="flex justify-center mt-4">
            <button
              type="button"
              onClick={onDelete}
              className="text-xs text-gray-500 hover:text-red-400 hover:underline transition"
            >
              {deleteLabel}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}

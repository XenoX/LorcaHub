import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Folder, FolderPlus } from 'lucide-react';
import { useLanguage } from '../../../i18n/LanguageContext';
import { useToast } from '../../../contexts/ToastContext';
import { useApiError } from '../../../utils/apiErrors';
import { deckFolderService, deckFoldersQueryKey } from '../../../services/deckFolderService';
import type { DeckFolder, DeckFolderScope } from '../../../types/deck.types';
import { ConfirmDialog } from '../../common/ConfirmDialog';
import { FolderNameDialog } from './FolderNameDialog';
import { getApiErrorCode, invalidateDeckFolderQueries } from './folderQueries';

/** Filter value meaning "decks in no folder" (personal folders only) */
export const NO_FOLDER = 'none';

interface DeckFolderBarProps {
  scope: DeckFolderScope;
  /** Selected folder id, NO_FOLDER, or undefined for all decks */
  selectedFolderId: string | undefined;
  onSelect: (folderId: string | undefined) => void;
  /** Can create, rename and delete folders */
  canManage: boolean;
  /** Show the "No folder" chip */
  showNoFolder?: boolean;
}

/**
 * Row of folder chips above a deck grid: filters the list by folder and,
 * for those who can manage, creates / renames / deletes folders.
 */
export function DeckFolderBar({ scope, selectedFolderId, onSelect, canManage, showNoFolder = false }: DeckFolderBarProps) {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const { translateError } = useApiError();
  const queryClient = useQueryClient();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [folderToEdit, setFolderToEdit] = useState<DeckFolder | null>(null);
  const [folderToDelete, setFolderToDelete] = useState<DeckFolder | null>(null);

  const { data: folders = [] } = useQuery({
    queryKey: deckFoldersQueryKey(scope),
    queryFn: () => deckFolderService.list(scope),
  });

  const onError = (error: unknown) => {
    showToast(translateError(getApiErrorCode(error), t.decks.folders.updateError), 'error');
  };

  const createMutation = useMutation({
    mutationFn: (name: string) => deckFolderService.create(scope, name),
    // Stay on the current selection: the new folder just appears in the bar
    onSuccess: async () => {
      setIsCreateOpen(false);
      await invalidateDeckFolderQueries(queryClient);
    },
    onError,
  });

  const renameMutation = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => deckFolderService.rename(scope, id, name),
    onSuccess: async () => {
      setFolderToEdit(null);
      await invalidateDeckFolderQueries(queryClient);
    },
    onError,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deckFolderService.remove(scope, id),
    onSuccess: async (_data, id) => {
      setFolderToDelete(null);
      if (selectedFolderId === id) onSelect(undefined);
      await invalidateDeckFolderQueries(queryClient);
    },
    onError,
  });

  // Nothing to show to someone who can't create folders when there are none
  if (!canManage && folders.length === 0) return null;

  const chipClass = (active: boolean) =>
    `shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all border ${
      active
        ? 'bg-purple-600 border-purple-500 text-white shadow'
        : 'bg-gray-800 border-gray-700 text-gray-300 hover:text-white hover:border-gray-500'
    }`;

  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 overflow-x-auto pb-1" role="toolbar" aria-label={t.decks.folders.folders}>
        <button type="button" className={chipClass(!selectedFolderId)} aria-pressed={!selectedFolderId} onClick={() => onSelect(undefined)}>
          {t.decks.folders.all}
        </button>
        {showNoFolder && folders.length > 0 && (
          <button
            type="button"
            className={chipClass(selectedFolderId === NO_FOLDER)}
            aria-pressed={selectedFolderId === NO_FOLDER}
            onClick={() => onSelect(NO_FOLDER)}
          >
            {t.decks.folders.noFolder}
          </button>
        )}
        {folders.map((folder) => {
          const active = selectedFolderId === folder.id;
          return (
            <button
              key={folder.id}
              type="button"
              className={chipClass(active)}
              aria-pressed={active}
              // Clicking the selected folder again opens its edit popup
              title={canManage && active ? t.decks.folders.editFolder : undefined}
              onClick={() => (canManage && active ? setFolderToEdit(folder) : onSelect(folder.id))}
            >
              <Folder className="w-4 h-4" />
              <span className="max-w-[12rem] truncate">{folder.name}</span>
              <span className={`text-xs ${active ? 'text-purple-200' : 'text-gray-500'}`}>{folder.deckCount}</span>
            </button>
          );
        })}
        {canManage && (
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border border-dashed border-gray-600 text-gray-400 hover:text-purple-300 hover:border-purple-500 transition-all"
          >
            <FolderPlus className="w-4 h-4" />
            {t.decks.folders.newFolder}
          </button>
        )}
      </div>

      <FolderNameDialog
        isOpen={isCreateOpen}
        title={t.decks.folders.newFolder}
        submitLabel={t.decks.folders.create}
        isSubmitting={createMutation.isPending}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={(name) => createMutation.mutate(name)}
      />
      <FolderNameDialog
        isOpen={!!folderToEdit}
        title={t.decks.folders.editFolder}
        submitLabel={t.decks.folders.save}
        initialName={folderToEdit?.name}
        isSubmitting={renameMutation.isPending}
        onClose={() => setFolderToEdit(null)}
        onSubmit={(name) => folderToEdit && renameMutation.mutate({ id: folderToEdit.id, name })}
        onDelete={() => {
          setFolderToDelete(folderToEdit);
          setFolderToEdit(null);
        }}
        deleteLabel={t.decks.folders.deleteTitle}
      />
      <ConfirmDialog
        isOpen={!!folderToDelete}
        onClose={() => setFolderToDelete(null)}
        onConfirm={() => folderToDelete && deleteMutation.mutate(folderToDelete.id)}
        title={t.decks.folders.deleteTitle}
        message={t.decks.folders.deleteMessage.replace('{name}', folderToDelete?.name ?? '')}
        confirmLabel={t.decks.folders.delete}
        cancelLabel={t.common.cancel}
        variant="danger"
        confirmDisabled={deleteMutation.isPending}
      />
    </div>
  );
}

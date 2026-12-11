import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Folder, FolderPlus, Pencil, Trash2 } from 'lucide-react';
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
  const [folderToRename, setFolderToRename] = useState<DeckFolder | null>(null);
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
    onSuccess: async (folder) => {
      setIsCreateOpen(false);
      await invalidateDeckFolderQueries(queryClient);
      onSelect(folder.id);
    },
    onError,
  });

  const renameMutation = useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => deckFolderService.rename(scope, id, name),
    onSuccess: async () => {
      setFolderToRename(null);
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
            <div key={folder.id} className="shrink-0 flex items-center">
              <button type="button" className={chipClass(active)} aria-pressed={active} onClick={() => onSelect(folder.id)}>
                <Folder className="w-4 h-4" />
                <span className="max-w-[12rem] truncate">{folder.name}</span>
                <span className={`text-xs ${active ? 'text-purple-200' : 'text-gray-500'}`}>{folder.deckCount}</span>
              </button>
              {canManage && active && (
                <div className="flex items-center ml-1">
                  <button
                    type="button"
                    onClick={() => setFolderToRename(folder)}
                    className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg"
                    title={t.decks.folders.renameFolder}
                    aria-label={t.decks.folders.renameFolder}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setFolderToDelete(folder)}
                    className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg"
                    title={t.decks.folders.deleteTitle}
                    aria-label={t.decks.folders.deleteTitle}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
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
        isOpen={!!folderToRename}
        title={t.decks.folders.renameFolder}
        submitLabel={t.decks.folders.save}
        initialName={folderToRename?.name}
        isSubmitting={renameMutation.isPending}
        onClose={() => setFolderToRename(null)}
        onSubmit={(name) => folderToRename && renameMutation.mutate({ id: folderToRename.id, name })}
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

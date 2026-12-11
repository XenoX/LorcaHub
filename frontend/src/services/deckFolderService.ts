import { api } from './api';
import type { DeckFolder, DeckFolderScope } from '../types/deck.types';

const basePath = (scope: DeckFolderScope) =>
  scope.type === 'user' ? '/deck-folders' : `/teams/${scope.teamId}/deck-folders`;

/** React Query key of the folder list of a scope */
export const deckFoldersQueryKey = (scope: DeckFolderScope) =>
  ['deckFolders', scope.type === 'user' ? 'user' : scope.teamId] as const;

export const deckFolderService = {
  async list(scope: DeckFolderScope): Promise<DeckFolder[]> {
    const response = await api.get<DeckFolder[]>(basePath(scope));
    return response.data;
  },

  async create(scope: DeckFolderScope, name: string): Promise<DeckFolder> {
    const response = await api.post<DeckFolder>(basePath(scope), { name });
    return response.data;
  },

  async rename(scope: DeckFolderScope, folderId: string, name: string): Promise<DeckFolder> {
    const response = await api.patch<DeckFolder>(`${basePath(scope)}/${folderId}`, { name });
    return response.data;
  },

  async remove(scope: DeckFolderScope, folderId: string): Promise<void> {
    await api.delete(`${basePath(scope)}/${folderId}`);
  },

  /** Replace the folders of a deck within the scope */
  async setDeckFolders(scope: DeckFolderScope, deckId: string, folderIds: string[]): Promise<{ folderIds: string[] }> {
    const response = await api.put<{ folderIds: string[] }>(`${basePath(scope)}/decks/${deckId}`, { folderIds });
    return response.data;
  },
};

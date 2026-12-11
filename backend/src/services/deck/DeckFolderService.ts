import { prisma } from '../../config/database';
import { TeamService } from '../team/TeamService';

/** A folder belongs either to a user (personal) or to a team. */
export type DeckFolderScope = { type: 'user'; userId: string } | { type: 'team'; teamId: string };

export const MAX_FOLDERS_PER_SCOPE = 50;

const scopeWhere = (scope: DeckFolderScope) =>
  scope.type === 'user' ? { userId: scope.userId } : { teamId: scope.teamId };

const toDto = (folder: { id: string; name: string; order: number; _count: { items: number } }) => ({
  id: folder.id,
  name: folder.name,
  order: folder.order,
  deckCount: folder._count.items,
});

export class DeckFolderService {
  /**
   * Personal folders: only the owner. Team folders: MODERATOR+ of the team.
   * Throws UNAUTHORIZED otherwise.
   */
  private static async assertCanManage(scope: DeckFolderScope, actorId: string) {
    if (scope.type === 'user') {
      if (scope.userId !== actorId) throw new Error('UNAUTHORIZED');
      return;
    }
    if (!(await TeamService.canManageDeckFolders(scope.teamId, actorId))) {
      throw new Error('UNAUTHORIZED');
    }
  }

  private static async findFolderInScope(folderId: string, scope: DeckFolderScope) {
    const folder = await prisma.deckFolder.findFirst({
      where: { id: folderId, ...scopeWhere(scope) },
      select: { id: true },
    });
    if (!folder) throw new Error('FOLDER_NOT_FOUND');
    return folder;
  }

  static async listFolders(scope: DeckFolderScope, actorId: string) {
    if (scope.type === 'user') {
      if (scope.userId !== actorId) throw new Error('UNAUTHORIZED');
    } else if (!(await TeamService.isTeamMember(scope.teamId, actorId))) {
      throw new Error('NOT_A_TEAM_MEMBER');
    }

    const folders = await prisma.deckFolder.findMany({
      where: scopeWhere(scope),
      select: {
        id: true,
        name: true,
        order: true,
        // Team folders only count decks that are still visible to the team
        _count: {
          select: {
            items: scope.type === 'team' ? { where: { deck: { sharedWithTeam: true } } } : true,
          },
        },
      },
      orderBy: [{ order: 'asc' }, { createdAt: 'asc' }],
    });
    return folders.map(toDto);
  }

  static async createFolder(scope: DeckFolderScope, actorId: string, name: string) {
    await this.assertCanManage(scope, actorId);

    const count = await prisma.deckFolder.count({ where: scopeWhere(scope) });
    if (count >= MAX_FOLDERS_PER_SCOPE) throw new Error('FOLDER_LIMIT_REACHED');

    const folder = await prisma.deckFolder.create({
      data: { ...scopeWhere(scope), name: name.trim(), createdById: actorId, order: count },
      select: { id: true, name: true, order: true, _count: { select: { items: true } } },
    });
    return toDto(folder);
  }

  static async renameFolder(scope: DeckFolderScope, actorId: string, folderId: string, name: string) {
    await this.assertCanManage(scope, actorId);
    await this.findFolderInScope(folderId, scope);

    const folder = await prisma.deckFolder.update({
      where: { id: folderId },
      data: { name: name.trim() },
      select: { id: true, name: true, order: true, _count: { select: { items: true } } },
    });
    return toDto(folder);
  }

  /** Deleting a folder only removes the links; decks are kept. */
  static async deleteFolder(scope: DeckFolderScope, actorId: string, folderId: string) {
    await this.assertCanManage(scope, actorId);
    await this.findFolderInScope(folderId, scope);
    await prisma.deckFolder.delete({ where: { id: folderId } });
    return { success: true };
  }

  /**
   * Replace the folders of a deck within one scope (personal or one team).
   * Folders of other scopes are left untouched.
   */
  static async setDeckFolders(scope: DeckFolderScope, actorId: string, deckId: string, folderIds: string[]) {
    await this.assertCanManage(scope, actorId);

    const deck = await prisma.deck.findUnique({
      where: { id: deckId },
      select: { id: true, userId: true, sharedWithTeam: true },
    });
    if (!deck) throw new Error('DECK_NOT_FOUND');

    if (scope.type === 'user') {
      if (deck.userId !== actorId) throw new Error('UNAUTHORIZED');
    } else {
      // Only decks shared with the team by one of its members can go in team folders
      const ownerIsMember = await TeamService.isTeamMember(scope.teamId, deck.userId);
      if (!deck.sharedWithTeam || !ownerIsMember) throw new Error('DECK_NOT_IN_TEAM');
    }

    const uniqueIds = [...new Set(folderIds)];
    if (uniqueIds.length > 0) {
      const found = await prisma.deckFolder.count({ where: { id: { in: uniqueIds }, ...scopeWhere(scope) } });
      if (found !== uniqueIds.length) throw new Error('FOLDER_NOT_FOUND');
    }

    await prisma.$transaction([
      prisma.deckFolderItem.deleteMany({ where: { deckId, folder: scopeWhere(scope) } }),
      prisma.deckFolderItem.createMany({
        data: uniqueIds.map((folderId) => ({ folderId, deckId })),
        skipDuplicates: true,
      }),
    ]);

    return { folderIds: uniqueIds };
  }
}

import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockPrisma, mockTeamService } = vi.hoisted(() => ({
  mockPrisma: {
    deck: { findUnique: vi.fn() },
    deckFolder: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
      count: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    deckFolderItem: {
      deleteMany: vi.fn((args: unknown) => ({ op: 'deleteMany', args })),
      createMany: vi.fn((args: unknown) => ({ op: 'createMany', args })),
    },
    $transaction: vi.fn(async (ops: unknown[]) => ops),
  },
  mockTeamService: {
    canManageDeckFolders: vi.fn(),
    isTeamMember: vi.fn(),
  },
}));

vi.mock('../../config/database', () => ({ prisma: mockPrisma }));
vi.mock('../team/TeamService', () => ({ TeamService: mockTeamService }));

import { DeckFolderService, MAX_FOLDERS_PER_SCOPE } from './DeckFolderService';

const userScope = { type: 'user' as const, userId: 'user-1' };
const teamScope = { type: 'team' as const, teamId: 'team-1' };

describe('DeckFolderService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('listFolders', () => {
    it('returns personal folders with their deck count', async () => {
      mockPrisma.deckFolder.findMany.mockResolvedValue([
        { id: 'f1', name: 'Aggro', order: 0, _count: { items: 3 } },
      ]);

      const result = await DeckFolderService.listFolders(userScope, 'user-1');

      expect(result).toEqual([{ id: 'f1', name: 'Aggro', order: 0, deckCount: 3 }]);
      expect(mockPrisma.deckFolder.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: 'user-1' } })
      );
    });

    it("refuses to list someone else's personal folders", async () => {
      await expect(DeckFolderService.listFolders(userScope, 'user-2')).rejects.toThrow('UNAUTHORIZED');
    });

    it('lets any team member list team folders', async () => {
      mockTeamService.isTeamMember.mockResolvedValue(true);
      mockPrisma.deckFolder.findMany.mockResolvedValue([]);

      await expect(DeckFolderService.listFolders(teamScope, 'member')).resolves.toEqual([]);
      expect(mockPrisma.deckFolder.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { teamId: 'team-1' } })
      );
    });

    it('refuses team folders to non-members', async () => {
      mockTeamService.isTeamMember.mockResolvedValue(false);
      await expect(DeckFolderService.listFolders(teamScope, 'outsider')).rejects.toThrow('NOT_A_TEAM_MEMBER');
    });
  });

  describe('createFolder', () => {
    it('creates a personal folder at the end of the list', async () => {
      mockPrisma.deckFolder.count.mockResolvedValue(2);
      mockPrisma.deckFolder.create.mockResolvedValue({ id: 'f3', name: 'Control', order: 2, _count: { items: 0 } });

      const result = await DeckFolderService.createFolder(userScope, 'user-1', '  Control ');

      expect(result).toEqual({ id: 'f3', name: 'Control', order: 2, deckCount: 0 });
      expect(mockPrisma.deckFolder.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { userId: 'user-1', name: 'Control', createdById: 'user-1', order: 2 },
        })
      );
    });

    it('refuses past the folder limit', async () => {
      mockPrisma.deckFolder.count.mockResolvedValue(MAX_FOLDERS_PER_SCOPE);
      await expect(DeckFolderService.createFolder(userScope, 'user-1', 'One more')).rejects.toThrow(
        'FOLDER_LIMIT_REACHED'
      );
      expect(mockPrisma.deckFolder.create).not.toHaveBeenCalled();
    });

    it('refuses team folders to members below MODERATOR', async () => {
      mockTeamService.canManageDeckFolders.mockResolvedValue(false);
      await expect(DeckFolderService.createFolder(teamScope, 'member', 'Team')).rejects.toThrow('UNAUTHORIZED');
      expect(mockPrisma.deckFolder.create).not.toHaveBeenCalled();
    });

    it('lets a MODERATOR+ create a team folder', async () => {
      mockTeamService.canManageDeckFolders.mockResolvedValue(true);
      mockPrisma.deckFolder.count.mockResolvedValue(0);
      mockPrisma.deckFolder.create.mockResolvedValue({ id: 'tf', name: 'Team', order: 0, _count: { items: 0 } });

      await DeckFolderService.createFolder(teamScope, 'mod', 'Team');

      expect(mockTeamService.canManageDeckFolders).toHaveBeenCalledWith('team-1', 'mod');
      expect(mockPrisma.deckFolder.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: { teamId: 'team-1', name: 'Team', createdById: 'mod', order: 0 } })
      );
    });
  });

  describe('renameFolder / deleteFolder', () => {
    it('refuses a folder outside the scope', async () => {
      mockPrisma.deckFolder.findFirst.mockResolvedValue(null);
      await expect(DeckFolderService.renameFolder(userScope, 'user-1', 'other', 'x')).rejects.toThrow(
        'FOLDER_NOT_FOUND'
      );
      expect(mockPrisma.deckFolder.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 'other', userId: 'user-1' } })
      );
    });

    it('deletes a folder of the scope', async () => {
      mockPrisma.deckFolder.findFirst.mockResolvedValue({ id: 'f1' });
      await expect(DeckFolderService.deleteFolder(userScope, 'user-1', 'f1')).resolves.toEqual({ success: true });
      expect(mockPrisma.deckFolder.delete).toHaveBeenCalledWith({ where: { id: 'f1' } });
    });
  });

  describe('setDeckFolders', () => {
    it("refuses to file someone else's deck in a personal folder", async () => {
      mockPrisma.deck.findUnique.mockResolvedValue({ id: 'd1', userId: 'user-2', sharedWithTeam: true });
      await expect(DeckFolderService.setDeckFolders(userScope, 'user-1', 'd1', ['f1'])).rejects.toThrow(
        'UNAUTHORIZED'
      );
    });

    it('refuses folders that are not in the scope', async () => {
      mockPrisma.deck.findUnique.mockResolvedValue({ id: 'd1', userId: 'user-1', sharedWithTeam: true });
      mockPrisma.deckFolder.count.mockResolvedValue(1);
      await expect(DeckFolderService.setDeckFolders(userScope, 'user-1', 'd1', ['f1', 'foreign'])).rejects.toThrow(
        'FOLDER_NOT_FOUND'
      );
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it('replaces the deck folders of the scope only', async () => {
      mockPrisma.deck.findUnique.mockResolvedValue({ id: 'd1', userId: 'user-1', sharedWithTeam: true });
      mockPrisma.deckFolder.count.mockResolvedValue(2);

      const result = await DeckFolderService.setDeckFolders(userScope, 'user-1', 'd1', ['f1', 'f2', 'f1']);

      expect(result).toEqual({ folderIds: ['f1', 'f2'] });
      expect(mockPrisma.deckFolderItem.deleteMany).toHaveBeenCalledWith({
        where: { deckId: 'd1', folder: { userId: 'user-1' } },
      });
      expect(mockPrisma.deckFolderItem.createMany).toHaveBeenCalledWith({
        data: [
          { folderId: 'f1', deckId: 'd1' },
          { folderId: 'f2', deckId: 'd1' },
        ],
        skipDuplicates: true,
      });
    });

    it('empties the deck folders when given an empty list', async () => {
      mockPrisma.deck.findUnique.mockResolvedValue({ id: 'd1', userId: 'user-1', sharedWithTeam: true });

      await DeckFolderService.setDeckFolders(userScope, 'user-1', 'd1', []);

      expect(mockPrisma.deckFolder.count).not.toHaveBeenCalled();
      expect(mockPrisma.deckFolderItem.createMany).toHaveBeenCalledWith({ data: [], skipDuplicates: true });
    });

    it('refuses a deck not shared with the team', async () => {
      mockTeamService.canManageDeckFolders.mockResolvedValue(true);
      mockTeamService.isTeamMember.mockResolvedValue(true);
      mockPrisma.deck.findUnique.mockResolvedValue({ id: 'd1', userId: 'member', sharedWithTeam: false });

      await expect(DeckFolderService.setDeckFolders(teamScope, 'mod', 'd1', ['tf'])).rejects.toThrow(
        'DECK_NOT_IN_TEAM'
      );
    });

    it("refuses a deck whose owner isn't in the team", async () => {
      mockTeamService.canManageDeckFolders.mockResolvedValue(true);
      mockTeamService.isTeamMember.mockResolvedValue(false);
      mockPrisma.deck.findUnique.mockResolvedValue({ id: 'd1', userId: 'outsider', sharedWithTeam: true });

      await expect(DeckFolderService.setDeckFolders(teamScope, 'mod', 'd1', ['tf'])).rejects.toThrow(
        'DECK_NOT_IN_TEAM'
      );
    });

    it("lets a MODERATOR+ file another member's shared deck", async () => {
      mockTeamService.canManageDeckFolders.mockResolvedValue(true);
      mockTeamService.isTeamMember.mockResolvedValue(true);
      mockPrisma.deck.findUnique.mockResolvedValue({ id: 'd1', userId: 'member', sharedWithTeam: true });
      mockPrisma.deckFolder.count.mockResolvedValue(1);

      await DeckFolderService.setDeckFolders(teamScope, 'mod', 'd1', ['tf']);

      expect(mockPrisma.deckFolderItem.deleteMany).toHaveBeenCalledWith({
        where: { deckId: 'd1', folder: { teamId: 'team-1' } },
      });
    });

    it('refuses a plain member on team folders', async () => {
      mockTeamService.canManageDeckFolders.mockResolvedValue(false);
      await expect(DeckFolderService.setDeckFolders(teamScope, 'member', 'd1', [])).rejects.toThrow('UNAUTHORIZED');
      expect(mockPrisma.deck.findUnique).not.toHaveBeenCalled();
    });
  });
});

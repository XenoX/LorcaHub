import { prisma } from '../../config/database';
import { DuelSocketService } from './DuelSocketService';
import { DuelRoomService } from './DuelRoomService';
import { DuelRoomStatus } from '@prisma/client';

const MAX_MESSAGE_LENGTH = 500;
const MESSAGES_PER_PAGE = 50;

export interface DuelChatMessageDto {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatar: string | null;
  content: string;
  createdAt: Date;
}

export class DuelChatService {
  /**
   * Send a chat message in a duel room
   * Only players can send messages (spectators are read-only)
   */
  static async sendMessage(
    roomId: string,
    senderId: string,
    content: string
  ): Promise<DuelChatMessageDto> {
    // Validate message content
    const trimmedContent = content.trim();
    if (!trimmedContent) {
      throw new Error('MESSAGE_EMPTY');
    }
    if (trimmedContent.length > MAX_MESSAGE_LENGTH) {
      throw new Error('MESSAGE_TOO_LONG');
    }

    // Get room and verify sender is a player
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
      select: {
        id: true,
        hostId: true,
        guestId: true,
        status: true,
      },
    });

    if (!room) {
      throw new Error('ROOM_NOT_FOUND');
    }

    // Only players can send messages
    if (room.hostId !== senderId && room.guestId !== senderId) {
      throw new Error('NOT_AUTHORIZED');
    }

    // Check room is still active
    if (
      room.status === DuelRoomStatus.COMPLETED ||
      room.status === DuelRoomStatus.ABANDONED
    ) {
      throw new Error('ROOM_CLOSED');
    }

    // Get sender info
    const sender = await prisma.user.findUnique({
      where: { id: senderId },
      select: { id: true, username: true, discordUsername: true, avatar: true },
    });

    if (!sender) {
      throw new Error('USER_NOT_FOUND');
    }

    // Create message
    const message = await prisma.duelChatMessage.create({
      data: {
        roomId,
        senderId,
        content: trimmedContent,
      },
    });

    // Update room activity timestamp
    await DuelRoomService.updateActivity(roomId);

    const formattedMessage: DuelChatMessageDto = {
      id: message.id,
      senderId: sender.id,
      senderName: sender.username || sender.discordUsername || 'Unknown',
      senderAvatar: sender.avatar,
      content: message.content,
      createdAt: message.createdAt,
    };

    // Emit via Socket.IO
    DuelSocketService.emitChatMessage(roomId, {
      id: formattedMessage.id,
      senderId: formattedMessage.senderId,
      senderName: formattedMessage.senderName,
      senderAvatar: formattedMessage.senderAvatar,
      content: formattedMessage.content,
      createdAt: formattedMessage.createdAt,
    });

    return formattedMessage;
  }

  /**
   * Get chat messages for a room with pagination
   */
  static async getMessages(
    roomId: string,
    userId: string,
    cursor?: string,
    limit: number = MESSAGES_PER_PAGE
  ): Promise<{
    messages: DuelChatMessageDto[];
    nextCursor: string | null;
    hasMore: boolean;
  }> {
    // Verify user has access to room (player or spectator)
    const room = await prisma.duelRoom.findUnique({
      where: { id: roomId },
      include: {
        spectators: {
          where: { userId },
          select: { id: true },
        },
      },
    });

    if (!room) {
      throw new Error('ROOM_NOT_FOUND');
    }

    const isPlayer = room.hostId === userId || room.guestId === userId;
    const isSpectator = room.spectators.length > 0;
    const canViewAsPublic = room.allowSpectators; // Public rooms allow anyone to view

    if (!isPlayer && !isSpectator && !canViewAsPublic) {
      throw new Error('NOT_AUTHORIZED');
    }

    // Build query
    const queryLimit = limit + 1; // Fetch one extra to check if there are more
    const messages = await prisma.duelChatMessage.findMany({
      where: {
        roomId,
        ...(cursor && { createdAt: { lt: new Date(cursor) } }),
      },
      include: {
        sender: {
          select: { id: true, username: true, discordUsername: true, avatar: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: queryLimit,
    });

    const hasMore = messages.length > limit;
    const resultMessages = hasMore ? messages.slice(0, -1) : messages;

    const formattedMessages: DuelChatMessageDto[] = resultMessages.map((msg) => ({
      id: msg.id,
      senderId: msg.sender.id,
      senderName: msg.sender.username || msg.sender.discordUsername || 'Unknown',
      senderAvatar: msg.sender.avatar,
      content: msg.content,
      createdAt: msg.createdAt,
    }));

    // Reverse to get chronological order
    formattedMessages.reverse();

    return {
      messages: formattedMessages,
      nextCursor: hasMore
        ? resultMessages[resultMessages.length - 1].createdAt.toISOString()
        : null,
      hasMore,
    };
  }

  /**
   * Get recent messages (for initial load)
   */
  static async getRecentMessages(
    roomId: string,
    userId: string,
    limit: number = MESSAGES_PER_PAGE
  ): Promise<DuelChatMessageDto[]> {
    const result = await this.getMessages(roomId, userId, undefined, limit);
    return result.messages;
  }
}

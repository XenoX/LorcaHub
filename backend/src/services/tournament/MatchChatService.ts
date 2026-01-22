import { prisma } from '../../config/database';
import { TournamentSocketService } from './TournamentSocketService';
import { TournamentMatchStatus } from '@prisma/client';

/**
 * Match Chat Service
 * Handles chat messages between match opponents
 */
export class MatchChatService {
  /**
   * Get chat messages for a match (with pagination)
   */
  static async getMessages(matchId: string, userId: string, limit = 50, before?: string) {
    // Verify user is part of the match
    const match = await prisma.tournamentMatch.findUnique({
      where: { id: matchId },
      select: { player1Id: true, player2Id: true, tournamentId: true },
    });

    if (!match) {
      throw new Error('MATCH_NOT_FOUND');
    }

    // Get user's participant ID for this tournament
    // (player1Id and player2Id are participantIds, not userIds)
    const participant = await prisma.tournamentParticipant.findFirst({
      where: { tournamentId: match.tournamentId, userId },
    });

    if (!participant || (match.player1Id !== participant.id && match.player2Id !== participant.id)) {
      throw new Error('NOT_A_PLAYER_IN_MATCH');
    }

    // Build where clause
    const whereClause: { matchId: string; createdAt?: { lt: Date } } = { matchId };
    if (before) {
      whereClause.createdAt = { lt: new Date(before) };
    }

    // Fetch messages
    const messages = await prisma.matchChatMessage.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        sender: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
      },
    });

    // Return in chronological order
    return messages.reverse();
  }

  /**
   * Send a chat message
   */
  static async sendMessage(matchId: string, userId: string, content: string) {
    // Validate content
    const trimmedContent = content.trim();
    if (!trimmedContent || trimmedContent.length > 500) {
      throw new Error('INVALID_MESSAGE_CONTENT');
    }

    // Verify match exists and get details
    const match = await prisma.tournamentMatch.findUnique({
      where: { id: matchId },
      select: {
        id: true,
        player1Id: true,
        player2Id: true,
        status: true,
        tournamentId: true,
      },
    });

    if (!match) {
      throw new Error('MATCH_NOT_FOUND');
    }

    // Get user's participant ID for this tournament
    // (player1Id and player2Id are participantIds, not userIds)
    const participant = await prisma.tournamentParticipant.findFirst({
      where: { tournamentId: match.tournamentId, userId },
    });

    // Verify user is a player in this match
    if (!participant || (match.player1Id !== participant.id && match.player2Id !== participant.id)) {
      throw new Error('NOT_A_PLAYER_IN_MATCH');
    }

    // Allow chat for active matches and completed matches (PENDING, IN_PROGRESS, or COMPLETED)
    if (
      match.status !== TournamentMatchStatus.PENDING &&
      match.status !== TournamentMatchStatus.IN_PROGRESS &&
      match.status !== TournamentMatchStatus.COMPLETED
    ) {
      throw new Error('MATCH_NOT_ACTIVE');
    }

    // Create the message
    const message = await prisma.matchChatMessage.create({
      data: {
        matchId,
        senderId: userId,
        content: trimmedContent,
      },
      include: {
        sender: {
          select: {
            id: true,
            username: true,
            discordUsername: true,
            avatar: true,
          },
        },
      },
    });

    // Emit via Socket.io
    TournamentSocketService.emitMatchChatMessage(match.tournamentId, matchId, message);

    return message;
  }
}

import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from './env';
import { prisma } from './database';

export interface AuthenticatedSocket extends Socket {
  userId?: string;
  userRole?: string;
}

/**
 * Setup Socket.io authentication middleware
 */
export function setupSocketAuth(io: Server) {
  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth.token;

      if (!token) {
        return next(new Error('AUTHENTICATION_REQUIRED'));
      }

      // Verify JWT token
      const decoded = jwt.verify(token, env.JWT_SECRET) as { userId: string };

      // Verify user exists
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, role: true },
      });

      if (!user) {
        return next(new Error('USER_NOT_FOUND'));
      }

      // Attach user info to socket
      socket.userId = user.id;
      socket.userRole = user.role;

      next();
    } catch (error) {
      console.error('Socket authentication error:', error);
      next(new Error('INVALID_TOKEN'));
    }
  });
}

/**
 * Setup Socket.io connection handler
 */
export function setupSocketHandlers(io: Server) {
  io.on('connection', (socket: AuthenticatedSocket) => {

    // Join user's personal room
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
    }

    // Handle tournament room join
    socket.on('tournament:join', async (tournamentId: string) => {
      try {
        // Verify tournament exists
        const tournament = await prisma.tournament.findUnique({
          where: { id: tournamentId },
          include: {
            participants: {
              where: { userId: socket.userId },
            },
            staff: {
              where: { userId: socket.userId },
            },
          },
        });

        if (!tournament) {
          socket.emit('error', { message: 'TOURNAMENT_NOT_FOUND' });
          return;
        }

        // Join main tournament room (public access)
        socket.join(`tournament:${tournamentId}`);

        // Join participant room if user is a participant
        const isParticipant = tournament.participants.length > 0;
        if (isParticipant) {
          socket.join(`tournament:${tournamentId}:participant`);
        }

        // Join admin room if user can manage tournament (creator, staff member, or LH ADMIN)
        const canManage =
          tournament.creatorId === socket.userId ||
          tournament.staff.length > 0 ||
          socket.userRole === 'ADMIN';

        if (canManage) {
          socket.join(`tournament:${tournamentId}:admin`);
        }

        socket.emit('tournament:joined', { tournamentId });
      } catch (error) {
        console.error('Error joining tournament:', error);
        socket.emit('error', { message: 'JOIN_TOURNAMENT_FAILED' });
      }
    });

    // Handle tournament room leave
    socket.on('tournament:leave', (tournamentId: string) => {
      socket.leave(`tournament:${tournamentId}`);
      socket.leave(`tournament:${tournamentId}:participant`);
      socket.leave(`tournament:${tournamentId}:admin`);
    });

    socket.on('disconnect', () => {
      // Socket disconnected
    });
  });
}

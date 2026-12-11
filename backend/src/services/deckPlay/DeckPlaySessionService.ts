import { prisma } from '../../config/database';
import type { DeckPlaySession, DeckPlayMatch, DeckPlayGame } from '@prisma/client';

interface DeckSnapshot {
  deckCards: Array<{
    cardId: string;
    quantity: number;
    isSideboard: boolean;
  }>;
  colors: string[];
  format: string;
  name: string;
}

interface MatchWithGames extends DeckPlayMatch {
  games: DeckPlayGame[];
}

interface SessionWithMatches extends DeckPlaySession {
  matches: MatchWithGames[];
  _count?: {
    matches: number;
  };
}

interface DeckDiffCard {
  cardId: string;
  quantity: number;
  card?: any;
}

interface DeckDiff {
  added: DeckDiffCard[];
  removed: DeckDiffCard[];
  modified: Array<DeckDiffCard & { oldQuantity: number; newQuantity: number }>;
  isInitialDeck?: boolean;
}

export class DeckPlaySessionService {
  /**
   * Check if user has write access to a deck (owner or team member if shared)
   */
  static async hasWriteAccess(deckId: string, userId: string): Promise<boolean> {
    const deck = await prisma.deck.findUnique({
      where: { id: deckId },
      select: { userId: true, sharedWithTeam: true },
    });

    if (!deck) {
      return false;
    }

    // Owner always has access
    if (deck.userId === userId) {
      return true;
    }

    // If deck is shared with team, check team membership
    if (deck.sharedWithTeam) {
      const sharedTeam = await prisma.teamMember.findFirst({
        where: {
          userId,
          team: {
            members: {
              some: {
                userId: deck.userId,
              },
            },
          },
        },
      });

      return !!sharedTeam;
    }

    return false;
  }

  /**
   * Create a deck snapshot for a session
   */
  private static async createDeckSnapshot(deckId: string): Promise<DeckSnapshot> {
    const deck = await prisma.deck.findUnique({
      where: { id: deckId },
      include: {
        deckCards: {
          select: {
            cardId: true,
            quantity: true,
            isSideboard: true,
          },
        },
      },
    });

    if (!deck) {
      throw new Error('Deck not found');
    }

    // Lists are not played: no sessions, no duel tracking
    if (deck.kind === 'LIST') {
      throw new Error('A list cannot be played');
    }

    return {
      deckCards: deck.deckCards,
      colors: deck.colors,
      format: deck.format,
      name: deck.name,
    };
  }

  /**
   * Create a new play session
   */
  static async createSession(
    deckId: string,
    userId: string,
    data: {
      name: string;
      description?: string;
    }
  ): Promise<SessionWithMatches> {
    // Verify deck access (owner or team member if shared)
    const hasAccess = await this.hasWriteAccess(deckId, userId);

    if (!hasAccess) {
      const deck = await prisma.deck.findUnique({
        where: { id: deckId },
        select: { id: true },
      });

      if (!deck) {
        throw new Error('Deck not found');
      }

      throw new Error('You do not have access to this deck');
    }

    // Create snapshot
    const snapshot = await this.createDeckSnapshot(deckId);

    // Create session
    const session = await prisma.deckPlaySession.create({
      data: {
        deckId,
        name: data.name,
        description: data.description,
        deckSnapshot: snapshot as any,
      },
      include: {
        matches: {
          orderBy: { createdAt: 'desc' },
          include: {
            games: {
              orderBy: { gameNumber: 'asc' },
            },
            createdBy: {
              select: { id: true, username: true, discordUsername: true },
            },
          },
        },
        _count: {
          select: { matches: true },
        },
      },
    });

    return session;
  }

  /**
   * Get all sessions for a deck
   */
  static async getSessions(
    deckId: string,
    userId: string
  ): Promise<SessionWithMatches[]> {
    // Verify deck ownership or team membership
    const deck = await prisma.deck.findUnique({
      where: { id: deckId },
      select: { userId: true, sharedWithTeam: true },
    });

    if (!deck) {
      throw new Error('Deck not found');
    }

    // Check if user is owner or team member with access
    if (deck.userId !== userId) {
      // If deck is shared with team, check team membership
      if (deck.sharedWithTeam) {
        const sharedTeam = await prisma.teamMember.findFirst({
          where: {
            userId,
            team: {
              members: {
                some: {
                  userId: deck.userId,
                },
              },
            },
          },
        });

        if (!sharedTeam) {
          throw new Error('You do not have access to this deck');
        }
      } else {
        throw new Error('You do not have access to this deck');
      }
    }

    const sessions = await prisma.deckPlaySession.findMany({
      where: { deckId },
      include: {
        matches: {
          orderBy: { createdAt: 'desc' },
          include: {
            games: {
              orderBy: { gameNumber: 'asc' },
            },
            createdBy: {
              select: { id: true, username: true, discordUsername: true },
            },
          },
        },
        _count: {
          select: { matches: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return sessions;
  }

  /**
   * Get a single session by ID
   */
  static async getSession(
    sessionId: string,
    userId: string
  ): Promise<SessionWithMatches> {
    const session = await prisma.deckPlaySession.findUnique({
      where: { id: sessionId },
      include: {
        deck: {
          select: { userId: true, sharedWithTeam: true },
        },
        matches: {
          orderBy: { createdAt: 'desc' },
          include: {
            games: {
              orderBy: { gameNumber: 'asc' },
            },
            createdBy: {
              select: { id: true, username: true, discordUsername: true },
            },
          },
        },
        _count: {
          select: { matches: true },
        },
      },
    });

    if (!session) {
      throw new Error('Session not found');
    }

    // Check if user is owner or team member with access
    if (session.deck.userId !== userId) {
      // If deck is shared with team, check team membership
      if (session.deck.sharedWithTeam) {
        const sharedTeam = await prisma.teamMember.findFirst({
          where: {
            userId,
            team: {
              members: {
                some: {
                  userId: session.deck.userId,
                },
              },
            },
          },
        });

        if (!sharedTeam) {
          throw new Error('You do not have access to this session');
        }
      } else {
        throw new Error('You do not have access to this session');
      }
    }

    return session as SessionWithMatches;
  }

  /**
   * Update a session
   */
  static async updateSession(
    sessionId: string,
    userId: string,
    data: {
      name?: string;
      description?: string;
    }
  ): Promise<SessionWithMatches> {
    // Verify ownership
    const session = await this.getSession(sessionId, userId);

    const updated = await prisma.deckPlaySession.update({
      where: { id: sessionId },
      data: {
        name: data.name,
        description: data.description,
      },
      include: {
        matches: {
          orderBy: { createdAt: 'desc' },
          include: {
            games: {
              orderBy: { gameNumber: 'asc' },
            },
            createdBy: {
              select: { id: true, username: true, discordUsername: true },
            },
          },
        },
        _count: {
          select: { matches: true },
        },
      },
    });

    return updated;
  }

  /**
   * Delete a session
   */
  static async deleteSession(sessionId: string, userId: string): Promise<void> {
    // Verify ownership
    await this.getSession(sessionId, userId);

    await prisma.deckPlaySession.delete({
      where: { id: sessionId },
    });
  }

  /**
   * Get deck diff between current session and previous session
   */
  static async getDeckDiff(
    sessionId: string,
    userId: string
  ): Promise<DeckDiff | null> {
    const session = await this.getSession(sessionId, userId);

    // Get previous session (by creation date)
    const previousSession = await prisma.deckPlaySession.findFirst({
      where: {
        deckId: session.deckId,
        createdAt: {
          lt: session.createdAt,
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const currentSnapshot = session.deckSnapshot as unknown as DeckSnapshot;

    // No previous session = show full deck as "initial deck"
    if (!previousSession) {
      const initialDeck: DeckDiffCard[] = currentSnapshot.deckCards
        .filter((card) => !card.isSideboard)
        .map((card) => ({ cardId: card.cardId, quantity: card.quantity }));

      if (initialDeck.length === 0) {
        return null;
      }

      return {
        added: initialDeck,
        removed: [],
        modified: [],
        isInitialDeck: true,
      };
    }

    const previousSnapshot = previousSession.deckSnapshot as unknown as DeckSnapshot;

    // Build card maps for comparison
    const currentCards = new Map<string, number>();
    const previousCards = new Map<string, number>();

    currentSnapshot.deckCards
      .filter((card) => !card.isSideboard)
      .forEach((card) => {
        currentCards.set(card.cardId, card.quantity);
      });

    previousSnapshot.deckCards
      .filter((card) => !card.isSideboard)
      .forEach((card) => {
        previousCards.set(card.cardId, card.quantity);
      });

    const added: DeckDiffCard[] = [];
    const removed: DeckDiffCard[] = [];
    const modified: Array<DeckDiffCard & { oldQuantity: number; newQuantity: number }> = [];

    // Find added and modified cards
    for (const [cardId, quantity] of currentCards) {
      const prevQuantity = previousCards.get(cardId);
      if (prevQuantity === undefined) {
        // Card was added
        added.push({ cardId, quantity });
      } else if (prevQuantity !== quantity) {
        // Quantity changed
        modified.push({
          cardId,
          quantity,
          oldQuantity: prevQuantity,
          newQuantity: quantity,
        });
      }
    }

    // Find removed cards
    for (const [cardId, quantity] of previousCards) {
      if (!currentCards.has(cardId)) {
        removed.push({ cardId, quantity });
      }
    }

    // If no changes, return null
    if (added.length === 0 && removed.length === 0 && modified.length === 0) {
      return null;
    }

    // Fetch card data
    const allCardIds = [
      ...added.map((c) => c.cardId),
      ...removed.map((c) => c.cardId),
      ...modified.map((c) => c.cardId),
    ];

    const cards = await prisma.card.findMany({
      where: { id: { in: allCardIds } },
      include: {
        translations: {
          where: { language: 'fr' },
          take: 1,
        },
      },
    });

    const cardMap = new Map(cards.map((c) => [c.id, c]));

    // Attach card data to diff
    added.forEach((item) => {
      item.card = cardMap.get(item.cardId);
    });
    removed.forEach((item) => {
      item.card = cardMap.get(item.cardId);
    });
    modified.forEach((item) => {
      item.card = cardMap.get(item.cardId);
    });

    return { added, removed, modified };
  }

  /**
   * Get all sessions for a deck by share token (public access)
   */
  static async getSessionsByShareToken(shareToken: string): Promise<SessionWithMatches[]> {
    // Find deck by share token
    const deck = await prisma.deck.findUnique({
      where: { sessionsShareToken: shareToken },
      select: { id: true },
    });

    if (!deck) {
      throw new Error('Invalid share token');
    }

    const sessions = await prisma.deckPlaySession.findMany({
      where: { deckId: deck.id },
      include: {
        matches: {
          orderBy: { createdAt: 'desc' },
          include: {
            games: {
              orderBy: { gameNumber: 'asc' },
            },
            createdBy: {
              select: { id: true, username: true, discordUsername: true },
            },
          },
        },
        _count: {
          select: { matches: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return sessions;
  }

  /**
   * Get a single session by share token (public access)
   */
  static async getSessionByShareToken(
    sessionId: string,
    shareToken: string
  ): Promise<SessionWithMatches> {
    // Find deck by share token
    const deck = await prisma.deck.findUnique({
      where: { sessionsShareToken: shareToken },
      select: { id: true },
    });

    if (!deck) {
      throw new Error('Invalid share token');
    }

    const session = await prisma.deckPlaySession.findUnique({
      where: { id: sessionId },
      include: {
        matches: {
          orderBy: { createdAt: 'desc' },
          include: {
            games: {
              orderBy: { gameNumber: 'asc' },
            },
            createdBy: {
              select: { id: true, username: true, discordUsername: true },
            },
          },
        },
        _count: {
          select: { matches: true },
        },
      },
    });

    if (!session) {
      throw new Error('Session not found');
    }

    // Verify session belongs to the deck
    if (session.deckId !== deck.id) {
      throw new Error('Session does not belong to this deck');
    }

    return session as SessionWithMatches;
  }

  /**
   * Get deck diff between current session and previous session (public access via share token)
   */
  static async getDeckDiffByShareToken(
    sessionId: string,
    shareToken: string
  ): Promise<DeckDiff | null> {
    // Find deck by share token
    const deck = await prisma.deck.findUnique({
      where: { sessionsShareToken: shareToken },
      select: { id: true },
    });

    if (!deck) {
      throw new Error('Invalid share token');
    }

    // Get the session
    const session = await prisma.deckPlaySession.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      throw new Error('Session not found');
    }

    // Verify session belongs to the deck
    if (session.deckId !== deck.id) {
      throw new Error('Session does not belong to this deck');
    }

    // Get previous session (by creation date)
    const previousSession = await prisma.deckPlaySession.findFirst({
      where: {
        deckId: session.deckId,
        createdAt: {
          lt: session.createdAt,
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const currentSnapshot = session.deckSnapshot as unknown as DeckSnapshot;

    // No previous session = show full deck as "initial deck"
    if (!previousSession) {
      const initialDeck: DeckDiffCard[] = currentSnapshot.deckCards
        .filter((card) => !card.isSideboard)
        .map((card) => ({ cardId: card.cardId, quantity: card.quantity }));

      if (initialDeck.length === 0) {
        return null;
      }

      return {
        added: initialDeck,
        removed: [],
        modified: [],
        isInitialDeck: true,
      };
    }

    const previousSnapshot = previousSession.deckSnapshot as unknown as DeckSnapshot;

    // Build card maps for comparison
    const currentCards = new Map<string, number>();
    const previousCards = new Map<string, number>();

    currentSnapshot.deckCards
      .filter((card) => !card.isSideboard)
      .forEach((card) => {
        currentCards.set(card.cardId, card.quantity);
      });

    previousSnapshot.deckCards
      .filter((card) => !card.isSideboard)
      .forEach((card) => {
        previousCards.set(card.cardId, card.quantity);
      });

    const added: DeckDiffCard[] = [];
    const removed: DeckDiffCard[] = [];
    const modified: Array<DeckDiffCard & { oldQuantity: number; newQuantity: number }> = [];

    // Find added and modified cards
    for (const [cardId, quantity] of currentCards) {
      const prevQuantity = previousCards.get(cardId);
      if (prevQuantity === undefined) {
        added.push({ cardId, quantity });
      } else if (prevQuantity !== quantity) {
        modified.push({
          cardId,
          quantity,
          oldQuantity: prevQuantity,
          newQuantity: quantity,
        });
      }
    }

    // Find removed cards
    for (const [cardId, quantity] of previousCards) {
      if (!currentCards.has(cardId)) {
        removed.push({ cardId, quantity });
      }
    }

    // If no changes, return null
    if (added.length === 0 && removed.length === 0 && modified.length === 0) {
      return null;
    }

    return { added, removed, modified };
  }
}

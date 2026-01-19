import { useState, useCallback, useRef, useEffect } from 'react';
import type { DuelChatMessage } from '../types/duel.types';
import * as duelService from '../services/duelService';

interface UseDuelChatOptions {
  roomId: string;
  isSpectator?: boolean;
  onError?: (error: string) => void;
}

export function useDuelChat({ roomId, isSpectator = false, onError }: UseDuelChatOptions) {
  const [messages, setMessages] = useState<DuelChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Fetch initial messages
  const fetchMessages = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await duelService.getChatMessages(roomId);
      setMessages(response.messages);
      setHasMore(response.hasMore);
      setNextCursor(response.nextCursor);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch messages';
      onError?.(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [roomId, onError]);

  // Load more messages (pagination)
  const loadMore = useCallback(async () => {
    if (!hasMore || isLoading || !nextCursor) return;

    setIsLoading(true);
    try {
      const response = await duelService.getChatMessages(roomId, nextCursor);
      setMessages((prev) => [...response.messages, ...prev]);
      setHasMore(response.hasMore);
      setNextCursor(response.nextCursor);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load more messages';
      onError?.(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, [roomId, hasMore, isLoading, nextCursor, onError]);

  // Send message
  const sendMessage = useCallback(async (content: string) => {
    if (isSpectator) {
      onError?.('Spectators cannot send messages');
      return null;
    }

    if (!content.trim()) {
      return null;
    }

    if (!roomId) {
      onError?.('Room not loaded');
      return null;
    }

    try {
      const message = await duelService.sendChatMessage(roomId, content.trim());
      // Don't add to messages here - let the socket event handler do it
      // to avoid duplicates
      return message;
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to send message';
      onError?.(errorMessage);
      return null;
    }
  }, [roomId, isSpectator, onError]);

  // Add message from socket event
  const addMessage = useCallback((message: DuelChatMessage) => {
    setMessages((prev) => {
      // Avoid duplicates
      if (prev.some((m) => m.id === message.id)) {
        return prev;
      }
      return [...prev, message];
    });
  }, []);

  // Scroll to bottom - scroll parent container directly to avoid affecting ancestor layouts
  const scrollToBottom = useCallback(() => {
    const el = messagesEndRef.current;
    if (el?.parentElement) {
      el.parentElement.scrollTop = el.parentElement.scrollHeight;
    }
  }, []);

  // Auto-scroll when new message arrives
  useEffect(() => {
    scrollToBottom();
  }, [messages.length, scrollToBottom]);

  return {
    messages,
    isLoading,
    hasMore,
    messagesEndRef,
    fetchMessages,
    loadMore,
    sendMessage,
    addMessage,
    scrollToBottom,
    canSendMessages: !isSpectator,
  };
}

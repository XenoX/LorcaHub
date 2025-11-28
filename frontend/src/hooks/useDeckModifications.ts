import { useState, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deckService } from '../services/deckService';

interface UseDeckModificationsProps {
  deckId: string;
  language: string;
  onSuccess?: (action: 'add' | 'remove' | 'moveToSideboard' | 'moveToDeck' | 'undo') => void;
}

interface ActionHistoryItem {
  type: 'add' | 'remove';
  cardId: string;
  quantity: number;
  isSideboard: boolean;
}

export function useDeckModifications({ deckId, language, onSuccess }: UseDeckModificationsProps) {
  const queryClient = useQueryClient();

  // Helper to create a unique key for deck cards (combining cardId and isSideboard)
  const getDeckCardKey = (cardId: string, isSideboard: boolean) =>
    isSideboard ? `${cardId}_sideboard` : cardId;

  // Optimistic updates for instant UI feedback
  const [optimisticQuantities, setOptimisticQuantities] = useState<Record<string, number>>({});

  // Track action history for undo functionality
  const [actionHistory, setActionHistory] = useState<ActionHistoryItem[]>([]);

  // Track newly added cards for animation
  const [newlyAddedCards, setNewlyAddedCards] = useState<Set<string>>(new Set());

  // Debounce timer for deck modifications from deck list
  const deckListDebounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deckListPendingModificationsRef = useRef<Array<{ type: 'add' | 'remove'; cardId: string; quantity?: number }>>([]);

  // Timer to clear optimistic updates after mutations settle
  const clearOptimisticTimerRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  // Add card mutation
  const addCardMutation = useMutation({
    mutationFn: ({ cardId, quantity = 1, isSideboard = false }: { cardId: string; quantity?: number; isSideboard?: boolean }) =>
      deckService.addCardToDeck(deckId, { cardId, quantity, isSideboard }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deck', deckId, language] });
      queryClient.invalidateQueries({ queryKey: ['deckCollectionStats', deckId] });
      onSuccess?.('add');
    },
    onSettled: (_data, _error, { cardId, isSideboard }) => {
      const key = getDeckCardKey(cardId, isSideboard || false);
      // Clear any existing timer for this card
      if (clearOptimisticTimerRef.current[key]) {
        clearTimeout(clearOptimisticTimerRef.current[key]);
      }

      clearOptimisticTimerRef.current[key] = setTimeout(() => {
        setOptimisticQuantities(prev => {
          const next = { ...prev };
          delete next[key];
          return next;
        });
        delete clearOptimisticTimerRef.current[key];
      }, 500);
    },
  });

  // Remove card mutation
  const removeCardMutation = useMutation({
    mutationFn: ({ cardId, quantity = 1, isSideboard = false }: { cardId: string; quantity?: number; isSideboard?: boolean }) =>
      deckService.removeCardFromDeck(deckId, cardId, quantity, isSideboard),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deck', deckId, language] });
      queryClient.invalidateQueries({ queryKey: ['deckCollectionStats', deckId] });
      onSuccess?.('remove');
    },
    onSettled: (_data, _error, { cardId, isSideboard }) => {
      const key = getDeckCardKey(cardId, isSideboard || false);
      // Clear any existing timer for this card
      if (clearOptimisticTimerRef.current[key]) {
        clearTimeout(clearOptimisticTimerRef.current[key]);
      }

      clearOptimisticTimerRef.current[key] = setTimeout(() => {
        setOptimisticQuantities(prev => {
          const next = { ...prev };
          delete next[key];
          return next;
        });
        delete clearOptimisticTimerRef.current[key];
      }, 500);
    },
  });

  // Move card to sideboard mutation
  const moveToSideboardMutation = useMutation({
    mutationFn: ({ cardId, quantity = 1 }: { cardId: string; quantity?: number }) =>
      deckService.moveCardToSideboard(deckId, cardId, quantity),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deck', deckId, language] });
      queryClient.invalidateQueries({ queryKey: ['deckCollectionStats', deckId] });
      onSuccess?.('moveToSideboard');
    },
  });

  // Move card to main deck mutation
  const moveToDeckMutation = useMutation({
    mutationFn: ({ cardId, quantity = 1 }: { cardId: string; quantity?: number }) =>
      deckService.moveCardToDeck(deckId, cardId, quantity),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deck', deckId, language] });
      queryClient.invalidateQueries({ queryKey: ['deckCollectionStats', deckId] });
      onSuccess?.('moveToDeck');
    },
  });

  const handleAddCard = (cardId: string, quantity = 1, skipOptimisticUpdate = false, isSideboard = false, currentServerQuantity?: number, skipHistory = false) => {
    const key = getDeckCardKey(cardId, isSideboard);

    if (!skipOptimisticUpdate) {
      // Only do optimistic update if not already done
      setOptimisticQuantities(prev => ({
        ...prev,
        [key]: (prev[key] ?? currentServerQuantity ?? 0) + quantity,
      }));

      // Track as newly added for animation
      setNewlyAddedCards(prev => new Set(prev).add(key));
      setTimeout(() => {
        setNewlyAddedCards(prev => {
          const next = new Set(prev);
          next.delete(key);
          return next;
        });
      }, 2000);
    }

    // Store INVERSE action for undo (unless this is already an undo)
    if (!skipHistory) {
      setActionHistory(prev => [...prev, { type: 'remove', cardId, quantity, isSideboard }]);
    }

    addCardMutation.mutate({ cardId, quantity, isSideboard });
  };

  const handleRemoveCard = (cardId: string, quantity = 1, skipOptimisticUpdate = false, isSideboard = false, currentServerQuantity?: number, skipHistory = false) => {
    const key = getDeckCardKey(cardId, isSideboard);

    if (!skipOptimisticUpdate) {
      // Only do optimistic update if not already done
      setOptimisticQuantities(prev => ({
        ...prev,
        [key]: Math.max(0, (prev[key] ?? currentServerQuantity ?? 0) - quantity),
      }));
    }

    // Store INVERSE action for undo (unless this is already an undo)
    if (!skipHistory) {
      setActionHistory(prev => [...prev, { type: 'add', cardId, quantity, isSideboard }]);
    }

    removeCardMutation.mutate({ cardId, quantity, isSideboard });
  };

  // Debounced modifications from deck list
  const handleDeckListModification = (type: 'add' | 'remove', cardId: string, quantity?: number, currentServerQuantity?: number) => {
    const qty = quantity || 1;

    // Cancel any pending cleanup for this card (user is still interacting)
    if (clearOptimisticTimerRef.current[cardId]) {
      clearTimeout(clearOptimisticTimerRef.current[cardId]);
      delete clearOptimisticTimerRef.current[cardId];
    }

    // Update UI immediately (optimistic update)
    setOptimisticQuantities(prev => {
      // Use current optimistic value, or fall back to server quantity if provided, or 0
      const currentQty = prev[cardId] ?? currentServerQuantity ?? 0;
      if (type === 'add') {
        return { ...prev, [cardId]: currentQty + qty };
      } else {
        return { ...prev, [cardId]: Math.max(0, currentQty - qty) };
      }
    });

    // Add to pending modifications
    deckListPendingModificationsRef.current.push({ type, cardId, quantity });

    // Clear existing timer
    if (deckListDebounceTimerRef.current) {
      clearTimeout(deckListDebounceTimerRef.current);
    }

    // Set new timer
    deckListDebounceTimerRef.current = setTimeout(() => {
      // Process all pending modifications
      const modifications = deckListPendingModificationsRef.current;
      deckListPendingModificationsRef.current = [];

      // Group by card and type, sum quantities
      const grouped: Record<string, { add: number; remove: number }> = {};
      modifications.forEach(mod => {
        if (!grouped[mod.cardId]) {
          grouped[mod.cardId] = { add: 0, remove: 0 };
        }
        if (mod.type === 'add') {
          grouped[mod.cardId].add += mod.quantity || 1;
        } else {
          grouped[mod.cardId].remove += mod.quantity || 1;
        }
      });

      // Execute mutations (skip optimistic updates since we already did them)
      Object.entries(grouped).forEach(([cardId, counts]) => {
        const netChange = counts.add - counts.remove;
        if (netChange > 0) {
          handleAddCard(cardId, netChange, true);
        } else if (netChange < 0) {
          handleRemoveCard(cardId, Math.abs(netChange), true);
        }
      });
    }, 300);
  };

  const handleMoveToSideboard = (cardId: string, quantity = 1) => {
    moveToSideboardMutation.mutate({ cardId, quantity });
  };

  const handleMoveToDeck = (cardId: string, quantity = 1) => {
    moveToDeckMutation.mutate({ cardId, quantity });
  };

  // Undo last action - executes the inverse action stored in history
  // We skip optimistic updates for undo to avoid flicker when cards are added back to the list
  const handleUndo = () => {
    if (actionHistory.length === 0) return;

    // Get the last action (which is the INVERSE of what user did)
    const lastAction = actionHistory[actionHistory.length - 1];
    const { type, cardId, quantity, isSideboard } = lastAction;

    // Remove from history first
    setActionHistory(prev => prev.slice(0, -1));

    // Execute mutation directly without optimistic update
    // This avoids flicker when a card needs to be re-added to the list
    if (type === 'add') {
      addCardMutation.mutate({ cardId, quantity, isSideboard });
    } else {
      removeCardMutation.mutate({ cardId, quantity, isSideboard });
    }

    onSuccess?.('undo');
  };

  return {
    optimisticQuantities,
    newlyAddedCards,
    actionHistory,
    handleAddCard,
    handleRemoveCard,
    handleRemoveCardDirect: handleRemoveCard,
    handleDeckListModification,
    handleMoveToSideboard,
    handleMoveToDeck,
    handleUndo,
    isModifying: addCardMutation.isPending || removeCardMutation.isPending ||
                 moveToSideboardMutation.isPending || moveToDeckMutation.isPending,
  };
}

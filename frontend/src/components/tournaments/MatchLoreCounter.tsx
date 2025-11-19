import { useState, useEffect } from 'react';
import { Plus, Minus } from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { tournamentService } from '../../services/tournamentService';

interface MatchLoreCounterProps {
  tournamentId: string;
  matchId: string;
  player1Id: string;
  currentUserId: string;
  player1Lore: number;
  player2Lore: number;
  player1Name: string;
  player2Name: string;
}

export function MatchLoreCounter({
  tournamentId,
  matchId,
  player1Id,
  currentUserId,
  player1Lore,
  player2Lore,
  player1Name,
  player2Name,
}: MatchLoreCounterProps) {
  const isPlayer1 = currentUserId === player1Id;

  // Use local state for immediate UI updates
  const [localMyLore, setLocalMyLore] = useState(isPlayer1 ? player1Lore : player2Lore);
  const [localOpponentLore, setLocalOpponentLore] = useState(isPlayer1 ? player2Lore : player1Lore);

  // Sync local state when props change (from WebSocket updates)
  useEffect(() => {
    setLocalMyLore(isPlayer1 ? player1Lore : player2Lore);
    setLocalOpponentLore(isPlayer1 ? player2Lore : player1Lore);
  }, [player1Lore, player2Lore, isPlayer1]);

  const opponentName = isPlayer1 ? player2Name : player1Name;

  // Mutation to update lore
  const updateLoreMutation = useMutation({
    mutationFn: (newLore: number) => {
      console.log('[MatchLoreCounter] Updating lore to:', newLore);
      return tournamentService.updateMatchLore(tournamentId, matchId, newLore);
    },
    onSuccess: () => {
      console.log('[MatchLoreCounter] Successfully updated lore');
      // WebSocket will handle the real-time sync for both players
    },
    onError: (err: any, previousLore: number) => {
      console.error('[MatchLoreCounter] Error updating lore:', err);
      // Rollback local state on error
      setLocalMyLore(previousLore);
    },
  });

  const handleIncrement = () => {
    console.log('[MatchLoreCounter] handleIncrement clicked, localMyLore:', localMyLore);
    const newLore = localMyLore + 1;
    // Update local state immediately for instant UI feedback
    setLocalMyLore(newLore);
    console.log('[MatchLoreCounter] Calling mutate with:', newLore);
    updateLoreMutation.mutate(newLore);
  };

  const handleDecrement = () => {
    console.log('[MatchLoreCounter] handleDecrement clicked, localMyLore:', localMyLore);
    if (localMyLore > 0) {
      const newLore = localMyLore - 1;
      // Update local state immediately for instant UI feedback
      setLocalMyLore(newLore);
      console.log('[MatchLoreCounter] Calling mutate with:', newLore);
      updateLoreMutation.mutate(newLore);
    }
  };

  // Check if player should be suggested to report victory (20 lore is the standard win condition)
  const shouldSuggestVictory = localMyLore >= 20;

  console.log('[MatchLoreCounter] Render - localMyLore:', localMyLore, 'isPending:', updateLoreMutation.isPending, 'isError:', updateLoreMutation.isError);

  return (
    <div className="bg-gray-900/50 rounded-lg p-4 border border-gray-700">
      <h4 className="text-sm font-semibold text-gray-300 mb-4">Match en cours - Compteurs de Lore</h4>

      {/* Error message */}
      {updateLoreMutation.isError && (
        <div className="mb-4 p-3 bg-red-900/30 border border-red-700 rounded text-sm text-red-300">
          ❌ Erreur lors de la mise à jour: {(updateLoreMutation.error as any)?.response?.data?.error || (updateLoreMutation.error as any)?.message || 'Erreur inconnue'}
        </div>
      )}

      <div className="space-y-4">
        {/* My Lore Counter */}
        <div className="bg-indigo-900/20 border border-indigo-700 rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-xs text-gray-400">Votre Lore</p>
              <p className="text-sm text-white font-medium">Vous</p>
            </div>
            <div className="text-3xl font-bold text-indigo-400">{localMyLore}</div>
          </div>

          {/* Controls */}
          <div className="flex gap-2">
            <button
              onClick={handleDecrement}
              disabled={localMyLore === 0 || updateLoreMutation.isPending}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-red-600/80 hover:bg-red-600 disabled:bg-gray-700 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors"
            >
              <Minus size={18} />
              -1
            </button>
            <button
              onClick={handleIncrement}
              disabled={updateLoreMutation.isPending}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-green-600/80 hover:bg-green-600 disabled:bg-gray-700 disabled:cursor-not-allowed text-white rounded-lg font-medium transition-colors"
            >
              <Plus size={18} />
              +1
            </button>
          </div>

          {/* Victory suggestion */}
          {shouldSuggestVictory && (
            <div className="mt-3 p-2 bg-green-900/30 border border-green-700 rounded text-xs text-green-300">
              💡 Vous avez atteint 20 Lore ! Pensez à reporter votre victoire via le bouton "Reporter le résultat".
            </div>
          )}
        </div>

        {/* Opponent Lore Counter (Read-only) */}
        <div className="bg-gray-800 border border-gray-700 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-gray-400">Lore de l'adversaire</p>
              <p className="text-sm text-white font-medium">{opponentName}</p>
            </div>
            <div className="text-3xl font-bold text-gray-400">{localOpponentLore}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useMemo } from 'react';
import type { CardInGame, CardProbability } from '../types/simulator.types';
import { calculateProbabilities } from '../utils/gameSimulatorUtils';

/**
 * Hook to calculate and memoize deck probabilities
 * Recalculates when deck composition changes
 */
export function useDeckProbabilities(deck: CardInGame[]): CardProbability[] {
  return useMemo(() => calculateProbabilities(deck), [deck]);
}

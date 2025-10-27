import { useState, useEffect } from 'react';
import type { CollectionFilters } from '@/types/collection.types';
import type { ChapterFiltersType } from '@/components/collection/ChapterFilters';

const COLLECTION_FILTERS_KEY = 'collectionFilters';

const DEFAULT_COLLECTION_FILTERS: CollectionFilters = {
  foilMode: 'all',
  collectionMode: 'master',
  playsetQuantity: 4,
};

const DEFAULT_CHAPTER_FILTERS: ChapterFiltersType = {
  foilMode: 'all',
  collectionMode: 'master',
  playsetQuantity: 4,
  showMode: 'all',
};

/**
 * Hook pour gérer la persistance des filtres de collection via localStorage
 * Les filtres sont partagés entre /collection et /collection/chapter/:id
 */
export function useCollectionFilters(type: 'collection'): [CollectionFilters, (filters: CollectionFilters) => void, () => void];
export function useCollectionFilters(type: 'chapter'): [ChapterFiltersType, (filters: ChapterFiltersType) => void, () => void];

export function useCollectionFilters(type: 'collection' | 'chapter') {
  // Initialisation depuis localStorage
  const getInitialFilters = () => {
    try {
      const stored = localStorage.getItem(COLLECTION_FILTERS_KEY);
      if (stored) {
        const parsedFilters = JSON.parse(stored);

        // Pour les filtres de chapitre, on ajoute showMode s'il n'existe pas
        if (type === 'chapter' && !parsedFilters.showMode) {
          return { ...parsedFilters, showMode: 'all' };
        }

        // Pour les filtres de collection, on retire showMode s'il existe
        if (type === 'collection') {
          const { showMode, ...collectionFilters } = parsedFilters;
          return collectionFilters;
        }

        return parsedFilters;
      }
    } catch (error) {
      console.error('Error loading collection filters from localStorage:', error);
    }

    return type === 'collection' ? DEFAULT_COLLECTION_FILTERS : DEFAULT_CHAPTER_FILTERS;
  };

  const [filters, setFiltersState] = useState(getInitialFilters);

  // Sauvegarder dans localStorage à chaque modification
  useEffect(() => {
    try {
      localStorage.setItem(COLLECTION_FILTERS_KEY, JSON.stringify(filters));
    } catch (error) {
      console.error('Error saving collection filters to localStorage:', error);
    }
  }, [filters]);

  // Fonction pour réinitialiser les filtres
  const resetFilters = () => {
    const defaultFilters = type === 'collection' ? DEFAULT_COLLECTION_FILTERS : DEFAULT_CHAPTER_FILTERS;
    setFiltersState(defaultFilters);
  };

  return [filters, setFiltersState, resetFilters] as const;
}

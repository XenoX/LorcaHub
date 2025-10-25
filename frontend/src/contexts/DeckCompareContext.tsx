import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface DeckCompareContextType {
  selectedDecks: string[];
  toggleDeckSelection: (deckId: string) => void;
  clearSelection: () => void;
  isSelected: (deckId: string) => boolean;
  canSelectMore: () => boolean;
}

const DeckCompareContext = createContext<DeckCompareContextType | undefined>(undefined);

const STORAGE_KEY = 'deckCompare_selectedDecks';
const MAX_SELECTION = 2;

export function DeckCompareProvider({ children }: { children: ReactNode }) {
  // Initialize from sessionStorage if available
  const [selectedDecks, setSelectedDecks] = useState<string[]>(() => {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  });

  // Persist to sessionStorage whenever selection changes
  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(selectedDecks));
  }, [selectedDecks]);

  const toggleDeckSelection = (deckId: string) => {
    setSelectedDecks((prev) => {
      if (prev.includes(deckId)) {
        // Deselect
        return prev.filter((id) => id !== deckId);
      } else if (prev.length < MAX_SELECTION) {
        // Select (if not at max)
        return [...prev, deckId];
      }
      // Already at max, don't add
      return prev;
    });
  };

  const clearSelection = () => {
    setSelectedDecks([]);
    sessionStorage.removeItem(STORAGE_KEY);
  };

  const isSelected = (deckId: string) => {
    return selectedDecks.includes(deckId);
  };

  const canSelectMore = () => {
    return selectedDecks.length < MAX_SELECTION;
  };

  return (
    <DeckCompareContext.Provider
      value={{
        selectedDecks,
        toggleDeckSelection,
        clearSelection,
        isSelected,
        canSelectMore,
      }}
    >
      {children}
    </DeckCompareContext.Provider>
  );
}

export function useDeckCompare() {
  const context = useContext(DeckCompareContext);
  if (context === undefined) {
    throw new Error('useDeckCompare must be used within a DeckCompareProvider');
  }
  return context;
}

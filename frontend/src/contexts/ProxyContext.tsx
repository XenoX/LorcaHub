import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface ProxyCard {
  cardId: string;
  quantity: number;
}

interface ProxyContextType {
  selectedCards: ProxyCard[];
  addCard: (cardId: string, quantity?: number) => void;
  removeCard: (cardId: string) => void;
  updateQuantity: (cardId: string, quantity: number) => void;
  clearAll: () => void;
  getCards: () => ProxyCard[];
  isSelected: (cardId: string) => boolean;
  getTotalCards: () => number;
  setCards: (cards: ProxyCard[]) => void;
}

const ProxyContext = createContext<ProxyContextType | undefined>(undefined);

const STORAGE_KEY = 'proxy_selectedCards';

export function ProxyProvider({ children }: { children: ReactNode }) {
  // Initialize from localStorage if available
  const [selectedCards, setSelectedCards] = useState<ProxyCard[]>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  });

  // Persist to localStorage whenever selection changes
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedCards));
  }, [selectedCards]);

  const addCard = (cardId: string, quantity: number = 1) => {
    setSelectedCards((prev) => {
      const existing = prev.find((card) => card.cardId === cardId);
      if (existing) {
        // Card already exists, update quantity
        return prev.map((card) =>
          card.cardId === cardId
            ? { ...card, quantity: card.quantity + quantity }
            : card
        );
      } else {
        // Add new card
        return [...prev, { cardId, quantity }];
      }
    });
  };

  const removeCard = (cardId: string) => {
    setSelectedCards((prev) => prev.filter((card) => card.cardId !== cardId));
  };

  const updateQuantity = (cardId: string, quantity: number) => {
    if (quantity <= 0) {
      removeCard(cardId);
      return;
    }
    setSelectedCards((prev) =>
      prev.map((card) =>
        card.cardId === cardId ? { ...card, quantity: Math.min(quantity, 99) } : card
      )
    );
  };

  const clearAll = () => {
    setSelectedCards([]);
    localStorage.removeItem(STORAGE_KEY);
  };

  const getCards = () => {
    return selectedCards;
  };

  const isSelected = (cardId: string) => {
    return selectedCards.some((card) => card.cardId === cardId);
  };

  const getTotalCards = () => {
    return selectedCards.reduce((total, card) => total + card.quantity, 0);
  };

  const setCards = (cards: ProxyCard[]) => {
    setSelectedCards(cards);
  };

  return (
    <ProxyContext.Provider
      value={{
        selectedCards,
        addCard,
        removeCard,
        updateQuantity,
        clearAll,
        getCards,
        isSelected,
        getTotalCards,
        setCards,
      }}
    >
      {children}
    </ProxyContext.Provider>
  );
}

export function useProxy() {
  const context = useContext(ProxyContext);
  if (context === undefined) {
    throw new Error('useProxy must be used within a ProxyProvider');
  }
  return context;
}

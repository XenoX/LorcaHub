import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CardDecksSection } from './CardDecksSection';

// Mock useAuth
const mockUseAuth = vi.fn();
vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

// Mock useLanguage
vi.mock('@/i18n/LanguageContext', () => ({
  useLanguage: () => ({
    t: {
      cardDetails: {
        myDecks: 'My Decks',
        addToDeck: 'Add one copy',
        removeFromDeck: 'Remove one copy',
        sideboardCopies: 'Sideboard copies',
      },
      color: {},
    },
    language: 'en',
  }),
}));

// Mock deckService
const mockGetMyDecksWithCard = vi.fn();
const mockAddCardToDeck = vi.fn();
const mockRemoveCardFromDeck = vi.fn();
vi.mock('@/services/deckService', () => ({
  deckService: {
    getMyDecksWithCard: (...args: any[]) => mockGetMyDecksWithCard(...args),
    addCardToDeck: (...args: any[]) => mockAddCardToDeck(...args),
    removeCardFromDeck: (...args: any[]) => mockRemoveCardFromDeck(...args),
  },
}));

// Mock ColorIcons
vi.mock('./ColorIcon', () => ({
  ColorIcons: ({ colors }: { colors: string[] }) => (
    <span data-testid="color-icons">{colors.join(',')}</span>
  ),
}));

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

describe('CardDecksSection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should not render when user is not authenticated', () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: false });

    const { container } = render(<CardDecksSection cardId="card-123" />, {
      wrapper: createWrapper(),
    });

    expect(container.innerHTML).toBe('');
  });

  it('should not render when authenticated but no decks found', async () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true });
    mockGetMyDecksWithCard.mockResolvedValue({ decks: [] });

    const { container } = render(<CardDecksSection cardId="card-123" />, {
      wrapper: createWrapper(),
    });

    // Wait for query to settle
    await vi.waitFor(() => {
      expect(mockGetMyDecksWithCard).toHaveBeenCalledWith('card-123');
    });

    expect(container.querySelector('h3')).toBeNull();
  });

  it('should render deck list when authenticated and decks found', async () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true });
    mockGetMyDecksWithCard.mockResolvedValue({
      decks: [
        { id: 'deck-1', name: 'Amber Steel Aggro', colors: ['Amber', 'Steel'], format: 'CORE' },
        { id: 'deck-2', name: 'Ruby Sapphire Control', colors: ['Ruby', 'Sapphire'], format: 'INFINITY' },
      ],
    });

    render(<CardDecksSection cardId="card-456" />, {
      wrapper: createWrapper(),
    });

    await vi.waitFor(() => {
      expect(screen.getByText('My Decks')).toBeInTheDocument();
    });

    expect(screen.getByText('Amber Steel Aggro')).toBeInTheDocument();
    expect(screen.getByText('Ruby Sapphire Control')).toBeInTheDocument();
  });

  it('should render deck links with correct href and target', async () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true });
    mockGetMyDecksWithCard.mockResolvedValue({
      decks: [
        { id: 'deck-1', name: 'My Deck', colors: ['Amber'], format: 'CORE' },
      ],
    });

    render(<CardDecksSection cardId="card-123" />, {
      wrapper: createWrapper(),
    });

    await vi.waitFor(() => {
      expect(screen.getByText('My Deck')).toBeInTheDocument();
    });

    const link = screen.getByText('My Deck').closest('a');
    expect(link).toHaveAttribute('href', '/decks/deck-1');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('should render color icons for each deck', async () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true });
    mockGetMyDecksWithCard.mockResolvedValue({
      decks: [
        { id: 'deck-1', name: 'Deck 1', colors: ['Amber', 'Steel'], format: 'CORE' },
      ],
    });

    render(<CardDecksSection cardId="card-123" />, {
      wrapper: createWrapper(),
    });

    await vi.waitFor(() => {
      expect(screen.getByTestId('color-icons')).toBeInTheDocument();
    });

    expect(screen.getByTestId('color-icons')).toHaveTextContent('Amber,Steel');
  });

  it('should call service with correct cardId', async () => {
    mockUseAuth.mockReturnValue({ isAuthenticated: true });
    mockGetMyDecksWithCard.mockResolvedValue({ decks: [] });

    render(<CardDecksSection cardId="specific-card-id" />, {
      wrapper: createWrapper(),
    });

    await vi.waitFor(() => {
      expect(mockGetMyDecksWithCard).toHaveBeenCalledWith('specific-card-id');
    });
  });

  describe('quantity editing', () => {
    beforeEach(() => {
      mockUseAuth.mockReturnValue({ isAuthenticated: true });
      mockAddCardToDeck.mockResolvedValue({});
      mockRemoveCardFromDeck.mockResolvedValue({});
    });

    it('should show the main deck quantity and sideboard copies', async () => {
      mockGetMyDecksWithCard.mockResolvedValue({
        decks: [{
          id: 'deck-1', name: 'Deck 1', colors: ['Amber'], format: 'CORE', quantity: 4,
          entries: [
            { cardId: 'card-123', isSideboard: false, quantity: 3 },
            { cardId: 'card-123', isSideboard: true, quantity: 1 },
          ],
        }],
      });

      render(<CardDecksSection cardId="card-123" />, { wrapper: createWrapper() });

      await vi.waitFor(() => {
        expect(screen.getByText('3')).toBeInTheDocument();
      });
      expect(screen.getByText('+1 SB')).toBeInTheDocument();
    });

    it('should add one copy and update the displayed quantity', async () => {
      mockGetMyDecksWithCard.mockResolvedValue({
        decks: [{
          id: 'deck-1', name: 'Deck 1', colors: ['Amber'], format: 'CORE', quantity: 2,
          entries: [{ cardId: 'card-123', isSideboard: false, quantity: 2 }],
        }],
      });

      render(<CardDecksSection cardId="card-123" />, { wrapper: createWrapper() });

      await vi.waitFor(() => {
        expect(screen.getByText('2')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByLabelText('Add one copy'));

      await vi.waitFor(() => {
        expect(mockAddCardToDeck).toHaveBeenCalledWith('deck-1', { cardId: 'card-123', quantity: 1, isSideboard: false });
      });
      expect(screen.getByText('3')).toBeInTheDocument();
    });

    it('should edit the printing already in the deck when it is a reprint', async () => {
      mockGetMyDecksWithCard.mockResolvedValue({
        decks: [{
          id: 'deck-1', name: 'Deck 1', colors: ['Amber'], format: 'CORE', quantity: 2,
          entries: [{ cardId: 'reprint-999', isSideboard: false, quantity: 2 }],
        }],
      });

      render(<CardDecksSection cardId="card-123" />, { wrapper: createWrapper() });

      await vi.waitFor(() => {
        expect(screen.getByText('2')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByLabelText('Remove one copy'));

      await vi.waitFor(() => {
        expect(mockRemoveCardFromDeck).toHaveBeenCalledWith('deck-1', 'reprint-999', 1, false);
      });
      expect(screen.getByText('1')).toBeInTheDocument();
    });

    it('should keep the deck listed at 0 with remove disabled', async () => {
      mockGetMyDecksWithCard.mockResolvedValue({
        decks: [{
          id: 'deck-1', name: 'Deck 1', colors: ['Amber'], format: 'CORE', quantity: 1,
          entries: [{ cardId: 'card-123', isSideboard: false, quantity: 1 }],
        }],
      });

      render(<CardDecksSection cardId="card-123" />, { wrapper: createWrapper() });

      await vi.waitFor(() => {
        expect(screen.getByText('1')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByLabelText('Remove one copy'));

      await vi.waitFor(() => {
        expect(screen.getByText('0')).toBeInTheDocument();
      });
      expect(screen.getByText('Deck 1')).toBeInTheDocument();
      expect(screen.getByLabelText('Remove one copy')).toBeDisabled();
    });

    it('should increment the total when the breakdown is missing (stale cached data)', async () => {
      mockGetMyDecksWithCard.mockResolvedValue({
        decks: [{ id: 'deck-1', name: 'Deck 1', colors: ['Amber'], format: 'CORE', quantity: 4 }],
      });

      render(<CardDecksSection cardId="card-123" />, { wrapper: createWrapper() });

      await vi.waitFor(() => {
        expect(screen.getByText('4')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByLabelText('Add one copy'));

      await vi.waitFor(() => {
        expect(mockAddCardToDeck).toHaveBeenCalledWith('deck-1', { cardId: 'card-123', quantity: 1, isSideboard: false });
      });
      expect(screen.getByText('5')).toBeInTheDocument();
    });

    it('should decrement the total when the breakdown is missing (stale cached data)', async () => {
      mockGetMyDecksWithCard.mockResolvedValue({
        decks: [{ id: 'deck-1', name: 'Deck 1', colors: ['Amber'], format: 'CORE', quantity: 4 }],
      });

      render(<CardDecksSection cardId="card-123" />, { wrapper: createWrapper() });

      await vi.waitFor(() => {
        expect(screen.getByText('4')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByLabelText('Remove one copy'));

      await vi.waitFor(() => {
        expect(mockRemoveCardFromDeck).toHaveBeenCalledWith('deck-1', 'card-123', 1, false);
      });
      expect(screen.getByText('3')).toBeInTheDocument();
    });
  });
});

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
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
      },
      color: {},
    },
    language: 'en',
  }),
}));

// Mock deckService
const mockGetMyDecksWithCard = vi.fn();
vi.mock('@/services/deckService', () => ({
  deckService: {
    getMyDecksWithCard: (...args: any[]) => mockGetMyDecksWithCard(...args),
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
});

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { CardReferencedText } from './CardReferencedText';
import { CardRarity, CardType } from '@/types/card.types';
import type { Card } from '@/types/card.types';

// Mock cardService
vi.mock('@/services/cardService', () => ({
  cardService: {
    getCardById: vi.fn(),
    getCardByGlobalId: vi.fn(),
  },
}));

const mockCard: Card = {
  id: 'card-1',
  globalId: 1,
  setCode: 'TFC',
  number: 1,
  variant: null,
  type: CardType.CHARACTER,
  cost: 3,
  inkwell: true,
  colors: ['Amber'],
  strength: 2,
  willpower: 3,
  lore: 1,
  moveCost: null,
  rarity: CardRarity.RARE,
  imageUrl: 'https://example.com/mickey.jpg',
  imageFoilUrl: null,
  coreAllowed: true,
  coreBannedSince: null,
  infinityAllowed: true,
  infinityBannedSince: null,
  subtypes: ['Hero', 'Prince'],
  artists: ['Artist Name'],
  createdAt: new Date(),
  updatedAt: new Date(),
  translations: [
    {
      id: 'trans-1',
      cardId: 'card-1',
      language: 'en',
      name: 'Mickey Mouse',
      version: 'Brave Little Tailor',
      fullName: 'Mickey Mouse - Brave Little Tailor',
      text: 'Card text',
      flavorText: 'Flavor text',
      imageUrl: 'https://example.com/mickey-en.jpg',
      abilities: [],
      keywordAbilities: [],
    },
  ],
};

const mockCardFrench: Card = {
  ...mockCard,
  translations: [
    {
      id: 'trans-1-fr',
      cardId: 'card-1',
      language: 'fr',
      name: 'Mickey Mouse',
      version: 'Brave Petit Tailleur',
      fullName: 'Mickey Mouse - Brave Petit Tailleur',
      text: 'Texte de la carte',
      flavorText: 'Texte de saveur',
      imageUrl: 'https://example.com/mickey-fr.jpg',
      abilities: [],
      keywordAbilities: [],
    },
    {
      id: 'trans-1-en',
      cardId: 'card-1',
      language: 'en',
      name: 'Mickey Mouse',
      version: 'Brave Little Tailor',
      fullName: 'Mickey Mouse - Brave Little Tailor',
      text: 'Card text',
      flavorText: 'Flavor text',
      imageUrl: 'https://example.com/mickey-en.jpg',
      abilities: [],
      keywordAbilities: [],
    },
  ],
};

const createWrapper = (language: 'en' | 'fr' | 'de' | 'it' = 'en') => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider defaultLanguage={language}>{children}</LanguageProvider>
    </QueryClientProvider>
  );
};

describe('CardReferencedText', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders plain text without card references', () => {
    render(<CardReferencedText text="This is a plain text description." />, {
      wrapper: createWrapper(),
    });

    expect(screen.getByText('This is a plain text description.')).toBeInTheDocument();
  });

  it('renders text with single card reference', async () => {
    const { cardService } = await import('@/services/cardService');
    vi.mocked(cardService.getCardByGlobalId).mockResolvedValue(mockCard);

    render(
      <CardReferencedText text="This deck includes {#1} as a key card." />,
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(screen.getByText('Mickey Mouse - Brave Little Tailor')).toBeInTheDocument();
    });
  });

  it('renders text with multiple card references', async () => {
    const { cardService } = await import('@/services/cardService');
    vi.mocked(cardService.getCardByGlobalId).mockResolvedValue(mockCard);

    render(
      <CardReferencedText text="This deck uses {#1} and {#1} together." />,
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      const cardNames = screen.getAllByText('Mickey Mouse - Brave Little Tailor');
      expect(cardNames).toHaveLength(2);
    });
  });

  it('fetches card by globalId with current language', async () => {
    const { cardService } = await import('@/services/cardService');
    vi.mocked(cardService.getCardByGlobalId).mockResolvedValue(mockCard);

    render(<CardReferencedText text="Check out {#1}!" />, {
      wrapper: createWrapper('en'),
    });

    await waitFor(() => {
      expect(cardService.getCardByGlobalId).toHaveBeenCalledWith(1, 'en');
    });
  });

  it('displays card name in French when language is French', async () => {
    const { cardService } = await import('@/services/cardService');
    vi.mocked(cardService.getCardByGlobalId).mockResolvedValue(mockCardFrench);

    render(<CardReferencedText text="Ce deck utilise {#1} comme carte clé." />, {
      wrapper: createWrapper('fr'),
    });

    await waitFor(() => {
      expect(screen.getByText('Mickey Mouse - Brave Petit Tailleur')).toBeInTheDocument();
    });
  });

  it('falls back to English translation if current language not available', async () => {
    const { cardService } = await import('@/services/cardService');
    vi.mocked(cardService.getCardByGlobalId).mockResolvedValue(mockCard);

    render(<CardReferencedText text="Ce deck utilise {#1}." />, {
      wrapper: createWrapper('de'),
    });

    await waitFor(() => {
      expect(screen.getByText('Mickey Mouse - Brave Little Tailor')).toBeInTheDocument();
    });
  });

  it('shows loading state for card reference', async () => {
    const { cardService } = await import('@/services/cardService');
    vi.mocked(cardService.getCardByGlobalId).mockImplementation(
      () => new Promise(() => {}) // Never resolves
    );

    render(<CardReferencedText text="Loading {#1}..." />, {
      wrapper: createWrapper(),
    });

    expect(screen.getByText('{#1}')).toBeInTheDocument();
  });

  it('applies custom className to text', () => {
    const { container } = render(
      <CardReferencedText text="Test" className="custom-class" />,
      { wrapper: createWrapper() }
    );

    const paragraph = container.querySelector('.custom-class');
    expect(paragraph).toBeInTheDocument();
  });

  it('renders card name with special styling', async () => {
    const { cardService } = await import('@/services/cardService');
    vi.mocked(cardService.getCardByGlobalId).mockResolvedValue(mockCard);

    render(<CardReferencedText text="Use {#1} wisely." />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      const cardName = screen.getByText('Mickey Mouse - Brave Little Tailor');
      expect(cardName).toHaveClass('text-purple-400');
      expect(cardName).toHaveClass('font-semibold');
      expect(cardName).toHaveClass('cursor-help');
    });
  });

  it('shows card image on hover', async () => {
    const { cardService } = await import('@/services/cardService');
    vi.mocked(cardService.getCardByGlobalId).mockResolvedValue(mockCard);

    const user = userEvent.setup();

    const { container } = render(
      <CardReferencedText text="Hover over {#1} to see the card." />,
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(screen.getByText('Mickey Mouse - Brave Little Tailor')).toBeInTheDocument();
    });

    const cardName = screen.getByText('Mickey Mouse - Brave Little Tailor');
    await user.hover(cardName);

    await waitFor(() => {
      const image = container.querySelector('img[alt="Mickey Mouse - Brave Little Tailor"]');
      expect(image).toBeInTheDocument();
      expect(image).toHaveAttribute('src', 'https://example.com/mickey-en.jpg');
    });
  });

  it('hides card image when mouse leaves', async () => {
    const { cardService } = await import('@/services/cardService');
    vi.mocked(cardService.getCardByGlobalId).mockResolvedValue(mockCard);

    const user = userEvent.setup();

    const { container } = render(
      <CardReferencedText text="Hover over {#1} to see the card." />,
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(screen.getByText('Mickey Mouse - Brave Little Tailor')).toBeInTheDocument();
    });

    const cardName = screen.getByText('Mickey Mouse - Brave Little Tailor');

    // Hover to show image
    await user.hover(cardName);

    await waitFor(() => {
      const image = container.querySelector('img[alt="Mickey Mouse - Brave Little Tailor"]');
      expect(image).toBeInTheDocument();
    });

    // Unhover to hide image
    await user.unhover(cardName);

    await waitFor(() => {
      const image = container.querySelector('img[alt="Mickey Mouse - Brave Little Tailor"]');
      expect(image).not.toBeInTheDocument();
    });
  });

  it('displays French card image on hover when language is French', async () => {
    const { cardService } = await import('@/services/cardService');
    vi.mocked(cardService.getCardByGlobalId).mockResolvedValue(mockCardFrench);

    const user = userEvent.setup();

    const { container } = render(
      <CardReferencedText text="Survolez {#1} pour voir la carte." />,
      { wrapper: createWrapper('fr') }
    );

    await waitFor(() => {
      expect(screen.getByText('Mickey Mouse - Brave Petit Tailleur')).toBeInTheDocument();
    });

    const cardName = screen.getByText('Mickey Mouse - Brave Petit Tailleur');
    await user.hover(cardName);

    await waitFor(() => {
      const image = container.querySelector('img[alt="Mickey Mouse - Brave Petit Tailleur"]');
      expect(image).toBeInTheDocument();
      expect(image).toHaveAttribute('src', 'https://example.com/mickey-fr.jpg');
    });
  });

  it('positions card image relative to cursor', async () => {
    const { cardService } = await import('@/services/cardService');
    vi.mocked(cardService.getCardByGlobalId).mockResolvedValue(mockCard);

    const user = userEvent.setup();

    const { container } = render(
      <CardReferencedText text="Hover over {#1}." />,
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(screen.getByText('Mickey Mouse - Brave Little Tailor')).toBeInTheDocument();
    });

    const cardName = screen.getByText('Mickey Mouse - Brave Little Tailor');
    await user.hover(cardName);

    await waitFor(() => {
      const imageContainer = container.querySelector('.fixed.z-\\[100\\]');
      expect(imageContainer).toBeInTheDocument();
      expect(imageContainer).toHaveClass('pointer-events-none');
    });
  });

  it('parses complex text with multiple references and regular text', async () => {
    const { cardService } = await import('@/services/cardService');
    vi.mocked(cardService.getCardByGlobalId).mockResolvedValue(mockCard);

    render(
      <CardReferencedText text="This deck combines {#1} with other cards. {#1} is very powerful!" />,
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(screen.getByText(/This deck combines/i)).toBeInTheDocument();
      expect(screen.getByText(/with other cards\./i)).toBeInTheDocument();
      expect(screen.getByText(/is very powerful!/i)).toBeInTheDocument();
      const cardNames = screen.getAllByText('Mickey Mouse - Brave Little Tailor');
      expect(cardNames).toHaveLength(2);
    });
  });

  it('handles invalid card ID gracefully', async () => {
    const { cardService } = await import('@/services/cardService');
    vi.mocked(cardService.getCardByGlobalId).mockRejectedValue(new Error('Card not found'));

    render(<CardReferencedText text="Invalid card: {#999999}" />, {
      wrapper: createWrapper(),
    });

    // Should show the raw reference when card fails to load
    await waitFor(() => {
      expect(screen.getByText('{#999999}')).toBeInTheDocument();
    });
  });

  it('handles empty text', () => {
    const { container } = render(<CardReferencedText text="" />, {
      wrapper: createWrapper(),
    });

    const textContainer = container.firstChild;
    expect(textContainer).toBeEmptyDOMElement();
  });

  it('handles text with only card references', async () => {
    const { cardService } = await import('@/services/cardService');
    vi.mocked(cardService.getCardByGlobalId).mockResolvedValue(mockCard);

    render(<CardReferencedText text="{#1}" />, {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(screen.getByText('Mickey Mouse - Brave Little Tailor')).toBeInTheDocument();
    });
  });

  it('parses text with card references and additional text', async () => {
    const { cardService } = await import('@/services/cardService');
    vi.mocked(cardService.getCardByGlobalId).mockResolvedValue(mockCard);

    render(
      <CardReferencedText text="Multiple spaces before {#1} and after" />,
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(screen.getByText('Mickey Mouse - Brave Little Tailor')).toBeInTheDocument();
      expect(screen.getByText(/Multiple spaces before/i)).toBeInTheDocument();
      expect(screen.getByText(/and after/i)).toBeInTheDocument();
    });
  });
});

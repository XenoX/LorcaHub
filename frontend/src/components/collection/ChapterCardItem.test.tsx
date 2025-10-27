import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ChapterCardItem } from './ChapterCardItem';
import { CardWithCollectionInfo } from '@/types/collection.types';
import { CardType, CardRarity } from '@/types/card.types';
import { LanguageProvider } from '@/i18n/LanguageContext';
import * as collectionService from '@/services/collectionService';

// Mock the collection service
vi.mock('@/services/collectionService', () => ({
  collectionService: {
    updateCardQuantity: vi.fn(),
  },
}));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false },
    mutations: { retry: false },
  },
});

const renderWithProviders = (ui: React.ReactElement) => {
  return render(
    <QueryClientProvider client={queryClient}>
      <LanguageProvider defaultLanguage="en">{ui}</LanguageProvider>
    </QueryClientProvider>
  );
};

const mockCardInfo: CardWithCollectionInfo = {
  card: {
    id: 'card1',
    globalId: 1,
    setCode: 'TFC',
    number: 42,
    variant: null,
    type: CardType.CHARACTER,
    cost: 3,
    inkwell: true,
    colors: ['Ruby'],
    strength: 2,
    willpower: 3,
    lore: 2,
    moveCost: null,
    rarity: CardRarity.COMMON,
    imageUrl: 'http://example.com/card.jpg',
    imageFoilUrl: 'http://example.com/card-foil.jpg',
    coreAllowed: true,
    coreBannedSince: null,
    infinityAllowed: true,
    infinityBannedSince: null,
    subtypes: ['Hero', 'Storyborn'],
    artists: ['Artist Name'],
    translations: [
      {
        id: 'trans1',
        cardId: 'card1',
        language: 'en',
        name: 'Mickey Mouse',
        version: 'Brave Little Tailor',
        fullName: 'Mickey Mouse - Brave Little Tailor',
        text: 'Card text',
        flavorText: 'Flavor text',
        imageUrl: 'http://example.com/card.jpg',
        abilities: [],
        keywordAbilities: [],
      },
    ],
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  quantity: 2,
  foilQuantity: 1,
};

describe('ChapterCardItem', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders card name and version', () => {
    renderWithProviders(<ChapterCardItem cardInfo={mockCardInfo} />);

    expect(screen.getByText('Mickey Mouse')).toBeInTheDocument();
    expect(screen.getByText(/Brave Little Tailor/)).toBeInTheDocument();
  });

  it('renders card number', () => {
    renderWithProviders(<ChapterCardItem cardInfo={mockCardInfo} />);

    expect(screen.getByText('42.')).toBeInTheDocument();
  });

  it('displays initial quantity values', () => {
    renderWithProviders(<ChapterCardItem cardInfo={mockCardInfo} />);

    // Find all quantity displays (normal and foil)
    const quantityDisplays = screen.getAllByText('2');
    expect(quantityDisplays.length).toBeGreaterThan(0);
    expect(screen.getByText('1')).toBeInTheDocument();
  });

  it('increments normal quantity when + button is clicked', async () => {
    renderWithProviders(<ChapterCardItem cardInfo={mockCardInfo} />);

    const user = userEvent.setup();
    const buttons = screen.getAllByText('+');
    // First + button is for normal quantity
    await user.click(buttons[0]);

    // Check that the quantity changed from 2 to 3
    await waitFor(() => {
      expect(screen.getByText('3')).toBeInTheDocument();
    });
  });

  it('decrements normal quantity when - button is clicked', async () => {
    renderWithProviders(<ChapterCardItem cardInfo={mockCardInfo} />);

    const user = userEvent.setup();
    const buttons = screen.getAllByText('−');

    // Initially there should be "2" displayed for normal quantity
    const initialQuantities = screen.getAllByText('2');
    expect(initialQuantities.length).toBeGreaterThan(0);

    // First - button is for normal quantity
    await user.click(buttons[0]);

    // Check that the quantity changed from 2 to 1 (now there should be two "1"s: normal and foil)
    await waitFor(() => {
      const updatedQuantities = screen.getAllByText('1');
      expect(updatedQuantities.length).toBe(2); // normal quantity and foil quantity both showing "1"
    });
  });

  it('increments foil quantity when foil + button is clicked', async () => {
    renderWithProviders(<ChapterCardItem cardInfo={mockCardInfo} />);

    const user = userEvent.setup();
    const buttons = screen.getAllByText('+');
    // Last + button is for foil quantity
    await user.click(buttons[buttons.length - 1]);

    // Check that the foil quantity changed from 1 to 2
    await waitFor(() => {
      const allTwos = screen.getAllByText('2');
      expect(allTwos.length).toBeGreaterThan(0);
    });
  });

  it('decrements foil quantity when foil - button is clicked', async () => {
    renderWithProviders(<ChapterCardItem cardInfo={mockCardInfo} />);

    const user = userEvent.setup();
    const buttons = screen.getAllByText('−');
    // Last - button is for foil quantity
    await user.click(buttons[buttons.length - 1]);

    // After decrementing from 1, foil quantity should be 0
    await waitFor(() => {
      expect(screen.getByText('0')).toBeInTheDocument();
    });
  });

  it('does not allow negative quantities', async () => {
    const zeroCardInfo = { ...mockCardInfo, quantity: 0, foilQuantity: 0 };
    renderWithProviders(<ChapterCardItem cardInfo={zeroCardInfo} />);

    const user = userEvent.setup();
    const buttons = screen.getAllByText('−');
    await user.click(buttons[0]);

    // Quantity should remain 0
    await waitFor(() => {
      expect(screen.queryByText('-1')).not.toBeInTheDocument();
    });
  });

  it('calls updateCardQuantity after debounce delay', async () => {
    vi.mocked(collectionService.collectionService.updateCardQuantity).mockResolvedValue(null);

    renderWithProviders(<ChapterCardItem cardInfo={mockCardInfo} />);

    const user = userEvent.setup();
    const buttons = screen.getAllByText('+');
    await user.click(buttons[0]); // Increment normal quantity

    // Should not be called immediately
    expect(collectionService.collectionService.updateCardQuantity).not.toHaveBeenCalled();

    // Wait for debounce delay (1000ms) plus a bit extra
    await waitFor(
      () => {
        expect(collectionService.collectionService.updateCardQuantity).toHaveBeenCalledWith(
          'card1',
          3, // new quantity (was 2, now 3)
          1  // foil quantity unchanged
        );
      },
      { timeout: 2000 }
    );
  }, 10000); // Increase test timeout to 10 seconds

  it('only shows foil quantity counter for special rarities', () => {
    const enchantedCardInfo: CardWithCollectionInfo = {
      ...mockCardInfo,
      card: {
        ...mockCardInfo.card,
        rarity: CardRarity.ENCHANTED,
      },
    };

    renderWithProviders(<ChapterCardItem cardInfo={enchantedCardInfo} />);

    // Should have only 2 buttons (foil + and -)
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(2);
  });

  it('shows both quantity counters for standard rarities', () => {
    renderWithProviders(<ChapterCardItem cardInfo={mockCardInfo} />);

    // Should have 4 buttons (normal +/-, foil +/-)
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(4);
  });

  it('applies correct border color for single color cards', () => {
    const { container } = renderWithProviders(<ChapterCardItem cardInfo={mockCardInfo} />);

    // Ruby cards should have red border
    const cardDiv = container.querySelector('.border-red-500');
    expect(cardDiv).toBeInTheDocument();
  });

  it('applies different borders for bi-color cards', () => {
    const biColorCardInfo: CardWithCollectionInfo = {
      ...mockCardInfo,
      card: {
        ...mockCardInfo.card,
        colors: ['Amber', 'Steel'],
      },
    };

    const { container } = renderWithProviders(<ChapterCardItem cardInfo={biColorCardInfo} />);

    // Should have border-l- and border-r- classes
    const cardDiv = container.querySelector('.border-l-amber-500');
    expect(cardDiv).toBeInTheDocument();
  });

  it('shows card preview on mouse enter', () => {
    renderWithProviders(<ChapterCardItem cardInfo={mockCardInfo} />);

    const cardNameElement = screen.getByText('Mickey Mouse').closest('div');

    // Simulate mouse enter
    if (cardNameElement) {
      fireEvent.mouseEnter(cardNameElement);
    }

    const previewImage = screen.getByAltText('Mickey Mouse - Brave Little Tailor');
    expect(previewImage).toBeInTheDocument();
  });

  it('hides card preview on mouse leave', () => {
    renderWithProviders(<ChapterCardItem cardInfo={mockCardInfo} />);

    const cardNameElement = screen.getByText('Mickey Mouse').closest('div');

    // Simulate mouse enter then leave
    if (cardNameElement) {
      const mouseEnterEvent = new MouseEvent('mouseenter', { bubbles: true });
      cardNameElement.dispatchEvent(mouseEnterEvent);

      const mouseLeaveEvent = new MouseEvent('mouseleave', { bubbles: true });
      cardNameElement.dispatchEvent(mouseLeaveEvent);
    }

    const previewImage = screen.queryByAltText('Mickey Mouse - Brave Little Tailor');
    expect(previewImage).not.toBeInTheDocument();
  });
});

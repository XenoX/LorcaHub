import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ShareModal } from './ShareModal';
import type { DeckWithCards, DeckCollectionStats } from '@/types/deck.types';
import { CardType, CardRarity, DeckFormat } from '@/types/card.types';
import { LanguageProvider } from '@/i18n/LanguageContext';
import userEvent from '@testing-library/user-event';

const renderWithProviders = (component: React.ReactElement, language: 'fr' | 'en' | 'de' | 'it' = 'fr') => {
  return render(
    <LanguageProvider defaultLanguage={language}>{component}</LanguageProvider>
  );
};

// Mock html2canvas
vi.mock('html2canvas', () => ({
  default: vi.fn(() => {
    const canvas = document.createElement('canvas');
    canvas.toBlob = vi.fn((callback) => {
      const blob = new Blob(['fake-image'], { type: 'image/png' });
      callback(blob);
    });
    return Promise.resolve(canvas);
  }),
}));

// Mock URL.createObjectURL and URL.revokeObjectURL
globalThis.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
globalThis.URL.revokeObjectURL = vi.fn();

// Mock window.open
globalThis.window.open = vi.fn();

// Mock navigator.clipboard
const mockWriteText = vi.fn(() => Promise.resolve());
const mockWrite = vi.fn(() => Promise.resolve());
Object.assign(navigator, {
  clipboard: {
    writeText: mockWriteText,
    write: mockWrite,
  },
});

describe('ShareModal', () => {
  const mockDeck: DeckWithCards = {
    id: '123',
    userId: 'user-1',
    name: 'Test Deck',
    description: 'Test description',
    format: DeckFormat.INFINITY,
    colors: ['Amber', 'Amethyst'],
    archetypes: [],
    isValid: true,
    isPublic: true,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    deckCards: [
      {
        id: 'deck-card-1',
        deckId: '123',
        cardId: '1',
        quantity: 2,
        isSideboard: false,
        card: {
          id: '1',
          globalId: 1,
          setCode: '1',
          number: 1,
          variant: null,
          imageUrl: 'https://example.com/card1.jpg',
          imageFoilUrl: null,
          cost: 3,
          inkwell: true,
          type: CardType.CHARACTER,
          rarity: CardRarity.COMMON,
          colors: ['Amber'],
          strength: 2,
          willpower: 2,
          lore: 1,
          moveCost: null,
          coreAllowed: true,
          coreBannedSince: null,
          infinityAllowed: true,
          infinityBannedSince: null,
          subtypes: [],
          artists: [],
          createdAt: new Date('2024-01-01'),
          updatedAt: new Date('2024-01-01'),
          translations: [
            {
              id: 'trans-1',
              cardId: '1',
              language: 'en',
              name: 'Card One',
              fullName: 'Card One - Hero',
              version: 'Hero',
              text: 'Test card text',
              flavorText: null,
              imageUrl: 'https://example.com/card1.jpg',
              abilities: [],
              keywordAbilities: [],
            },
          ],
        },
      },
    ],
  };

  const mockCollectionStats: DeckCollectionStats = {
    totalOwned: 1,
    totalRequired: 2,
    percentage: 50,
    cards: [
      {
        cardId: '1',
        quantityInDeck: 2,
        quantityOwned: 1,
        foilQuantityOwned: 0,
      },
    ],
  };

  const mockOnClose = vi.fn();
  const mockOnDownloadImage = vi.fn();
  const mockOnExportViewModeChange = vi.fn();
  const mockOnExportSortModeChange = vi.fn();
  const mockOnExportOnlyMissingChange = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockWriteText.mockClear();
    mockWrite.mockClear();
    // Mock deck-export-preview element
    document.body.innerHTML = '<div id="deck-export-preview"><img src="test.jpg" /></div>';
  });

  describe('Modal rendering', () => {
    it('should not render when isOpen is false', () => {
      const { container } = renderWithProviders(
        <ShareModal
          isOpen={false}
          onClose={mockOnClose}
          deck={mockDeck}
          onDownloadImage={mockOnDownloadImage}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          exportColumns={6}
          onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      expect(container.firstChild).toBeNull();
    });

    it('should render when isOpen is true', () => {
      renderWithProviders(
        <ShareModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          onDownloadImage={mockOnDownloadImage}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          exportColumns={6}
          onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      expect(screen.getByText('Partager le deck')).toBeInTheDocument();
    });

    it('should display deck URL', () => {
      renderWithProviders(
        <ShareModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          onDownloadImage={mockOnDownloadImage}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          exportColumns={6}
          onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const urlInput = screen.getByDisplayValue(/\/decks\/123/);
      expect(urlInput).toBeInTheDocument();
    });

    it('should render in English', () => {
      renderWithProviders(
        <ShareModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          onDownloadImage={mockOnDownloadImage}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          exportColumns={6}
          onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />,
        'en'
      );

      expect(screen.getByText('Share deck')).toBeInTheDocument();
    });
  });

  describe('Copy link functionality', () => {
    it('should copy link to clipboard when copy button is clicked', async () => {
      renderWithProviders(
        <ShareModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          onDownloadImage={mockOnDownloadImage}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          exportColumns={6}
          onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      // Find the copy button by its content
      const buttons = screen.getAllByRole('button');
      const copyButton = buttons.find(btn => btn.textContent?.includes('Copier'));

      if (copyButton) {
        fireEvent.click(copyButton);
        await waitFor(() => {
          expect(mockWriteText).toHaveBeenCalled();
        });
      }
    });
  });

  describe('Social media sharing', () => {
    it('should render social media sharing buttons', () => {
      renderWithProviders(
        <ShareModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          onDownloadImage={mockOnDownloadImage}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          exportColumns={6}
          onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      expect(screen.getByText('X')).toBeInTheDocument();
      expect(screen.getByText('Facebook')).toBeInTheDocument();
      expect(screen.getByText('Reddit')).toBeInTheDocument();
      expect(screen.getByText('Discord')).toBeInTheDocument();
    });
  });

  describe('View mode selection', () => {
    it('should call onExportViewModeChange when stack view is selected', async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <ShareModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          onDownloadImage={mockOnDownloadImage}
          exportViewMode="badge"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          exportColumns={6}
          onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const stackButton = screen.getByText('Empilée');
      await user.click(stackButton);

      expect(mockOnExportViewModeChange).toHaveBeenCalledWith('stack');
    });

    it('should call onExportViewModeChange when badge view is selected', async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <ShareModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          onDownloadImage={mockOnDownloadImage}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          exportColumns={6}
          onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const badgeButton = screen.getAllByText('Badge')[0];
      await user.click(badgeButton);

      expect(mockOnExportViewModeChange).toHaveBeenCalledWith('badge');
    });

    it('should call onExportViewModeChange when list view is selected', async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <ShareModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          onDownloadImage={mockOnDownloadImage}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          exportColumns={6}
          onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const listButton = screen.getByText('Liste');
      await user.click(listButton);

      expect(mockOnExportViewModeChange).toHaveBeenCalledWith('list');
    });

    it('should highlight the selected view mode', () => {
      renderWithProviders(
        <ShareModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          onDownloadImage={mockOnDownloadImage}
          exportViewMode="badge"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          exportColumns={6}
          onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const badgeButtons = screen.getAllByText('Badge');
      // The view mode badge button should be highlighted
      const badgeButton = badgeButtons.find(btn => btn.parentElement?.classList.contains('bg-purple-600'));
      expect(badgeButton).toBeTruthy();
    });
  });

  describe('Export only missing cards', () => {
    it('should show export only missing checkbox when collection stats provided and percentage is between 1-99%', () => {
      renderWithProviders(
        <ShareModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          onDownloadImage={mockOnDownloadImage}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          exportColumns={6}
          onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
          collectionStats={mockCollectionStats}
          exportOnlyMissing={false}
          onExportOnlyMissingChange={mockOnExportOnlyMissingChange}
        />
      );

      expect(screen.getByText(/Exporter uniquement les cartes manquantes/i)).toBeInTheDocument();
    });

    it('should not show export only missing checkbox when collection stats is not provided', () => {
      renderWithProviders(
        <ShareModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          onDownloadImage={mockOnDownloadImage}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          exportColumns={6}
          onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      expect(screen.queryByText(/Exporter uniquement les cartes manquantes/i)).not.toBeInTheDocument();
    });

    it('should not show export only missing checkbox when collection is at 0%', () => {
      const statsAt0 = { ...mockCollectionStats, percentage: 0 };
      renderWithProviders(
        <ShareModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          onDownloadImage={mockOnDownloadImage}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          exportColumns={6}
          onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
          collectionStats={statsAt0}
          exportOnlyMissing={false}
          onExportOnlyMissingChange={mockOnExportOnlyMissingChange}
        />
      );

      expect(screen.queryByText(/Exporter uniquement les cartes manquantes/i)).not.toBeInTheDocument();
    });

    it('should not show export only missing checkbox when collection is at 100%', () => {
      const statsAt100 = { ...mockCollectionStats, percentage: 100 };
      renderWithProviders(
        <ShareModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          onDownloadImage={mockOnDownloadImage}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          exportColumns={6}
          onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
          collectionStats={statsAt100}
          exportOnlyMissing={false}
          onExportOnlyMissingChange={mockOnExportOnlyMissingChange}
        />
      );

      expect(screen.queryByText(/Exporter uniquement les cartes manquantes/i)).not.toBeInTheDocument();
    });

    it('should call onExportOnlyMissingChange when checkbox is toggled', async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <ShareModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          onDownloadImage={mockOnDownloadImage}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          exportColumns={6}
          onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
          collectionStats={mockCollectionStats}
          exportOnlyMissing={false}
          onExportOnlyMissingChange={mockOnExportOnlyMissingChange}
        />
      );

      const checkbox = screen.getByRole('checkbox');
      await user.click(checkbox);

      expect(mockOnExportOnlyMissingChange).toHaveBeenCalledWith(true);
    });
  });

  describe('Modal closing', () => {
    it('should call onClose when close button is clicked', async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <ShareModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          onDownloadImage={mockOnDownloadImage}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          exportColumns={6}
          onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const closeButton = screen.getByText('Fermer');
      await user.click(closeButton);

      expect(mockOnClose).toHaveBeenCalled();
    });

    it('should call onClose when X button is clicked', async () => {
      const user = userEvent.setup();
      const { container } = renderWithProviders(
        <ShareModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          onDownloadImage={mockOnDownloadImage}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          exportColumns={6}
          onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const xButton = container.querySelector('button svg[viewBox="0 0 24 24"]')?.parentElement;
      if (xButton) {
        await user.click(xButton);
      }

      expect(mockOnClose).toHaveBeenCalled();
    });

    it('should call onClose when clicking on backdrop', async () => {
      const user = userEvent.setup();
      const { container } = renderWithProviders(
        <ShareModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          onDownloadImage={mockOnDownloadImage}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          exportColumns={6}
          onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const backdrop = container.querySelector('.fixed.inset-0');
      if (backdrop) {
        await user.click(backdrop);
      }

      expect(mockOnClose).toHaveBeenCalled();
    });

    it('should not call onClose when clicking inside modal content', async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <ShareModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          onDownloadImage={mockOnDownloadImage}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          exportColumns={6}
          onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const modalTitle = screen.getByText('Partager le deck');
      await user.click(modalTitle);

      expect(mockOnClose).not.toHaveBeenCalled();
    });
  });

  describe('Preview image generation', () => {
    it('should show loading state while generating preview', () => {
      renderWithProviders(
        <ShareModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          onDownloadImage={mockOnDownloadImage}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          exportColumns={6}
          onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      expect(screen.getByText(/Génération de l'aperçu/i)).toBeInTheDocument();
    });
  });

  describe('Sort mode selection', () => {
    it('should call onExportSortModeChange when type sort is selected', async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <ShareModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          onDownloadImage={mockOnDownloadImage}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          exportColumns={6}
          onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const typeButton = screen.getByText('Par type');
      await user.click(typeButton);

      expect(mockOnExportSortModeChange).toHaveBeenCalledWith('type');
    });

    it('should call onExportSortModeChange when cost sort is selected', async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <ShareModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          onDownloadImage={mockOnDownloadImage}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="type"
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const costButton = screen.getByText('Par coût');
      await user.click(costButton);

      expect(mockOnExportSortModeChange).toHaveBeenCalledWith('cost');
    });

    it('should call onExportSortModeChange when name sort is selected', async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <ShareModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          onDownloadImage={mockOnDownloadImage}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          exportColumns={6}
          onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const nameButton = screen.getByText('Par nom');
      await user.click(nameButton);

      expect(mockOnExportSortModeChange).toHaveBeenCalledWith('name');
    });

    it('should highlight the selected sort mode', () => {
      renderWithProviders(
        <ShareModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          onDownloadImage={mockOnDownloadImage}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="type"
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const typeButton = screen.getByText('Par type');
      expect(typeButton.parentElement).toHaveClass('bg-purple-600');
    });
  });
});

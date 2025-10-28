import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ExportDeckModal } from './ExportDeckModal';
import { LanguageProvider } from '../../i18n/LanguageContext';
import * as deckExport from '../../utils/deckExport';
import * as deckImageExport from '../../utils/deckImageExport';
import type { DeckWithCards } from '../../types/deck.types';
import { DeckFormat } from '../../types/deck.types';
import { CardType, CardRarity } from '../../types/card.types';

const mockDeck: DeckWithCards = {
  id: 'deck-1',
  userId: 'user-1',
  name: 'Test Deck',
  description: 'A test deck',
  format: DeckFormat.CORE,
  colors: ['Amber', 'Steel'],
  archetypes: ['Aggro'],
  isValid: true,
  isPublic: false,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  deckCards: [
    {
      id: 'dc-1',
      deckId: 'deck-1',
      cardId: 'card-1',
      quantity: 2,
      isSideboard: false,
      card: {
        id: 'card-1',
        globalId: 1,
        setCode: '1',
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
        rarity: CardRarity.COMMON,
        imageUrl: 'http://example.com/card1.jpg',
        imageFoilUrl: null,
        coreAllowed: true,
        coreBannedSince: null,
        infinityAllowed: true,
        infinityBannedSince: null,
        subtypes: ['Hero'],
        artists: ['Artist 1'],
        createdAt: new Date('2024-01-01'),
        updatedAt: new Date('2024-01-01'),
        translations: [
          {
            id: 'trans-1',
            cardId: 'card-1',
            language: 'en',
            name: 'Mickey Mouse',
            version: 'Brave Little Tailor',
            fullName: 'Mickey Mouse - Brave Little Tailor',
            text: 'Some ability text',
            flavorText: 'Some flavor text',
            imageUrl: 'http://example.com/card1.jpg',
            abilities: [],
            keywordAbilities: [],
          },
        ],
      },
    },
  ],
};

const renderWithLanguage = (
  component: React.ReactElement,
  language: 'fr' | 'en' | 'de' | 'it' = 'fr'
) => {
  return render(
    <LanguageProvider defaultLanguage={language}>{component}</LanguageProvider>
  );
};

// Mock modules
vi.mock('../../utils/deckExport', async () => {
  const actual = await vi.importActual('../../utils/deckExport');
  return {
    ...actual,
    copyToClipboard: vi.fn(),
    downloadJSON: vi.fn(),
  };
});

vi.mock('../../utils/deckImageExport', () => ({
  triggerDeckImageExport: vi.fn(),
}));

describe('ExportDeckModal', () => {
  const mockOnClose = vi.fn();
  const mockOnExportViewModeChange = vi.fn();
  const mockOnExportSortModeChange = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(deckExport.copyToClipboard).mockResolvedValue(true);

    // Mock window.open
    vi.spyOn(window, 'open').mockImplementation(() => null);
  });

  describe('Modal rendering', () => {
    it('should not render when isOpen is false', () => {
      const { container } = renderWithLanguage(
        <ExportDeckModal
          isOpen={false}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      expect(container.firstChild).toBeNull();
    });

    it('should render when isOpen is true', () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      expect(screen.getByText('Exporter le deck')).toBeInTheDocument();
      expect(screen.getByText('Test Deck')).toBeInTheDocument();
    });

    it('should display deck information', () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      expect(screen.getByText('Test Deck')).toBeInTheDocument();
      expect(screen.getByText(/2 cartes/)).toBeInTheDocument();
    });

    it('should render all export options', () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      expect(screen.getByText('Copier dans le presse-papier')).toBeInTheDocument();
      expect(screen.getByText('Exporter en image')).toBeInTheDocument();
      expect(screen.getByText('Exporter en JSON')).toBeInTheDocument();
      expect(screen.getByText('Jouer sur Ink Table')).toBeInTheDocument();
      expect(screen.getByText('Jouer sur Lorcanito')).toBeInTheDocument();
    });
  });

  describe('Copy to clipboard functionality', () => {
    it('should show language choice when copy button is clicked in English', async () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />,
        'en'
      );

      const copyButton = screen.getByText('Copy to clipboard');
      fireEvent.click(copyButton);

      await waitFor(() => {
        expect(screen.getByText(/Choose.*language/i)).toBeInTheDocument();
        expect(screen.getByText('🇬🇧 English')).toBeInTheDocument();
      });
    });

    it('should show language choice when copy button is clicked in French', async () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />,
        'fr'
      );

      const copyButton = screen.getByText('Copier dans le presse-papier');
      fireEvent.click(copyButton);

      await waitFor(() => {
        expect(screen.getByText(/Choisissez la langue/)).toBeInTheDocument();
      });
    });

    it('should copy in English when English is selected from language choice', async () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />,
        'fr'
      );

      // Click copy button
      const copyButton = screen.getByText('Copier dans le presse-papier');
      fireEvent.click(copyButton);

      // Wait for language choice to appear
      await waitFor(() => {
        expect(screen.getByText('🇬🇧 English')).toBeInTheDocument();
      });

      // Click English option
      const englishButton = screen.getByText('🇬🇧 English');
      fireEvent.click(englishButton);

      await waitFor(() => {
        expect(deckExport.copyToClipboard).toHaveBeenCalled();
      });
    });

    it('should show success message after successful copy', async () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />,
        'en'
      );

      const copyButton = screen.getByText('Copy to clipboard');
      fireEvent.click(copyButton);

      // Wait for language choice and select English
      await waitFor(() => {
        expect(screen.getByText('🇬🇧 English')).toBeInTheDocument();
      });

      const englishButton = screen.getByText('🇬🇧 English');
      fireEvent.click(englishButton);

      await waitFor(() => {
        expect(screen.getByText(/Copied to clipboard/)).toBeInTheDocument();
      });
    });

    it('should show error message on copy failure', async () => {
      vi.mocked(deckExport.copyToClipboard).mockResolvedValue(false);

      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />,
        'en'
      );

      const copyButton = screen.getByText('Copy to clipboard');
      fireEvent.click(copyButton);

      // Wait for language choice and select English
      await waitFor(() => {
        expect(screen.getByText('🇬🇧 English')).toBeInTheDocument();
      });

      const englishButton = screen.getByText('🇬🇧 English');
      fireEvent.click(englishButton);

      await waitFor(() => {
        expect(screen.getByText(/Copy failed/)).toBeInTheDocument();
      });
    });
  });

  describe('Image export functionality', () => {
    it('should show view mode choice when export image is clicked', async () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const imageButton = screen.getByText('Exporter en image');
      fireEvent.click(imageButton);

      await waitFor(() => {
        expect(screen.getByText(/Choisissez le mode de vue/)).toBeInTheDocument();
      });
    });

    it('should display all view mode options', async () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const imageButton = screen.getByText('Exporter en image');
      fireEvent.click(imageButton);

      await waitFor(() => {
        expect(screen.getByText('Empilée')).toBeInTheDocument();
        expect(screen.getByText('Badge')).toBeInTheDocument();
        expect(screen.getByText('Liste')).toBeInTheDocument();
      });
    });

    it('should call onExportViewModeChange when view mode is selected', async () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      // Click export image
      const imageButton = screen.getByText('Exporter en image');
      fireEvent.click(imageButton);

      // Wait for view mode choice
      await waitFor(() => {
        expect(screen.getByText('Liste')).toBeInTheDocument();
      });

      // Select list view
      const listButton = screen.getByText('Liste');
      fireEvent.click(listButton);

      await waitFor(() => {
        expect(mockOnExportViewModeChange).toHaveBeenCalledWith('list');
      });
    });

    it('should save view mode to localStorage', async () => {
      const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');

      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const imageButton = screen.getByText('Exporter en image');
      fireEvent.click(imageButton);

      await waitFor(() => {
        expect(screen.getByText('Badge')).toBeInTheDocument();
      });

      const badgeButton = screen.getByText('Badge');
      fireEvent.click(badgeButton);

      await waitFor(() => {
        expect(setItemSpy).toHaveBeenCalledWith('deckExportViewMode', 'badge');
      });
    });

    it('should trigger deck image export after view mode selection', async () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const imageButton = screen.getByText('Exporter en image');
      fireEvent.click(imageButton);

      await waitFor(() => {
        expect(screen.getByText('Empilée')).toBeInTheDocument();
      });

      const stackButton = screen.getByText('Empilée');
      fireEvent.click(stackButton);

      // Click the export confirmation button
      await waitFor(() => {
        expect(screen.getByText('Exporter')).toBeInTheDocument();
      });

      const exportButton = screen.getByText('Exporter');
      fireEvent.click(exportButton);

      // Wait for the setTimeout to complete (100ms delay + some buffer)
      await new Promise(resolve => setTimeout(resolve, 200));

      expect(deckImageExport.triggerDeckImageExport).toHaveBeenCalled();
    });
  });

  describe('JSON export functionality', () => {
    it('should download JSON file when JSON export is clicked', () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const jsonButton = screen.getByText('Exporter en JSON');
      fireEvent.click(jsonButton);

      expect(deckExport.downloadJSON).toHaveBeenCalled();
    });
  });

  describe('External site links', () => {
    it('should open Ink Table with correct URL', () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const inkTableButton = screen.getByText('Jouer sur Ink Table');
      fireEvent.click(inkTableButton);

      expect(window.open).toHaveBeenCalledWith(
        expect.stringContaining('https://inktable.net/lor/import'),
        '_blank'
      );
    });

    it('should open Lorcanito with correct URL', () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const lorcanitoButton = screen.getByText('Jouer sur Lorcanito');
      fireEvent.click(lorcanitoButton);

      expect(window.open).toHaveBeenCalledWith(
        expect.stringContaining('https://db.lorcanito.com/decks/import'),
        '_blank'
      );
    });
  });

  describe('Modal closing', () => {
    it('should call onClose when close button is clicked', () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const closeButtons = screen.getAllByText('Fermer');
      fireEvent.click(closeButtons[0]);

      expect(mockOnClose).toHaveBeenCalled();
    });

    it('should call onClose when X button is clicked', () => {
      const { container } = renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      // Find the X button by SVG path (the close icon)
      const xButton = container.querySelector('button svg[viewBox="0 0 24 24"]')?.parentElement;
      if (xButton) {
        fireEvent.click(xButton);
      }

      expect(mockOnClose).toHaveBeenCalled();
    });

    it('should call onClose when backdrop is clicked', () => {
      const { container } = renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const backdrop = container.firstChild as HTMLElement;
      fireEvent.click(backdrop);

      expect(mockOnClose).toHaveBeenCalled();
    });

    it('should not close when modal content is clicked', () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const modalContent = screen.getByText('Exporter le deck').parentElement;
      if (modalContent) {
        fireEvent.click(modalContent);
      }

      expect(mockOnClose).not.toHaveBeenCalled();
    });
  });

  describe('Multilanguage support', () => {
    it('should render in English', () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />,
        'en'
      );

      expect(screen.getByText('Export deck')).toBeInTheDocument();
      expect(screen.getByText('Copy to clipboard')).toBeInTheDocument();
    });

    it('should render in German', () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />,
        'de'
      );

      expect(screen.getByText('Deck exportieren')).toBeInTheDocument();
      expect(screen.getByText('In Zwischenablage kopieren')).toBeInTheDocument();
    });

    it('should render in Italian', () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />,
        'it'
      );

      expect(screen.getByText('Esporta mazzo')).toBeInTheDocument();
      expect(screen.getByText('Copia negli appunti')).toBeInTheDocument();
    });
  });

  describe('Sort mode selection', () => {
    it('should display sort mode selector when image export is opened', async () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const imageButton = screen.getByText('Exporter en image');
      fireEvent.click(imageButton);

      await waitFor(() => {
        expect(screen.getByText(/Choisissez le tri des cartes/)).toBeInTheDocument();
        expect(screen.getByText('Par type')).toBeInTheDocument();
        expect(screen.getByText('Par coût')).toBeInTheDocument();
        expect(screen.getByText('Par nom')).toBeInTheDocument();
      });
    });

    it('should call onExportSortModeChange when type sort is selected', async () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const imageButton = screen.getByText('Exporter en image');
      fireEvent.click(imageButton);

      await waitFor(() => {
        expect(screen.getByText('Par type')).toBeInTheDocument();
      });

      const typeButton = screen.getByText('Par type');
      fireEvent.click(typeButton);

      await waitFor(() => {
        expect(mockOnExportSortModeChange).toHaveBeenCalledWith('type');
      });
    });

    it('should call onExportSortModeChange when cost sort is selected', async () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="type"
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const imageButton = screen.getByText('Exporter en image');
      fireEvent.click(imageButton);

      await waitFor(() => {
        expect(screen.getByText('Par coût')).toBeInTheDocument();
      });

      const costButton = screen.getByText('Par coût');
      fireEvent.click(costButton);

      await waitFor(() => {
        expect(mockOnExportSortModeChange).toHaveBeenCalledWith('cost');
      });
    });

    it('should call onExportSortModeChange when name sort is selected', async () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const imageButton = screen.getByText('Exporter en image');
      fireEvent.click(imageButton);

      await waitFor(() => {
        expect(screen.getByText('Par nom')).toBeInTheDocument();
      });

      const nameButton = screen.getByText('Par nom');
      fireEvent.click(nameButton);

      await waitFor(() => {
        expect(mockOnExportSortModeChange).toHaveBeenCalledWith('name');
      });
    });

    it('should save sort mode to localStorage', async () => {
      const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');

      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const imageButton = screen.getByText('Exporter en image');
      fireEvent.click(imageButton);

      await waitFor(() => {
        expect(screen.getByText('Par type')).toBeInTheDocument();
      });

      const typeButton = screen.getByText('Par type');
      fireEvent.click(typeButton);

      await waitFor(() => {
        expect(setItemSpy).toHaveBeenCalledWith('deckExportSortMode', 'type');
      });
    });

    it('should highlight the selected sort mode', async () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="type"
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const imageButton = screen.getByText('Exporter en image');
      fireEvent.click(imageButton);

      await waitFor(() => {
        const typeButton = screen.getByText('Par type');
        expect(typeButton.parentElement).toHaveClass('bg-blue-600');
      });
    });
  });
});

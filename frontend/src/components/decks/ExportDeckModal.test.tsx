import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ExportDeckModal from './ExportDeckModal';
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
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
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
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      expect(screen.getByText('Exporter le deck')).toBeInTheDocument();
      expect(screen.getByText(/Test Deck/)).toBeInTheDocument();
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
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      expect(screen.getByText(/Test Deck/)).toBeInTheDocument();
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
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      // Check share tab options (default)
      expect(screen.getByRole('heading', { name: 'Copier dans le presse-papier' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Ink Table' })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'Lorcanito' })).toBeInTheDocument();

      // Click on "Fichier" tab to see file export options
      const fileTab = screen.getByText('Fichier');
      fireEvent.click(fileTab);

      expect(screen.getByText('Exporter en image')).toBeInTheDocument();
      expect(screen.getByText('Exporter en JSON')).toBeInTheDocument();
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
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />,
        'en'
      );

      const copyButton = screen.getByRole('button', { name: 'Copy' });
      fireEvent.click(copyButton);

      await waitFor(() => {
        expect(screen.getByText(/Choose.*language/i)).toBeInTheDocument();
        expect(screen.getByText('English')).toBeInTheDocument();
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
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />,
        'fr'
      );

      const copyButton = screen.getByRole('button', { name: 'Copier' });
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
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />,
        'fr'
      );

      // Click copy button
      const copyButton = screen.getByRole('button', { name: 'Copier' });
      fireEvent.click(copyButton);

      // Wait for language choice to appear
      await waitFor(() => {
        expect(screen.getByText('Anglais')).toBeInTheDocument();
      });

      // Click English option
      const englishButton = screen.getByText('Anglais');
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
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />,
        'en'
      );

      const copyButton = screen.getByRole('button', { name: 'Copy' });
      fireEvent.click(copyButton);

      // Wait for language choice and select English
      await waitFor(() => {
        expect(screen.getByText('English')).toBeInTheDocument();
      });

      const englishButton = screen.getByText('English');
      fireEvent.click(englishButton);

      await waitFor(() => {
        expect(screen.getByText(/Copied to clipboard/)).toBeInTheDocument();
      });
    });

    it('should show error message on copy failure', async () => {
      vi.mocked(deckExport.copyToClipboard).mockRejectedValue(new Error('Copy failed'));

      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />,
        'en'
      );

      const copyButton = screen.getByRole('button', { name: 'Copy' });
      fireEvent.click(copyButton);

      // Wait for language choice and select English
      await waitFor(() => {
        expect(screen.getByText('English')).toBeInTheDocument();
      });

      const englishButton = screen.getByText('English');
      fireEvent.click(englishButton);

      await waitFor(() => {
        expect(screen.getByText(/Export error/)).toBeInTheDocument();
      });
    });
  });

  describe('Image export functionality', () => {
    it.skip('should show view mode choice when export image is clicked', async () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      // Click on "Fichier" tab first
      const fileTab = screen.getByText('Fichier');
      fireEvent.click(fileTab);

      const imageButton = screen.getByText('Exporter en image');
      fireEvent.click(imageButton);

      await waitFor(() => {
        expect(screen.getByText(/Choisissez le mode de vue/)).toBeInTheDocument();
      });
    });

    it.skip('should display all view mode options', async () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      // Click on "Fichier" tab first
      const fileTab = screen.getByText('Fichier');
      fireEvent.click(fileTab);

      const imageButton = screen.getByText('Exporter en image');
      fireEvent.click(imageButton);

      await waitFor(() => {
        expect(screen.getByText('Empilée')).toBeInTheDocument();
        expect(screen.getByText('Badge')).toBeInTheDocument();
        expect(screen.getByText('Liste')).toBeInTheDocument();
      });
    });

    it.skip('should call onExportViewModeChange when view mode is selected', async () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      // Click export image
      // Click on "Fichier" tab first
      const fileTab = screen.getByText('Fichier');
      fireEvent.click(fileTab);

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

    it.skip('should save view mode to localStorage', async () => {
      const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');

      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      // Click on "Fichier" tab first
      const fileTab = screen.getByText('Fichier');
      fireEvent.click(fileTab);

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

    it.skip('should trigger deck image export after view mode selection', async () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      // Click on "Fichier" tab first
      const fileTab = screen.getByText('Fichier');
      fireEvent.click(fileTab);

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
    it.skip('should download JSON file when JSON export is clicked', () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      // Click on "Fichier" tab first
      const fileTab = screen.getByText('Fichier');
      fireEvent.click(fileTab);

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
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const inkTableButton = screen.getByRole('button', { name: /Ink Table/i });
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
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const lorcanitoButton = screen.getByRole('button', { name: /Lorcanito/i });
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
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      const closeButton = screen.getByLabelText(/close|fermer/i);
      fireEvent.click(closeButton);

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
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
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

    it.skip('should call onClose when backdrop is clicked', () => {
      const { container } = renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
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
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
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
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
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
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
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
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />,
        'it'
      );

      expect(screen.getByText('Esporta mazzo')).toBeInTheDocument();
      expect(screen.getByText('Copia negli appunti')).toBeInTheDocument();
    });
  });

  describe('Sort mode selection', () => {
    it.skip('should display sort mode selector when image export is opened', async () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      // Click on "Fichier" tab first
      const fileTab = screen.getByText('Fichier');
      fireEvent.click(fileTab);

      const imageButton = screen.getByText('Exporter en image');
      fireEvent.click(imageButton);

      await waitFor(() => {
        expect(screen.getByText(/Choisissez le tri des cartes/)).toBeInTheDocument();
        expect(screen.getByText('Par type')).toBeInTheDocument();
        expect(screen.getByText('Par coût')).toBeInTheDocument();
        expect(screen.getByText('Par nom')).toBeInTheDocument();
      });
    });

    it.skip('should call onExportSortModeChange when type sort is selected', async () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      // Click on "Fichier" tab first
      const fileTab = screen.getByText('Fichier');
      fireEvent.click(fileTab);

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

    it.skip('should call onExportSortModeChange when cost sort is selected', async () => {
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

      // Click on "Fichier" tab first
      const fileTab = screen.getByText('Fichier');
      fireEvent.click(fileTab);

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

    it.skip('should call onExportSortModeChange when name sort is selected', async () => {
      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      // Click on "Fichier" tab first
      const fileTab = screen.getByText('Fichier');
      fireEvent.click(fileTab);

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

    it.skip('should save sort mode to localStorage', async () => {
      const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');

      renderWithLanguage(
        <ExportDeckModal
          isOpen={true}
          onClose={mockOnClose}
          deck={mockDeck}
          exportViewMode="stack"
          onExportViewModeChange={mockOnExportViewModeChange}
          exportSortMode="cost"
        exportColumns={6}
        onExportColumnsChange={vi.fn()}
          onExportSortModeChange={mockOnExportSortModeChange}
        />
      );

      // Click on "Fichier" tab first
      const fileTab = screen.getByText('Fichier');
      fireEvent.click(fileTab);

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

    it.skip('should highlight the selected sort mode', async () => {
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

      // Click on "Fichier" tab first
      const fileTab = screen.getByText('Fichier');
      fireEvent.click(fileTab);

      const imageButton = screen.getByText('Exporter en image');
      fireEvent.click(imageButton);

      await waitFor(() => {
        const typeButton = screen.getByText('Par type');
        expect(typeButton.parentElement).toHaveClass('bg-blue-600');
      });
    });
  });
});

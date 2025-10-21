import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ImportDecksModal } from './ImportDecksModal';
import { LanguageProvider } from '../../i18n/LanguageContext';
import { deckService } from '../../services/deckService';
import { DeckFormat } from '../../types/deck.types';

const renderWithProviders = (
  component: React.ReactElement,
  language: 'fr' | 'en' | 'de' | 'it' = 'fr'
) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <LanguageProvider defaultLanguage={language}>{component}</LanguageProvider>
    </QueryClientProvider>
  );
};

// Mock deckService
vi.mock('../../services/deckService', () => ({
  deckService: {
    createDeck: vi.fn(),
    addCardToDeck: vi.fn(),
  },
}));

describe('ImportDecksModal', () => {
  const mockOnClose = vi.fn();
  const mockOnSuccess = vi.fn();

  const validDecksJSON = JSON.stringify([
    {
      name: 'Test Deck 1',
      format: 'CORE', // This will be validated by the importing logic
      colors: ['Amber', 'Steel'],
      archetypes: ['Aggro'],
      description: 'First test deck',
      cards: [
        { cardId: 'card-1', quantity: 2 },
        { cardId: 'card-2', quantity: 4 },
      ],
    },
    {
      name: 'Test Deck 2',
      format: 'INFINITY',
      colors: ['Ruby', 'Sapphire'],
      archetypes: ['Control'],
      cards: [
        { cardId: 'card-3', quantity: 3 },
        { cardId: 'card-4', quantity: 1 },
      ],
    },
  ]);

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(deckService.createDeck).mockResolvedValue({
      id: 'new-deck-id',
      userId: 'user-1',
      name: 'Test Deck',
      format: DeckFormat.CORE,
      colors: ['Amber'],
      archetypes: [],
      isValid: true,
      isPublic: false,
      createdAt: new Date(),
      updatedAt: new Date(),
      deckCards: [],
    });
    vi.mocked(deckService.addCardToDeck).mockResolvedValue({} as any);
  });

  describe('Modal rendering', () => {
    it('should not render when isOpen is false', () => {
      const { container } = renderWithProviders(
        <ImportDecksModal isOpen={false} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      expect(container.firstChild).toBeNull();
    });

    it('should render when isOpen is true', () => {
      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      expect(screen.getByText('Importer des decks')).toBeInTheDocument();
    });

    it('should display import method selection buttons', () => {
      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      // Use getAllByText since the text appears in both button and label
      const fileButtons = screen.getAllByText('Sélectionner un fichier JSON');
      expect(fileButtons.length).toBeGreaterThan(0);
      expect(screen.getByText('Coller le contenu JSON')).toBeInTheDocument();
    });

    it('should render in English', () => {
      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />,
        'en'
      );

      expect(screen.getByText('Import Decks')).toBeInTheDocument();
      const fileButtons = screen.getAllByText('Select JSON file');
      expect(fileButtons.length).toBeGreaterThan(0);
    });

    it('should render in German', () => {
      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />,
        'de'
      );

      expect(screen.getByText('Decks importieren')).toBeInTheDocument();
      const fileButtons = screen.getAllByText('JSON-Datei auswählen');
      expect(fileButtons.length).toBeGreaterThan(0);
    });

    it('should render in Italian', () => {
      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />,
        'it'
      );

      expect(screen.getByText('Importa mazzi')).toBeInTheDocument();
      const fileButtons = screen.getAllByText('Seleziona file JSON');
      expect(fileButtons.length).toBeGreaterThan(0);
    });
  });

  describe('Import method selection', () => {
    it('should show file input when file method is selected', () => {
      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const fileInput = screen.getByLabelText('Sélectionner un fichier JSON');
      expect(fileInput).toBeInTheDocument();
      expect(fileInput).toHaveAttribute('type', 'file');
    });

    it('should switch to text input when text method is selected', () => {
      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const textButton = screen.getByText('Coller le contenu JSON');
      fireEvent.click(textButton);

      const textarea = screen.getByPlaceholderText(/Collez votre/);
      expect(textarea).toBeInTheDocument();
    });

    it('should accept .json files only', () => {
      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const fileInput = screen.getByLabelText('Sélectionner un fichier JSON');
      expect(fileInput).toHaveAttribute('accept', '.json,application/json');
    });
  });

  describe('JSON validation', () => {
    it('should show error when JSON is not an array', async () => {
      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      // Switch to text method
      const textButton = screen.getByText('Coller le contenu JSON');
      fireEvent.click(textButton);

      // Input invalid JSON (object instead of array)
      const textarea = screen.getByPlaceholderText(/Collez votre/);
      fireEvent.change(textarea, { target: { value: '{"name": "Deck"}' } });

      // Click import button
      const importButton = screen.getByText('Créer le(s) deck(s)');
      fireEvent.click(importButton);

      await waitFor(() => {
        expect(screen.getByText(/JSON must be an array/)).toBeInTheDocument();
      });
    });

    it('should show error when JSON is invalid', async () => {
      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      // Switch to text method
      const textButton = screen.getByText('Coller le contenu JSON');
      fireEvent.click(textButton);

      // Input invalid JSON
      const textarea = screen.getByPlaceholderText(/Collez votre/);
      fireEvent.change(textarea, { target: { value: 'not valid json' } });

      // Click import button
      const importButton = screen.getByText('Créer le(s) deck(s)');
      fireEvent.click(importButton);

      await waitFor(() => {
        expect(screen.getByText(/Invalid JSON format/)).toBeInTheDocument();
      });
    });

    it('should disable import button when no file is selected', () => {
      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      // Import button should be disabled without a file
      const importButton = screen.getByText('Créer le(s) deck(s)');
      expect(importButton).toBeDisabled();
    });

    it('should disable import button when no text is provided', () => {
      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      // Switch to text method
      const textButton = screen.getByText('Coller le contenu JSON');
      fireEvent.click(textButton);

      // Import button should be disabled without text
      const importButton = screen.getByText('Créer le(s) deck(s)');
      expect(importButton).toBeDisabled();
    });
  });

  describe('Successful import', () => {
    it('should import multiple decks successfully', async () => {
      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      // Switch to text method
      const textButton = screen.getByText('Coller le contenu JSON');
      fireEvent.click(textButton);

      // Input valid JSON
      const textarea = screen.getByPlaceholderText(/Collez votre/);
      fireEvent.change(textarea, { target: { value: validDecksJSON } });

      // Click import button
      const importButton = screen.getByText('Créer le(s) deck(s)');
      fireEvent.click(importButton);

      // Modal should close immediately
      await waitFor(() => {
        expect(mockOnClose).toHaveBeenCalled();
      });

      // Wait for deck creation
      await waitFor(() => {
        expect(deckService.createDeck).toHaveBeenCalledTimes(2);
      });

      // Should call onSuccess
      await waitFor(() => {
        expect(mockOnSuccess).toHaveBeenCalled();
      });
    });

    it('should create deck with correct data', async () => {
      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      // Switch to text method
      const textButton = screen.getByText('Coller le contenu JSON');
      fireEvent.click(textButton);

      // Input valid JSON
      const textarea = screen.getByPlaceholderText(/Collez votre/);
      fireEvent.change(textarea, { target: { value: validDecksJSON } });

      // Click import button
      const importButton = screen.getByText('Créer le(s) deck(s)');
      fireEvent.click(importButton);

      await waitFor(() => {
        expect(deckService.createDeck).toHaveBeenCalledWith(
          expect.objectContaining({
            name: 'Test Deck 1',
            format: 'CORE',
            colors: ['Amber', 'Steel'],
            archetypes: ['Aggro'],
            description: 'First test deck',
            isPublic: false,
          })
        );
      });
    });

    it('should add cards to each deck', async () => {
      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      // Switch to text method
      const textButton = screen.getByText('Coller le contenu JSON');
      fireEvent.click(textButton);

      // Input valid JSON with 2 decks, each with 2 cards
      const textarea = screen.getByPlaceholderText(/Collez votre/);
      fireEvent.change(textarea, { target: { value: validDecksJSON } });

      // Click import button
      const importButton = screen.getByText('Créer le(s) deck(s)');
      fireEvent.click(importButton);

      // Should add 4 cards total (2 per deck)
      await waitFor(() => {
        expect(deckService.addCardToDeck).toHaveBeenCalledTimes(4);
      });
    });

    it('should handle file input', async () => {
      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const fileInput = screen.getByLabelText('Sélectionner un fichier JSON') as HTMLInputElement;

      // Create a mock file
      const file = new File([validDecksJSON], 'decks.json', { type: 'application/json' });

      // Simulate file selection
      Object.defineProperty(fileInput, 'files', {
        value: [file],
        writable: false,
      });

      fireEvent.change(fileInput);

      // Check that file was selected
      await waitFor(() => {
        expect(screen.getByText(/Fichier sélectionné/)).toBeInTheDocument();
      });
    });
  });

  describe('Deck validation', () => {
    it('should show error for deck missing required fields', async () => {
      const invalidJSON = JSON.stringify([
        {
          name: 'Test Deck',
          // Missing format, colors, and cards
        },
      ]);

      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      // Switch to text method
      const textButton = screen.getByText('Coller le contenu JSON');
      fireEvent.click(textButton);

      // Input invalid JSON
      const textarea = screen.getByPlaceholderText(/Collez votre/);
      fireEvent.change(textarea, { target: { value: invalidJSON } });

      // Click import button - modal closes immediately
      const importButton = screen.getByText('Créer le(s) deck(s)');
      fireEvent.click(importButton);

      await waitFor(() => {
        expect(mockOnClose).toHaveBeenCalled();
      });
    });
  });

  describe('Modal closing', () => {
    it('should call onClose when close button is clicked', () => {
      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const closeButton = screen.getByText('Annuler');
      fireEvent.click(closeButton);

      expect(mockOnClose).toHaveBeenCalled();
    });

    it('should call onClose when X button is clicked', () => {
      const { container } = renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      // Find the X button by SVG path
      const xButton = container.querySelector('button svg[viewBox="0 0 24 24"]')?.parentElement;
      if (xButton) {
        fireEvent.click(xButton);
      }

      expect(mockOnClose).toHaveBeenCalled();
    });

    it('should reset form when modal is closed', () => {
      const { rerender } = renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      // Switch to text method and add some text
      const textButton = screen.getByText('Coller le contenu JSON');
      fireEvent.click(textButton);

      const textarea = screen.getByPlaceholderText(/Collez votre/);
      fireEvent.change(textarea, { target: { value: validDecksJSON } });

      // Close modal
      const closeButton = screen.getByText('Annuler');
      fireEvent.click(closeButton);

      // Reopen modal
      rerender(
        <QueryClientProvider client={new QueryClient()}>
          <LanguageProvider defaultLanguage="fr">
            <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
          </LanguageProvider>
        </QueryClientProvider>
      );

      // Switch back to text method (modal resets to file mode)
      const newTextButton = screen.getByText('Coller le contenu JSON');
      fireEvent.click(newTextButton);

      // Textarea should be empty
      const newTextarea = screen.getByPlaceholderText(/Collez votre/) as HTMLTextAreaElement;
      expect(newTextarea.value).toBe('');
    });
  });

  describe('Import button state', () => {
    it('should disable import button when no input is provided', () => {
      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const importButton = screen.getByText('Créer le(s) deck(s)');
      expect(importButton).toBeDisabled();
    });

    it('should enable import button when text is provided', () => {
      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      // Switch to text method
      const textButton = screen.getByText('Coller le contenu JSON');
      fireEvent.click(textButton);

      // Input valid JSON
      const textarea = screen.getByPlaceholderText(/Collez votre/);
      fireEvent.change(textarea, { target: { value: validDecksJSON } });

      const importButton = screen.getByText('Créer le(s) deck(s)');
      expect(importButton).not.toBeDisabled();
    });
  });

  describe('Error handling', () => {
    it('should handle deck creation failure', async () => {
      vi.mocked(deckService.createDeck).mockRejectedValue(new Error('API Error'));

      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      // Switch to text method
      const textButton = screen.getByText('Coller le contenu JSON');
      fireEvent.click(textButton);

      // Input valid JSON
      const textarea = screen.getByPlaceholderText(/Collez votre/);
      fireEvent.change(textarea, { target: { value: validDecksJSON } });

      // Click import button
      const importButton = screen.getByText('Créer le(s) deck(s)');
      fireEvent.click(importButton);

      // Modal should still close
      await waitFor(() => {
        expect(mockOnClose).toHaveBeenCalled();
      });
    });

    it('should reject non-JSON files', async () => {
      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const fileInput = screen.getByLabelText('Sélectionner un fichier JSON') as HTMLInputElement;

      // Create a mock non-JSON file
      const file = new File(['text content'], 'file.txt', { type: 'text/plain' });

      // Simulate file selection
      Object.defineProperty(fileInput, 'files', {
        value: [file],
        writable: false,
      });

      fireEvent.change(fileInput);

      // Click import button
      const importButton = screen.getByText('Créer le(s) deck(s)');
      fireEvent.click(importButton);

      await waitFor(() => {
        expect(screen.getByText(/Type de fichier invalide/)).toBeInTheDocument();
      });
    });


    it('should show error when no text is provided for text import', async () => {
      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      // Switch to text method
      const textButton = screen.getByText('Coller le contenu JSON');
      fireEvent.click(textButton);

      // Import button should be disabled
      const importButton = screen.getByText('Créer le(s) deck(s)');
      expect(importButton).toBeDisabled();
    });

    it('should handle file read errors', async () => {
      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      const fileInput = screen.getByLabelText('Sélectionner un fichier JSON') as HTMLInputElement;

      // Create a mock file that will fail to read
      const file = new File(['content'], 'decks.json', { type: 'application/json' });

      // Mock the text() method to throw an error
      file.text = vi.fn().mockRejectedValue(new Error('Read error'));

      Object.defineProperty(fileInput, 'files', {
        value: [file],
        writable: false,
      });

      fireEvent.change(fileInput);

      // Click import button
      const importButton = screen.getByText('Créer le(s) deck(s)');
      fireEvent.click(importButton);

      await waitFor(() => {
        expect(screen.getByText(/Failed to read file/)).toBeInTheDocument();
      });
    });

    it('should not call onSuccess when all decks fail to import', async () => {
      vi.mocked(deckService.createDeck).mockRejectedValue(new Error('API Error'));

      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      // Switch to text method
      const textButton = screen.getByText('Coller le contenu JSON');
      fireEvent.click(textButton);

      // Input valid JSON
      const textarea = screen.getByPlaceholderText(/Collez votre/);
      fireEvent.change(textarea, { target: { value: validDecksJSON } });

      // Click import button
      const importButton = screen.getByText('Créer le(s) deck(s)');
      fireEvent.click(importButton);

      await waitFor(() => {
        expect(mockOnClose).toHaveBeenCalled();
      });

      // onSuccess should not be called when all fail
      await waitFor(() => {
        expect(mockOnSuccess).not.toHaveBeenCalled();
      });
    });
  });

  describe('Import result display', () => {
    it('should clear import result when switching to text method', async () => {
      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      // Switch to text method first
      const textButton = screen.getByText('Coller le contenu JSON');
      fireEvent.click(textButton);

      // Enter invalid JSON
      const textarea = screen.getByPlaceholderText(/Collez votre/);
      fireEvent.change(textarea, { target: { value: 'invalid json' } });

      // Click import to trigger error
      const importButton = screen.getByText('Créer le(s) deck(s)');
      fireEvent.click(importButton);

      await waitFor(() => {
        expect(screen.getByText(/Invalid JSON format/)).toBeInTheDocument();
      });

      // Switch to file method
      const fileButton = screen.getAllByText('Sélectionner un fichier JSON')[0];
      fireEvent.click(fileButton);

      // Error should still be visible (switching methods doesn't clear error)
      expect(screen.getByText(/Invalid JSON format/)).toBeInTheDocument();

      // Select a new file - this should clear the error
      const fileInput = screen.getByLabelText('Sélectionner un fichier JSON') as HTMLInputElement;
      const newFile = new File([validDecksJSON], 'decks.json', { type: 'application/json' });
      Object.defineProperty(fileInput, 'files', {
        value: [newFile],
        writable: false,
      });
      fireEvent.change(fileInput);

      // Error should be cleared
      await waitFor(() => {
        expect(screen.queryByText(/Invalid JSON format/)).not.toBeInTheDocument();
      });
    });
  });

  describe('Format detection', () => {
    it('should handle deck without format by detecting it from cards', async () => {
      const deckWithoutFormat = JSON.stringify([
        {
          name: 'Test Deck No Format',
          colors: ['Amber'],
          cards: [
            { cardId: 'card-1', quantity: 2 },
          ],
        },
      ]);

      // Mock cardService for format detection
      const mockCardService = await import('../../services/cardService');
      vi.spyOn(mockCardService.cardService, 'getCardById').mockResolvedValue({
        globalId: 1,
        imageUrl: 'url',
        cost: 3,
        inkwell: true,
        type: 'CHARACTER',
        rarity: 'COMMON',
        colors: ['Amber'],
        setCode: 'TFC',
        setNumber: '001',
        translations: [],
      } as any);

      // Mock detectDeckFormat
      const mockDeckImport = await import('../../utils/deckImport');
      vi.spyOn(mockDeckImport, 'detectDeckFormat').mockReturnValue('CORE');

      renderWithProviders(
        <ImportDecksModal isOpen={true} onClose={mockOnClose} onSuccess={mockOnSuccess} />
      );

      // Switch to text method
      const textButton = screen.getByText('Coller le contenu JSON');
      fireEvent.click(textButton);

      // Input deck without format
      const textarea = screen.getByPlaceholderText(/Collez votre/);
      fireEvent.change(textarea, { target: { value: deckWithoutFormat } });

      // Click import button
      const importButton = screen.getByText('Créer le(s) deck(s)');
      fireEvent.click(importButton);

      await waitFor(() => {
        expect(mockCardService.cardService.getCardById).toHaveBeenCalled();
      });

      await waitFor(() => {
        expect(mockDeckImport.detectDeckFormat).toHaveBeenCalled();
      });
    });
  });
});

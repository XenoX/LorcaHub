import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLanguage } from '@/i18n/LanguageContext';
import { deckService } from '@/services/deckService';
import { cardService } from '@/services/cardService';
import { DeckFormat } from '@/types/deck.types';
import type { DeckImportData } from '@/utils/deckImport';
import { detectDeckFormat } from '@/utils/deckImport';

interface ImportDecksModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

interface ImportResult {
  success: number;
  failed: number;
  errors: { deckName: string; error: string }[];
}

export function ImportDecksModal({ isOpen, onClose, onSuccess }: ImportDecksModalProps) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  const [importMethod, setImportMethod] = useState<'file' | 'text'>('file');
  const [importText, setImportText] = useState('');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  const resetForm = () => {
    setImportMethod('file');
    setImportText('');
    setImportFile(null);
    setImportResult(null);
    setIsImporting(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  // Create deck mutation
  const createDeckMutation = useMutation({
    mutationFn: async (deckData: DeckImportData) => {
      // If format is not provided, calculate it from cards
      let format = deckData.format as DeckFormat | undefined;

      if (!format) {
        // Fetch all cards to calculate format
        const cardPromises = deckData.cards.map((c) => cardService.getCardById(c.cardId));
        const cardsData = await Promise.all(cardPromises);
        format = detectDeckFormat(cardsData) as DeckFormat;
      }

      const deck = await deckService.createDeck({
        name: deckData.name,
        description: deckData.description,
        format,
        colors: deckData.colors,
        archetypes: deckData.archetypes || [],
        isPublic: false,
      });

      // Add cards to the deck
      for (const card of deckData.cards) {
        await deckService.addCardToDeck(deck.id!, {
          cardId: card.cardId,
          quantity: card.quantity,
        });
      }

      return deck;
    },
  });

  const handleImport = async () => {
    let jsonContent = '';

    // Get JSON content from file or text
    if (importMethod === 'file') {
      if (!importFile) {
        setImportResult({
          success: 0,
          failed: 0,
          errors: [{ deckName: '', error: t.decks.importNoFileSelected || 'Please select a file.' }],
        });
        return;
      }

      if (importFile.type !== 'application/json') {
        setImportResult({
          success: 0,
          failed: 0,
          errors: [{ deckName: '', error: t.decks.importInvalidFileType || 'Invalid file type. Please select a JSON file.' }],
        });
        return;
      }

      try {
        jsonContent = await importFile.text();
      } catch (error) {
        setImportResult({
          success: 0,
          failed: 0,
          errors: [{ deckName: '', error: 'Failed to read file.' }],
        });
        return;
      }
    } else {
      if (!importText.trim()) {
        setImportResult({
          success: 0,
          failed: 0,
          errors: [{ deckName: '', error: t.decks.importNoTextProvided || 'Please paste JSON content.' }],
        });
        return;
      }
      jsonContent = importText;
    }

    // Parse and validate JSON
    let decksData: DeckImportData[];
    try {
      const parsed = JSON.parse(jsonContent);

      // Ensure it's an array
      if (!Array.isArray(parsed)) {
        setImportResult({
          success: 0,
          failed: 0,
          errors: [{ deckName: '', error: 'Invalid format: JSON must be an array of decks.' }],
        });
        return;
      }

      decksData = parsed;
    } catch (error) {
      setImportResult({
        success: 0,
        failed: 0,
        errors: [{ deckName: '', error: 'Invalid JSON format.' }],
      });
      return;
    }

    // Close modal immediately
    handleClose();

    // Import all decks in background
    setIsImporting(true);
    const result: ImportResult = {
      success: 0,
      failed: 0,
      errors: [],
    };

    for (const deckData of decksData) {
      try {
        // Validate deck data (format is now optional)
        if (!deckData.name || !deckData.colors || !deckData.cards) {
          result.failed++;
          result.errors.push({
            deckName: deckData.name || 'Unknown',
            error: 'Invalid deck format: missing required fields.',
          });
          continue;
        }

        // Create deck
        await createDeckMutation.mutateAsync(deckData);
        result.success++;
      } catch (error) {
        result.failed++;
        result.errors.push({
          deckName: deckData.name || 'Unknown',
          error: error instanceof Error ? error.message : 'Failed to import deck.',
        });
      }
    }

    setIsImporting(false);

    // Refresh deck list
    queryClient.invalidateQueries({ queryKey: ['decks'] });

    // Call onSuccess if at least one deck was imported successfully
    if (result.success > 0 && onSuccess) {
      onSuccess();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImportFile(file);
      setImportResult(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-white">
              {t.decks.importAllDecks || 'Import Decks'}
            </h2>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-white transition"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Import method selection */}
          <div className="mb-6">
            <div className="flex gap-2 p-1 bg-gray-700 rounded-lg">
              <button
                onClick={() => setImportMethod('file')}
                className={`flex-1 px-4 py-2 rounded-md font-semibold transition ${
                  importMethod === 'file'
                    ? 'bg-purple-600 text-white'
                    : 'text-gray-300 hover:text-white'
                }`}
              >
                {t.decks.importSelectFile || 'Select File'}
              </button>
              <button
                onClick={() => setImportMethod('text')}
                className={`flex-1 px-4 py-2 rounded-md font-semibold transition ${
                  importMethod === 'text'
                    ? 'bg-purple-600 text-white'
                    : 'text-gray-300 hover:text-white'
                }`}
              >
                {t.decks.importPasteJSON || 'Paste JSON'}
              </button>
            </div>
          </div>

          {/* File selection */}
          {importMethod === 'file' && (
            <div className="mb-6">
              <label
                htmlFor="deck-file"
                className="block text-sm font-medium text-gray-300 mb-2"
              >
                {t.decks.importSelectFile || 'Select JSON file'}
              </label>
              <input
                type="file"
                id="deck-file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none cursor-pointer file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-purple-600 file:text-white hover:file:bg-purple-700 file:cursor-pointer"
              />
              {importFile && (
                <p className="mt-2 text-sm text-gray-400">
                  {t.decks.selectedFile || 'Selected file'}: {importFile.name}
                </p>
              )}
            </div>
          )}

          {/* Text input */}
          {importMethod === 'text' && (
            <div className="mb-6">
              <label
                htmlFor="deck-json"
                className="block text-sm font-medium text-gray-300 mb-2"
              >
                {t.decks.importPasteJSON || 'Paste JSON content'}
              </label>
              <textarea
                id="deck-json"
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                rows={12}
                placeholder={t.decks.importJSONPlaceholder || 'Paste your decks JSON here...'}
                className="w-full px-4 py-3 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none font-mono text-sm"
              />
            </div>
          )}

          {/* Import result */}
          {importResult && (
            <div className="mb-6 p-4 bg-gray-700 rounded-lg">
              <h3 className="text-lg font-semibold text-white mb-3">
                {t.decks.importResults || 'Import Results'}
              </h3>
              <div className="space-y-2">
                <p className="text-green-400">
                  ✓ {importResult.success} {t.decks.decksImportedSuccessfully || 'deck(s) imported successfully'}
                </p>
                {importResult.failed > 0 && (
                  <p className="text-red-400">
                    ✗ {importResult.failed} {t.decks.decksFailedToImport || 'deck(s) failed to import'}
                  </p>
                )}
              </div>

              {/* Errors */}
              {importResult.errors.length > 0 && (
                <div className="mt-4">
                  <h4 className="text-sm font-semibold text-red-400 mb-2">
                    {t.decks.importErrors || 'Errors'}:
                  </h4>
                  <div className="space-y-1 max-h-40 overflow-y-auto">
                    {importResult.errors.map((err, index) => (
                      <p key={index} className="text-sm text-red-300">
                        {err.deckName && `"${err.deckName}": `}{err.error}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Action buttons */}
          <div className="flex justify-end gap-3">
            <button
              onClick={handleClose}
              className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition"
            >
              {importResult && importResult.success > 0 ? t.common.close : t.common.cancel}
            </button>
            <button
              onClick={handleImport}
              disabled={isImporting || (!importFile && !importText.trim())}
              className={`px-6 py-2 rounded-lg font-semibold transition ${
                isImporting || (!importFile && !importText.trim())
                  ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                  : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white'
              }`}
            >
              {isImporting ? (t.decks.importing || 'Importing...') : (t.decks.importConfirmBulk || 'Create Deck(s)')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

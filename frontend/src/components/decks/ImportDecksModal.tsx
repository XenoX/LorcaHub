import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '@/i18n/LanguageContext';
import { deckService } from '@/services/deckService';
import { DeckFormat } from '@/types/deck.types';
import type { DeckImportData, CardSearchResult, ColorTranslations } from '@/utils/deckImport';
import {
  parseDeckFromJSON,
  parseDeckFromText,
  detectDeckColorsFromResults,
  detectDeckFormatFromResults,
  generateDeckName,
} from '@/utils/deckImport';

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

type ImportTab = 'single' | 'bulk';

export function ImportDecksModal({ isOpen, onClose, onSuccess }: ImportDecksModalProps) {
  const { t, language } = useLanguage();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // Tab state
  const [activeTab, setActiveTab] = useState<ImportTab>('single');

  // Single import states
  const [singleImportMethod, setSingleImportMethod] = useState<'json' | 'text'>('text');
  const [singleImportText, setSingleImportText] = useState('');
  const [singleImportFile, setSingleImportFile] = useState<File | null>(null);
  const [singleDeckName, setSingleDeckName] = useState('');
  const [singleImportResults, setSingleImportResults] = useState<CardSearchResult[] | null>(null);
  const [singleImportErrors, setSingleImportErrors] = useState<string[]>([]);
  const [isSingleImporting, setIsSingleImporting] = useState(false);
  const [singleImportedDeckData, setSingleImportedDeckData] = useState<DeckImportData | null>(null);

  // Bulk import states
  const [bulkImportMethod, setBulkImportMethod] = useState<'file' | 'text'>('file');
  const [bulkImportText, setBulkImportText] = useState('');
  const [bulkImportFile, setBulkImportFile] = useState<File | null>(null);
  const [bulkImportResult, setBulkImportResult] = useState<ImportResult | null>(null);
  const [isBulkImporting, setIsBulkImporting] = useState(false);

  const resetForm = () => {
    setActiveTab('single');
    // Reset single import
    setSingleImportMethod('text');
    setSingleImportText('');
    setSingleImportFile(null);
    setSingleDeckName('');
    setSingleImportResults(null);
    setSingleImportErrors([]);
    setIsSingleImporting(false);
    setSingleImportedDeckData(null);
    // Reset bulk import
    setBulkImportMethod('file');
    setBulkImportText('');
    setBulkImportFile(null);
    setBulkImportResult(null);
    setIsBulkImporting(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  // Single deck import mutation - uses batch endpoint for adding cards
  const singleImportMutation = useMutation({
    mutationFn: async (data: DeckImportData) => {
      // Create deck with format from data, or INFINITY as default
      // The backend will recalculate the correct format after adding cards
      const deck = await deckService.createDeck({
        name: data.name,
        description: data.description,
        format: (data.format as DeckFormat) || 'INFINITY',
        colors: data.colors,
        archetypes: data.archetypes || [],
        isPublic: false,
        sharedWithTeam: false,
      });

      // Use batch endpoint to add all cards in a single request
      // The backend recalculates format after adding cards
      await deckService.addCardsToDeckBatch(
        deck.id!,
        data.cards.map((card) => ({
          cardId: card.cardId,
          quantity: card.quantity,
        }))
      );

      return deck;
    },
    onSuccess: (deck) => {
      queryClient.invalidateQueries({ queryKey: ['decks'] });
      handleClose();
      if (deck.id) {
        navigate(`/decks/${deck.id}`);
      }
    },
  });

  // Bulk create deck mutation - uses batch endpoint for adding cards
  const bulkCreateDeckMutation = useMutation({
    mutationFn: async (deckData: DeckImportData) => {
      // Create deck with format from data, or INFINITY as default
      // The backend will recalculate the correct format after adding cards
      const deck = await deckService.createDeck({
        name: deckData.name,
        description: deckData.description,
        format: (deckData.format as DeckFormat) || 'INFINITY',
        colors: deckData.colors,
        archetypes: deckData.archetypes || [],
        isPublic: false,
        sharedWithTeam: false,
      });

      // Use batch endpoint to add all cards in a single request
      // The backend recalculates format after adding cards
      await deckService.addCardsToDeckBatch(
        deck.id!,
        deckData.cards.map((card) => ({
          cardId: card.cardId,
          quantity: card.quantity,
        }))
      );

      return deck;
    },
  });

  // Single import handlers
  const handleSingleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === 'application/json') {
      setSingleImportFile(file);
      setSingleImportErrors([]);
    } else {
      setSingleImportErrors([t.decks.importInvalidFileType || 'Invalid file type. Please select a JSON file.']);
    }
  };

  const handleSingleImportJSON = async () => {
    if (!singleImportFile && !singleImportText) {
      setSingleImportErrors([t.decks.importNoFileSelected || 'Please select a file or paste JSON content.']);
      return;
    }

    setIsSingleImporting(true);
    setSingleImportErrors([]);

    try {
      let jsonContent = singleImportText;
      if (singleImportFile) {
        jsonContent = await singleImportFile.text();
      }

      const deckData = await parseDeckFromJSON(jsonContent);
      setSingleImportedDeckData(deckData);
      setSingleImportErrors([]);
      setSingleImportResults([
        {
          cardId: '',
          quantity: 0,
          name: t.decks.importSuccessMessage || `Deck "${deckData.name}" ready to import with ${deckData.cards.length} cards`,
          found: true,
        },
      ]);
    } catch (error) {
      setSingleImportErrors([
        error instanceof Error ? error.message : (t.decks.importError || 'Failed to parse JSON'),
      ]);
      setSingleImportedDeckData(null);
    } finally {
      setIsSingleImporting(false);
    }
  };

  const handleSingleImportText = async () => {
    if (!singleImportText.trim()) {
      setSingleImportErrors([t.decks.importNoTextProvided || 'Please paste card list.']);
      return;
    }

    setIsSingleImporting(true);
    setSingleImportErrors([]);
    setSingleImportResults([]);

    try {
      const { cards, errors } = await parseDeckFromText(singleImportText, language);
      setSingleImportResults(cards);
      setSingleImportErrors(errors);

      const foundCards = cards.filter((c) => c.found);

      if (foundCards.length > 0) {
        // Use colors and coreAllowed from batch search results - no additional requests needed
        const colors = detectDeckColorsFromResults(foundCards);
        const format = detectDeckFormatFromResults(foundCards);

        // Generate deck name (async - includes current chapter number)
        const generatedName = singleDeckName.trim() || await generateDeckName(foundCards, t.color as ColorTranslations);

        setSingleImportedDeckData({
          name: generatedName,
          format,
          colors,
          archetypes: [],
          cards: foundCards.map((c) => ({ cardId: c.cardId, quantity: c.quantity })),
        });
      } else if (cards.length > 0) {
        setSingleImportErrors([...errors, t.decks.importNoCardsFound || 'No cards were found. Please check the card names.']);
      }
    } catch (error) {
      setSingleImportErrors([
        error instanceof Error ? error.message : (t.decks.importError || 'Failed to import deck'),
      ]);
    } finally {
      setIsSingleImporting(false);
    }
  };

  const handleSingleImport = () => {
    if (singleImportMethod === 'json') {
      handleSingleImportJSON();
    } else {
      handleSingleImportText();
    }
  };

  const handleConfirmSingleImport = () => {
    if (singleImportedDeckData) {
      // Use the current deck name value (in case user modified it after analyzing)
      const deckDataWithUpdatedName = {
        ...singleImportedDeckData,
        name: singleDeckName.trim() || singleImportedDeckData.name,
      };
      singleImportMutation.mutate(deckDataWithUpdatedName);
    }
  };

  // Bulk import handlers
  const handleBulkFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setBulkImportFile(file);
      setBulkImportResult(null);
    }
  };

  const handleBulkImport = async () => {
    let jsonContent = '';

    if (bulkImportMethod === 'file') {
      if (!bulkImportFile) {
        setBulkImportResult({
          success: 0,
          failed: 0,
          errors: [{ deckName: '', error: t.decks.importNoFileSelected || 'Please select a file.' }],
        });
        return;
      }

      if (bulkImportFile.type !== 'application/json') {
        setBulkImportResult({
          success: 0,
          failed: 0,
          errors: [{ deckName: '', error: t.decks.importInvalidFileType || 'Invalid file type. Please select a JSON file.' }],
        });
        return;
      }

      try {
        jsonContent = await bulkImportFile.text();
      } catch {
        setBulkImportResult({
          success: 0,
          failed: 0,
          errors: [{ deckName: '', error: 'Failed to read file.' }],
        });
        return;
      }
    } else {
      if (!bulkImportText.trim()) {
        setBulkImportResult({
          success: 0,
          failed: 0,
          errors: [{ deckName: '', error: t.decks.importNoTextProvided || 'Please paste JSON content.' }],
        });
        return;
      }
      jsonContent = bulkImportText;
    }

    let decksData: DeckImportData[];
    try {
      const parsed = JSON.parse(jsonContent);

      if (!Array.isArray(parsed)) {
        setBulkImportResult({
          success: 0,
          failed: 0,
          errors: [{ deckName: '', error: 'Invalid format: JSON must be an array of decks.' }],
        });
        return;
      }

      decksData = parsed;
    } catch {
      setBulkImportResult({
        success: 0,
        failed: 0,
        errors: [{ deckName: '', error: 'Invalid JSON format.' }],
      });
      return;
    }

    handleClose();

    setIsBulkImporting(true);
    const result: ImportResult = {
      success: 0,
      failed: 0,
      errors: [],
    };

    for (const deckData of decksData) {
      try {
        if (!deckData.name || !deckData.colors || !deckData.cards) {
          result.failed++;
          result.errors.push({
            deckName: deckData.name || 'Unknown',
            error: 'Invalid deck format: missing required fields.',
          });
          continue;
        }

        await bulkCreateDeckMutation.mutateAsync(deckData);
        result.success++;
      } catch (error) {
        result.failed++;
        result.errors.push({
          deckName: deckData.name || 'Unknown',
          error: error instanceof Error ? error.message : 'Failed to import deck.',
        });
      }
    }

    setIsBulkImporting(false);
    queryClient.invalidateQueries({ queryKey: ['decks'] });

    if (result.success > 0 && onSuccess) {
      onSuccess();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      onClick={handleClose}
    >
      <div
        className="bg-gray-800 rounded-none md:rounded-lg p-4 md:p-6 w-full h-full md:h-auto md:max-w-2xl md:mx-4 md:max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-white">
              {t.decks.import || 'Import'}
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

          {/* Tabs */}
          <div className="flex gap-2 mb-6 border-b border-gray-700">
            <button
              type="button"
              onClick={() => setActiveTab('single')}
              className={`px-4 py-2 font-medium transition ${
                activeTab === 'single'
                  ? 'text-purple-400 border-b-2 border-purple-400'
                  : 'text-gray-400 hover:text-gray-300'
              }`}
            >
              {t.decks.singleImport || 'Single Deck'}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('bulk')}
              className={`px-4 py-2 font-medium transition ${
                activeTab === 'bulk'
                  ? 'text-purple-400 border-b-2 border-purple-400'
                  : 'text-gray-400 hover:text-gray-300'
              }`}
            >
              {t.decks.bulkImport || 'Bulk Import'}
            </button>
          </div>

          {/* Single Import Tab */}
          {activeTab === 'single' && (
            <div className="space-y-6">
              {/* Import method selection */}
              <div className="flex gap-2 p-1 bg-gray-700 rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setSingleImportMethod('text');
                    setSingleImportResults(null);
                    setSingleImportErrors([]);
                    setSingleImportedDeckData(null);
                  }}
                  className={`flex-1 px-4 py-2 rounded-md font-medium transition ${
                    singleImportMethod === 'text'
                      ? 'bg-purple-600 text-white'
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  {t.decks.importText || 'Card List'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSingleImportMethod('json');
                    setSingleImportResults(null);
                    setSingleImportErrors([]);
                    setSingleImportedDeckData(null);
                  }}
                  className={`flex-1 px-4 py-2 rounded-md font-medium transition ${
                    singleImportMethod === 'json'
                      ? 'bg-purple-600 text-white'
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  {t.decks.importJSON || 'JSON File'}
                </button>
              </div>

              {/* JSON Import */}
              {singleImportMethod === 'json' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      {t.decks.importSelectFile || 'Select JSON file'}
                    </label>
                    <input
                      type="file"
                      accept=".json,application/json"
                      onChange={handleSingleFileChange}
                      className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-purple-600 file:text-white file:cursor-pointer hover:file:bg-purple-700"
                    />
                  </div>

                  <div className="text-center text-gray-400 text-sm">
                    {t.decks.importOr || 'Or'}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      {t.decks.importPasteJSON || 'Paste JSON content'}
                    </label>
                    <textarea
                      value={singleImportText}
                      onChange={(e) => setSingleImportText(e.target.value)}
                      placeholder={t.decks.importJSONPlaceholder || 'Paste your deck JSON here...'}
                      rows={8}
                      className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none resize-none font-mono text-sm"
                    />
                  </div>
                </div>
              )}

              {/* Text Import */}
              {singleImportMethod === 'text' && (
                <div className="space-y-4">
                  {/* Deck name (optional) */}
                  <div>
                    <label htmlFor="importDeckName" className="block text-sm font-medium text-gray-300 mb-2">
                      {t.decks.deckName} <span className="text-gray-500">({t.common.optional})</span>
                    </label>
                    <input
                      type="text"
                      id="importDeckName"
                      value={singleDeckName}
                      onChange={(e) => setSingleDeckName(e.target.value)}
                      placeholder={t.decks.importDeckNamePlaceholder || 'Leave empty for default name'}
                      maxLength={60}
                      className={`w-full px-4 py-2 bg-gray-700 text-white rounded-lg border focus:outline-none ${
                        singleDeckName.length > 60
                          ? 'border-red-500 focus:border-red-500'
                          : 'border-gray-600 focus:border-purple-500'
                      }`}
                    />
                    <div className="flex justify-between items-center mt-1">
                      <div className="text-xs text-gray-400">
                        {singleDeckName.length}/60
                      </div>
                      {singleDeckName.length > 60 && (
                        <div className="text-xs text-red-400">
                          {t.decks.deckNameTooLong}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card list */}
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-2">
                      {t.decks.importPasteCardList || 'Paste card list'}
                    </label>
                    <div className="mb-2 p-2 bg-blue-900/30 border border-blue-500/50 rounded text-sm text-blue-300">
                      {t.decks.importTextFormat ||
                        'Format: "2 Mickey Mouse - Brave Little Tailor" (one card per line). Works with any language!'}
                    </div>
                    <textarea
                      value={singleImportText}
                      onChange={(e) => setSingleImportText(e.target.value)}
                      placeholder={
                        t.decks.importTextPlaceholder ||
                        '2 Mickey Mouse - Brave Little Tailor\n4 Smash\n3 Elsa - Snow Queen'
                      }
                      rows={12}
                      className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none resize-none font-mono text-sm"
                    />
                  </div>
                </div>
              )}

              {/* Import Results */}
              {singleImportResults && singleImportResults.length > 0 && (
                <div className="p-4 bg-gray-700 rounded-lg">
                  <h3 className="text-lg font-semibold text-white mb-3">
                    {t.decks.importResults || 'Import Results'}
                  </h3>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {singleImportResults.map((result, index) => (
                      <div
                        key={index}
                        className={`flex items-center gap-2 text-sm ${
                          result.found ? 'text-green-400' : 'text-red-400'
                        }`}
                      >
                        <span>{result.found ? '✓' : '✗'}</span>
                        <span>
                          {result.quantity > 0 && `${result.quantity}x `}
                          {result.name}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Import Errors */}
              {singleImportErrors.length > 0 && (
                <div className="p-4 bg-red-900/30 border border-red-500/50 rounded-lg">
                  <h3 className="text-lg font-semibold text-red-400 mb-2">
                    {t.decks.importErrors || 'Errors'}
                  </h3>
                  <div className="space-y-1 max-h-48 overflow-y-auto">
                    {singleImportErrors.map((error, index) => (
                      <p key={index} className="text-sm text-red-300">
                        {error}
                      </p>
                    ))}
                  </div>
                </div>
              )}

              {/* Buttons */}
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={handleClose}
                  className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition"
                >
                  {t.common.close}
                </button>
                {!singleImportedDeckData ? (
                  <button
                    type="button"
                    onClick={handleSingleImport}
                    disabled={isSingleImporting || (!singleImportFile && !singleImportText.trim())}
                    className="flex-1 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSingleImporting
                      ? t.decks.importing || 'Importing...'
                      : t.decks.importAnalyze || 'Analyze'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleConfirmSingleImport}
                    disabled={singleImportMutation.isPending}
                    className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {singleImportMutation.isPending
                      ? t.decks.importing || 'Importing...'
                      : t.decks.importConfirm || 'Create Deck'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Bulk Import Tab */}
          {activeTab === 'bulk' && (
            <div className="space-y-6">
              {/* Import method selection */}
              <div className="flex gap-2 p-1 bg-gray-700 rounded-lg">
                <button
                  onClick={() => setBulkImportMethod('file')}
                  className={`flex-1 px-4 py-2 rounded-md font-semibold transition ${
                    bulkImportMethod === 'file'
                      ? 'bg-purple-600 text-white'
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  {t.decks.importSelectFile || 'Select File'}
                </button>
                <button
                  onClick={() => setBulkImportMethod('text')}
                  className={`flex-1 px-4 py-2 rounded-md font-semibold transition ${
                    bulkImportMethod === 'text'
                      ? 'bg-purple-600 text-white'
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  {t.decks.importPasteJSON || 'Paste JSON'}
                </button>
              </div>

              {/* Info message */}
              <div className="p-3 bg-blue-900/30 border border-blue-500/50 rounded-lg">
                <p className="text-sm text-blue-300">
                  {t.decks.bulkImportInfo || 'Import multiple decks at once from a JSON file exported from LorcaHub.'}
                </p>
              </div>

              {/* File selection */}
              {bulkImportMethod === 'file' && (
                <div>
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
                    onChange={handleBulkFileChange}
                    className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none cursor-pointer file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-purple-600 file:text-white hover:file:bg-purple-700 file:cursor-pointer"
                  />
                  {bulkImportFile && (
                    <p className="mt-2 text-sm text-gray-400">
                      {t.decks.selectedFile || 'Selected file'}: {bulkImportFile.name}
                    </p>
                  )}
                </div>
              )}

              {/* Text input */}
              {bulkImportMethod === 'text' && (
                <div>
                  <label
                    htmlFor="deck-json"
                    className="block text-sm font-medium text-gray-300 mb-2"
                  >
                    {t.decks.importPasteJSON || 'Paste JSON content'}
                  </label>
                  <textarea
                    id="deck-json"
                    value={bulkImportText}
                    onChange={(e) => setBulkImportText(e.target.value)}
                    rows={12}
                    placeholder={t.decks.importJSONPlaceholder || 'Paste your decks JSON here...'}
                    className="w-full px-4 py-3 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none font-mono text-sm"
                  />
                </div>
              )}

              {/* Import result */}
              {bulkImportResult && (
                <div className="p-4 bg-gray-700 rounded-lg">
                  <h3 className="text-lg font-semibold text-white mb-3">
                    {t.decks.importResults || 'Import Results'}
                  </h3>
                  <div className="space-y-2">
                    <p className="text-green-400">
                      ✓ {bulkImportResult.success} {t.decks.decksImportedSuccessfully || 'deck(s) imported successfully'}
                    </p>
                    {bulkImportResult.failed > 0 && (
                      <p className="text-red-400">
                        ✗ {bulkImportResult.failed} {t.decks.decksFailedToImport || 'deck(s) failed to import'}
                      </p>
                    )}
                  </div>

                  {/* Errors */}
                  {bulkImportResult.errors.length > 0 && (
                    <div className="mt-4">
                      <h4 className="text-sm font-semibold text-red-400 mb-2">
                        {t.decks.importErrors || 'Errors'}:
                      </h4>
                      <div className="space-y-1 max-h-40 overflow-y-auto">
                        {bulkImportResult.errors.map((err, index) => (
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
                  {bulkImportResult && bulkImportResult.success > 0 ? t.common.close : t.common.cancel}
                </button>
                <button
                  onClick={handleBulkImport}
                  disabled={isBulkImporting || (!bulkImportFile && !bulkImportText.trim())}
                  className={`px-6 py-2 rounded-lg font-semibold transition ${
                    isBulkImporting || (!bulkImportFile && !bulkImportText.trim())
                      ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                      : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white'
                  }`}
                >
                  {isBulkImporting ? (t.decks.importing || 'Importing...') : (t.decks.importConfirmBulk || 'Create Deck(s)')}
                </button>
              </div>
            </div>
          )}
      </div>
    </div>
  );
}

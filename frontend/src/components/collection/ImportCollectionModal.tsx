import { useState, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { collectionService } from '@/services/collectionService';
import { cardService } from '@/services/cardService';
import { useLanguage } from '@/i18n/LanguageContext';
import {
  parseCollectionFromJSON,
  parseCSVToImportData,
  parseCSVLine,
  detectCSVFormatFromLines,
  LEGACY_CSV_HEADERS,
  DREAMBORN_CSV_HEADERS,
  type CSVFormat,
} from '@/utils/collectionImport';

const CSV_LINE_MARGIN = 200;

interface ImportCollectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

type ImportFormat = 'json' | 'csv';
type ImportSource = 'json' | CSVFormat;
type ImportMode = 'replace' | 'merge';

interface ImportPreviewResult {
  totalSuccess: number;
  totalQuantity: number;
  failedIds: string[];
}

export function ImportCollectionModal({ isOpen, onClose, onSuccess }: ImportCollectionModalProps) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  const [detectedFormat, setDetectedFormat] = useState<ImportFormat | null>(null);
  const [detectedSource, setDetectedSource] = useState<ImportSource | null>(null);
  const [importMode, setImportMode] = useState<ImportMode>('merge');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportPreviewResult | null>(null);
  const [parsedData, setParsedData] = useState<any[] | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [originalContent, setOriginalContent] = useState<string>('');
  const [totalCardCount, setTotalCardCount] = useState<number | null>(null);

  // Fetch total card count when modal opens
  useEffect(() => {
    if (isOpen && totalCardCount === null) {
      cardService.getTotalCardCount().then(setTotalCardCount).catch(console.error);
    }
  }, [isOpen, totalCardCount]);

  const resetForm = () => {
    setDetectedFormat(null);
    setDetectedSource(null);
    setImportMode('merge');
    setImportFile(null);
    setIsImporting(false);
    setImportResult(null);
    setParsedData(null);
    setImportError(null);
    setOriginalContent('');
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const validateCSVFile = (content: string): { error: string } | { format: CSVFormat } => {
    const lines = content.split('\n').filter((line) => line.trim());

    if (lines.length === 0) {
      return { error: t.collection?.csvValidation?.emptyFile || 'Le fichier CSV est vide.' };
    }

    const format = detectCSVFormatFromLines(lines);

    if (format === null) {
      return {
        error:
          t.collection?.csvValidation?.invalidHeaders ||
          `En-têtes CSV invalides. Formats acceptés : "${LEGACY_CSV_HEADERS.join(', ')}" ou "${DREAMBORN_CSV_HEADERS.join(', ')}"`,
      };
    }

    // Validate line count against total cards in database.
    // Dreamborn and Lorcanion formats can have up to 2 lines per card (one normal + one foil).
    const dataLineCount = lines.length - 1;
    const linesPerCard = format === 'legacy' ? 1 : 2;
    const maxAllowedLines = (totalCardCount || 0) * linesPerCard + CSV_LINE_MARGIN;

    if (totalCardCount !== null && dataLineCount > maxAllowedLines) {
      return {
        error:
          t.collection?.csvValidation?.tooManyLines ||
          `Le fichier contient trop de lignes (${dataLineCount}). Maximum autorisé : ${maxAllowedLines}.`,
      };
    }

    return { format };
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImportFile(file);
      setImportError(null);
      setImportResult(null);

      // Auto-detect format from file extension
      const fileName = file.name.toLowerCase();
      if (fileName.endsWith('.json')) {
        setDetectedFormat('json');
        setDetectedSource('json');
      } else if (fileName.endsWith('.csv')) {
        // Validate CSV file and detect its source (LorcaHub, Dreamborn, Lorcanion)
        try {
          const content = await file.text();
          const validation = validateCSVFile(content);
          if ('error' in validation) {
            setImportError(validation.error);
            setDetectedFormat(null);
            setDetectedSource(null);
            return;
          }
          setDetectedFormat('csv');
          setDetectedSource(validation.format);
        } catch {
          setImportError(t.collection?.csvValidation?.readError || 'Erreur lors de la lecture du fichier.');
          setDetectedFormat(null);
          setDetectedSource(null);
          return;
        }
      } else {
        setDetectedFormat(null);
        setDetectedSource(null);
        setImportError('Format de fichier non reconnu. Veuillez utiliser un fichier .json ou .csv');
      }
    }
  };

  const handleImport = async () => {
    if (!detectedFormat) {
      setImportError('Impossible de détecter le format du fichier. Veuillez vérifier votre fichier.');
      return;
    }

    setIsImporting(true);
    setImportError(null);
    setImportResult(null);
    setParsedData(null);

    try {
      // Get content from file
      if (!importFile) {
        setImportError(t.collection?.importNoContent || 'Please provide a file to import.');
        setIsImporting(false);
        return;
      }

      const content = await importFile.text();

      if (!content.trim()) {
        setImportError(t.collection?.importNoContent || 'Please provide content to import.');
        setIsImporting(false);
        return;
      }

      // Store original content for later lookup of card names
      setOriginalContent(content);

      let data: any[];

      if (detectedFormat === 'json') {
        // Parse JSON locally
        data = await parseCollectionFromJSON(content);
      } else {
        // Parse CSV locally
        data = parseCSVToImportData(content);
      }

      // Store parsed data for later confirmation
      setParsedData(data);

      // Send to API for preview (only get totals and failed IDs)
      const result = await collectionService.previewImport(detectedFormat, data);
      setImportResult(result);
    } catch (error) {
      setImportError(error instanceof Error ? error.message : 'Import failed');
    } finally {
      setIsImporting(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!importResult || !parsedData || !detectedFormat) return;

    setIsImporting(true);
    setImportError(null);

    try {
      // Send the raw data to the backend (it will search for cards again and import)
      await collectionService.confirmImport(importMode, detectedFormat, parsedData);

      // Refresh all collection-related queries
      queryClient.invalidateQueries({ queryKey: ['userCollection'] });
      queryClient.invalidateQueries({ queryKey: ['collectionStats'] });
      queryClient.invalidateQueries({ queryKey: ['chapterCards'] });
      queryClient.invalidateQueries({ queryKey: ['specialCards'] });
      queryClient.invalidateQueries({ queryKey: ['decks'] });

      if (onSuccess) {
        onSuccess();
      }

      // Close modal after successful import
      handleClose();
    } catch (error) {
      setImportError(error instanceof Error ? error.message : 'Import failed');
    } finally {
      setIsImporting(false);
    }
  };

  // Helper function to get card name from failed ID
  const getCardNameFromFailedId = (failedId: string): string => {
    if (detectedFormat === 'json') {
      // For JSON, the failed ID is the globalId
      return `GlobalId: ${failedId}`;
    } else {
      // For CSV, the failed ID is in format "setCode-number"
      // We need to find the card name from the original CSV content
      const [setCode, number] = failedId.split('-');

      if (!originalContent) {
        return `${setCode}-${number}`;
      }

      // Parse CSV to find the card name. Column layout depends on the format.
      const lines = originalContent.split('\n').filter((line) => line.trim());
      if (lines.length === 0) {
        return `${setCode}-${number}`;
      }

      const csvFormat = detectCSVFormatFromLines(lines);
      if (csvFormat === null) {
        return `${setCode}-${number}`;
      }

      for (let i = 1; i < lines.length; i++) {
        const fields = parseCSVLine(lines[i]);

        if (fields.length < 5) continue;

        // Legacy:    [Normal, Foil, Name, Set, Card Number, Color, Rarity]
        // Dreamborn / Lorcanion: [Set Number, Card Number, Variant, Count, Name, Color, Rarity]
        const name = csvFormat === 'legacy' ? fields[2] : fields[4];
        const csvSetCode = csvFormat === 'legacy' ? fields[3] : fields[0];
        const csvNumber = csvFormat === 'legacy' ? fields[4] : fields[1];

        // Normalize the setCode from CSV for comparison
        let normalizedCsvSetCode = csvSetCode.toString();
        if (/^\d+$/.test(normalizedCsvSetCode)) {
          normalizedCsvSetCode = parseInt(normalizedCsvSetCode, 10).toString();
        }

        if (normalizedCsvSetCode === setCode && csvNumber === number) {
          return name || `${setCode}-${number}`;
        }
      }

      return `${setCode}-${number}`;
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={handleClose}
    >
      <div
        className="bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-white">
              {t.collection?.importCollection || 'Import Collection'}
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

          <div className="space-y-6">
            {/* Detected format indicator */}
            {detectedSource && (
              <div className="p-3 bg-blue-900/30 border border-blue-500/50 rounded-lg">
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="text-blue-300 font-medium">
                    {t.collection?.detectedFormat || 'Format détecté :'}{' '}
                    <span className="font-bold">{t.collection?.importSources?.[detectedSource] || detectedSource}</span>
                  </span>
                </div>
              </div>
            )}

            {/* Import mode */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                {t.collection?.importMode || 'Import mode'}
              </label>
              <div className="flex gap-2 p-1 bg-gray-700 rounded-lg">
                <button
                  onClick={() => setImportMode('merge')}
                  className={`flex-1 px-4 py-2 rounded-md font-semibold transition ${
                    importMode === 'merge'
                      ? 'bg-amber-600 text-white'
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  {t.collection?.mergeCollection || 'Merge'}
                </button>
                <button
                  onClick={() => setImportMode('replace')}
                  className={`flex-1 px-4 py-2 rounded-md font-semibold transition ${
                    importMode === 'replace'
                      ? 'bg-amber-600 text-white'
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  {t.collection?.replaceCollection || 'Replace'}
                </button>
              </div>
              <p className="mt-2 text-xs text-gray-400">
                {importMode === 'merge'
                  ? t.collection?.mergeModeDescription || 'Add or update cards in your existing collection.'
                  : t.collection?.replaceModeDescription ||
                    'Replace your entire collection with the imported data.'}
              </p>
            </div>

            {/* File upload */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                {t.collection?.selectFile || 'Select file (.csv or .json)'}
              </label>
              <input
                type="file"
                accept=".json,.csv,application/json,text/csv"
                onChange={handleFileChange}
                className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none cursor-pointer file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-purple-600 file:text-white hover:file:bg-purple-700 file:cursor-pointer"
              />
              {importFile && (
                <p className="mt-2 text-sm text-gray-400">
                  {t.collection?.selectedFile || 'Selected file'}: {importFile.name}
                </p>
              )}
            </div>

            {/* Dreamborn import instructions */}
            <div className="p-4 bg-purple-900/30 border border-purple-500/50 rounded-lg">
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-purple-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
                <div className="text-sm text-purple-300">
                  <p className="font-semibold mb-1">{t.collection?.dreamborn?.title || 'Import depuis Dreamborn :'}</p>
                  <ol className="list-decimal list-inside space-y-1 text-purple-200">
                    <li>{t.collection?.dreamborn?.step1 || 'Aller sur la page de votre collection'}</li>
                    <li>{t.collection?.dreamborn?.step2 || 'Cliquer sur "Menu"'}</li>
                    <li>{t.collection?.dreamborn?.step3 || 'Cliquer sur "Export current view"'}</li>
                    <li>{t.collection?.dreamborn?.step4 || 'Ajouter le fichier téléchargé ci-dessus'}</li>
                  </ol>
                </div>
              </div>
            </div>

            {/* Info message */}
            <div className="p-4 bg-blue-900/30 border border-blue-500/50 rounded-lg">
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-sm text-blue-300">
                  {t.collection?.importTimeWarning || 'L\'import peut prendre plusieurs minutes selon la taille de votre collection.'}
                </p>
              </div>
            </div>

            {/* Import result */}
            {importResult && (
              <div className="p-4 bg-gray-700 rounded-lg">
                <h3 className="text-lg font-semibold text-white mb-3">
                  {t.collection?.importResults || 'Import Results'}
                </h3>
                <div className="space-y-2">
                  <p className="text-green-400">
                    ✓ {importResult.totalSuccess} {t.collection?.uniqueCardsReady || 'cartes uniques prêtes à importer'} ({importResult.totalQuantity} total)
                  </p>
                  {importResult.failedIds.length > 0 && (
                    <div>
                      <p className="text-red-400 mb-2">
                        ✗ {importResult.failedIds.length} {t.collection?.cardsNotFound || 'card(s) not found'}
                      </p>
                      <div className="mt-2 max-h-40 overflow-y-auto bg-gray-800 rounded p-2">
                        <ul className="text-sm text-red-300 space-y-1">
                          {importResult.failedIds.map((failedId, index) => (
                            <li key={index} className="truncate">
                              • {getCardNameFromFailedId(failedId)}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>

                {/* Confirm import button */}
                {importResult.totalSuccess > 0 && (
                  <div className="mt-4">
                    <button
                      onClick={handleConfirmImport}
                      disabled={isImporting}
                      className={`w-full px-6 py-3 rounded-lg font-semibold transition flex items-center justify-center gap-2 ${
                        isImporting
                          ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                          : 'bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white'
                      }`}
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                      {isImporting
                        ? t.collection?.importing || 'Importing...'
                        : `${t.common.confirm} (${importResult.totalSuccess} ${t.collection?.cards || 'cards'})`}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Import error */}
            {importError && (
              <div className="p-4 bg-red-900/30 border border-red-500/50 rounded-lg">
                <p className="text-red-400 font-semibold">{importError}</p>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex justify-end gap-3">
              <button
                onClick={handleClose}
                className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition"
              >
                {t.common.close}
              </button>
              {!importResult && (
                <button
                  onClick={handleImport}
                  disabled={isImporting || !detectedFormat}
                  className={`px-6 py-2 rounded-lg font-semibold transition flex items-center gap-2 ${
                    isImporting || !detectedFormat
                      ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                      : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white'
                  }`}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                    />
                  </svg>
                  {isImporting
                    ? t.collection?.importing || 'Importing...'
                    : t.collection?.analyze || 'Analyze'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

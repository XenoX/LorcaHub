import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { collectionService } from '@/services/collectionService';
import { useLanguage } from '@/i18n/LanguageContext';
import {
  parseCollectionFromJSON,
  parseCSVToImportData,
} from '@/utils/collectionImport';

interface ImportCollectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

type ImportFormat = 'json' | 'csv';
type ImportMode = 'replace' | 'merge';

interface ImportPreviewResult {
  totalSuccess: number;
  totalFailed: number;
}

export function ImportCollectionModal({ isOpen, onClose, onSuccess }: ImportCollectionModalProps) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  const [importFormat, setImportFormat] = useState<ImportFormat>('json');
  const [importMode, setImportMode] = useState<ImportMode>('merge');
  const [importText, setImportText] = useState('');
  const [importFile, setImportFile] = useState<File | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportPreviewResult | null>(null);
  const [parsedData, setParsedData] = useState<any[] | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const resetForm = () => {
    setImportFormat('json');
    setImportMode('merge');
    setImportText('');
    setImportFile(null);
    setIsImporting(false);
    setImportResult(null);
    setParsedData(null);
    setImportError(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImportFile(file);
      setImportError(null);
      setImportResult(null);
    }
  };

  const handleImport = async () => {
    setIsImporting(true);
    setImportError(null);
    setImportResult(null);
    setParsedData(null);

    try {
      // Get content from file or text
      let content = importText;
      if (importFile) {
        content = await importFile.text();
      }

      if (!content.trim()) {
        setImportError(t.collection?.importNoContent || 'Please provide content to import.');
        setIsImporting(false);
        return;
      }

      let data: any[];

      if (importFormat === 'json') {
        // Parse JSON locally
        data = await parseCollectionFromJSON(content);
      } else {
        // Parse CSV locally
        data = parseCSVToImportData(content);
      }

      // Store parsed data for later confirmation
      setParsedData(data);

      // Send to API for preview (only get totals)
      const result = await collectionService.previewImport(importFormat, data);
      setImportResult(result);
    } catch (error) {
      setImportError(error instanceof Error ? error.message : 'Import failed');
    } finally {
      setIsImporting(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!importResult || !parsedData) return;

    setIsImporting(true);
    setImportError(null);

    try {
      // Send the raw data to the backend (it will search for cards again and import)
      await collectionService.confirmImport(importMode, importFormat, parsedData);

      // Refresh collection
      queryClient.invalidateQueries({ queryKey: ['userCollection'] });
      queryClient.invalidateQueries({ queryKey: ['collectionStats'] });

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

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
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
            {/* Format selection */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                {t.collection?.selectFormat || 'Select format'}
              </label>
              <div className="flex gap-2 p-1 bg-gray-700 rounded-lg">
                <button
                  onClick={() => {
                    setImportFormat('json');
                    setImportResult(null);
                    setImportError(null);
                  }}
                  className={`flex-1 px-4 py-2 rounded-md font-semibold transition ${
                    importFormat === 'json'
                      ? 'bg-purple-600 text-white'
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  JSON
                </button>
                <button
                  onClick={() => {
                    setImportFormat('csv');
                    setImportResult(null);
                    setImportError(null);
                  }}
                  className={`flex-1 px-4 py-2 rounded-md font-semibold transition ${
                    importFormat === 'csv'
                      ? 'bg-purple-600 text-white'
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  CSV
                </button>
              </div>
            </div>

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
                {t.collection?.selectFile || 'Select file'}
              </label>
              <input
                type="file"
                accept={importFormat === 'json' ? '.json,application/json' : '.csv,text/csv'}
                onChange={handleFileChange}
                className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none cursor-pointer file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-purple-600 file:text-white hover:file:bg-purple-700 file:cursor-pointer"
              />
              {importFile && (
                <p className="mt-2 text-sm text-gray-400">
                  {t.collection?.selectedFile || 'Selected file'}: {importFile.name}
                </p>
              )}
            </div>

            {/* Or separator */}
            <div className="text-center text-gray-400 text-sm">
              {t.collection?.importOr || 'Or'}
            </div>

            {/* Text input */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                {t.collection?.pasteContent || 'Paste content'}
              </label>
              <textarea
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder={
                  importFormat === 'json'
                    ? t.collection?.importJSONPlaceholder || 'Paste your collection JSON here...'
                    : t.collection?.importCSVPlaceholder || 'Paste your collection CSV here...'
                }
                rows={12}
                className="w-full px-4 py-3 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none font-mono text-sm"
              />
            </div>

            {/* Import result */}
            {importResult && (
              <div className="p-4 bg-gray-700 rounded-lg">
                <h3 className="text-lg font-semibold text-white mb-3">
                  {t.collection?.importResults || 'Import Results'}
                </h3>
                <div className="space-y-2">
                  <p className="text-green-400">
                    ✓ {importResult.totalSuccess} {t.collection?.cardsImported || 'card(s) ready to import'}
                  </p>
                  {importResult.totalFailed > 0 && (
                    <p className="text-red-400">
                      ✗ {importResult.totalFailed} {t.collection?.cardsNotFound || 'card(s) not found'}
                    </p>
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
                  disabled={isImporting || (!importFile && !importText.trim())}
                  className={`px-6 py-2 rounded-lg font-semibold transition flex items-center gap-2 ${
                    isImporting || (!importFile && !importText.trim())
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
                    : 'Analyser'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

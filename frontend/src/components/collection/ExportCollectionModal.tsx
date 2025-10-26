import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { collectionService } from '@/services/collectionService';
import { useLanguage } from '@/i18n/LanguageContext';
import { exportCollectionAsJSON, exportCollectionAsCSV, downloadJSON, downloadCSV } from '@/utils/collectionExport';
import { applyCollectionFilters, hasActiveFilters } from '@/utils/collectionFilters';
import type { CollectionFilters } from '@/types/collection.types';

interface ExportCollectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId?: string; // Optional: if provided, export public collection of this user
  userDisplayName?: string; // Optional: display name of the user whose collection is being exported
  filters?: CollectionFilters; // Optional: filters to apply for filtered export
  collection?: any[]; // Optional: if provided, use this collection instead of fetching
  setName?: string; // Optional: name of the chapter/set being exported
}

type ExportFormat = 'json' | 'csv';
type ExportMode = 'all' | 'filtered';

const AVAILABLE_LANGUAGES = [
  { code: 'fr', label: '🇫🇷 Français' },
  { code: 'en', label: '🇬🇧 English' },
  { code: 'de', label: '🇩🇪 Deutsch' },
  { code: 'it', label: '🇮🇹 Italiano' },
];

export function ExportCollectionModal({ isOpen, onClose, userId, filters, collection: providedCollection, setName }: ExportCollectionModalProps) {
  const { t, language: currentLanguage } = useLanguage();
  const [exportFormat, setExportFormat] = useState<ExportFormat>('json');
  const [exportMode, setExportMode] = useState<ExportMode>('all');
  const [selectedLanguage, setSelectedLanguage] = useState(currentLanguage);
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  // Fetch user collection (own or public) only if not provided
  const { data: fetchedCollection, isLoading } = useQuery({
    queryKey: userId ? ['publicUserCollection', userId] : ['userCollection'],
    queryFn: () => userId
      ? collectionService.getPublicUserCollection(userId)
      : collectionService.getUserCollection(),
    enabled: isOpen && !providedCollection,
  });

  // Use provided collection or fetched collection
  const collection = providedCollection || fetchedCollection;

  const handleExport = () => {
    if (!collection) return;

    setIsExporting(true);
    setExportSuccess(false);

    try {
      // Apply filters if filtered mode and filters are provided
      let collectionToExport = collection;
      if (exportMode === 'filtered' && filters) {
        collectionToExport = applyCollectionFilters(collection, filters);
      }

      const timestamp = new Date().toISOString().split('T')[0];

      if (exportFormat === 'json') {
        const jsonContent = exportCollectionAsJSON(collectionToExport);
        downloadJSON(jsonContent, `lorcahub_collection_${timestamp}.json`);
      } else {
        const csvContent = exportCollectionAsCSV(collectionToExport, selectedLanguage);
        downloadCSV(csvContent, `lorcahub_collection_${timestamp}.csv`);
      }

      setExportSuccess(true);

      // Auto-close after 2 seconds
      setTimeout(() => {
        onClose();
        setExportSuccess(false);
      }, 2000);
    } catch (error) {
      console.error('Export failed:', error);
    } finally {
      setIsExporting(false);
    }
  };

  const handleClose = () => {
    setExportSuccess(false);
    onClose();
  };

  if (!isOpen) return null;

  const allCardsCount = collection?.filter((c) => c.quantity > 0 || c.foilQuantity > 0).length || 0;
  const filteredCardsCount = collection && filters
    ? applyCollectionFilters(collection, filters).filter((c) => c.quantity > 0 || c.foilQuantity > 0).length
    : 0;
  const hasFilters = filters ? hasActiveFilters(filters) : false;
  const cardsCount = exportMode === 'filtered' ? filteredCardsCount : allCardsCount;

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
              {t.collection?.exportCollection || 'Export Collection'}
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

          {/* Loading */}
          {isLoading && !providedCollection && (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
              <p className="mt-4 text-gray-400">{t.cardList.loading}</p>
            </div>
          )}

          {/* Export form */}
          {collection && (
            <div className="space-y-6">
              {/* Chapter info (only show if setName is provided) */}
              {setName && (
                <div className="p-4 bg-blue-900/30 border border-blue-500/50 rounded-lg">
                  <p className="text-blue-300 text-sm">
                    {(t.collection?.exportChapterInfo || 'Exporting only the {count} card(s) from {setName}.')
                      .replace('{count}', allCardsCount.toString())
                      .replace('{setName}', setName)}
                  </p>
                </div>
              )}

              {/* Export mode selection (only show if filters are available) */}
              {hasFilters && (
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    {t.collection?.exportMode || 'Export mode'}
                  </label>
                  <div className="flex gap-2 p-1 bg-gray-700 rounded-lg">
                    <button
                      onClick={() => setExportMode('all')}
                      className={`flex-1 px-4 py-2 rounded-md font-semibold transition ${
                        exportMode === 'all'
                          ? 'bg-purple-600 text-white'
                          : 'text-gray-300 hover:text-white'
                      }`}
                    >
                      <div className="flex flex-col">
                        <span>{t.collection?.exportAll || 'Full collection'}</span>
                        <span className="text-xs opacity-75">{allCardsCount} {t.collection?.cards || 'cards'}</span>
                      </div>
                    </button>
                    <button
                      onClick={() => setExportMode('filtered')}
                      className={`flex-1 px-4 py-2 rounded-md font-semibold transition ${
                        exportMode === 'filtered'
                          ? 'bg-purple-600 text-white'
                          : 'text-gray-300 hover:text-white'
                      }`}
                    >
                      <div className="flex flex-col">
                        <span>{t.collection?.exportFiltered || 'Filtered cards'}</span>
                        <span className="text-xs opacity-75">{filteredCardsCount} {t.collection?.cards || 'cards'}</span>
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {/* Format selection */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  {t.collection?.selectFormat || 'Select format'}
                </label>
                <div className="flex gap-2 p-1 bg-gray-700 rounded-lg">
                  <button
                    onClick={() => setExportFormat('json')}
                    className={`flex-1 px-4 py-2 rounded-md font-semibold transition ${
                      exportFormat === 'json'
                        ? 'bg-purple-600 text-white'
                        : 'text-gray-300 hover:text-white'
                    }`}
                  >
                    JSON
                  </button>
                  <button
                    onClick={() => setExportFormat('csv')}
                    className={`flex-1 px-4 py-2 rounded-md font-semibold transition ${
                      exportFormat === 'csv'
                        ? 'bg-purple-600 text-white'
                        : 'text-gray-300 hover:text-white'
                    }`}
                  >
                    CSV
                  </button>
                </div>
              </div>

              {/* Language selection for CSV */}
              {exportFormat === 'csv' && (
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    {t.collection?.selectLanguage || 'Select language for card names'}
                  </label>
                  <select
                    value={selectedLanguage}
                    onChange={(e) => setSelectedLanguage(e.target.value as 'en' | 'fr' | 'de' | 'it')}
                    className="w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 focus:border-purple-500 focus:outline-none"
                  >
                    {AVAILABLE_LANGUAGES.map((lang) => (
                      <option key={lang.code} value={lang.code}>
                        {lang.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Format description */}
              <div className="p-4 bg-gray-700 rounded-lg">
                <h3 className="text-sm font-semibold text-white mb-2">
                  {t.collection?.formatDescription || 'Format description'}
                </h3>
                {exportFormat === 'json' ? (
                  <p className="text-sm text-gray-300">
                    {t.collection?.jsonDescription ||
                      'Export as JSON with globalId, quantity, and foilQuantity for each card. Ideal for backup and import into LorcaHub.'}
                  </p>
                ) : (
                  <p className="text-sm text-gray-300">
                    {t.collection?.csvDescription ||
                      'Export as CSV with columns: Normal, Foil, Name, Set, Card Number, Color, Rarity. Compatible with spreadsheet software.'}
                  </p>
                )}
              </div>

              {/* Success message */}
              {exportSuccess && (
                <div className="p-4 bg-green-900/30 border border-green-500/50 rounded-lg">
                  <p className="text-green-400 font-semibold flex items-center gap-2">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                    {t.collection?.exportSuccess || 'Collection exported successfully!'}
                  </p>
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
                <button
                  onClick={handleExport}
                  disabled={isExporting || cardsCount === 0}
                  className={`px-6 py-2 rounded-lg font-semibold transition flex items-center gap-2 ${
                    isExporting || cardsCount === 0
                      ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                      : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white'
                  }`}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                    />
                  </svg>
                  {isExporting
                    ? t.collection?.exporting || 'Exporting...'
                    : t.collection?.exportButton || 'Export'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

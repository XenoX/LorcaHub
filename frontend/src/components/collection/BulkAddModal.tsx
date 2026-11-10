import { useState, useEffect, useMemo, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { collectionService, BulkAddOptions, BulkPreviewResult } from '@/services/collectionService';
import { setService, Set } from '@/services/setService';
import { useLanguage } from '@/i18n/LanguageContext';
import { CardRarity, LORCANA_COLORS } from '@/types/card.types';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { RarityIcon } from '@/components/cards/RarityIcon';
import { ColorIcon } from '@/components/cards/ColorIcon';

interface BulkAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'wishlist' | 'trade';
  onSuccess: () => void;
}

const ALL_RARITIES: CardRarity[] = [
  CardRarity.COMMON,
  CardRarity.UNCOMMON,
  CardRarity.RARE,
  CardRarity.SUPER_RARE,
  CardRarity.LEGENDARY,
  CardRarity.EPIC,
  CardRarity.ENCHANTED,
  CardRarity.ICONIC,
  CardRarity.SPECIAL,
];

type FoilMode = 'all' | 'foil' | 'non-foil';

export function BulkAddModal({ isOpen, onClose, mode, onSuccess }: BulkAddModalProps) {
  const { t, language } = useLanguage();
  const queryClient = useQueryClient();

  // State for filters
  const [threshold, setThreshold] = useState(mode === 'wishlist' ? 1 : 4);
  const [selectedSets, setSelectedSets] = useState<string[]>([]);
  const [selectedRarities, setSelectedRarities] = useState<CardRarity[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [foilMode, setFoilMode] = useState<FoilMode>('all');
  const [considerReprints, setConsiderReprints] = useState(false);
  const [includeAlternateVersions, setIncludeAlternateVersions] = useState(false);

  // State for preview and submission
  const [preview, setPreview] = useState<BulkPreviewResult | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset state when modal opens/closes or mode changes
  useEffect(() => {
    if (isOpen) {
      setThreshold(mode === 'wishlist' ? 1 : 4);
      setSelectedSets([]);
      setSelectedRarities([]);
      setSelectedColors([]);
      setFoilMode('all');
      setConsiderReprints(false);
      setIncludeAlternateVersions(false);
      setPreview(null);
      setError(null);
    }
  }, [isOpen, mode]);

  // Fetch sets
  const { data: sets } = useQuery({
    queryKey: ['sets', language],
    queryFn: () => setService.getAllSets(language),
    staleTime: 60000,
    enabled: isOpen,
  });

  // Filter only chapter sets (type === 'expansion') with at least one card
  const chapterSets = useMemo(() => {
    if (!sets) return [];
    return sets
      .filter((s: Set) => s.type === 'expansion' && s.cardCount > 0)
      .sort((a: Set, b: Set) => parseInt(a.setCode) - parseInt(b.setCode));
  }, [sets]);

  // Build options for API call
  const buildOptions = useCallback((): BulkAddOptions => {
    return {
      threshold,
      setCodes: selectedSets.length > 0 ? selectedSets : undefined,
      rarities: selectedRarities.length > 0 ? selectedRarities : undefined,
      colors: selectedColors.length > 0 ? selectedColors : undefined,
      foilMode,
      considerReprints: mode === 'wishlist' ? considerReprints : undefined,
      includeAlternateVersions: mode === 'wishlist' && considerReprints ? includeAlternateVersions : undefined,
    };
  }, [threshold, selectedSets, selectedRarities, selectedColors, foilMode, considerReprints, includeAlternateVersions, mode]);

  // Fetch preview with debounce
  useEffect(() => {
    if (!isOpen) return;

    const timeoutId = setTimeout(async () => {
      setIsLoadingPreview(true);
      setError(null);

      try {
        const options = buildOptions();
        const result = mode === 'wishlist'
          ? await collectionService.previewWishlistBulk(options)
          : await collectionService.previewTradeBulk(options);
        setPreview(result);
      } catch (err) {
        console.error('Preview error:', err);
        setError(t.common?.error || 'Error loading preview');
        setPreview(null);
      } finally {
        setIsLoadingPreview(false);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [isOpen, threshold, selectedSets, selectedRarities, selectedColors, foilMode, considerReprints, includeAlternateVersions, mode, buildOptions, t]);

  // Handle submit
  const handleSubmit = async () => {
    setIsSubmitting(true);
    setError(null);

    try {
      const options = buildOptions();
      await (mode === 'wishlist'
        ? collectionService.executeWishlistBulk(options)
        : collectionService.executeTradeBulk(options));

      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: [mode === 'wishlist' ? 'wishlist' : 'tradeList'] });

      onSuccess();
      onClose();
    } catch (err) {
      console.error('Submit error:', err);
      setError(t.common?.error || 'Error adding cards');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle set toggle
  const toggleSet = (setCode: string) => {
    setSelectedSets(prev =>
      prev.includes(setCode)
        ? prev.filter(s => s !== setCode)
        : [...prev, setCode]
    );
  };

  // Handle rarity toggle
  const toggleRarity = (rarity: CardRarity) => {
    setSelectedRarities(prev =>
      prev.includes(rarity)
        ? prev.filter(r => r !== rarity)
        : [...prev, rarity]
    );
  };

  // Handle color toggle
  const toggleColor = (color: string) => {
    setSelectedColors(prev =>
      prev.includes(color)
        ? prev.filter(c => c !== color)
        : [...prev, color]
    );
  };

  // Get rarity display name
  const getRarityName = (rarity: CardRarity): string => {
    return t.rarity?.[rarity as keyof typeof t.rarity] || rarity;
  };

  if (!isOpen) return null;

  const modalTitle = mode === 'wishlist'
    ? (t.collection?.bulkAdd?.modalTitleWishlist || 'Add cards to wishlist')
    : (t.collection?.bulkAdd?.modalTitleTrade || 'Add cards to trade list');

  const thresholdHint = mode === 'wishlist'
    ? (t.collection?.bulkAdd?.thresholdHintWishlist || 'Add cards where I own less than {threshold} copies').replace('{threshold}', threshold.toString())
    : (t.collection?.bulkAdd?.thresholdHintTrade || 'Add cards where I own more than {threshold} copies').replace('{threshold}', threshold.toString());

  const gradientFrom = mode === 'wishlist' ? 'from-pink-600' : 'from-emerald-600';
  const gradientTo = mode === 'wishlist' ? 'to-purple-600' : 'to-teal-600';
  const borderColor = mode === 'wishlist' ? 'border-pink-500' : 'border-emerald-500';
  const bgAccent = mode === 'wishlist' ? 'bg-pink-600' : 'bg-emerald-600';

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-start md:items-center justify-center z-50 p-0 md:p-4"
      onClick={onClose}
    >
      <div
        className="bg-gray-800 fixed inset-0 md:static md:max-h-[90vh] md:max-w-3xl md:rounded-lg overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 md:p-6">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-white">{modalTitle}</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white transition"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="space-y-6">
            {/* Threshold */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                {t.collection?.bulkAdd?.threshold || 'Copy threshold'}
              </label>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setThreshold(Math.max(0, threshold - 1))}
                  disabled={threshold <= 0}
                  className={`w-10 h-10 flex items-center justify-center rounded-lg font-bold text-xl transition ${
                    threshold <= 0
                      ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                      : `${bgAccent} hover:opacity-80 text-white`
                  }`}
                >
                  −
                </button>
                <span className="w-12 text-center text-2xl font-bold text-white">
                  {threshold}
                </span>
                <button
                  onClick={() => setThreshold(Math.min(99, threshold + 1))}
                  disabled={threshold >= 99}
                  className={`w-10 h-10 flex items-center justify-center rounded-lg font-bold text-xl transition ${
                    threshold >= 99
                      ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                      : `${bgAccent} hover:opacity-80 text-white`
                  }`}
                >
                  +
                </button>
              </div>
              <p className="mt-2 text-xs text-gray-400">{thresholdHint}</p>
            </div>

            <div className="border-t border-gray-700" />

            {/* Chapter filter */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                {t.collection?.bulkAdd?.chapter || 'Chapter'}
              </label>
              <div className="flex flex-wrap gap-2">
                {chapterSets.map((set: Set) => (
                  <button
                    key={set.setCode}
                    onClick={() => toggleSet(set.setCode)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                      selectedSets.includes(set.setCode)
                        ? `${bgAccent} text-white`
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    <span className="font-bold">{set.setCode}</span>
                    <span className="ml-1.5 opacity-80">- {set.name}</span>
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-gray-500">
                {selectedSets.length === 0
                  ? (t.collection?.bulkAdd?.allChapters || 'All chapters')
                  : `${selectedSets.length} ${t.collection?.bulkAdd?.chaptersSelected || 'chapter(s) selected'}`}
              </p>
            </div>

            {/* Color filter */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                {t.collection?.bulkAdd?.colors || 'Colors'}
              </label>
              <div className="flex flex-wrap gap-2">
                {LORCANA_COLORS.map((color) => (
                  <button
                    key={color}
                    onClick={() => toggleColor(color)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition flex items-center gap-1.5 ${
                      selectedColors.includes(color)
                        ? `${bgAccent} text-white`
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    <ColorIcon color={color} size="sm" />
                    {t.color?.[color as keyof typeof t.color] || color}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-gray-500">
                {selectedColors.length === 0
                  ? (t.collection?.bulkAdd?.allColors || 'All colors')
                  : `${selectedColors.length} ${t.collection?.bulkAdd?.colorsSelected || 'color(s) selected'}`}
              </p>
            </div>

            {/* Rarity filter */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                {t.collection?.bulkAdd?.rarities || 'Rarities'}
              </label>
              <div className="flex flex-wrap gap-2">
                {ALL_RARITIES.map((rarity) => (
                  <button
                    key={rarity}
                    onClick={() => toggleRarity(rarity)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition flex items-center gap-1.5 ${
                      selectedRarities.includes(rarity)
                        ? `${bgAccent} text-white`
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    <RarityIcon rarity={rarity} size="sm" />
                    {getRarityName(rarity)}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-gray-500">
                {selectedRarities.length === 0
                  ? (t.collection?.bulkAdd?.allRarities || 'All rarities')
                  : `${selectedRarities.length} ${t.collection?.bulkAdd?.raritiesSelected || 'rarity(ies) selected'}`}
              </p>
            </div>

            {/* Foil mode */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                {t.collection?.bulkAdd?.cardType || 'Card type'}
              </label>
              <div className="flex gap-2 p-1 bg-gray-700 rounded-lg">
                <button
                  onClick={() => setFoilMode('all')}
                  className={`flex-1 px-4 py-2 rounded-md font-semibold transition ${
                    foilMode === 'all'
                      ? `${bgAccent} text-white`
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  {t.collection?.bulkAdd?.allTypes || 'All'}
                </button>
                <button
                  onClick={() => setFoilMode('non-foil')}
                  className={`flex-1 px-4 py-2 rounded-md font-semibold transition ${
                    foilMode === 'non-foil'
                      ? `${bgAccent} text-white`
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  {t.collection?.bulkAdd?.nonFoilOnly || 'Non-foil'}
                </button>
                <button
                  onClick={() => setFoilMode('foil')}
                  className={`flex-1 px-4 py-2 rounded-md font-semibold transition ${
                    foilMode === 'foil'
                      ? `${bgAccent} text-white`
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  {t.collection?.bulkAdd?.foilOnly || 'Foil'}
                </button>
              </div>
              {mode === 'trade' && foilMode === 'all' && (
                <p className="text-xs text-gray-400 mt-1">
                  {t.collection?.bulkAdd?.allTypesHint || 'Non-foil cards are prioritized, then foils'}
                </p>
              )}
            </div>

            {/* Consider reprints - only show for wishlist mode */}
            {mode === 'wishlist' && (
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  id="considerReprints"
                  checked={considerReprints}
                  onChange={(e) => setConsiderReprints(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-gray-600 bg-gray-700 text-pink-600 focus:ring-pink-500"
                />
                <div>
                  <label htmlFor="considerReprints" className="text-sm font-medium text-gray-300 cursor-pointer">
                    {t.collection?.bulkAdd?.considerReprints || 'Consider reprints'}
                  </label>
                  <p className="text-xs text-gray-500 mt-1">
                    {t.collection?.bulkAdd?.considerReprintsHint || 'Cards with the same name across different chapters are treated as one card. Only the missing copies are added, on a single version.'}
                  </p>
                </div>
              </div>
            )}

            {/* Include alternate versions - sub-option of "Consider reprints" */}
            {mode === 'wishlist' && considerReprints && (
              <div className="flex items-start gap-3 pl-7">
                <input
                  type="checkbox"
                  id="includeAlternateVersions"
                  checked={includeAlternateVersions}
                  onChange={(e) => setIncludeAlternateVersions(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-gray-600 bg-gray-700 text-pink-600 focus:ring-pink-500"
                />
                <div>
                  <label htmlFor="includeAlternateVersions" className="text-sm font-medium text-gray-300 cursor-pointer">
                    {t.collection?.bulkAdd?.includeAlternateVersions || 'Include promos & special versions'}
                  </label>
                  <p className="text-xs text-gray-500 mt-1">
                    {t.collection?.bulkAdd?.includeAlternateVersionsHint || 'Promo, enchanted, epic and iconic copies also count toward the target, so you only get what you need to play.'}
                  </p>
                </div>
              </div>
            )}

            <div className="border-t border-gray-700" />

            {/* Preview */}
            <div className={`p-4 bg-gray-700/50 rounded-lg border ${borderColor}/30`}>
              <div className="flex items-center gap-2 text-gray-300">
                <span className="font-medium">{t.collection?.bulkAdd?.preview || 'Preview'}:</span>
                {isLoadingPreview ? (
                  <LoadingSpinner size="sm" />
                ) : preview ? (
                  preview.uniqueCards > 0 ? (
                    <span className="text-white">
                      <span className="font-bold text-lg">{preview.totalQuantity}</span>{' '}
                      {t.collection?.cards || 'cards'}{' '}
                      <span className="text-gray-400">
                        ({preview.uniqueCards} {t.collection?.uniqueCards || 'unique'})
                      </span>
                    </span>
                  ) : (
                    <span className="text-gray-400">
                      {t.collection?.bulkAdd?.noCardsToAdd || 'No cards match the criteria'}
                    </span>
                  )
                ) : error ? (
                  <span className="text-red-400">{error}</span>
                ) : null}
              </div>
            </div>

            {/* Error */}
            {error && !isLoadingPreview && (
              <div className="p-4 bg-red-900/30 border border-red-500/50 rounded-lg">
                <p className="text-red-400">{error}</p>
              </div>
            )}

            {/* Action buttons */}
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={onClose}
                className="px-6 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-semibold transition"
              >
                {t.common?.cancel || 'Cancel'}
              </button>
              <button
                onClick={handleSubmit}
                disabled={isSubmitting || isLoadingPreview || !preview || preview.uniqueCards === 0}
                className={`px-6 py-2 rounded-lg font-semibold transition flex items-center gap-2 ${
                  isSubmitting || isLoadingPreview || !preview || preview.uniqueCards === 0
                    ? 'bg-gray-600 text-gray-400 cursor-not-allowed'
                    : `bg-gradient-to-r ${gradientFrom} ${gradientTo} hover:opacity-90 text-white`
                }`}
              >
                {isSubmitting ? (
                  <>
                    <LoadingSpinner size="sm" />
                    {t.collection?.bulkAdd?.adding || 'Adding...'}
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    {t.collection?.bulkAdd?.addCards || 'Add cards'}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

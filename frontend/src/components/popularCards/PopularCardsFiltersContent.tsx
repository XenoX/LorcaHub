import { RotateCcw } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { LORCANA_COLORS, CardRarity } from '../../types/card.types';
import { ColorIcon } from '../cards/ColorIcon';
import { RarityIcon } from '../cards/RarityIcon';

interface PopularCardsFiltersContentProps {
  selectedColors: string[];
  selectedRarities: CardRarity[];
  missingOnly: boolean;
  showMissingFilter: boolean;
  onColorsChange: (colors: string[]) => void;
  onRaritiesChange: (rarities: CardRarity[]) => void;
  onMissingOnlyChange: (value: boolean) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
}

const STANDARD_RARITIES: CardRarity[] = [
  CardRarity.COMMON,
  CardRarity.UNCOMMON,
  CardRarity.RARE,
  CardRarity.SUPER_RARE,
  CardRarity.LEGENDARY,
];

export function PopularCardsFiltersContent({
  selectedColors,
  selectedRarities,
  missingOnly,
  showMissingFilter,
  onColorsChange,
  onRaritiesChange,
  onMissingOnlyChange,
  onReset,
  hasActiveFilters,
}: PopularCardsFiltersContentProps) {
  const { t } = useLanguage();

  const toggleColor = (color: string) => {
    const newColors = selectedColors.includes(color)
      ? selectedColors.filter((c) => c !== color)
      : [...selectedColors, color];
    if (newColors.length === LORCANA_COLORS.length) {
      onColorsChange([]);
    } else {
      onColorsChange(newColors);
    }
  };

  const toggleRarity = (rarity: CardRarity) => {
    const newRarities = selectedRarities.includes(rarity)
      ? selectedRarities.filter((r) => r !== rarity)
      : [...selectedRarities, rarity];
    if (newRarities.length === STANDARD_RARITIES.length) {
      onRaritiesChange([]);
    } else {
      onRaritiesChange(newRarities);
    }
  };

  return (
    <div className="p-4 pb-20 space-y-6">
      {/* Colors */}
      <div>
        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">
          {t.popularCards.filterByColor}
        </h3>
        <div className="flex flex-wrap gap-2">
          {LORCANA_COLORS.map((color) => (
            <button
              key={color}
              onClick={() => toggleColor(color)}
              className={`p-3 rounded-lg transition-all ${
                selectedColors.includes(color)
                  ? 'bg-indigo-600/30 ring-2 ring-indigo-500'
                  : 'bg-gray-700/50 hover:bg-gray-700'
              }`}
              title={color}
            >
              <ColorIcon color={color} size="md" />
            </button>
          ))}
        </div>
      </div>

      {/* Rarities */}
      <div>
        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">
          {t.popularCards.filterByRarity}
        </h3>
        <div className="flex flex-wrap gap-2">
          {STANDARD_RARITIES.map((rarity) => (
            <button
              key={rarity}
              onClick={() => toggleRarity(rarity)}
              className={`p-3 rounded-lg transition-all ${
                selectedRarities.includes(rarity)
                  ? 'bg-indigo-600/30 ring-2 ring-indigo-500'
                  : 'bg-gray-700/50 hover:bg-gray-700'
              }`}
              title={t.rarity[rarity]}
            >
              <RarityIcon rarity={rarity} size="md" />
            </button>
          ))}
        </div>
      </div>

      {/* Missing only toggle */}
      {showMissingFilter && (
        <div>
          <button
            onClick={() => onMissingOnlyChange(!missingOnly)}
            className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-all ${
              missingOnly
                ? 'bg-orange-600 text-white'
                : 'bg-gray-700/50 text-gray-400 hover:text-white hover:bg-gray-700'
            }`}
          >
            <span>{t.popularCards.filterMissingOnly}</span>
          </button>
        </div>
      )}

      {/* Reset button */}
      {hasActiveFilters && (
        <div className="pt-2 border-t border-gray-700">
          <button
            onClick={onReset}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 text-gray-400 hover:text-white transition-colors"
          >
            <RotateCcw size={18} />
            <span>{t.popularCards.resetFilters}</span>
          </button>
        </div>
      )}
    </div>
  );
}

import { RotateCcw } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { LORCANA_COLORS, CardRarity } from '../../types/card.types';
import { ColorIcon } from '../cards/ColorIcon';
import { RarityIcon } from '../cards/RarityIcon';

interface PopularCardsFiltersProps {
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

export function PopularCardsFilters({
  selectedColors,
  selectedRarities,
  missingOnly,
  showMissingFilter,
  onColorsChange,
  onRaritiesChange,
  onMissingOnlyChange,
  onReset,
  hasActiveFilters,
}: PopularCardsFiltersProps) {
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
    <div className="bg-gray-800/50 rounded-xl p-4 mb-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        {/* Colors and Rarities */}
        <div className="flex items-center gap-4 flex-wrap">
          {/* Colors */}
          <div className="flex items-center gap-2">
            {LORCANA_COLORS.map((color) => (
              <button
                key={color}
                onClick={() => toggleColor(color)}
                className={`p-2 rounded-lg transition-all ${
                  selectedColors.includes(color)
                    ? 'bg-indigo-600/30 ring-2 ring-indigo-500'
                    : 'bg-gray-700/50 hover:bg-gray-700'
                }`}
                title={color}
              >
                <ColorIcon color={color} size="sm" />
              </button>
            ))}
          </div>

          {/* Separator */}
          <div className="w-px h-6 bg-gray-700" />

          {/* Rarities */}
          <div className="flex items-center gap-2">
            {STANDARD_RARITIES.map((rarity) => (
              <button
                key={rarity}
                onClick={() => toggleRarity(rarity)}
                className={`p-2 rounded-lg transition-all ${
                  selectedRarities.includes(rarity)
                    ? 'bg-indigo-600/30 ring-2 ring-indigo-500'
                    : 'bg-gray-700/50 hover:bg-gray-700'
                }`}
                title={t.rarity[rarity]}
              >
                <RarityIcon rarity={rarity} size="sm" />
              </button>
            ))}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2">
          {showMissingFilter && (
            <button
              onClick={() => onMissingOnlyChange(!missingOnly)}
              className={`flex items-center gap-1 px-3 py-2 text-sm rounded-lg transition-all ${
                missingOnly
                  ? 'bg-orange-600 text-white'
                  : 'text-gray-400 hover:text-white hover:bg-gray-700'
              }`}
            >
              <span>{t.popularCards.filterMissingOnly}</span>
            </button>
          )}
          {hasActiveFilters && (
            <button
              onClick={onReset}
              className="flex items-center gap-1 px-3 py-2 text-sm text-gray-400 hover:text-white transition-colors"
              title={t.popularCards.resetFilters}
            >
              <RotateCcw size={16} />
              <span className="hidden sm:inline">{t.popularCards.resetFilters}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

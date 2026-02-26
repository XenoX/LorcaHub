import { useState, useEffect } from 'react';
import type { CardFilters, CardRarity, CardType, ComparisonOperator } from '@/types/card.types';
import { LORCANA_COLORS, DeckFormat } from '@/types/card.types';
import { ColorIcon } from './ColorIcon';
import { RarityIcon } from './RarityIcon';
import { InkCost } from './InkCost';
import { useLanguage } from '@/i18n/LanguageContext';
import { setService, type Set } from '@/services/setService';
import inkwellIcon from '@/assets/icons/inkwell.svg';
import inkCostIcon from '@/assets/icons/inkcost.svg';
import strengthIcon from '@/assets/icons/strength.png';
import willpowerIcon from '@/assets/icons/willpower.png';
import loreIcon from '@/assets/icons/lore.png';
import { ChevronDown, Check } from 'lucide-react';

interface CardFiltersContentProps {
  filters: CardFilters;
  onChange: (filters: CardFilters) => void;
  hideFormat?: boolean;
  hideInkwell?: boolean;
  hideStats?: boolean;
  hideChapters?: boolean;
}

export function CardFiltersContent({ filters, onChange, hideFormat, hideInkwell, hideStats, hideChapters }: CardFiltersContentProps) {
  const { t, language } = useLanguage();
  const [sets, setSets] = useState<Set[]>([]);
  const [showChaptersDropdown, setShowChaptersDropdown] = useState(false);

  // Load sets on mount
  useEffect(() => {
    const fetchSets = async () => {
      try {
        const allSets = await setService.getAllSets(language);
        setSets(allSets);
      } catch (error) {
        console.error('Error loading sets:', error);
      }
    };
    fetchSets();
  }, [language]);

  const handleColorToggle = (color: string) => {
    const colors = filters.colors || [];
    const newColors = colors.includes(color)
      ? colors.filter((c) => c !== color)
      : [...colors, color];
    onChange({ ...filters, colors: newColors.length > 0 ? newColors : undefined });
  };

  const handleRarityToggle = (rarity: CardRarity) => {
    const rarities = filters.rarities || [];
    const newRarities = rarities.includes(rarity)
      ? rarities.filter((r) => r !== rarity)
      : [...rarities, rarity];
    onChange({ ...filters, rarities: newRarities.length > 0 ? newRarities : undefined });
  };

  const handleTypeToggle = (type: CardType | 'SONG') => {
    if (type === 'SONG') {
      onChange({ ...filters, includeSongs: !filters.includeSongs });
    } else {
      const types = filters.types || [];
      const newTypes = types.includes(type)
        ? types.filter((t) => t !== type)
        : [...types, type];
      onChange({ ...filters, types: newTypes.length > 0 ? newTypes : undefined });
    }
  };

  const isSongSelected = () => filters.includeSongs === true;

  const handleCostToggle = (cost: number) => {
    const costs = filters.costs || [];
    const newCosts = costs.includes(cost)
      ? costs.filter((c) => c !== cost)
      : [...costs, cost];
    onChange({ ...filters, costs: newCosts.length > 0 ? newCosts : undefined });
  };

  const handleSetCodeToggle = (setCode: string) => {
    const setCodes = filters.setCodes || [];
    const newSetCodes = setCodes.includes(setCode)
      ? setCodes.filter((s) => s !== setCode)
      : [...setCodes, setCode];
    onChange({ ...filters, setCodes: newSetCodes.length > 0 ? newSetCodes : undefined });
  };

  return (
    <div className="space-y-6">
      {/* Colors */}
      <div>
        <label className="block text-sm font-medium text-gray-400 mb-3">
          {t.filters?.colors || 'Couleurs'}
        </label>
        <div className="grid grid-cols-6 gap-2 mb-2">
          {LORCANA_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => handleColorToggle(color)}
              className={`p-3 rounded-lg transition-all flex items-center justify-center ${
                (filters.colors || []).includes(color)
                  ? 'bg-purple-600/30 ring-2 ring-purple-500'
                  : 'bg-gray-700/50 hover:bg-gray-700'
              }`}
              title={color}
            >
              <ColorIcon color={color} size="md" />
            </button>
          ))}
        </div>
        <button
          onClick={() => onChange({ ...filters, bicolorOnly: !filters.bicolorOnly })}
          className={`w-full px-3 py-2 rounded-lg text-sm font-medium transition ${
            filters.bicolorOnly
              ? 'bg-gradient-to-r from-amber-500 to-purple-500 text-white ring-2 ring-amber-400'
              : 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
          }`}
        >
          {t.filters.bicolorOnly}
        </button>
      </div>

      {/* Rarities */}
      <div>
        <label className="block text-sm font-medium text-gray-400 mb-3">
          {t.filters?.rarities || 'Raretés'}
        </label>
        <div className="flex flex-wrap gap-2">
          {['COMMON', 'UNCOMMON', 'RARE', 'SUPER_RARE', 'LEGENDARY', 'EPIC', 'ENCHANTED', 'ICONIC', 'SPECIAL'].map((rarity) => (
            <button
              key={rarity}
              onClick={() => handleRarityToggle(rarity as CardRarity)}
              className={`p-2 rounded-lg transition ${
                (filters.rarities || []).includes(rarity as CardRarity)
                  ? 'bg-purple-600/30 ring-2 ring-purple-500'
                  : 'bg-gray-700/50 hover:bg-gray-700'
              }`}
            >
              <RarityIcon rarity={rarity} size="md" />
            </button>
          ))}
        </div>
      </div>

      {/* Ink costs */}
      <div>
        <label className="block text-sm font-medium text-gray-400 mb-3">
          {t.filters?.inkCost || 'Coût d\'encre'}
        </label>
        <div className="flex flex-wrap gap-2">
          {[...Array(10)].map((_, i) => {
            const cost = i + 1;
            return (
              <button
                key={cost}
                onClick={() => handleCostToggle(cost)}
                className={`p-1 rounded-lg transition relative ${
                  (filters.costs || []).includes(cost)
                    ? 'bg-purple-600/30 ring-2 ring-purple-500'
                    : 'bg-gray-700/50 hover:bg-gray-700'
                }`}
              >
                <InkCost cost={cost === 10 ? 10 : cost} size="sm" />
                {cost === 10 && (
                  <span className="absolute -top-1 -right-1 text-xs text-white bg-blue-600 rounded-full w-4 h-4 flex items-center justify-center">
                    +
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Inkable */}
      {!hideInkwell && (
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-3">
            {t.filters?.inkable || 'Encrable'}
          </label>
          <div className="flex gap-2">
            <button
              onClick={() => onChange({ ...filters, inkwell: filters.inkwell === true ? undefined : true })}
              className={`flex-1 p-3 rounded-lg transition flex items-center justify-center gap-2 ${
                filters.inkwell === true
                  ? 'bg-purple-600/30 ring-2 ring-purple-500'
                  : 'bg-gray-700/50 hover:bg-gray-700'
              }`}
              title={t.filters.inkableYes}
            >
              <img src={inkwellIcon} alt={t.filters.inkableYes} className="w-8 h-8" />
              <span className="text-sm text-white">{t.filters.inkableYes}</span>
            </button>
            <button
              onClick={() => onChange({ ...filters, inkwell: filters.inkwell === false ? undefined : false })}
              className={`flex-1 p-3 rounded-lg transition flex items-center justify-center gap-2 ${
                filters.inkwell === false
                  ? 'bg-red-600/30 ring-2 ring-red-500'
                  : 'bg-gray-700/50 hover:bg-gray-700'
              }`}
              title={t.filters.inkableNo}
            >
              <img src={inkCostIcon} alt={t.filters.inkableNo} className="w-8 h-8" />
              <span className="text-sm text-white">{t.filters.inkableNo}</span>
            </button>
          </div>
        </div>
      )}

      {/* Card types */}
      <div>
        <label className="block text-sm font-medium text-gray-400 mb-3">
          {t.filters?.types || 'Types'}
        </label>
        <div className="flex flex-wrap gap-2">
          {['CHARACTER', 'ACTION', 'ITEM', 'LOCATION', 'SONG'].map((type) => (
            <button
              key={type}
              onClick={() => handleTypeToggle(type as CardType | 'SONG')}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                type === 'SONG'
                  ? isSongSelected()
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-white'
                  : (filters.types || []).includes(type as CardType)
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-white'
              }`}
            >
              {t.cardType[type as keyof typeof t.cardType]}
            </button>
          ))}
        </div>
      </div>

      {/* Format */}
      {!hideFormat && (
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-3">
            Format
          </label>
          <div className="flex gap-2">
            <button
              onClick={() => onChange({ ...filters, format: filters.format === DeckFormat.INFINITY ? undefined : DeckFormat.INFINITY })}
              className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                filters.format === DeckFormat.INFINITY
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-white'
              }`}
            >
              Infinity
            </button>
            <button
              onClick={() => onChange({ ...filters, format: filters.format === DeckFormat.CORE ? undefined : DeckFormat.CORE })}
              className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                filters.format === DeckFormat.CORE
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-white'
              }`}
            >
              Core
            </button>
          </div>
        </div>
      )}

      {/* Chapters - Multi-select dropdown */}
      {!hideChapters && (
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-3">
            {t.filters.chapters}
          </label>
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowChaptersDropdown(!showChaptersDropdown)}
              className={`w-full px-4 py-3 rounded-lg text-sm font-medium transition flex items-center justify-between ${
                (filters.setCodes || []).length > 0
                  ? 'bg-purple-600/20 border border-purple-500 text-white'
                  : 'bg-gray-700/50 border border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white'
              }`}
            >
              <span>
                {(filters.setCodes || []).length > 0
                  ? `${(filters.setCodes || []).length} ${t.filters.chapters?.toLowerCase() || 'chapitres'}`
                  : t.filters.selectChapters || 'Sélectionner...'}
              </span>
              <ChevronDown className={`w-4 h-4 transition-transform ${showChaptersDropdown ? 'rotate-180' : ''}`} />
            </button>

            {showChaptersDropdown && (
              <div className="absolute left-0 right-0 bottom-full mb-2 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-10 max-h-64 overflow-y-auto flex flex-col-reverse">
                {/* Select all / Clear all - at bottom when reversed */}
                <div className="sticky bottom-0 bg-gray-800 border-t border-gray-700 p-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const allSetCodes = sets.filter(s => s.cardCount > 0).map(s => s.setCode);
                      onChange({ ...filters, setCodes: allSetCodes });
                    }}
                    className="flex-1 px-3 py-1.5 text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition"
                  >
                    {t.common?.all || 'Tout'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange({ ...filters, setCodes: undefined })}
                    className="flex-1 px-3 py-1.5 text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 rounded transition"
                  >
                    {t.filters.reset || 'Aucun'}
                  </button>
                </div>

                {/* Chapter list */}
                <div className="p-2 space-y-1">
                  {sets
                    .filter((set) => set.cardCount > 0)
                    .map((set) => {
                      const isSelected = (filters.setCodes || []).includes(set.setCode);
                      return (
                        <button
                          key={set.setCode}
                          type="button"
                          onClick={() => handleSetCodeToggle(set.setCode)}
                          className={`w-full px-3 py-2 rounded-lg text-left text-sm transition flex items-center gap-3 ${
                            isSelected
                              ? 'bg-purple-600/20 text-white'
                              : 'text-gray-300 hover:bg-gray-700'
                          }`}
                        >
                          <div className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-purple-600 border-purple-600'
                              : 'border-gray-500'
                          }`}>
                            {isSelected && <Check className="w-3 h-3 text-white" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium truncate">{set.name}</div>
                            <div className="text-xs text-gray-500">{set.setCode}</div>
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Stats (Strength, Willpower, Lore) */}
      {!hideStats && (
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-3">
            {t.filters?.strength && t.filters?.willpower && t.filters?.lore
              ? `${t.filters.strength} / ${t.filters.willpower} / ${t.filters.lore}`
              : 'Stats'}
          </label>
          <div className="space-y-3">
            {/* Strength */}
            <div className="flex gap-2 items-center">
              <img src={strengthIcon} alt="Strength" className="h-6 w-auto" />
              <select
                value={filters.strength?.operator || 'equal'}
                onChange={(e) => {
                  onChange({
                    ...filters,
                    strength: { operator: e.target.value as ComparisonOperator, value: filters.strength?.value || 0 },
                  });
                }}
                className="px-3 py-2 bg-gray-700 text-white rounded-lg text-sm cursor-pointer flex-1"
              >
                <option value="min">≥</option>
                <option value="equal">=</option>
                <option value="max">≤</option>
              </select>
              <input
                type="text"
                value={filters.strength?.value || ''}
                onChange={(e) => {
                  const value = e.target.value === '' ? '' : parseInt(e.target.value);
                  if (e.target.value === '') {
                    onChange({ ...filters, strength: undefined });
                  } else if (!isNaN(value as number)) {
                    onChange({
                      ...filters,
                      strength: { operator: filters.strength?.operator || 'equal', value: value as number },
                    });
                  }
                }}
                onKeyDown={(e) => {
                  if (!/[0-9]/.test(e.key) && e.key !== 'Backspace' && e.key !== 'Delete' && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Tab') {
                    e.preventDefault();
                  }
                }}
                className="w-20 px-3 py-2 bg-gray-700 text-white rounded-lg text-sm"
                placeholder="0"
              />
            </div>

            {/* Willpower */}
            <div className="flex gap-2 items-center">
              <img src={willpowerIcon} alt="Willpower" className="h-6 w-auto" />
              <select
                value={filters.willpower?.operator || 'equal'}
                onChange={(e) => {
                  onChange({
                    ...filters,
                    willpower: { operator: e.target.value as ComparisonOperator, value: filters.willpower?.value || 0 },
                  });
                }}
                className="px-3 py-2 bg-gray-700 text-white rounded-lg text-sm cursor-pointer flex-1"
              >
                <option value="min">≥</option>
                <option value="equal">=</option>
                <option value="max">≤</option>
              </select>
              <input
                type="text"
                value={filters.willpower?.value || ''}
                onChange={(e) => {
                  const value = e.target.value === '' ? '' : parseInt(e.target.value);
                  if (e.target.value === '') {
                    onChange({ ...filters, willpower: undefined });
                  } else if (!isNaN(value as number)) {
                    onChange({
                      ...filters,
                      willpower: { operator: filters.willpower?.operator || 'equal', value: value as number },
                    });
                  }
                }}
                onKeyDown={(e) => {
                  if (!/[0-9]/.test(e.key) && e.key !== 'Backspace' && e.key !== 'Delete' && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Tab') {
                    e.preventDefault();
                  }
                }}
                className="w-20 px-3 py-2 bg-gray-700 text-white rounded-lg text-sm"
                placeholder="0"
              />
            </div>

            {/* Lore */}
            <div className="flex gap-2 items-center">
              <img src={loreIcon} alt="Lore" className="h-6 w-auto" />
              <select
                value={filters.lore?.operator || 'equal'}
                onChange={(e) => {
                  onChange({
                    ...filters,
                    lore: { operator: e.target.value as ComparisonOperator, value: filters.lore?.value || 0 },
                  });
                }}
                className="px-3 py-2 bg-gray-700 text-white rounded-lg text-sm cursor-pointer flex-1"
              >
                <option value="min">≥</option>
                <option value="equal">=</option>
                <option value="max">≤</option>
              </select>
              <input
                type="text"
                value={filters.lore?.value || ''}
                onChange={(e) => {
                  const value = e.target.value === '' ? '' : parseInt(e.target.value);
                  if (e.target.value === '') {
                    onChange({ ...filters, lore: undefined });
                  } else if (!isNaN(value as number)) {
                    onChange({
                      ...filters,
                      lore: { operator: filters.lore?.operator || 'equal', value: value as number },
                    });
                  }
                }}
                onKeyDown={(e) => {
                  if (!/[0-9]/.test(e.key) && e.key !== 'Backspace' && e.key !== 'Delete' && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Tab') {
                    e.preventDefault();
                  }
                }}
                className="w-20 px-3 py-2 bg-gray-700 text-white rounded-lg text-sm"
                placeholder="0"
              />
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

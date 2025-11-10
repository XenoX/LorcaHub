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

interface CardFiltersProps {
  filters: CardFilters;
  onChange: (filters: CardFilters) => void;
  onReset: () => void;
}

export function CardFiltersComponent({ filters, onChange, onReset }: CardFiltersProps) {
  const { t, language } = useLanguage();
  // Réduit par défaut sur mobile et tablette (< 1024px)
  const [isExpanded, setIsExpanded] = useState(() => window.innerWidth >= 1024);
  const [sets, setSets] = useState<Set[]>([]);
  const [showSetsModal, setShowSetsModal] = useState(false);

  // Charger les sets au montage du composant
  useEffect(() => {
    const fetchSets = async () => {
      try {
        const allSets = await setService.getAllSets(language);
        setSets(allSets);
      } catch (error) {
        console.error('Erreur lors du chargement des sets:', error);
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
      // Toggle SONG filter as special OR condition
      onChange({ ...filters, includeSongs: !filters.includeSongs });
    } else {
      const types = filters.types || [];
      const newTypes = types.includes(type)
        ? types.filter((t) => t !== type)
        : [...types, type];
      onChange({ ...filters, types: newTypes.length > 0 ? newTypes : undefined });
    }
  };

  const isSongSelected = () => {
    return filters.includeSongs === true;
  };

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

  // Compter le nombre de filtres actifs
  const countActiveFilters = () => {
    let count = 0;

    if (filters.query && filters.query.trim() !== '') count++;
    if (filters.keyword && filters.keyword.trim() !== '') count++;
    if (filters.colors && filters.colors.length > 0) count++;
    if (filters.bicolorOnly) count++;
    if (filters.rarities && filters.rarities.length > 0) count++;
    if (filters.costs && filters.costs.length > 0) count++;
    if (filters.inkwell !== undefined) count++;
    if (filters.types && filters.types.length > 0) count++;
    if (filters.includeSongs) count++;
    if (filters.format) count++;
    if (filters.setCodes && filters.setCodes.length > 0) count++;
    if (filters.strength) count++;
    if (filters.willpower) count++;
    if (filters.lore) count++;

    return count;
  };

  const activeFiltersCount = countActiveFilters();

  return (
    <div className="bg-gradient-to-br from-gray-800 via-gray-800 to-gray-700 rounded-xl p-4 space-y-4 shadow-xl border border-gray-700">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400">{t.filters.title}</h2>
          {activeFiltersCount > 0 && (
            <span className="inline-flex items-center justify-center w-7 h-7 text-sm font-bold text-white bg-gradient-to-r from-amber-500 to-orange-500 rounded-full shadow-lg animate-pulse">
              {activeFiltersCount}
            </span>
          )}
        </div>
        <div className="flex gap-2">
          <button
            onClick={onReset}
            className="px-4 py-2 text-sm bg-gradient-to-r from-gray-500 to-gray-600 hover:from-gray-600 hover:to-gray-700 text-white rounded-lg transition-all transform hover:scale-105 shadow-lg"
          >
            {t.filters.reset}
          </button>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="px-4 py-2 text-sm bg-gradient-to-r from-blue-400 to-blue-500 hover:from-blue-500 hover:to-blue-600 text-white rounded-lg transition-all transform hover:scale-105 shadow-lg"
            aria-label={isExpanded ? t.filters?.collapse || 'Collapse' : t.filters?.expand || 'Expand'}
          >
            <svg
              className={`w-5 h-5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M19 9l-7 7-7-7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="space-y-3">
          {/* Recherche texte et mot-clé */}
          <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr] gap-3">
            {/* Recherche texte */}
            <div className="relative">
              <input
                type="text"
                value={filters.query || ''}
                onChange={(e) => onChange({ ...filters, query: e.target.value || undefined })}
                placeholder={t.filters.searchPlaceholder}
                className="w-full px-4 py-3 pr-10 bg-gray-700 text-white rounded-lg border-2 border-gray-600 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all placeholder-gray-400 shadow-inner"
              />
              {filters.query && filters.query.trim() !== '' && (
                <button
                  onClick={() => onChange({ ...filters, query: undefined })}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                  title="Effacer"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-5 h-5"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              )}
            </div>

            {/* Recherche mot-clé */}
            <div className="relative">
              <input
                type="text"
                value={filters.keyword || ''}
                onChange={(e) => onChange({ ...filters, keyword: e.target.value || undefined })}
                placeholder={t.filters.keywordPlaceholder || 'Mot-clé...'}
                className="w-full px-4 py-3 pr-10 bg-gray-700 text-white rounded-lg border-2 border-gray-600 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all placeholder-gray-400 shadow-inner"
              />
              {filters.keyword && filters.keyword.trim() !== '' && (
                <button
                  onClick={() => onChange({ ...filters, keyword: undefined })}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                  title="Effacer"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-5 h-5"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          {/* Couleurs et Raretés */}
          <div className="grid grid-cols-1 md:grid-cols-[2fr_3fr] lg:grid-cols-2 gap-3 items-start">
            {/* Couleurs */}
            <div className="flex flex-wrap gap-2 items-start content-start">
              {LORCANA_COLORS.map((color) => (
                <button
                  key={color}
                  onClick={() => handleColorToggle(color)}
                  className={`p-1 rounded transition ${
                    (filters.colors || []).includes(color)
                      ? 'ring-2 ring-amber-400'
                      : 'hover:bg-gray-700'
                  }`}
                >
                  <ColorIcon color={color} size="md" />
                </button>
              ))}
              <button
                onClick={() => onChange({ ...filters, bicolorOnly: !filters.bicolorOnly })}
                className={`px-3 py-2 rounded text-xs font-medium transition ${
                  filters.bicolorOnly
                    ? 'bg-gradient-to-r from-amber-500 to-purple-500 text-white ring-2 ring-amber-400'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
                title={t.filters.bicolorOnly}
              >
                {t.filters.bicolorOnly}
              </button>
            </div>

            {/* Raretés */}
            <div className="flex flex-wrap gap-2 justify-start md:justify-end items-start content-start">
              {['COMMON', 'UNCOMMON', 'RARE', 'SUPER_RARE', 'LEGENDARY', 'EPIC', 'ENCHANTED', 'ICONIC', 'SPECIAL'].map((rarity) => (
                <button
                  key={rarity}
                  onClick={() => handleRarityToggle(rarity as CardRarity)}
                  className={`p-2 rounded transition ${
                    (filters.rarities || []).includes(rarity as CardRarity)
                      ? 'ring-2 ring-purple-400'
                      : 'hover:bg-gray-700'
                  }`}
                >
                  <RarityIcon rarity={rarity} size="md" />
                </button>
              ))}
            </div>
          </div>

          {/* Coûts et Encrable */}
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-3 items-start">
            {/* Coûts */}
            <div className="flex flex-wrap gap-2">
              {[...Array(10)].map((_, i) => {
                const cost = i + 1;
                return (
                  <button
                    key={cost}
                    onClick={() => handleCostToggle(cost)}
                    className={`p-1 rounded transition relative ${
                      (filters.costs || []).includes(cost)
                        ? 'ring-2 ring-blue-400'
                        : 'hover:bg-gray-700'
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

            {/* Encrable */}
            <div className="flex gap-2">
              <button
                onClick={() => onChange({ ...filters, inkwell: filters.inkwell === true ? undefined : true })}
                className={`p-1 rounded transition ${
                  filters.inkwell === true
                    ? 'ring-2 ring-blue-400'
                    : 'hover:bg-gray-700'
                }`}
                title={t.filters.inkableYes}
              >
                <img src={inkwellIcon} alt={t.filters.inkableYes} className="w-8 h-8" />
              </button>
              <button
                onClick={() => onChange({ ...filters, inkwell: filters.inkwell === false ? undefined : false })}
                className={`p-1 rounded transition ${
                  filters.inkwell === false
                    ? 'ring-2 ring-red-400'
                    : 'hover:bg-gray-700'
                }`}
                title={t.filters.inkableNo}
              >
                <img src={inkCostIcon} alt={t.filters.inkableNo} className="w-8 h-8" />
              </button>
            </div>
          </div>

          {/* Types et Format */}
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-3 items-start">
            {/* Types */}
            <div className="flex flex-wrap gap-2">
              {['CHARACTER', 'ACTION', 'ITEM', 'LOCATION', 'SONG'].map((type) => (
                <button
                  key={type}
                  onClick={() => handleTypeToggle(type as CardType | 'SONG')}
                  className={`px-3 py-1 rounded text-sm transition ${
                    type === 'SONG'
                      ? isSongSelected()
                        ? 'bg-green-600 text-white'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                      : (filters.types || []).includes(type as CardType)
                      ? 'bg-green-600 text-white'
                      : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                  }`}
                >
                  {t.cardType[type as keyof typeof t.cardType]}
                </button>
              ))}
            </div>

            {/* Format et Chapitres */}
            <div className="flex gap-2">
              <button
                onClick={() => onChange({ ...filters, format: filters.format === DeckFormat.INFINITY ? undefined : DeckFormat.INFINITY })}
                className={`px-4 py-2 rounded text-sm transition ${
                  filters.format === DeckFormat.INFINITY
                    ? 'bg-amber-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                Infinity
              </button>
              <button
                onClick={() => onChange({ ...filters, format: filters.format === DeckFormat.CORE ? undefined : DeckFormat.CORE })}
                className={`px-4 py-2 rounded text-sm transition ${
                  filters.format === DeckFormat.CORE
                    ? 'bg-amber-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                Core
              </button>
              <button
                onClick={() => setShowSetsModal(true)}
                className={`px-4 py-2 rounded text-sm transition ${
                  (filters.setCodes || []).length > 0
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                {t.filters.chapters} {(filters.setCodes || []).length > 0 && `(${(filters.setCodes || []).length})`}
              </button>
            </div>
          </div>

          {/* Stats numériques (Strength, Willpower, Lore) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Strength */}
            <div className="flex justify-start">
              <div className="flex gap-2 items-center">
                <img src={strengthIcon} alt="Strength" className="h-6 w-auto" />
                <div className="flex gap-1">
                  {[
                    { operator: 'min' as ComparisonOperator, label: '≥' },
                    { operator: 'equal' as ComparisonOperator, label: '=' },
                    { operator: 'max' as ComparisonOperator, label: '≤' },
                  ].map(({ operator, label }) => (
                    <button
                      key={operator}
                      type="button"
                      onClick={() => {
                        if (filters.strength?.operator === operator) {
                          const { strength, ...rest } = filters;
                          onChange(rest);
                        } else {
                          onChange({
                            ...filters,
                            strength: { operator, value: filters.strength?.value || 0 },
                          });
                        }
                      }}
                      className={`px-3 py-1 rounded text-sm font-medium transition ${
                        filters.strength?.operator === operator
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={filters.strength?.value || ''}
                  onChange={(e) => {
                    const value = e.target.value === '' ? '' : parseInt(e.target.value);
                    if (e.target.value === '') {
                      onChange({
                        ...filters,
                        strength: undefined,
                      });
                    } else if (!isNaN(value as number)) {
                      onChange({
                        ...filters,
                        strength: {
                          operator: filters.strength?.operator || 'equal',
                          value: value as number,
                        },
                      });
                    }
                  }}
                  onKeyDown={(e) => {
                    if (!/[0-9]/.test(e.key) && e.key !== 'Backspace' && e.key !== 'Delete' && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Tab') {
                      e.preventDefault();
                    }
                  }}
                  className="w-20 px-2 py-1 bg-gray-700 text-white rounded text-sm"
                  placeholder="0"
                />
              </div>
            </div>

            {/* Willpower */}
            <div className="flex justify-start md:justify-center">
              <div className="flex gap-2 items-center">
                <img src={willpowerIcon} alt="Willpower" className="h-6 w-auto" />
                <div className="flex gap-1">
                  {[
                    { operator: 'min' as ComparisonOperator, label: '≥' },
                    { operator: 'equal' as ComparisonOperator, label: '=' },
                    { operator: 'max' as ComparisonOperator, label: '≤' },
                  ].map(({ operator, label }) => (
                    <button
                      key={operator}
                      type="button"
                      onClick={() => {
                        if (filters.willpower?.operator === operator) {
                          const { willpower, ...rest } = filters;
                          onChange(rest);
                        } else {
                          onChange({
                            ...filters,
                            willpower: { operator, value: filters.willpower?.value || 0 },
                          });
                        }
                      }}
                      className={`px-3 py-1 rounded text-sm font-medium transition ${
                        filters.willpower?.operator === operator
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={filters.willpower?.value || ''}
                  onChange={(e) => {
                    const value = e.target.value === '' ? '' : parseInt(e.target.value);
                    if (e.target.value === '') {
                      onChange({
                        ...filters,
                        willpower: undefined,
                      });
                    } else if (!isNaN(value as number)) {
                      onChange({
                        ...filters,
                        willpower: {
                          operator: filters.willpower?.operator || 'equal',
                          value: value as number,
                        },
                      });
                    }
                  }}
                  onKeyDown={(e) => {
                    if (!/[0-9]/.test(e.key) && e.key !== 'Backspace' && e.key !== 'Delete' && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Tab') {
                      e.preventDefault();
                    }
                  }}
                  className="w-20 px-2 py-1 bg-gray-700 text-white rounded text-sm"
                  placeholder="0"
                />
              </div>
            </div>

            {/* Lore */}
            <div className="flex justify-start md:justify-end">
              <div className="flex gap-2 items-center">
                <img src={loreIcon} alt="Lore" className="h-6 w-auto" />
                <div className="flex gap-1">
                  {[
                    { operator: 'min' as ComparisonOperator, label: '≥' },
                    { operator: 'equal' as ComparisonOperator, label: '=' },
                    { operator: 'max' as ComparisonOperator, label: '≤' },
                  ].map(({ operator, label }) => (
                    <button
                      key={operator}
                      type="button"
                      onClick={() => {
                        if (filters.lore?.operator === operator) {
                          const { lore, ...rest } = filters;
                          onChange(rest);
                        } else {
                          onChange({
                            ...filters,
                            lore: { operator, value: filters.lore?.value || 0 },
                          });
                        }
                      }}
                      className={`px-3 py-1 rounded text-sm font-medium transition ${
                        filters.lore?.operator === operator
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={filters.lore?.value || ''}
                  onChange={(e) => {
                    const value = e.target.value === '' ? '' : parseInt(e.target.value);
                    if (e.target.value === '') {
                      onChange({
                        ...filters,
                        lore: undefined,
                      });
                    } else if (!isNaN(value as number)) {
                      onChange({
                        ...filters,
                        lore: {
                          operator: filters.lore?.operator || 'equal',
                          value: value as number,
                        },
                      });
                    }
                  }}
                  onKeyDown={(e) => {
                    if (!/[0-9]/.test(e.key) && e.key !== 'Backspace' && e.key !== 'Delete' && e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Tab') {
                      e.preventDefault();
                    }
                  }}
                  className="w-20 px-2 py-1 bg-gray-700 text-white rounded text-sm"
                  placeholder="0"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modale de sélection des chapitres */}
      {showSetsModal && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
          onClick={() => setShowSetsModal(false)}
        >
          <div
            className="bg-gray-800 rounded-xl p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-white">{t.filters.selectChapters}</h3>
              <button
                onClick={() => setShowSetsModal(false)}
                className="text-gray-400 hover:text-white text-2xl"
              >
                ×
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {sets
                .filter((set) => set.cardCount > 0)
                .map((set) => (
                  <button
                    key={set.setCode}
                    onClick={() => handleSetCodeToggle(set.setCode)}
                    className={`p-3 rounded-lg text-left transition ${
                      (filters.setCodes || []).includes(set.setCode)
                        ? 'bg-purple-600 text-white'
                        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                    }`}
                  >
                    <div className="font-medium">{set.name}</div>
                    <div className="text-sm opacity-75">
                      {set.setCode} • {set.releaseDate ? new Date(set.releaseDate).getFullYear() : t.filters.upcoming}
                    </div>
                  </button>
                ))}
            </div>

            <div className="mt-4 flex gap-2 justify-end">
              <button
                onClick={() => {
                  onChange({ ...filters, setCodes: undefined });
                  setShowSetsModal(false);
                }}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition"
              >
                {t.filters.reset}
              </button>
              <button
                onClick={() => setShowSetsModal(false)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition"
              >
                {t.common.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

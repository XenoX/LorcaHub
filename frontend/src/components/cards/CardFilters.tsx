import { useState, useEffect } from 'react';
import type { CardFilters, CardRarity, CardType, ComparisonOperator, SortOrder } from '@/types/card.types';
import { LORCANA_COLORS, DeckFormat } from '@/types/card.types';
import { ColorIcon } from './ColorIcon';
import { RarityIcon } from './RarityIcon';
import { InkCost } from './InkCost';
import { useLanguage } from '@/i18n/LanguageContext';
import { setService, type Set } from '@/services/setService';
import { CardSearchAutocomplete, type SelectedFilter } from './CardSearchAutocomplete';
import { CardDisplayOptionsDropdown } from './CardDisplayOptionsDropdown';
import inkwellIcon from '@/assets/icons/inkwell.svg';
import inkCostIcon from '@/assets/icons/inkcost.svg';
import strengthIcon from '@/assets/icons/strength.png';
import willpowerIcon from '@/assets/icons/willpower.png';
import loreIcon from '@/assets/icons/lore.png';
import { RotateCcw, Filter } from 'lucide-react';

interface CardFiltersProps {
  filters: CardFilters;
  onChange: (filters: CardFilters) => void;
  autoFocus?: boolean;
  useContainerQueries?: boolean;
  openFiltersUpward?: boolean;
  // Display options
  displayOptions?: {
    limit: number;
    sortBy: 'set' | 'name' | 'cost' | 'color';
    sortOrder: SortOrder;
    onLimitChange: (limit: number) => void;
    onSortByChange: (sortBy: 'set' | 'name' | 'cost' | 'color') => void;
    onSortOrderChange: (sortOrder: SortOrder) => void;
    showLimitOption?: boolean;
    openUpward?: boolean;
  };
  // Show "owned cards only" filter (for deck builder)
  showOwnedFilter?: boolean;
  // Default filters for reset (deck builder context)
  defaultFilters?: Partial<CardFilters>;
}

// Helper to convert CardFilters to SelectedFilter[]
function filtersToSelectedFilters(filters: CardFilters, t: Record<string, unknown>): SelectedFilter[] {
  const selected: SelectedFilter[] = [];
  const filterTypes = (t.filters as Record<string, unknown>)?.filterTypes as Record<string, string> | undefined;

  // Convert query to name or text filter based on searchMode
  if (filters.query) {
    const isNameSearch = filters.searchMode === 'name';
    selected.push({
      type: isNameSearch ? 'name' : 'text',
      value: filters.query,
      displayLabel: `${filterTypes?.[isNameSearch ? 'name' : 'text'] || (isNameSearch ? 'Name' : 'Text')}: ${filters.query}`,
    });
  }

  // Convert keyword to ability filter
  if (filters.keyword) {
    selected.push({
      type: 'ability',
      value: filters.keyword,
      displayLabel: `${filterTypes?.ability || 'Ability'}: ${filters.keyword}`,
    });
  }

  // Convert subtypes to subtype filters
  if (filters.subtypes && filters.subtypes.length > 0) {
    filters.subtypes.forEach(subtype => {
      selected.push({
        type: 'subtype',
        value: subtype,
        displayLabel: `${filterTypes?.subtype || 'Subtype'}: ${subtype}`,
      });
    });
  }

  // Convert licenses to license filters
  if (filters.licenses && filters.licenses.length > 0) {
    filters.licenses.forEach(license => {
      selected.push({
        type: 'license',
        value: license,
        displayLabel: `${filterTypes?.license || 'License'}: ${license}`,
      });
    });
  }

  return selected;
}

export function CardFiltersComponent({ filters, onChange, autoFocus, useContainerQueries, openFiltersUpward, displayOptions, showOwnedFilter, defaultFilters }: CardFiltersProps) {
  const { t, language } = useLanguage();
  // Filtres avancés cachés par défaut
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [sets, setSets] = useState<Set[]>([]);
  const [showSetsModal, setShowSetsModal] = useState(false);
  const [selectedFilters, setSelectedFilters] = useState<SelectedFilter[]>(() => filtersToSelectedFilters(filters, t));

  // Sync selectedFilters when filters prop changes (e.g., when panel reopens)
  useEffect(() => {
    const newSelectedFilters = filtersToSelectedFilters(filters, t);
    // Only update if the values actually differ to avoid infinite loops
    const currentValues = selectedFilters.map(f => `${f.type}:${f.value}`).sort().join(',');
    const newValues = newSelectedFilters.map(f => `${f.type}:${f.value}`).sort().join(',');
    if (currentValues !== newValues) {
      setSelectedFilters(newSelectedFilters);
    }
  }, [filters.query, filters.keyword, filters.subtypes?.join(','), filters.licenses?.join(','), filters.searchMode, t]); // eslint-disable-line react-hooks/exhaustive-deps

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

  // Handle autocomplete filter changes
  const handleFiltersChange = (newFilters: SelectedFilter[]) => {
    setSelectedFilters(newFilters);

    // Convert selected filters to CardFilters format
    const names: string[] = [];
    const abilities: string[] = [];
    const subtypes: string[] = [];
    const licenses: string[] = [];
    const textQueries: string[] = [];

    newFilters.forEach(filter => {
      switch (filter.type) {
        case 'name':
          names.push(filter.value);
          break;
        case 'ability':
          abilities.push(filter.value);
          break;
        case 'subtype':
          subtypes.push(filter.value);
          break;
        case 'license':
          licenses.push(filter.value);
          break;
        case 'text':
          textQueries.push(filter.value);
          break;
      }
    });

    // Determine search mode based on filter types
    // If we have names and no text queries, it's a name search
    const hasNames = names.length > 0;
    const hasTextQueries = textQueries.length > 0;
    let searchMode: 'name' | 'full' | undefined;
    if (hasNames && !hasTextQueries) {
      searchMode = 'name';
    } else if (hasTextQueries) {
      searchMode = 'full';
    }

    // Update filters object
    onChange({
      ...filters,
      // Use first text query as main query, or first name if no text queries
      query: textQueries.length > 0 ? textQueries.join(' ') : names.length > 0 ? names.join(' ') : undefined,
      keyword: abilities.length > 0 ? abilities.join(' ') : undefined,
      subtypes: subtypes.length > 0 ? subtypes : undefined,
      licenses: licenses.length > 0 ? licenses : undefined,
      searchMode,
    });
  };

  // Compter le nombre de filtres avancés actifs (exclut la recherche textuelle)
  const countAdvancedFilters = () => {
    let count = 0;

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

  // Helper to check if arrays are equal (for comparing filter arrays)
  const arraysEqual = (a: unknown[] | undefined, b: unknown[] | undefined) => {
    if (!a && !b) return true;
    if (!a || !b) return false;
    if (a.length !== b.length) return false;
    const sortedA = [...a].sort();
    const sortedB = [...b].sort();
    return sortedA.every((val, i) => val === sortedB[i]);
  };

  // Check if a filter value differs from its default
  const isFilterDifferentFromDefault = (key: keyof CardFilters, value: unknown) => {
    if (!defaultFilters) return !!value;
    const defaultValue = defaultFilters[key];

    // Handle array comparisons
    if (Array.isArray(value) || Array.isArray(defaultValue)) {
      return !arraysEqual(value as unknown[] | undefined, defaultValue as unknown[] | undefined);
    }

    // Handle undefined/null cases
    if (value === undefined || value === null) {
      return defaultValue !== undefined && defaultValue !== null;
    }
    if (defaultValue === undefined || defaultValue === null) {
      return true;
    }

    return value !== defaultValue;
  };

  // Compter tous les filtres actifs (y compris la recherche), excluding defaults
  const countAllFilters = () => {
    let count = 0;

    // Count advanced filters that differ from defaults
    if (isFilterDifferentFromDefault('colors', filters.colors)) count++;
    if (filters.bicolorOnly) count++;
    if (isFilterDifferentFromDefault('rarities', filters.rarities)) count++;
    if (filters.costs && filters.costs.length > 0) count++;
    if (filters.inkwell !== undefined) count++;
    if (filters.types && filters.types.length > 0) count++;
    if (filters.includeSongs) count++;
    if (isFilterDifferentFromDefault('format', filters.format)) count++;
    if (filters.setCodes && filters.setCodes.length > 0) count++;
    if (filters.strength) count++;
    if (filters.willpower) count++;
    if (filters.lore) count++;

    // Count search filters
    if (filters.query) count++;
    if (filters.keyword) count++;
    if (filters.subtypes && filters.subtypes.length > 0) count++;
    if (filters.licenses && filters.licenses.length > 0) count++;

    // Count showOnlyOwned
    if (filters.showOnlyOwned) count++;

    return count;
  };

  // Reset tous les filtres (to default filters if provided)
  const handleReset = () => {
    setSelectedFilters([]);
    onChange({
      language: filters.language,
      limit: filters.limit,
      offset: 0,
      sortOrder: filters.sortOrder,
      sortBy: filters.sortBy,
      minimal: filters.minimal,
      // Apply default filters if provided
      ...(defaultFilters || {}),
    });
  };

  const advancedFiltersCount = countAdvancedFilters();

  // Contenu des filtres avancés
  const advancedFiltersContent = showAdvancedFilters && (
    <div className="space-y-3">

      {/* Couleurs et Raretés */}
      <div className={`grid grid-cols-1 gap-3 items-start ${useContainerQueries ? '@[450px]/filters:grid-cols-2' : 'md:grid-cols-[2fr_3fr] lg:grid-cols-2'}`}>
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
        <div className={`flex flex-wrap gap-2 justify-start items-start content-start ${useContainerQueries ? '@[450px]/filters:justify-end' : 'md:justify-end'}`}>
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
      <div className={`grid grid-cols-1 gap-3 items-start ${useContainerQueries ? '@[400px]/filters:grid-cols-[1fr_auto]' : 'md:grid-cols-[1fr_auto]'}`}>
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
      <div className={`grid grid-cols-1 gap-3 items-start ${useContainerQueries ? '@[500px]/filters:grid-cols-[1fr_auto]' : 'md:grid-cols-[1fr_auto]'}`}>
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
      <div className={`grid grid-cols-1 gap-3 ${useContainerQueries ? '@[450px]/filters:grid-cols-3' : 'md:grid-cols-3'}`}>
        {/* Strength */}
        <div className="flex justify-start">
          <div className="flex gap-1 items-center">
            <img src={strengthIcon} alt="Strength" className="h-6 w-auto" />
            <select
              value={filters.strength?.operator || 'equal'}
              onChange={(e) => {
                onChange({
                  ...filters,
                  strength: { operator: e.target.value as ComparisonOperator, value: filters.strength?.value || 0 },
                });
              }}
              className="px-2 py-1 bg-gray-700 text-white rounded text-sm cursor-pointer"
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
              className="w-14 px-2 py-1 bg-gray-700 text-white rounded text-sm"
              placeholder="0"
            />
          </div>
        </div>

        {/* Willpower */}
        <div className={`flex justify-start ${useContainerQueries ? '@[450px]/filters:justify-center' : 'md:justify-center'}`}>
          <div className="flex gap-1 items-center">
            <img src={willpowerIcon} alt="Willpower" className="h-6 w-auto" />
            <select
              value={filters.willpower?.operator || 'equal'}
              onChange={(e) => {
                onChange({
                  ...filters,
                  willpower: { operator: e.target.value as ComparisonOperator, value: filters.willpower?.value || 0 },
                });
              }}
              className="px-2 py-1 bg-gray-700 text-white rounded text-sm cursor-pointer"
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
              className="w-14 px-2 py-1 bg-gray-700 text-white rounded text-sm"
              placeholder="0"
            />
          </div>
        </div>

        {/* Lore */}
        <div className={`flex justify-start ${useContainerQueries ? '@[450px]/filters:justify-end' : 'md:justify-end'}`}>
          <div className="flex gap-1 items-center">
            <img src={loreIcon} alt="Lore" className="h-6 w-auto" />
            <select
              value={filters.lore?.operator || 'equal'}
              onChange={(e) => {
                onChange({
                  ...filters,
                  lore: { operator: e.target.value as ComparisonOperator, value: filters.lore?.value || 0 },
                });
              }}
              className="px-2 py-1 bg-gray-700 text-white rounded text-sm cursor-pointer"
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
              className="w-14 px-2 py-1 bg-gray-700 text-white rounded text-sm"
              placeholder="0"
            />
          </div>
        </div>
      </div>
    </div>
  );

  // Contenu de la barre de recherche principale
  const searchBarContent = (
    <div className="flex flex-wrap gap-2 items-center">
      {/* Barre de recherche - pleine largeur quand réduit */}
      <div className="w-full @[400px]/filters:w-auto @[400px]/filters:flex-1">
        <CardSearchAutocomplete
          selectedFilters={selectedFilters}
          onFiltersChange={handleFiltersChange}
          language={language}
          placeholder={t.filters.search.placeholder}
          autoFocus={autoFocus}
          openUpward={openFiltersUpward}
        />
      </div>

      {/* Boutons - sur nouvelle ligne quand réduit */}
      <div className="w-full @[400px]/filters:w-auto flex gap-2 justify-end">
        {/* Bouton "Mes cartes" (filtre collection) */}
        {showOwnedFilter && (
          <button
            onClick={() => onChange({ ...filters, showOnlyOwned: !filters.showOnlyOwned })}
            className={`flex items-center justify-center px-3 py-3 rounded-lg text-sm font-medium transition-all ${
              filters.showOnlyOwned
                ? 'bg-green-600 border border-green-500 text-white'
                : 'bg-gray-800 border border-gray-700 text-gray-300 hover:border-gray-600 hover:text-white'
            }`}
            title={t.decks?.showOnlyOwned || 'My cards only'}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </button>
        )}

        {/* Bouton Filtres avancés - Icône + badge */}
        <div className="relative">
          <button
            onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            className={`flex items-center justify-center px-3 py-3 rounded-lg text-sm font-medium transition-all ${
              showAdvancedFilters || advancedFiltersCount > 0
                ? 'bg-gray-800 border border-purple-500/50 text-white'
                : 'bg-gray-800 border border-gray-700 text-gray-300 hover:border-gray-600 hover:text-white'
            }`}
            aria-label={showAdvancedFilters ? t.filters?.collapse || 'Collapse' : t.filters?.expand || 'Expand'}
          >
            <Filter className="w-4 h-4" />
          </button>
          {advancedFiltersCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 flex items-center justify-center w-4 h-4 bg-purple-600 text-white text-[10px] font-bold rounded-full">
              {advancedFiltersCount}
            </span>
          )}
        </div>

        {/* Bouton Reset */}
        {countAllFilters() > 0 && (
          <button
            onClick={handleReset}
            className="flex items-center justify-center px-3 py-3 rounded-lg transition-all bg-transparent border border-orange-500 text-orange-500 hover:bg-orange-500/10"
            aria-label={t.filters?.reset || 'Reset'}
            title={t.filters?.reset || 'Reset'}
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        )}

        {/* Bouton Options d'affichage */}
        {displayOptions && (
          <CardDisplayOptionsDropdown
            limit={displayOptions.limit}
            sortBy={displayOptions.sortBy}
            sortOrder={displayOptions.sortOrder}
            onLimitChange={displayOptions.onLimitChange}
            onSortByChange={displayOptions.onSortByChange}
            onSortOrderChange={displayOptions.onSortOrderChange}
            showLimitOption={displayOptions.showLimitOption}
            openUpward={displayOptions.openUpward}
          />
        )}
      </div>
    </div>
  );

  return (
    <div className={`flex flex-col ${openFiltersUpward ? 'flex-col-reverse' : ''} gap-3`}>
      {/* Ligne principale : Recherche + boutons */}
      {searchBarContent}

      {/* Filtres avancés (cachés par défaut) */}
      {advancedFiltersContent}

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

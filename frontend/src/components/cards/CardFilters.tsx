import { useState, useEffect, useRef } from 'react';
import type { CardFilters, CardRarity, CardType, ComparisonOperator, SortOrder, CardSortBy } from '@/types/card.types';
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
import { FilterDropdown } from '@/components/decks/FilterDropdown';
import { RotateCcw, Filter } from 'lucide-react';

interface CardFiltersProps {
  filters: CardFilters;
  onChange: (filters: CardFilters) => void;
  autoFocus?: boolean;
  useContainerQueries?: boolean;
  openFiltersUpward?: boolean;
  // Display options
  displayOptions?: {
    limit?: number;
    sortBy: CardSortBy;
    sortOrder: SortOrder;
    onLimitChange?: (limit: number) => void;
    onSortByChange: (sortBy: CardSortBy) => void;
    onSortOrderChange: (sortOrder: SortOrder) => void;
    showLimitOption?: boolean;
    openUpward?: boolean;
    hiddenSortOptions?: CardSortBy[];
  };
  // Show "owned cards only" filter (for deck builder)
  showOwnedFilter?: boolean;
  // Default filters for reset (deck builder context)
  defaultFilters?: Partial<CardFilters>;
  // Always show advanced filters (no toggle button)
  alwaysShowAdvanced?: boolean;
  // Show active filters as chips in the search bar
  showFilterChips?: boolean;
  // Hide format filter (when already shown elsewhere on the page)
  hideFormat?: boolean;
  // Hide inkwell filter
  hideInkwell?: boolean;
  // Hide stats filters (strength, willpower, lore)
  hideStats?: boolean;
  // Hide chapters filter
  hideChapters?: boolean;
}

// Helper to convert CardFilters to SelectedFilter[]
function filtersToSelectedFilters(filters: CardFilters, t: Record<string, unknown>): SelectedFilter[] {
  const selected: SelectedFilter[] = [];
  const filterTypes = (t.filters as Record<string, unknown>)?.filterTypes as Record<string, string> | undefined;

  // Convert query to name or text filters based on searchMode
  // Split into individual parts: quoted phrases stay as one chip, unquoted words become separate chips
  if (filters.query) {
    const isNameSearch = filters.searchMode === 'name';
    const filterType = isNameSearch ? 'name' : 'text';
    const label = filterTypes?.[filterType] || (isNameSearch ? 'Name' : 'Text');

    const parts: string[] = [];
    const remaining = filters.query.replace(/"[^"]+"/g, (match) => {
      parts.push(match.slice(1, -1));
      return '';
    });
    remaining.split(/\s+/).filter(w => w.length > 0).forEach(w => {
      parts.push(w);
    });

    parts.forEach(part => {
      selected.push({
        type: filterType,
        value: part,
        displayLabel: `${label}: ${part}`,
      });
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

  // Convert colors to color chips
  if (filters.colors && filters.colors.length > 0) {
    const colorTranslations = (t as Record<string, unknown>).color as Record<string, string> | undefined;
    filters.colors.forEach(color => {
      selected.push({
        type: 'color',
        value: color,
        displayLabel: `${filterTypes?.color || 'Color'}: ${colorTranslations?.[color] || color}`,
      });
    });
  }

  // Bicolor only
  if (filters.bicolorOnly) {
    const filtersT = t.filters as Record<string, unknown>;
    selected.push({
      type: 'bicolor',
      value: 'true',
      displayLabel: (filtersT?.bicolorOnly as string) || 'Bicolor only',
    });
  }

  // Rarities
  if (filters.rarities && filters.rarities.length > 0) {
    const rarityTranslations = (t as Record<string, unknown>).rarity as Record<string, string> | undefined;
    filters.rarities.forEach(rarity => {
      selected.push({
        type: 'rarity',
        value: rarity,
        displayLabel: `${filterTypes?.rarity || 'Rarity'}: ${rarityTranslations?.[rarity] || rarity}`,
      });
    });
  }

  // Costs
  if (filters.costs && filters.costs.length > 0) {
    filters.costs.forEach(cost => {
      selected.push({
        type: 'cost',
        value: String(cost),
        displayLabel: `${filterTypes?.cost || 'Cost'}: ${cost === 10 ? '10+' : cost}`,
      });
    });
  }

  // Inkwell
  if (filters.inkwell !== undefined) {
    const filtersT = t.filters as Record<string, unknown>;
    selected.push({
      type: 'inkwell',
      value: String(filters.inkwell),
      displayLabel: filters.inkwell
        ? (filtersT?.inkableYes as string) || 'Inkable'
        : (filtersT?.inkableNo as string) || 'Not Inkable',
    });
  }

  // Types
  if (filters.types && filters.types.length > 0) {
    const cardTypeTranslations = (t as Record<string, unknown>).cardType as Record<string, string> | undefined;
    filters.types.forEach(type => {
      selected.push({
        type: 'cardType',
        value: type,
        displayLabel: `${filterTypes?.cardType || 'Type'}: ${cardTypeTranslations?.[type] || type}`,
      });
    });
  }

  // Songs
  if (filters.includeSongs) {
    const cardTypeTranslations = (t as Record<string, unknown>).cardType as Record<string, string> | undefined;
    selected.push({
      type: 'cardType',
      value: 'SONG',
      displayLabel: `${filterTypes?.cardType || 'Type'}: ${cardTypeTranslations?.SONG || 'Song'}`,
    });
  }

  // Format
  if (filters.format) {
    selected.push({
      type: 'format',
      value: filters.format,
      displayLabel: `${filterTypes?.format || 'Format'}: ${filters.format === 'INFINITY' ? 'Infinity' : 'Core'}`,
    });
  }

  // Chapters (setCodes)
  if (filters.setCodes && filters.setCodes.length > 0) {
    filters.setCodes.forEach(setCode => {
      selected.push({
        type: 'chapter',
        value: setCode,
        displayLabel: `${filterTypes?.chapter || 'Chapter'}: ${setCode}`,
      });
    });
  }

  // Stats
  const operatorSymbol = (op: string) => {
    switch (op) {
      case 'min': return '≥';
      case 'max': return '≤';
      default: return '=';
    }
  };

  if (filters.strength) {
    selected.push({
      type: 'strength',
      value: `${filters.strength.operator}:${filters.strength.value}`,
      displayLabel: `${filterTypes?.strength || 'Strength'}: ${operatorSymbol(filters.strength.operator)}${filters.strength.value}`,
    });
  }

  if (filters.willpower) {
    selected.push({
      type: 'willpower',
      value: `${filters.willpower.operator}:${filters.willpower.value}`,
      displayLabel: `${filterTypes?.willpower || 'Willpower'}: ${operatorSymbol(filters.willpower.operator)}${filters.willpower.value}`,
    });
  }

  if (filters.lore) {
    selected.push({
      type: 'lore',
      value: `${filters.lore.operator}:${filters.lore.value}`,
      displayLabel: `${filterTypes?.lore || 'Lore'}: ${operatorSymbol(filters.lore.operator)}${filters.lore.value}`,
    });
  }

  return selected;
}

const FilterPanel = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <div className={`bg-gray-800/50 rounded-lg px-1.5 py-1.5 border border-gray-700 min-h-[54px] flex items-center ${className}`}>
    {children}
  </div>
);

const StatFilter = ({
  icon,
  alt,
  stat,
  onChange: onStatChange,
}: {
  icon: string;
  alt: string;
  stat: { operator: ComparisonOperator; value: number } | undefined;
  onChange: (value: { operator: ComparisonOperator; value: number } | undefined) => void;
}) => {
  const operators: { value: ComparisonOperator; label: string }[] = [
    { value: 'min', label: '≥' },
    { value: 'equal', label: '=' },
    { value: 'max', label: '≤' },
  ];
  const currentOp = stat?.operator || 'equal';

  return (
    <div className="flex gap-1.5 items-center">
      <img src={icon} alt={alt} className="h-6 w-auto" />
      <div className="flex rounded-md overflow-hidden border border-gray-600">
        {operators.map((op) => (
          <button
            key={op.value}
            onClick={() => onStatChange(stat ? { ...stat, operator: op.value } : { operator: op.value, value: 0 })}
            className={`px-2 py-1 text-xs font-bold transition ${
              currentOp === op.value && stat
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700 text-gray-400 hover:bg-gray-600 hover:text-white'
            }`}
          >
            {op.label}
          </button>
        ))}
      </div>
      <input
        type="text"
        value={stat?.value ?? ''}
        onChange={(e) => {
          const value = e.target.value === '' ? '' : parseInt(e.target.value);
          if (e.target.value === '') {
            onStatChange(undefined);
          } else if (!isNaN(value as number)) {
            onStatChange({ operator: currentOp, value: value as number });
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
  );
};

export function CardFiltersComponent({ filters, onChange, autoFocus, openFiltersUpward, displayOptions, showOwnedFilter, defaultFilters, alwaysShowAdvanced, showFilterChips, hideFormat, hideInkwell, hideStats, hideChapters }: CardFiltersProps) {
  const { t, language } = useLanguage();
  // Filtres avancés cachés par défaut (auto-expand si des filtres sont actifs)
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const hasAutoExpanded = useRef(false);
  const [sets, setSets] = useState<Set[]>([]);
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
  }, [filters.query, filters.keyword, filters.subtypes?.join(','), filters.licenses?.join(','), filters.searchMode, // eslint-disable-line react-hooks/exhaustive-deps
    filters.colors?.join(','), filters.bicolorOnly, filters.rarities?.join(','), filters.costs?.join(','),
    filters.inkwell, filters.types?.join(','), filters.includeSongs, filters.format, filters.setCodes?.join(','),
    filters.strength?.operator, filters.strength?.value, filters.willpower?.operator, filters.willpower?.value,
    filters.lore?.operator, filters.lore?.value, t]);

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

  const handleCostToggle = (cost: number) => {
    const costs = filters.costs || [];
    const newCosts = costs.includes(cost)
      ? costs.filter((c) => c !== cost)
      : [...costs, cost];
    onChange({ ...filters, costs: newCosts.length > 0 ? newCosts : undefined });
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
    const colors: string[] = [];
    let bicolorOnly = false;
    const rarities: string[] = [];
    const costs: number[] = [];
    let inkwell: boolean | undefined;
    const types: string[] = [];
    let includeSongs = false;
    let format: string | undefined;
    const setCodes: string[] = [];
    let strength: { operator: ComparisonOperator; value: number } | undefined;
    let willpower: { operator: ComparisonOperator; value: number } | undefined;
    let lore: { operator: ComparisonOperator; value: number } | undefined;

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
        case 'color':
          colors.push(filter.value);
          break;
        case 'bicolor':
          bicolorOnly = true;
          break;
        case 'rarity':
          rarities.push(filter.value);
          break;
        case 'cost':
          costs.push(Number(filter.value));
          break;
        case 'inkwell':
          inkwell = filter.value === 'true';
          break;
        case 'cardType':
          if (filter.value === 'SONG') includeSongs = true;
          else types.push(filter.value);
          break;
        case 'format':
          format = filter.value;
          break;
        case 'chapter':
          setCodes.push(filter.value);
          break;
        case 'strength': {
          const [op, val] = filter.value.split(':');
          strength = { operator: op as ComparisonOperator, value: Number(val) };
          break;
        }
        case 'willpower': {
          const [op, val] = filter.value.split(':');
          willpower = { operator: op as ComparisonOperator, value: Number(val) };
          break;
        }
        case 'lore': {
          const [op, val] = filter.value.split(':');
          lore = { operator: op as ComparisonOperator, value: Number(val) };
          break;
        }
      }
    });

    // Determine search mode based on filter types
    const hasNames = names.length > 0;
    const hasTextQueries = textQueries.length > 0;
    let searchMode: 'name' | 'full' | undefined;
    if (hasNames && !hasTextQueries) {
      searchMode = 'name';
    } else if (hasTextQueries) {
      searchMode = 'full';
    }

    // Update filters object
    // When showFilterChips is false, advanced filters are not represented as chips,
    // so preserve existing advanced filter values instead of resetting them
    const updatedFilters: CardFilters = {
      ...filters,
      query: textQueries.length > 0 ? textQueries.join(' ') : names.length > 0 ? names.map(n => n.includes(' ') ? `"${n}"` : n).join(' ') : undefined,
      keyword: abilities.length > 0 ? abilities.join(' ') : undefined,
      subtypes: subtypes.length > 0 ? subtypes : undefined,
      licenses: licenses.length > 0 ? licenses : undefined,
      searchMode,
    };

    if (showFilterChips) {
      updatedFilters.colors = colors.length > 0 ? colors : undefined;
      updatedFilters.bicolorOnly = bicolorOnly || undefined;
      updatedFilters.rarities = rarities.length > 0 ? rarities as CardRarity[] : undefined;
      updatedFilters.costs = costs.length > 0 ? costs : undefined;
      updatedFilters.inkwell = inkwell;
      updatedFilters.types = types.length > 0 ? types as CardType[] : undefined;
      updatedFilters.includeSongs = includeSongs || undefined;
      updatedFilters.format = format as DeckFormat | undefined;
      updatedFilters.setCodes = setCodes.length > 0 ? setCodes : undefined;
      updatedFilters.strength = strength;
      updatedFilters.willpower = willpower;
      updatedFilters.lore = lore;
    } else {
      // Merge autocomplete-selected values with defaults (chips only show non-default values)
      const defaultColors = defaultFilters?.colors || [];
      const mergedColors = [...new Set([...defaultColors, ...colors])];
      updatedFilters.colors = mergedColors.length > 0 ? mergedColors : undefined;

      const defaultRarities = defaultFilters?.rarities || [];
      const mergedRarities = [...new Set([...defaultRarities, ...rarities])];
      updatedFilters.rarities = mergedRarities.length > 0 ? mergedRarities as CardRarity[] : undefined;

      updatedFilters.inkwell = inkwell;

      const defaultCosts = defaultFilters?.costs || [];
      const mergedCosts = [...new Set([...defaultCosts, ...costs])];
      updatedFilters.costs = mergedCosts.length > 0 ? mergedCosts : undefined;

      updatedFilters.types = types.length > 0 ? types as CardType[] : undefined;
      updatedFilters.includeSongs = includeSongs || undefined;

      const defaultSetCodes = defaultFilters?.setCodes || [];
      const mergedSetCodes = [...new Set([...defaultSetCodes, ...setCodes])];
      updatedFilters.setCodes = mergedSetCodes.length > 0 ? mergedSetCodes : undefined;
    }

    onChange(updatedFilters);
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

  // Compter le nombre de filtres avancés actifs qui diffèrent des valeurs par défaut
  const countAdvancedFilters = () => {
    let count = 0;

    if (isFilterDifferentFromDefault('colors', filters.colors)) count++;
    if (filters.bicolorOnly) count++;
    if (isFilterDifferentFromDefault('rarities', filters.rarities)) count++;
    if (filters.costs && filters.costs.length > 0) count++;
    if (filters.inkwell !== undefined) count++;
    if (filters.types && filters.types.length > 0) count++;
    if (filters.includeSongs) count++;
    if (isFilterDifferentFromDefault('format', filters.format)) count++;
    if (isFilterDifferentFromDefault('setCodes', filters.setCodes)) count++;
    if (filters.strength) count++;
    if (filters.willpower) count++;
    if (filters.lore) count++;

    return count;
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

  // Auto-expand advanced filters when at least one is active (only once)
  useEffect(() => {
    if (!hasAutoExpanded.current && advancedFiltersCount > 0) {
      setShowAdvancedFilters(true);
      hasAutoExpanded.current = true;
    }
  }, [advancedFiltersCount]);

  // Type dropdown helpers
  const getTypeFilterValue = (): string[] => {
    const values: string[] = [];
    if (filters.types) values.push(...filters.types);
    if (filters.includeSongs) values.push('SONG');
    return values;
  };

  const handleTypeDropdownChange = (value: string | string[]) => {
    const selected = Array.isArray(value) ? value : [value];
    const types = selected.filter((v) => v !== 'SONG') as CardType[];
    const includeSongs = selected.includes('SONG');
    onChange({
      ...filters,
      types: types.length > 0 ? types : undefined,
      includeSongs: includeSongs || undefined,
    });
  };

  // Chapter dropdown helpers
  const handleChapterDropdownChange = (value: string | string[]) => {
    const selected = Array.isArray(value) ? value : [value];
    onChange({ ...filters, setCodes: selected.length > 0 ? selected : undefined });
  };

  // Contenu des filtres avancés
  const advancedFiltersContent = (alwaysShowAdvanced || showAdvancedFilters) && (
    <div className="flex flex-wrap gap-2 items-center">

      {/* Couleurs */}
      <FilterPanel>
        <div className="flex flex-wrap gap-0.5 items-center">
          {LORCANA_COLORS.map((color) => (
            <button
              key={color}
              onClick={() => handleColorToggle(color)}
              className={`p-0.5 rounded transition ${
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
            className={`ml-1 px-3 py-2 rounded text-xs font-medium transition ${
              filters.bicolorOnly
                ? 'bg-gradient-to-r from-amber-500 to-purple-500 text-white ring-2 ring-amber-400'
                : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
            title={t.filters.bicolorOnly}
          >
            {t.filters.bicolorOnly}
          </button>
        </div>
      </FilterPanel>

      {/* Raretés */}
      <FilterPanel>
        <div className="flex flex-wrap gap-0.5 items-center">
          {['COMMON', 'UNCOMMON', 'RARE', 'SUPER_RARE', 'LEGENDARY', 'EPIC', 'ENCHANTED', 'ICONIC', 'SPECIAL'].map((rarity) => (
            <button
              key={rarity}
              onClick={() => handleRarityToggle(rarity as CardRarity)}
              className={`p-1 rounded transition ${
                (filters.rarities || []).includes(rarity as CardRarity)
                  ? 'ring-2 ring-purple-400'
                  : 'hover:bg-gray-700'
              }`}
            >
              <RarityIcon rarity={rarity} size="md" />
            </button>
          ))}
        </div>
      </FilterPanel>

      {/* Coût d'encre */}
      <FilterPanel>
        <div className="flex flex-wrap gap-0.5">
          {[...Array(10)].map((_, i) => {
            const cost = i + 1;
            return (
              <button
                key={cost}
                onClick={() => handleCostToggle(cost)}
                className={`p-0.5 rounded transition relative ${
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
      </FilterPanel>

      {/* Encrable */}
      {!hideInkwell && (
        <FilterPanel>
          <div className="flex gap-0.5">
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
        </FilterPanel>
      )}

      {/* Types — dropdown multi-select */}
      <FilterDropdown
        label={t.filters.types}
        options={(['CHARACTER', 'ACTION', 'ITEM', 'LOCATION', 'SONG'] as const).map((type) => ({
          value: type,
          label: t.cardType[type as keyof typeof t.cardType],
        }))}
        value={getTypeFilterValue()}
        onChange={handleTypeDropdownChange}
        multiple
        placeholder={t.filters.types}
        buttonClassName="min-h-[54px]"
      />

      {/* Format — segmented control */}
      {!hideFormat && (
        <div className="flex rounded-lg overflow-hidden border border-gray-600 min-h-[54px]">
          <button
            onClick={() => onChange({ ...filters, format: filters.format === DeckFormat.INFINITY ? undefined : DeckFormat.INFINITY })}
            className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium transition ${
              filters.format === DeckFormat.INFINITY
                ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white'
                : 'bg-gray-700 text-gray-400 hover:bg-gray-600 hover:text-white'
            }`}
          >
            {filters.format === DeckFormat.INFINITY && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
            Infinity
          </button>
          <button
            onClick={() => onChange({ ...filters, format: filters.format === DeckFormat.CORE ? undefined : DeckFormat.CORE })}
            className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium transition ${
              filters.format === DeckFormat.CORE
                ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white'
                : 'bg-gray-700 text-gray-400 hover:bg-gray-600 hover:text-white'
            }`}
          >
            {filters.format === DeckFormat.CORE && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
            Core
          </button>
        </div>
      )}

      {/* Chapitres — dropdown multi-select */}
      {!hideChapters && (
        <FilterDropdown
          label={t.filters.chapters}
          options={[...sets]
            .reverse()
            .filter((s) => s.cardCount > 0)
            .map((s) => ({ value: s.setCode, label: `${s.name} (${s.setCode})` }))}
          value={filters.setCodes || []}
          onChange={handleChapterDropdownChange}
          multiple
          placeholder={t.filters.chapters}
          buttonClassName="min-h-[54px]"
        />
      )}

      {/* Stats (Strength / Willpower / Lore) */}
      {!hideStats && (
        <FilterPanel className="flex flex-wrap gap-x-4 gap-y-2 items-center">
          <StatFilter
            icon={strengthIcon}
            alt={t.filters.strength}
            stat={filters.strength}
            onChange={(value) => onChange({ ...filters, strength: value })}
          />
          <StatFilter
            icon={willpowerIcon}
            alt={t.filters.willpower}
            stat={filters.willpower}
            onChange={(value) => onChange({ ...filters, willpower: value })}
          />
          <StatFilter
            icon={loreIcon}
            alt={t.filters.lore}
            stat={filters.lore}
            onChange={(value) => onChange({ ...filters, lore: value })}
          />
        </FilterPanel>
      )}

    </div>
  );

  // Contenu de la barre de recherche principale
  const searchBarContent = (
    <div className="flex gap-2 items-center">
      {/* Barre de recherche */}
      <div className="flex-1 min-w-0">
        <CardSearchAutocomplete
          selectedFilters={showFilterChips ? selectedFilters : selectedFilters.filter(f => {
            if (['name', 'text', 'ability', 'subtype', 'license'].includes(f.type)) return true;
            if (f.type === 'color') return !defaultFilters?.colors?.includes(f.value);
            if (f.type === 'rarity') return !defaultFilters?.rarities?.includes(f.value as CardRarity);
            if (f.type === 'inkwell') return true;
            if (f.type === 'cost') return !defaultFilters?.costs?.includes(Number(f.value));
            if (f.type === 'cardType') return true;
            if (f.type === 'chapter') return !defaultFilters?.setCodes?.includes(f.value);
            return false;
          })}
          onFiltersChange={handleFiltersChange}
          language={language}
          placeholder={t.filters.search.placeholder}
          autoFocus={autoFocus}
          openUpward={openFiltersUpward}
        />
      </div>

      {/* Boutons */}
      <div className="flex gap-2 flex-shrink-0">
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

        {/* Bouton Filtres avancés - Icône + badge (caché si toujours affiché) */}
        {!alwaysShowAdvanced && (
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
        )}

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
            hiddenSortOptions={displayOptions.hiddenSortOptions}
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
    </div>
  );
}

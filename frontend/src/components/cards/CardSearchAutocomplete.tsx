import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { X, FileText, Zap, Tag, Film, Book, Hexagon } from 'lucide-react';
import { setService, type Set } from '../../services/setService';
import { useCardAutocomplete } from '../../hooks/useCardAutocomplete';
import { useLanguage } from '../../i18n/LanguageContext';
import { RarityIcon } from './RarityIcon';
import { ColorIcon } from './ColorIcon';
import { InkCost } from './InkCost';
import inkwellIcon from '@/assets/icons/inkwell.svg';
import inkCostIcon from '@/assets/icons/inkcost.svg';

export type FilterType = 'name' | 'ability' | 'subtype' | 'license' | 'text' | 'color' | 'bicolor' | 'rarity' | 'cost' | 'inkwell' | 'cardType' | 'format' | 'chapter' | 'strength' | 'willpower' | 'lore';

export interface SelectedFilter {
  type: FilterType;
  value: string;
  displayLabel: string;
}

// When free text is submitted (Enter without an arrow-selected suggestion, or blur
// auto-submit), prefer an exact match against the currently loaded suggestions
// (e.g. a full license or card name) over a generic text search, which wouldn't
// match anything since e.g. license names aren't part of the card text.
function findExactSuggestionMatch(
  value: string,
  suggestions: Array<{ type: FilterType; value: string }>
): { type: FilterType; value: string } | undefined {
  const normalized = value.trim().toLowerCase();
  if (!normalized) return undefined;
  return suggestions.find(s => s.value.toLowerCase() === normalized);
}

interface CardSearchAutocompleteProps {
  selectedFilters: SelectedFilter[];
  onFiltersChange: (filters: SelectedFilter[]) => void;
  language: string;
  placeholder?: string;
  autoFocus?: boolean;
  openUpward?: boolean;
  autoSubmitOnBlur?: boolean;
}

export function CardSearchAutocomplete({
  selectedFilters,
  onFiltersChange,
  language,
  placeholder,
  autoFocus,
  openUpward,
  autoSubmitOnBlur,
}: CardSearchAutocompleteProps) {
  const { t } = useLanguage();
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [inputValue, setInputValue] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const blurTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [sets, setSets] = useState<Set[]>([]);

  // Load sets on mount
  useEffect(() => {
    const fetchSets = async () => {
      try {
        const allSets = await setService.getAllSets(language);
        setSets(allSets.filter(s => s.cardCount > 0));
      } catch (error) {
        console.error('Error loading sets:', error);
      }
    };
    fetchSets();
  }, [language]);

  // Refs to access latest values in blur timeout callback
  const latestInputValueRef = useRef(inputValue);
  latestInputValueRef.current = inputValue;
  const latestSelectedFiltersRef = useRef(selectedFilters);
  latestSelectedFiltersRef.current = selectedFilters;
  const latestOnFiltersChangeRef = useRef(onFiltersChange);
  latestOnFiltersChangeRef.current = onFiltersChange;

  const { data: suggestions, isLoading } = useCardAutocomplete(debouncedQuery, language);

  // Debounce input
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      setDebouncedQuery(inputValue);
    }, 300);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [inputValue]);

  // Local matching: colors
  const matchedColors = useMemo(() => {
    if (inputValue.length < 1) return [];
    const query = inputValue.toLowerCase();
    return Object.entries(t.color)
      .filter(([key, label]) =>
        label.toLowerCase().startsWith(query) &&
        !selectedFilters.some(f => f.type === 'color' && f.value === key)
      )
      .map(([key, label]) => ({ key, label }));
  }, [inputValue, t.color, selectedFilters]);

  // Local matching: rarities
  const matchedRarities = useMemo(() => {
    if (inputValue.length < 1) return [];
    const query = inputValue.toLowerCase();
    return Object.entries(t.rarity)
      .filter(([key, label]) =>
        label.toLowerCase().startsWith(query) &&
        !selectedFilters.some(f => f.type === 'rarity' && f.value === key)
      )
      .map(([key, label]) => ({ key, label }));
  }, [inputValue, t.rarity, selectedFilters]);

  // Local matching: inkwell
  const matchedInkwell = useMemo(() => {
    if (inputValue.length < 1) return [];
    const query = inputValue.toLowerCase();
    const hasInkwellFilter = selectedFilters.some(f => f.type === 'inkwell');
    if (hasInkwellFilter) return [];
    const results: Array<{ key: string; label: string }> = [];
    if (t.filters.inkableYes.toLowerCase().startsWith(query)) {
      results.push({ key: 'true', label: t.filters.inkableYes });
    }
    if (t.filters.inkableNo.toLowerCase().startsWith(query)) {
      results.push({ key: 'false', label: t.filters.inkableNo });
    }
    return results;
  }, [inputValue, t.filters.inkableYes, t.filters.inkableNo, selectedFilters]);

  // Local matching: ink cost
  const matchedCosts = useMemo(() => {
    if (inputValue.length < 1) return [];
    const num = parseInt(inputValue, 10);
    if (isNaN(num) || num < 1 || num > 10) return [];
    if (selectedFilters.some(f => f.type === 'cost' && f.value === String(num))) return [];
    return [{ key: String(num), label: num === 10 ? '10+' : String(num) }];
  }, [inputValue, selectedFilters]);

  // Local matching: card types
  const matchedCardTypes = useMemo(() => {
    if (inputValue.length < 1) return [];
    const query = inputValue.toLowerCase();
    return Object.entries(t.cardType)
      .filter(([key, label]) =>
        label.toLowerCase().startsWith(query) &&
        !selectedFilters.some(f => f.type === 'cardType' && f.value === key)
      )
      .map(([key, label]) => ({ key, label }));
  }, [inputValue, t.cardType, selectedFilters]);

  // Local matching: chapters
  const matchedChapters = useMemo(() => {
    if (inputValue.length < 1) return [];
    const query = inputValue.toLowerCase();
    return sets
      .filter(set =>
        (set.name.toLowerCase().startsWith(query) || set.setCode === inputValue) &&
        !selectedFilters.some(f => f.type === 'chapter' && f.value === set.setCode)
      )
      .map(set => ({ key: set.setCode, label: set.name }));
  }, [inputValue, sets, selectedFilters]);

  const hasLocalMatches = matchedColors.length > 0 || matchedRarities.length > 0 || matchedInkwell.length > 0 || matchedCosts.length > 0 || matchedCardTypes.length > 0 || matchedChapters.length > 0;

  // Show suggestions when we have results
  useEffect(() => {
    if (hasLocalMatches) {
      setIsOpen(true);
      setHighlightedIndex(-1);
    } else if (suggestions && (suggestions.cards.length > 0 || suggestions.abilities.length > 0 || suggestions.subtypes.length > 0 || suggestions.licenses.length > 0)) {
      setIsOpen(true);
      setHighlightedIndex(-1);
    } else if (debouncedQuery.length >= 2 || (inputValue.length >= 1 && !hasLocalMatches)) {
      setIsOpen(false);
    }
  }, [suggestions, debouncedQuery, hasLocalMatches, inputValue]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Auto focus input when autoFocus prop is true
  useEffect(() => {
    if (autoFocus && inputRef.current) {
      // Small delay to ensure the panel is fully rendered
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [autoFocus]);

  // Build flat list of suggestions for keyboard navigation (excluding already selected filters)
  const flatSuggestions = useCallback(() => {
    const items: Array<{ type: FilterType; value: string }> = [];

    // Local matches first
    matchedColors.forEach(({ key }) => items.push({ type: 'color', value: key }));
    matchedRarities.forEach(({ key }) => items.push({ type: 'rarity', value: key }));
    matchedInkwell.forEach(({ key }) => items.push({ type: 'inkwell', value: key }));
    matchedCosts.forEach(({ key }) => items.push({ type: 'cost', value: key }));
    matchedCardTypes.forEach(({ key }) => items.push({ type: 'cardType', value: key }));
    matchedChapters.forEach(({ key }) => items.push({ type: 'chapter', value: key }));

    if (!suggestions) return items;

    // Filter out cards that are already selected
    suggestions.cards.forEach(card => {
      const isSelected = selectedFilters.some(f => f.type === 'name' && f.value === card);
      if (!isSelected) {
        items.push({ type: 'name', value: card });
      }
    });

    // Filter out abilities that are already selected
    suggestions.abilities.forEach(ability => {
      const isSelected = selectedFilters.some(f => f.type === 'ability' && f.value === ability);
      if (!isSelected) {
        items.push({ type: 'ability', value: ability });
      }
    });

    // Filter out subtypes that are already selected
    suggestions.subtypes.forEach(subtype => {
      const isSelected = selectedFilters.some(f => f.type === 'subtype' && f.value === subtype);
      if (!isSelected) {
        items.push({ type: 'subtype', value: subtype });
      }
    });

    // Filter out licenses that are already selected
    suggestions.licenses.forEach(license => {
      const isSelected = selectedFilters.some(f => f.type === 'license' && f.value === license);
      if (!isSelected) {
        items.push({ type: 'license', value: license });
      }
    });

    return items;
  }, [suggestions, selectedFilters, matchedColors, matchedRarities, matchedInkwell, matchedCosts, matchedCardTypes, matchedChapters]);

  const allSuggestions = flatSuggestions();
  const latestAllSuggestionsRef = useRef(allSuggestions);
  latestAllSuggestionsRef.current = allSuggestions;

  // Add filter
  const addFilter = useCallback((type: FilterType, value: string) => {
    // Cancel pending blur auto-submit
    if (blurTimeoutRef.current) {
      clearTimeout(blurTimeoutRef.current);
      blurTimeoutRef.current = null;
    }

    const filterTypeLabel = t.filters.filterTypes[type];
    let translatedValue = value;
    if (type === 'color') {
      translatedValue = t.color[value as keyof typeof t.color] || value;
    } else if (type === 'rarity') {
      translatedValue = t.rarity[value as keyof typeof t.rarity] || value;
    } else if (type === 'cardType') {
      translatedValue = t.cardType[value as keyof typeof t.cardType] || value;
    } else if (type === 'chapter') {
      const matchedSet = sets.find(s => s.setCode === value);
      translatedValue = matchedSet?.name || value;
    }
    const displayLabel = `${filterTypeLabel}: ${translatedValue}`;

    const newFilter: SelectedFilter = { type, value, displayLabel };

    // Check if filter already exists
    const exists = selectedFilters.some(f => f.type === type && f.value === value);
    if (!exists) {
      onFiltersChange([...selectedFilters, newFilter]);
    }

    setInputValue('');
    setDebouncedQuery('');
    setIsOpen(false);
    inputRef.current?.focus();
  }, [selectedFilters, onFiltersChange, t, sets]);

  // Remove filter
  const removeFilter = useCallback((index: number) => {
    const newFilters = [...selectedFilters];
    newFilters.splice(index, 1);
    onFiltersChange(newFilters);
    inputRef.current?.focus();
  }, [selectedFilters, onFiltersChange]);

  // Remove every selected value of a given type at once (grouped chip's single "x")
  const removeFiltersByType = useCallback((type: FilterType) => {
    onFiltersChange(selectedFilters.filter(f => f.type !== type));
    inputRef.current?.focus();
  }, [selectedFilters, onFiltersChange]);

  // Submit pending input text as a filter (exact suggestion match if there is one,
  // otherwise a free text filter)
  const submitPendingText = useCallback(() => {
    const val = latestInputValueRef.current.trim();
    if (val && val.length >= 2) {
      const exactMatch = findExactSuggestionMatch(val, latestAllSuggestionsRef.current);
      const type = exactMatch?.type ?? 'text';
      const matchedValue = exactMatch?.value ?? val;
      const filterTypeLabel = t.filters.filterTypes[type];
      const displayLabel = `${filterTypeLabel}: ${matchedValue}`;
      const newFilter: SelectedFilter = { type, value: matchedValue, displayLabel };
      const exists = latestSelectedFiltersRef.current.some(f => f.type === type && f.value === matchedValue);
      if (!exists) {
        latestOnFiltersChangeRef.current([...latestSelectedFiltersRef.current, newFilter]);
      }
      latestInputValueRef.current = '';
    }
  }, [t]);

  // Auto-submit text on blur (for mobile: when BottomSheet closes or user taps elsewhere)
  const handleBlur = useCallback(() => {
    if (!autoSubmitOnBlur) return;

    blurTimeoutRef.current = setTimeout(() => {
      submitPendingText();
      blurTimeoutRef.current = null;
    }, 150);
  }, [autoSubmitOnBlur, submitPendingText]);

  // On unmount: cancel pending blur timeout and auto-submit if needed
  const autoSubmitOnBlurRef = useRef(autoSubmitOnBlur);
  autoSubmitOnBlurRef.current = autoSubmitOnBlur;

  useEffect(() => {
    return () => {
      if (blurTimeoutRef.current) {
        clearTimeout(blurTimeoutRef.current);
        blurTimeoutRef.current = null;
      }
      if (!autoSubmitOnBlurRef.current) return;
      // Submit any pending text (ref was already cleared if blur handler ran)
      const val = latestInputValueRef.current.trim();
      if (val && val.length >= 2) {
        const exactMatch = findExactSuggestionMatch(val, latestAllSuggestionsRef.current);
        const type = exactMatch?.type ?? 'text';
        const matchedValue = exactMatch?.value ?? val;
        const newFilter: SelectedFilter = { type, value: matchedValue, displayLabel: `${type === 'text' ? 'Text' : type}: ${matchedValue}` };
        const exists = latestSelectedFiltersRef.current.some(f => f.type === type && f.value === matchedValue);
        if (!exists) {
          latestOnFiltersChangeRef.current([...latestSelectedFiltersRef.current, newFilter]);
        }
      }
    };
  }, []);

  // Get chip styles based on filter type
  const getChipStyles = (type: FilterType) => {
    switch (type) {
      case 'name':
        return {
          bg: 'bg-blue-600/60',
          border: 'border-blue-500/30',
          text: 'text-blue-300',
          hoverText: 'hover:text-blue-200',
        };
      case 'ability':
        return {
          bg: 'bg-purple-600/60',
          border: 'border-purple-500/30',
          text: 'text-purple-300',
          hoverText: 'hover:text-purple-200',
        };
      case 'subtype':
        return {
          bg: 'bg-green-600/60',
          border: 'border-green-500/30',
          text: 'text-green-300',
          hoverText: 'hover:text-green-200',
        };
      case 'license':
        return {
          bg: 'bg-cyan-600/60',
          border: 'border-cyan-500/30',
          text: 'text-cyan-300',
          hoverText: 'hover:text-cyan-200',
        };
      case 'text':
        return {
          bg: 'bg-amber-600/60',
          border: 'border-amber-500/30',
          text: 'text-amber-300',
          hoverText: 'hover:text-amber-200',
        };
      case 'color':
        return {
          bg: 'bg-orange-600/60',
          border: 'border-orange-500/30',
          text: 'text-orange-300',
          hoverText: 'hover:text-orange-200',
        };
      case 'bicolor':
        return {
          bg: 'bg-rose-600/60',
          border: 'border-rose-500/30',
          text: 'text-rose-300',
          hoverText: 'hover:text-rose-200',
        };
      case 'rarity':
        return {
          bg: 'bg-fuchsia-600/60',
          border: 'border-fuchsia-500/30',
          text: 'text-fuchsia-300',
          hoverText: 'hover:text-fuchsia-200',
        };
      case 'cost':
        return {
          bg: 'bg-indigo-600/60',
          border: 'border-indigo-500/30',
          text: 'text-indigo-300',
          hoverText: 'hover:text-indigo-200',
        };
      case 'inkwell':
        return {
          bg: 'bg-teal-600/60',
          border: 'border-teal-500/30',
          text: 'text-teal-300',
          hoverText: 'hover:text-teal-200',
        };
      case 'cardType':
        return {
          bg: 'bg-yellow-600/60',
          border: 'border-yellow-500/30',
          text: 'text-yellow-300',
          hoverText: 'hover:text-yellow-200',
        };
      case 'format':
        return {
          bg: 'bg-violet-600/60',
          border: 'border-violet-500/30',
          text: 'text-violet-300',
          hoverText: 'hover:text-violet-200',
        };
      case 'chapter':
        return {
          bg: 'bg-sky-600/60',
          border: 'border-sky-500/30',
          text: 'text-sky-300',
          hoverText: 'hover:text-sky-200',
        };
      case 'strength':
        return {
          bg: 'bg-red-600/60',
          border: 'border-red-500/30',
          text: 'text-red-300',
          hoverText: 'hover:text-red-200',
        };
      case 'willpower':
        return {
          bg: 'bg-lime-600/60',
          border: 'border-lime-500/30',
          text: 'text-lime-300',
          hoverText: 'hover:text-lime-200',
        };
      case 'lore':
        return {
          bg: 'bg-emerald-600/60',
          border: 'border-emerald-500/30',
          text: 'text-emerald-300',
          hoverText: 'hover:text-emerald-200',
        };
      default:
        return {
          bg: 'bg-gray-600/60',
          border: 'border-gray-500/30',
          text: 'text-gray-300',
          hoverText: 'hover:text-gray-200',
        };
    }
  };

  // Filter types that also exist as button/checkbox pickers in the filter panel.
  // Free-text-derived types (name/text/ability/subtype/license) are excluded on purpose:
  // there's no button to re-click for them, so they stay one chip per value.
  const GROUPABLE_TYPES: FilterType[] = ['color', 'rarity', 'cost', 'cardType', 'chapter'];
  const MAX_GROUP_ICONS = 5; // color maxes at 6 values, rarity at 9, cost at 10

  type ChipItem =
    | { kind: 'single'; filter: SelectedFilter; index: number }
    | { kind: 'group'; type: FilterType; items: Array<{ filter: SelectedFilter; index: number }> };

  // Merge same-type multi-value filters (2+) into a single chip so many selections
  // (e.g. 6 rarities) don't wrap into an unreadable multi-line block on small screens.
  function groupSelectedFilters(filters: SelectedFilter[]): ChipItem[] {
    const result: ChipItem[] = [];
    const handledTypes = new Set<FilterType>();

    filters.forEach((filter, index) => {
      if (GROUPABLE_TYPES.includes(filter.type)) {
        if (handledTypes.has(filter.type)) return;
        const sameType = filters
          .map((f, i) => ({ filter: f, index: i }))
          .filter(({ filter: f }) => f.type === filter.type);
        if (sameType.length >= 2) {
          handledTypes.add(filter.type);
          result.push({ kind: 'group', type: filter.type, items: sameType });
          return;
        }
      }
      result.push({ kind: 'single', filter, index });
    });

    return result;
  }

  // Handle keyboard navigation
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      setHighlightedIndex(-1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (isOpen && allSuggestions.length > 0) {
        setHighlightedIndex(prev => (prev < allSuggestions.length - 1 ? prev + 1 : 0));
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (isOpen && allSuggestions.length > 0) {
        setHighlightedIndex(prev => (prev > 0 ? prev - 1 : allSuggestions.length - 1));
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();

      if (isOpen && highlightedIndex >= 0 && highlightedIndex < allSuggestions.length) {
        // Select highlighted suggestion
        const selected = allSuggestions[highlightedIndex];
        addFilter(selected.type, selected.value);
      } else if (inputValue.trim() && inputValue.length >= 2) {
        // No suggestion explicitly highlighted (user pressed Enter directly instead of
        // arrowing down): fall back to an exact suggestion match if there is one.
        const exactMatch = findExactSuggestionMatch(inputValue, allSuggestions);

        if (exactMatch) {
          addFilter(exactMatch.type, exactMatch.value);
        } else {
          // Create free text filter
          const filterTypeLabel = t.filters.filterTypes.text;
          const displayLabel = `${filterTypeLabel}: ${inputValue}`;
          const newFilter: SelectedFilter = { type: 'text', value: inputValue, displayLabel };
          onFiltersChange([...selectedFilters, newFilter]);
          setInputValue('');
          setDebouncedQuery('');
          setIsOpen(false);
        }
      }
    } else if (e.key === 'Backspace' && inputValue === '' && selectedFilters.length > 0) {
      // Remove last chip on backspace when input is empty
      removeFilter(selectedFilters.length - 1);
    }
  }, [isOpen, highlightedIndex, allSuggestions, inputValue, selectedFilters, addFilter, removeFilter, onFiltersChange, t]);

  // Filter suggestions to exclude already selected items
  const filteredCards = suggestions?.cards.filter(
    card => !selectedFilters.some(f => f.type === 'name' && f.value === card)
  ) || [];

  const filteredAbilities = suggestions?.abilities.filter(
    ability => !selectedFilters.some(f => f.type === 'ability' && f.value === ability)
  ) || [];

  const filteredSubtypes = suggestions?.subtypes.filter(
    subtype => !selectedFilters.some(f => f.type === 'subtype' && f.value === subtype)
  ) || [];

  const filteredLicenses = suggestions?.licenses.filter(
    license => !selectedFilters.some(f => f.type === 'license' && f.value === license)
  ) || [];

  const renderChip = (filter: SelectedFilter, index: number) => {
    const styles = getChipStyles(filter.type);
    return (
      <button
        type="button"
        key={`${filter.type}-${filter.value}-${index}`}
        onClick={() => removeFilter(index)}
        className={`inline-flex items-center px-2 text-sm h-[30px] ${styles.bg} border ${styles.border} rounded-md cursor-pointer hover:opacity-80 transition-opacity`}
      >
        {filter.type === 'rarity' ? (
          <RarityIcon rarity={filter.value} size="sm" className="!w-5 !h-5" />
        ) : filter.type === 'color' ? (
          <ColorIcon color={filter.value} size="sm" className="!w-5 !h-5" />
        ) : filter.type === 'inkwell' ? (
          <img src={filter.value === 'true' ? inkwellIcon : inkCostIcon} alt={filter.displayLabel} title={filter.displayLabel} className="w-5 h-5" />
        ) : filter.type === 'cost' ? (
          <InkCost cost={Number(filter.value)} size="sm" className="!w-6 !h-6" />
        ) : (
          <span className={styles.text}>{filter.displayLabel}</span>
        )}
        <X size={14} className={`ml-1.5 ${styles.text}`} />
      </button>
    );
  };

  const renderGroupedChip = (type: FilterType, items: Array<{ filter: SelectedFilter; index: number }>) => {
    const styles = getChipStyles(type);
    const isIconType = type === 'color' || type === 'rarity' || type === 'cost';

    return (
      <button
        type="button"
        key={`group-${type}`}
        onClick={() => removeFiltersByType(type)}
        className={`inline-flex items-center gap-1 px-2 text-sm h-[30px] ${styles.bg} border ${styles.border} rounded-md cursor-pointer hover:opacity-80 transition-opacity`}
      >
        {isIconType ? (
          <>
            {items.slice(0, MAX_GROUP_ICONS).map(({ filter }) => (
              filter.type === 'rarity' ? (
                <RarityIcon key={filter.value} rarity={filter.value} size="sm" className="!w-5 !h-5" />
              ) : filter.type === 'color' ? (
                <ColorIcon key={filter.value} color={filter.value} size="sm" className="!w-5 !h-5" />
              ) : (
                <InkCost key={filter.value} cost={Number(filter.value)} size="sm" className="!w-6 !h-6" />
              )
            ))}
            {items.length > MAX_GROUP_ICONS && (
              <span className={`text-xs font-medium ${styles.text}`}>+{items.length - MAX_GROUP_ICONS}</span>
            )}
          </>
        ) : (
          <span className={styles.text}>{t.filters.filterTypes[type]} ({items.length})</span>
        )}
        <X size={14} className={`ml-0.5 ${styles.text}`} />
      </button>
    );
  };

  const chipItems = useMemo(() => groupSelectedFilters(selectedFilters), [selectedFilters]);

  const renderChipItems = () =>
    chipItems.map(item =>
      item.kind === 'group' ? renderGroupedChip(item.type, item.items) : renderChip(item.filter, item.index)
    );

  return (
    <div className="relative">
      {/* Floating chips above bottom bar (mobile mode) */}
      {openUpward && selectedFilters.length > 0 && (
        <div className="fixed left-0 right-0 z-40 flex flex-wrap gap-1 px-3 py-2" style={{ bottom: 'calc(3.5rem + env(safe-area-inset-bottom, 0px))' }}>
          {renderChipItems()}
        </div>
      )}

      {/* Input container with chips */}
      <div className="flex flex-wrap items-center gap-1 px-2 py-1 min-h-[42px] bg-gray-800 border border-gray-700 rounded-lg focus-within:border-purple-500 focus-within:ring-1 focus-within:ring-purple-500">
        {/* Selected filters as chips (inline for desktop) */}
        {!openUpward && renderChipItems()}

        {/* Input field */}
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          enterKeyHint="search"
          placeholder={selectedFilters.length === 0 ? (placeholder || t.filters.search.placeholder) : ''}
          className="flex-1 min-w-[80px] bg-transparent border-none outline-none text-gray-100 placeholder-gray-500"
        />
      </div>

      {/* Exact phrase hint */}
      {inputValue.trim().split(/\s+/).length >= 2 && !inputValue.includes('"') && (
        <div className="mt-1 text-xs text-gray-500">
          {t.filters.search.phraseHint}
        </div>
      )}

      {/* Dropdown suggestions */}
      {isOpen && (hasLocalMatches || suggestions) && (
        <div
          ref={dropdownRef}
          className={`absolute z-50 w-full bg-gray-800 border border-gray-700 rounded-lg shadow-lg max-h-96 overflow-y-auto ${
            openUpward ? 'bottom-full mb-1' : 'mt-1'
          }`}
        >
          {/* Loading state */}
          {isLoading && !hasLocalMatches && (
            <div className="px-3 py-4 text-center text-gray-400 text-sm">
              {t.filters.search.loading}
            </div>
          )}

          {/* No results */}
          {!isLoading && !hasLocalMatches && filteredCards.length === 0 && filteredAbilities.length === 0 && filteredSubtypes.length === 0 && filteredLicenses.length === 0 && (
            <div className="px-3 py-4 text-center text-gray-400 text-sm">
              {t.filters.search.noResults}
            </div>
          )}

          {/* Colors section */}
          {matchedColors.length > 0 && (
            <div>
              <div className="px-3 py-2 text-xs font-semibold text-gray-400 bg-gray-900 sticky top-0">
                {t.filters.colors} ({matchedColors.length})
              </div>
              {matchedColors.map(({ key, label }, idx) => {
                const globalIndex = idx;
                return (
                  <button
                    key={`color-${key}`}
                    type="button"
                    className={`w-full px-3 py-2 flex items-center text-left hover:bg-gray-700 transition-colors ${
                      highlightedIndex === globalIndex ? 'bg-purple-600/30' : ''
                    }`}
                    onClick={() => addFilter('color', key)}
                    onMouseEnter={() => setHighlightedIndex(globalIndex)}
                  >
                    <ColorIcon color={key} size="sm" className="mr-2 !w-5 !h-5" />
                    <span className="text-gray-100">{label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Rarities section */}
          {matchedRarities.length > 0 && (
            <div>
              <div className="px-3 py-2 text-xs font-semibold text-gray-400 bg-gray-900 border-t border-gray-700 sticky top-0">
                {t.filters.rarities} ({matchedRarities.length})
              </div>
              {matchedRarities.map(({ key, label }, idx) => {
                const globalIndex = matchedColors.length + idx;
                return (
                  <button
                    key={`rarity-${key}`}
                    type="button"
                    className={`w-full px-3 py-2 flex items-center text-left hover:bg-gray-700 transition-colors ${
                      highlightedIndex === globalIndex ? 'bg-purple-600/30' : ''
                    }`}
                    onClick={() => addFilter('rarity', key)}
                    onMouseEnter={() => setHighlightedIndex(globalIndex)}
                  >
                    <RarityIcon rarity={key} size="sm" className="mr-2 !w-5 !h-5" />
                    <span className="text-gray-100">{label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Inkwell section */}
          {matchedInkwell.length > 0 && (
            <div>
              <div className="px-3 py-2 text-xs font-semibold text-gray-400 bg-gray-900 border-t border-gray-700 sticky top-0">
                {t.filters.inkable} ({matchedInkwell.length})
              </div>
              {matchedInkwell.map(({ key, label }, idx) => {
                const globalIndex = matchedColors.length + matchedRarities.length + idx;
                return (
                  <button
                    key={`inkwell-${key}`}
                    type="button"
                    className={`w-full px-3 py-2 flex items-center text-left hover:bg-gray-700 transition-colors ${
                      highlightedIndex === globalIndex ? 'bg-purple-600/30' : ''
                    }`}
                    onClick={() => addFilter('inkwell', key)}
                    onMouseEnter={() => setHighlightedIndex(globalIndex)}
                  >
                    <img src={key === 'true' ? inkwellIcon : inkCostIcon} alt={label} className="mr-2 w-5 h-5" />
                    <span className="text-gray-100">{label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Ink cost section */}
          {matchedCosts.length > 0 && (
            <div>
              <div className="px-3 py-2 text-xs font-semibold text-gray-400 bg-gray-900 border-t border-gray-700 sticky top-0">
                {t.filters.inkCost} ({matchedCosts.length})
              </div>
              {matchedCosts.map(({ key, label }, idx) => {
                const globalIndex = matchedColors.length + matchedRarities.length + matchedInkwell.length + idx;
                return (
                  <button
                    key={`cost-${key}`}
                    type="button"
                    className={`w-full px-3 py-2 flex items-center text-left hover:bg-gray-700 transition-colors ${
                      highlightedIndex === globalIndex ? 'bg-purple-600/30' : ''
                    }`}
                    onClick={() => addFilter('cost', key)}
                    onMouseEnter={() => setHighlightedIndex(globalIndex)}
                  >
                    <InkCost cost={Number(key)} size="sm" className="mr-2 !w-5 !h-5" />
                    <span className="text-gray-100">{label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Card types section */}
          {matchedCardTypes.length > 0 && (
            <div>
              <div className="px-3 py-2 text-xs font-semibold text-gray-400 bg-gray-900 border-t border-gray-700 sticky top-0">
                {t.filters.types} ({matchedCardTypes.length})
              </div>
              {matchedCardTypes.map(({ key, label }, idx) => {
                const globalIndex = matchedColors.length + matchedRarities.length + matchedInkwell.length + matchedCosts.length + idx;
                return (
                  <button
                    key={`cardType-${key}`}
                    type="button"
                    className={`w-full px-3 py-2 flex items-center text-left hover:bg-gray-700 transition-colors ${
                      highlightedIndex === globalIndex ? 'bg-purple-600/30' : ''
                    }`}
                    onClick={() => addFilter('cardType', key)}
                    onMouseEnter={() => setHighlightedIndex(globalIndex)}
                  >
                    <Hexagon className="mr-2 text-yellow-400" size={18} />
                    <span className="text-gray-100">{label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Chapters section */}
          {matchedChapters.length > 0 && (
            <div>
              <div className="px-3 py-2 text-xs font-semibold text-gray-400 bg-gray-900 border-t border-gray-700 sticky top-0">
                {t.filters.chapters} ({matchedChapters.length})
              </div>
              {matchedChapters.map(({ key, label }, idx) => {
                const globalIndex = matchedColors.length + matchedRarities.length + matchedInkwell.length + matchedCosts.length + matchedCardTypes.length + idx;
                return (
                  <button
                    key={`chapter-${key}`}
                    type="button"
                    className={`w-full px-3 py-2 flex items-center text-left hover:bg-gray-700 transition-colors ${
                      highlightedIndex === globalIndex ? 'bg-purple-600/30' : ''
                    }`}
                    onClick={() => addFilter('chapter', key)}
                    onMouseEnter={() => setHighlightedIndex(globalIndex)}
                  >
                    <Book className="mr-2 text-sky-400" size={18} />
                    <span className="text-gray-100">{label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Cards section */}
          {filteredCards.length > 0 && (() => {
            const localOffset = matchedColors.length + matchedRarities.length + matchedInkwell.length + matchedCosts.length + matchedCardTypes.length + matchedChapters.length;
            return (
              <div>
                <div className={`px-3 py-2 text-xs font-semibold text-gray-400 bg-gray-900 ${hasLocalMatches ? 'border-t border-gray-700' : ''} sticky top-0`}>
                  {t.filters.categories.cards} ({filteredCards.length})
                </div>
                {filteredCards.map((card, idx) => {
                  const globalIndex = localOffset + idx;
                  return (
                    <button
                      key={`card-${idx}`}
                      type="button"
                      className={`w-full px-3 py-2 flex items-center text-left hover:bg-gray-700 transition-colors ${
                        highlightedIndex === globalIndex ? 'bg-purple-600/30' : ''
                      }`}
                      onClick={() => addFilter('name', card)}
                      onMouseEnter={() => setHighlightedIndex(globalIndex)}
                    >
                      <FileText className="mr-2 text-blue-400" size={18} />
                      <span className="text-gray-100">{card}</span>
                    </button>
                  );
                })}
              </div>
            );
          })()}

          {/* Abilities section */}
          {filteredAbilities.length > 0 && (() => {
            const localOffset = matchedColors.length + matchedRarities.length + matchedInkwell.length + matchedCosts.length + matchedCardTypes.length + matchedChapters.length;
            return (
              <div>
                <div className="px-3 py-2 text-xs font-semibold text-gray-400 bg-gray-900 border-t border-gray-700 sticky top-0">
                  {t.filters.categories.abilities} ({filteredAbilities.length})
                </div>
                {filteredAbilities.map((ability, idx) => {
                  const globalIndex = localOffset + filteredCards.length + idx;
                  return (
                    <button
                      key={`ability-${idx}`}
                      type="button"
                      className={`w-full px-3 py-2 flex items-center text-left hover:bg-gray-700 transition-colors ${
                        highlightedIndex === globalIndex ? 'bg-purple-600/30' : ''
                      }`}
                      onClick={() => addFilter('ability', ability)}
                      onMouseEnter={() => setHighlightedIndex(globalIndex)}
                    >
                      <Zap className="mr-2 text-purple-400" size={18} />
                      <span className="text-gray-100">{ability}</span>
                    </button>
                  );
                })}
              </div>
            );
          })()}

          {/* Subtypes section */}
          {filteredSubtypes.length > 0 && (() => {
            const localOffset = matchedColors.length + matchedRarities.length + matchedInkwell.length + matchedCosts.length + matchedCardTypes.length + matchedChapters.length;
            return (
              <div>
                <div className="px-3 py-2 text-xs font-semibold text-gray-400 bg-gray-900 border-t border-gray-700 sticky top-0">
                  {t.filters.categories.subtypes} ({filteredSubtypes.length})
                </div>
                {filteredSubtypes.map((subtype, idx) => {
                  const globalIndex = localOffset + filteredCards.length + filteredAbilities.length + idx;
                  return (
                    <button
                      key={`subtype-${idx}`}
                      type="button"
                      className={`w-full px-3 py-2 flex items-center text-left hover:bg-gray-700 transition-colors ${
                        highlightedIndex === globalIndex ? 'bg-purple-600/30' : ''
                      }`}
                      onClick={() => addFilter('subtype', subtype)}
                      onMouseEnter={() => setHighlightedIndex(globalIndex)}
                    >
                      <Tag className="mr-2 text-green-400" size={18} />
                      <span className="text-gray-100">{subtype}</span>
                    </button>
                  );
                })}
              </div>
            );
          })()}

          {/* Licenses section */}
          {filteredLicenses.length > 0 && (() => {
            const localOffset = matchedColors.length + matchedRarities.length + matchedInkwell.length + matchedCosts.length + matchedCardTypes.length + matchedChapters.length;
            return (
              <div>
                <div className="px-3 py-2 text-xs font-semibold text-gray-400 bg-gray-900 border-t border-gray-700 sticky top-0">
                  {t.filters.categories.licenses} ({filteredLicenses.length})
                </div>
                {filteredLicenses.map((license, idx) => {
                  const globalIndex = localOffset + filteredCards.length + filteredAbilities.length + filteredSubtypes.length + idx;
                  return (
                    <button
                      key={`license-${idx}`}
                      type="button"
                      className={`w-full px-3 py-2 flex items-center text-left hover:bg-gray-700 transition-colors ${
                        highlightedIndex === globalIndex ? 'bg-purple-600/30' : ''
                      }`}
                      onClick={() => addFilter('license', license)}
                      onMouseEnter={() => setHighlightedIndex(globalIndex)}
                    >
                      <Film className="mr-2 text-cyan-400" size={18} />
                      <span className="text-gray-100">{license}</span>
                    </button>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
}

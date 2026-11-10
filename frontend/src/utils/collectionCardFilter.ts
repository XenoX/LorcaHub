import { Card, CardFilters, CardRarity, CardType, DeckFormat, LORCANA_COLORS } from '@/types/card.types';

export interface FilterableCardItem {
  card: Card;
}

const COLOR_ORDER = LORCANA_COLORS.reduce((acc, color, index) => {
  acc[color] = index;
  return acc;
}, {} as Record<string, number>);

const RARITY_ORDER: Record<string, number> = {
  [CardRarity.COMMON]: 0,
  [CardRarity.UNCOMMON]: 1,
  [CardRarity.RARE]: 2,
  [CardRarity.SUPER_RARE]: 3,
  [CardRarity.LEGENDARY]: 4,
  [CardRarity.EPIC]: 5,
  [CardRarity.ENCHANTED]: 6,
  [CardRarity.ICONIC]: 7,
  [CardRarity.SPECIAL]: 8,
};

function getTranslation<T extends FilterableCardItem>(item: T, language: string) {
  return item.card.translations?.find(t => t.language === language) || item.card.translations?.[0];
}

function matchesQuery<T extends FilterableCardItem>(item: T, query: string, searchMode: 'name' | 'full' | undefined, language: string): boolean {
  const translation = getTranslation(item, language);
  if (!translation) return false;
  const q = query.replace(/^["']|["']$/g, '').toLowerCase();

  // Name search: match name or fullName
  if (!searchMode || searchMode === 'name') {
    return (
      translation.name.toLowerCase().includes(q) ||
      translation.fullName.toLowerCase().includes(q)
    );
  }

  // Full text search: also match card text
  return (
    translation.name.toLowerCase().includes(q) ||
    translation.fullName.toLowerCase().includes(q) ||
    (translation.text?.toLowerCase().includes(q) ?? false)
  );
}

function matchesKeyword<T extends FilterableCardItem>(item: T, keyword: string, language: string): boolean {
  const translation = getTranslation(item, language);
  if (!translation) return false;
  const kw = keyword.toLowerCase();
  return translation.keywordAbilities?.some(a => a.toLowerCase().includes(kw)) ?? false;
}

function matchesSubtypes<T extends FilterableCardItem>(item: T, subtypes: string[], language: string): boolean {
  const translation = getTranslation(item, language);
  if (!translation) return false;
  return subtypes.every(st => {
    const stLower = st.toLowerCase();
    return translation.subtypes?.some(s => s.toLowerCase().includes(stLower)) ?? false;
  });
}

function matchesLicenses<T extends FilterableCardItem>(item: T, licenses: string[], language: string): boolean {
  const translation = getTranslation(item, language);
  if (!translation) return false;
  return licenses.some(lic => {
    const licLower = lic.toLowerCase();
    return translation.story?.toLowerCase().includes(licLower) ?? false;
  });
}

function matchesColors<T extends FilterableCardItem>(item: T, colors: string[], bicolorOnly?: boolean): boolean {
  const cardColors = item.card.colors || [];

  if (bicolorOnly && cardColors.length < 2) return false;

  if (colors.length > 0) {
    return colors.some(c => cardColors.includes(c));
  }

  return true;
}

function matchesCosts<T extends FilterableCardItem>(item: T, costs: number[]): boolean {
  const cardCost = item.card.cost;
  return costs.some(c => {
    if (c === 10) return cardCost >= 10;
    return cardCost === c;
  });
}

function matchesTypes<T extends FilterableCardItem>(item: T, types: CardType[] | undefined, includeSongs?: boolean, language?: string): boolean {
  const cardType = item.card.type;
  const typeMatches = types && types.length > 0 ? types.includes(cardType) : true;

  if (includeSongs) {
    // Song = ACTION with subtype "Song"
    const translation = getTranslation(item, language || 'en');
    const isSong = cardType === CardType.ACTION &&
      translation?.subtypes?.some(s => s.toLowerCase() === 'song') === true;
    // If types are also specified, match type OR song
    if (types && types.length > 0) {
      return typeMatches || isSong;
    }
    return isSong;
  }

  return typeMatches;
}

function matchesFormat<T extends FilterableCardItem>(item: T, format: DeckFormat): boolean {
  if (format === DeckFormat.CORE) return item.card.coreAllowed;
  if (format === DeckFormat.INFINITY) return item.card.infinityAllowed;
  return true;
}

function matchesNumericFilter(value: number | null, filter: { operator: string; value: number }): boolean {
  if (value === null) return false;
  switch (filter.operator) {
    case 'min': return value >= filter.value;
    case 'max': return value <= filter.value;
    case 'equal': return value === filter.value;
    default: return true;
  }
}

function filterItems<T extends FilterableCardItem>(items: T[], filters: CardFilters, language: string): T[] {
  return items.filter(item => {
    // Query search
    if (filters.query && !matchesQuery(item, filters.query, filters.searchMode, language)) return false;

    // Keyword search
    if (filters.keyword && !matchesKeyword(item, filters.keyword, language)) return false;

    // Subtypes
    if (filters.subtypes && filters.subtypes.length > 0 && !matchesSubtypes(item, filters.subtypes, language)) return false;

    // Licenses
    if (filters.licenses && filters.licenses.length > 0 && !matchesLicenses(item, filters.licenses, language)) return false;

    // Colors
    if ((filters.colors && filters.colors.length > 0) || filters.bicolorOnly) {
      if (!matchesColors(item, filters.colors || [], filters.bicolorOnly)) return false;
    }

    // Rarities
    if (filters.rarities && filters.rarities.length > 0) {
      if (!filters.rarities.includes(item.card.rarity)) return false;
    }

    // Costs
    if (filters.costs && filters.costs.length > 0) {
      if (!matchesCosts(item, filters.costs)) return false;
    }

    // Inkwell
    if (filters.inkwell !== undefined) {
      if (item.card.inkwell !== filters.inkwell) return false;
    }

    // Types
    if ((filters.types && filters.types.length > 0) || filters.includeSongs) {
      if (!matchesTypes(item, filters.types, filters.includeSongs, language)) return false;
    }

    // Format
    if (filters.format) {
      if (!matchesFormat(item, filters.format)) return false;
    }

    // Set codes
    if (filters.setCodes && filters.setCodes.length > 0) {
      if (!filters.setCodes.includes(item.card.setCode)) return false;
    }

    // Numeric stats
    if (filters.strength) {
      if (!matchesNumericFilter(item.card.strength, filters.strength)) return false;
    }
    if (filters.willpower) {
      if (!matchesNumericFilter(item.card.willpower, filters.willpower)) return false;
    }
    if (filters.lore) {
      if (!matchesNumericFilter(item.card.lore, filters.lore)) return false;
    }

    return true;
  });
}

function sortItems<T extends FilterableCardItem>(items: T[], sortBy: string | undefined, sortOrder: string | undefined, language: string): T[] {
  const sorted = [...items];
  const order = sortOrder === 'ASC' ? 1 : -1;

  switch (sortBy) {
    case 'name': {
      const collator = new Intl.Collator(language, { sensitivity: 'base' });
      sorted.sort((a, b) => {
        const nameA = getTranslation(a, language)?.fullName || '';
        const nameB = getTranslation(b, language)?.fullName || '';
        return collator.compare(nameA, nameB) * order;
      });
      break;
    }
    case 'cost':
      sorted.sort((a, b) => {
        const diff = (a.card.cost - b.card.cost) * order;
        if (diff !== 0) return diff;
        return (a.card.globalId - b.card.globalId) * order;
      });
      break;
    case 'color':
      sorted.sort((a, b) => {
        const colorA = a.card.colors?.[0] ? (COLOR_ORDER[a.card.colors[0]] ?? 99) : 99;
        const colorB = b.card.colors?.[0] ? (COLOR_ORDER[b.card.colors[0]] ?? 99) : 99;
        const diff = (colorA - colorB) * order;
        if (diff !== 0) return diff;
        const collator = new Intl.Collator(language, { sensitivity: 'base' });
        const nameA = getTranslation(a, language)?.fullName || '';
        const nameB = getTranslation(b, language)?.fullName || '';
        return collator.compare(nameA, nameB) * order;
      });
      break;
    case 'rarity':
      sorted.sort((a, b) => {
        const rarityA = RARITY_ORDER[a.card.rarity] ?? 99;
        const rarityB = RARITY_ORDER[b.card.rarity] ?? 99;
        const diff = (rarityA - rarityB) * order;
        if (diff !== 0) return diff;
        return (a.card.globalId - b.card.globalId) * order;
      });
      break;
    case 'set':
    default:
      sorted.sort((a, b) => {
        // Cards with variant (SPECIAL, ENCHANTED promos, etc.) go to the end
        const aIsVariant = (a.card.rarity === 'SPECIAL' || a.card.variant) ? 1 : 0;
        const bIsVariant = (b.card.rarity === 'SPECIAL' || b.card.variant) ? 1 : 0;
        if (aIsVariant !== bIsVariant) return (aIsVariant - bIsVariant) * order;
        // Group by set (chronological set number) before comparing card numbers,
        // otherwise cards from different sets get interleaved by number.
        const setA = parseInt(a.card.setCode, 10);
        const setB = parseInt(b.card.setCode, 10);
        if (Number.isNaN(setA) !== Number.isNaN(setB)) return (Number.isNaN(setA) ? 1 : -1) * order;
        const setDiff = Number.isNaN(setA)
          ? a.card.setCode.localeCompare(b.card.setCode) * order
          : (setA - setB) * order;
        if (setDiff !== 0) return setDiff;
        // Then sort by card number within the set
        return (a.card.number - b.card.number) * order;
      });
      break;
  }

  return sorted;
}

export function filterAndSortCollectionCards<T extends FilterableCardItem>(
  items: T[],
  filters: CardFilters,
  language: string,
): T[] {
  const filtered = filterItems(items, filters, language);
  return sortItems(filtered, filters.sortBy, filters.sortOrder, language);
}

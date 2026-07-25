import { CardRarity } from '@/types/card.types';
import type { Card, CardTranslation } from '@/types/card.types';

// Cards with a classic rarity (COMMON to LEGENDARY) but number > 204 are considered "promo" cards
// They should be treated as "special" in collection (same as EPIC, ENCHANTED, ICONIC, SPECIAL)
const STANDARD_CARD_NUMBER_LIMIT = 204;

// Special rarities that are always considered special
const SPECIAL_RARITIES: CardRarity[] = [
  CardRarity.EPIC,
  CardRarity.ENCHANTED,
  CardRarity.ICONIC,
  CardRarity.SPECIAL,
];

// Classic rarities that can appear as promo cards (number > 204)
const CLASSIC_RARITIES: CardRarity[] = [
  CardRarity.COMMON,
  CardRarity.UNCOMMON,
  CardRarity.RARE,
  CardRarity.SUPER_RARE,
  CardRarity.LEGENDARY,
];

/**
 * Check if a card is considered "special" for collection purposes.
 * A card is special if:
 * - Its rarity is EPIC, ENCHANTED, ICONIC, or SPECIAL
 * - OR it has a classic rarity (COMMON to LEGENDARY) but number > 204 (promo card)
 */
export function isSpecialCard(card: { number: number; rarity: CardRarity | string }): boolean {
  const rarity = card.rarity as CardRarity;

  // Check if rarity is inherently special
  if (SPECIAL_RARITIES.includes(rarity)) {
    return true;
  }

  // Check if it's a promo card (classic rarity but number > 204)
  if (CLASSIC_RARITIES.includes(rarity) && card.number > STANDARD_CARD_NUMBER_LIMIT) {
    return true;
  }

  return false;
}

/**
 * Check if a card matches the rarity filter.
 * Promo cards (number > 204 with classic rarity) do NOT match classic rarity filters.
 * They match SPECIAL rarity filter instead.
 */
export function matchesRarityFilter(
  card: { number: number; rarity: CardRarity | string },
  selectedRarities: CardRarity[] | undefined
): boolean {
  // No filter = all cards match
  if (!selectedRarities || selectedRarities.length === 0) {
    return true;
  }

  const rarity = card.rarity as CardRarity;
  const isPromo = CLASSIC_RARITIES.includes(rarity) && card.number > STANDARD_CARD_NUMBER_LIMIT;

  // Promo cards match SPECIAL rarity filter
  if (isPromo) {
    return selectedRarities.includes(CardRarity.SPECIAL);
  }

  // Normal cards match their actual rarity
  return selectedRarities.includes(rarity);
}

// Christopher Robin - Sage mellifique ("GATHER THE PARTY"): other Hunny characters in the
// deck don't count toward the color limit, regardless of their ink color.
export const HUNNY_ENABLER_CARD_ID = 'cmqsql0kt0088hvzk8uy5atp8';

/** Checks a card's English translation for a given subtype (subtypes are per-language text). */
export function hasEnglishSubtype(card: { translations: CardTranslation[] }, subtype: string): boolean {
  const en = card.translations.find(t => t.language?.toLowerCase() === 'en');
  return en?.subtypes?.includes(subtype) ?? false;
}

/**
 * Colors of every deck card, except cards exempted by the Hunny enabler (present in the
 * deck + card itself has the Hunny subtype + is not the enabler card).
 */
export function getEffectiveDeckColors(deckCards: Array<{ cardId: string; card: Card }>): Set<string> {
  const hasEnabler = deckCards.some(dc => dc.cardId === HUNNY_ENABLER_CARD_ID);
  const colors = new Set<string>();

  for (const dc of deckCards) {
    const isEnablerCard = dc.cardId === HUNNY_ENABLER_CARD_ID;
    const isExempt = hasEnabler && !isEnablerCard && hasEnglishSubtype(dc.card, 'Hunny');

    if (isExempt) continue;

    dc.card.colors?.forEach(c => colors.add(c));
  }

  return colors;
}

import { DeckValidator } from './DeckValidator';
import {
  COCONUT_BANNED,
  COCONUT_MAX_INKS,
  COCONUT_MIN_CARDS,
  getCoconut,
} from '../../constants/coconut';

export type CoconutViolation =
  | { rule: 'unknownCoconut' }
  | { rule: 'minCards'; current: number; required: number }
  | { rule: 'maxInks'; inks: string[] }
  | { rule: 'missingCoconutInk'; ink: string }
  | { rule: 'copies'; fullName: string; quantity: number; limit: number }
  | { rule: 'banned'; fullName: string };

interface CoconutDeckCard {
  cardId?: string;
  quantity: number;
  isSideboard?: boolean;
  card: {
    colors?: string[];
    translations: Array<{ language?: string; name?: string; version?: string | null; fullName?: string; subtypes?: string[] }>;
  };
}

/** English full name ("Name - Version") used to match Coconut definitions and group printings. */
export function getEnglishFullName(translations: CoconutDeckCard['card']['translations']): string {
  const en = translations.find((t) => t.language?.toLowerCase() === 'en') ?? translations[0];
  if (!en) return '';
  if (en.fullName) return en.fullName;
  return en.version ? `${en.name} - ${en.version}` : en.name ?? '';
}

/**
 * Format Coconut deck-building rules:
 * - at least 60 cards (main deck only)
 * - up to 3 inks, one of which is the Coconut's ink
 * - up to 4 copies of the Coconut's associated card (and its extra allowances), 1 of every other card
 *   (cards that set their own limit, e.g. Dalmatian Puppy, keep it)
 * - no card from the Coconut ban list
 */
export function getCoconutViolations(deckCards: CoconutDeckCard[], coconutKey: string | null | undefined): CoconutViolation[] {
  const coconut = getCoconut(coconutKey);
  if (!coconut) return [{ rule: 'unknownCoconut' }];

  const violations: CoconutViolation[] = [];
  const mainDeck = deckCards.filter((dc) => !dc.isSideboard);

  const total = mainDeck.reduce((sum, dc) => sum + dc.quantity, 0);
  if (total < COCONUT_MIN_CARDS) {
    violations.push({ rule: 'minCards', current: total, required: COCONUT_MIN_CARDS });
  }

  const inks = DeckValidator.computeColorsInDeck(mainDeck);
  if (inks.size > COCONUT_MAX_INKS) {
    violations.push({ rule: 'maxInks', inks: Array.from(inks) });
  }
  if (inks.size > 0 && !inks.has(coconut.ink)) {
    violations.push({ rule: 'missingCoconutInk', ink: coconut.ink });
  }

  const fourCopyNames = new Set([coconut.characterFullName, ...(coconut.extraFourCopyNames ?? [])].map((n) => n.toLowerCase()));
  const bannedNames = new Set(COCONUT_BANNED.map((n) => n.toLowerCase()));

  // Group printings (regular, enchanted, promo...) of the same card by English full name
  const quantities = new Map<string, { fullName: string; name: string; quantity: number }>();
  for (const dc of mainDeck) {
    const fullName = getEnglishFullName(dc.card.translations);
    const en = dc.card.translations.find((t) => t.language?.toLowerCase() === 'en') ?? dc.card.translations[0];
    const key = fullName.toLowerCase();
    const entry = quantities.get(key) ?? { fullName, name: en?.name ?? fullName, quantity: 0 };
    entry.quantity += dc.quantity;
    quantities.set(key, entry);
  }

  for (const [key, { fullName, name, quantity }] of quantities) {
    if (bannedNames.has(key)) {
      violations.push({ rule: 'banned', fullName });
    }
    const ownLimit = DeckValidator.getCardQuantityLimit(name);
    const limit = fourCopyNames.has(key) ? 4 : ownLimit !== 4 ? ownLimit : 1;
    if (quantity > limit) {
      violations.push({ rule: 'copies', fullName, quantity, limit });
    }
  }

  return violations;
}

export function isValidCoconutDeck(deckCards: CoconutDeckCard[], coconutKey: string | null | undefined): boolean {
  return getCoconutViolations(deckCards, coconutKey).length === 0;
}

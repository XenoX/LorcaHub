import type { DeckWithCards } from '../types/deck.types';
import { getEnglishCardName, getCardQuantityLimit } from './deckValidation';
import { getEffectiveDeckColors } from './cardUtils';
import { COCONUT_BANNED, COCONUT_CARDS, COCONUT_MAX_INKS, COCONUT_MIN_CARDS, getCoconut } from '../constants/coconut';
import type { CoconutDefinition } from '../constants/coconut';

export interface ValidationRuleResult {
  ruleId: string;
  passed: boolean;
  detail?: string;
}

export type ValidationRuleFn = (deck: DeckWithCards, language: string) => ValidationRuleResult;

export interface GameModeConfig {
  modeId: string;
  rules: ValidationRuleFn[];
}

export interface GameModeValidationResult {
  allPassed: boolean;
  rules: ValidationRuleResult[];
}

// --- Rule factory functions ---

export function checkMinCards(min: number): ValidationRuleFn {
  return (deck) => {
    const mainDeckCards = deck.deckCards.filter(dc => !dc.isSideboard);
    const total = mainDeckCards.reduce((sum, dc) => sum + dc.quantity, 0);
    return {
      ruleId: 'minCards',
      passed: total >= min,
      detail: !total || total >= min ? undefined : `${total}/${min}`,
    };
  };
}

export function checkMaxCopies(max: number): ValidationRuleFn {
  return (deck, language) => {
    const mainDeckCards = deck.deckCards.filter(dc => !dc.isSideboard);
    const violations: string[] = [];

    for (const deckCard of mainDeckCards) {
      const cardName = getEnglishCardName(deckCard.card.translations);
      const limit = Math.min(max, getCardQuantityLimit(cardName));
      if (deckCard.quantity > limit) {
        const displayName = getCardDisplayName(deckCard.card.translations, language);
        violations.push(`${displayName} (${deckCard.quantity}/${limit})`);
      }
    }

    return {
      ruleId: 'maxCopies',
      passed: violations.length === 0,
      detail: violations.length > 0 ? violations.join(', ') : undefined,
    };
  };
}

export function checkSingleton(): ValidationRuleFn {
  return (deck, language) => {
    const mainDeckCards = deck.deckCards.filter(dc => !dc.isSideboard);
    const violations: string[] = [];

    for (const deckCard of mainDeckCards) {
      if (deckCard.quantity > 1) {
        const displayName = getCardDisplayName(deckCard.card.translations, language);
        violations.push(`${displayName} (x${deckCard.quantity})`);
      }
    }

    return {
      ruleId: 'singleton',
      passed: violations.length === 0,
      detail: violations.length > 0 ? violations.join(', ') : undefined,
    };
  };
}

export function checkMaxColors(max: number): ValidationRuleFn {
  return (deck) => {
    const mainDeckCards = deck.deckCards.filter(dc => !dc.isSideboard);
    const colorsInDeck = getEffectiveDeckColors(mainDeckCards);
    return {
      ruleId: 'maxColors',
      passed: colorsInDeck.size <= max,
      detail: colorsInDeck.size > max ? `${colorsInDeck.size}/${max}` : undefined,
    };
  };
}

export function checkAllowedRarities(allowed: string[]): ValidationRuleFn {
  return (deck, language) => {
    const mainDeckCards = deck.deckCards.filter(dc => !dc.isSideboard);
    const violations: string[] = [];

    for (const deckCard of mainDeckCards) {
      if (!allowed.includes(deckCard.card.rarity)) {
        const displayName = getCardDisplayName(deckCard.card.translations, language);
        violations.push(`${displayName} (${deckCard.card.rarity})`);
      }
    }

    return {
      ruleId: 'rarities',
      passed: violations.length === 0,
      detail: violations.length > 0 ? violations.join(', ') : undefined,
    };
  };
}

export function checkSingleStory(): ValidationRuleFn {
  return (deck, language) => {
    const mainDeckCards = deck.deckCards.filter(dc => !dc.isSideboard);
    const stories = new Set<string>();
    const noStoryCards: string[] = [];

    for (const deckCard of mainDeckCards) {
      const story = getCardStory(deckCard.card.translations, language);
      if (story) {
        stories.add(story);
      } else {
        const displayName = getCardDisplayName(deckCard.card.translations, language);
        noStoryCards.push(displayName);
      }
    }

    const passed = stories.size <= 1 && noStoryCards.length === 0;
    let detail: string | undefined;

    if (noStoryCards.length > 0) {
      detail = noStoryCards.join(', ');
    } else if (stories.size > 1) {
      detail = Array.from(stories).join(', ');
    }

    return {
      ruleId: 'singleStory',
      passed,
      detail,
    };
  };
}

// --- Helpers ---

function getCardFrenchFullName(translations: Array<{ language: string; fullName?: string }>): string | undefined {
  const frTranslation = translations.find(t => t.language?.toLowerCase() === 'fr');
  return frTranslation?.fullName;
}

function getCardDisplayName(translations: Array<{ language: string; name?: string; fullName?: string }>, language: string): string {
  const langTranslation = translations.find(t => t.language?.toLowerCase() === language.toLowerCase());
  if (langTranslation?.fullName) return langTranslation.fullName;
  if (langTranslation?.name) return langTranslation.name;

  const enTranslation = translations.find(t => t.language?.toLowerCase() === 'en');
  if (enTranslation?.fullName) return enTranslation.fullName;
  if (enTranslation?.name) return enTranslation.name;

  const first = translations[0];
  return first?.fullName || first?.name || '';
}

function getCardStory(translations: Array<{ language: string; story?: string | null }>, language: string): string | null {
  const langTranslation = translations.find(t => t.language?.toLowerCase() === language.toLowerCase());
  if (langTranslation?.story) return langTranslation.story;

  const enTranslation = translations.find(t => t.language?.toLowerCase() === 'en');
  if (enTranslation?.story) return enTranslation.story;

  const first = translations.find(t => t.story);
  return first?.story || null;
}

export function checkFormatLegality(format: 'core' | 'infinity'): ValidationRuleFn {
  return (deck, language) => {
    const mainDeckCards = deck.deckCards.filter(dc => !dc.isSideboard);
    const violations: string[] = [];

    for (const deckCard of mainDeckCards) {
      const isAllowed = format === 'core' ? deckCard.card.coreAllowed : deckCard.card.infinityAllowed;
      if (!isAllowed) {
        const displayName = getCardDisplayName(deckCard.card.translations, language);
        violations.push(displayName);
      }
    }

    return {
      ruleId: 'formatLegality',
      passed: violations.length === 0,
      detail: violations.length > 0 ? violations.join(', ') : undefined,
    };
  };
}

export function checkMousequetairesReserve(bannedAsMousequetaireFullNames: string[]): ValidationRuleFn {
  return (deck, language) => {
    const sideboardCards = deck.deckCards.filter(dc => dc.isSideboard);
    const totalQuantity = sideboardCards.reduce((sum, dc) => sum + dc.quantity, 0);
    const details: string[] = [];

    if (totalQuantity !== 3 || sideboardCards.length !== 3 || sideboardCards.some(dc => dc.quantity !== 1)) {
      details.push(`${totalQuantity}/3`);
    }

    const nonCharacters = sideboardCards.filter(dc => dc.card.type !== 'CHARACTER');
    if (nonCharacters.length > 0) {
      const names = nonCharacters.map(dc => getCardDisplayName(dc.card.translations, language));
      details.push(names.join(', '));
    }

    const bannedLower = bannedAsMousequetaireFullNames.map(n => n.toLowerCase());
    const bannedInReserve = sideboardCards.filter(dc => {
      const frName = getCardFrenchFullName(dc.card.translations);
      return frName && bannedLower.includes(frName.toLowerCase());
    });
    if (bannedInReserve.length > 0) {
      const names = bannedInReserve.map(dc => getCardDisplayName(dc.card.translations, language));
      details.push(names.join(', '));
    }

    return {
      ruleId: 'mousequetairesReserve',
      passed: details.length === 0,
      detail: details.length > 0 ? details.join(' | ') : undefined,
    };
  };
}

export function checkMousequetairesColors(): ValidationRuleFn {
  return (deck, language) => {
    const mainDeckCards = deck.deckCards.filter(dc => !dc.isSideboard);
    const sideboardCards = deck.deckCards.filter(dc => dc.isSideboard);

    const deckColors = new Set<string>();
    for (const deckCard of mainDeckCards) {
      if (deckCard.card.colors) {
        deckCard.card.colors.forEach(color => deckColors.add(color));
      }
    }

    const violations: string[] = [];
    for (const deckCard of sideboardCards) {
      if (deckCard.card.colors) {
        const invalidColors = deckCard.card.colors.filter(color => !deckColors.has(color));
        if (invalidColors.length > 0) {
          const displayName = getCardDisplayName(deckCard.card.translations, language);
          violations.push(displayName);
        }
      }
    }

    return {
      ruleId: 'mousequetairesColors',
      passed: violations.length === 0,
      detail: violations.length > 0 ? violations.join(', ') : undefined,
    };
  };
}

export function checkBannedCards(bannedFullNames: string[]): ValidationRuleFn {
  return (deck, language) => {
    const bannedLower = bannedFullNames.map(n => n.toLowerCase());
    const violations: string[] = [];

    for (const deckCard of deck.deckCards) {
      const frName = getCardFrenchFullName(deckCard.card.translations);
      if (frName && bannedLower.includes(frName.toLowerCase())) {
        const displayName = getCardDisplayName(deckCard.card.translations, language);
        violations.push(displayName);
      }
    }

    return {
      ruleId: 'bannedCards',
      passed: violations.length === 0,
      detail: violations.length > 0 ? violations.join(', ') : undefined,
    };
  };
}

// --- Format Coconut ---

function getCardEnglishFullName(translations: Array<{ language: string; name?: string; version?: string | null; fullName?: string }>): string {
  const en = translations.find(t => t.language?.toLowerCase() === 'en') ?? translations[0];
  if (!en) return '';
  if (en.fullName) return en.fullName;
  return en.version ? `${en.name} - ${en.version}` : en.name ?? '';
}

/** Up to 3 inks, one of which must be the Coconut's ink. Detail: "inks|missing ink" */
export function checkCoconutInks(coconut: CoconutDefinition): ValidationRuleFn {
  return (deck) => {
    const mainDeckCards = deck.deckCards.filter(dc => !dc.isSideboard);
    const inks = getEffectiveDeckColors(mainDeckCards);
    const tooMany = inks.size > COCONUT_MAX_INKS;
    const missing = inks.size > 0 && !inks.has(coconut.ink);
    const details: string[] = [];
    if (tooMany) details.push(`${inks.size}/${COCONUT_MAX_INKS}`);
    if (missing) details.push(coconut.ink);
    return {
      ruleId: 'coconutInks',
      passed: !tooMany && !missing,
      detail: details.length > 0 ? details.join(' | ') : undefined,
    };
  };
}

/**
 * Up to 4 copies of the Coconut's associated card (all printings together), 1 of every other card.
 * Cards that set their own limit (Dalmatian Puppy, Glass Slipper) keep it.
 */
export function checkCoconutCopies(coconut: CoconutDefinition): ValidationRuleFn {
  return (deck, language) => {
    const mainDeckCards = deck.deckCards.filter(dc => !dc.isSideboard);
    const fourCopyNames = new Set([coconut.characterFullName, ...(coconut.extraFourCopyNames ?? [])].map(n => n.toLowerCase()));

    const groups = new Map<string, { displayName: string; englishName: string; quantity: number }>();
    for (const deckCard of mainDeckCards) {
      const key = getCardEnglishFullName(deckCard.card.translations).toLowerCase();
      const group = groups.get(key) ?? {
        displayName: getCardDisplayName(deckCard.card.translations, language),
        englishName: getEnglishCardName(deckCard.card.translations),
        quantity: 0,
      };
      group.quantity += deckCard.quantity;
      groups.set(key, group);
    }

    const violations: string[] = [];
    for (const [key, group] of groups) {
      const ownLimit = getCardQuantityLimit(group.englishName);
      const limit = fourCopyNames.has(key) ? 4 : ownLimit !== 4 ? ownLimit : 1;
      if (group.quantity > limit) {
        violations.push(`${group.displayName} (${group.quantity}/${limit})`);
      }
    }

    return {
      ruleId: 'coconutCopies',
      passed: violations.length === 0,
      detail: violations.length > 0 ? violations.join(', ') : undefined,
    };
  };
}

/** Banned cards matched on their English full name (all printings). */
export function checkBannedCardsEn(bannedEnglishFullNames: string[]): ValidationRuleFn {
  return (deck, language) => {
    const bannedLower = new Set(bannedEnglishFullNames.map(n => n.toLowerCase()));
    const violations = new Set<string>();

    for (const deckCard of deck.deckCards.filter(dc => !dc.isSideboard)) {
      if (bannedLower.has(getCardEnglishFullName(deckCard.card.translations).toLowerCase())) {
        violations.add(getCardDisplayName(deckCard.card.translations, language));
      }
    }

    return {
      ruleId: 'bannedCards',
      passed: violations.size === 0,
      detail: violations.size > 0 ? Array.from(violations).join(', ') : undefined,
    };
  };
}

/** Rules of Format Coconut for the given Coconut card (undefined if the key is unknown). */
export function coconutConfig(coconutKey: string | null | undefined): GameModeConfig | undefined {
  const coconut = getCoconut(coconutKey);
  if (!coconut) return undefined;
  return {
    modeId: 'coconut',
    rules: [
      checkMinCards(COCONUT_MIN_CARDS),
      checkCoconutCopies(coconut),
      checkCoconutInks(coconut),
      checkBannedCardsEn(COCONUT_BANNED),
    ],
  };
}

/**
 * Suggest a Coconut for a deck: the one whose associated card has the most copies in the main deck.
 */
export function suggestCoconutKey(deck: Pick<DeckWithCards, 'deckCards'>): string | undefined {
  let best: { key: string; quantity: number } | undefined;
  for (const coconut of COCONUT_CARDS) {
    const quantity = deck.deckCards
      .filter(dc => !dc.isSideboard && getCardEnglishFullName(dc.card.translations).toLowerCase() === coconut.characterFullName.toLowerCase())
      .reduce((sum, dc) => sum + dc.quantity, 0);
    if (quantity > 0 && (!best || quantity > best.quantity)) {
      best = { key: coconut.key, quantity };
    }
  }
  return best?.key;
}

// --- Ban list constants ---

export const MOUSEQUETAIRES_BANNED_AS_MOUSEQUETAIRE = [
  'Tipo - Fils en croissance',
  'Merlin - En lapin',
  'HeiHei - Conscience élargie',
  'Calhoun - Marine Sergeant',
  'Grand Dragon de Pierre',
];

export const MOUSEQUETAIRES_BANNED_AS_CARD = [
  'Grand Dragon de Pierre',
];

// --- Predefined configs ---

export const coreConfig: GameModeConfig = {
  modeId: 'core',
  rules: [checkMinCards(60), checkMaxCopies(4), checkMaxColors(2), checkFormatLegality('core')],
};

export const infinityConfig: GameModeConfig = {
  modeId: 'infinity',
  rules: [checkMinCards(60), checkMaxCopies(4), checkMaxColors(2), checkFormatLegality('infinity')],
};

export const budgetConfig: GameModeConfig = {
  modeId: 'budget',
  rules: [checkAllowedRarities(['COMMON', 'UNCOMMON']), checkMinCards(60), checkMaxCopies(4), checkMaxColors(2)],
};

export const singletonConfig: GameModeConfig = {
  modeId: 'singleton',
  rules: [checkSingleton(), checkMinCards(60), checkMaxColors(3)],
};

export const oneDeckOneFilmConfig: GameModeConfig = {
  modeId: 'oneDeckOneFilm',
  rules: [checkSingleStory(), checkMinCards(60), checkMaxCopies(4)],
};

export const mousequetairesConfig: GameModeConfig = {
  modeId: 'mousequetaires',
  rules: [
    checkSingleton(),
    checkMinCards(100),
    checkMaxColors(3),
    checkMousequetairesReserve(MOUSEQUETAIRES_BANNED_AS_MOUSEQUETAIRE),
    checkMousequetairesColors(),
    checkBannedCards(MOUSEQUETAIRES_BANNED_AS_CARD),
  ],
};

// --- Main validation function ---

export function validateDeckForGameMode(
  deck: DeckWithCards,
  config: GameModeConfig,
  language: string,
): GameModeValidationResult {
  const rules = config.rules.map(ruleFn => ruleFn(deck, language));
  const allPassed = rules.every(r => r.passed);
  return { allPassed, rules };
}

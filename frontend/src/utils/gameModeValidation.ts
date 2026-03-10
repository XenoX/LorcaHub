import type { DeckWithCards } from '../types/deck.types';
import { getEnglishCardName, getCardQuantityLimit } from './deckValidation';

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
    const colorsInDeck = new Set<string>();
    for (const deckCard of mainDeckCards) {
      if (deckCard.card.colors) {
        deckCard.card.colors.forEach(color => colorsInDeck.add(color));
      }
    }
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

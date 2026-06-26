import { describe, it, expect } from 'vitest';
import { CardType, CardRarity } from '@prisma/client';
import {
  deriveCoreAllowed,
  deriveInfinityAllowed,
  normalizeColor,
  normalizeColors,
  deriveCardType,
  deriveCardRarity,
  normalizeSetCode,
  mapOfficialToLorcanaSetCode,
  mapLorcanaToOfficialSetCode,
  splitArtists,
  constructFullName,
  extractStory,
  normalizeSubtypes,
  sortColors,
  extractCardNumber,
  extractCardNumberAndVariant,
  extractKeywordAbilitiesFromRulesText,
  extractAbilitiesFromRulesText,
  normalizeOfficialRulesText,
} from './cardDataNormalizers';

describe('cardDataNormalizers', () => {
  describe('deriveCoreAllowed', () => {
    it('should return true when rotation state is CoreConstructed', () => {
      expect(deriveCoreAllowed('CoreConstructed')).toBe(true);
    });

    it('should return false for other rotation states', () => {
      expect(deriveCoreAllowed('InfinityConstructed')).toBe(false);
      expect(deriveCoreAllowed('NotLegal')).toBe(false);
      expect(deriveCoreAllowed('Other')).toBe(false);
    });

    it('should return false for null or undefined', () => {
      expect(deriveCoreAllowed(null)).toBe(false);
      expect(deriveCoreAllowed(undefined)).toBe(false);
    });
  });

  describe('deriveInfinityAllowed', () => {
    it('should return true when rotation state is InfinityConstructed', () => {
      expect(deriveInfinityAllowed('InfinityConstructed')).toBe(true);
    });

    it('should return true when rotation state is CoreConstructed (Core cards are allowed in Infinity)', () => {
      expect(deriveInfinityAllowed('CoreConstructed')).toBe(true);
    });

    it('should return false for other rotation states', () => {
      expect(deriveInfinityAllowed('NotLegal')).toBe(false);
      expect(deriveInfinityAllowed('Other')).toBe(false);
    });

    it('should return false for null or undefined', () => {
      expect(deriveInfinityAllowed(null)).toBe(false);
      expect(deriveInfinityAllowed(undefined)).toBe(false);
    });
  });

  describe('normalizeColor', () => {
    it('should normalize API colors to Lorcana format', () => {
      expect(normalizeColor('AMBER')).toBe('Amber');
      expect(normalizeColor('AMETHYST')).toBe('Amethyst');
      expect(normalizeColor('EMERALD')).toBe('Emerald');
      expect(normalizeColor('RUBY')).toBe('Ruby');
      expect(normalizeColor('SAPPHIRE')).toBe('Sapphire');
      expect(normalizeColor('STEEL')).toBe('Steel');
    });

    it('should return original value for unknown colors', () => {
      expect(normalizeColor('UNKNOWN')).toBe('UNKNOWN');
      expect(normalizeColor('Test')).toBe('Test');
    });
  });

  describe('normalizeColors', () => {
    it('should normalize array of colors', () => {
      expect(normalizeColors(['AMBER', 'STEEL'])).toEqual(['Amber', 'Steel']);
      expect(normalizeColors(['RUBY', 'SAPPHIRE'])).toEqual(['Ruby', 'Sapphire']);
    });

    it('should handle empty array', () => {
      expect(normalizeColors([])).toEqual([]);
    });

    it('should handle single color', () => {
      expect(normalizeColors(['EMERALD'])).toEqual(['Emerald']);
    });
  });

  describe('deriveCardType', () => {
    it('should derive card types from category', () => {
      expect(deriveCardType('characters')).toBe(CardType.CHARACTER);
      expect(deriveCardType('actions')).toBe(CardType.ACTION);
      expect(deriveCardType('items')).toBe(CardType.ITEM);
      expect(deriveCardType('locations')).toBe(CardType.LOCATION);
    });

    it('should handle songs as actions', () => {
      expect(deriveCardType('songs')).toBe(CardType.ACTION);
    });

    it('should be case insensitive', () => {
      expect(deriveCardType('CHARACTERS')).toBe(CardType.CHARACTER);
      expect(deriveCardType('Characters')).toBe(CardType.CHARACTER);
      expect(deriveCardType('ACTIONS')).toBe(CardType.ACTION);
    });

    it('should default to CHARACTER for unknown types', () => {
      expect(deriveCardType('unknown')).toBe(CardType.CHARACTER);
      expect(deriveCardType('')).toBe(CardType.CHARACTER);
    });
  });

  describe('deriveCardRarity', () => {
    it('should derive card rarity from API rarity string (capitalized format)', () => {
      expect(deriveCardRarity('Common')).toBe(CardRarity.COMMON);
      expect(deriveCardRarity('Uncommon')).toBe(CardRarity.UNCOMMON);
      expect(deriveCardRarity('Rare')).toBe(CardRarity.RARE);
      expect(deriveCardRarity('Super Rare')).toBe(CardRarity.SUPER_RARE);
      expect(deriveCardRarity('Legendary')).toBe(CardRarity.LEGENDARY);
      expect(deriveCardRarity('Epic')).toBe(CardRarity.EPIC);
      expect(deriveCardRarity('Enchanted')).toBe(CardRarity.ENCHANTED);
      expect(deriveCardRarity('Iconic')).toBe(CardRarity.ICONIC);
      expect(deriveCardRarity('Special')).toBe(CardRarity.SPECIAL);
    });

    it('should derive card rarity from official API format (uppercase)', () => {
      expect(deriveCardRarity('COMMON')).toBe(CardRarity.COMMON);
      expect(deriveCardRarity('UNCOMMON')).toBe(CardRarity.UNCOMMON);
      expect(deriveCardRarity('RARE')).toBe(CardRarity.RARE);
      expect(deriveCardRarity('SUPER')).toBe(CardRarity.SUPER_RARE); // Official API uses "SUPER"
      expect(deriveCardRarity('SUPER_RARE')).toBe(CardRarity.SUPER_RARE); // LorcanaJSON format
      expect(deriveCardRarity('LEGENDARY')).toBe(CardRarity.LEGENDARY);
      expect(deriveCardRarity('EPIC')).toBe(CardRarity.EPIC);
      expect(deriveCardRarity('ENCHANTED')).toBe(CardRarity.ENCHANTED);
      expect(deriveCardRarity('ICONIC')).toBe(CardRarity.ICONIC);
      expect(deriveCardRarity('SPECIAL')).toBe(CardRarity.SPECIAL);
    });

    it('should be case insensitive', () => {
      expect(deriveCardRarity('rare')).toBe(CardRarity.RARE);
      expect(deriveCardRarity('RARE')).toBe(CardRarity.RARE);
      expect(deriveCardRarity('Rare')).toBe(CardRarity.RARE);
      expect(deriveCardRarity('super rare')).toBe(CardRarity.SUPER_RARE);
      expect(deriveCardRarity('SUPER RARE')).toBe(CardRarity.SUPER_RARE);
    });

    it('should default to COMMON for unknown rarity', () => {
      expect(deriveCardRarity('Unknown')).toBe(CardRarity.COMMON);
      expect(deriveCardRarity('')).toBe(CardRarity.COMMON);
    });
  });

  describe('normalizeSetCode', () => {
    it('should strip "set" prefix from set IDs', () => {
      expect(normalizeSetCode('set1')).toBe('1');
      expect(normalizeSetCode('set2')).toBe('2');
      expect(normalizeSetCode('set10')).toBe('10');
    });

    it('should be case insensitive', () => {
      expect(normalizeSetCode('SET1')).toBe('1');
      expect(normalizeSetCode('Set2')).toBe('2');
    });

    it('should handle codes without "set" prefix', () => {
      expect(normalizeSetCode('Q1')).toBe('Q1');
      expect(normalizeSetCode('P1')).toBe('P1');
    });

    it('should handle empty string', () => {
      expect(normalizeSetCode('')).toBe('');
    });

    it('should handle null and undefined', () => {
      expect(normalizeSetCode(null)).toBe('');
      expect(normalizeSetCode(undefined)).toBe('');
    });

    it('should handle non-string values', () => {
      expect(normalizeSetCode(123 as any)).toBe('');
      expect(normalizeSetCode({} as any)).toBe('');
    });
  });

  describe('splitArtists', () => {
    it('should split artists by " / " separator', () => {
      expect(splitArtists('John Doe / Jane Smith')).toEqual(['John Doe', 'Jane Smith']);
      expect(splitArtists('Artist One / Artist Two / Artist Three')).toEqual([
        'Artist One',
        'Artist Two',
        'Artist Three',
      ]);
    });

    it('should trim whitespace', () => {
      expect(splitArtists('  John Doe  /  Jane Smith  ')).toEqual(['John Doe', 'Jane Smith']);
    });

    it('should handle single artist', () => {
      expect(splitArtists('Solo Artist')).toEqual(['Solo Artist']);
    });

    it('should handle empty string', () => {
      expect(splitArtists('')).toEqual([]);
    });

    it('should filter out empty entries', () => {
      expect(splitArtists('Artist /  / Another')).toEqual(['Artist', 'Another']);
    });
  });

  describe('constructFullName', () => {
    it('should construct full name with subtitle', () => {
      expect(constructFullName('Mickey Mouse', 'Brave Little Tailor')).toBe(
        'Mickey Mouse - Brave Little Tailor'
      );
      expect(constructFullName('Elsa', 'Snow Queen')).toBe('Elsa - Snow Queen');
    });

    it('should return name only when no subtitle', () => {
      expect(constructFullName('Maleficent', null)).toBe('Maleficent');
      expect(constructFullName('Maleficent', undefined)).toBe('Maleficent');
      expect(constructFullName('Maleficent', '')).toBe('Maleficent');
    });

    it('should handle subtitle with only whitespace', () => {
      expect(constructFullName('Test', '   ')).toBe('Test');
    });
  });

  describe('extractStory', () => {
    it('should extract story from keywords', () => {
      expect(extractStory(['Lorcana', 'The Little Mermaid'])).toBe('The Little Mermaid');
      expect(extractStory(['Beauty and the Beast', 'Lorcana'])).toBe('Beauty and the Beast');
    });

    it('should filter out generic keywords', () => {
      expect(extractStory(['Lorcana', 'Zootropolis'])).toBe(null);
      expect(extractStory(['Lorcana'])).toBe(null);
    });

    it('should be case insensitive when filtering', () => {
      expect(extractStory(['lorcana', 'Cinderella'])).toBe('Cinderella');
      expect(extractStory(['LORCANA', 'Frozen'])).toBe('Frozen');
    });

    it('should return first valid keyword', () => {
      expect(extractStory(['Alice in Wonderland', 'Peter Pan'])).toBe('Alice in Wonderland');
    });

    it('should handle empty or null keywords', () => {
      expect(extractStory([])).toBe(null);
      expect(extractStory(null as any)).toBe(null);
    });
  });

  describe('normalizeSubtypes', () => {
    it('should normalize subtypes array', () => {
      expect(normalizeSubtypes(['Hero', 'Princess'])).toEqual(['Hero', 'Princess']);
      expect(normalizeSubtypes(['Villain'])).toEqual(['Villain']);
    });

    it('should filter out empty strings', () => {
      expect(normalizeSubtypes(['Hero', '', 'Villain'])).toEqual(['Hero', 'Villain']);
      expect(normalizeSubtypes(['', '  ', 'Valid'])).toEqual(['Valid']);
    });

    it('should handle null or undefined', () => {
      expect(normalizeSubtypes(null)).toEqual([]);
      expect(normalizeSubtypes(undefined)).toEqual([]);
    });

    it('should handle empty array', () => {
      expect(normalizeSubtypes([])).toEqual([]);
    });
  });

  describe('sortColors', () => {
    it('should sort colors in official Lorcana order', () => {
      expect(sortColors(['Steel', 'Amber'])).toEqual(['Amber', 'Steel']);
      expect(sortColors(['Ruby', 'Emerald', 'Amber'])).toEqual(['Amber', 'Emerald', 'Ruby']);
      expect(sortColors(['Sapphire', 'Amethyst', 'Steel'])).toEqual(['Amethyst', 'Sapphire', 'Steel']);
    });

    it('should handle all colors correctly', () => {
      const unsorted = ['Steel', 'Sapphire', 'Ruby', 'Emerald', 'Amethyst', 'Amber'];
      const sorted = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
      expect(sortColors(unsorted)).toEqual(sorted);
    });

    it('should handle single color', () => {
      expect(sortColors(['Amber'])).toEqual(['Amber']);
    });

    it('should handle empty array', () => {
      expect(sortColors([])).toEqual([]);
    });

    it('should not modify original array', () => {
      const original = ['Steel', 'Amber'];
      const result = sortColors(original);
      expect(original).toEqual(['Steel', 'Amber']);
      expect(result).toEqual(['Amber', 'Steel']);
    });
  });

  describe('extractCardNumberAndVariant', () => {
    it('should extract card number and variant from regular cards', () => {
      expect(extractCardNumberAndVariant('2/204 EN 1')).toEqual({ number: 2, variant: null });
      expect(extractCardNumberAndVariant('15/204 EN 1')).toEqual({ number: 15, variant: null });
      expect(extractCardNumberAndVariant('123/204 EN 2')).toEqual({ number: 123, variant: null });
    });

    it('should extract card number and variant from promo cards', () => {
      expect(extractCardNumberAndVariant('8/C1 EN 1')).toEqual({ number: 8, variant: 'c1' });
      expect(extractCardNumberAndVariant('2/P3 EN 1')).toEqual({ number: 2, variant: 'p3' });
      expect(extractCardNumberAndVariant('15/D23 EN 1')).toEqual({ number: 15, variant: 'd23' });
      expect(extractCardNumberAndVariant('4/P1 EN 1')).toEqual({ number: 4, variant: 'p1' });
    });

    it('should handle variants with numbers', () => {
      expect(extractCardNumberAndVariant('1/P123 EN 1')).toEqual({ number: 1, variant: 'p123' });
    });

    it('should return null for invalid formats', () => {
      expect(extractCardNumberAndVariant('invalid')).toBe(null);
      expect(extractCardNumberAndVariant('EN 1')).toBe(null);
      expect(extractCardNumberAndVariant('abc/204')).toBe(null);
    });

    it('should return null for empty string', () => {
      expect(extractCardNumberAndVariant('')).toBe(null);
      expect(extractCardNumberAndVariant('   ')).toBe(null);
    });

    it('should return null for null and undefined', () => {
      expect(extractCardNumberAndVariant(null)).toBe(null);
      expect(extractCardNumberAndVariant(undefined)).toBe(null);
    });

    it('should return null for non-string values', () => {
      expect(extractCardNumberAndVariant(123 as any)).toBe(null);
      expect(extractCardNumberAndVariant({} as any)).toBe(null);
    });
  });

  describe('extractCardNumber', () => {
    it('should extract card number from card_identifier', () => {
      expect(extractCardNumber('2/204 EN 1')).toBe(2);
      expect(extractCardNumber('15/204 EN 1')).toBe(15);
      expect(extractCardNumber('123/204 EN 2')).toBe(123);
    });

    it('should handle single digit numbers', () => {
      expect(extractCardNumber('1/204 EN 1')).toBe(1);
      expect(extractCardNumber('9/204 EN 1')).toBe(9);
    });

    it('should handle large numbers', () => {
      expect(extractCardNumber('204/204 EN 1')).toBe(204);
      expect(extractCardNumber('999/999 EN 10')).toBe(999);
    });

    it('should extract number from promo cards (ignoring variant)', () => {
      expect(extractCardNumber('8/C1 EN 1')).toBe(8);
      expect(extractCardNumber('2/P3 EN 1')).toBe(2);
      expect(extractCardNumber('15/D23 EN 1')).toBe(15);
    });

    it('should return null for invalid formats', () => {
      expect(extractCardNumber('invalid')).toBe(null);
      expect(extractCardNumber('EN 1')).toBe(null);
      expect(extractCardNumber('abc/204')).toBe(null);
    });

    it('should return null for empty string', () => {
      expect(extractCardNumber('')).toBe(null);
      expect(extractCardNumber('   ')).toBe(null);
    });

    it('should return null for null and undefined', () => {
      expect(extractCardNumber(null)).toBe(null);
      expect(extractCardNumber(undefined)).toBe(null);
    });

    it('should return null for non-string values', () => {
      expect(extractCardNumber(123 as any)).toBe(null);
      expect(extractCardNumber({} as any)).toBe(null);
    });
  });

  describe('mapOfficialToLorcanaSetCode', () => {
    it('should map quest codes from official to LorcanaJSON format', () => {
      expect(mapOfficialToLorcanaSetCode('quest1')).toBe('Q1');
      expect(mapOfficialToLorcanaSetCode('quest2')).toBe('Q2');
      expect(mapOfficialToLorcanaSetCode('quest10')).toBe('Q10');
    });

    it('should be case insensitive for quest codes', () => {
      expect(mapOfficialToLorcanaSetCode('QUEST1')).toBe('Q1');
      expect(mapOfficialToLorcanaSetCode('Quest2')).toBe('Q2');
    });

    it('should keep non-quest codes unchanged', () => {
      expect(mapOfficialToLorcanaSetCode('1')).toBe('1');
      expect(mapOfficialToLorcanaSetCode('2')).toBe('2');
      expect(mapOfficialToLorcanaSetCode('gateway1')).toBe('gateway1');
      expect(mapOfficialToLorcanaSetCode('10')).toBe('10');
    });
  });

  describe('mapLorcanaToOfficialSetCode', () => {
    it('should map quest codes from LorcanaJSON to official format', () => {
      expect(mapLorcanaToOfficialSetCode('Q1')).toBe('quest1');
      expect(mapLorcanaToOfficialSetCode('Q2')).toBe('quest2');
      expect(mapLorcanaToOfficialSetCode('Q10')).toBe('quest10');
    });

    it('should be case insensitive for quest codes', () => {
      expect(mapLorcanaToOfficialSetCode('q1')).toBe('quest1');
      expect(mapLorcanaToOfficialSetCode('q2')).toBe('quest2');
    });

    it('should keep non-quest codes unchanged', () => {
      expect(mapLorcanaToOfficialSetCode('1')).toBe('1');
      expect(mapLorcanaToOfficialSetCode('2')).toBe('2');
      expect(mapLorcanaToOfficialSetCode('gateway1')).toBe('gateway1');
      expect(mapLorcanaToOfficialSetCode('10')).toBe('10');
    });
  });

  describe('extractKeywordAbilitiesFromRulesText', () => {
    const keywordAbilities = ['Shift', 'Rush', 'Evasive', 'Bodyguard', 'Ward', 'Resist', 'Support'];

    it('should return empty array for null/undefined input', () => {
      expect(extractKeywordAbilitiesFromRulesText(null, keywordAbilities)).toEqual([]);
      expect(extractKeywordAbilitiesFromRulesText(undefined, keywordAbilities)).toEqual([]);
      expect(extractKeywordAbilitiesFromRulesText('', keywordAbilities)).toEqual([]);
    });

    it('should return empty array if no keyword abilities provided', () => {
      expect(extractKeywordAbilitiesFromRulesText('Shift 3 (You may pay 3...)', [])).toEqual([]);
    });

    it('should detect keyword at the beginning of text', () => {
      const text = 'Shift 3 (You may pay 3 to play this on top of one of your characters named Pocahontas.)';
      expect(extractKeywordAbilitiesFromRulesText(text, keywordAbilities)).toEqual(['Shift']);
    });

    it('should detect multiple keywords at start and after parenthesis', () => {
      const text = 'Shift 5 (You may pay 5 to play this on top of one of your characters named Pluto.) Bodyguard (This character may enter play exerted. An opposing character who challenges one of your characters must choose one with Bodyguard if able.)';
      const result = extractKeywordAbilitiesFromRulesText(text, keywordAbilities);
      expect(result).toContain('Shift');
      expect(result).toContain('Bodyguard');
      expect(result).toHaveLength(2);
    });

    it('should NOT detect keyword mentioned in explanation text', () => {
      // This text mentions "Bodyguard" but only in the explanation, not as an ability
      const text = 'SELF-PRESERVATION While you have another exerted character in play, this character can\'t be challenged.';
      expect(extractKeywordAbilitiesFromRulesText(text, keywordAbilities)).toEqual([]);
    });

    it('should NOT detect keyword mentioned inside ability description', () => {
      // "Bodyguard" appears in "must choose one with Bodyguard if able" but not as the card's ability
      const text = 'PROTECTIVE PRESENCE An opposing character who challenges one of your characters must choose one with Bodyguard if able.';
      expect(extractKeywordAbilitiesFromRulesText(text, keywordAbilities)).toEqual([]);
    });

    it('should detect keyword with number value', () => {
      const text = 'Resist +2 (Damage dealt to this character is reduced by 2.)';
      expect(extractKeywordAbilitiesFromRulesText(text, keywordAbilities)).toEqual(['Resist']);
    });

    it('should be case insensitive', () => {
      const text = 'SHIFT 3 (You may pay 3...)';
      expect(extractKeywordAbilitiesFromRulesText(text, keywordAbilities)).toEqual(['Shift']);
    });

    it('should detect Rush ability', () => {
      const text = 'Rush (This character can challenge the turn they\'re played.)';
      expect(extractKeywordAbilitiesFromRulesText(text, keywordAbilities)).toEqual(['Rush']);
    });

    it('should detect Evasive ability', () => {
      const text = 'Evasive (Only characters with Evasive can challenge this character.)';
      expect(extractKeywordAbilitiesFromRulesText(text, keywordAbilities)).toEqual(['Evasive']);
    });

    it('should detect keyword after sentence ending from named ability', () => {
      // Angel - Siren Singer: keyword comes after a named ability ending with period
      const enText = "UNDERDOG If this is your first turn and you're not the first player, you pay 1 less to play this character. Singer 3 (This character counts as cost 3 to sing songs.)";
      const enKeywords = ['Shift', 'Rush', 'Evasive', 'Bodyguard', 'Ward', 'Resist', 'Support', 'Singer'];
      expect(extractKeywordAbilitiesFromRulesText(enText, enKeywords)).toEqual(['Singer']);
    });

    it('should detect Mélomane in French after named ability', () => {
      const frText = "OUTSIDER Jouer ce personnage vous coûte 1 de moins si c'est votre premier tour et que vous n'êtes pas le premier joueur. Mélomane 3 (Ce personnage est considéré comme ayant un coût de 3 pour chanter des chansons.)";
      const frKeywords = ['Agilité', 'Mélomane', 'Rempart', 'Résistance'];
      expect(extractKeywordAbilitiesFromRulesText(frText, frKeywords)).toEqual(['Mélomane']);
    });
  });

  describe('normalizeOfficialRulesText', () => {
    it('returns empty string for null/undefined/empty', () => {
      expect(normalizeOfficialRulesText(null)).toBe('');
      expect(normalizeOfficialRulesText(undefined)).toBe('');
      expect(normalizeOfficialRulesText('')).toBe('');
    });

    it('converts symbol tokens to Unicode glyphs', () => {
      expect(normalizeOfficialRulesText('{E}, {I} {S} {L} {W}')).toBe('⟳, ⬡ ¤ ◊ ⛉');
    });

    it('converts % to newlines', () => {
      expect(normalizeOfficialRulesText('Ligne 1%Ligne 2')).toBe('Ligne 1\nLigne 2');
    });

    it('strips angle brackets around keywords, keeping the keyword text', () => {
      expect(normalizeOfficialRulesText('<Mélomane> 3')).toBe('Mélomane 3');
      expect(normalizeOfficialRulesText("<À l'unisson>")).toBe("À l'unisson");
    });

    it('uppercases backslash-delimited ability names (accent-safe)', () => {
      expect(normalizeOfficialRulesText('\\Tiens bon !\\ Lorsque...')).toBe('TIENS BON ! Lorsque...');
      expect(normalizeOfficialRulesText('\\Fidèle au groupe\\ Ce...')).toBe('FIDÈLE AU GROUPE Ce...');
    });

    it('normalizes a full set-13 multi-ability text', () => {
      const raw =
        '\\Plus grande fan\\ Jouer ce personnage vous coûte 1 {I} de moins si vous avez un personnage nommé Meilin Lee en jeu.%\\Suivre la musique\\ Jouer ce personnage vous coûte 1 {I} de moins si vous avez joué une chanson ce tour-ci.';
      expect(normalizeOfficialRulesText(raw)).toBe(
        'PLUS GRANDE FAN Jouer ce personnage vous coûte 1 ⬡ de moins si vous avez un personnage nommé Meilin Lee en jeu.\nSUIVRE LA MUSIQUE Jouer ce personnage vous coûte 1 ⬡ de moins si vous avez joué une chanson ce tour-ci.'
      );
    });

    it('feeds extractAbilitiesFromRulesText so set-13 abilities are no longer empty', () => {
      const raw =
        '\\Tiens bon !\\ Lorsque vous jouez ce personnage, choisissez l\'une de ces options.%• Option A.%• Option B.';
      const normalized = normalizeOfficialRulesText(raw);
      const abilities = extractAbilitiesFromRulesText(normalized, []);
      expect(abilities.length).toBeGreaterThan(0);
      // Ability name is uppercased and bullets stay within the same ability.
      expect(abilities[0]).toContain('TIENS BON !');
      expect(abilities[0]).toContain('• Option A.');
      expect(abilities[0]).toContain('• Option B.');
    });

    it('splits a normalized multi-ability text into several abilities', () => {
      const raw =
        '\\Plus grande fan\\ Jouer ce personnage coûte 1 {I} de moins.%\\Suivre la musique\\ Jouer ce personnage coûte 1 {I} de moins.';
      const abilities = extractAbilitiesFromRulesText(normalizeOfficialRulesText(raw), []);
      expect(abilities.length).toBe(2);
      expect(abilities[0]).toContain('PLUS GRANDE FAN');
      expect(abilities[1]).toContain('SUIVRE LA MUSIQUE');
    });
  });
});

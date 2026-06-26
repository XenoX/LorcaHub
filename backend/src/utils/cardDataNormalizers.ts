import { CardType, CardRarity } from '@prisma/client';

/**
 * Maps the Official API's inline symbol tokens to the Unicode glyphs used by
 * LorcanaJSON (the canonical format the rest of the app and the frontend expect).
 */
const OFFICIAL_SYMBOL_TOKENS: Record<string, string> = {
  '{E}': '⟳', // Exert
  '{I}': '⬡', // Ink
  '{L}': '◊', // Lore
  '{S}': '¤', // Strength
  '{W}': '⛉', // Willpower
};

/**
 * Normalizes the Official Ravensburger API `rules_text` dialect into the canonical
 * LorcanaJSON format that the ability extractors and the frontend renderer expect.
 *
 * The Official API is used as a fallback when LorcanaJSON has no data yet for a card
 * (e.g. a freshly released set). Its dialect differs from LorcanaJSON:
 * - `{E} {I} {L} {S} {W}` symbol tokens  → Unicode glyphs `⟳ ⬡ ◊ ¤ ⛉`
 * - `%` line separators                  → `\n`
 * - `<Keyword>` angle-bracket keywords   → bare keyword (kept as-is, highlighted later)
 * - `\Ability name\` backslash-delimited → UPPERCASE name (accent-preserving)
 *
 * After normalization the text is structurally identical to older sets, so
 * extractAbilitiesFromRulesText / extractKeywordAbilitiesFromRulesText and the
 * frontend renderer work without changes.
 */
export function normalizeOfficialRulesText(rulesText?: string | null): string {
  if (!rulesText || typeof rulesText !== 'string') {
    return '';
  }

  let normalized = rulesText;

  // 1. Symbol tokens → Unicode glyphs
  for (const [token, glyph] of Object.entries(OFFICIAL_SYMBOL_TOKENS)) {
    normalized = normalized.split(token).join(glyph);
  }

  // 2. Line separator
  normalized = normalized.replace(/%/g, '\n');

  // 3. Strip angle brackets around keywords, keep the keyword text
  normalized = normalized.replace(/<([^<>]+)>/g, '$1');

  // 4. Uppercase backslash-delimited ability names (accent-safe)
  normalized = normalized.replace(/\\([^\\]+)\\/g, (_match, name: string) =>
    name.toLocaleUpperCase()
  );

  return normalized;
}

/**
 * Derives coreAllowed flag from official API's set_rotation_state
 */
export function deriveCoreAllowed(rotationState?: string | null): boolean {
  return rotationState === 'CoreConstructed';
}

/**
 * Derives infinityAllowed flag from official API's set_rotation_state
 * Cards allowed in Core are also allowed in Infinity
 */
export function deriveInfinityAllowed(rotationState?: string | null): boolean {
  return rotationState === 'InfinityConstructed' || rotationState === 'CoreConstructed';
}

/**
 * Converts a string to title case (first letter of each word capitalized)
 */
function toTitleCase(str: string): string {
  return str
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Normalizes card name casing
 * - All uppercase names (MICKEY) -> Title case (Mickey)
 * - All lowercase names (microrobots) -> Title case (Microrobots)
 * - Mixed case names are left as-is (Mickey Mouse stays Mickey Mouse)
 */
export function normalizeCardName(name: string): string {
  if (!name) return name;

  // Check if name is all uppercase or all lowercase (ignoring non-letter characters)
  const letters = name.replace(/[^a-zA-ZÀ-ÿ]/g, '');
  const isAllUppercase = letters.length > 0 && letters === letters.toUpperCase();
  const isAllLowercase = letters.length > 0 && letters === letters.toLowerCase();

  if (isAllUppercase || isAllLowercase) {
    return toTitleCase(name);
  }

  return name;
}

/**
 * Normalizes color from official API format (AMBER) to our format (Amber)
 */
export function normalizeColor(apiColor: string): string {
  const colorMap: Record<string, string> = {
    'AMBER': 'Amber',
    'AMETHYST': 'Amethyst',
    'EMERALD': 'Emerald',
    'RUBY': 'Ruby',
    'SAPPHIRE': 'Sapphire',
    'STEEL': 'Steel',
  };
  return colorMap[apiColor] || apiColor;
}

/**
 * Normalizes array of colors from official API format
 */
export function normalizeColors(apiColors: string[]): string[] {
  return apiColors.map(normalizeColor);
}

/**
 * Derives CardType from official API category
 */
export function deriveCardType(category: string): CardType {
  const typeMap: Record<string, CardType> = {
    'characters': CardType.CHARACTER,
    'actions': CardType.ACTION,
    'items': CardType.ITEM,
    'locations': CardType.LOCATION,
    'songs': CardType.ACTION, // Songs are treated as actions
  };
  return typeMap[category.toLowerCase()] || CardType.CHARACTER;
}

/**
 * Derives CardRarity from official API rarity string
 * Handles both formats: "RARE", "Rare", "Super Rare", "SUPER_RARE", "SUPER"
 */
export function deriveCardRarity(apiRarity: string): CardRarity {
  // Normalize to uppercase and replace spaces/underscores
  const normalized = apiRarity.toUpperCase().replace(/[\s_]/g, '_');

  const rarityMap: Record<string, CardRarity> = {
    'COMMON': CardRarity.COMMON,
    'UNCOMMON': CardRarity.UNCOMMON,
    'RARE': CardRarity.RARE,
    'SUPER': CardRarity.SUPER_RARE, // Official API format
    'SUPER_RARE': CardRarity.SUPER_RARE, // LorcanaJSON format
    'LEGENDARY': CardRarity.LEGENDARY,
    'EPIC': CardRarity.EPIC,
    'ENCHANTED': CardRarity.ENCHANTED,
    'ICONIC': CardRarity.ICONIC,
    'SPECIAL': CardRarity.SPECIAL,
  };

  return rarityMap[normalized] || CardRarity.COMMON;
}

/**
 * Normalizes set code from official API format (set1) to our format (1)
 * Keeps quest/gateway prefixes as-is (quest1, gateway1, etc.)
 */
export function normalizeSetCode(apiSetId: string | undefined | null): string {
  if (!apiSetId || typeof apiSetId !== 'string') {
    return '';
  }
  // Strip "set" prefix first
  let normalized = apiSetId.replace(/^set/i, '');

  // Convert quest1 → Q1, quest2 → Q2
  const questMatch = normalized.match(/^quest(\d+)$/i);
  if (questMatch) {
    return `Q${questMatch[1]}`;
  }

  return normalized;
}

/**
 * Selects the primary set code from an array of card_sets
 * Prioritizes original sets (starting with "set") over quest/gateway sets
 * This prevents reprints from being assigned to quest sets instead of their original set
 */
export function selectPrimarySetCode(cardSets: string[] | undefined | null): string {
  if (!cardSets || cardSets.length === 0) {
    return '';
  }

  // Find a set starting with "set" (original sets like set1, set2, etc.)
  const originalSet = cardSets.find(s => s.toLowerCase().startsWith('set'));
  if (originalSet) {
    return normalizeSetCode(originalSet);
  }

  // Fallback to first set in array
  return normalizeSetCode(cardSets[0]);
}

/**
 * Maps Official API set codes to LorcanaJSON set codes
 * Official: quest1, quest2, gateway1 → LorcanaJSON: Q1, Q2, gateway1
 */
export function mapOfficialToLorcanaSetCode(officialSetCode: string): string {
  // quest1 → Q1, quest2 → Q2
  const questMatch = officialSetCode.match(/^quest(\d+)$/i);
  if (questMatch) {
    return `Q${questMatch[1]}`;
  }

  // All other sets remain the same (1, 2, 3, gateway1, etc.)
  return officialSetCode;
}

/**
 * Maps LorcanaJSON set codes to Official API set codes
 * LorcanaJSON: Q1, Q2 → Official: quest1, quest2
 */
export function mapLorcanaToOfficialSetCode(lorcanaSetCode: string): string {
  // Q1 → quest1, Q2 → quest2
  const questMatch = lorcanaSetCode.match(/^Q(\d+)$/i);
  if (questMatch) {
    return `quest${questMatch[1]}`;
  }

  // All other sets remain the same (1, 2, 3, gateway1, etc.)
  return lorcanaSetCode;
}

/**
 * Splits artist string from official API format ("Artist1 / Artist2") to array
 */
export function splitArtists(authorString: string): string[] {
  if (!authorString) return [];
  return authorString.split(' / ').map(a => a.trim()).filter(a => a.length > 0);
}

/**
 * Constructs full card name from name and subtitle
 */
export function constructFullName(name: string, subtitle?: string | null): string {
  if (!subtitle || subtitle.trim() === '') {
    return name;
  }
  return `${name} - ${subtitle}`;
}

/**
 * Extracts story from keywords array (filters out generic keywords like "Lorcana")
 */
export function extractStory(keywords: string[]): string | null {
  if (!keywords || keywords.length === 0) return null;

  // Filter out generic keywords
  const genericKeywords = ['Lorcana', 'Zootropolis'];
  const filteredKeywords = keywords.filter(k =>
    !genericKeywords.some(generic => k.toLowerCase().includes(generic.toLowerCase()))
  );

  return filteredKeywords.length > 0 ? filteredKeywords[0] : null;
}

/**
 * Normalizes subtypes array from official API
 */
export function normalizeSubtypes(apiSubtypes?: string[] | null): string[] {
  if (!apiSubtypes) return [];
  return apiSubtypes.filter(s => s && s.trim().length > 0);
}

/**
 * Sorts colors according to official Lorcana color order
 * Order: Amber, Amethyst, Emerald, Ruby, Sapphire, Steel
 */
export function sortColors(colors: string[]): string[] {
  const colorOrder = ['Amber', 'Amethyst', 'Emerald', 'Ruby', 'Sapphire', 'Steel'];
  return [...colors].sort((a, b) => {
    const indexA = colorOrder.indexOf(a);
    const indexB = colorOrder.indexOf(b);
    return indexA - indexB;
  });
}

/**
 * Extracts card number and variant from card_identifier
 * Formats:
 * - "2/204 EN 1" → { number: 2, variant: null } (regular card)
 * - "8/C1 EN 1" → { number: 8, variant: "c1" } (promo card)
 * - "2/P3 EN 1" → { number: 2, variant: "p3" } (promo card)
 * - "15/D23 EN 1" → { number: 15, variant: "d23" } (promo card)
 * - "1TFC EN 1/P1" → { number: 1, variant: "p1" } (TFC promo special format)
 * @param cardIdentifier - Card identifier from official API
 * @returns Object with number and variant, or null if invalid format
 */
export function extractCardNumberAndVariant(cardIdentifier?: string | null): { number: number; variant: string | null } | null {
  if (!cardIdentifier || typeof cardIdentifier !== 'string') {
    return null;
  }

  // Special format for TFC promos: "1TFC EN 1/P1" or "1TFC EN 2/P1"
  // Extract the part after "EN " which contains "number/variant"
  const tfcMatch = cardIdentifier.match(/TFC\s+EN\s+(\d+)\/([A-Z0-9]+)/i);
  if (tfcMatch && tfcMatch[1] && tfcMatch[2]) {
    const number = parseInt(tfcMatch[1], 10);
    const variantCode = tfcMatch[2];

    // Variant code should always be present in this format
    const variant = variantCode.toLowerCase();
    return { number, variant };
  }

  // Parse standard format: "2/204 EN 1" or "8/C1 EN 1"
  // Capture: number before slash, then either a number or alphanumeric after slash
  const match = cardIdentifier.match(/^(\d+)\/([A-Z0-9]+)\s/i);
  if (match && match[1] && match[2]) {
    const number = parseInt(match[1], 10);
    const afterSlash = match[2];

    // If afterSlash is purely numeric, it's the total count (regular card, no variant)
    // If it contains letters, it's a variant code (promo card)
    const isNumericOnly = /^\d+$/.test(afterSlash);
    const variant = isNumericOnly ? null : afterSlash.toLowerCase();

    return { number, variant };
  }

  return null;
}

/**
 * Extracts card number from card_identifier (legacy function, kept for compatibility)
 * Format: "2/204 EN 1" → 2
 * @param cardIdentifier - Card identifier from official API (e.g., "2/204 EN 1")
 * @returns Card number in the set
 */
export function extractCardNumber(cardIdentifier?: string | null): number | null {
  const result = extractCardNumberAndVariant(cardIdentifier);
  return result ? result.number : null;
}

/**
 * Normalizes CardMarket URLs to fix known inconsistencies from data sources
 * Fixes issues like "The-Reign-of-Jafar" → "Reign-of-Jafar"
 * @param url - CardMarket URL from LorcanaJSON
 * @returns Normalized URL or null
 */
export function normalizeCardMarketUrl(url: string | null): string | null {
  if (!url) return null;

  // Known expansion slug fixes (incorrect → correct)
  const expansionFixes: Record<string, string> = {
    'The-Reign-of-Jafar': 'Reign-of-Jafar',
  };

  let normalizedUrl = url;
  for (const [incorrect, correct] of Object.entries(expansionFixes)) {
    normalizedUrl = normalizedUrl.replace(incorrect, correct);
  }

  return normalizedUrl;
}

/**
 * Extracts abilities from official API rules_text
 * Parses text to find ability patterns:
 * - Keyword abilities (Shift, Rush, etc.) with their translations - only at valid positions
 * - UPPERCASE ability names followed by description
 *
 * @param rulesText - Rules text from official API
 * @param keywordAbilities - Array of keyword ability names for the current language (from Ability table)
 * @returns Array of ability strings
 */
export function extractAbilitiesFromRulesText(
  rulesText: string | null | undefined,
  keywordAbilities: string[] = []
): string[] {
  if (!rulesText || typeof rulesText !== 'string' || rulesText.trim() === '') {
    return [];
  }

  const abilities: string[] = [];
  // Positions where keywords appear (for overlap checking only)
  const keywordCoveredPositions: { start: number; end: number }[] = [];
  // Positions where abilities start (for text splitting)
  const abilitySplitPositions: { start: number; end: number }[] = [];

  // 1. Find ALL keyword ability occurrences (for overlap checking)
  // Keywords mid-sentence (like "gagne Résistance +2") should NOT create split points
  if (keywordAbilities.length > 0) {
    const sortedKeywords = [...keywordAbilities].sort((a, b) => b.length - a.length);

    for (const keyword of sortedKeywords) {
      const escapedKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // Match keyword followed by optional number and optional parentheses
      const pattern = new RegExp(
        `\\b(${escapedKeyword})\\s*(\\+?\\d+)?\\s*(\\([^)]+\\))?`,
        'gi'
      );

      let match;
      while ((match = pattern.exec(rulesText)) !== null) {
        const isOverlapping = keywordCoveredPositions.some(
          pos => match!.index >= pos.start && match!.index < pos.end
        );
        if (!isOverlapping) {
          keywordCoveredPositions.push({
            start: match.index,
            end: match.index + match[0].length
          });

          // Only create split points for keywords at VALID ability positions:
          // - At the very beginning of text
          // - After closing parenthesis )
          // - After sentence ending (. or !)
          const isAtStart = match.index === 0;
          const isAfterParen = match.index > 0 && /\)\s*$/.test(rulesText.substring(0, match.index));
          const isAfterSentence = match.index > 0 && /[.!]\s*$/.test(rulesText.substring(0, match.index));

          if (isAtStart || isAfterParen || isAfterSentence) {
            abilitySplitPositions.push({
              start: match.index,
              end: match.index + match[0].length
            });
          }
        }
      }
    }
  }

  // 2. Find UPPERCASE ability names (e.g., "BRING YOUR FRIENDS When...", "BIEN VISÉ Une fois...")
  // Strategy: Find sequences of fully-uppercase words until we hit a mixed-case word
  // An uppercase word is one where ALL letters are uppercase
  // Unicode ranges: A-Z, À-Ö, Ø-Þ, plus Œ (U+0152) for French ligature
  const words = rulesText.split(/(\s+)/); // Split but keep whitespace
  let i = 0;

  // Regex patterns for letter detection (including Œœ ligatures)
  const allLettersPattern = /[^a-zA-ZÀ-ÖØ-öø-ÿŒœ]/g;
  const uppercaseOnlyPattern = /^[A-ZÀ-ÖØ-ÞŒ]+$/;

  // Helper to check if a word is fully uppercase with minimum letter count
  const isWordFullyUppercase = (w: string, minLetters: number): boolean => {
    const letters = w.replace(allLettersPattern, '');
    return letters.length >= minLetters && uppercaseOnlyPattern.test(letters);
  };

  // Helper to find the next non-whitespace word index
  const findNextWordIndex = (startIdx: number): number => {
    let idx = startIdx;
    while (idx < words.length && /^\s*$/.test(words[idx])) {
      idx++;
    }
    return idx;
  };

  // Track current position in rulesText (avoids indexOf bugs with repeated words)
  let currentTextPos = 0;

  while (i < words.length) {
    const word = words[i];

    // Skip whitespace but track position
    if (/^\s*$/.test(word)) {
      currentTextPos += word.length;
      i++;
      continue;
    }

    // Check if this word could start an ability name
    // - 3+ letters: can start by itself
    // - 2 letters: can only start if followed by another uppercase word (e.g., "MI DISPIACE")
    const letters = word.replace(allLettersPattern, '');
    const isLongUppercase = letters.length >= 3 && uppercaseOnlyPattern.test(letters);
    const isShortUppercase = letters.length === 2 && uppercaseOnlyPattern.test(letters);

    let canStartAbility = isLongUppercase;

    // For short uppercase words (2 letters), check if followed by another uppercase word
    if (isShortUppercase && !canStartAbility) {
      const nextWordIdx = findNextWordIndex(i + 1);
      if (nextWordIdx < words.length) {
        const nextWord = words[nextWordIdx];
        // If next word is also uppercase with 2+ letters, this short word can start an ability
        if (isWordFullyUppercase(nextWord, 2)) {
          canStartAbility = true;
        }
      }
    }

    if (canStartAbility) {
      // Start collecting uppercase words - use tracked position
      const startIndex = currentTextPos;

      let abilityWords = [word];
      let j = i + 1;
      let tempTextPos = currentTextPos + word.length;

      // Continue collecting consecutive uppercase words
      while (j < words.length) {
        const nextWord = words[j];

        // Skip whitespace but track position
        if (/^\s*$/.test(nextWord)) {
          tempTextPos += nextWord.length;
          j++;
          continue;
        }

        // Continue if word is uppercase (1+ letters for continuation)
        if (isWordFullyUppercase(nextWord, 1)) {
          abilityWords.push(nextWord);
          tempTextPos += nextWord.length;
          j++;
        } else {
          break;
        }
      }

      // We found one or more uppercase words
      const abilityName = abilityWords.join(' ').trim();

      // Must have at least 3 uppercase letters total in the ability name
      if (/[A-ZÀ-ÖØ-ÞŒ]{3,}/.test(abilityName)) {
        // Check if this position is already covered by a keyword
        const isOverlapping = keywordCoveredPositions.some(
          pos => startIndex >= pos.start && startIndex < pos.end
        );
        if (!isOverlapping) {
          abilitySplitPositions.push({
            start: startIndex,
            end: rulesText.length
          });
        }
      }

      currentTextPos = tempTextPos;
      i = j;
    } else {
      currentTextPos += word.length;
      i++;
    }
  }

  // 3. Sort positions and extract ability texts
  if (abilitySplitPositions.length > 0) {
    // Sort by start position
    abilitySplitPositions.sort((a, b) => a.start - b.start);

    // Adjust end positions and extract texts
    for (let i = 0; i < abilitySplitPositions.length; i++) {
      const current = abilitySplitPositions[i];
      const next = abilitySplitPositions[i + 1];

      // End at the next ability's start, or at the end of text
      const endPos = next ? next.start : rulesText.length;
      const abilityText = rulesText.substring(current.start, endPos).trim();

      if (abilityText) {
        abilities.push(abilityText);
      }
    }
  } else if (rulesText.trim()) {
    // No patterns found - check if text starts with uppercase ability name or keyword
    const startsWithUppercase = /^[A-ZÀ-ÖØ-Þ][A-ZÀ-ÖØ-Þ\s'',.]+?\s+[A-Za-zÀ-öø-ÿ(]/.test(rulesText);
    const startsWithKeyword = keywordAbilities.some(kw =>
      rulesText.toLowerCase().startsWith(kw.toLowerCase())
    );

    if (startsWithUppercase || startsWithKeyword) {
      abilities.push(rulesText.trim());
    }
  }

  return abilities;
}

/**
 * Extracts keyword abilities from rules text
 * Used to populate keywordAbilities field when LorcanaJSON is not available
 *
 * Detects keywords that appear ONLY at valid "ability start" positions:
 * - At the very beginning of rules_text: "Shift 3 (...)"
 * - After closing parenthesis: "Shift 5 (...) Bodyguard (...)"
 * - After a sentence ending: "OUTSIDER ... premier joueur. Mélomane 3 (...)"
 *
 * NOT detected when mentioned mid-sentence (e.g., "gains Resist +2" is a mention, not an ability)
 * NOT detected when mentioned inside parentheses (explanations)
 *
 * @param rulesText - Rules text from official API
 * @param keywordAbilities - Array of keyword ability names for the current language
 * @returns Array of keyword abilities found
 */
export function extractKeywordAbilitiesFromRulesText(
  rulesText: string | null | undefined,
  keywordAbilities: string[] = []
): string[] {
  if (!rulesText || typeof rulesText !== 'string' || rulesText.trim() === '') {
    return [];
  }

  if (keywordAbilities.length === 0) {
    return [];
  }

  const foundKeywords: string[] = [];

  // Sort keywords by length descending to match longer ones first
  const sortedKeywords = [...keywordAbilities].sort((a, b) => b.length - a.length);

  // Word boundary pattern that works with Unicode/accented characters
  // Matches: space, parenthesis, digit, end of string, or common punctuation
  const wordEndPattern = '(?=[\\s(\\d]|$)';

  for (const keyword of sortedKeywords) {
    if (foundKeywords.includes(keyword)) continue;

    const escapedKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // Pattern 1: Keyword at the very beginning of the text
    const startsWithPattern = new RegExp(`^${escapedKeyword}${wordEndPattern}`, 'i');
    if (startsWithPattern.test(rulesText)) {
      foundKeywords.push(keyword);
      continue;
    }

    // Pattern 2: Keyword after closing parenthesis (another keyword's explanation)
    const afterParenPattern = new RegExp(`\\)\\s+${escapedKeyword}${wordEndPattern}`, 'i');
    if (afterParenPattern.test(rulesText)) {
      foundKeywords.push(keyword);
      continue;
    }

    // Pattern 3: Keyword after sentence ending (named ability ends with . or !)
    const afterSentencePattern = new RegExp(`[.!]\\s+${escapedKeyword}${wordEndPattern}`, 'i');
    if (afterSentencePattern.test(rulesText)) {
      foundKeywords.push(keyword);
      continue;
    }

    // Pattern 4: Keyword after a digit and whitespace (e.g., "Shift 5 Evasive", "Alter 5 Insaisissable")
    const afterDigitPattern = new RegExp(`\\d\\s+${escapedKeyword}${wordEndPattern}`, 'i');
    if (afterDigitPattern.test(rulesText)) {
      foundKeywords.push(keyword);
      continue;
    }

    // Pattern 5: Keyword after a comma (e.g., "Trasformazione 5 , Sfuggente")
    const afterCommaPattern = new RegExp(`,\\s*${escapedKeyword}${wordEndPattern}`, 'i');
    if (afterCommaPattern.test(rulesText)) {
      foundKeywords.push(keyword);
    }
  }

  return foundKeywords;
}

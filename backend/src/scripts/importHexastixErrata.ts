/**
 * Import French card errata from https://hexastix.github.io/lorcana-errata/
 *
 * The site is a static page with all entries embedded as a `const cards = [...]`
 * JS array literal inside an inline <script> tag (no JSON/XHR endpoint exists).
 * This script fetches the page, extracts that array, maps each entry to our
 * Errata schema, resolves the linked Card by (setCode, number), and creates
 * any Errata not already imported (matched on cardId + language + correctedText,
 * so the script is safe to re-run as the source site adds new entries).
 *
 * Usage: npm run import:errata  (or: npx tsx src/scripts/importHexastixErrata.ts)
 */
import vm from 'node:vm';
import { prisma } from '../config/database';
import { ErrataTextType } from '@prisma/client';

const SOURCE_URL = 'https://hexastix.github.io/lorcana-errata/';
const SOURCE_LANGUAGE = 'fr';

interface HexastixCard {
  filters: string;
  name: string;
  version: string;
  sorting: string;
  image: string;
  incorrectText: string;
  correctedText: string;
  officialCorrection: string;
  number: string; // e.g. "4/204 · FR · 1"
}

const TEXT_TYPE_TOKENS: Record<string, ErrataTextType> = {
  nom: ErrataTextType.NAME,
  classification: ErrataTextType.CLASSIFICATION,
  effet: ErrataTextType.EFFECT,
  capacite: ErrataTextType.ABILITY,
  rappel: ErrataTextType.KEYWORD_REMINDER,
  lore: ErrataTextType.LORE_VALUE,
  ambiance: ErrataTextType.FLAVOR_TEXT,
};

/**
 * Strip the HTML markup the site uses (<mark>, <i>, <img>, <br>, ...), keep
 * plain text. Tag-agnostic (strips any tag, not just the ones seen so far) so
 * unanticipated markup doesn't leak through as literal text.
 *
 * Some entries (e.g. Lore value corrections) represent the value entirely as
 * repeated stat icons with no surrounding text (e.g. two <img src=".../L.svg">
 * meaning "2 Lore"). Stripping those blindly would leave an empty string with
 * no diff to show, so when the whole string is nothing but icon tags, collapse
 * it to the icon count instead (e.g. "2").
 */
function cleanText(html: string): string {
  // <br> carries no text of its own - convert to a space before generic tag
  // stripping so words on either side of it don't get glued together.
  const withBreaks = html.replace(/<br\s*\/?>/gi, ' ');

  const imgMatches = withBreaks.match(/<img[^>]*>/g);
  const textWithoutAnyTags = withBreaks.replace(/<[^>]+>/g, '').trim();
  if (imgMatches && textWithoutAnyTags === '') {
    return String(imgMatches.length);
  }

  return withBreaks
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchCards(): Promise<HexastixCard[]> {
  const res = await fetch(SOURCE_URL);
  if (!res.ok) throw new Error(`Failed to fetch ${SOURCE_URL}: ${res.status}`);
  const html = await res.text();

  const match = html.match(/const cards = (\[[\s\S]*?\n\s*\]);/);
  if (!match) throw new Error('Could not find `const cards = [...]` in the page — site structure may have changed.');

  const context = vm.createContext({});
  const cards = vm.runInContext(match[1], context) as HexastixCard[];
  return cards;
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');

  console.log(`Fetching ${SOURCE_URL}...`);
  const cards = await fetchCards();
  console.log(`Found ${cards.length} entries.`);

  let created = 0;
  let skippedExisting = 0;
  let skippedNoMatch = 0;
  const unmatched: string[] = [];

  for (const entry of cards) {
    const tokens = entry.filters.split(/\s+/);

    const setToken = tokens.find((t) => /^set\d+$/.test(t));
    const setCode = setToken ? setToken.replace('set', '') : null;

    const numberMatch = entry.number.match(/^(\d+)\/\d+/);
    const cardNumber = numberMatch ? parseInt(numberMatch[1], 10) : null;

    if (!setCode || !cardNumber) {
      unmatched.push(`${entry.name} ${entry.version} (${entry.number}) — could not parse setCode/number`);
      skippedNoMatch++;
      continue;
    }

    const card = await prisma.card.findFirst({
      where: { setCode, number: cardNumber, OR: [{ variant: null }, { variant: '' }] },
      select: { id: true },
    });

    if (!card) {
      unmatched.push(`${entry.name} ${entry.version} — no Card found for setCode=${setCode} number=${cardNumber}`);
      skippedNoMatch++;
      continue;
    }

    const textTypeToken = tokens.find((t) => t in TEXT_TYPE_TOKENS);
    const textType = textTypeToken ? TEXT_TYPE_TOKENS[textTypeToken] : ErrataTextType.OTHER;

    const isOfficial = !tokens.includes('correction-aucune');
    const gameplayImpact = tokens.includes('impact-oui');

    const originalText = cleanText(entry.incorrectText);
    const correctedText = cleanText(entry.correctedText);
    const notes = isOfficial ? entry.officialCorrection : null;

    // Idempotency guard: skip if this exact correction is already imported for this card.
    const existing = await prisma.errata.findFirst({
      where: {
        language: SOURCE_LANGUAGE,
        correctedText,
        cards: { some: { cardId: card.id } },
      },
      select: { id: true },
    });

    if (existing) {
      skippedExisting++;
      continue;
    }

    console.log(`${dryRun ? '[dry-run] would create' : 'Creating'}: ${entry.name}${entry.version ? ' - ' + entry.version : ''} (set ${setCode} #${cardNumber}) [${textType}]`);

    if (!dryRun) {
      await prisma.errata.create({
        data: {
          language: SOURCE_LANGUAGE,
          textType,
          originalText,
          correctedText,
          isOfficial,
          gameplayImpact,
          sourceUrl: SOURCE_URL,
          notes,
          cards: { create: [{ cardId: card.id }] },
        },
      });
    }
    created++;
  }

  console.log('\n--- Summary ---');
  console.log(`Created: ${created}${dryRun ? ' (dry-run, nothing written)' : ''}`);
  console.log(`Already imported (skipped): ${skippedExisting}`);
  console.log(`Could not match a Card (skipped): ${skippedNoMatch}`);
  if (unmatched.length > 0) {
    console.log('\nUnmatched entries:');
    unmatched.forEach((u) => console.log(`  - ${u}`));
  }

  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});

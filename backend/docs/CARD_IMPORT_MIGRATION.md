# Card Import Migration Guide

## Overview

LorcaHub has migrated from using exclusively LorcanaJSON to supporting multiple data sources, including the official Ravensburger Lorcana API. This guide explains the new import system and how to use it.

## Data Sources

### 1. LorcanaJSON
- **URL**: `https://lorcanajson.org/files/current/{lang}/allCards.json`
- **Pros**:
  - High-quality images
  - Structured abilities and keyword data
  - CardMarket integration
  - Release/prerelease dates
- **Cons**:
  - May have fewer cards than official API
  - Community-maintained (potential delays)

### 2. Official Ravensburger Lorcana API
- **URL**: `https://api.lorcana.ravensburger.com/v3/catalog/{lang}`
- **Pros**:
  - Authoritative source from Ravensburger
  - Complete card catalog (MORE cards than LorcanaJSON)
  - Format legality (Core/Infinity) from `set_rotation_state`
  - Language-specific card identifiers
- **Cons**:
  - Lower quality images (thumbnail fallback)
  - No structured ability data
  - No CardMarket URLs
  - Missing some date information

### 3. Merged Mode (Recommended)
- **Best of both worlds**: Combines data from both sources
- **Image Priority**: LorcanaJSON > Official detail > Official thumbnail
- **Format Legality**: Official API (more authoritative)
- **Dates/CardMarket**: LorcanaJSON only
- **Abilities/Keywords**: LorcanaJSON only

## Schema Changes

### New Fields in `CardTranslation`

Two new language-specific fields have been added:

```prisma
model CardTranslation {
  // ... existing fields

  // Official API metadata (language-specific)
  cardIdentifier String? // Human-readable reference (e.g., "1/204 EN 10")
  thumbnailUrl   String? // Low-quality fallback image URL

  // ... rest of model
}
```

**Important**: These fields are in `CardTranslation` (not `Card`) because they are language-specific.

## Usage

### NPM Scripts

```bash
# Default (merged mode)
npm run import:cards

# Explicit modes
npm run import:cards:lorcanajson   # LorcanaJSON only
npm run import:cards:official      # Official API only (not yet fully implemented)
npm run import:cards:merged        # Merged mode (default)

# Production modes
npm run import:cards:prod
npm run import:cards:lorcanajson:prod
npm run import:cards:official:prod
npm run import:cards:merged:prod
```

### CLI Flags

You can also use the CLI directly:

```bash
# Default (merged)
tsx src/scripts/importCards.ts

# Specify source
tsx src/scripts/importCards.ts --source lorcanajson
tsx src/scripts/importCards.ts --source official
tsx src/scripts/importCards.ts --source merged

# Short form
tsx src/scripts/importCards.ts -s lorcanajson
```

## Architecture

### Core Components

#### 1. Data Normalizers (`src/utils/cardDataNormalizers.ts`)

Converts API-specific formats to LorcaHub schema:

```typescript
// Format legality
deriveCoreAllowed(rotationState)      // "CoreConstructed" → true
deriveInfinityAllowed(rotationState)  // "InfinityConstructed" → true

// Color normalization
normalizeColor("AMBER")                // → "Amber"
sortColors(["Steel", "Amber"])         // → ["Amber", "Steel"]

// Type/Rarity conversion
deriveCardType("characters")           // → CardType.CHARACTER
deriveCardRarity("Super Rare")         // → CardRarity.SUPER_RARE

// Set code normalization
normalizeSetCode("set1")               // → "1"

// Artist handling
splitArtists("John / Jane")            // → ["John", "Jane"]

// Name construction
constructFullName("Elsa", "Snow Queen") // → "Elsa - Snow Queen"

// Story extraction
extractStory(["Lorcana", "Frozen"])    // → "Frozen"
```

#### 2. Image Selector (`src/services/cards/ImageSelector.ts`)

Prioritizes image sources by quality:

```typescript
selectBestImage({
  lorcanaJsonImageUrl: "https://lorcanajson.com/card.jpg",   // Priority 1
  officialDetailImageUrl: "https://official.com/detail.jpg", // Priority 2
  officialThumbnailUrl: "https://official.com/thumb.jpg"     // Priority 3 (fallback)
})
// Returns: { imageUrl, imageFoilUrl, thumbnailUrl, source }
```

**Image Priority Logic**:
1. **LorcanaJSON**: Best quality, includes foil variants
2. **Official Detail**: Good quality from official API
3. **Official Thumbnail**: Lower quality fallback

#### 3. Card Data Merger (`src/services/cards/CardDataMerger.ts`)

Intelligently merges data from both sources:

```typescript
mergeCardData(
  officialCard,     // From Official API (base)
  lorcanaCard,      // From LorcanaJSON (enrichment)
  category,         // Card type category
  officialSet,      // Set data from Official API
  lorcanaSet,       // Set data from LorcanaJSON
  allLanguagesOfficial,
  allLanguagesLorcana
)
// Returns: MergedCardData with all translations
```

**Merge Strategy**:
- **Base**: Official API (more complete card list)
- **Enrichment**: LorcanaJSON (better metadata)
- **Images**: Prioritize LorcanaJSON quality
- **Format Legality**: From Official API's `set_rotation_state`
- **Dates**: Prefer LorcanaJSON accuracy
- **CardMarket**: LorcanaJSON only

#### 4. Import Scripts

- **`importCards.ts`**: Main entry point with CLI routing
- **`importCardsOfficial.ts`**: Pure Official API import
- **Card merger** (TODO): Full merged import implementation

## Data Mapping

### Official API → LorcaHub Schema

| Official API Field | LorcaHub Field | Notes |
|-------------------|----------------|-------|
| `culture_invariant_id` | `globalId` | Unique card ID |
| `card_set_id` | `setCode` | Normalized (strip "set" prefix) |
| `card_number` | `number` | Card number in set |
| `name` | `name` | Card name |
| `subtitle` | `version` | Card subtitle/version |
| `magic_ink_colors` | `colors` | Normalized and sorted |
| `ink_cost` | `cost` | Ink cost |
| `inkwell` | `inkwell` | Inkable flag |
| `type` | `type` | Character/Action/Item/Location |
| `rarity` | `rarity` | Card rarity |
| `strength` | `strength` | Character strength |
| `willpower` | `willpower` | Character willpower |
| `lore_value` | `lore` | Lore value |
| `move_cost` | `moveCost` | Location move cost |
| `body_text` | `text` | Rules text |
| `flavor_text` | `flavorText` | Flavor text |
| `author` | `artists` | Split by " / " |
| `subtypes` | `subtypes` | Character subtypes |
| `identifier` | `cardIdentifier` | "1/204 EN 10" format |
| `image_urls.thumbnail_url` | `thumbnailUrl` | Low-quality fallback |
| `variants[0].detail_image_url` | `imageUrl` | High-quality image |
| `set_rotation_state` | `coreAllowed`, `infinityAllowed` | Format legality |

### Set Rotation States

| Rotation State | Core Allowed | Infinity Allowed |
|---------------|--------------|------------------|
| `CoreConstructed` | ✅ true | ❌ false |
| `InfinityConstructed` | ❌ false | ✅ true |
| Other | ❌ false | ❌ false |

## Testing

All new utilities and services have comprehensive test coverage:

```bash
# Run all tests
npm test

# Run specific test suites
npm test cardDataNormalizers
npm test ImageSelector
npm test CardDataMerger
```

### Test Files

- `src/utils/cardDataNormalizers.test.ts` (78 tests)
- `src/services/cards/ImageSelector.test.ts` (31 tests)
- `src/services/cards/CardDataMerger.test.ts` (15 tests)

## Migration Steps

### 1. Database Migration

The schema changes are already applied via Prisma migration:

```bash
npx prisma migrate dev
```

Migration file: `20251029114647_add_card_translation_official_fields`

### 2. Initial Import

For a fresh database:

```bash
# Use merged mode (recommended)
npm run import:cards:merged
```

For existing database (update with new fields):

```bash
# Re-import with merged data
npm run import:cards:merged
```

### 3. Verify Import

Check that new fields are populated:

```sql
-- Check cardIdentifier coverage
SELECT language, COUNT(*) as count,
       COUNT(cardIdentifier) as with_identifier,
       COUNT(thumbnailUrl) as with_thumbnail
FROM CardTranslation
GROUP BY language;
```

## API Differences

### Card Categories

**Official API** organizes cards by type:
```json
{
  "cards": {
    "characters": [...],
    "actions": [...],
    "items": [...],
    "locations": [...],
    "songs": [...]
  }
}
```

**LorcanaJSON** has a flat array:
```json
{
  "cards": [...]
}
```

### Image URLs

**Official API**:
- `image_urls.thumbnail_url`: Low quality (~200px)
- `variants[0].detail_image_url`: Medium quality (~400px)

**LorcanaJSON**:
- `images.full`: High quality (800px+)
- `images.foil`: Foil variant

### Format Legality

**Official API**: Authoritative via `set_rotation_state`
- `CoreConstructed`: Legal in Core format
- `InfinityConstructed`: Legal in Infinity format

**LorcanaJSON**: Per-card flags
- `allowedInFormats.Core.allowed`
- `allowedInFormats.Infinity.allowed`

## Troubleshooting

### Missing Images

If cards have missing images:

1. Check image priority in merged mode
2. Verify both APIs are accessible
3. Check `imageUrl`, `imageFoilUrl`, and `thumbnailUrl` population

### Format Legality Issues

If format legality seems incorrect:

1. Verify Official API's `set_rotation_state` values
2. Check `deriveCoreAllowed` and `deriveInfinityAllowed` logic
3. Merged mode uses Official API for legality (more authoritative)

### Missing Cards

If cards are missing after import:

1. Official API has MORE cards than LorcanaJSON
2. Use `merged` or `official` mode to get all cards
3. Check `culture_invariant_id` matching between sources

### Translation Issues

If translations are missing:

1. Verify all 4 languages are fetched (EN, FR, DE, IT)
2. Check `cardIdentifier` is language-specific
3. Verify `thumbnailUrl` is stored per language

## Future Enhancements

### Planned

1. **Full merged import implementation**
   - Complete implementation of merged mode
   - Automatic fallback strategies
   - Conflict resolution

2. **Incremental updates**
   - Only fetch changed cards
   - Delta imports for efficiency

3. **Image caching**
   - Download and host images locally
   - CDN integration

4. **Ability parsing**
   - Extract structured abilities from Official API `body_text`
   - Keyword detection from rules text

5. **Variant handling**
   - Better support for promo/foil/alternate art
   - Variant matching between sources

## References

- [Official Ravensburger Lorcana API](https://api.lorcana.ravensburger.com/v3/catalog/en)
- [LorcanaJSON](https://lorcanajson.org/)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Commander.js Documentation](https://github.com/tj/commander.js)

## Support

For issues or questions:
1. Check this documentation
2. Review test files for examples
3. Check error logs for specific issues
4. File an issue with reproduction steps

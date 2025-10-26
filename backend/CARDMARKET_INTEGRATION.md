# CardMarket Integration

This document describes the CardMarket price integration for LorcaHub.

## Overview

LorcaHub integrates with CardMarket to fetch and display card prices in multiple languages (French, English, German, Italian). The integration stores historical price data and displays it to users in the card details modal.

## Current Status

⚠️ **IMPORTANT**: As of October 2024, CardMarket is **not accepting new API applications**.

From their website:
> "For technical reasons, we are not accepting applications for API access at this time. If this changes, we will update you through Cardmarket News."

### Current Solution: Web Scraping

Since API access is unavailable, the integration uses **web scraping** as a temporary solution.

**⚠️ CRITICAL WARNINGS:**

1. **Terms of Service**: Web scraping may violate CardMarket's Terms of Service
2. **IP Bans**: Aggressive scraping can result in your IP being banned
3. **Fragility**: HTML structure can change at any moment, breaking the scraper
4. **Performance**: Very slow due to required rate limiting (15 seconds between requests)
5. **Legal Risk**: Use at your own risk

**RECOMMENDATIONS:**
- ✅ Use only for development/testing
- ✅ Run during off-peak hours (late night/early morning)
- ✅ Maximum frequency: Once per day
- ✅ Monitor logs for errors indicating structure changes
- ❌ DO NOT use in production without understanding the risks
- ❌ DO NOT run too frequently
- 🔄 **Migrate to official API as soon as it becomes available**

## Architecture

### Database Schema

The integration adds two fields to the `Card` model and a new `CardMarketPrice` model:

```prisma
model Card {
  // ... existing fields
  cardMarketUrl String? // URL to CardMarket product page
  cardMarketProductId Int? // CardMarket product ID
  cardMarketPrices CardMarketPrice[]
}

model CardMarketPrice {
  id          String   @id @default(cuid())
  cardId      String
  language    String   // "en", "fr", "de", "it"
  productId   Int      // CardMarket product ID

  // Prices in euros
  sell        Decimal? // Average selling price
  low         Decimal? // Lowest price (non-foil)
  lowExPlus   Decimal? // Lowest price (EX+ condition)
  lowFoil     Decimal? // Lowest foil price
  avg         Decimal? // Current average price
  trend       Decimal? // Trend price
  trendFoil   Decimal? // Foil trend price

  lastUpdated DateTime @default(now())

  @@unique([cardId, language])
}
```

### Backend Components

1. **OAuth 1.0 Authentication** (`src/utils/cardMarketAuth.ts`)
   - Implements OAuth 1.0a with HMAC-SHA1 signatures
   - Provides `cardMarketRequest()` helper for authenticated API calls
   - Reads credentials from environment variables

2. **URL Parser** (`src/utils/cardMarketUrlParser.ts`)
   - Extracts product IDs from CardMarket URLs
   - Parses card names for fallback API search

3. **Import Script** (`src/scripts/importCardMarketPrices.ts`)
   - Fetches prices for all cards with CardMarket URLs
   - Processes all 4 supported languages per card
   - Includes rate limiting to respect API limits
   - Provides detailed progress logging

4. **API Integration** (`src/services/cards/CardService.ts`)
   - All card queries include `cardMarketPrices` relation
   - Prices returned automatically with card data

### Frontend Components

1. **TypeScript Types** (`frontend/src/types/card.types.ts`)
   - `CardMarketPrice` interface
   - Updated `Card` interface

2. **UI Display** (`frontend/src/components/cards/CardDetailsModal.tsx`)
   - Price section displays below CardMarket button
   - Shows prices for current language
   - Color-coded price types:
     - Average: Amber
     - Trend: Blue
     - Lowest: Green
     - Foil: Purple
   - Displays last updated timestamp

3. **Translations**
   - Price labels in all 4 languages (FR, EN, DE, IT)

## How to Use (Web Scraping Method)

### Prerequisites

- Node.js and npm installed
- PostgreSQL database running
- Cards already imported with `cardMarketUrl` field populated

### Running the Import

```bash
# Development
npm run import:cardmarket-prices

# Production
npm run import:cardmarket-prices:prod
```

### What Happens During Import

1. **Retrieves all cards** with CardMarket URLs from database
2. **For each card and each language** (EN, FR, DE, IT):
   - Opens a headless browser (Puppeteer)
   - Navigates to the CardMarket page
   - Scrapes the "Price Guide" section using CSS selectors
   - Extracts: From (low), Price Trend, 30-day average
   - Saves to database
   - **Waits 15 seconds** before next request (rate limiting)

### Expected Duration

- **Per card**: ~60 seconds (4 languages × 15 seconds)
- **For 1000 cards**: ~16.7 hours
- **Recommendation**: Run overnight or split into batches

### Monitoring

Watch for these signs that the scraper needs updating:

- ❌ "No prices found" for most cards
- ❌ All prices return as `null`
- ❌ Console errors about missing elements
- ⚠️ "Error parsing prices"

If you see these, the HTML structure has changed. Check `cardmarket-debug.png` and `cardmarket-analysis.json` generated by test scripts.

### Testing a Single Card

```bash
npx tsx src/scripts/testScraping.ts
```

This will scrape one card and display the results without saving to database.

## When API Access Becomes Available

### 1. Get API Credentials

1. Monitor [CardMarket News](https://www.cardmarket.com/en/Disney-Lorcana/News) for API access announcements
2. Create developer account at https://www.cardmarket.com/en/Magic/Account/API
3. Generate OAuth credentials:
   - Consumer Key
   - Consumer Secret
   - Access Token
   - Access Token Secret

### 2. Configure Environment

Add to `.env` file:

```env
CARDMARKET_CONSUMER_KEY=your_consumer_key
CARDMARKET_CONSUMER_SECRET=your_consumer_secret
CARDMARKET_ACCESS_TOKEN=your_access_token
CARDMARKET_ACCESS_TOKEN_SECRET=your_access_token_secret
```

### 3. Verify Game ID

The import script uses `LORCANA_GAME_ID = 14` (line 13 of `importCardMarketPrices.ts`). This may need verification:

```typescript
// Find the correct ID via API:
// GET https://api.cardmarket.com/ws/v2.0/games
```

Update the constant if needed.

### 4. Run Import

```bash
# Development
npm run import:cardmarket-prices

# Production
npm run import:cardmarket-prices:prod
```

### 5. Schedule Regular Updates

Prices should be updated regularly (daily or weekly). Consider setting up a cron job:

```bash
# Daily at 3 AM
0 3 * * * cd /path/to/backend && npm run import:cardmarket-prices:prod
```

## Price Data Structure

CardMarket provides the following price metrics:

| Field | Description |
|-------|-------------|
| `SELL` | Average price of articles ever sold |
| `LOW` | Current lowest non-foil price |
| `LOWEX+` | Current lowest price for EX+ condition |
| `LOWFOIL` | Current lowest foil price |
| `AVG` | Current average price |
| `TREND` | Trend price (7-day moving average) |
| `TRENDFOIL` | Foil trend price |

**Note**: Not all cards have all price types. The API may return null for unavailable metrics.

## Language Mapping

| LorcaHub | CardMarket API |
|----------|----------------|
| `en` | `idLanguage=1` |
| `de` | `idLanguage=2` |
| `fr` | `idLanguage=3` |
| `it` | `idLanguage=4` |

## API Rate Limiting

CardMarket enforces strict rate limits. The import script includes:
- 1 second delay between requests
- Error handling for rate limit errors
- Progress logging to track status

For large imports (1000+ cards), expect the script to run for 30+ minutes.

## Alternative Data Sources (Temporary)

While waiting for CardMarket API access, consider these alternatives:

1. **Manual CSV Import**: Create a manual price update system where prices can be imported from CSV
2. **TCGPlayer API**: If available for Lorcana, implement as alternative
3. **Community Pricing**: Allow users to submit price observations (requires moderation)

## Future Enhancements

- [ ] Automatic scheduled price updates
- [ ] Price history tracking and charts
- [ ] Price alerts for specific cards
- [ ] Price trends and analytics
- [ ] Collection value calculator
- [ ] Deck value calculator
- [ ] Price comparison across languages/regions

## Troubleshooting

### "Missing CardMarket credentials" Error

**Cause**: Environment variables not set
**Solution**: Add credentials to `.env` file (see Configuration section)

### "CardMarket API error (401)"

**Cause**: Invalid OAuth signature or credentials
**Solution**: Verify credentials are correct, check system time is synchronized

### "CardMarket API error (429)"

**Cause**: Rate limit exceeded
**Solution**: Wait before retrying, increase delay between requests

### No prices displayed in UI

**Possible causes**:
1. Import script not run yet
2. Backend not restarted after migration
3. Card doesn't have CardMarket URL
4. Product ID extraction failed

**Solution**: Check backend logs, run import script, verify database contains price data

## References

- [CardMarket API Documentation](https://api.cardmarket.com/ws/documentation/API_Main_Page)
- [OAuth 1.0a Specification](https://oauth.net/core/1.0a/)
- [CardMarket News](https://www.cardmarket.com/en/Disney-Lorcana/News)

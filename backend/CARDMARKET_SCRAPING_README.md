# CardMarket Price Scraping - Quick Start Guide

## ⚠️ IMPORTANT WARNINGS

**This is a web scraping solution with significant risks:**

- 🚨 **May violate CardMarket Terms of Service**
- 🚫 **Your IP can be banned**
- 💔 **Will break if HTML structure changes**
- 🐌 **Very slow (15 seconds per request)**
- ⚖️ **Legal risks - use at your own responsibility**

**Only use for:**
- ✅ Development and testing
- ✅ Personal use
- ✅ Low-frequency updates (max once per day)

**DO NOT use for:**
- ❌ Production at scale
- ❌ Frequent/automated updates
- ❌ Commercial purposes without permission

## Quick Start

### 1. Install Dependencies

```bash
npm install puppeteer
```

### 2. Test on One Card

```bash
npx tsx src/scripts/testScraping.ts
```

Expected output:
```
✅ Scraping completed!
Lowest Price (From):    €0.02
Price Trend:            €0.05
Average (30-day):       €0.05
```

### 3. Import All Prices (CAREFUL!)

```bash
npm run import:cardmarket-prices
```

**Duration for 1000 cards**: ~1.7 hours (English only, random 5-7 seconds per card)

**Note**: Currently imports only **English prices** to reduce requests by 75%. Other languages will be imported when API access becomes available.

## How It Works

1. **Puppeteer** launches a headless Chrome browser
2. For each card with a `cardMarketUrl`:
   - Navigates to CardMarket page in **English only**
   - Scrapes the `<dl class="labeled">` section containing:
     - "From" → Lowest price
     - "Price Trend" → Trend price
     - "30-days average price" → Average price
   - Saves to `CardMarketPrice` table
   - **Waits random 5-7 seconds** before next card (simulates human behavior)

## HTML Structure (October 2024)

The scraper targets this structure:

```html
<dl class="labeled">
  <dt>From</dt>
  <dd>0,02 €</dd>

  <dt>Price Trend</dt>
  <dd>0,05 €</dd>

  <dt>30-days average price</dt>
  <dd>0,05 €</dd>
</dl>
```

If this changes, the scraper will fail.

## Troubleshooting

### "No prices found"

The HTML structure has changed. Run:

```bash
npx tsx src/scripts/findPriceGuide.ts
```

This opens a browser and generates:
- `cardmarket-debug.png` - Screenshot
- `price-guide-analysis.json` - HTML analysis

Use these to identify new selectors.

### "Timeout" or "Navigation failed"

CardMarket may be blocking your IP. Solutions:
- Wait several hours
- Use a different network/VPN
- Reduce scraping frequency

### Prices not displaying in UI

1. Check database: `SELECT * FROM "CardMarketPrice" LIMIT 10;`
2. Restart backend server
3. Check browser console for errors

## Files

| File | Purpose |
|------|---------|
| `src/utils/cardMarketScraper.ts` | Core scraping logic |
| `src/scripts/importCardMarketPrices.ts` | Full import script |
| `src/scripts/testScraping.ts` | Test single card |
| `src/scripts/findPriceGuide.ts` | Debug HTML structure |
| `CARDMARKET_INTEGRATION.md` | Full documentation |

## Rate Limiting

Current settings:
- **Random 5-7 seconds** between each card (simulates human behavior)
- **2 seconds** page load wait
- **~6 seconds average** per card (English only)
- **1 language only** (English)

**DO NOT reduce these delays** or you risk being banned. The random delay makes the scraping less detectable.

## Migrating to API

When CardMarket API access becomes available:

1. Get OAuth credentials from CardMarket
2. Add to `.env`:
   ```
   CARDMARKET_CONSUMER_KEY=...
   CARDMARKET_CONSUMER_SECRET=...
   CARDMARKET_ACCESS_TOKEN=...
   CARDMARKET_ACCESS_TOKEN_SECRET=...
   ```
3. The API utilities are already implemented in:
   - `src/utils/cardMarketAuth.ts`
   - Just uncomment the API code in the import script

## Legal Disclaimer

This scraping tool is provided AS-IS for educational purposes. The developers of LorcaHub are not responsible for:
- Violations of CardMarket Terms of Service
- IP bans or account suspensions
- Legal consequences of use
- Data accuracy or availability

**Use at your own risk and responsibility.**

## Support

For questions or issues:
1. Check `CARDMARKET_INTEGRATION.md` for detailed docs
2. Review error logs carefully
3. Test with `testScraping.ts` first
4. Monitor CardMarket News for API availability

---

**Remember**: This is a temporary solution. Migrate to the official API as soon as it becomes available.

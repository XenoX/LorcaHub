# CardMarket Price Import

## 📋 Overview

LorcaHub imports CardMarket prices to display market values for Lorcana cards using **fast JSON imports** (~1 minute).

## 📥 JSON Import

### How it works

CardMarket provides two public JSON files updated every 2-3 hours:

1. **Product Catalog** (`products_singles_19.json`)
   - Contains product names and IDs
   - Maps `idProduct` → card name
   - File: https://downloads.s3.cardmarket.com/productCatalog/productList/products_singles_19.json

2. **Price Guide** (`price_guide_19.json`)
   - Contains all prices for each product
   - Maps `idProduct` → prices
   - File: https://downloads.s3.cardmarket.com/productCatalog/priceGuide/price_guide_19.json

### Available Price Fields

From the JSON we import:
- `sell` ← `avg30` (30-day average)
- `low` ← `low` (lowest price)
- `lowFoil` ← `low-foil` (lowest foil price)
- `avg` ← `avg` (current average)
- `trend` ← `trend` (price trend)
- `trendFoil` ← `trend-foil` (foil price trend)
- `lowExPlus` ← `null` (not available in JSON)

### Usage

```bash
# Import CardMarket prices
npm run import:cardmarket-prices

# Import all data including prices
npm run import:all
```

### Multi-language Support

The price guide contains **one price per product** (not per language). We duplicate the same price for all languages (EN, FR, DE, IT) in our database, as CardMarket doesn't provide language-specific pricing.

### Implementation

**Service**: `src/services/cardmarket/CardMarketJSONService.ts`
- Downloads catalog and price guide
- Creates maps for fast lookups
- Provides helpers to match cards

**Script**: `src/scripts/importCardMarketPricesFromJSON.ts`
- Main import script
- Processes all cards with `cardMarketProductId`
- Upserts prices for all languages

**Tests**: `src/services/cardmarket/CardMarketJSONService.test.ts`
- 14 unit tests
- Mocks axios for fast testing
- Tests all service functions

## 🔧 Database Schema

```prisma
model Card {
  cardMarketProductId Int? // ID from CardMarket catalog
  cardMarketPrices    CardMarketPrice[]
}

model CardMarketPrice {
  cardId      String
  language    String // "en", "fr", "de", "it"
  productId   Int    // CardMarket product ID

  // Prices in euros
  sell        Decimal?
  low         Decimal?
  lowExPlus   Decimal?
  lowFoil     Decimal?
  avg         Decimal?
  trend       Decimal?
  trendFoil   Decimal?

  lastUpdated DateTime

  @@unique([cardId, language])
}
```

## 🚀 Future Improvements

1. **Automatic matching**: For cards without `cardMarketProductId`, use fuzzy matching with catalog names
2. **Historical prices**: Store price history for trend analysis
3. **Price alerts**: Notify users of significant price changes
4. **Market insights**: Calculate meta percentages based on market activity

## 📝 Notes

- CardMarket files are regenerated every 2-3 hours
- We can safely import multiple times per day
- No authentication required (public files)
- Files are hosted on AWS S3 (reliable)
- Import takes approximately 12 seconds for ~2200 cards

## 🔗 Resources

- [CardMarket Help: API Partnerships](https://help.cardmarket.com/en/api-partnerships)
- [CardMarket Help: Data Downloads](https://help.cardmarket.com/en/cardmarket-api)
- Product Catalog: https://downloads.s3.cardmarket.com/productCatalog/productList/products_singles_19.json
- Price Guide: https://downloads.s3.cardmarket.com/productCatalog/priceGuide/price_guide_19.json

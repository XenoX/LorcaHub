import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import {
  downloadCatalog,
  downloadPriceGuide,
  createPriceMap,
  getPricesForProduct,
  mapPricesToDB,
  createProductNameMap,
  findProductByName,
  type CardMarketProduct,
  type CardMarketPriceGuide,
  type CardMarketPriceEntry,
} from './CardMarketJSONService';

// Mock axios
vi.mock('axios');
const mockedAxios = vi.mocked(axios);

describe('CardMarketJSONService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('downloadCatalog', () => {
    it('should download and return catalog data', async () => {
      const mockCatalogResponse = {
        version: 1,
        createdAt: '2025-11-14T08:46:40+0100',
        products: [
          {
            idProduct: 727001,
            name: 'Maleficent - Monstrous Dragon',
            idCategory: 1629,
            categoryName: 'Lorcana Single',
            idExpansion: 5435,
            idMetacard: 422802,
            dateAdded: '2023-08-09 17:11:51',
          },
          {
            idProduct: 727002,
            name: 'Stitch - Rock Star',
            idCategory: 1629,
            categoryName: 'Lorcana Single',
            idExpansion: 5435,
            idMetacard: 422799,
            dateAdded: '2023-08-09 17:11:51',
          },
        ],
      };

      mockedAxios.get.mockResolvedValueOnce({ data: mockCatalogResponse });

      const result = await downloadCatalog();

      expect(result).toEqual(mockCatalogResponse.products);
      expect(result).toHaveLength(2);
      expect(result[0].idProduct).toBe(727001);
      expect(result[0].name).toBe('Maleficent - Monstrous Dragon');
    });

    it('should throw error if download fails', async () => {
      mockedAxios.get.mockRejectedValueOnce(new Error('Network error'));

      await expect(downloadCatalog()).rejects.toThrow('Failed to download CardMarket catalog');
    });
  });

  describe('downloadPriceGuide', () => {
    it('should download and return price guide data', async () => {
      const mockPriceGuide: CardMarketPriceGuide = {
        version: 1,
        createdAt: '2025-11-14T02:48:15+0100',
        priceGuides: [
          {
            idProduct: 727001,
            idCategory: 1629,
            avg: 5.5,
            low: 3.0,
            trend: 5.0,
            avg1: 5.2,
            avg7: 5.4,
            avg30: 5.6,
            'avg-foil': null,
            'low-foil': null,
            'trend-foil': null,
            'avg1-foil': null,
            'avg7-foil': null,
            'avg30-foil': null,
          },
        ],
      };

      mockedAxios.get.mockResolvedValueOnce({ data: mockPriceGuide });

      const result = await downloadPriceGuide();

      expect(result.version).toBe(1);
      expect(result.priceGuides).toHaveLength(1);
      expect(result.priceGuides[0].idProduct).toBe(727001);
      expect(result.priceGuides[0].avg).toBe(5.5);
    });

    it('should throw error if download fails', async () => {
      mockedAxios.get.mockRejectedValueOnce(new Error('Network error'));

      await expect(downloadPriceGuide()).rejects.toThrow('Failed to download CardMarket price guide');
    });
  });

  describe('createPriceMap', () => {
    it('should create a map of productId to price entries', () => {
      const priceGuide: CardMarketPriceGuide = {
        version: 1,
        createdAt: '2025-11-14T02:48:15+0100',
        priceGuides: [
          {
            idProduct: 727001,
            idCategory: 1629,
            avg: 5.5,
            low: 3.0,
            trend: 5.0,
            avg1: 5.2,
            avg7: 5.4,
            avg30: 5.6,
            'avg-foil': null,
            'low-foil': null,
            'trend-foil': null,
            'avg1-foil': null,
            'avg7-foil': null,
            'avg30-foil': null,
          },
          {
            idProduct: 727002,
            idCategory: 1629,
            avg: 2.5,
            low: 1.5,
            trend: 2.0,
            avg1: 2.3,
            avg7: 2.4,
            avg30: 2.6,
            'avg-foil': 10.0,
            'low-foil': 8.0,
            'trend-foil': 9.0,
            'avg1-foil': 9.5,
            'avg7-foil': 9.7,
            'avg30-foil': 10.2,
          },
        ],
      };

      const priceMap = createPriceMap(priceGuide);

      expect(priceMap.size).toBe(2);
      expect(priceMap.get(727001)?.avg).toBe(5.5);
      expect(priceMap.get(727002)?.avg).toBe(2.5);
    });
  });

  describe('mapPricesToDB', () => {
    it('should map price entry to DB format', () => {
      const priceEntry: CardMarketPriceEntry = {
        idProduct: 727001,
        idCategory: 1629,
        avg: 5.5,
        low: 3.0,
        trend: 5.0,
        avg1: 5.2,
        avg7: 5.4,
        avg30: 5.6,
        'avg-foil': 15.0,
        'low-foil': 12.0,
        'trend-foil': 14.0,
        'avg1-foil': 14.5,
        'avg7-foil': 14.8,
        'avg30-foil': 15.2,
      };

      const mapped = mapPricesToDB(priceEntry);

      expect(mapped.sell).toBe(5.6); // avg30
      expect(mapped.low).toBe(3.0);
      expect(mapped.lowFoil).toBe(12.0);
      expect(mapped.avg).toBe(5.5);
      expect(mapped.trend).toBe(5.0);
      expect(mapped.trendFoil).toBe(14.0);
      expect(mapped.lowExPlus).toBeNull(); // Not available in JSON
    });

    it('should handle null values', () => {
      const priceEntry: CardMarketPriceEntry = {
        idProduct: 727001,
        idCategory: 1629,
        avg: null,
        low: null,
        trend: null,
        avg1: null,
        avg7: null,
        avg30: null,
        'avg-foil': null,
        'low-foil': null,
        'trend-foil': null,
        'avg1-foil': null,
        'avg7-foil': null,
        'avg30-foil': null,
      };

      const mapped = mapPricesToDB(priceEntry);

      expect(mapped.sell).toBeNull();
      expect(mapped.low).toBeNull();
      expect(mapped.lowFoil).toBeNull();
      expect(mapped.avg).toBeNull();
      expect(mapped.trend).toBeNull();
      expect(mapped.trendFoil).toBeNull();
    });
  });

  describe('getPricesForProduct', () => {
    it('should return mapped prices for a valid productId', () => {
      const priceGuide: CardMarketPriceGuide = {
        version: 1,
        createdAt: '2025-11-14T02:48:15+0100',
        priceGuides: [
          {
            idProduct: 727001,
            idCategory: 1629,
            avg: 5.5,
            low: 3.0,
            trend: 5.0,
            avg1: 5.2,
            avg7: 5.4,
            avg30: 5.6,
            'avg-foil': null,
            'low-foil': null,
            'trend-foil': null,
            'avg1-foil': null,
            'avg7-foil': null,
            'avg30-foil': null,
          },
        ],
      };

      const priceMap = createPriceMap(priceGuide);
      const prices = getPricesForProduct(727001, priceMap);

      expect(prices).not.toBeNull();
      expect(prices?.avg).toBe(5.5);
      expect(prices?.low).toBe(3.0);
    });

    it('should return null for unknown productId', () => {
      const priceGuide: CardMarketPriceGuide = {
        version: 1,
        createdAt: '2025-11-14T02:48:15+0100',
        priceGuides: [],
      };

      const priceMap = createPriceMap(priceGuide);
      const prices = getPricesForProduct(999999, priceMap);

      expect(prices).toBeNull();
    });
  });

  describe('createProductNameMap', () => {
    it('should create a map of productId to card name', () => {
      const catalog: CardMarketProduct[] = [
        {
          idProduct: 727001,
          name: 'Maleficent - Monstrous Dragon',
          idCategory: 1629,
          categoryName: 'Lorcana Single',
          idExpansion: 5435,
          idMetacard: 422802,
          dateAdded: '2023-08-09 17:11:51',
        },
        {
          idProduct: 727002,
          name: 'Stitch - Rock Star',
          idCategory: 1629,
          categoryName: 'Lorcana Single',
          idExpansion: 5435,
          idMetacard: 422799,
          dateAdded: '2023-08-09 17:11:51',
        },
      ];

      const nameMap = createProductNameMap(catalog);

      expect(nameMap.size).toBe(2);
      expect(nameMap.get(727001)).toBe('Maleficent - Monstrous Dragon');
      expect(nameMap.get(727002)).toBe('Stitch - Rock Star');
    });
  });

  describe('findProductByName', () => {
    const catalog: CardMarketProduct[] = [
      {
        idProduct: 727001,
        name: 'Maleficent - Monstrous Dragon',
        idCategory: 1629,
        categoryName: 'Lorcana Single',
        idExpansion: 5435,
        idMetacard: 422802,
        dateAdded: '2023-08-09 17:11:51',
      },
      {
        idProduct: 727002,
        name: 'Stitch - Rock Star',
        idCategory: 1629,
        categoryName: 'Lorcana Single',
        idExpansion: 5435,
        idMetacard: 422799,
        dateAdded: '2023-08-09 17:11:51',
      },
    ];

    it('should find product by exact name match', () => {
      const result = findProductByName('Maleficent - Monstrous Dragon', catalog);

      expect(result).not.toBeNull();
      expect(result?.idProduct).toBe(727001);
    });

    it('should find product by case-insensitive match', () => {
      const result = findProductByName('maleficent - monstrous dragon', catalog);

      expect(result).not.toBeNull();
      expect(result?.idProduct).toBe(727001);
    });

    it('should find product by partial match', () => {
      const result = findProductByName('Stitch', catalog);

      expect(result).not.toBeNull();
      expect(result?.idProduct).toBe(727002);
    });

    it('should return null if no match found', () => {
      const result = findProductByName('NonExistentCard', catalog);

      expect(result).toBeNull();
    });
  });
});

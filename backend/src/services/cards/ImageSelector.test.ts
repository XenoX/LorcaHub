import { describe, it, expect } from 'vitest';
import {
  selectBestImage,
  isValidImageUrl,
  filterValidImageUrls,
  selectBestImageForLanguage,
  type ImageSelectionOptions,
} from './ImageSelector';

describe('ImageSelector', () => {
  describe('selectBestImage', () => {
    it('should prioritize official API image over LorcanaJSON', async () => {
      const options: ImageSelectionOptions = {
        lorcanaJsonImageUrl: 'https://lorcanajson.com/image1.jpg',
        lorcanaJsonFoilUrl: 'https://lorcanajson.com/image1_foil.jpg',
        officialDetailImageUrl: 'https://official.com/detail.jpg',
        officialThumbnailUrl: 'https://official.com/thumb.jpg',
      };

      const result = await selectBestImage(options);

      expect(result.imageUrl).toBe('https://official.com/detail.jpg');
      // Foil URL should still come from LorcanaJSON (official API doesn't provide foil)
      expect(result.imageFoilUrl).toBe('https://lorcanajson.com/image1_foil.jpg');
      expect(result.thumbnailUrl).toBe('https://official.com/thumb.jpg');
      expect(result.source).toBe('official_detail');
    });

    it('should use official detail image when LorcanaJSON is not available', async () => {
      const options: ImageSelectionOptions = {
        lorcanaJsonImageUrl: null,
        officialDetailImageUrl: 'https://official.com/detail.jpg',
        officialThumbnailUrl: 'https://official.com/thumb.jpg',
      };

      const result = await selectBestImage(options);

      expect(result.imageUrl).toBe('https://official.com/detail.jpg');
      expect(result.imageFoilUrl).toBe(null);
      expect(result.thumbnailUrl).toBe('https://official.com/thumb.jpg');
      expect(result.source).toBe('official_detail');
    });

    it('should fallback to thumbnail when only thumbnail is available', async () => {
      const options: ImageSelectionOptions = {
        lorcanaJsonImageUrl: null,
        officialDetailImageUrl: null,
        officialThumbnailUrl: 'https://official.com/thumb.jpg',
      };

      const result = await selectBestImage(options);

      expect(result.imageUrl).toBe('https://official.com/thumb.jpg');
      expect(result.imageFoilUrl).toBe(null);
      expect(result.thumbnailUrl).toBe('https://official.com/thumb.jpg');
      expect(result.source).toBe('official_thumbnail');
    });

    it('should return none when no images are available', async () => {
      const options: ImageSelectionOptions = {
        lorcanaJsonImageUrl: null,
        officialDetailImageUrl: null,
        officialThumbnailUrl: null,
      };

      const result = await selectBestImage(options);

      expect(result.imageUrl).toBe(null);
      expect(result.imageFoilUrl).toBe(null);
      expect(result.thumbnailUrl).toBe(null);
      expect(result.source).toBe('none');
    });

    it('should handle LorcanaJSON without foil URL', async () => {
      const options: ImageSelectionOptions = {
        lorcanaJsonImageUrl: 'https://lorcanajson.com/image1.jpg',
        lorcanaJsonFoilUrl: null,
        officialThumbnailUrl: 'https://official.com/thumb.jpg',
      };

      const result = await selectBestImage(options);

      expect(result.imageUrl).toBe('https://lorcanajson.com/image1.jpg');
      expect(result.imageFoilUrl).toBe(null);
      expect(result.thumbnailUrl).toBe('https://official.com/thumb.jpg');
      expect(result.source).toBe('lorcanajson');
    });

    it('should store thumbnail even when using LorcanaJSON', async () => {
      const options: ImageSelectionOptions = {
        lorcanaJsonImageUrl: 'https://lorcanajson.com/image1.jpg',
        officialThumbnailUrl: 'https://official.com/thumb.jpg',
      };

      const result = await selectBestImage(options);

      expect(result.thumbnailUrl).toBe('https://official.com/thumb.jpg');
    });

    it('should handle empty options object', async () => {
      const result = await selectBestImage({});

      expect(result.imageUrl).toBe(null);
      expect(result.imageFoilUrl).toBe(null);
      expect(result.thumbnailUrl).toBe(null);
      expect(result.source).toBe('none');
    });
  });

  describe('isValidImageUrl', () => {
    it('should validate HTTPS URLs', () => {
      expect(isValidImageUrl('https://example.com/image.jpg')).toBe(true);
      expect(isValidImageUrl('https://cdn.example.com/path/to/image.png')).toBe(true);
    });

    it('should validate HTTP URLs', () => {
      expect(isValidImageUrl('http://example.com/image.jpg')).toBe(true);
    });

    it('should reject invalid URLs', () => {
      expect(isValidImageUrl('not-a-url')).toBe(false);
      expect(isValidImageUrl('ftp://example.com/file')).toBe(false);
      expect(isValidImageUrl('javascript:alert(1)')).toBe(false);
    });

    it('should reject null and undefined', () => {
      expect(isValidImageUrl(null)).toBe(false);
      expect(isValidImageUrl(undefined)).toBe(false);
    });

    it('should reject empty string', () => {
      expect(isValidImageUrl('')).toBe(false);
      expect(isValidImageUrl('   ')).toBe(false);
    });

    it('should reject non-string values', () => {
      expect(isValidImageUrl(123 as any)).toBe(false);
      expect(isValidImageUrl({} as any)).toBe(false);
      expect(isValidImageUrl([] as any)).toBe(false);
    });
  });

  describe('filterValidImageUrls', () => {
    it('should filter out invalid URLs', () => {
      const urls = [
        'https://example.com/image1.jpg',
        null,
        'https://example.com/image2.png',
        undefined,
        'not-a-url',
        'https://example.com/image3.gif',
      ];

      const result = filterValidImageUrls(urls);

      expect(result).toEqual([
        'https://example.com/image1.jpg',
        'https://example.com/image2.png',
        'https://example.com/image3.gif',
      ]);
    });

    it('should handle empty array', () => {
      expect(filterValidImageUrls([])).toEqual([]);
    });

    it('should handle array with only invalid values', () => {
      const urls = [null, undefined, 'not-a-url', ''];
      expect(filterValidImageUrls(urls)).toEqual([]);
    });

    it('should handle array with only valid values', () => {
      const urls = [
        'https://example.com/image1.jpg',
        'https://example.com/image2.png',
      ];
      expect(filterValidImageUrls(urls)).toEqual(urls);
    });
  });

  describe('selectBestImageForLanguage', () => {
    it('should select official API image for specified language', async () => {
      const lorcanaJsonImages = {
        en: 'https://lorcanajson.com/en/image.jpg',
        fr: 'https://lorcanajson.com/fr/image.jpg',
      };

      const officialImages = {
        en: {
          detail: 'https://official.com/en/detail.jpg',
          thumbnail: 'https://official.com/en/thumb.jpg',
        },
        fr: {
          detail: 'https://official.com/fr/detail.jpg',
          thumbnail: 'https://official.com/fr/thumb.jpg',
        },
      };

      const resultEn = await selectBestImageForLanguage(lorcanaJsonImages, officialImages, 'en');
      expect(resultEn.imageUrl).toBe('https://official.com/en/detail.jpg');
      expect(resultEn.source).toBe('official_detail');

      const resultFr = await selectBestImageForLanguage(lorcanaJsonImages, officialImages, 'fr');
      expect(resultFr.imageUrl).toBe('https://official.com/fr/detail.jpg');
      expect(resultFr.source).toBe('official_detail');
    });

    it('should fallback to LorcanaJSON when official API not available for language', async () => {
      const lorcanaJsonImages = {
        en: 'https://lorcanajson.com/en/image.jpg',
        fr: 'https://lorcanajson.com/fr/image.jpg',
      };

      const officialImages = {
        en: {
          thumbnail: 'https://official.com/en/thumb.jpg',
        },
      };

      const resultFr = await selectBestImageForLanguage(lorcanaJsonImages, officialImages, 'fr');
      expect(resultFr.imageUrl).toBe('https://lorcanajson.com/fr/image.jpg');
      expect(resultFr.source).toBe('lorcanajson');
    });

    it('should fallback to official detail when LorcanaJSON not available for language', async () => {
      const lorcanaJsonImages = {
        en: 'https://lorcanajson.com/en/image.jpg',
      };

      const officialImages = {
        en: {
          detail: 'https://official.com/en/detail.jpg',
          thumbnail: 'https://official.com/en/thumb.jpg',
        },
        fr: {
          detail: 'https://official.com/fr/detail.jpg',
          thumbnail: 'https://official.com/fr/thumb.jpg',
        },
      };

      const resultFr = await selectBestImageForLanguage(lorcanaJsonImages, officialImages, 'fr');
      expect(resultFr.imageUrl).toBe('https://official.com/fr/detail.jpg');
      expect(resultFr.source).toBe('official_detail');
    });

    it('should fallback to thumbnail when only thumbnail available', async () => {
      const lorcanaJsonImages = {};
      const officialImages = {
        de: {
          thumbnail: 'https://official.com/de/thumb.jpg',
        },
      };

      const resultDe = await selectBestImageForLanguage(lorcanaJsonImages, officialImages, 'de');
      expect(resultDe.imageUrl).toBe('https://official.com/de/thumb.jpg');
      expect(resultDe.source).toBe('official_thumbnail');
    });

    it('should handle missing language', async () => {
      const lorcanaJsonImages = {
        en: 'https://lorcanajson.com/en/image.jpg',
      };
      const officialImages = {
        en: {
          detail: 'https://official.com/en/detail.jpg',
        },
      };

      const resultIt = await selectBestImageForLanguage(lorcanaJsonImages, officialImages, 'it');
      expect(resultIt.imageUrl).toBe(null);
      expect(resultIt.source).toBe('none');
    });

    it('should handle empty maps', async () => {
      const result = await selectBestImageForLanguage({}, {}, 'en');
      expect(result.imageUrl).toBe(null);
      expect(result.source).toBe('none');
    });
  });
});

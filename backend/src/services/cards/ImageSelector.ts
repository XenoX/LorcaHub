/**
 * Image source type indicating where the image came from
 */
export type ImageSource = 'lorcanajson' | 'official_detail' | 'official_thumbnail' | 'none';

/**
 * Result of image selection with URLs and source information
 */
export interface ImageSelectionResult {
  imageUrl: string | null;
  imageFoilUrl: string | null;
  thumbnailUrl: string | null;
  source: ImageSource;
}

/**
 * Input options for image selection
 */
export interface ImageSelectionOptions {
  lorcanaJsonImageUrl?: string | null;
  lorcanaJsonFoilUrl?: string | null;
  officialDetailImageUrl?: string | null;
  officialThumbnailUrl?: string | null;
}

/**
 * Selects the best image URLs based on quality priority:
 * 1. LorcanaJSON (best quality, includes foil variants)
 * 2. Official API detail_image_url (good quality)
 * 3. Official API thumbnail_url (fallback, lower quality)
 *
 * @param options - Image URLs from different sources
 * @returns Selected image URLs with source information
 */
export function selectBestImage(options: ImageSelectionOptions): ImageSelectionResult {
  const {
    lorcanaJsonImageUrl,
    lorcanaJsonFoilUrl,
    officialDetailImageUrl,
    officialThumbnailUrl,
  } = options;

  // Priority 1: LorcanaJSON (best quality)
  if (lorcanaJsonImageUrl) {
    return {
      imageUrl: lorcanaJsonImageUrl,
      imageFoilUrl: lorcanaJsonFoilUrl || null,
      thumbnailUrl: officialThumbnailUrl || null, // Store as fallback
      source: 'lorcanajson',
    };
  }

  // Priority 2: Official API - detail_image_url
  if (officialDetailImageUrl) {
    return {
      imageUrl: officialDetailImageUrl,
      imageFoilUrl: null, // Official API doesn't have separate foil URLs
      thumbnailUrl: officialThumbnailUrl || null,
      source: 'official_detail',
    };
  }

  // Priority 3: Official API - thumbnail_url (fallback)
  if (officialThumbnailUrl) {
    return {
      imageUrl: officialThumbnailUrl,
      imageFoilUrl: null,
      thumbnailUrl: officialThumbnailUrl,
      source: 'official_thumbnail',
    };
  }

  // No image available
  return {
    imageUrl: null,
    imageFoilUrl: null,
    thumbnailUrl: null,
    source: 'none',
  };
}

/**
 * Checks if a URL is valid and accessible
 * @param url - URL to validate
 * @returns true if URL is valid, false otherwise
 */
export function isValidImageUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  if (url.trim() === '') return false;

  try {
    const parsedUrl = new URL(url);
    return parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Filters valid image URLs from an array
 * @param urls - Array of potential image URLs
 * @returns Array of valid URLs
 */
export function filterValidImageUrls(urls: (string | null | undefined)[]): string[] {
  return urls.filter((url): url is string => isValidImageUrl(url));
}

/**
 * Selects the best image for a specific language
 * Useful when dealing with language-specific image variants
 *
 * @param lorcanaJsonImages - Map of language code to LorcanaJSON image URL
 * @param officialImages - Map of language code to official API image URLs
 * @param language - Target language code (e.g., 'en', 'fr', 'de', 'it')
 * @returns Selected image URLs for the specified language
 */
export function selectBestImageForLanguage(
  lorcanaJsonImages: Record<string, string | null>,
  officialImages: Record<string, { detail?: string | null; thumbnail?: string | null }>,
  language: string
): ImageSelectionResult {
  return selectBestImage({
    lorcanaJsonImageUrl: lorcanaJsonImages[language],
    lorcanaJsonFoilUrl: null, // Foil URLs are typically not language-specific
    officialDetailImageUrl: officialImages[language]?.detail,
    officialThumbnailUrl: officialImages[language]?.thumbnail,
  });
}

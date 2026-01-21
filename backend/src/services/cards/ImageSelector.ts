import { b2Storage } from '../storage/B2StorageService';
import { env } from '../../config/env';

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
  // Card info needed for B2 upload
  language?: string;
  setCode?: string;
  cardNumber?: number;
  variant?: string | null;
  // Upload to B2 flag (default: false for backwards compatibility)
  uploadToB2?: boolean;
}

/**
 * Selects the best image URLs based on quality priority:
 * 1. Official API detail_image_url (most up-to-date)
 * 2. LorcanaJSON (good quality, includes foil variants)
 * 3. Official API thumbnail_url (fallback, lower quality)
 *
 * If uploadToB2 is true, uploads the selected image to B2 and returns B2 URL.
 *
 * @param options - Image URLs from different sources
 * @returns Selected image URLs with source information (or B2 URLs if uploaded)
 */
export async function selectBestImage(options: ImageSelectionOptions): Promise<ImageSelectionResult> {
  const {
    lorcanaJsonImageUrl,
    lorcanaJsonFoilUrl,
    officialDetailImageUrl,
    officialThumbnailUrl,
    uploadToB2 = false,
    language,
    setCode,
    cardNumber,
    variant,
  } = options;

  // Select best source URL (without uploading yet)
  let selectedImageUrl: string | null = null;
  let selectedFoilUrl: string | null = null;
  let source: ImageSource = 'none';

  // Priority 1: Official API - detail_image_url (most up-to-date)
  if (officialDetailImageUrl) {
    selectedImageUrl = officialDetailImageUrl;
    // Use foil from LorcanaJSON if available (official API doesn't provide foil)
    selectedFoilUrl = lorcanaJsonFoilUrl || null;
    source = 'official_detail';
  }
  // Priority 2: LorcanaJSON (good quality, includes foil variants)
  else if (lorcanaJsonImageUrl) {
    selectedImageUrl = lorcanaJsonImageUrl;
    selectedFoilUrl = lorcanaJsonFoilUrl || null;
    source = 'lorcanajson';
  }
  // Priority 3: Official API - thumbnail_url (fallback)
  else if (officialThumbnailUrl) {
    selectedImageUrl = officialThumbnailUrl;
    source = 'official_thumbnail';
  }

  // If uploadToB2 is enabled and we have card info, upload to B2
  // Skip B2 upload in development mode - use source URLs directly
  if (uploadToB2 && selectedImageUrl && language && setCode && cardNumber !== undefined) {
    // In development, skip B2 upload and use source URLs
    if (env.NODE_ENV === 'development') {
      return {
        imageUrl: selectedImageUrl,
        imageFoilUrl: selectedFoilUrl,
        thumbnailUrl: officialThumbnailUrl || null,
        source,
      };
    }

    try {
      // Upload main image to B2
      const b2ImageUrl = await b2Storage.uploadCardImage(
        selectedImageUrl,
        language,
        setCode,
        cardNumber,
        variant || null
      );

      // Upload foil image if available
      let b2FoilUrl: string | null = null;
      if (selectedFoilUrl) {
        try {
          b2FoilUrl = await b2Storage.uploadCardImage(
            selectedFoilUrl,
            language,
            setCode,
            cardNumber,
            variant ? `${variant}_foil` : 'foil'
          );
        } catch (error) {
          console.warn(`Failed to upload foil image to B2:`, error);
          // Continue with non-foil image only
        }
      }

      return {
        imageUrl: b2ImageUrl,
        imageFoilUrl: b2FoilUrl,
        thumbnailUrl: officialThumbnailUrl || null,
        source,
      };
    } catch (error) {
      console.error(`Failed to upload image to B2, falling back to source URL:`, error);
      // Fall back to original URLs if B2 upload fails
    }
  }

  // Return source URLs (no B2 upload)
  return {
    imageUrl: selectedImageUrl,
    imageFoilUrl: selectedFoilUrl,
    thumbnailUrl: officialThumbnailUrl || null,
    source,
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
 * @param options - Additional options (uploadToB2, setCode, cardNumber, variant)
 * @returns Selected image URLs for the specified language
 */
export async function selectBestImageForLanguage(
  lorcanaJsonImages: Record<string, string | null>,
  officialImages: Record<string, { detail?: string | null; thumbnail?: string | null }>,
  language: string,
  options?: {
    uploadToB2?: boolean;
    setCode?: string;
    cardNumber?: number;
    variant?: string | null;
  }
): Promise<ImageSelectionResult> {
  return selectBestImage({
    lorcanaJsonImageUrl: lorcanaJsonImages[language],
    lorcanaJsonFoilUrl: null, // Foil URLs are typically not language-specific
    officialDetailImageUrl: officialImages[language]?.detail,
    officialThumbnailUrl: officialImages[language]?.thumbnail,
    language,
    ...options,
  });
}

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
export declare function selectBestImage(options: ImageSelectionOptions): ImageSelectionResult;
/**
 * Checks if a URL is valid and accessible
 * @param url - URL to validate
 * @returns true if URL is valid, false otherwise
 */
export declare function isValidImageUrl(url?: string | null): boolean;
/**
 * Filters valid image URLs from an array
 * @param urls - Array of potential image URLs
 * @returns Array of valid URLs
 */
export declare function filterValidImageUrls(urls: (string | null | undefined)[]): string[];
/**
 * Selects the best image for a specific language
 * Useful when dealing with language-specific image variants
 *
 * @param lorcanaJsonImages - Map of language code to LorcanaJSON image URL
 * @param officialImages - Map of language code to official API image URLs
 * @param language - Target language code (e.g., 'en', 'fr', 'de', 'it')
 * @returns Selected image URLs for the specified language
 */
export declare function selectBestImageForLanguage(lorcanaJsonImages: Record<string, string | null>, officialImages: Record<string, {
    detail?: string | null;
    thumbnail?: string | null;
}>, language: string): ImageSelectionResult;
//# sourceMappingURL=ImageSelector.d.ts.map
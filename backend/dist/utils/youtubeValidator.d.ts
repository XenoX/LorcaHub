/**
 * Validates if a URL is a valid YouTube URL and extracts the video ID
 * @param url - The URL to validate
 * @returns The video ID if valid, null otherwise
 */
export declare function extractYoutubeVideoId(url: string): string | null;
/**
 * Validates if a URL is a valid YouTube URL
 * @param url - The URL to validate
 * @returns true if the URL is a valid YouTube URL, false otherwise
 */
export declare function isValidYoutubeUrl(url: string): boolean;
/**
 * Converts a YouTube URL to an embed URL
 * @param url - The YouTube URL
 * @returns The embed URL, or null if the URL is invalid
 */
export declare function getYoutubeEmbedUrl(url: string): string | null;
//# sourceMappingURL=youtubeValidator.d.ts.map
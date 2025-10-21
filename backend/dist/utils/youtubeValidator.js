"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractYoutubeVideoId = extractYoutubeVideoId;
exports.isValidYoutubeUrl = isValidYoutubeUrl;
exports.getYoutubeEmbedUrl = getYoutubeEmbedUrl;
/**
 * Validates if a URL is a valid YouTube URL and extracts the video ID
 * @param url - The URL to validate
 * @returns The video ID if valid, null otherwise
 */
function extractYoutubeVideoId(url) {
    if (!url)
        return null;
    // Regular expressions for different YouTube URL formats
    const patterns = [
        /(?:https?:\/\/)?(?:www\.)?youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})/,
        /(?:https?:\/\/)?(?:www\.)?youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
        /(?:https?:\/\/)?(?:www\.)?youtube\.com\/v\/([a-zA-Z0-9_-]{11})/,
        /(?:https?:\/\/)?youtu\.be\/([a-zA-Z0-9_-]{11})/,
        /(?:https?:\/\/)?(?:m\.)?youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})/,
    ];
    for (const pattern of patterns) {
        const match = url.match(pattern);
        if (match && match[1]) {
            return match[1];
        }
    }
    return null;
}
/**
 * Validates if a URL is a valid YouTube URL
 * @param url - The URL to validate
 * @returns true if the URL is a valid YouTube URL, false otherwise
 */
function isValidYoutubeUrl(url) {
    return extractYoutubeVideoId(url) !== null;
}
/**
 * Converts a YouTube URL to an embed URL
 * @param url - The YouTube URL
 * @returns The embed URL, or null if the URL is invalid
 */
function getYoutubeEmbedUrl(url) {
    const videoId = extractYoutubeVideoId(url);
    if (!videoId)
        return null;
    return `https://www.youtube.com/embed/${videoId}`;
}
//# sourceMappingURL=youtubeValidator.js.map
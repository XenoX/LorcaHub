/**
 * Get proxied image URL to avoid CORS issues
 * @param imageUrl - The original image URL
 * @param forceProxy - Force proxying even for non-blocked domains (useful for exports/canvas operations)
 */
export function getProxiedImageUrl(imageUrl: string, forceProxy = false): string {
  // B2 images don't need proxy for normal display (img tags work fine cross-origin)
  // Only proxy them when forceProxy is true (needed for canvas operations in exports)
  const isB2Image = imageUrl.includes('backblazeb2.com');

  if (isB2Image && !forceProxy) {
    // Direct B2 access for normal image display - faster and reduces backend load
    return imageUrl;
  }

  // Check if the image is from domains with CORS issues (Ravensburger/Disney official sources)
  const needsProxy =
    forceProxy ||
    imageUrl.includes('api.lorcana.ravensburger.com') ||
    imageUrl.includes('cdn.ravensburger.com') ||
    imageUrl.includes('www.disneylorcana.com');

  if (!needsProxy) {
    return imageUrl;
  }

  // Use our backend proxy
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';
  return `${apiUrl}/api/proxy/image?url=${encodeURIComponent(imageUrl)}`;
}

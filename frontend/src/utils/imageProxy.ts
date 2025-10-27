/**
 * Get proxied image URL to avoid CORS issues
 */
export function getProxiedImageUrl(imageUrl: string): string {
  // Check if the image is from Ravensburger or Disney domains (which have CORS issues)
  const needsProxy =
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

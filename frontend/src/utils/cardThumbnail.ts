import type { SyntheticEvent } from 'react';

/**
 * Card thumbnails served by Cloudflare Image Transformations.
 *
 * Card images are full-size JPEGs (~370 KB). Grids only need ~200 CSS px wide
 * images, so we request a 400 px wide AVIF/WebP (~50 KB) instead.
 *
 * A single width is used everywhere on purpose: Cloudflare bills unique
 * transformations (source image + options), so one size keeps the count low.
 */
const CARD_IMAGE_HOST = 'images.lorcahub.com';
const TRANSFORM_PREFIX = '/cdn-cgi/image/width=400,quality=80,format=auto';

/** 400 px thumbnail URL for a card image, or the URL unchanged if it is not on our CDN. */
export function getCardThumbnailUrl(url: string | undefined | null): string {
  if (!url) return url ?? '';
  try {
    const parsed = new URL(url);
    if (parsed.hostname !== CARD_IMAGE_HOST || parsed.pathname.startsWith('/cdn-cgi/')) {
      return url;
    }
    return `${parsed.origin}${TRANSFORM_PREFIX}${parsed.pathname}${parsed.search}`;
  } catch {
    return url;
  }
}

/**
 * onError helper: if a thumbnail fails (e.g. transformation quota reached),
 * swap to the original image. Returns true when it handled the error.
 */
export function fallbackToOriginalImage(event: SyntheticEvent<HTMLImageElement>): boolean {
  const img = event.currentTarget;
  const marker = `${TRANSFORM_PREFIX}/`;
  if (img.src.includes(marker)) {
    img.src = img.src.replace(marker, '/');
    return true;
  }
  return false;
}

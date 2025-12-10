/**
 * Get the localized image URL for a card based on user's language preference
 * Falls back to the default imageUrl if the localized version is not available
 */
export function getLocalizedImageUrl(
  card: { imageUrl: string; imageUrls?: Record<string, string> },
  language: string
): string {
  // If imageUrls is available and has the requested language, use it
  if (card.imageUrls && card.imageUrls[language]) {
    return card.imageUrls[language];
  }
  // Fallback to default imageUrl (usually English)
  return card.imageUrl;
}

/**
 * Get the localized image URL for a CardInGame object
 * This is a convenience wrapper for the full card structure
 */
export function getCardImageUrl(
  card: { card: { imageUrl: string; imageUrls?: Record<string, string> } },
  language: string
): string {
  return getLocalizedImageUrl(card.card, language);
}

/**
 * Get the localized card name based on user's language preference
 * Falls back to the default fullName if the localized version is not available
 */
export function getLocalizedCardName(
  card: { fullName: string; cardNames?: Record<string, string> },
  language: string
): string {
  // If cardNames is available and has the requested language, use it
  if (card.cardNames && card.cardNames[language]) {
    return card.cardNames[language];
  }
  // Fallback to default fullName (usually English)
  return card.fullName;
}

/**
 * Get the localized card name for a CardInGame object
 * This is a convenience wrapper for the full card structure
 */
export function getCardName(
  card: { card: { fullName: string; cardNames?: Record<string, string> } },
  language: string
): string {
  return getLocalizedCardName(card.card, language);
}

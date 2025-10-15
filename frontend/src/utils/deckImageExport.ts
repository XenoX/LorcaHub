import type { DeckWithCards } from '../types/deck.types';

/**
 * Generate a deck image export trigger
 * This function triggers the deck image export by clicking the hidden export trigger button
 */
export function generateDeckImageUrl(deck: DeckWithCards, language: string): string {
  // Since we're using html2canvas to generate images on the client side,
  // we return a placeholder URL that will be handled by the component
  // The actual export is triggered by clicking the deck-export-trigger button
  return `#export-${deck.id}`;
}

/**
 * Trigger deck image export
 * Clicks the hidden export trigger button to start the image generation and download
 */
export function triggerDeckImageExport(): void {
  const trigger = document.getElementById('deck-export-trigger');
  if (trigger) {
    trigger.click();
  }
}

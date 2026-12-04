/**
 * Card shown as the deck's background in deck lists. Mirrors `attachKeyCards` in
 * backend/src/services/deck/DeckService.ts: the creator's choice if it is still in the
 * main deck, otherwise the most played card (highest cost, then id, breaks ties).
 */
export function getEffectiveKeyCardId(
  deckCards: Array<{ cardId: string; quantity: number; isSideboard: boolean; card: { cost: number } }>,
  keyCardId: string | null | undefined
): string | null {
  const mainDeck = deckCards.filter((dc) => !dc.isSideboard);
  if (keyCardId && mainDeck.some((dc) => dc.cardId === keyCardId)) return keyCardId;

  let best: (typeof mainDeck)[number] | null = null;
  for (const dc of mainDeck) {
    if (
      !best ||
      dc.quantity > best.quantity ||
      (dc.quantity === best.quantity && dc.card.cost > best.card.cost) ||
      (dc.quantity === best.quantity && dc.card.cost === best.card.cost && dc.cardId < best.cardId)
    ) {
      best = dc;
    }
  }
  return best?.cardId ?? null;
}

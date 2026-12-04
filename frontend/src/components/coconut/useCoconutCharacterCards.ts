import { useQuery } from '@tanstack/react-query';
import { cardService } from '../../services/cardService';
import { COCONUT_CARDS } from '../../constants/coconut';
import type { Card } from '../../types/card.types';

/**
 * Cards associated with each Coconut (for their artwork), keyed by Coconut key.
 * Names are matched on their English full name, images returned in the display language.
 */
export function useCoconutCharacterCards(language: string, enabled = true) {
  const cardLanguage = language === 'es' ? 'en' : language;

  return useQuery({
    queryKey: ['coconut-character-cards', cardLanguage],
    queryFn: async () => {
      const { results } = await cardService.searchCardsByFullName(
        COCONUT_CARDS.map((c) => ({ fullName: c.characterFullName, quantity: 1 })),
        cardLanguage
      );
      const byName = new Map(
        results.filter((r) => r.found && r.card).map((r) => [r.fullName.toLowerCase(), r.card as Card])
      );
      const byKey: Record<string, Card | undefined> = {};
      for (const coconut of COCONUT_CARDS) {
        byKey[coconut.key] = byName.get(coconut.characterFullName.toLowerCase());
      }
      return byKey;
    },
    staleTime: Infinity,
    enabled,
  });
}

export function getCardImageForLanguage(card: Card, language: string): string {
  const translation = card.translations.find((t) => t.language === language) || card.translations[0];
  return translation?.imageUrl || card.imageUrl;
}

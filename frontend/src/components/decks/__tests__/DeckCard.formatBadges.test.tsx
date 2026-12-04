import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DeckCard } from '../DeckCard';
import type { DeckSummary } from '../../../types/deck.types';

vi.mock('../../../i18n/LanguageContext', async () => {
  const { translations } = await vi.importActual<typeof import('../../../i18n/translations')>('../../../i18n/translations');
  return {
    useLanguage: () => ({ t: translations.fr, language: 'fr', setLanguage: vi.fn() }),
    useTranslation: () => translations.fr,
  };
});

vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({ user: null, isAuthenticated: false }),
}));

vi.mock('../../../contexts/CurrencyContext', () => ({
  useCurrency: () => ({ formatPrice: (n: number) => `${n} €` }),
}));

const summary = (overrides: Partial<DeckSummary>): DeckSummary => ({
  id: 'd1',
  name: 'Deck',
  colors: ['Amber', 'Ruby'],
  youtubeUrl: null,
  isPublic: true,
  updatedAt: new Date(),
  format: 'CORE',
  user: { id: 'u1', username: 'someone', discordUsername: null, avatar: null },
  _count: { likes: 0 },
  totalCards: 60,
  nonInkableCount: 0,
  isValidCore: false,
  isValidInfinity: false,
  ...overrides,
} as DeckSummary);

/** Format badges shown on the card, as "KIND:valid" strings. */
function badges(deck: DeckSummary): string[] {
  const { container } = render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <DeckCard deck={deck} />
      </MemoryRouter>
    </QueryClientProvider>
  );
  return Array.from(container.querySelectorAll('[data-format]')).map(
    (el) => `${el.getAttribute('data-format')}:${el.getAttribute('data-valid')}`
  );
}

describe('DeckCard format badges', () => {
  it('shows only CORE when the deck is CORE legal (INFINITY is implied)', () => {
    expect(badges(summary({ isValidCore: true, isValidInfinity: true }))).toEqual(['CORE:true']);
  });

  it('shows INFINITY when the deck is not CORE legal', () => {
    expect(badges(summary({ isValidInfinity: true }))).toEqual(['INFINITY:true']);
  });

  it('shows COCONUT alone for a Coconut deck that is not INFINITY legal', () => {
    expect(badges(summary({ coconutKey: 'stitch-rock-star', isValidCoconut: true }))).toEqual(['COCONUT:true']);
  });

  it('flags an invalid Coconut next to a valid format', () => {
    expect(badges(summary({ isValidInfinity: true, coconutKey: 'stitch-rock-star', isValidCoconut: false }))).toEqual([
      'INFINITY:true',
      'COCONUT:false',
    ]);
  });

  it('shows a single invalid badge when the deck is legal nowhere', () => {
    expect(badges(summary({}))).toEqual(['INVALID:false']);
    expect(badges(summary({ coconutKey: 'stitch-rock-star', isValidCoconut: false }))).toEqual(['INVALID:false']);
  });
});

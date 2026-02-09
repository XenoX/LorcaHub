import { CardType, CardRarity, DeckFormat } from '@/types/card.types';
import type { Card, CardTranslation } from '@/types/card.types';
import type { DeckCard, DeckWithCards } from '@/types/deck.types';

/**
 * Create a mock card with minimal required fields
 */
export const createMockCard = (
  overrides: Partial<Card> = {}
): Card => ({
  id: 'card-1',
  globalId: 1,
  setCode: '1',
  number: 1,
  variant: null,
  imageUrl: 'https://example.com/card.jpg',
  imageFoilUrl: null,
  hasNonFoil: true,
  hasFoil: false,
  cost: 2,
  inkwell: true,
  type: CardType.CHARACTER,
  rarity: CardRarity.COMMON,
  colors: ['Amber'],
  strength: 2,
  willpower: 3,
  lore: 1,
  moveCost: null,
  coreAllowed: true,
  coreBannedSince: null,
  infinityAllowed: true,
  infinityBannedSince: null,
  artists: ['Artist Name'],
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  translations: [
    {
      id: 'trans-1',
      cardId: 'card-1',
      language: 'en',
      name: 'Test Card',
      version: 'Hero',
      fullName: 'Test Card - Hero',
      text: 'Test ability text',
      flavorText: 'Test flavor text',
      imageUrl: 'https://example.com/card.jpg',
      abilities: [],
      keywordAbilities: [],
      subtypes: [],
    },
  ],
  ...overrides,
});

/**
 * Create a mock deck card with minimal required fields
 */
export const createMockDeckCard = (
  overrides: Partial<DeckCard> = {}
): DeckCard => ({
  id: 'dc-1',
  deckId: 'deck-1',
  cardId: 'card-1',
  quantity: 4,
  isSideboard: false,
  card: createMockCard(),
  ...overrides,
});

/**
 * Create a mock deck with cards
 */
export const createMockDeck = (
  overrides: Partial<DeckWithCards> = {}
): DeckWithCards => ({
  id: 'deck-1',
  userId: 'user-1',
  name: 'Test Deck',
  description: 'Test description',
  format: DeckFormat.CORE,
  colors: ['Amber'],
  archetypes: [],
  isValid: true,
  isPublic: false,
  sharedWithTeam: true,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  deckCards: [],
  ...overrides,
});

/**
 * Create a mock card translation with minimal required fields
 */
export const createMockCardTranslation = (
  overrides: Partial<CardTranslation> = {}
): CardTranslation => ({
  id: 'trans-1',
  cardId: 'card-1',
  language: 'en',
  name: 'Test Card',
  version: 'Hero',
  fullName: 'Test Card - Hero',
  text: 'Test card text',
  flavorText: null,
  imageUrl: 'https://example.com/card.jpg',
  abilities: [],
  keywordAbilities: [],
  subtypes: [],
  ...overrides,
});

/**
 * Create a mock user
 */
export const createMockUser = (overrides: any = {}) => ({
  id: 'user-1',
  username: 'testuser',
  email: 'test@example.com',
  avatar: null,
  discordId: null,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  ...overrides,
});

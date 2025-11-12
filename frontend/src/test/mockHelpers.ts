import { Card, CardType, CardRarity, CardTranslation } from '@/types/card.types';

export function createMockCard(overrides?: Partial<Card>): Card {
  return {
    id: '1',
    globalId: 1,
    setCode: '1',
    number: 1,
    variant: null,
    type: CardType.CHARACTER,
    cost: 3,
    inkwell: true,
    colors: ['Amber'],
    strength: 2,
    willpower: 2,
    lore: 1,
    moveCost: null,
    rarity: CardRarity.COMMON,
    imageUrl: 'https://example.com/card.jpg',
    imageFoilUrl: null,
    hasNonFoil: true,
    hasFoil: false,
    cardMarketUrl: null,
    cardMarketProductId: null,
    coreAllowed: true,
    coreBannedSince: null,
    infinityAllowed: true,
    infinityBannedSince: null,
    subtypes: [],
    artists: [],
    translations: [createMockCardTranslation()],
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
    ...overrides,
  };
}

export function createMockCardTranslation(overrides?: Partial<CardTranslation>): CardTranslation {
  return {
    id: 'trans-1',
    cardId: '1',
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
  };
}

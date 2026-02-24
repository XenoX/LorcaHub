export enum CardType {
  CHARACTER = 'CHARACTER',
  ACTION = 'ACTION',
  ITEM = 'ITEM',
  LOCATION = 'LOCATION',
}

export enum CardRarity {
  COMMON = 'COMMON',
  UNCOMMON = 'UNCOMMON',
  RARE = 'RARE',
  SUPER_RARE = 'SUPER_RARE',
  LEGENDARY = 'LEGENDARY',
  EPIC = 'EPIC',
  ENCHANTED = 'ENCHANTED',
  ICONIC = 'ICONIC',
  SPECIAL = 'SPECIAL',
}

export enum DeckFormat {
  INFINITY = 'INFINITY',
  CORE = 'CORE',
}

export enum SortOrder {
  ASC = 'ASC',
  DESC = 'DESC',
}

export interface CardTranslation {
  id: string;
  cardId: string;
  language: string;
  name: string;
  version: string | null;
  fullName: string;
  text: string;
  flavorText: string | null;
  imageUrl: string;
  abilities: string[];
  keywordAbilities: string[];
  subtypes: string[]; // Translated subtypes for this language
  story?: string | null;
  cardIdentifier?: string | null;
}

export interface CardMarketPrice {
  id: string;
  cardId: string;
  language: string;
  productId: number;
  sell: number | null;
  low: number | null;
  lowExPlus: number | null;
  lowFoil: number | null;
  avg: number | null;
  trend: number | null;
  trendFoil: number | null;
  lastUpdated: Date;
}

export interface Card {
  id: string;
  globalId: number;
  setCode: string;
  number: number;
  variant: string | null;

  // Attributs de jeu
  type: CardType;
  cost: number;
  inkwell: boolean;
  colors: string[];

  // Stats
  strength: number | null;
  willpower: number | null;
  lore: number | null;
  moveCost: number | null;

  // Métadonnées
  rarity: CardRarity;
  imageUrl: string;
  imageFoilUrl: string | null;
  hasNonFoil: boolean;
  hasFoil: boolean;
  cardMarketUrl?: string | null;
  cardMarketProductId?: number | null;

  // Légalité par format
  coreAllowed: boolean;
  coreBannedSince: Date | null;
  infinityAllowed: boolean;
  infinityBannedSince: Date | null;

  // Données supplémentaires
  artists: string[];

  // Relations
  translations: CardTranslation[];
  cardMarketPrices?: CardMarketPrice[];

  createdAt: Date;
  updatedAt: Date;
}

export type ComparisonOperator = 'min' | 'max' | 'equal';

export type CardSortBy = 'set' | 'name' | 'cost' | 'color' | 'popularity' | 'rarity';

export interface NumericFilter {
  operator: ComparisonOperator;
  value: number;
}

export interface CardFilters {
  // Filtres simples
  colors?: string[];
  bicolorOnly?: boolean;
  rarities?: CardRarity[];
  costs?: number[];
  inkwell?: boolean;
  setCodes?: string[];
  setType?: string[];
  types?: CardType[];
  format?: DeckFormat;
  subtypes?: string[];
  licenses?: string[];
  includeSongs?: boolean;

  // Filtre collection (côté client uniquement)
  showOnlyOwned?: boolean;

  // Filtres numériques avancés
  strength?: NumericFilter;
  willpower?: NumericFilter;
  lore?: NumericFilter;

  // Recherche texte
  query?: string;
  keyword?: string;
  language?: string;
  searchMode?: 'name' | 'full';

  // Pagination
  limit?: number;
  offset?: number;

  // Tri
  sortOrder?: SortOrder;
  sortBy?: CardSortBy;

  // Deduplication: remove duplicate card names, keeping only most recent version
  deduplicate?: boolean;

  // Minimal response: return only id, colors, imageUrl, fullName
  minimal?: boolean;
}

export interface CardSearchResponse {
  cards: Card[];
  total: number;
  limit: number;
  offset: number;
}

export const LORCANA_COLORS = [
  'Amber',
  'Amethyst',
  'Emerald',
  'Ruby',
  'Sapphire',
  'Steel',
] as const;

export type LorcanaColor = typeof LORCANA_COLORS[number];

// Popular Cards Types
export type PopularCardFormat = 'CORE' | 'INFINITY' | 'ALL';

export interface PopularCardFilters {
  format?: PopularCardFormat;
  colors?: string[];
  rarities?: CardRarity[];
  limit?: number;
  offset?: number;
  language?: string;
}

export interface PopularCard {
  cardId: string;
  fullName: string;
  imageUrl: string;
  fallbackImageUrl: string;
  colors: string[];
  rarity: CardRarity;
  type: CardType;
  cost: number;
  setCode: string;
  number: number;
  deckCount: number;
  totalDecks: number;
  percentage: number;
  coreAllowed: boolean;
  infinityAllowed: boolean;
}

export interface PopularCardWithCollection extends PopularCard {
  owned: number;
  foilOwned: number;
}

export interface PopularCardsResponse {
  cards: PopularCard[];
  total: number;
}

export interface PopularCardsWithCollectionResponse {
  cards: PopularCardWithCollection[];
  total: number;
}

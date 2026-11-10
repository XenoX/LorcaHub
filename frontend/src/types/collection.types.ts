import { Card, CardRarity, CardType } from './card.types';

export interface SetTranslation {
  id: string;
  setId: string;
  language: string;
  name: string;
}

export interface Set {
  id: string;
  number: number;
  setCode: string;
  type: string;
  releaseDate: Date | null;
  prereleaseDate: Date | null;
  hasAllCards: boolean;
  coreAllowed: boolean;
  infinityAllowed: boolean;
  translations: SetTranslation[];
  createdAt: Date;
  updatedAt: Date;
}

export interface UserCardCollection {
  id: string;
  userId: string;
  cardId: string;
  quantity: number;
  foilQuantity: number;
  wishQuantity: number;
  wishFoilQuantity: number;
  tradeQuantity: number;
  tradeFoilQuantity: number;
  card: Card;
  createdAt: Date;
  updatedAt: Date;
}

export interface SetCollectionStats {
  setCode: string;
  setNumber: number;
  setName: string;
  setType: string;
  releaseDate: string | null;
  prereleaseDate: string | null;
  coreAllowed: boolean;

  // Progress bar 1: Non-foil standard cards (COMMON, UNCOMMON, RARE, SUPER_RARE, LEGENDARY)
  standardOwned: number;
  standardTotal: number;

  // Progress bar 2: Foil + special cards (EPIC, ENCHANTED, ICONIC, SPECIAL)
  specialOwned: number;
  specialTotal: number;

  // Flag if this set matches search/filters
  isActive: boolean;

  // Total price of owned cards in this set (CardMarket trend prices)
  totalPrice: number | null;

  // Total number of copies owned (sum of all quantity + foilQuantity)
  totalQuantity: number;
}

export type FoilMode = 'all' | 'foil' | 'non-foil';
export type CollectionMode = 'master' | 'play';
export type ShowMode = 'all' | 'owned' | 'missing';

export interface CollectionFilters {
  foilMode: FoilMode;
  collectionMode: CollectionMode;
  playsetQuantity: number;
  showMode?: ShowMode;
  query?: string;
  colors?: string[];
  rarities?: CardRarity[];
  types?: CardType[];
  costs?: number[];
  inkwell?: boolean;
  considerReprints?: boolean;
  // With considerReprints: also count promos, enchanted, epic, iconic... as the same card
  includeAlternateVersions?: boolean;
}

export interface CardWithCollectionInfo {
  card: Card;
  quantity: number;
  foilQuantity: number;
  wishQuantity?: number;
  wishFoilQuantity?: number;
  tradeQuantity?: number;
  tradeFoilQuantity?: number;
  ownedViaReprint?: number;
}

export interface ChapterCardsResponse {
  set: Set | null;
  cards: CardWithCollectionInfo[];
}

export interface SpecialCardsSection {
  section: string;
  cards: CardWithCollectionInfo[];
}

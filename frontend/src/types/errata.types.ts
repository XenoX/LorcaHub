export type ErrataTextType =
  | 'NAME'
  | 'CLASSIFICATION'
  | 'EFFECT'
  | 'ABILITY'
  | 'KEYWORD_REMINDER'
  | 'LORE_VALUE'
  | 'FLAVOR_TEXT'
  | 'OTHER';

// Single source of truth for the 8 text-type values, used to build every
// <select>/filter option list so it can never drift from the enum.
export const ERRATA_TEXT_TYPES: ErrataTextType[] = [
  'NAME',
  'CLASSIFICATION',
  'EFFECT',
  'ABILITY',
  'KEYWORD_REMINDER',
  'LORE_VALUE',
  'FLAVOR_TEXT',
  'OTHER',
];

export interface ErrataCardRef {
  id: string;
  setCode: string;
  number: number;
  variant: string | null;
  imageUrl: string;
  name: string;
  fullName: string;
}

export interface Errata {
  id: string;
  language: string;
  textType: ErrataTextType;
  originalText: string;
  correctedText: string;
  isOfficial: boolean;
  gameplayImpact: boolean;
  sourceUrl: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  cards: ErrataCardRef[];
}

export interface ErrataFilters {
  language?: string;
  setCodes?: string[];
  colors?: string[];
  rarities?: string[];
  types?: string[];
  textTypes?: ErrataTextType[];
  isOfficial?: boolean;
  gameplayImpact?: boolean;
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface ErrataSearchResponse {
  errata: Errata[];
  total: number;
  limit: number;
  offset: number;
}

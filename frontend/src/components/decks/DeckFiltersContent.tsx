import { useLanguage } from '@/i18n/LanguageContext';
import { DeckFormat, DECK_ARCHETYPES, type DeckListFormat } from '@/types/deck.types';
import { LORCANA_COLORS } from '@/types/card.types';
import { ColorIcon } from '@/components/cards/ColorIcon';
import { CollectionThreshold } from './CollectionThreshold';
import { CardSearchAutocomplete, type SelectedFilter } from '@/components/cards/CardSearchAutocomplete';
import { ThumbsUp, ArrowUpDown } from 'lucide-react';
import type { DeckFiltersType } from './DeckFilters';
import { DeckKindToggle } from './DeckKindToggle';
import type { DeckKindFilter } from '@/utils/deckKind';

type SortOption = 'default' | 'updatedAt_desc' | 'updatedAt_asc' | 'createdAt_desc' | 'createdAt_asc' | 'likes_desc';

interface DeckFiltersContentProps {
  filters: DeckFiltersType;
  onChange: (filters: DeckFiltersType) => void;
  showLikedFilter: boolean;
  showCollectionFilter: boolean;
  sortOption?: SortOption;
  onSortChange?: (sort: SortOption) => void;
  showSortFilter?: boolean;
  /** Decks / lists toggle (hidden when not given) */
  kind?: DeckKindFilter;
  onKindChange?: (kind: DeckKindFilter) => void;
}

export function DeckFiltersContent({
  filters,
  onChange,
  showLikedFilter,
  showCollectionFilter,
  sortOption,
  onSortChange,
  showSortFilter,
  kind,
  onKindChange,
}: DeckFiltersContentProps) {
  const { t, language } = useLanguage();

  const handleFormatChange = (format: DeckListFormat | undefined) => {
    onChange({ ...filters, format });
  };

  const handleCardSearchChange = (cardFilters: SelectedFilter[]) => {
    onChange({ ...filters, cardSearch: cardFilters });
  };

  const toggleColor = (color: string) => {
    const newColors = filters.colors.includes(color)
      ? filters.colors.filter(c => c !== color)
      : [...filters.colors, color];
    if (newColors.length === LORCANA_COLORS.length) {
      onChange({ ...filters, colors: [] });
    } else {
      onChange({ ...filters, colors: newColors });
    }
  };

  const toggleTag = (tag: string) => {
    const newTags = filters.tags.includes(tag)
      ? filters.tags.filter(t => t !== tag)
      : [...filters.tags, tag];
    onChange({ ...filters, tags: newTags });
  };

  const toggleLiked = () => {
    onChange({ ...filters, liked: !filters.liked });
  };

  const handleCollectionChange = (value: number) => {
    onChange({ ...filters, collectionMin: value });
  };

  return (
    <div className="space-y-6">
      {/* Decks / lists */}
      {kind !== undefined && onKindChange && (
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-3">
            {t.decks.lists.typeLabel}
          </label>
          <DeckKindToggle value={kind} onChange={onKindChange} fullWidth />
        </div>
      )}

      {/* Card search */}
      <div>
        <label className="block text-sm font-medium text-gray-400 mb-3">
          {t.decks?.searchByCard || 'Search by card...'}
        </label>
        <CardSearchAutocomplete
          selectedFilters={filters.cardSearch}
          onFiltersChange={handleCardSearchChange}
          language={language}
          placeholder={t.decks?.searchByCard || 'Search by card...'}
          autoSubmitOnBlur
        />
      </div>

      {/* Sort */}
      {showSortFilter && sortOption && onSortChange && (
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-3 flex items-center gap-2">
            <ArrowUpDown className="w-4 h-4" />
            {t.cardList?.sortBy || 'Sort by'}
          </label>
          <select
            value={sortOption}
            onChange={(e) => onSortChange(e.target.value as SortOption)}
            className="w-full bg-gray-700 text-white text-sm rounded-lg px-4 py-3 border border-gray-600 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 outline-none"
          >
            <option value="default">{t.decks.sort?.default || 'Default'}</option>
            <option value="likes_desc">{t.decks.sort?.popularity || 'Popularity'}</option>
            <option value="updatedAt_desc">{t.decks.sort?.lastModifiedDesc || 'Last modified (newest)'}</option>
            <option value="updatedAt_asc">{t.decks.sort?.lastModifiedAsc || 'Last modified (oldest)'}</option>
            <option value="createdAt_desc">{t.decks.sort?.createdDesc || 'Created (newest)'}</option>
            <option value="createdAt_asc">{t.decks.sort?.createdAsc || 'Created (oldest)'}</option>
          </select>
        </div>
      )}

      {/* Format */}
      <div>
        <label className="block text-sm font-medium text-gray-400 mb-3">
          Format
        </label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => handleFormatChange(undefined)}
            className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
              filters.format === undefined
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-white'
            }`}
          >
            {t.common?.all || 'Tous'}
          </button>
          <button
            type="button"
            onClick={() => handleFormatChange(DeckFormat.INFINITY)}
            className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
              filters.format === DeckFormat.INFINITY
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-white'
            }`}
          >
            Infinity
          </button>
          <button
            type="button"
            onClick={() => handleFormatChange(DeckFormat.CORE)}
            className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
              filters.format === DeckFormat.CORE
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-white'
            }`}
          >
            Core
          </button>
          <button
            type="button"
            onClick={() => handleFormatChange('COCONUT')}
            className={`flex-1 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
              filters.format === 'COCONUT'
                ? 'bg-purple-600 text-white'
                : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-white'
            }`}
          >
            Coconut
          </button>
        </div>
      </div>

      {/* Colors */}
      <div>
        <label className="block text-sm font-medium text-gray-400 mb-3">
          {t.filters?.colors || 'Couleurs'}
        </label>
        <div className="grid grid-cols-6 gap-2">
          {LORCANA_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => toggleColor(color)}
              className={`p-3 rounded-lg transition-all flex items-center justify-center ${
                filters.colors.includes(color)
                  ? 'bg-purple-600/30 ring-2 ring-purple-500'
                  : 'bg-gray-700/50 hover:bg-gray-700'
              }`}
              title={color}
            >
              <ColorIcon color={color} size="md" />
            </button>
          ))}
        </div>
      </div>

      {/* Archetypes */}
      <div>
        <label className="block text-sm font-medium text-gray-400 mb-3">
          {t.filters?.archetypes || 'Archétypes'}
        </label>
        <div className="flex flex-wrap gap-2">
          {DECK_ARCHETYPES.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => toggleTag(tag)}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                filters.tags.includes(tag)
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-700/50 text-gray-400 hover:bg-gray-700 hover:text-white'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {/* Liked filter */}
      {showLikedFilter && (
        <div>
          <button
            type="button"
            onClick={toggleLiked}
            className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
              filters.liked
                ? 'bg-blue-600/20 border border-blue-500/50 text-blue-400'
                : 'bg-gray-700/50 border border-transparent text-gray-400 hover:bg-gray-700 hover:text-white'
            }`}
          >
            <ThumbsUp className={`w-5 h-5 ${filters.liked ? 'fill-current' : ''}`} />
            {t.decks?.showLiked || 'Mes favoris uniquement'}
          </button>
        </div>
      )}

      {/* Collection threshold */}
      {showCollectionFilter && (
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-3">
            {t.filters?.collectionPercent || '% Collection'} min.
          </label>
          <CollectionThreshold
            value={filters.collectionMin}
            onChange={handleCollectionChange}
            fullWidth
          />
        </div>
      )}

    </div>
  );
}

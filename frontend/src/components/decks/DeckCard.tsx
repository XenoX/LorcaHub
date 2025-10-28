import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { DeckWithCards } from '../../types/deck.types';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import { ColorIcon } from '../cards/ColorIcon';
import { CardStackIcon } from '../cards/CardStackIcon';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { calculateDeckFormatValidity } from '../../utils/deckValidation';
import { deckService } from '../../services/deckService';
import { formatRelativeTime } from '../../utils/dateUtils';

interface DeckCardProps {
  deck: DeckWithCards;
  onDelete?: (deckId: string) => void;
  showCreator?: boolean;
  // Comparison mode
  isSelected?: boolean;
  onToggleSelect?: (deckId: string) => void;
  canSelectMore?: boolean;
}

const COLOR_MAP: Record<string, string> = {
  Amber: '#FBBF24',
  Amethyst: '#A855F7',
  Emerald: '#10B981',
  Ruby: '#EF4444',
  Sapphire: '#3B82F6',
  Steel: '#6B7280',
};

function getCardBorderStyle(colors: string[]) {
  if (colors.length === 0) {
    return { border: '2px solid #374151' }; // gray-700
  }

  if (colors.length === 1) {
    const color = COLOR_MAP[colors[0]] || '#6B7280';
    return { border: `2px solid ${color}` };
  }

  // Multiple colors: gradient
  const gradientColors = colors.map(c => COLOR_MAP[c] || '#6B7280').join(', ');
  return {
    border: '2px solid transparent',
    backgroundImage: `linear-gradient(#1F2937, #1F2937), linear-gradient(135deg, ${gradientColors})`,
    backgroundOrigin: 'border-box',
    backgroundClip: 'padding-box, border-box',
  };
}

export function DeckCard({ deck, onDelete, showCreator = false, isSelected = false, onToggleSelect, canSelectMore = true }: DeckCardProps) {
  const { t } = useLanguage();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Local state for optimistic UI updates
  const [optimisticLiked, setOptimisticLiked] = useState<boolean | null>(null);
  const [optimisticCount, setOptimisticCount] = useState<number | null>(null);

  // Calculate total cards from deckCards (excluding sideboard)
  const totalCards = deck.deckCards?.filter(dc => !dc.isSideboard).reduce((sum, dc) => sum + dc.quantity, 0) ?? 0;

  // Get border style based on deck colors
  const borderStyle = getCardBorderStyle(deck.colors);

  // Calculate validity in both formats
  const { coreValid, infinityValid } = calculateDeckFormatValidity(deck);

  // Check if user has liked this deck (use optimistic state if available)
  const hasLiked = optimisticLiked !== null ? optimisticLiked : (deck.likes && deck.likes.length > 0);

  // Get likes count (use optimistic count if available)
  const likesCount = optimisticCount !== null ? optimisticCount : (deck._count?.likes ?? 0);

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = () => {
    if (onDelete) {
      onDelete(deck.id);
    }
    setShowDeleteConfirm(false);
  };

  // Like mutation
  const likeMutation = useMutation({
    mutationFn: () => deckService.toggleLike(deck.id),
    onMutate: async () => {
      // Cancel any outgoing refetches to avoid overwriting our optimistic update
      await queryClient.cancelQueries({ queryKey: ['decks'] });

      // Snapshot the previous value
      const previousDecks = queryClient.getQueryData(['decks']);

      // Optimistic update
      const currentLiked = deck.likes && deck.likes.length > 0;
      const currentCount = deck._count?.likes ?? 0;

      setOptimisticLiked(!currentLiked);
      setOptimisticCount(currentLiked ? currentCount - 1 : currentCount + 1);

      // Return context with the snapshot value
      return { previousDecks };
    },
    onSuccess: async () => {
      // Wait for the queries to be invalidated and refetched
      await queryClient.invalidateQueries({ queryKey: ['decks'] });
    },
    onError: (_err, _variables, context) => {
      // Rollback to the previous value on error
      if (context?.previousDecks) {
        queryClient.setQueryData(['decks'], context.previousDecks);
      }
      // Reset optimistic state
      setOptimisticLiked(null);
      setOptimisticCount(null);
    },
    onSettled: () => {
      // Reset optimistic state after everything is settled
      setOptimisticLiked(null);
      setOptimisticCount(null);
    },
  });

  const handleLikeClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      // Redirect to login if not authenticated
      window.location.href = '/login';
      return;
    }

    likeMutation.mutate();
  };

  const handleSelectClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (onToggleSelect) {
      onToggleSelect(deck.id);
    }
  };

  return (
    <>
      <Link
        to={`/decks/${deck.id}`}
        className={`block bg-gray-800 rounded-lg p-6 hover:bg-gray-750 transition-all flex flex-col min-h-[200px] ${
          isSelected ? 'ring-4 ring-purple-500 ring-opacity-50 shadow-2xl shadow-purple-500/50' : ''
        }`}
        style={borderStyle}
      >
        <div className="flex justify-between items-start mb-3">
          <div className="flex-1">
            {/* Title and Colors on same line */}
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-bold text-white">{deck.name}</h3>
                {/* YouTube icon if URL exists */}
                {deck.youtubeUrl && (
                  <svg
                    className="w-5 h-5 text-red-600"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                  </svg>
                )}
              </div>

              {/* Colors on the right */}
              {deck.colors.length > 0 && (
                <div className="flex gap-1.5">
                  {deck.colors.map((color) => (
                    <ColorIcon key={color} color={color} size="sm" />
                  ))}
                </div>
              )}
            </div>

            {/* Format validity badges - smaller */}
            <div className="flex items-center gap-2 mb-2">
              {/* CORE format */}
              <span
                className={`px-2 py-0.5 rounded text-xs font-semibold flex items-center gap-1 ${
                  coreValid
                    ? 'bg-green-900/50 text-green-400'
                    : 'bg-red-900/50 text-red-400'
                }`}
              >
                {coreValid ? '✓' : '✕'} CORE
              </span>

              {/* INFINITY format */}
              <span
                className={`px-2 py-0.5 rounded text-xs font-semibold flex items-center gap-1 ${
                  infinityValid
                    ? 'bg-green-900/50 text-green-400'
                    : 'bg-red-900/50 text-red-400'
                }`}
              >
                {infinityValid ? '✓' : '✕'} INFINITY
              </span>
            </div>

            {/* Archetypes */}
            {deck.archetypes.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {deck.archetypes.map((archetype) => (
                  <span
                    key={archetype}
                    className="px-2 py-0.5 bg-amber-900/30 text-amber-400 rounded text-xs font-medium border border-amber-700/50"
                  >
                    {archetype}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Action buttons container */}
          <div className="flex gap-2 ml-4">
            {/* Select button for comparison */}
            {onToggleSelect && (
              <button
                onClick={handleSelectClick}
                disabled={!isSelected && !canSelectMore}
                className={`px-2 py-1 rounded text-xs font-semibold transition-all flex items-center gap-1 ${
                  isSelected
                    ? 'bg-purple-600 hover:bg-purple-700 text-white'
                    : !canSelectMore
                    ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                    : 'bg-gray-700 hover:bg-gray-600 text-white'
                }`}
                aria-label={isSelected ? t.decks.compare.selected : t.decks.compare.selectDeck}
              >
                {isSelected ? (
                  <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                ) : (
                  <div className="flex items-center gap-0.5">
                    <span className="text-xs">+</span>
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                    </svg>
                    <span className="text-xs mx-0.5">|</span>
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                    </svg>
                  </div>
                )}
              </button>
            )}

            {/* Delete button */}
            {onDelete && (
              <button
                onClick={handleDeleteClick}
                className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-xs transition"
                aria-label={t.decks.deleteDeck}
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Creator (if showCreator is true) */}
        {showCreator && deck.user && (
          <div className="text-gray-400 text-xs mb-2">
            {t.decks.createdBy}:{' '}
            <span
              className="text-purple-400 hover:text-purple-300 transition-colors underline cursor-pointer"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                window.location.href = `/profile/${deck.user?.id}`;
              }}
            >
              {deck.user.username || deck.user.discordUsername || 'Unknown'}
            </span>
          </div>
        )}

        {/* Spacer to push bottom content down */}
        <div className="flex-1"></div>

        {/* Bottom row: Last updated/Collection % + Card count + Likes */}
        <div className="flex items-center justify-between mt-3">
          {/* Left side: Last updated or Collection percentage */}
          <div className="flex items-center gap-2">
            {/* Collection percentage badge (if available) */}
            {deck.collectionPercentage !== undefined && user && (
              <div
                className={`px-2 py-0.5 rounded text-xs font-semibold ${
                  deck.collectionPercentage === 100
                    ? 'bg-green-900/50 text-green-400'
                    : deck.collectionPercentage >= 50
                    ? 'bg-orange-900/50 text-orange-400'
                    : 'bg-red-900/50 text-red-400'
                }`}
                title={t.decks.collectionPercentage}
              >
                {deck.collectionPercentage}%
              </div>
            )}

            {/* Last updated */}
            <div className="text-gray-500 text-xs">
              {formatRelativeTime(deck.updatedAt, t)}
            </div>
          </div>

          {/* Card count and Likes */}
          <div className="flex items-center gap-3">
            {/* Card count */}
            <div className="flex items-center gap-1 text-gray-400 text-xs">
              <CardStackIcon className="w-4 h-4" />
              <span>{totalCards}</span>
            </div>

            {/* Likes count - only show for public decks */}
            {deck.isPublic && (
              <button
                onClick={handleLikeClick}
                disabled={likeMutation.isPending}
                className={`flex items-center gap-1 text-xs transition-all hover:scale-110 ${
                  user ? 'cursor-pointer' : 'cursor-default'
                } ${hasLiked ? 'text-red-500' : 'text-gray-400'} ${
                  likeMutation.isPending ? 'opacity-50' : ''
                }`}
                title={user ? (hasLiked ? t.decks.unlikeDeck : t.decks.likeDeck) : t.decks.loginButton}
              >
                <svg
                  className="w-4 h-4"
                  fill={hasLiked ? 'currentColor' : 'none'}
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                  />
                </svg>
                <span>{likesCount}</span>
              </button>
            )}
          </div>
        </div>
      </Link>

      {/* Delete confirmation dialog - outside Link to avoid navigation issues */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleConfirmDelete}
        title={t.decks.deleteDeck}
        message={t.decks.confirmDelete}
        confirmLabel={t.common.confirm}
        cancelLabel={t.common.cancel}
        variant="danger"
      />
    </>
  );
}

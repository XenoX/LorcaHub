import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { DeckWithCards, DeckSummary } from '../../types/deck.types';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../contexts/AuthContext';
import { useCurrency } from '../../contexts/CurrencyContext';
import { ColorIcon, sortColors } from '../cards/ColorIcon';
import { CardStackIcon } from '../cards/CardStackIcon';
import inkcostIcon from '../../assets/icons/inkcost.svg';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { calculateDeckFormatValidity } from '../../utils/deckValidation';
import { deckService } from '../../services/deckService';
import { formatRelativeTime } from '../../utils/dateUtils';
import { Diff, Calendar, Swords, Infinity, Copyright, UsersRound, Sparkles, TreePalm, TriangleAlert, ListChecks } from 'lucide-react';
import { getCoconut, getCoconutTitle } from '../../constants/coconut';
import { coconutConfig, validateDeckForGameMode } from '../../utils/gameModeValidation';
import { getLocalizedImageUrl } from '../../utils/cardImageUtils';
import { getCardThumbnailUrl, fallbackToOriginalImage } from '../../utils/cardThumbnail';
import { DeckFolderMenu } from './folders/DeckFolderMenu';
import type { DeckFolderScope } from '../../types/deck.types';

// Type guard to check if deck has pre-calculated stats (DeckSummary)
function isDeckSummary(deck: DeckWithCards | DeckSummary): deck is DeckSummary {
  return 'totalCards' in deck && 'nonInkableCount' in deck && 'isValidCore' in deck;
}

interface DeckCardProps {
  deck: DeckWithCards | DeckSummary;
  onDelete?: (deckId: string) => void;
  showCreator?: boolean;
  // Comparison mode
  isSelected?: boolean;
  onToggleSelect?: (deckId: string) => void;
  canSelectMore?: boolean;
  // Team sharing toggle (only shown when user has a team)
  userTeamId?: string;
  /** Folder menu (only for those allowed to file decks in this scope) */
  folderScope?: DeckFolderScope;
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

  const sorted = sortColors(colors);

  if (sorted.length === 1) {
    const color = COLOR_MAP[sorted[0]] || '#6B7280';
    return { border: `2px solid ${color}` };
  }

  // Multiple colors: gradient
  const gradientColors = sorted.map(c => COLOR_MAP[c] || '#6B7280').join(', ');
  return {
    border: '2px solid transparent',
    backgroundImage: `linear-gradient(#1F2937, #1F2937), linear-gradient(135deg, ${gradientColors})`,
    backgroundOrigin: 'border-box',
    backgroundClip: 'padding-box, border-box',
  };
}

// Generate gradient style for deck title based on deck colors
function getTitleGradientStyle(colors: string[]): React.CSSProperties {
  if (colors.length === 0) {
    return { color: '#FFFFFF' };
  }

  const sorted = sortColors(colors);

  if (sorted.length === 1) {
    const color = COLOR_MAP[sorted[0]] || '#FFFFFF';
    return { color };
  }

  // Multiple colors: gradient text
  const gradientColors = sorted.map(c => COLOR_MAP[c] || '#6B7280').join(', ');
  return {
    backgroundImage: `linear-gradient(to right, ${gradientColors})`,
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    backgroundClip: 'text',
  };
}

const formatTitle = (template: string, format: string) => template.replace('{format}', format);

type FormatBadgeKind = 'CORE' | 'INFINITY' | 'COCONUT';

const FORMAT_BADGE_ICONS: Record<FormatBadgeKind, typeof Copyright> = {
  CORE: Copyright,
  INFINITY: Infinity,
  COCONUT: TreePalm,
};

/** Format validity badge: a text pill from `sm` up, an icon on small screens. */
function FormatBadge({ kind, label, valid, title }: { kind: FormatBadgeKind; label: string; valid: boolean; title: string }) {
  const Icon = FORMAT_BADGE_ICONS[kind];
  const colors = valid
    ? 'bg-green-500/20 text-green-400 border-green-500/30'
    : 'bg-red-500/20 text-red-400 border-red-500/30';

  return (
    <span
      className={`inline-flex items-center justify-center h-7 min-w-7 sm:h-6 sm:min-w-0 sm:px-2 rounded-full border text-[11px] font-bold tracking-wide transition-all ${colors}`}
      title={title}
      aria-label={title}
      data-format={kind}
      data-valid={valid}
    >
      <Icon size={14} className="sm:hidden" aria-hidden="true" />
      <span className="hidden sm:inline">{label}</span>
    </span>
  );
}

export function DeckCard({ deck, onDelete, showCreator = false, isSelected = false, onToggleSelect, canSelectMore = true, userTeamId, folderScope }: DeckCardProps) {
  const { t, language } = useLanguage();
  // A list is a free card list: no format, no validity, no comparison
  const isList = deck.kind === 'LIST';
  const keyCard = 'keyCard' in deck ? deck.keyCard : null;
  const keyCardImage = keyCard ? getLocalizedImageUrl(keyCard, language) : null;
  const { user } = useAuth();
  const { formatPrice } = useCurrency();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Local state for optimistic UI updates
  const [optimisticLiked, setOptimisticLiked] = useState<boolean | null>(null);
  const [optimisticCount, setOptimisticCount] = useState<number | null>(null);
  const [optimisticSharedWithTeam, setOptimisticSharedWithTeam] = useState<boolean | null>(null);

  // Use pre-calculated stats if available (DeckSummary), otherwise calculate from deckCards
  let totalCards: number;
  let nonInkableCount: number;
  let coreValid: boolean;
  let infinityValid: boolean;

  if (isDeckSummary(deck)) {
    // Use pre-calculated stats from server
    totalCards = deck.totalCards;
    nonInkableCount = deck.nonInkableCount;
    coreValid = deck.isValidCore;
    infinityValid = deck.isValidInfinity;
  } else {
    // Calculate from deckCards (original behavior)
    const mainDeckCards = deck.deckCards?.filter(dc => !dc.isSideboard) ?? [];
    totalCards = mainDeckCards.reduce((sum, dc) => sum + dc.quantity, 0);
    nonInkableCount = mainDeckCards
      .filter(dc => !dc.card.inkwell)
      .reduce((sum, dc) => sum + dc.quantity, 0);
    const validity = calculateDeckFormatValidity(deck);
    coreValid = validity.coreValid;
    infinityValid = validity.infinityValid;
  }

  // Format Coconut: only for decks with a Coconut card chosen
  const coconut = getCoconut(deck.coconutKey);
  let coconutValid = false;
  if (coconut) {
    if (isDeckSummary(deck)) {
      coconutValid = !!deck.isValidCoconut;
    } else if (deck.deckCards) {
      coconutValid = validateDeckForGameMode(deck, coconutConfig(coconut.key)!, language).allPassed;
    }
  }

  // Get border style based on deck colors
  // Lists: dashed teal frame instead of the ink colors, so they never pass for a deck
  const borderStyle = isList ? { border: '2px dashed rgba(45, 212, 191, 0.7)' } : getCardBorderStyle(deck.colors);

  // Check if user has liked this deck (use optimistic state if available)
  const hasLiked = optimisticLiked !== null ? optimisticLiked : (deck.likes && deck.likes.length > 0);

  // Get likes count (use optimistic count if available)
  const likesCount = optimisticCount !== null ? optimisticCount : (deck._count?.likes ?? 0);

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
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
      await queryClient.cancelQueries({ queryKey: ['decks'] });
      const previousDecks = queryClient.getQueryData(['decks']);
      const currentLiked = deck.likes && deck.likes.length > 0;
      const currentCount = deck._count?.likes ?? 0;
      setOptimisticLiked(!currentLiked);
      setOptimisticCount(currentLiked ? currentCount - 1 : currentCount + 1);
      return { previousDecks };
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['decks'] });
    },
    onError: (_err, _variables, context) => {
      if (context?.previousDecks) {
        queryClient.setQueryData(['decks'], context.previousDecks);
      }
      setOptimisticLiked(null);
      setOptimisticCount(null);
    },
    onSettled: () => {
      setOptimisticLiked(null);
      setOptimisticCount(null);
    },
  });

  const handleLikeClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      window.location.href = '/login';
      return;
    }
    likeMutation.mutate();
  };

  // Team share toggle mutation
  const teamShareMutation = useMutation({
    mutationFn: (newSharedState: boolean) => deckService.updateDeck(deck.id, { sharedWithTeam: newSharedState }),
    onMutate: async (newSharedState) => {
      await queryClient.cancelQueries({ queryKey: ['decks'] });
      setOptimisticSharedWithTeam(newSharedState);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['decks'] });
      await queryClient.invalidateQueries({ queryKey: ['teamDecksForUser'] });
      // Unsharing takes the deck out of team folders
      await queryClient.invalidateQueries({ queryKey: ['deckFolders'] });
    },
    onError: () => {
      setOptimisticSharedWithTeam(null);
    },
    onSettled: () => {
      setOptimisticSharedWithTeam(null);
    },
  });

  const handleTeamShareToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const currentShared = optimisticSharedWithTeam !== null ? optimisticSharedWithTeam : deck.sharedWithTeam;
    teamShareMutation.mutate(!currentShared);
  };

  // Determine current shared state (with optimistic update)
  const isSharedWithTeam = optimisticSharedWithTeam !== null ? optimisticSharedWithTeam : deck.sharedWithTeam;

  const handleCreatorClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(`/profile/${deck.user?.id}`);
  };

  return (
    <>
      <Link
        to={`/decks/${deck.id}`}
        className={`relative isolate overflow-hidden block rounded-xl p-4 transition-all group ${
          isList
            ? 'bg-gradient-to-br from-teal-950/70 via-gray-800 to-gray-800 hover:from-teal-900/60'
            : 'bg-gray-800 hover:bg-gray-750/80'
        } ${
          isSelected ? 'ring-4 ring-purple-500 ring-opacity-50 shadow-2xl shadow-purple-500/50' : ''
        }`}
        style={borderStyle}
      >
        {/* Key card artwork, faded behind the content (negative z-index inside the isolated card) */}
        {keyCardImage && (
          <img
            src={getCardThumbnailUrl(keyCardImage)}
            alt=""
            aria-hidden
            loading="lazy"
            decoding="async"
            onError={fallbackToOriginalImage}
            className="pointer-events-none absolute inset-y-0 -right-[5%] -z-10 h-full w-3/4 select-none object-cover opacity-15 transition-opacity duration-300 group-hover:opacity-25"
            style={{
              objectPosition: '50% 22%',
              maskImage: 'linear-gradient(to left, black 35%, transparent)',
              WebkitMaskImage: 'linear-gradient(to left, black 35%, transparent)',
            }}
          />
        )}
        {/* Header: Colors + Like + Delete */}
        <div className="flex justify-between items-center mb-4">
          {/* Colors */}
          <div className="flex gap-1.5">
            {deck.colors.length > 0 ? (
              sortColors(deck.colors).map((color) => (
                <ColorIcon key={color} color={color} size="sm" />
              ))
            ) : (
              <div className="w-6 h-6" /> // Placeholder for alignment
            )}
          </div>

          {/* Actions: Folders + Like + Team share + Delete */}
          <div className="flex items-center gap-2">
            {/* Folders (first, so the team page's top-right hover overlay never covers it) */}
            {folderScope && (
              <DeckFolderMenu
                deckId={deck.id}
                scope={folderScope}
                folderIds={'folderIds' in deck ? deck.folderIds ?? [] : []}
              />
            )}

            {/* Likes */}
            <button
              onClick={handleLikeClick}
              disabled={likeMutation.isPending}
              className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-sm transition-all ${
                hasLiked
                  ? 'text-blue-500 bg-blue-500/10'
                  : 'text-gray-400 hover:text-blue-400 hover:bg-blue-500/10'
              } ${likeMutation.isPending ? 'opacity-50' : ''}`}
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
                  d="M14 9V5a3 3 0 00-3-3l-4 9v11h11.28a2 2 0 002-1.7l1.38-9a2 2 0 00-2-2.3H14zM7 22H4a2 2 0 01-2-2v-7a2 2 0 012-2h3"
                />
              </svg>
              <span className="font-medium">{likesCount}</span>
            </button>

            {/* Team share toggle - only visible if user has a team and owns the deck */}
            {userTeamId && user && ('userId' in deck ? deck.userId === user.id : deck.user?.id === user.id) && (
              <button
                onClick={handleTeamShareToggle}
                disabled={teamShareMutation.isPending}
                className={`p-1.5 rounded-lg text-xs transition-all ${
                  isSharedWithTeam
                    ? 'text-purple-400 bg-purple-500/20 hover:bg-purple-500/30'
                    : 'text-gray-500 hover:text-purple-400 hover:bg-purple-500/10'
                } ${teamShareMutation.isPending ? 'opacity-50' : ''}`}
                title={isSharedWithTeam ? (t.decks.sharedWithTeam || 'Shared with team') : (t.decks.shareWithTeam || 'Share with team')}
              >
                <UsersRound className="w-4 h-4" />
              </button>
            )}

            {/* Delete button - always visible but discreet */}
            {onDelete && (
              <button
                onClick={handleDeleteClick}
                className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg text-xs transition-all"
                aria-label={t.decks.deleteDeck}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Title + YouTube */}
        <h3 className="text-lg font-semibold mb-1 flex items-center gap-2">
          {isList && (
            <ListChecks className="w-5 h-5 text-teal-400 flex-shrink-0" aria-label={t.decks.lists.badge} />
          )}
          <span className="truncate" style={getTitleGradientStyle(deck.colors)}>{deck.name}</span>
          {deck.youtubeUrl && (
            <svg
              className="w-4 h-4 text-red-500 flex-shrink-0"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
            </svg>
          )}
        </h3>

        {/* Creator + Date */}
        <div className="text-sm text-gray-400 mb-3 flex items-center gap-1">
          {showCreator && deck.user && (
            <>
              <span
                onClick={handleCreatorClick}
                className="text-purple-400 hover:text-purple-300 transition-colors cursor-pointer flex items-center gap-1"
              >
                {'isCreator' in deck && deck.isCreator && (
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                )}
                @{deck.user.username || deck.user.discordUsername || 'Unknown'}
              </span>
              <span className="text-gray-600">·</span>
            </>
          )}
          <span className="text-gray-500">{formatRelativeTime(deck.updatedAt, t)}</span>
        </div>

        {/* Separator */}
        <div className="border-t border-gray-700/50 my-3" />

        {/* Footer: Stats + Formats */}
        <div className="flex items-center justify-between">
          {/* Left: Card count + Non-inkable + Collection */}
          <div className="flex items-center gap-3">
            {/* Card count */}
            <div className="flex items-center gap-1 text-gray-400 text-sm" title={t.decks.cards}>
              <CardStackIcon className="w-4 h-4" />
              <span className="font-medium leading-none">{totalCards}</span>
            </div>

            {/* Non-inkable count (decks only) */}
            {!isList && (
              <div className="flex items-center gap-1 text-gray-400 text-sm" title={t.decks.nonInkableCards}>
                <img src={inkcostIcon} alt="Non-inkable" className="w-4 h-4" />
                <span className="font-medium leading-none">{nonInkableCount}</span>
              </div>
            )}

            {/* Collection percentage - only available on DeckWithCards */}
            {'collectionPercentage' in deck && deck.collectionPercentage !== undefined && user && (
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

            {/* Session count - only shown if > 0 */}
            {'sessionCount' in deck && deck.sessionCount !== undefined && deck.sessionCount > 0 && (
              <div className="flex items-center gap-1 text-gray-400 text-sm" title={t.decks.sessions}>
                <Calendar className="w-4 h-4" />
                <span className="font-medium leading-none">{deck.sessionCount}</span>
              </div>
            )}

            {/* Match count - only shown if > 0 */}
            {'matchCount' in deck && deck.matchCount !== undefined && deck.matchCount > 0 && (
              <div className="flex items-center gap-1 text-gray-400 text-sm" title={t.decks.matches}>
                <Swords className="w-4 h-4" />
                <span className="font-medium leading-none">{deck.matchCount}</span>
              </div>
            )}

            {/* Total price - only shown if available */}
            {'totalPrice' in deck && deck.totalPrice !== undefined && deck.totalPrice > 0 && (
              <span className="text-gray-500 text-xs" title={t.decks.estimatedPrice}>
                {formatPrice(deck.totalPrice, { decimals: false })}
              </span>
            )}
          </div>

          {/* Right: format badges + Compare checkbox */}
          <div className="flex items-center gap-2">
            {isList ? (
              <span
                className="inline-flex items-center gap-1 h-6 px-2 rounded-full border text-[11px] font-bold tracking-wide uppercase bg-teal-500/20 text-teal-300 border-teal-500/40"
                title={t.decks.lists.listHint}
                data-kind="LIST"
              >
                <ListChecks size={14} aria-hidden="true" />
                {t.decks.lists.badge}
              </span>
            ) : (
            <div className="flex items-center gap-1">
              {/* CORE implies INFINITY (same rules, smaller card pool): only show the strictest valid one */}
              {coreValid ? (
                <FormatBadge kind="CORE" label="CORE" valid title={formatTitle(t.decks.formatValid, 'CORE')} />
              ) : infinityValid ? (
                <FormatBadge kind="INFINITY" label="INFINITY" valid title={formatTitle(t.decks.formatValid, 'INFINITY')} />
              ) : null}
              {/* Coconut validity only makes sense for the Coconut chosen on the deck */}
              {coconut && (coconutValid || coreValid || infinityValid) && (
                <FormatBadge
                  kind="COCONUT"
                  label="COCONUT"
                  valid={coconutValid}
                  title={`${getCoconutTitle(coconut)} — ${coconutValid ? t.decks.coconutValid : t.decks.coconutInvalid}`}
                />
              )}
              {!coreValid && !infinityValid && !coconutValid && (
                // Legal in no format: a discreet warning icon rather than a loud badge
                <span
                  className="inline-flex items-center justify-center w-6 h-6 text-red-400/70"
                  title={coconut ? `${t.decks.invalidAllFormats} (${getCoconutTitle(coconut)})` : t.decks.invalidAllFormats}
                  aria-label={t.decks.invalidAllFormats}
                  data-format="INVALID"
                  data-valid="false"
                >
                  <TriangleAlert size={16} aria-hidden="true" />
                </span>
              )}
            </div>
            )}

            {/* Compare button (decks only) */}
            {onToggleSelect && !isList && (
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (onToggleSelect) onToggleSelect(deck.id);
                }}
                disabled={!isSelected && !canSelectMore}
                className={`p-1.5 rounded-lg transition-all ${
                  isSelected
                    ? 'bg-purple-500 text-white'
                    : 'bg-gray-700 text-gray-400 hover:bg-purple-500/20 hover:text-purple-400'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
                title={t.decks.compare?.compareButton || 'Compare'}
              >
                <Diff className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </Link>

      {/* Delete confirmation dialog */}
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

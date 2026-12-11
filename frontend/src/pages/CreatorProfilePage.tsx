import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Youtube, Twitch, Instagram, Users, Trash2, Edit } from 'lucide-react';
import { creatorService } from '../services/creatorService';
import { deckService } from '../services/deckService';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { FollowButton } from '../components/creators/FollowButton';
import { ReportButton } from '../components/reports/ReportButton';
import { CreatorFormModal } from '../components/creators/CreatorFormModal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { DeckCard } from '../components/decks/DeckCard';
import { DeckCompareProvider, useDeckCompare } from '../contexts/DeckCompareContext';
import { FloatingCompareButton } from '../components/decks/FloatingCompareButton';
import { DeckFilters } from '../components/decks/DeckFilters';
import type { DeckFiltersType, SortOption } from '../components/decks/DeckFilters';
import { toApiKind, type DeckKindFilter } from '../utils/deckKind';
import { LORCANA_COLORS } from '../types/card.types';

const LANGUAGE_FLAGS: Record<string, string> = {
  fr: '🇫🇷', en: '🇬🇧', de: '🇩🇪', it: '🇮🇹', es: '🇪🇸', pt: '🇵🇹',
  ja: '🇯🇵', ko: '🇰🇷', zh: '🇨🇳', ru: '🇷🇺', pl: '🇵🇱', nl: '🇳🇱',
  sv: '🇸🇪', ar: '🇸🇦',
};

function CreatorProfilePageContent() {
  const { id } = useParams<{ id: string }>();
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { isSelected, toggleDeckSelection, canSelectMore } = useDeckCompare();
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deckPage, setDeckPage] = useState(0);
  const DECKS_PER_PAGE = 12;
  const [sortOption, setSortOption] = useState<SortOption>('default');
  const [kindFilter, setKindFilter] = useState<DeckKindFilter>('ALL');
  const [deckFilters, setDeckFilters] = useState<DeckFiltersType>({
    format: undefined,
    colors: [],
    tags: [],
    liked: false,
    collectionMin: 0,
    cardSearch: [],
  });

  const handleFiltersChange = useCallback((newFilters: DeckFiltersType) => {
    setDeckFilters(newFilters);
    setDeckPage(0);
  }, []);

  const handleKindChange = useCallback((newKind: DeckKindFilter) => {
    setKindFilter(newKind);
    setDeckPage(0);
  }, []);

  const handleSortChange = useCallback((newSort: SortOption) => {
    setSortOption(newSort);
    setDeckPage(0);
  }, []);

  const handleResetFilters = useCallback(() => {
    setDeckFilters({
      format: undefined,
      colors: [],
      tags: [],
      liked: false,
      collectionMin: 0,
      cardSearch: [],
    });
    setSortOption('default');
    setDeckPage(0);
  }, []);

  // Fetch creator profile
  const {
    data: creator,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['creator', id],
    queryFn: () => creatorService.getCreatorById(id!),
    enabled: !!id,
  });

  // Build query parameters based on filters
  const sortedColorFilters = deckFilters.colors.length > 0 && deckFilters.colors.length < LORCANA_COLORS.length
    ? [...deckFilters.colors].sort((a, b) => LORCANA_COLORS.indexOf(a as typeof LORCANA_COLORS[number]) - LORCANA_COLORS.indexOf(b as typeof LORCANA_COLORS[number]))
    : undefined;

  const [sortBy, sortOrder] = sortOption === 'default'
    ? [undefined, undefined]
    : sortOption.split('_') as ['createdAt' | 'updatedAt' | 'likes', 'asc' | 'desc'];

  // Fetch creator's public decks
  const { data: decksData, isLoading: decksLoading } = useQuery({
    queryKey: ['creatorDecks', creator?.userId, deckPage, deckFilters, sortOption, kindFilter],
    queryFn: () => deckService.getUserPublicDecks(creator!.userId, {
      format: deckFilters.format,
      colors: sortedColorFilters,
      archetypes: deckFilters.tags.length > 0 ? deckFilters.tags : undefined,
      cardSearch: deckFilters.cardSearch.length > 0 ? deckFilters.cardSearch : undefined,
      sortBy,
      sortOrder,
      language,
      offset: deckPage * DECKS_PER_PAGE,
      limit: DECKS_PER_PAGE,
      kind: toApiKind(kindFilter),
    }),
    enabled: !!creator?.userId,
    staleTime: 0,
  });

  const deleteMutation = useMutation({
    mutationFn: () => creatorService.deleteCreatorProfile(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['creators'] });
      queryClient.invalidateQueries({ queryKey: ['myCreatorProfile'] });
      showToast(t.creators.profileDeleted, 'success');
      navigate('/creators');
    },
  });

  const isOwner = user && creator && user.id === creator.userId;

  if (isLoading) {
    return (
      <div className="min-h-screen page-bg flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <LoadingSpinner />
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !creator) {
    return (
      <div className="min-h-screen page-bg flex flex-col">
        <Header />
        <div className="flex-1 flex items-center justify-center">
          <div className="bg-red-900/20 border border-red-700 rounded-xl p-6 text-center">
            <p className="text-red-400 text-lg">Creator not found</p>
            <Link to="/creators" className="text-purple-400 hover:underline mt-2 inline-block">
              {t.creators.title}
            </Link>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const logoUrl = creator.logoUrl
    ? `${import.meta.env.VITE_API_URL || 'http://localhost:3000'}${creator.logoUrl}`
    : null;
  const avatarUrl = creator.user.avatar;
  const displayImage = logoUrl || avatarUrl;
  const followerCount = creator._count?.followers || 0;

  return (
    <>
      <SEO
        title={`${creator.creatorName} - ${t.creators.creator}`}
        description={creator.description || ''}
        path={`/creators/${creator.id}`}
      />
      <div className="min-h-screen page-bg flex flex-col">
        <Header />

        <main className="flex-1 container mx-auto py-8">
          {/* Back button */}
          <button
            onClick={() => navigate('/creators')}
            className="flex items-center gap-2 text-gray-400 hover:text-white transition mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            {t.creators.title}
          </button>

          {/* Profile Header */}
          <div className="bg-gray-800 rounded-2xl border border-gray-700 p-8 mb-8">
            <div className="flex flex-col md:flex-row gap-6">
              {/* Avatar/Logo */}
              <div className="w-24 h-24 md:w-32 md:h-32 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden border-4 border-gray-600 bg-gray-700 mx-auto md:mx-0">
                {displayImage ? (
                  <img src={displayImage} alt={creator.creatorName} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-4xl font-bold text-gray-400">
                    {creator.creatorName.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 text-center md:text-left">
                <div className="flex flex-col md:flex-row md:items-start gap-4 mb-4">
                  <div className="flex-1">
                    <h1 className="text-3xl font-bold text-white mb-2">
                      {creator.creatorName}
                    </h1>
                    <div className="flex items-center gap-4 justify-center md:justify-start text-gray-400">
                      <div className="flex items-center gap-1.5">
                        <Users className="w-4 h-4" />
                        <span>{followerCount} {followerCount === 1 ? t.creators.follower : t.creators.followers}</span>
                      </div>
                      {/* Languages */}
                      <div className="flex items-center gap-1">
                        {creator.languages.map(lang => (
                          <span key={lang} className="text-lg" title={t.creators.languageLabels[lang as keyof typeof t.creators.languageLabels] || lang}>
                            {LANGUAGE_FLAGS[lang] || lang}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-3 justify-center md:justify-end">
                    {!isOwner && (
                      <>
                        <FollowButton creatorId={creator.id} isFollowing={creator.isFollowing || false} />
                        <ReportButton resourceType="CREATOR" resourceId={creator.id} resourceName={creator.creatorName} />
                      </>
                    )}
                    {isOwner && (
                      <>
                        <button
                          onClick={() => setShowEditModal(true)}
                          className="flex items-center gap-2 px-4 py-2 bg-gray-700 text-gray-300 rounded-lg hover:bg-gray-600 transition text-sm"
                        >
                          <Edit className="w-4 h-4" />
                          {t.creators.editProfile}
                        </button>
                        <button
                          onClick={() => setShowDeleteConfirm(true)}
                          className="flex items-center gap-2 px-4 py-2 bg-red-900/30 text-red-400 rounded-lg hover:bg-red-900/50 transition text-sm"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Description */}
                {creator.description && (
                  <p className="text-gray-300 mb-4 whitespace-pre-wrap">{creator.description}</p>
                )}

                {/* Social links */}
                <div className="flex items-center gap-4 justify-center md:justify-start">
                  {creator.youtubeUrl && (
                    <a
                      href={creator.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-3 py-1.5 bg-red-900/30 text-red-400 rounded-lg hover:bg-red-900/50 transition text-sm"
                    >
                      <Youtube className="w-4 h-4" />
                      YouTube
                    </a>
                  )}
                  {creator.twitchUrl && (
                    <a
                      href={creator.twitchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-3 py-1.5 bg-purple-900/30 text-purple-400 rounded-lg hover:bg-purple-900/50 transition text-sm"
                    >
                      <Twitch className="w-4 h-4" />
                      Twitch
                    </a>
                  )}
                  {creator.instagramUrl && (
                    <a
                      href={creator.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-3 py-1.5 bg-pink-900/30 text-pink-400 rounded-lg hover:bg-pink-900/50 transition text-sm"
                    >
                      <Instagram className="w-4 h-4" />
                      Instagram
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Public Decks */}
          <div>
            {/* Filters */}
            <div className="mb-6">
              <DeckFilters
                filters={deckFilters}
                onChange={handleFiltersChange}
                onReset={handleResetFilters}
                showLikedFilter={false}
                showCollectionFilter={false}
                sortOption={sortOption}
                onSortChange={handleSortChange}
                showSortFilter
                kind={kindFilter}
                onKindChange={handleKindChange}
              />
            </div>

            {decksLoading ? (
              <div className="text-center py-8">
                <LoadingSpinner />
              </div>
            ) : decksData && decksData.decks.length > 0 ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {decksData.decks.map((deck: any) => (
                    <DeckCard
                      key={deck.id}
                      deck={deck}
                      isSelected={isSelected(deck.id)}
                      onToggleSelect={() => toggleDeckSelection(deck)}
                      canSelectMore={canSelectMore() || isSelected(deck.id)}
                    />
                  ))}
                </div>

                {/* Pagination */}
                {decksData.total > DECKS_PER_PAGE && (
                  <div className="flex justify-center gap-2 mt-8">
                    <button
                      onClick={() => setDeckPage(p => Math.max(0, p - 1))}
                      disabled={deckPage === 0}
                      className="px-4 py-2 bg-gray-700 text-gray-300 rounded-lg hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                      Previous
                    </button>
                    <span className="px-4 py-2 text-gray-400">
                      {deckPage + 1} / {Math.ceil(decksData.total / DECKS_PER_PAGE)}
                    </span>
                    <button
                      onClick={() => setDeckPage(p => p + 1)}
                      disabled={!decksData.hasMore}
                      className="px-4 py-2 bg-gray-700 text-gray-300 rounded-lg hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="bg-gray-800 rounded-xl p-8 border border-gray-700 text-center">
                <p className="text-gray-400">{t.creators.noPublicDecks}</p>
              </div>
            )}
          </div>
        </main>

        <Footer />
      </div>

      <FloatingCompareButton />

      {/* Edit Modal */}
      {showEditModal && (
        <CreatorFormModal
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          existingProfile={creator}
        />
      )}

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => { setShowDeleteConfirm(false); setDeleteConfirmText(''); }}
        title={t.creators.deleteProfile}
        message={t.creators.confirmDelete}
        confirmLabel={t.creators.deleteProfile}
        onConfirm={() => deleteMutation.mutate()}
        variant="danger"
        confirmDisabled={deleteConfirmText !== creator.creatorName}
      >
        <div>
          <label className="block text-sm text-gray-300 mb-2">
            {t.creators.deleteConfirmationLabel} <span className="font-mono bg-gray-700 px-2 py-1 rounded text-red-400">{creator.creatorName}</span>
          </label>
          <input
            type="text"
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            placeholder={creator.creatorName}
            className="w-full px-4 py-2.5 bg-gray-700 text-white rounded-lg border border-gray-600 focus:outline-none focus:ring-2 focus:ring-red-500 transition"
            autoFocus
          />
          {deleteConfirmText && deleteConfirmText !== creator.creatorName && (
            <p className="text-xs text-red-400 mt-1">{t.creators.deleteTextMismatch}</p>
          )}
        </div>
      </ConfirmDialog>
    </>
  );
}

export function CreatorProfilePage() {
  return (
    <DeckCompareProvider>
      <CreatorProfilePageContent />
    </DeckCompareProvider>
  );
}

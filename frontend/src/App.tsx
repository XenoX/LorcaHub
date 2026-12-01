import { Suspense } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import { SEO } from './components/common/SEO'
import { LanguageProvider, useLanguage } from './i18n/LanguageContext'
import { AuthProvider } from './contexts/AuthContext'
import { CurrencyProvider } from './contexts/CurrencyContext'
import { ToastProvider } from './contexts/ToastContext'
import { ProxyProvider } from './contexts/ProxyContext'
import { MobileMenuProvider } from './contexts/MobileMenuContext'
import { SwipeHandler } from './components/gestures/SwipeHandler'
import { SwipeBackHandler } from './components/common/SwipeBackHandler'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { AdminRoute } from './components/auth/AdminRoute'
import { Header } from './components/layout/Header'
import { Footer } from './components/layout/Footer'
import { ScrollToTop } from './components/common/ScrollToTop'
import { UpdatePrompt } from './components/common/UpdatePrompt'
import { LanguageSync } from './components/common/LanguageSync'
import { HomePage } from './pages/HomePage'
import { useIsMobileDevice } from './hooks/useIsMobileDevice'
import { lazyPage } from './utils/lazyPage'

// Every page ships in its own chunk, loaded on navigation
const CardList = lazyPage(() => import('./components/cards/CardList'), 'CardList')
const LoginPage = lazyPage(() => import('./pages/LoginPage'), 'LoginPage')
const DiscordCallback = lazyPage(() => import('./pages/DiscordCallback'), 'DiscordCallback')
const ProfileSettings = lazyPage(() => import('./pages/ProfileSettings'), 'ProfileSettings')
const UserProfilePage = lazyPage(() => import('./pages/UserProfilePage'), 'UserProfilePage')
const DecksPage = lazyPage(() => import('./pages/DecksPage'), 'DecksPage')
const DeckComparePage = lazyPage(() => import('./pages/DeckComparePage'), 'DeckComparePage')
const DeckBuilderPage = lazyPage(() => import('./pages/DeckBuilderPage'), 'DeckBuilderPage')
const DeckSimulatorPage = lazyPage(() => import('./pages/DeckSimulatorPage'), 'DeckSimulatorPage')
const CollectionPage = lazyPage(() => import('./pages/CollectionPage'), 'CollectionPage')
const ChapterCardsPage = lazyPage(() => import('./pages/ChapterCardsPage'), 'ChapterCardsPage')
const SpecialCardsPage = lazyPage(() => import('./pages/SpecialCardsPage'), 'SpecialCardsPage')
const PublicCollectionPage = lazyPage(() => import('./pages/PublicCollectionPage'), 'PublicCollectionPage')
const PublicChapterCardsPage = lazyPage(() => import('./pages/PublicChapterCardsPage'), 'PublicChapterCardsPage')
const PublicSpecialCardsPage = lazyPage(() => import('./pages/PublicSpecialCardsPage'), 'PublicSpecialCardsPage')
const PublicWishlistPage = lazyPage(() => import('./pages/PublicWishlistPage'), 'PublicWishlistPage')
const PublicForTradePage = lazyPage(() => import('./pages/PublicForTradePage'), 'PublicForTradePage')
const CollectionNotFoundPage = lazyPage(() => import('./pages/CollectionNotFoundPage'), 'CollectionNotFoundPage')
const LegalNoticePage = lazyPage(() => import('./pages/LegalNoticePage'), 'LegalNoticePage')
const TermsOfServicePage = lazyPage(() => import('./pages/TermsOfServicePage'), 'TermsOfServicePage')
const PrivacyPolicyPage = lazyPage(() => import('./pages/PrivacyPolicyPage'), 'PrivacyPolicyPage')
const TeamsPage = lazyPage(() => import('./pages/TeamsPage'), 'TeamsPage')
const TeamDetailPage = lazyPage(() => import('./pages/TeamDetailPage'), 'TeamDetailPage')
const TeamInvitePage = lazyPage(() => import('./pages/TeamInvitePage'), 'TeamInvitePage')
const TournamentsPage = lazyPage(() => import('./pages/TournamentsPage'), 'TournamentsPage')
const TournamentDetailPage = lazyPage(() => import('./pages/TournamentDetailPage'), 'TournamentDetailPage')
const TournamentCreatePage = lazyPage(() => import('./pages/TournamentCreatePage'), 'TournamentCreatePage')
const TournamentGuidePage = lazyPage(() => import('./pages/TournamentGuidePage'), 'TournamentGuidePage')
const TournamentEditPage = lazyPage(() => import('./pages/TournamentEditPage'), 'TournamentEditPage')
const TournamentAdminPage = lazyPage(() => import('./pages/TournamentAdminPage'), 'TournamentAdminPage')
const AdminDashboard = lazyPage(() => import('./pages/admin/AdminDashboard'), 'AdminDashboard')
const AdminUsersPage = lazyPage(() => import('./pages/admin/AdminUsersPage'), 'AdminUsersPage')
const AdminUserDetailPage = lazyPage(() => import('./pages/admin/AdminUserDetailPage'), 'AdminUserDetailPage')
const AdminDecksPage = lazyPage(() => import('./pages/admin/AdminDecksPage'), 'AdminDecksPage')
const AdminTeamsPage = lazyPage(() => import('./pages/admin/AdminTeamsPage'), 'AdminTeamsPage')
const AdminTournamentsPage = lazyPage(() => import('./pages/admin/AdminTournamentsPage'), 'AdminTournamentsPage')
const AdminDuelsPage = lazyPage(() => import('./pages/admin/AdminDuelsPage'), 'AdminDuelsPage')
const AdminReportsPage = lazyPage(() => import('./pages/admin/AdminReportsPage'), 'AdminReportsPage')
const AdminCardsPage = lazyPage(() => import('./pages/admin/AdminCardsPage'), 'AdminCardsPage')
const AdminCardDetailPage = lazyPage(() => import('./pages/admin/AdminCardDetailPage'), 'AdminCardDetailPage')
const AdminCardCreatePage = lazyPage(() => import('./pages/admin/AdminCardCreatePage'), 'AdminCardCreatePage')
const AdminErrataPage = lazyPage(() => import('./pages/admin/AdminErrataPage'), 'AdminErrataPage')
const AdminErrataCreatePage = lazyPage(() => import('./pages/admin/AdminErrataCreatePage'), 'AdminErrataCreatePage')
const AdminErrataDetailPage = lazyPage(() => import('./pages/admin/AdminErrataDetailPage'), 'AdminErrataDetailPage')
const AdminDataPage = lazyPage(() => import('./pages/admin/AdminDataPage'), 'AdminDataPage')
const AdminCardMarketUrlsPage = lazyPage(() => import('./pages/admin/AdminCardMarketUrlsPage'), 'AdminCardMarketUrlsPage')
const DevImpersonatePage = lazyPage(() => import('./pages/DevImpersonatePage'), 'DevImpersonatePage')
const BrandKitPage = lazyPage(() => import('./pages/BrandKitPage'), 'BrandKitPage')
const CardDetailPage = lazyPage(() => import('./pages/CardDetailPage'), 'CardDetailPage')
const PublicSessionsPage = lazyPage(() => import('./pages/PublicSessionsPage'), 'PublicSessionsPage')
const ProxyGuidePage = lazyPage(() => import('./pages/ProxyGuidePage'), 'ProxyGuidePage')
const SimulatorGuidePage = lazyPage(() => import('./pages/SimulatorGuidePage'), 'SimulatorGuidePage')
const DeckTrackerGuidePage = lazyPage(() => import('./pages/DeckTrackerGuidePage'), 'DeckTrackerGuidePage')
const LoreCounterPage = lazyPage(() => import('./pages/LoreCounterPage'), 'LoreCounterPage')
const LoreCounterGuidePage = lazyPage(() => import('./pages/LoreCounterGuidePage'), 'LoreCounterGuidePage')
const DuelLobbyPage = lazyPage(() => import('./pages/DuelLobbyPage'), 'DuelLobbyPage')
const DuelRoomPage = lazyPage(() => import('./pages/DuelRoomPage'), 'DuelRoomPage')
const DuelGamePage = lazyPage(() => import('./pages/DuelGamePage'), 'DuelGamePage')
const PopularCardsPage = lazyPage(() => import('./pages/PopularCardsPage'), 'PopularCardsPage')
const StatisticsPage = lazyPage(() => import('./pages/StatisticsPage'), 'StatisticsPage')
const ErrataPage = lazyPage(() => import('./pages/ErrataPage'), 'ErrataPage')
const CreatorsPage = lazyPage(() => import('./pages/CreatorsPage'), 'CreatorsPage')
const CreatorProfilePage = lazyPage(() => import('./pages/CreatorProfilePage'), 'CreatorProfilePage')
const DeckImportPage = lazyPage(() => import('./pages/DeckImportPage'), 'DeckImportPage')
const DevelopersPage = lazyPage(() => import('./pages/DevelopersPage'), 'DevelopersPage')
const GameModesPage = lazyPage(() => import('./pages/GameModesPage'), 'GameModesPage')
const GameModeOfficialPage = lazyPage(() => import('./pages/GameModeOfficialPage'), 'GameModeOfficialPage')
const GameModeMousequetairesPage = lazyPage(() => import('./pages/GameModeMousequetairesPage'), 'GameModeMousequetairesPage')
const GameModeBudgetPage = lazyPage(() => import('./pages/GameModeBudgetPage'), 'GameModeBudgetPage')
const GameModeSingletonPage = lazyPage(() => import('./pages/GameModeSingletonPage'), 'GameModeSingletonPage')
const GameModeOneDeckOneFilmPage = lazyPage(() => import('./pages/GameModeOneDeckOneFilmPage'), 'GameModeOneDeckOneFilmPage')

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      retry: 1,
    },
  },
})

function CardsPage() {
  const { t } = useLanguage();
  const isMobile = useIsMobileDevice();

  return (
    <ProxyProvider>
      <div className="min-h-screen bg-gray-900 flex flex-col">
        <SEO
          title={t.seo.cards.title}
          description={t.seo.cards.description}
          path="/cards"
          keywords={t.seo.cards.keywords}
        />
        <Header />
        <Suspense fallback={<div className="min-h-screen" />}>
          <CardList />
        </Suspense>
        <Footer />
        {/* Spacer for fixed bottom bar on mobile */}
        {isMobile && <div className="h-16" />}
      </div>
    </ProxyProvider>
  );
}

function App() {
  return (
    <HelmetProvider>
      <LanguageProvider defaultLanguage="fr">
        <AuthProvider>
          <CurrencyProvider>
          <ToastProvider>
            <MobileMenuProvider>
            <LanguageSync />
            <QueryClientProvider client={queryClient}>
              <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
              <SwipeHandler />
              <SwipeBackHandler />
              <Suspense fallback={<div className="min-h-screen page-bg" />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/cards" element={<CardsPage />} />
                <Route path="/cards/:id" element={<CardDetailPage />} />
                <Route path="/popular-cards" element={<PopularCardsPage />} />
                <Route path="/statistics" element={<StatisticsPage />} />
                <Route path="/errata" element={<ErrataPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/auth/callback" element={<DiscordCallback />} />
                <Route path="/dev" element={<DevImpersonatePage />} />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfileSettings />
                    </ProtectedRoute>
                  }
                />
                <Route path="/profile/tournaments" element={<Navigate to="/tournaments?tab=mine" replace />} />
                <Route path="/profile/:userId" element={<UserProfilePage />} />
                <Route path="/decks" element={<DecksPage />} />
                <Route path="/decks/compare" element={<DeckComparePage />} />
                <Route path="/decks/shared/:shareToken" element={<PublicSessionsPage />} />
                <Route
                  path="/decks/import"
                  element={
                    <ProtectedRoute>
                      <DeckImportPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/decks/:id" element={<DeckBuilderPage />} />
                <Route path="/decks/:id/simulator" element={<DeckSimulatorPage />} />
                <Route
                  path="/collection"
                  element={
                    <ProtectedRoute>
                      <CollectionPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/collection/chapter/:setCode"
                  element={
                    <ProtectedRoute>
                      <ChapterCardsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/collection/all"
                  element={
                    <ProtectedRoute>
                      <ChapterCardsPage allChapters />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/collection/special"
                  element={
                    <ProtectedRoute>
                      <SpecialCardsPage />
                    </ProtectedRoute>
                  }
                />
                {/* Public collection routes (no authentication required) */}
                <Route
                  path="/collection/public/:userId"
                  element={<PublicCollectionPage />}
                />
                <Route
                  path="/collection/public/:userId/chapter/:setCode"
                  element={<PublicChapterCardsPage />}
                />
                <Route
                  path="/collection/public/:userId/special"
                  element={<PublicSpecialCardsPage />}
                />
                <Route
                  path="/collection/public/:userId/wishlist"
                  element={<PublicWishlistPage />}
                />
                <Route
                  path="/collection/public/:userId/trade"
                  element={<PublicForTradePage />}
                />
                <Route
                  path="/collection/not-found"
                  element={<CollectionNotFoundPage />}
                />
                {/* Teams routes */}
                <Route path="/teams" element={<TeamsPage />} />
                <Route path="/teams/invite/:code" element={<TeamInvitePage />} />
                <Route path="/teams/:id/:slug" element={<TeamDetailPage />} />
                <Route path="/teams/:id" element={<TeamDetailPage />} />
                {/* Creators routes */}
                <Route path="/creators" element={<CreatorsPage />} />
                <Route path="/creators/:id/:slug" element={<CreatorProfilePage />} />
                <Route path="/creators/:id" element={<CreatorProfilePage />} />
                {/* Tournaments routes */}
                <Route path="/tournaments" element={<TournamentsPage />} />
                <Route path="/tournaments/guide" element={<TournamentGuidePage />} />
                <Route path="/tournaments/new" element={<TournamentCreatePage />} />
                <Route path="/tournaments/:id/:slug/edit" element={<TournamentEditPage />} />
                <Route path="/tournaments/:id/:slug/admin" element={<TournamentAdminPage />} />
                <Route path="/tournaments/:id/:slug" element={<TournamentDetailPage />} />
                {/* Legacy routes (redirect to slugged URLs) */}
                <Route path="/tournaments/:id/edit" element={<TournamentEditPage />} />
                <Route path="/tournaments/:id/admin" element={<TournamentAdminPage />} />
                <Route path="/tournaments/:id" element={<TournamentDetailPage />} />
                {/* Admin routes */}
                <Route
                  path="/admin"
                  element={
                    <AdminRoute>
                      <AdminDashboard />
                    </AdminRoute>
                  }
                />
                <Route
                  path="/admin/users"
                  element={
                    <AdminRoute>
                      <AdminUsersPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="/admin/users/:id"
                  element={
                    <AdminRoute>
                      <AdminUserDetailPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="/admin/decks"
                  element={
                    <AdminRoute>
                      <AdminDecksPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="/admin/teams"
                  element={
                    <AdminRoute>
                      <AdminTeamsPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="/admin/tournaments"
                  element={
                    <AdminRoute>
                      <AdminTournamentsPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="/admin/duels"
                  element={
                    <AdminRoute>
                      <AdminDuelsPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="/admin/reports"
                  element={
                    <AdminRoute>
                      <AdminReportsPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="/admin/cardmarket-urls"
                  element={
                    <AdminRoute>
                      <AdminCardMarketUrlsPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="/admin/cards"
                  element={
                    <AdminRoute>
                      <AdminCardsPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="/admin/cards/new"
                  element={
                    <AdminRoute>
                      <AdminCardCreatePage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="/admin/cards/:id"
                  element={
                    <AdminRoute>
                      <AdminCardDetailPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="/admin/errata"
                  element={
                    <AdminRoute>
                      <AdminErrataPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="/admin/errata/new"
                  element={
                    <AdminRoute>
                      <AdminErrataCreatePage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="/admin/errata/:id"
                  element={
                    <AdminRoute>
                      <AdminErrataDetailPage />
                    </AdminRoute>
                  }
                />
                <Route
                  path="/admin/data"
                  element={
                    <AdminRoute>
                      <AdminDataPage />
                    </AdminRoute>
                  }
                />
                {/* Tools routes */}
                <Route path="/tools/proxy" element={<ProxyGuidePage />} />
                <Route path="/tools/simulator" element={<SimulatorGuidePage />} />
                <Route path="/tools/tracker" element={<DeckTrackerGuidePage />} />
                <Route path="/tools/lore-counter" element={<LoreCounterGuidePage />} />
                <Route path="/tools/lore-counter/app" element={<LoreCounterPage />} />
                <Route path="/tools/lore-counter/:roomId" element={<LoreCounterPage />} />
                {/* Duel routes */}
                <Route
                  path="/duel"
                  element={
                    <ProtectedRoute>
                      <DuelLobbyPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/duel/:roomId"
                  element={
                    <ProtectedRoute>
                      <DuelRoomPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/duel/:roomId/game"
                  element={
                    <ProtectedRoute>
                      <DuelGamePage />
                    </ProtectedRoute>
                  }
                />
                {/* Game Modes routes */}
                <Route path="/game-modes" element={<GameModesPage />} />
                <Route path="/game-modes/official" element={<GameModeOfficialPage />} />
                <Route path="/game-modes/mousequetaires" element={<GameModeMousequetairesPage />} />
                <Route path="/game-modes/budget" element={<GameModeBudgetPage />} />
                <Route path="/game-modes/singleton" element={<GameModeSingletonPage />} />
                <Route path="/game-modes/1-deck-1-film" element={<GameModeOneDeckOneFilmPage />} />
                {/* Legal pages */}
                <Route path="/legal-notice" element={<LegalNoticePage />} />
                <Route path="/terms-of-service" element={<TermsOfServicePage />} />
                <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                {/* Developers */}
                <Route path="/developers" element={<DevelopersPage />} />
                {/* Brand Kit */}
                <Route path="/brand-kit" element={<BrandKitPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              </Suspense>
              <ScrollToTop />
              <UpdatePrompt />
            </BrowserRouter>
          </QueryClientProvider>
            </MobileMenuProvider>
          </ToastProvider>
          </CurrencyProvider>
        </AuthProvider>
      </LanguageProvider>
    </HelmetProvider>
  )
}

export default App

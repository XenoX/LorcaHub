import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import { CardList } from './components/cards/CardList'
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
import { LoginPage } from './pages/LoginPage'
import { DiscordCallback } from './pages/DiscordCallback'
import { ProfileSettings } from './pages/ProfileSettings'
import { UserProfilePage } from './pages/UserProfilePage'
import { DecksPage } from './pages/DecksPage'
import { DeckComparePage } from './pages/DeckComparePage'
import { DeckBuilderPage } from './pages/DeckBuilderPage'
import { DeckSimulatorPage } from './pages/DeckSimulatorPage'
import { CollectionPage } from './pages/CollectionPage'
import { ChapterCardsPage } from './pages/ChapterCardsPage'
import { SpecialCardsPage } from './pages/SpecialCardsPage'
import { PublicCollectionPage } from './pages/PublicCollectionPage'
import { PublicChapterCardsPage } from './pages/PublicChapterCardsPage'
import { PublicSpecialCardsPage } from './pages/PublicSpecialCardsPage'
import { PublicWishlistPage } from './pages/PublicWishlistPage'
import { PublicForTradePage } from './pages/PublicForTradePage'
import { CollectionNotFoundPage } from './pages/CollectionNotFoundPage'
import { LegalNoticePage } from './pages/LegalNoticePage'
import { TermsOfServicePage } from './pages/TermsOfServicePage'
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage'
import { HomePage } from './pages/HomePage'
import { TeamsPage } from './pages/TeamsPage'
import { TeamDetailPage } from './pages/TeamDetailPage'
import { TeamInvitePage } from './pages/TeamInvitePage'
import { TournamentsPage } from './pages/TournamentsPage'
import { TournamentDetailPage } from './pages/TournamentDetailPage'
import { TournamentCreatePage } from './pages/TournamentCreatePage'
import { TournamentGuidePage } from './pages/TournamentGuidePage'
import { TournamentEditPage } from './pages/TournamentEditPage'
import { TournamentAdminPage } from './pages/TournamentAdminPage'
import { AdminDashboard } from './pages/admin/AdminDashboard'
import { AdminUsersPage } from './pages/admin/AdminUsersPage'
import { AdminUserDetailPage } from './pages/admin/AdminUserDetailPage'
import { AdminDecksPage } from './pages/admin/AdminDecksPage'
import { AdminTeamsPage } from './pages/admin/AdminTeamsPage'
import { AdminTournamentsPage } from './pages/admin/AdminTournamentsPage'
import { AdminDuelsPage } from './pages/admin/AdminDuelsPage'
import { AdminReportsPage } from './pages/admin/AdminReportsPage'
import { AdminCardsPage } from './pages/admin/AdminCardsPage'
import { AdminCardDetailPage } from './pages/admin/AdminCardDetailPage'
import { AdminCardCreatePage } from './pages/admin/AdminCardCreatePage'
import { AdminErrataPage } from './pages/admin/AdminErrataPage'
import { AdminErrataCreatePage } from './pages/admin/AdminErrataCreatePage'
import { AdminErrataDetailPage } from './pages/admin/AdminErrataDetailPage'
import { AdminDataPage } from './pages/admin/AdminDataPage'
import { AdminCardMarketUrlsPage } from './pages/admin/AdminCardMarketUrlsPage'
import { DevImpersonatePage } from './pages/DevImpersonatePage'
import { BrandKitPage } from './pages/BrandKitPage'
import { CardDetailPage } from './pages/CardDetailPage'
import { PublicSessionsPage } from './pages/PublicSessionsPage'
import { ProxyGuidePage } from './pages/ProxyGuidePage'
import { SimulatorGuidePage } from './pages/SimulatorGuidePage'
import { DeckTrackerGuidePage } from './pages/DeckTrackerGuidePage'
import { LoreCounterPage } from './pages/LoreCounterPage'
import { LoreCounterGuidePage } from './pages/LoreCounterGuidePage'
import { DuelLobbyPage } from './pages/DuelLobbyPage'
import { DuelRoomPage } from './pages/DuelRoomPage'
import { DuelGamePage } from './pages/DuelGamePage'
import { PopularCardsPage } from './pages/PopularCardsPage'
import { StatisticsPage } from './pages/StatisticsPage'
import { ErrataPage } from './pages/ErrataPage'
import { CreatorsPage } from './pages/CreatorsPage'
import { CreatorProfilePage } from './pages/CreatorProfilePage'
import { DeckImportPage } from './pages/DeckImportPage'
import { DevelopersPage } from './pages/DevelopersPage'
import { GameModesPage } from './pages/GameModesPage'
import { GameModeOfficialPage } from './pages/GameModeOfficialPage'
import { GameModeMousequetairesPage } from './pages/GameModeMousequetairesPage'
import { GameModeBudgetPage } from './pages/GameModeBudgetPage'
import { GameModeSingletonPage } from './pages/GameModeSingletonPage'
import { GameModeOneDeckOneFilmPage } from './pages/GameModeOneDeckOneFilmPage'
import { useIsMobileDevice } from './hooks/useIsMobileDevice'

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
        <CardList />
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

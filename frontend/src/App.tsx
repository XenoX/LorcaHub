import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import { CardList } from './components/cards/CardList'
import { LanguageProvider, useLanguage } from './i18n/LanguageContext'
import { AuthProvider } from './contexts/AuthContext'
import { ToastProvider } from './contexts/ToastContext'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { Header } from './components/layout/Header'
import { Footer } from './components/layout/Footer'
import { ScrollToTop } from './components/common/ScrollToTop'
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
import { PublicCollectionPage } from './pages/PublicCollectionPage'
import { PublicChapterCardsPage } from './pages/PublicChapterCardsPage'
import { CollectionNotFoundPage } from './pages/CollectionNotFoundPage'
import { LegalNoticePage } from './pages/LegalNoticePage'
import { TermsOfServicePage } from './pages/TermsOfServicePage'
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      retry: 1,
    },
  },
})

function Home() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col relative overflow-hidden">
      {/* Logo en arrière-plan */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <img
          src="/lorcahub_logo.png"
          alt=""
          className="w-[600px] h-[600px] opacity-5 select-none"
        />
      </div>

      <Header />
      <div className="flex items-center justify-center flex-1 relative z-10">
        <div className="text-center space-y-8">
          <h1 className="text-6xl font-bold bg-gradient-to-r from-amber-400 to-purple-600 bg-clip-text text-transparent">
            {t.home.title}
          </h1>
          <p className="text-xl text-gray-400">
            {t.home.subtitle}
          </p>
          <div className="flex gap-4 justify-center">
            <Link
              to="/cards"
              className="px-6 py-3 bg-amber-600 hover:bg-amber-700 rounded-lg font-semibold transition"
            >
              {t.home.exploreCards}
            </Link>
            <Link
              to="/decks"
              className="px-6 py-3 bg-purple-600 hover:bg-purple-700 rounded-lg font-semibold transition"
            >
              {t.home.exploreDecks}
            </Link>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  )
}

function CardsPage() {
  return (
    <div className="min-h-screen bg-gray-900 flex flex-col">
      <Header />
      <CardList />
      <Footer />
    </div>
  );
}

function App() {
  return (
    <HelmetProvider>
      <LanguageProvider defaultLanguage="fr">
        <AuthProvider>
          <ToastProvider>
            <LanguageSync />
            <QueryClientProvider client={queryClient}>
              <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/cards" element={<CardsPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/auth/callback" element={<DiscordCallback />} />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfileSettings />
                    </ProtectedRoute>
                  }
                />
                <Route path="/profile/:userId" element={<UserProfilePage />} />
                <Route path="/decks" element={<DecksPage />} />
                <Route path="/decks/compare" element={<DeckComparePage />} />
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
                  path="/collection/not-found"
                  element={<CollectionNotFoundPage />}
                />
                {/* Legal pages */}
                <Route path="/legal-notice" element={<LegalNoticePage />} />
                <Route path="/terms-of-service" element={<TermsOfServicePage />} />
                <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              <ScrollToTop />
            </BrowserRouter>
          </QueryClientProvider>
          </ToastProvider>
        </AuthProvider>
      </LanguageProvider>
    </HelmetProvider>
  )
}

export default App

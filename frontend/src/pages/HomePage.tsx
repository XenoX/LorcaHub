import { Link } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import { Trophy } from 'lucide-react';

export function HomePage() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col">
      <SEO
        title={t.seo.home.title}
        description={t.seo.home.description}
        path="/"
        keywords={t.seo.home.keywords}
      />
      <Header />

      {/* Hero Section */}
      <div className="relative overflow-hidden">
        {/* Background logo */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <img
            src="/lorcahub_gold_logo.png"
            alt=""
            className="h-full w-auto opacity-10 select-none object-contain"
          />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center z-10">
          {/* Title with shine animation */}
          <h1 className="text-5xl md:text-7xl font-bold mb-4 animate-fade-in relative" style={{ animationDelay: '0.2s' }}>
            <span className="relative inline-block">
              <span className="bg-gradient-to-r from-amber-400 via-purple-500 to-pink-500 bg-clip-text text-transparent">
                LorcaHub
              </span>
              <span
                className="absolute inset-0 bg-gradient-to-r from-transparent via-white to-transparent bg-clip-text text-transparent opacity-0 animate-shine"
                style={{
                  backgroundSize: '200% 100%',
                }}
              >
                LorcaHub
              </span>
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-xl md:text-2xl text-gray-300 mb-4 max-w-3xl mx-auto animate-fade-in" style={{ animationDelay: '0.2s' }}>
            {t.home.subtitle}
          </p>

          {/* Free Badge */}
          <div className="mb-8 animate-fade-in" style={{ animationDelay: '0.2s' }}>
            <span className="inline-flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/50 rounded-full text-green-400 font-semibold text-sm md:text-base">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              {t.home.freeBadge}
            </span>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center animate-fade-in" style={{ animationDelay: '0.5s' }}>
            <Link
              to="/cards"
              className="px-8 py-4 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 rounded-lg font-bold text-lg shadow-xl hover:shadow-2xl transform hover:scale-105 transition-all duration-200"
            >
              {t.home.browseCards}
            </Link>
            <Link
              to="/decks"
              className="px-8 py-4 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 rounded-lg font-bold text-lg shadow-xl hover:shadow-2xl transform hover:scale-105 transition-all duration-200"
            >
              {t.home.exploreDecks}
            </Link>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold mb-4 bg-gradient-to-r from-amber-400 to-purple-500 bg-clip-text text-transparent animate-fade-in" style={{ animationDelay: '0.8s' }}>
            {t.home.featuresTitle}
          </h2>
          <p className="text-xl text-gray-400 animate-fade-in" style={{ animationDelay: '0.8s' }}>
            {t.home.featuresSubtitle}
          </p>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {/* Feature 1: Deck Builder */}
          <div className="group bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-6 border border-gray-700 hover:border-amber-500 transition-all duration-300 hover:shadow-xl hover:shadow-amber-500/20 transform hover:-translate-y-1 animate-fade-in" style={{ animationDelay: '1.1s' }}>
            <div className="w-full h-48 bg-gradient-to-br from-amber-500/10 to-purple-500/10 rounded-lg mb-4 flex items-center justify-center border border-gray-700">
              <svg className="w-24 h-24 text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold mb-3 text-amber-400">{t.home.deckBuilderTitle}</h3>
            <p className="text-gray-300 mb-4">
              {t.home.deckBuilderDesc}
            </p>
            <Link
              to="/decks"
              className="text-amber-400 hover:text-amber-300 font-semibold inline-flex items-center group-hover:gap-2 transition-all"
            >
              {t.home.deckBuilderCta}
              <svg className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>

          {/* Feature 2: Game Simulator */}
          <div className="group bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-6 border border-gray-700 hover:border-purple-500 transition-all duration-300 hover:shadow-xl hover:shadow-purple-500/20 transform hover:-translate-y-1 animate-fade-in" style={{ animationDelay: '1.1s' }}>
            <div className="w-full h-48 bg-gradient-to-br from-purple-500/10 to-pink-500/10 rounded-lg mb-4 flex items-center justify-center border border-gray-700">
              <svg className="w-24 h-24 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold mb-3 text-purple-400">{t.home.gameSimulatorTitle}</h3>
            <p className="text-gray-300 mb-4">
              {t.home.gameSimulatorDesc}
            </p>
            <Link
              to="/tools/simulator"
              className="text-purple-400 hover:text-purple-300 font-semibold inline-flex items-center group-hover:gap-2 transition-all"
            >
              {t.home.gameSimulatorCta}
              <svg className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>

          {/* Feature 3: Deck Tracking */}
          <div className="group bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-6 border border-gray-700 hover:border-orange-500 transition-all duration-300 hover:shadow-xl hover:shadow-orange-500/20 transform hover:-translate-y-1 animate-fade-in" style={{ animationDelay: '1.1s' }}>
            <div className="w-full h-48 bg-gradient-to-br from-orange-500/10 to-red-500/10 rounded-lg mb-4 flex items-center justify-center border border-gray-700">
              <svg className="w-24 h-24 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold mb-3 text-orange-400">{t.home.deckTrackingTitle}</h3>
            <p className="text-gray-300 mb-4">
              {t.home.deckTrackingDesc}
            </p>
            <div className="text-gray-400 text-sm mb-4">
              ✓ {t.home.deckTrackingFeature1}<br />
              ✓ {t.home.deckTrackingFeature2}<br />
              ✓ {t.home.deckTrackingFeature3}<br />
              ✓ {t.home.deckTrackingFeature4}
            </div>
            <Link
              to="/tools/tracker"
              className="text-orange-400 hover:text-orange-300 font-semibold inline-flex items-center group-hover:gap-2 transition-all"
            >
              {t.home.deckTrackingCta}
              <svg className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>

          {/* Feature 4: Deck Comparison */}
          <div className="group bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-6 border border-gray-700 hover:border-blue-500 transition-all duration-300 hover:shadow-xl hover:shadow-blue-500/20 transform hover:-translate-y-1 animate-fade-in" style={{ animationDelay: '1.1s' }}>
            <div className="w-full h-48 bg-gradient-to-br from-blue-500/10 to-cyan-500/10 rounded-lg mb-4 flex items-center justify-center border border-gray-700">
              <svg className="w-24 h-24 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold mb-3 text-blue-400">{t.home.deckComparisonTitle}</h3>
            <p className="text-gray-300">
              {t.home.deckComparisonDesc}
            </p>
          </div>

          {/* Feature 4: Tournaments */}
          <div className="group bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-6 border border-gray-700 hover:border-yellow-500 transition-all duration-300 hover:shadow-xl hover:shadow-yellow-500/20 transform hover:-translate-y-1 animate-fade-in" style={{ animationDelay: '1.1s' }}>
            <div className="w-full h-48 bg-gradient-to-br from-yellow-500/10 to-amber-500/10 rounded-lg mb-4 flex items-center justify-center border border-gray-700">
              <Trophy size={96} className="text-yellow-400" />
            </div>
            <h3 className="text-2xl font-bold mb-3 text-yellow-400">{t.home.tournamentsTitle}</h3>
            <p className="text-gray-300 mb-4">
              {t.home.tournamentsDesc}
            </p>
            <Link
              to="/tournaments"
              className="text-yellow-400 hover:text-yellow-300 font-semibold inline-flex items-center group-hover:gap-2 transition-all"
            >
              {t.home.tournamentsCta}
              <svg className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>

          {/* Feature 5: Collection Manager */}
          <div className="group bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-6 border border-gray-700 hover:border-green-500 transition-all duration-300 hover:shadow-xl hover:shadow-green-500/20 transform hover:-translate-y-1 animate-fade-in" style={{ animationDelay: '1.1s' }}>
            <div className="w-full h-48 bg-gradient-to-br from-green-500/10 to-emerald-500/10 rounded-lg mb-4 flex items-center justify-center border border-gray-700">
              <svg className="w-24 h-24 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold mb-3 text-green-400">{t.home.collectionManagerTitle}</h3>
            <p className="text-gray-300 mb-4">
              {t.home.collectionManagerDesc}
            </p>
            <Link
              to="/collection"
              className="text-green-400 hover:text-green-300 font-semibold inline-flex items-center group-hover:gap-2 transition-all"
            >
              {t.home.collectionManagerCta}
              <svg className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>

          {/* Feature 7: Mobile App */}
          <div className="group bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-6 border border-gray-700 hover:border-rose-500 transition-all duration-300 hover:shadow-xl hover:shadow-rose-500/20 transform hover:-translate-y-1 animate-fade-in" style={{ animationDelay: '1.1s' }}>
            <div className="w-full h-48 bg-gradient-to-br from-rose-500/10 to-pink-500/10 rounded-lg mb-4 flex items-center justify-center border border-gray-700">
              <svg className="w-24 h-24 text-rose-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold mb-3 text-rose-400">{t.home.mobileAppTitle}</h3>
            <p className="text-gray-300 mb-4">
              {t.home.mobileAppDesc}
            </p>
            {(() => {
              const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
              return isMobile ? (
                <button
                  onClick={() => {
                    if ('serviceWorker' in navigator) {
                      // Trigger PWA install prompt
                      const installPrompt = (window as any).deferredPrompt;
                      if (installPrompt) {
                        installPrompt.prompt();
                      } else {
                        // Show instructions if install prompt not available
                        alert(t.home.mobileAppInstallInstructions || 'Pour installer l\'application, utilisez le menu "Ajouter à l\'écran d\'accueil" de votre navigateur.');
                      }
                    }
                  }}
                  className="text-rose-400 hover:text-rose-300 font-semibold inline-flex items-center group-hover:gap-2 transition-all"
                >
                  {t.home.mobileAppCta}
                  <svg className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                </button>
              ) : (
                <span className="text-rose-400 font-semibold inline-flex items-center">
                  {t.home.mobileAppDesktopMessage}
                </span>
              );
            })()}
          </div>

          {/* Feature 8: Proxy Generator */}
          <div className="group bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-6 border border-gray-700 hover:border-teal-500 transition-all duration-300 hover:shadow-xl hover:shadow-teal-500/20 transform hover:-translate-y-1 animate-fade-in" style={{ animationDelay: '1.1s' }}>
            <div className="w-full h-48 bg-gradient-to-br from-teal-500/10 to-cyan-500/10 rounded-lg mb-4 flex items-center justify-center border border-gray-700">
              <svg className="w-24 h-24 text-teal-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold mb-3 text-teal-400">{t.home.proxyGeneratorTitle}</h3>
            <p className="text-gray-300 mb-4">
              {t.home.proxyGeneratorDesc}
            </p>
            <Link
              to="/tools/proxy"
              className="text-teal-400 hover:text-teal-300 font-semibold inline-flex items-center group-hover:gap-2 transition-all"
            >
              {t.home.proxyGeneratorCta}
              <svg className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>

          {/* Feature 9: Teams */}
          <div className="group bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl p-6 border border-gray-700 hover:border-indigo-500 transition-all duration-300 hover:shadow-xl hover:shadow-indigo-500/20 transform hover:-translate-y-1 animate-fade-in" style={{ animationDelay: '1.1s' }}>
            <div className="w-full h-48 bg-gradient-to-br from-indigo-500/10 to-violet-500/10 rounded-lg mb-4 flex items-center justify-center border border-gray-700">
              <svg className="w-24 h-24 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold mb-3 text-indigo-400">{t.home.teamsTitle}</h3>
            <p className="text-gray-300 mb-4">
              {t.home.teamsDesc}
            </p>
            <Link
              to="/teams"
              className="text-indigo-400 hover:text-indigo-300 font-semibold inline-flex items-center group-hover:gap-2 transition-all"
            >
              {t.home.teamsCta}
              <svg className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
        </div>
      </div>

      {/* Final CTA Section */}
      <div className="bg-gradient-to-r from-amber-500/10 via-purple-500/10 to-pink-500/10 border-y border-amber-500/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
          <h2 className="text-4xl font-bold mb-6 animate-fade-in" style={{ animationDelay: '1.4s' }}>
            {t.home.finalCtaTitle}
          </h2>
          <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto animate-fade-in" style={{ animationDelay: '1.4s' }}>
            {t.home.finalCtaDesc}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center animate-fade-in" style={{ animationDelay: '1.4s' }}>
            <Link
              to="/decks"
              className="px-8 py-4 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 rounded-lg font-bold text-lg shadow-xl hover:shadow-2xl transform hover:scale-105 transition-all duration-200"
            >
              {t.home.finalCtaStart}
            </Link>
            <Link
              to="/cards"
              className="px-8 py-4 bg-gray-700 hover:bg-gray-600 rounded-lg font-bold text-lg shadow-xl hover:shadow-2xl transform hover:scale-105 transition-all duration-200"
            >
              {t.home.finalCtaExplore}
            </Link>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}

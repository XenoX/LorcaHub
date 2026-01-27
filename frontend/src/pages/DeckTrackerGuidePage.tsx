import { Link } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import {
  BarChart3,
  Calendar,
  Swords,
  TrendingUp,
  History,
  Share2,
  Target,
  ArrowRight,
  CheckCircle,
  Zap,
  Trophy,
} from 'lucide-react';

export function DeckTrackerGuidePage() {
  const { t } = useLanguage();

  const features = [
    { icon: Calendar, title: t.deckPlay.feature1Title, desc: t.deckPlay.feature1Desc, color: 'from-blue-500 to-cyan-500' },
    { icon: Swords, title: t.deckPlay.feature2Title, desc: t.deckPlay.feature2Desc, color: 'from-purple-500 to-pink-500' },
    { icon: BarChart3, title: t.deckPlay.feature3Title, desc: t.deckPlay.feature3Desc, color: 'from-green-500 to-emerald-500' },
    { icon: TrendingUp, title: t.deckPlay.feature4Title, desc: t.deckPlay.feature4Desc, color: 'from-amber-500 to-orange-500' },
    { icon: History, title: t.deckPlay.feature5Title, desc: t.deckPlay.feature5Desc, color: 'from-red-500 to-rose-500' },
    { icon: Share2, title: t.deckPlay.feature6Title, desc: t.deckPlay.feature6Desc, color: 'from-indigo-500 to-violet-500' },
  ];

  const useCases = [
    t.deckPlay.useCase1,
    t.deckPlay.useCase2,
    t.deckPlay.useCase3,
    t.deckPlay.useCase4,
  ];

  return (
    <>
      <SEO
        title={t.deckPlay.guideTitle}
        description={t.deckPlay.guideSubtitle}
        path="/tools/tracker"
        keywords={['deck tracker', 'match tracking', 'statistics', 'lorcana', 'performance']}
      />
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
        <Header />

        <main className="flex-1 container mx-auto px-4 md:px-0 py-8">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl mb-6 shadow-lg shadow-orange-500/30">
              <BarChart3 className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-3xl md:text-4xl font-bold mb-4">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-red-500">
                {t.deckPlay.guideTitle}
              </span>
            </h1>
            <p className="text-gray-300 text-lg max-w-2xl mx-auto">
              {t.deckPlay.guideIntro}
            </p>
          </div>

          {/* How to Access & Features - Two columns on large screens */}
          <div className="grid lg:grid-cols-2 gap-8 mb-8">
            {/* How to Access */}
            <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
              <div className="flex items-center gap-3 mb-6">
                <Target className="w-6 h-6 text-orange-400" />
                <h2 className="text-xl font-bold text-white">{t.deckPlay.howToAccessTitle}</h2>
              </div>
              <p className="text-gray-300 mb-6">{t.deckPlay.howToAccessDesc}</p>
              <div className="grid grid-cols-2 gap-4">
                {[
                  t.deckPlay.accessStep1,
                  t.deckPlay.accessStep2,
                  t.deckPlay.accessStep3,
                  t.deckPlay.accessStep4,
                ].map((step, index) => (
                  <div key={index} className="flex flex-col items-center text-center bg-gray-900/50 rounded-lg p-4">
                    <div className="w-10 h-10 bg-orange-600 rounded-full flex items-center justify-center font-bold text-white mb-3">
                      {index + 1}
                    </div>
                    <p className="text-gray-300 text-sm">{step}</p>
                  </div>
                ))}
              </div>
              <div className="mt-6 text-center">
                <Link
                  to="/decks?tab=myDecks"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-lg transition-colors"
                >
                  {t.nav.myDecks}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Features Grid */}
            <div>
              <h2 className="text-xl font-bold text-white mb-6 lg:hidden">{t.deckPlay.featuresTitle}</h2>
              <div className="grid grid-cols-2 gap-4">
                {features.map((feature, index) => {
                  const Icon = feature.icon;
                  return (
                    <div key={index} className="bg-gray-800 rounded-xl border border-gray-700 p-4 hover:border-gray-600 transition-colors">
                      <div className={`inline-flex items-center justify-center w-10 h-10 bg-gradient-to-br ${feature.color} rounded-xl mb-3`}>
                        <Icon className="w-5 h-5 text-white" />
                      </div>
                      <h3 className="text-sm font-semibold text-white mb-1">{feature.title}</h3>
                      <p className="text-gray-400 text-xs">{feature.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Automatic Tracking */}
          <div className="bg-gradient-to-r from-purple-900/50 to-indigo-900/50 rounded-xl border border-purple-500/30 p-6 mb-8">
            <div className="flex items-center gap-3 mb-4">
              <div className="inline-flex items-center justify-center w-10 h-10 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-xl">
                <Zap className="w-5 h-5 text-white" />
              </div>
              <h2 className="text-xl font-bold text-white">{t.deckPlay.autoTrackingTitle}</h2>
            </div>
            <p className="text-gray-300 mb-6">{t.deckPlay.autoTrackingDesc}</p>
            <div className="grid md:grid-cols-2 gap-6">
              {/* Duels */}
              <div className="bg-gray-900/50 rounded-xl p-5 border border-gray-700/50">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-rose-500 to-pink-500 rounded-lg flex items-center justify-center">
                    <Swords className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-white">{t.deckPlay.autoTrackingDuelTitle}</h3>
                </div>
                <p className="text-gray-400 text-sm mb-4">{t.deckPlay.autoTrackingDuelDesc}</p>
                <Link
                  to="/duel"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-rose-600/20 hover:bg-rose-600/30 text-rose-400 rounded-lg transition-colors text-sm"
                >
                  {t.deckPlay.goToDuel}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
              {/* Tournaments */}
              <div className="bg-gray-900/50 rounded-xl p-5 border border-gray-700/50">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-yellow-500 rounded-lg flex items-center justify-center">
                    <Trophy className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="text-lg font-semibold text-white">{t.deckPlay.autoTrackingTournamentTitle}</h3>
                </div>
                <p className="text-gray-400 text-sm mb-4">{t.deckPlay.autoTrackingTournamentDesc}</p>
                <Link
                  to="/tournaments"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-amber-600/20 hover:bg-amber-600/30 text-amber-400 rounded-lg transition-colors text-sm"
                >
                  {t.deckPlay.goToTournaments}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Use Cases */}
          <div className="bg-gradient-to-r from-orange-900/50 to-red-900/50 rounded-xl border border-orange-500/30 p-6">
            <h2 className="text-xl font-bold text-white mb-6">{t.deckPlay.useCasesTitle}</h2>
            <div className="grid md:grid-cols-2 gap-4">
              {useCases.map((useCase, index) => (
                <div key={index} className="flex items-center gap-3 bg-gray-900/50 rounded-lg p-4">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
                  <p className="text-gray-300">{useCase}</p>
                </div>
              ))}
            </div>
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
}

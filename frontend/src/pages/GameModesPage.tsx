import { Link } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import {
  Gamepad2,
  Trophy,
  Users,
  Coins,
  Sparkles,
  Clapperboard,
  ArrowRight,
  TreePalm,
} from 'lucide-react';
import { PageTitle } from '../components/common/PageHeader';

export function GameModesPage() {
  const { t } = useLanguage();

  return (
    <>
      <SEO
        title={t.seo.gameModes.title}
        description={t.seo.gameModes.description}
        path="/game-modes"
        keywords={t.seo.gameModes.keywords}
      />
      <div className="min-h-screen page-bg flex flex-col">
        <Header />

        <main className="flex-1 container mx-auto max-w-7xl py-8 px-4">
          {/* Header */}
          <div className="text-center mb-12">
            <PageTitle align="center" icon={Gamepad2} title={t.gameModes.title} subtitle={t.gameModes.subtitle} />
          </div>

          {/* Modes Grid */}
          <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
            {/* Official */}
            <Link
              to="/game-modes/official"
              className="group bg-gray-800 rounded-xl border border-gray-700 overflow-hidden hover:border-indigo-500/50 transition-all duration-300 hover:shadow-lg hover:shadow-indigo-500/10"
            >
              <div className="bg-gradient-to-r from-indigo-600 to-blue-600 p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                    <Trophy className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <span className="inline-block px-2 py-0.5 bg-white/20 rounded text-xs font-medium text-white mb-1">
                      {t.gameModes.officialBadge}
                    </span>
                    <h2 className="text-xl font-bold text-white">{t.gameModes.officialTitle}</h2>
                  </div>
                </div>
              </div>
              <div className="p-6">
                <p className="text-gray-300 mb-4">{t.gameModes.officialDescription}</p>
                <span className="inline-flex items-center gap-2 text-indigo-400 font-medium group-hover:gap-3 transition-all duration-200">
                  {t.gameModes.learnMore}
                  <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </Link>

            {/* Format Coconut (official beta) */}
            <Link
              to="/game-modes/coconut"
              className="group bg-gray-800 rounded-xl border border-gray-700 overflow-hidden hover:border-lime-500/50 transition-all duration-300 hover:shadow-lg hover:shadow-lime-500/10"
            >
              <div className="bg-gradient-to-r from-amber-500 to-lime-600 p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                    <TreePalm className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <span className="inline-block px-2 py-0.5 bg-white/20 rounded text-xs font-medium text-white mb-1">
                      {t.gameModes.betaBadge}
                    </span>
                    <h2 className="text-xl font-bold text-white">{t.gameModes.coconutTitle}</h2>
                  </div>
                </div>
              </div>
              <div className="p-6">
                <p className="text-gray-300 mb-4">{t.gameModes.coconutDescription}</p>
                <span className="inline-flex items-center gap-2 text-lime-400 font-medium group-hover:gap-3 transition-all duration-200">
                  {t.gameModes.learnMore}
                  <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </Link>

            {/* Mousequetaires */}
            <Link
              to="/game-modes/mousequetaires"
              className="group bg-gray-800 rounded-xl border border-gray-700 overflow-hidden hover:border-amber-500/50 transition-all duration-300 hover:shadow-lg hover:shadow-amber-500/10"
            >
              <div className="bg-gradient-to-r from-amber-600 to-orange-600 p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                    <Users className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <span className="inline-block px-2 py-0.5 bg-white/20 rounded text-xs font-medium text-white mb-1">
                      {t.gameModes.unofficialBadge}
                    </span>
                    <h2 className="text-xl font-bold text-white">{t.gameModes.mousequetairesTitle}</h2>
                  </div>
                </div>
              </div>
              <div className="p-6">
                <p className="text-gray-300 mb-4">{t.gameModes.mousequetairesDescription}</p>
                <span className="inline-flex items-center gap-2 text-amber-400 font-medium group-hover:gap-3 transition-all duration-200">
                  {t.gameModes.learnMore}
                  <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </Link>

            {/* Budget */}
            <Link
              to="/game-modes/budget"
              className="group bg-gray-800 rounded-xl border border-gray-700 overflow-hidden hover:border-emerald-500/50 transition-all duration-300 hover:shadow-lg hover:shadow-emerald-500/10"
            >
              <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                    <Coins className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <span className="inline-block px-2 py-0.5 bg-white/20 rounded text-xs font-medium text-white mb-1">
                      {t.gameModes.unofficialBadge}
                    </span>
                    <h2 className="text-xl font-bold text-white">{t.gameModes.budgetTitle}</h2>
                  </div>
                </div>
              </div>
              <div className="p-6">
                <p className="text-gray-300 mb-4">{t.gameModes.budgetDescription}</p>
                <span className="inline-flex items-center gap-2 text-emerald-400 font-medium group-hover:gap-3 transition-all duration-200">
                  {t.gameModes.learnMore}
                  <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </Link>

            {/* Singleton */}
            <Link
              to="/game-modes/singleton"
              className="group bg-gray-800 rounded-xl border border-gray-700 overflow-hidden hover:border-violet-500/50 transition-all duration-300 hover:shadow-lg hover:shadow-violet-500/10"
            >
              <div className="bg-gradient-to-r from-violet-600 to-fuchsia-600 p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                    <Sparkles className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <span className="inline-block px-2 py-0.5 bg-white/20 rounded text-xs font-medium text-white mb-1">
                      {t.gameModes.unofficialBadge}
                    </span>
                    <h2 className="text-xl font-bold text-white">{t.gameModes.singletonTitle}</h2>
                  </div>
                </div>
              </div>
              <div className="p-6">
                <p className="text-gray-300 mb-4">{t.gameModes.singletonDescription}</p>
                <span className="inline-flex items-center gap-2 text-violet-400 font-medium group-hover:gap-3 transition-all duration-200">
                  {t.gameModes.learnMore}
                  <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </Link>

            {/* 1 Deck 1 Film */}
            <Link
              to="/game-modes/1-deck-1-film"
              className="group bg-gray-800 rounded-xl border border-gray-700 overflow-hidden hover:border-rose-500/50 transition-all duration-300 hover:shadow-lg hover:shadow-rose-500/10"
            >
              <div className="bg-gradient-to-r from-rose-600 to-red-600 p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                    <Clapperboard className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <span className="inline-block px-2 py-0.5 bg-white/20 rounded text-xs font-medium text-white mb-1">
                      {t.gameModes.unofficialBadge}
                    </span>
                    <h2 className="text-xl font-bold text-white">{t.gameModes.oneDeckOneFilmTitle}</h2>
                  </div>
                </div>
              </div>
              <div className="p-6">
                <p className="text-gray-300 mb-4">{t.gameModes.oneDeckOneFilmDescription}</p>
                <span className="inline-flex items-center gap-2 text-rose-400 font-medium group-hover:gap-3 transition-all duration-200">
                  {t.gameModes.learnMore}
                  <ArrowRight className="w-4 h-4" />
                </span>
              </div>
            </Link>
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
}

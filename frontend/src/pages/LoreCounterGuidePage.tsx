import { Link } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import {
  Hourglass,
  MousePointerClick,
  Users,
  Timer,
  Dices,
  Smartphone,
  Monitor,
  ArrowRight,
  CheckCircle,
  History,
  ArrowUpDown,
} from 'lucide-react';

export function LoreCounterGuidePage() {
  const { t } = useLanguage();

  const features = [
    { icon: MousePointerClick, title: t.loreCounter?.guideFeature1Title || 'Intuitive counting', desc: t.loreCounter?.guideFeature1Desc || 'Tap for +1/-1, hold for fast counting', color: 'from-amber-500 to-orange-500' },
    { icon: Users, title: t.loreCounter?.guideFeature2Title || 'Shared mode', desc: t.loreCounter?.guideFeature2Desc || 'Share a session with your opponent in real-time', color: 'from-purple-500 to-pink-500' },
    { icon: Timer, title: t.loreCounter?.guideFeature3Title || 'Built-in timer', desc: t.loreCounter?.guideFeature3Desc || 'Configurable game timer (50 min default)', color: 'from-blue-500 to-cyan-500' },
    { icon: Dices, title: t.loreCounter?.guideFeature4Title || 'Random TOSS', desc: t.loreCounter?.guideFeature4Desc || 'Determine who starts with an animation', color: 'from-green-500 to-emerald-500' },
    { icon: History, title: t.loreCounter?.guideFeature5Title || 'History', desc: t.loreCounter?.guideFeature5Desc || 'Undo/redo and view all score changes', color: 'from-red-500 to-rose-500' },
    { icon: ArrowUpDown, title: t.loreCounter?.guideFeature6Title || 'Swap players', desc: t.loreCounter?.guideFeature6Desc || 'Reverse display order (spectator mode)', color: 'from-cyan-500 to-teal-500' },
    { icon: Smartphone, title: t.loreCounter?.guideFeature7Title || 'Multi-orientation', desc: t.loreCounter?.guideFeature7Desc || 'Vertical or horizontal to your preference', color: 'from-pink-500 to-rose-500' },
    { icon: Monitor, title: t.loreCounter?.guideFeature8Title || 'Stream mode', desc: t.loreCounter?.guideFeature8Desc || 'Optimized display for OBS and streaming', color: 'from-indigo-500 to-violet-500' },
  ];

  const useCases = [
    t.loreCounter?.guideUseCase1 || 'Local face-to-face games',
    t.loreCounter?.guideUseCase2 || 'Online games with link sharing',
    t.loreCounter?.guideUseCase3 || 'Streaming and tournament judging',
    t.loreCounter?.guideUseCase4 || 'Solo practice',
  ];

  return (
    <>
      <SEO
        title={t.loreCounter?.guideTitle || 'Lore Counter'}
        description={t.loreCounter?.guideSubtitle || 'Track your Lorcana game scores'}
        path="/tools/lore-counter"
        keywords={['lore', 'counter', 'score', 'lorcana', 'tracker']}
      />
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
        <Header />

        <main className="flex-1 container mx-auto px-4 md:px-0 py-8">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-amber-500 to-orange-500 rounded-2xl mb-6 shadow-lg shadow-amber-500/30">
              <Hourglass className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-3xl md:text-4xl font-bold mb-4">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-500">
                {t.loreCounter?.guideTitle || 'Lore Counter'}
              </span>
            </h1>
            <p className="text-gray-300 text-lg max-w-2xl mx-auto mb-8">
              {t.loreCounter?.guideIntro || 'Track your Lorcana game scores with style and share with your opponent.'}
            </p>
            <Link
              to="/tools/lore-counter/app"
              className="inline-flex items-center gap-2 px-8 py-4 bg-amber-600 hover:bg-amber-500 text-white rounded-xl transition-colors font-semibold text-lg shadow-lg shadow-amber-500/30"
            >
              {t.loreCounter?.guideOpenCounter || 'Open the counter'}
              <ArrowRight className="w-5 h-5" />
            </Link>
          </div>

          {/* Features Grid */}
          <div className="mb-8">
            <h2 className="text-xl font-bold text-white mb-6 text-center">{t.loreCounter?.guideFeaturesTitle || 'Features'}</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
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

          {/* Use Cases */}
          <div className="bg-gradient-to-r from-amber-900/50 to-orange-900/50 rounded-xl border border-amber-500/30 p-6">
            <h2 className="text-xl font-bold text-white mb-6">{t.loreCounter?.guideUseCasesTitle || 'Use cases'}</h2>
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

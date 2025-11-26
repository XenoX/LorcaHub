import { Link } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import {
  Gamepad2,
  Hand,
  Droplets,
  LayoutGrid,
  BarChart3,
  History,
  Eye,
  Target,
  ArrowRight,
  CheckCircle,
} from 'lucide-react';

export function SimulatorGuidePage() {
  const { t } = useLanguage();

  const features = [
    { icon: Hand, title: t.simulator.feature1Title, desc: t.simulator.feature1Desc, color: 'from-blue-500 to-cyan-500' },
    { icon: Droplets, title: t.simulator.feature2Title, desc: t.simulator.feature2Desc, color: 'from-purple-500 to-pink-500' },
    { icon: LayoutGrid, title: t.simulator.feature3Title, desc: t.simulator.feature3Desc, color: 'from-green-500 to-emerald-500' },
    { icon: BarChart3, title: t.simulator.feature4Title, desc: t.simulator.feature4Desc, color: 'from-amber-500 to-orange-500' },
    { icon: History, title: t.simulator.feature5Title, desc: t.simulator.feature5Desc, color: 'from-red-500 to-rose-500' },
    { icon: Eye, title: t.simulator.feature6Title, desc: t.simulator.feature6Desc, color: 'from-indigo-500 to-violet-500' },
  ];

  const useCases = [
    t.simulator.useCase1,
    t.simulator.useCase2,
    t.simulator.useCase3,
    t.simulator.useCase4,
  ];

  return (
    <>
      <SEO
        title={t.simulator.guideTitle}
        description={t.simulator.guideSubtitle}
        path="/tools/simulator"
        keywords={['simulator', 'deck', 'test', 'lorcana', 'practice']}
      />
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
        <Header />

        <main className="flex-1 container mx-auto px-4 md:px-0 py-8">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-2xl mb-6 shadow-lg shadow-indigo-500/30">
              <Gamepad2 className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-3xl md:text-4xl font-bold mb-4">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-500">
                {t.simulator.guideTitle}
              </span>
            </h1>
            <p className="text-gray-300 text-lg max-w-2xl mx-auto">
              {t.simulator.guideIntro}
            </p>
          </div>

          {/* How to Access & Features - Two columns on large screens */}
          <div className="grid lg:grid-cols-2 gap-8 mb-8">
            {/* How to Access */}
            <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
              <div className="flex items-center gap-3 mb-6">
                <Target className="w-6 h-6 text-indigo-400" />
                <h2 className="text-xl font-bold text-white">{t.simulator.howToAccessTitle}</h2>
              </div>
              <p className="text-gray-300 mb-6">{t.simulator.howToAccessDesc}</p>
              <div className="grid grid-cols-2 gap-4">
                {[
                  t.simulator.accessStep1,
                  t.simulator.accessStep2,
                  t.simulator.accessStep3,
                  t.simulator.accessStep4,
                ].map((step, index) => (
                  <div key={index} className="flex flex-col items-center text-center bg-gray-900/50 rounded-lg p-4">
                    <div className="w-10 h-10 bg-indigo-600 rounded-full flex items-center justify-center font-bold text-white mb-3">
                      {index + 1}
                    </div>
                    <p className="text-gray-300 text-sm">{step}</p>
                  </div>
                ))}
              </div>
              <div className="mt-6 text-center">
                <Link
                  to="/decks"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors"
                >
                  {t.nav.decks}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Features Grid */}
            <div>
              <h2 className="text-xl font-bold text-white mb-6 lg:hidden">{t.simulator.featuresTitle}</h2>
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

          {/* Use Cases */}
          <div className="bg-gradient-to-r from-indigo-900/50 to-purple-900/50 rounded-xl border border-indigo-500/30 p-6">
            <h2 className="text-xl font-bold text-white mb-6">{t.simulator.useCasesTitle}</h2>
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

import { Link } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import {
  Printer,
  FileDown,
  MousePointerClick,
  Layers,
  Lightbulb,
  ArrowRight,
} from 'lucide-react';

export function ProxyGuidePage() {
  const { t } = useLanguage();

  return (
    <>
      <SEO
        title={t.proxy.guideTitle}
        description={t.proxy.guideSubtitle}
        path="/tools/proxy"
        keywords={['proxy', 'print', 'cards', 'lorcana', 'pdf']}
      />
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
        <Header />

        <main className="flex-1 container mx-auto px-4 md:px-0 py-8">
          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl mb-6 shadow-lg shadow-purple-500/30">
              <Printer className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-3xl md:text-4xl font-bold mb-4">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500">
                {t.proxy.guideTitle}
              </span>
            </h1>
            <p className="text-gray-300 text-lg max-w-2xl mx-auto">
              {t.proxy.guideIntro}
            </p>
          </div>

          {/* Methods Grid */}
          <div className="grid md:grid-cols-2 gap-8 mb-12">
            {/* Method 1: From Cards Page */}
            <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
              <div className="bg-gradient-to-r from-blue-600 to-cyan-600 p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                    <MousePointerClick className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">{t.proxy.method1Title}</h2>
                    <p className="text-white/80 text-sm">{t.proxy.method1Desc}</p>
                  </div>
                </div>
              </div>
              <div className="p-6 space-y-4">
                {[
                  t.proxy.method1Step1,
                  t.proxy.method1Step2,
                  t.proxy.method1Step3,
                  t.proxy.method1Step4,
                  t.proxy.method1Step5,
                ].map((step, index) => (
                  <div key={index} className="flex items-start gap-4">
                    <div className="flex-shrink-0 w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center font-bold text-white text-sm">
                      {index + 1}
                    </div>
                    <p className="text-gray-300 pt-1">{step}</p>
                  </div>
                ))}
                <Link
                  to="/cards"
                  className="mt-6 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors"
                >
                  {t.nav.allCards}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Method 2: From Deck */}
            <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
              <div className="bg-gradient-to-r from-amber-600 to-orange-600 p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                    <FileDown className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-white">{t.proxy.method2Title}</h2>
                    <p className="text-white/80 text-sm">{t.proxy.method2Desc}</p>
                  </div>
                </div>
              </div>
              <div className="p-6 space-y-4">
                {[
                  t.proxy.method2Step1,
                  t.proxy.method2Step2,
                  t.proxy.method2Step3,
                  t.proxy.method2Step4,
                  t.proxy.method2Step5,
                ].map((step, index) => (
                  <div key={index} className="flex items-start gap-4">
                    <div className="flex-shrink-0 w-8 h-8 bg-amber-600 rounded-full flex items-center justify-center font-bold text-white text-sm">
                      {index + 1}
                    </div>
                    <p className="text-gray-300 pt-1">{step}</p>
                  </div>
                ))}
                <Link
                  to="/decks"
                  className="mt-6 inline-flex items-center gap-2 px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-lg transition-colors"
                >
                  {t.nav.decks}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>

          {/* Printing Instructions */}
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-6 mb-8">
            <div className="flex items-center gap-3 mb-6">
              <Layers className="w-6 h-6 text-purple-400" />
              <h2 className="text-xl font-bold text-white">{t.proxy.instructionsTitle}</h2>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                t.proxy.instruction1,
                t.proxy.instruction2,
                t.proxy.instruction3,
                t.proxy.instruction4,
                t.proxy.instruction5,
                t.proxy.instruction6,
              ].map((instruction, index) => (
                <div key={index} className="flex items-start gap-3 bg-gray-900/50 rounded-lg p-4">
                  <span className="flex-shrink-0 w-6 h-6 bg-purple-600 rounded-full flex items-center justify-center text-xs font-bold text-white">
                    {index + 1}
                  </span>
                  <p className="text-gray-300 text-sm">{instruction}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Tip Box */}
          <div className="bg-gradient-to-r from-purple-900/50 to-pink-900/50 rounded-xl border border-purple-500/30 p-6">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-12 h-12 bg-purple-500/20 rounded-xl flex items-center justify-center">
                <Lightbulb className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white mb-2">{t.proxy.tipTitle}</h3>
                <p className="text-gray-300">{t.proxy.tipContent}</p>
              </div>
            </div>
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
}

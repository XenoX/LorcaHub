import { Link } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowLeft,
  Sparkles,
  Hammer,
  Lightbulb,
  Hash,
  Layers,
  Palette,
  Target,
  Shuffle,
  Brush,
  PartyPopper,
} from 'lucide-react';
import { GameModeDeckValidator } from '../components/gameModes/GameModeDeckValidator';
import { singletonConfig } from '../utils/gameModeValidation';

interface RuleItem {
  icon: LucideIcon;
  text: string;
}

export function GameModeSingletonPage() {
  const { t } = useLanguage();

  const rules: RuleItem[] = [
    { icon: Hash, text: t.gameModes.singletonRulesSingleton },
    { icon: Layers, text: t.gameModes.singletonRulesDeckSize },
    { icon: Palette, text: t.gameModes.singletonRulesInkColors },
    { icon: Target, text: t.gameModes.singletonRulesLore },
  ];

  const whyReasons: RuleItem[] = [
    { icon: Shuffle, text: t.gameModes.singletonWhyVariety },
    { icon: Brush, text: t.gameModes.singletonWhyCreative },
    { icon: PartyPopper, text: t.gameModes.singletonWhyFun },
  ];

  return (
    <>
      <SEO
        title={t.seo.gameModeSingleton.title}
        description={t.seo.gameModeSingleton.description}
        path="/game-modes/singleton"
        keywords={t.seo.gameModeSingleton.keywords}
      />
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
        <Header />

        <main className="flex-1 container mx-auto max-w-4xl py-8 px-4">
          {/* Back button */}
          <Link
            to="/game-modes"
            className="inline-flex items-center gap-2 text-gray-400 hover:text-violet-400 transition-colors mb-8"
          >
            <ArrowLeft className="w-4 h-4" />
            {t.gameModes.back}
          </Link>

          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-violet-500 to-fuchsia-500 rounded-2xl mb-6 shadow-lg shadow-violet-500/30">
              <Sparkles className="w-10 h-10 text-white" />
            </div>
            <span className="block mb-2">
              <span className="inline-block px-3 py-1 bg-violet-500/20 border border-violet-500/30 rounded-full text-xs font-medium text-violet-300">
                {t.gameModes.unofficialBadge}
              </span>
            </span>
            <h1 className="text-3xl md:text-4xl font-bold mb-4">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-fuchsia-500">
                {t.gameModes.singletonPageTitle}
              </span>
            </h1>
            <p className="text-gray-400 text-sm">
              {t.gameModes.singletonAltName}
            </p>
            <p className="text-gray-300 text-lg max-w-2xl mx-auto mt-2">
              {t.gameModes.singletonPageSubtitle}
            </p>
          </div>

          {/* Building Rules */}
          <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden mb-8">
            <div className="bg-gradient-to-r from-violet-600 to-fuchsia-600 p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                  <Hammer className="w-6 h-6 text-white" />
                </div>
                <h2 className="text-xl font-bold text-white">{t.gameModes.buildingRulesTitle}</h2>
              </div>
            </div>
            <div className="p-6">
              <div className="space-y-3">
                {rules.map((rule, index) => (
                  <div key={index} className="flex items-center gap-3 bg-gray-900/50 rounded-lg p-3">
                    <span className="flex-shrink-0 w-8 h-8 bg-violet-500/20 rounded-lg flex items-center justify-center">
                      <rule.icon className="w-4 h-4 text-violet-400" />
                    </span>
                    <p className="text-gray-300 text-sm">{rule.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Why play */}
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
            <div className="flex items-center gap-3 mb-4">
              <Lightbulb className="w-6 h-6 text-violet-400" />
              <h2 className="text-xl font-bold text-white">{t.gameModes.singletonWhyTitle}</h2>
            </div>
            <div className="space-y-3">
              {whyReasons.map((reason, index) => (
                <div key={index} className="flex items-center gap-3 bg-gray-900/50 rounded-lg p-3">
                  <span className="flex-shrink-0 w-8 h-8 bg-violet-500/20 rounded-lg flex items-center justify-center">
                    <reason.icon className="w-4 h-4 text-violet-400" />
                  </span>
                  <p className="text-gray-300 text-sm">{reason.text}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Deck Validator */}
          <GameModeDeckValidator config={singletonConfig} colorTheme="violet" />
        </main>

        <Footer />
      </div>
    </>
  );
}

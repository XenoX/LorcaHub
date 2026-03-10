import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowLeft,
  Users,
  Hammer,
  MapPin,
  Target,
  Ban,
  ExternalLink,
  Hash,
  Layers,
  Palette,
  Loader2,
} from 'lucide-react';
import { GameModeDeckValidator } from '../components/gameModes/GameModeDeckValidator';
import { mousequetairesConfig, MOUSEQUETAIRES_BANNED_AS_MOUSEQUETAIRE, MOUSEQUETAIRES_BANNED_AS_CARD } from '../utils/gameModeValidation';
import { cardService } from '../services/cardService';
import type { Card } from '../types/card.types';

interface RuleItem {
  icon: LucideIcon;
  text: string;
}

function BanCardImage({ card, language }: { card: Card; language: string }) {
  const [loaded, setLoaded] = useState(false);
  const translation = card.translations.find(t => t.language === language) || card.translations[0];
  const imageUrl = translation?.imageUrl || card.imageUrl;
  const cardName = translation?.fullName || card.translations[0]?.fullName || '';

  return (
    <div className="relative aspect-[488/681] rounded-lg overflow-hidden bg-gray-700/50">
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center">
          <Loader2 className="w-5 h-5 text-gray-400 animate-spin" />
        </div>
      )}
      <img
        src={imageUrl}
        alt={cardName}
        className={`w-full h-full object-cover transition-opacity ${loaded ? 'opacity-100' : 'opacity-0'}`}
        loading="lazy"
        onLoad={() => setLoaded(true)}
      />
    </div>
  );
}

export function GameModeMousequetairesPage() {
  const { t, language } = useLanguage();

  const allBannedFrenchNames = [...new Set([...MOUSEQUETAIRES_BANNED_AS_MOUSEQUETAIRE, ...MOUSEQUETAIRES_BANNED_AS_CARD])];
  const cardLanguage = language === 'es' ? 'en' : language;

  const { data: bannedCardsData } = useQuery({
    queryKey: ['mousequetaires-banned-cards', cardLanguage],
    queryFn: () => cardService.searchCardsByFullName(
      allBannedFrenchNames.map(name => ({ fullName: name, quantity: 1 })),
      cardLanguage
    ),
    staleTime: Infinity,
  });

  const bannedCardsMap = new Map<string, Card>();
  if (bannedCardsData) {
    for (const result of bannedCardsData.results) {
      if (result.found && result.card) {
        bannedCardsMap.set(result.fullName.toLowerCase(), result.card);
      }
    }
  }

  const buildingRules: RuleItem[] = [
    { icon: Hash, text: t.gameModes.buildingRulesSingleton },
    { icon: Layers, text: t.gameModes.buildingRulesDeckSize },
    { icon: Users, text: t.gameModes.buildingRulesMousequetaires },
    { icon: Palette, text: t.gameModes.buildingRulesInkColors },
  ];

  return (
    <>
      <SEO
        title={t.seo.gameModeMousequetaires.title}
        description={t.seo.gameModeMousequetaires.description}
        path="/game-modes/mousequetaires"
        keywords={t.seo.gameModeMousequetaires.keywords}
      />
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
        <Header />

        <main className="flex-1 container mx-auto max-w-4xl py-8 px-4">
          {/* Back button */}
          <Link
            to="/game-modes"
            className="inline-flex items-center gap-2 text-gray-400 hover:text-amber-400 transition-colors mb-8"
          >
            <ArrowLeft className="w-4 h-4" />
            {t.gameModes.back}
          </Link>

          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-amber-500 to-orange-500 rounded-2xl mb-6 shadow-lg shadow-amber-500/30">
              <Users className="w-10 h-10 text-white" />
            </div>
            <span className="block mb-2">
              <span className="inline-block px-3 py-1 bg-amber-500/20 border border-amber-500/30 rounded-full text-xs font-medium text-amber-300">
                {t.gameModes.unofficialBadge}
              </span>
            </span>
            <h1 className="text-3xl md:text-4xl font-bold mb-4">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-500">
                {t.gameModes.mousequetairesPageTitle}
              </span>
            </h1>
            <p className="text-gray-300 text-lg max-w-2xl mx-auto">
              {t.gameModes.mousequetairesPageSubtitle}
            </p>
            <p className="text-gray-400 text-sm mt-2">
              {t.gameModes.mousequetairesCreditPrefix}
              <a
                href={t.gameModes.mousequetairesCreditUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber-400 hover:text-amber-300 underline"
              >
                {t.gameModes.mousequetairesCreditName}
              </a>
            </p>
          </div>

          {/* Building Rules */}
          <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden mb-8">
            <div className="bg-gradient-to-r from-amber-600 to-orange-600 p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                  <Hammer className="w-6 h-6 text-white" />
                </div>
                <h2 className="text-xl font-bold text-white">{t.gameModes.buildingRulesTitle}</h2>
              </div>
            </div>
            <div className="p-6">
              <div className="space-y-3">
                {buildingRules.map((rule, index) => (
                  <div key={index} className="flex items-center gap-3 bg-gray-900/50 rounded-lg p-3">
                    <span className="flex-shrink-0 w-8 h-8 bg-amber-500/20 rounded-lg flex items-center justify-center">
                      <rule.icon className="w-4 h-4 text-amber-400" />
                    </span>
                    <p className="text-gray-300 text-sm">{rule.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Mousequetaires Zone */}
          <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden mb-8">
            <div className="bg-gradient-to-r from-teal-600 to-emerald-600 p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                  <MapPin className="w-6 h-6 text-white" />
                </div>
                <h2 className="text-xl font-bold text-white">{t.gameModes.mousequetairesZoneTitle}</h2>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-gray-300">{t.gameModes.mousequetairesZoneDescription}</p>
              <div className="space-y-3">
                {[
                  t.gameModes.mousequetairesZonePlayable,
                  t.gameModes.mousequetairesZoneReturn,
                  t.gameModes.mousequetairesZoneCost,
                ].map((rule, index) => (
                  <div key={index} className="flex items-start gap-3 bg-gray-900/50 rounded-lg p-3">
                    <span className="flex-shrink-0 w-6 h-6 bg-teal-600 rounded-full flex items-center justify-center text-xs font-bold text-white">
                      {index + 1}
                    </span>
                    <p className="text-gray-300 text-sm">{rule}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Victory Conditions */}
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-6 mb-8">
            <div className="flex items-center gap-3 mb-4">
              <Target className="w-6 h-6 text-amber-400" />
              <h2 className="text-xl font-bold text-white">{t.gameModes.victoryTitle}</h2>
            </div>
            <div className="bg-gradient-to-r from-amber-900/30 to-orange-900/30 rounded-lg border border-amber-500/20 p-4">
              <p className="text-amber-200 font-medium">{t.gameModes.victoryLore}</p>
            </div>
          </div>

          {/* Ban List */}
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-6 mb-8">
            <div className="flex items-center gap-3 mb-4">
              <Ban className="w-6 h-6 text-red-400" />
              <h2 className="text-xl font-bold text-white">{t.gameModes.banListTitle}</h2>
            </div>
            <div className="space-y-4">
              {/* Banned as mousequetaire */}
              <div>
                <h3 className="text-sm font-semibold text-red-300 mb-2">{t.gameModes.banListMousequetaireBanTitle}</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {MOUSEQUETAIRES_BANNED_AS_MOUSEQUETAIRE.filter(name => !MOUSEQUETAIRES_BANNED_AS_CARD.includes(name)).map((frenchName) => {
                    const card = bannedCardsMap.get(frenchName.toLowerCase());
                    return (
                      <div key={frenchName} className="flex flex-col gap-1.5">
                        {card ? (
                          <BanCardImage card={card} language={language} />
                        ) : (
                          <div className="aspect-[488/681] rounded-lg bg-red-900/20 border border-red-500/20 flex items-center justify-center">
                            <Loader2 className="w-5 h-5 text-gray-400 animate-spin" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              {/* Banned as mousequetaire and card */}
              <div>
                <h3 className="text-sm font-semibold text-red-300 mb-2">{t.gameModes.banListCardBanTitle}</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {MOUSEQUETAIRES_BANNED_AS_CARD.map((frenchName) => {
                    const card = bannedCardsMap.get(frenchName.toLowerCase());
                    return (
                      <div key={frenchName} className="flex flex-col gap-1.5">
                        {card ? (
                          <BanCardImage card={card} language={language} />
                        ) : (
                          <div className="aspect-[488/681] rounded-lg bg-red-900/30 border border-red-500/30 flex items-center justify-center">
                            <Loader2 className="w-5 h-5 text-gray-400 animate-spin" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              <p className="text-gray-400 text-sm">{t.gameModes.banListNote}</p>
            </div>
          </div>

          {/* Link to Altercana */}
          <div className="text-center">
            <a
              href={t.gameModes.mousequetairesCreditUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 bg-amber-600 hover:bg-amber-500 text-white rounded-lg transition-colors font-medium"
            >
              {t.gameModes.visitAltercana}
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>

          {/* Deck Validator */}
          <GameModeDeckValidator
            config={mousequetairesConfig}
            colorTheme="amber"
            infoNote={t.gameModes.validatorMousequetairesReserveNote}
          />
        </main>

        <Footer />
      </div>
    </>
  );
}

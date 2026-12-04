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
  Ban,
  ExternalLink,
  Hammer,
  Hash,
  Info,
  Layers,
  Loader2,
  Palette,
  Target,
  TreePalm,
  Users,
  Sparkles,
} from 'lucide-react';
import { GameModeDeckValidator } from '../components/gameModes/GameModeDeckValidator';
import { CoconutCardTile } from '../components/coconut/CoconutCardTile';
import { useCoconutCharacterCards, getCardImageForLanguage } from '../components/coconut/useCoconutCharacterCards';
import {
  COCONUT_BANNED,
  COCONUT_CARDS,
  COCONUT_INKS,
  COCONUT_NEWS_URLS,
  getCoconut,
  getCoconutTitle,
} from '../constants/coconut';
import { coconutConfig, suggestCoconutKey } from '../utils/gameModeValidation';
import { cardService } from '../services/cardService';
import type { DeckWithCards } from '../types/deck.types';

interface RuleItem {
  icon: LucideIcon;
  text: string;
}

export function GameModeCoconutPage() {
  const { t, language } = useLanguage();
  const cardLanguage = language === 'es' ? 'en' : language;

  const { data: cardsByKey } = useCoconutCharacterCards(language);

  const { data: bannedCardsData } = useQuery({
    queryKey: ['coconut-banned-cards', cardLanguage],
    queryFn: () => cardService.searchCardsByFullName(COCONUT_BANNED.map((fullName) => ({ fullName, quantity: 1 })), cardLanguage),
    staleTime: Infinity,
  });

  // Coconut tried in the validator, per deck (defaults to the one saved on the deck, else a suggestion)
  const [validatorChoice, setValidatorChoice] = useState<Record<string, string>>({});
  const getValidatorKey = (deck: DeckWithCards) =>
    validatorChoice[deck.id] ?? deck.coconutKey ?? suggestCoconutKey(deck);

  const buildingRules: RuleItem[] = [
    { icon: TreePalm, text: t.gameModes.coconutRuleChoose },
    { icon: Palette, text: t.gameModes.coconutRuleInks },
    { icon: Layers, text: t.gameModes.coconutRuleDeckSize },
    { icon: Hash, text: t.gameModes.coconutRuleCopies },
  ];

  return (
    <>
      <SEO
        title={t.seo.gameModeCoconut.title}
        description={t.seo.gameModeCoconut.description}
        path="/game-modes/coconut"
        keywords={t.seo.gameModeCoconut.keywords}
      />
      <div className="min-h-screen page-bg flex flex-col">
        <Header />

        <main className="flex-1 container mx-auto max-w-5xl py-8 px-4">
          <Link
            to="/game-modes"
            className="inline-flex items-center gap-2 text-gray-400 hover:text-amber-400 transition-colors mb-8"
          >
            <ArrowLeft className="w-4 h-4" />
            {t.gameModes.back}
          </Link>

          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-amber-500 to-lime-500 rounded-2xl mb-6 shadow-lg shadow-amber-500/30">
              <TreePalm className="w-10 h-10 text-white" />
            </div>
            <span className="block mb-2">
              <span className="inline-block px-3 py-1 bg-amber-500/20 border border-amber-500/30 rounded-full text-xs font-medium text-amber-300">
                {t.gameModes.betaBadge}
              </span>
            </span>
            <h1 className="text-3xl md:text-4xl font-bold mb-4">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-lime-400">
                {t.gameModes.coconutPageTitle}
              </span>
            </h1>
            <p className="text-gray-300 text-lg max-w-2xl mx-auto">{t.gameModes.coconutPageSubtitle}</p>
            <div className="inline-flex items-start gap-2 mt-4 px-4 py-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-left">
              <Info className="w-4 h-4 text-amber-300 flex-shrink-0 mt-0.5" />
              <p className="text-amber-200 text-sm">{t.gameModes.coconutBetaNote}</p>
            </div>
          </div>

          {/* Building rules */}
          <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden mb-8">
            <div className="bg-gradient-to-r from-amber-600 to-orange-600 p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                  <Hammer className="w-6 h-6 text-white" />
                </div>
                <h2 className="text-xl font-bold text-white">{t.gameModes.buildingRulesTitle}</h2>
              </div>
            </div>
            <div className="p-6 space-y-3">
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

          {/* Victory */}
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-6 mb-8">
            <div className="flex items-center gap-3 mb-4">
              <Target className="w-6 h-6 text-amber-400" />
              <h2 className="text-xl font-bold text-white">{t.gameModes.victoryTitle}</h2>
            </div>
            <div className="bg-gradient-to-r from-amber-900/30 to-orange-900/30 rounded-lg border border-amber-500/20 p-4 mb-3">
              <p className="text-amber-200 font-medium">{t.gameModes.coconutVictoryLore}</p>
            </div>
            <p className="flex items-center gap-2 text-gray-300 text-sm">
              <Users className="w-4 h-4 text-gray-400" />
              {t.gameModes.coconutPlayers}
            </p>
          </div>

          {/* Coconut cards */}
          <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden mb-8">
            <div className="bg-gradient-to-r from-lime-600 to-emerald-600 p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">{t.gameModes.coconutCardsTitle}</h2>
                  <p className="text-white/80 text-sm">{t.gameModes.coconutCardsDescription}</p>
                </div>
              </div>
            </div>
            <div className="p-6 space-y-6">
              {COCONUT_INKS.map((ink) => (
                <div key={ink}>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3">
                    {t.color[ink as keyof typeof t.color] ?? ink}
                  </h3>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {COCONUT_CARDS.filter((c) => c.ink === ink).map((coconut) => (
                      <div key={coconut.key} className="bg-gray-900/50 rounded-lg border border-gray-700/60 p-3">
                        <CoconutCardTile coconut={coconut} card={cardsByKey?.[coconut.key]} language={language} />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {t.gameModes.coconutAbilityTranslationNote && (
                <p className="text-xs text-gray-500">{t.gameModes.coconutAbilityTranslationNote}</p>
              )}
            </div>
          </div>

          {/* Ban list */}
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-6 mb-8">
            <div className="flex items-center gap-3 mb-4">
              <Ban className="w-6 h-6 text-red-400" />
              <h2 className="text-xl font-bold text-white">{t.gameModes.banListTitle}</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
              {COCONUT_BANNED.map((fullName) => {
                const card = bannedCardsData?.results.find((r) => r.fullName === fullName && r.found)?.card;
                return (
                  <div key={fullName} className="aspect-[488/681] rounded-lg overflow-hidden bg-red-900/20 border border-red-500/20 flex items-center justify-center">
                    {card ? (
                      <img src={getCardImageForLanguage(card, cardLanguage)} alt={fullName} className="w-full h-full object-cover" loading="lazy" />
                    ) : (
                      <Loader2 className="w-5 h-5 text-gray-400 animate-spin" />
                    )}
                  </div>
                );
              })}
            </div>
            <p className="text-gray-400 text-sm">{t.gameModes.coconutBanListNote}</p>
          </div>

          {/* Sources */}
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
            <h2 className="text-lg font-bold text-white mb-3">{t.gameModes.coconutSourcesTitle}</h2>
            <ul className="space-y-2 text-sm">
              {[
                { url: COCONUT_NEWS_URLS.announcement, label: t.gameModes.coconutSourceAnnouncement },
                { url: COCONUT_NEWS_URLS.update, label: t.gameModes.coconutSourceUpdate },
              ].map(({ url, label }) => (
                <li key={url}>
                  <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-amber-400 hover:text-amber-300 underline">
                    {label}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Deck validator */}
          <GameModeDeckValidator
            config={(deck) => coconutConfig(getValidatorKey(deck))}
            colorTheme="amber"
            infoNote={t.gameModes.validatorCoconutNote}
            missingConfigMessage={t.gameModes.validatorCoconutChoose}
            deckExtra={(deck) => {
              const currentKey = getValidatorKey(deck);
              const current = getCoconut(currentKey);
              return (
                <label className="block">
                  <span className="block text-sm font-medium text-gray-400 mb-2">
                    {t.gameModes.validatorCoconutLabel}
                    {current && current.key === deck.coconutKey && (
                      <span className="ml-2 text-xs text-amber-300">({t.gameModes.validatorCoconutSavedOnDeck})</span>
                    )}
                    {current && !deck.coconutKey && !validatorChoice[deck.id] && (
                      <span className="ml-2 text-xs text-amber-300">({t.gameModes.validatorCoconutSuggested})</span>
                    )}
                  </span>
                  <select
                    value={currentKey ?? ''}
                    onChange={(e) => setValidatorChoice((prev) => ({ ...prev, [deck.id]: e.target.value }))}
                    className="w-full bg-gray-900 border border-gray-600 rounded-lg px-4 py-2.5 text-white text-sm focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  >
                    <option value="" disabled>
                      {t.gameModes.validatorCoconutChoose}
                    </option>
                    {COCONUT_INKS.map((ink) => (
                      <optgroup key={ink} label={t.color[ink as keyof typeof t.color] ?? ink}>
                        {COCONUT_CARDS.filter((c) => c.ink === ink).map((coconut) => (
                          <option key={coconut.key} value={coconut.key}>
                            {getCoconutTitle(coconut)}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </label>
              );
            }}
          />
        </main>

        <Footer />
      </div>
    </>
  );
}

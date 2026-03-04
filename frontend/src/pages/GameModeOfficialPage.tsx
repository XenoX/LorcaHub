import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { useLanguage } from '../i18n/LanguageContext';
import { setService } from '../services/setService';
import { cardService } from '../services/cardService';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowLeft,
  Trophy,
  RotateCcw,
  Infinity,
  ShieldCheck,
  Ban,
  FileText,
  ExternalLink,
  Loader2,
  Target,
  Layers,
  Copy,
  Palette,
  Copyright,
  PackageOpen,
  Package,
  ArrowRightLeft,
} from 'lucide-react';
import { GameModeDeckValidator } from '../components/gameModes/GameModeDeckValidator';
import { coreConfig, infinityConfig } from '../utils/gameModeValidation';

interface RuleItem {
  icon: LucideIcon;
  text: string;
}

export function GameModeOfficialPage() {
  const { t, language, cardLanguage } = useLanguage();

  const { data: sets } = useQuery({
    queryKey: ['sets', language],
    queryFn: () => setService.getAllSets(language),
  });

  const { data: bannedCards } = useQuery({
    queryKey: ['banned-cards', cardLanguage],
    queryFn: () => cardService.getBannedCards(cardLanguage),
  });

  const { data: rulesUrl, isLoading: rulesLoading } = useQuery({
    queryKey: ['rules', language],
    queryFn: () => setService.getComprehensiveRulesUrl(language),
  });

  // Group expansion sets into blocks of 4
  const expansionSets = (sets || [])
    .filter(s => s.type === 'expansion')
    .sort((a, b) => parseInt(a.setCode) - parseInt(b.setCode));

  const blocks: Array<{ blockNumber: number; sets: typeof expansionSets; isLegal: boolean }> = [];
  for (let i = 0; i < expansionSets.length; i += 4) {
    const blockSets = expansionSets.slice(i, i + 4);
    const blockNumber = Math.floor(i / 4) + 1;
    const isLegal = blockSets.some(s => s.coreAllowed);
    blocks.push({ blockNumber, sets: blockSets, isLegal });
  }

  const coreBanned = (bannedCards || []).filter(c => c.coreBannedSince);
  const infinityBanned = (bannedCards || []).filter(c => c.infinityBannedSince);

  const formatBanDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString(language, { year: 'numeric', month: 'long', day: 'numeric' });
  };

  const commonRules: RuleItem[] = [
    { icon: Target, text: t.gameModes.commonRulesLore },
    { icon: Layers, text: t.gameModes.commonRulesDeckSize },
    { icon: Copy, text: t.gameModes.commonRulesMaxCopies },
    { icon: Palette, text: t.gameModes.commonRulesInkColors },
  ];

  return (
    <>
      <SEO
        title={t.seo.gameModeOfficial.title}
        description={t.seo.gameModeOfficial.description}
        path="/game-modes/official"
        keywords={t.seo.gameModeOfficial.keywords}
      />
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col">
        <Header />

        <main className="flex-1 container mx-auto max-w-4xl py-8 px-4">
          {/* Back button */}
          <Link
            to="/game-modes"
            className="inline-flex items-center gap-2 text-gray-400 hover:text-indigo-400 transition-colors mb-8"
          >
            <ArrowLeft className="w-4 h-4" />
            {t.gameModes.back}
          </Link>

          {/* Header */}
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-indigo-500 to-blue-500 rounded-2xl mb-6 shadow-lg shadow-indigo-500/30">
              <Trophy className="w-10 h-10 text-white" />
            </div>
            <span className="block mb-2">
              <span className="inline-block px-3 py-1 bg-indigo-500/20 border border-indigo-500/30 rounded-full text-xs font-medium text-indigo-300">
                {t.gameModes.officialBadge}
              </span>
            </span>
            <h1 className="text-3xl md:text-4xl font-bold mb-4">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-blue-500">
                {t.gameModes.officialPageTitle}
              </span>
            </h1>
            <p className="text-gray-300 text-lg max-w-2xl mx-auto">
              {t.gameModes.officialPageSubtitle}
            </p>
          </div>

          {/* Common Rules */}
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-6 mb-8">
            <div className="flex items-center gap-3 mb-4">
              <ShieldCheck className="w-6 h-6 text-indigo-400" />
              <h2 className="text-xl font-bold text-white">{t.gameModes.commonRulesTitle}</h2>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {commonRules.map((rule, index) => (
                <div key={index} className="flex items-center gap-3 bg-gray-900/50 rounded-lg p-3">
                  <span className="flex-shrink-0 w-8 h-8 bg-indigo-500/20 rounded-lg flex items-center justify-center">
                    <rule.icon className="w-4 h-4 text-indigo-400" />
                  </span>
                  <p className="text-gray-300 text-sm">{rule.text}</p>
                </div>
              ))}
            </div>

            {/* Official Rules PDF Link */}
            {rulesLoading ? (
              <div className="mt-4 flex items-center gap-2 text-gray-400 text-sm">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
            ) : rulesUrl ? (
              <a
                href={rulesUrl.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-indigo-500/20 border border-indigo-500/30 rounded-lg text-indigo-300 hover:bg-indigo-500/30 hover:text-indigo-200 transition-colors text-sm"
              >
                <FileText className="w-4 h-4" />
                {t.gameModes.officialRulesLink}
                <ExternalLink className="w-3 h-3" />
              </a>
            ) : null}
          </div>

          {/* CORE Format */}
          <div className="bg-gray-800 rounded-xl border border-gray-700 mb-8">
            <div className="bg-gradient-to-r from-indigo-600 to-blue-600 p-6 rounded-t-xl">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                  <Copyright className="w-6 h-6 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-white">{t.gameModes.coreTitle}</h2>
              </div>
            </div>
            <div className="p-6 space-y-6">
              <p className="text-gray-300">{t.gameModes.coreDescription}</p>

              {/* Rotation explanation */}
              <div className="bg-gray-900/50 rounded-lg p-4">
                <h3 className="text-white font-semibold mb-2 flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-indigo-400" />
                  {t.gameModes.coreRotationTitle}
                </h3>
                <p className="text-gray-300 text-sm mb-4">{t.gameModes.coreRotationDescription}</p>

                {/* Blocks visualization */}
                {blocks.length > 0 && (
                  <div className="space-y-3">
                    {blocks.map(block => (
                      <div key={block.blockNumber} className={`rounded-lg border p-3 ${
                        block.isLegal
                          ? 'border-green-500/30 bg-green-500/5'
                          : 'border-gray-600/30 bg-gray-700/20'
                      }`}>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-gray-300">
                            {t.gameModes.coreRotationBlock.replace('{n}', String(block.blockNumber))}
                          </span>
                          <span className={`text-xs px-2 py-0.5 rounded-full ${
                            block.isLegal
                              ? 'bg-green-500/20 text-green-400'
                              : 'bg-gray-600/30 text-gray-500'
                          }`}>
                            {block.isLegal ? t.gameModes.coreRotationLegal : t.gameModes.coreRotationRotated}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {block.sets.map(s => (
                            <span key={s.setCode} className={`text-xs px-2 py-1 rounded ${
                              block.isLegal
                                ? 'bg-green-500/10 text-green-300'
                                : 'bg-gray-700/50 text-gray-500'
                            }`}>
                              {s.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* CORE Ban list */}
              <div className="bg-gray-900/50 rounded-lg p-4">
                <h3 className="text-white font-semibold mb-2 flex items-center gap-2">
                  <Ban className="w-4 h-4 text-red-400" />
                  {t.gameModes.coreBanListTitle}
                </h3>
                <p className="text-gray-300 text-sm mb-4">{t.gameModes.coreBanListDescription}</p>

                {coreBanned.length > 0 ? (
                  <div className="grid gap-3">
                    {coreBanned.map(card => (
                      <Link
                        key={card.id}
                        to={`/cards/${card.setCode}/${card.number}`}
                        className="flex items-center gap-3 bg-gray-800/50 rounded-lg p-2 hover:bg-gray-800 transition-colors"
                      >
                        <img
                          src={card.imageUrl}
                          alt={card.fullName}
                          className="w-12 h-16 object-cover rounded"
                          loading="lazy"
                        />
                        <div>
                          <p className="text-white text-sm font-medium">{card.fullName}</p>
                          {card.coreBannedSince && (
                            <p className="text-red-400 text-xs">
                              {t.gameModes.banListBannedSince.replace('{date}', formatBanDate(card.coreBannedSince))}
                            </p>
                          )}
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : bannedCards ? (
                  <p className="text-gray-500 text-sm italic">{t.gameModes.banListEmpty}</p>
                ) : null}
              </div>

              {/* CORE Deck Validator */}
              <GameModeDeckValidator config={coreConfig} colorTheme="indigo" compact />
            </div>
          </div>

          {/* INFINITY Format */}
          <div className="bg-gray-800 rounded-xl border border-gray-700 mb-8">
            <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-6 rounded-t-xl">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                  <Infinity className="w-6 h-6 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-white">{t.gameModes.infinityTitle}</h2>
              </div>
            </div>
            <div className="p-6 space-y-6">
              <p className="text-gray-300">{t.gameModes.infinityDescription}</p>

              <div className="space-y-4">
                <div className="bg-gray-900/50 rounded-lg p-4">
                  <h3 className="text-white font-semibold mb-2 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-purple-400" />
                    {t.gameModes.infinityLegalSetsTitle}
                  </h3>
                  <p className="text-gray-300 text-sm">{t.gameModes.infinityLegalSetsDescription}</p>
                </div>

                {/* INFINITY Ban list */}
                <div className="bg-gray-900/50 rounded-lg p-4">
                  <h3 className="text-white font-semibold mb-2 flex items-center gap-2">
                    <Ban className="w-4 h-4 text-red-400" />
                    {t.gameModes.infinityBanListTitle}
                  </h3>
                  <p className="text-gray-300 text-sm mb-4">{t.gameModes.infinityBanListDescription}</p>

                  {infinityBanned.length > 0 ? (
                    <div className="grid gap-3">
                      {infinityBanned.map(card => (
                        <Link
                          key={card.id}
                          to={`/cards/${card.setCode}/${card.number}`}
                          className="flex items-center gap-3 bg-gray-800/50 rounded-lg p-2 hover:bg-gray-800 transition-colors"
                        >
                          <img
                            src={card.imageUrl}
                            alt={card.fullName}
                            className="w-12 h-16 object-cover rounded"
                            loading="lazy"
                          />
                          <div>
                            <p className="text-white text-sm font-medium">{card.fullName}</p>
                            {card.infinityBannedSince && (
                              <p className="text-red-400 text-xs">
                                {t.gameModes.banListBannedSince.replace('{date}', formatBanDate(card.infinityBannedSince))}
                              </p>
                            )}
                          </div>
                        </Link>
                      ))}
                    </div>
                  ) : bannedCards ? (
                    <p className="text-gray-500 text-sm italic">{t.gameModes.banListEmpty}</p>
                  ) : null}
                </div>
              </div>

              {/* INFINITY Deck Validator */}
              <GameModeDeckValidator config={infinityConfig} colorTheme="purple" compact />
            </div>
          </div>

          {/* Sealed & Draft */}
          <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden mt-8">
            <div className="bg-gradient-to-r from-cyan-600 to-sky-600 p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
                  <PackageOpen className="w-6 h-6 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-white">{t.gameModes.limitedFormatsTitle}</h2>
              </div>
            </div>
            <div className="p-6 space-y-6">
              <p className="text-gray-300">{t.gameModes.limitedFormatsDescription}</p>

              {/* Sealed */}
              <div className="bg-gray-900/50 rounded-lg p-4">
                <h3 className="text-white font-semibold mb-2 flex items-center gap-2">
                  <Package className="w-4 h-4 text-cyan-400" />
                  {t.gameModes.sealedTitle}
                </h3>
                <p className="text-gray-300 text-sm mb-3">{t.gameModes.sealedDescription}</p>
                <div className="space-y-2">
                  {([
                    { icon: PackageOpen, text: t.gameModes.sealedRulesBoosters },
                    { icon: Layers, text: t.gameModes.sealedRulesDeckSize },
                    { icon: Palette, text: t.gameModes.sealedRulesColors },
                    { icon: Target, text: t.gameModes.sealedRulesLore },
                  ] as { icon: LucideIcon; text: string }[]).map((rule, index) => (
                    <div key={index} className="flex items-center gap-3 bg-gray-800/50 rounded-lg p-2.5">
                      <span className="flex-shrink-0 w-7 h-7 bg-cyan-500/20 rounded-lg flex items-center justify-center">
                        <rule.icon className="w-3.5 h-3.5 text-cyan-400" />
                      </span>
                      <p className="text-gray-300 text-sm">{rule.text}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Draft */}
              <div className="bg-gray-900/50 rounded-lg p-4">
                <h3 className="text-white font-semibold mb-2 flex items-center gap-2">
                  <ArrowRightLeft className="w-4 h-4 text-cyan-400" />
                  {t.gameModes.draftTitle}
                </h3>
                <p className="text-gray-300 text-sm mb-3">{t.gameModes.draftDescription}</p>
                <div className="space-y-2">
                  {([
                    { icon: PackageOpen, text: t.gameModes.draftRulesBoosters },
                    { icon: ArrowRightLeft, text: t.gameModes.draftRulesPick },
                    { icon: Layers, text: t.gameModes.draftRulesDeckSize },
                    { icon: Palette, text: t.gameModes.draftRulesColors },
                    { icon: Target, text: t.gameModes.draftRulesLore },
                  ] as { icon: LucideIcon; text: string }[]).map((rule, index) => (
                    <div key={index} className="flex items-center gap-3 bg-gray-800/50 rounded-lg p-2.5">
                      <span className="flex-shrink-0 w-7 h-7 bg-cyan-500/20 rounded-lg flex items-center justify-center">
                        <rule.icon className="w-3.5 h-3.5 text-cyan-400" />
                      </span>
                      <p className="text-gray-300 text-sm">{rule.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
}

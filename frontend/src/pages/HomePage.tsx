import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Layers, Library, Trophy, Play, Sparkles, Users, BarChart3, Printer, ArrowRight } from 'lucide-react';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { InstallAppPrompt } from '../components/common/InstallAppPrompt';
import { GitHubIcon, GITHUB_REPO_URL } from '../components/common/GitHubIcon';
import { useLanguage } from '../i18n/LanguageContext';
import { GoldParticles } from '../components/home/GoldParticles';
import { FeatureTile, type FeatureTileProps } from '../components/home/FeatureTile';
import { CardCarousel } from '../components/home/CardCarousel';
import { HeroCardFan, type ShowcaseCard } from '../components/home/HeroCardFan';
import { AnimatedCounter } from '../components/home/AnimatedCounter';
import { ScrollSection } from '../components/home/ScrollSection';
import { OpenSourceBanner } from '../components/home/OpenSourceBanner';
import { CommunitySection } from '../components/home/CommunitySection';
import { statsService, type HomepageStats } from '../services/statsService';
import { cardService } from '../services/cardService';
import { getLocalizedImageUrl } from '../utils/cardImageUtils';
import { SortOrder, type Card } from '../types/card.types';
import { getCardThumbnailUrl } from '../utils/cardThumbnail';

// Rarest cards first in the hero fan
const RARITY_WEIGHT: Record<string, number> = {
  ICONIC: 5,
  ENCHANTED: 4,
  EPIC: 3,
  LEGENDARY: 2,
  SUPER_RARE: 1,
};

export function HomePage() {
  const { t, language } = useLanguage();
  const [stats, setStats] = useState<HomepageStats | null>(null);
  const [latestCards, setLatestCards] = useState<Card[]>([]);
  const [cardsLoading, setCardsLoading] = useState(true);

  useEffect(() => {
    statsService.getHomepageStats().then(setStats);
  }, []);

  // Latest cards, shared by the hero fan and the carousel
  useEffect(() => {
    let cancelled = false;
    setCardsLoading(true);
    cardService
      .searchCards({ limit: 24, sortBy: 'set', sortOrder: SortOrder.DESC, language })
      .then((response) => {
        if (!cancelled) setLatestCards(response.cards);
      })
      .catch((error) => console.error('Failed to fetch latest cards:', error))
      .finally(() => {
        if (!cancelled) setCardsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [language]);

  const showcaseCards = useMemo<ShowcaseCard[]>(
    () =>
      latestCards.map((card) => {
        const translation = card.translations?.find((tr) => tr.language === language) || card.translations?.[0];
        return {
          id: card.id,
          imageUrl: getCardThumbnailUrl(getLocalizedImageUrl(card, language)),
          name: translation?.fullName || `Card ${card.number}`,
        };
      }),
    [latestCards, language]
  );

  const fanCards = useMemo(() => {
    const byId = new Map(showcaseCards.map((c) => [c.id, c]));
    return [...latestCards]
      .sort((a, b) => (RARITY_WEIGHT[b.rarity] || 0) - (RARITY_WEIGHT[a.rarity] || 0))
      .slice(0, 5)
      .map((card) => byId.get(card.id))
      .filter((c): c is ShowcaseCard => Boolean(c));
  }, [latestCards, showcaseCards]);

  const features: (FeatureTileProps & { key: string })[] = [
    {
      key: 'decks',
      icon: Layers,
      title: t.home.sections.deckBuilder.title,
      description: t.home.sections.deckBuilder.description,
      href: '/decks?create=true',
      ctaText: t.home.sections.deckBuilder.cta,
      image: '/screenshots/deck.png',
      wide: true,
      className: 'lg:col-span-2',
    },
    {
      key: 'collection',
      icon: Library,
      title: t.home.sections.collection.title,
      description: t.home.sections.collection.description,
      href: '/collection',
      ctaText: t.home.sections.collection.cta,
      image: '/screenshots/collection.png',
    },
    {
      key: 'tournaments',
      icon: Trophy,
      title: t.home.sections.tournaments.title,
      description: t.home.sections.tournaments.description,
      href: '/tournaments',
      ctaText: t.home.sections.tournaments.cta,
      image: '/screenshots/bracket.png',
    },
    {
      key: 'simulator',
      icon: Play,
      title: t.home.sections.simulator.title,
      description: t.home.sections.simulator.description,
      href: '/tools/simulator',
      ctaText: t.home.sections.simulator.cta,
      image: '/screenshots/simulator.webp',
      wide: true,
      className: 'lg:col-span-2',
    },
    {
      key: 'teams',
      icon: Users,
      title: t.home.teamsTitle,
      description: t.home.teamsDesc,
      href: '/teams',
      ctaText: t.home.teamsCta,
    },
    {
      key: 'tracker',
      icon: BarChart3,
      title: t.home.deckTrackingTitle,
      description: t.home.deckTrackingDesc,
      href: '/tools/tracker',
      ctaText: t.home.deckTrackingCta,
    },
    {
      key: 'proxy',
      icon: Printer,
      title: t.home.proxyGeneratorTitle,
      description: t.home.proxyGeneratorDesc,
      href: '/tools/proxy',
      ctaText: t.home.proxyGeneratorCta,
    },
  ];

  const statsData = [
    { end: stats?.cards || 0, label: t.home.stats.cards },
    { end: stats?.decks || 0, label: t.home.stats.decks, suffix: '+' },
    { end: stats?.tournaments || 0, label: t.home.stats.tournaments },
    { end: stats?.teams || 0, label: t.home.stats.teams },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-gray-900 text-white">
      <SEO
        title={t.seo.home.title}
        description={t.seo.home.description}
        path="/"
        keywords={t.seo.home.keywords}
      />
      <Header />

      <OpenSourceBanner />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{ backgroundImage: 'url(/card-back.png)', backgroundSize: '200px', backgroundRepeat: 'repeat' }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(147,51,234,0.18),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(245,158,11,0.12),transparent_55%)]" />
        <GoldParticles count={12} />

        <div className="container relative grid items-center gap-10 py-12 md:py-16 lg:grid-cols-2 lg:gap-12 lg:py-24">
          {/* Text */}
          <div className="text-center lg:text-left">
            <div className="mb-6 flex flex-wrap justify-center gap-2 animate-fade-in lg:justify-start">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-sm font-semibold text-emerald-300">
                <Sparkles className="h-4 w-4" />
                {t.home.freeBadge}
              </span>
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-purple-400/40 bg-purple-500/10 px-3 py-1 text-sm font-semibold text-purple-200 transition hover:border-purple-300/70 hover:text-white"
              >
                <GitHubIcon className="h-4 w-4" />
                {t.home.openSourceBadge}
              </a>
            </div>

            <h1 className="mb-6 animate-fade-in text-6xl font-extrabold tracking-tight md:text-7xl xl:text-8xl" style={{ animationDelay: '0.1s' }}>
              <span
                className="inline-block bg-gradient-to-r from-amber-200 via-amber-400 to-amber-200 bg-clip-text pb-2 text-transparent drop-shadow-[0_0_50px_rgba(255,184,0,0.35)]"
                style={{ backgroundSize: '200% auto', animation: 'gold-shine 3s linear infinite' }}
              >
                LorcaHub
              </span>
            </h1>

            <p
              className="mx-auto mb-8 max-w-xl animate-fade-in text-lg leading-relaxed text-gray-300 md:text-xl lg:mx-0"
              style={{ animationDelay: '0.2s' }}
            >
              {t.home.subtitle}
            </p>

            <div
              className="flex animate-fade-in flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start"
              style={{ animationDelay: '0.3s' }}
            >
              <Link
                to="/decks?create=true"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-7 py-3.5 text-lg font-bold text-gray-900 shadow-lg shadow-amber-500/20 transition-all duration-300 hover:scale-[1.03] hover:bg-amber-400 sm:w-auto"
              >
                {t.home.sections.deckBuilder.cta}
                <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                to="/cards"
                className="inline-flex w-full items-center justify-center rounded-xl border border-gray-600 px-7 py-3.5 text-lg font-bold text-gray-200 transition-all duration-300 hover:border-gray-400 hover:text-white sm:w-auto"
              >
                {t.home.browseCards}
              </Link>
            </div>

            {/* Stats */}
            <div
              className="mt-10 grid animate-fade-in grid-cols-2 gap-x-6 gap-y-5 border-t border-gray-700/60 pt-8 text-left sm:grid-cols-4"
              style={{ animationDelay: '0.4s' }}
            >
              {statsData.map((stat) => (
                <AnimatedCounter key={stat.label} variant="compact" {...stat} />
              ))}
            </div>
          </div>

          {/* Card fan */}
          <div className="animate-fade-in" style={{ animationDelay: '0.2s' }}>
            <HeroCardFan cards={fanCards} isLoading={cardsLoading} />
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="relative border-y border-gray-800 bg-gray-950/40 py-16 md:py-24">
        <div className="container">
          <ScrollSection animationType="fade-up" className="mx-auto mb-10 max-w-2xl text-center md:mb-14">
            <h2 className="mb-4 text-3xl font-bold text-white md:text-4xl">{t.home.featuresTitle}</h2>
            <p className="text-lg leading-relaxed text-gray-400">{t.home.featuresSubtitle}</p>
          </ScrollSection>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {features.map(({ key, className, ...feature }, index) => (
              <ScrollSection key={key} animationType="fade-up" delay={(index % 3) * 80} className={className}>
                <FeatureTile {...feature} />
              </ScrollSection>
            ))}
          </div>
        </div>
      </section>

      {/* Latest cards */}
      <section className="relative bg-gray-900 pt-10">
        <CardCarousel title={t.home.cardShowcase} cards={showcaseCards} isLoading={cardsLoading} />
      </section>

      <CommunitySection />

      {/* Final CTA */}
      <section className="bg-gray-900 pb-16 md:pb-24">
        <div className="container">
          <ScrollSection
            animationType="zoom-in"
            className="relative overflow-hidden rounded-3xl border border-amber-500/20 bg-gradient-to-br from-purple-900/60 via-gray-900 to-amber-900/40 px-6 py-12 text-center md:px-12 md:py-16"
          >
            <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-amber-500/10 blur-3xl" />
            <div className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-purple-500/20 blur-3xl" />
            <div className="relative">
              <h2 className="mb-4 text-3xl font-bold text-amber-400 md:text-4xl">{t.home.finalCtaTitle}</h2>
              <p className="mx-auto mb-8 max-w-2xl text-lg leading-relaxed text-gray-300">{t.home.finalCtaDesc}</p>
              <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
                <Link
                  to="/decks?create=true"
                  className="w-full rounded-xl bg-amber-500 px-8 py-3.5 text-lg font-bold text-gray-900 transition-all duration-300 hover:scale-[1.03] hover:bg-amber-400 sm:w-auto"
                >
                  {t.home.finalCtaStart}
                </Link>
                <Link
                  to="/decks"
                  className="w-full rounded-xl border border-gray-500 px-8 py-3.5 text-lg font-bold text-gray-200 transition-all duration-300 hover:border-gray-300 hover:text-white sm:w-auto"
                >
                  {t.home.exploreDecks}
                </Link>
              </div>
            </div>
          </ScrollSection>
        </div>
      </section>

      <Footer />

      <InstallAppPrompt />
    </div>
  );
}

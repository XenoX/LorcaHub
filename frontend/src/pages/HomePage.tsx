import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '../components/layout/Header';
import { Footer } from '../components/layout/Footer';
import { SEO } from '../components/common/SEO';
import { InstallAppPrompt } from '../components/common/InstallAppPrompt';
import { useLanguage } from '../i18n/LanguageContext';
import { GoldParticles } from '../components/home/GoldParticles';
import { FeatureCard } from '../components/home/FeatureCard';
import { CardCarousel } from '../components/home/CardCarousel';
import { StatsGrid } from '../components/home/AnimatedCounter';
import { ScrollSection } from '../components/home/ScrollSection';
import { statsService, type HomepageStats } from '../services/statsService';
import { Layers, Library, Trophy, Play, Sparkles, LayoutGrid, Users, Swords, ChevronDown } from 'lucide-react';

export function HomePage() {
  const { t } = useLanguage();
  const [stats, setStats] = useState<HomepageStats | null>(null);

  useEffect(() => {
    statsService.getHomepageStats().then(setStats);
  }, []);

  const features = [
    {
      icon: Layers,
      title: t.home.sections?.deckBuilder?.title || t.home.deckBuilderTitle,
      description: t.home.sections?.deckBuilder?.description || t.home.deckBuilderDesc,
      href: '/decks?create=true',
      ctaText: t.home.sections?.deckBuilder?.cta || t.home.deckBuilderCta,
      previewImage: '/screenshots/deck.png',
    },
    {
      icon: Play,
      title: t.home.sections?.simulator?.title || t.home.gameSimulatorTitle,
      description: t.home.sections?.simulator?.description || t.home.gameSimulatorDesc,
      href: '/tools/simulator',
      ctaText: t.home.sections?.simulator?.cta || t.home.gameSimulatorCta,
      previewImage: '/screenshots/simulator.png',
    },
    {
      icon: Trophy,
      title: t.home.sections?.tournaments?.title || t.home.tournamentsTitle,
      description: t.home.sections?.tournaments?.description || t.home.tournamentsDesc,
      href: '/tournaments',
      ctaText: t.home.sections?.tournaments?.cta || t.home.tournamentsCta,
      previewImage: '/screenshots/bracket.png',
    },
    {
      icon: Library,
      title: t.home.sections?.collection?.title || t.home.collectionManagerTitle,
      description: t.home.sections?.collection?.description || t.home.collectionManagerDesc,
      href: '/collection',
      ctaText: t.home.sections?.collection?.cta || t.home.collectionManagerCta,
      previewImage: '/screenshots/collection.png',
    },
  ];

  const duelFeature = {
    icon: Swords,
    title: t.home.duelTitle || 'Mode Duel',
    description: t.home.duelDesc || 'Affrontez vos amis en ligne dans des duels épiques ! Jouez avec vos decks en temps réel, suivez le score et vivez l\'expérience Lorcana comme jamais auparavant.',
    href: '/duel',
    ctaText: t.home.duelCta || 'Lancer un duel',
    previewImage: '/screenshots/duel.png',
    wide: true,
    beta: true,
  };

  const statsData = [
    { end: stats?.cards || 0, label: t.home.stats?.cards || 'Cards', icon: LayoutGrid },
    { end: stats?.decks || 0, label: t.home.stats?.decks || 'Decks', icon: Layers, suffix: '+' },
    { end: stats?.tournaments || 0, label: t.home.stats?.tournaments || 'Tournaments', icon: Trophy },
    { end: stats?.teams || 0, label: t.home.stats?.teams || 'Teams', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col">
      <SEO
        title={t.seo.home.title}
        description={t.seo.home.description}
        path="/"
        keywords={t.seo.home.keywords}
      />
      <Header />

      {/* Hero Section */}
      <section className="relative min-h-[calc(100vh-82px)] flex flex-col overflow-hidden bg-gray-900">

        {/* Background with card-back image */}
        <div
          className="absolute inset-0 opacity-5"
          style={{
            backgroundImage: 'url(/card-back.png)',
            backgroundSize: '200px',
            backgroundRepeat: 'repeat',
          }}
        />

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-gray-900 via-transparent to-gray-900" />

        {/* Gold particles */}
        <GoldParticles count={15} />

        {/* Content */}
        <div className="relative flex-1 flex flex-col justify-center items-center px-4 sm:px-6 lg:px-8 -mt-16">

          {/* Title and subtitle */}
          <div className="relative z-10 text-center max-w-4xl mx-auto">
            {/* Main title with gold gradient and shine effect */}
            <h1
              className="text-6xl md:text-8xl lg:text-9xl font-extrabold mb-6 animate-fade-in"
              style={{ animationDelay: '0.2s' }}
            >
              <span
                className="relative inline-block bg-gradient-to-r from-amber-200 via-amber-400 to-amber-200 bg-clip-text text-transparent drop-shadow-[0_0_60px_rgba(255,184,0,0.4)]"
                style={{
                  backgroundSize: '200% auto',
                  animation: 'gold-shine 3s linear infinite',
                }}
              >
                LorcaHub
              </span>
            </h1>

            {/* Subtitle */}
            <p
              className="text-xl md:text-2xl text-gray-300 mb-4 max-w-2xl mx-auto animate-fade-in leading-relaxed"
              style={{ animationDelay: '0.4s' }}
            >
              {t.home.subtitle}
            </p>

            {/* Free Badge */}
            <div className="mb-10 animate-fade-in" style={{ animationDelay: '0.5s' }}>
              <span
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm md:text-base font-semibold"
                style={{
                  background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(5, 150, 105, 0.1))',
                  border: '1px solid rgba(16, 185, 129, 0.4)',
                  color: '#6ee7b7',
                }}
              >
                <Sparkles className="w-4 h-4" />
                {t.home.freeBadge}
              </span>
            </div>

            {/* CTA Buttons */}
            <div
              className="flex flex-col sm:flex-row gap-4 justify-center items-center animate-fade-in"
              style={{ animationDelay: '0.6s' }}
            >
              <Link
                to="/cards"
                className="px-8 py-4 rounded-xl font-bold text-lg transition-all duration-300 hover:scale-105 bg-amber-500 hover:bg-amber-400 text-gray-900"
              >
                {t.home.browseCards}
              </Link>
              <Link
                to="/decks"
                className="px-8 py-4 rounded-xl font-bold text-lg transition-all duration-300 hover:scale-105 border border-gray-600 hover:border-gray-500 text-gray-300 hover:text-white"
              >
                {t.home.exploreDecks}
              </Link>
            </div>
          </div>

        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce-down">
          <ChevronDown className="w-8 h-8 text-amber-400/60" />
        </div>
      </section>

      {/* Features Section */}
      <section className="relative py-12 md:py-16 bg-gray-800">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Duel Feature - Full width */}
          <div className="mb-6 lg:mb-8">
            <ScrollSection animationType="fade-up" delay={0}>
              <FeatureCard {...duelFeature} delay={0} />
            </ScrollSection>
          </div>

          {/* Features grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            {features.map((feature, index) => (
              <ScrollSection
                key={feature.href}
                animationType={index % 2 === 0 ? 'fade-right' : 'fade-left'}
                delay={(index + 1) * 100}
              >
                <FeatureCard {...feature} delay={(index + 1) * 100} />
              </ScrollSection>
            ))}
          </div>
        </div>
      </section>

      {/* Card Carousel Section */}
      <section className="relative py-10 bg-gray-900">
        <CardCarousel title={t.home.cardShowcase || 'Discover the Cards'} />
      </section>

      {/* Stats Section */}
      <section className="relative py-12 bg-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <ScrollSection animationType="fade-up">
            <StatsGrid stats={statsData} />
          </ScrollSection>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="relative py-12 md:py-16 overflow-hidden bg-gray-900">
        <ScrollSection animationType="zoom-in" className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-6 text-amber-400">
            {t.home.finalCtaTitle}
          </h2>
          <p className="text-lg text-gray-300 mb-10 max-w-2xl mx-auto leading-relaxed">
            {t.home.finalCtaDesc}
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link
              to="/decks"
              className="px-10 py-4 rounded-xl font-bold text-lg transition-all duration-300 hover:scale-105 bg-amber-500 hover:bg-amber-400 text-gray-900"
            >
              {t.home.finalCtaStart}
            </Link>
            <Link
              to="/cards"
              className="px-10 py-4 rounded-xl font-bold text-lg transition-all duration-300 hover:scale-105 border border-gray-600 hover:border-gray-500 text-gray-300 hover:text-white"
            >
              {t.home.finalCtaExplore}
            </Link>
          </div>
        </ScrollSection>
      </section>

      <Footer />

      {/* Install App Prompt for mobile devices */}
      <InstallAppPrompt />
    </div>
  );
}
